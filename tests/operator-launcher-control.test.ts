import { strict as assert } from 'node:assert'
import test from 'node:test'
import { connect } from 'node:net'
import { createOperatorShutdownPipe } from '../apps/server/operator-launcher-control.ts'

test('kanal launcher hanya menerima perintah shutdown lokal yang tetap', async t => {
  if (process.platform !== 'win32') return t.skip('Named pipe launcher hanya tersedia di Windows')
  const pipeName = `\\\\.\\pipe\\LivePlay-${crypto.randomUUID()}`
  let stopped = 0
  const server = createOperatorShutdownPipe(pipeName, () => { stopped++ })
  t.after(() => server.close())
  await new Promise<void>((resolve, reject) => {
    server.once('listening', resolve)
    server.once('error', reject)
  })

  const send = (message: string) => new Promise<void>((resolve, reject) => {
    const socket = connect(pipeName, () => socket.end(message))
    socket.once('error', reject)
    socket.once('close', () => resolve())
  })

  await send('status\n')
  assert.equal(stopped, 0)
  await send('shutdown\n')
  assert.equal(stopped, 1)
})

test('kanal launcher menolak nama pipe yang tidak memakai nonce LivePlay', () => {
  assert.throws(() => createOperatorShutdownPipe('\\\\.\\pipe\\arbitrary', () => {}), /pipe launcher/i)
})
