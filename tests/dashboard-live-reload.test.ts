import assert from 'node:assert/strict'
import test from 'node:test'
import {buildServer} from '../apps/server/index.ts'

test('S26 dashboard dev reload streams authorized reload events only when enabled', async () => {
  const server = buildServer({token: 'operator-token', localHttps: false, dashboardDevReloadKey: 'dev-key'})
  const origin = await server.listen({host: '127.0.0.1', port: 0})
  let events: ReadableStreamDefaultReader<Uint8Array> | undefined
  try {
    const denied = await fetch(`${origin}/api/dev/dashboard-events?key=wrong`)
    assert.equal(denied.status, 403)

    const response = await fetch(`${origin}/api/dev/dashboard-events?key=dev-key`)
    assert.equal(response.status, 200)
    assert.match(response.headers.get('content-type') ?? '', /text\/event-stream/)
    events = response.body!.getReader()
    await events.read()

    const deniedReload = await fetch(`${origin}/api/dev/dashboard-reload`, {
      method: 'POST',
      headers: {authorization: 'Bearer wrong'}
    })
    assert.equal(deniedReload.status, 403)

    const reload = await fetch(`${origin}/api/dev/dashboard-reload`, {
      method: 'POST',
      headers: {authorization: 'Bearer dev-key'}
    })
    assert.equal(reload.status, 200)
    assert.match(new TextDecoder().decode((await events.read()).value), /event: reload/)
  } finally {
    await server.close()
    await events?.cancel()
  }
})

test('S26 dashboard dev reload routes are absent unless explicitly enabled', async () => {
  const server = buildServer({token: 'operator-token', localHttps: false})
  const origin = await server.listen({host: '127.0.0.1', port: 0})
  try {
    const response = await fetch(`${origin}/api/dev/dashboard-events`)
    assert.equal(response.status, 404)
  } finally {
    await server.close()
  }
})
