import assert from 'node:assert/strict'
import test from 'node:test'
import {setupLocalHttps} from '../apps/dashboard/local-https-client.ts'

test('HTTPS setup refreshes operator state immediately after token recovery and success', async () => {
  const calls: string[] = []
  let responses = [
    new Response('{}', {status: 401}),
    new Response(JSON.stringify({state: 'needs-restart', message: 'Restart LivePlay.'}), {status: 200})
  ]
  const result = await setupLocalHttps(async path => {
    calls.push(path)
    return responses.shift()!
  }, async () => true, async () => {calls.push('operator-refresh')})
  assert.deepEqual(calls, ['local-https/setup', 'local-https/setup', 'operator-refresh'])
  assert.deepEqual(result, {ok: true, state: 'needs-restart', message: 'Restart LivePlay.'})
})
