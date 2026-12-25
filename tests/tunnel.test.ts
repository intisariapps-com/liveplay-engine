import assert from 'node:assert/strict'
import test from 'node:test'
import {buildServer} from '../apps/server/index.ts'
import {extractTunnelUrl} from '../apps/server/tunnel.ts'

test('extractTunnelUrl menangkap URL trycloudflare dari log cloudflared', () => {
  assert.equal(
    extractTunnelUrl('2026-12-25T08:05:50Z INF |  https://online-awards-from-her.trycloudflare.com  |'),
    'https://online-awards-from-her.trycloudflare.com'
  )
  assert.equal(extractTunnelUrl('INF Registered tunnel connection'), null)
})

test('tunnel https hanya mengizinkan /game, aset, /ws dan /api/display, serta menolak /dashboard & kontrol', async () => {
  const token = 'tunnel-test-token'
  const app = buildServer({token})
  try {
    const tunnelHeaders = {host: 'demo-test.trycloudflare.com', 'x-forwarded-proto': 'https'}

    // Overlay read-only diizinkan (200)
    for (const url of ['/game', '/game.js', '/game.css', '/warung.mp3']) {
      const res = await app.inject({method: 'GET', url, headers: tunnelHeaders})
      assert.equal(res.statusCode, 200, url)
    }

    // Dashboard & seluruh API kontrol ditolak (403)
    const dash = await app.inject({method: 'GET', url: '/dashboard', headers: tunnelHeaders})
    assert.equal(dash.statusCode, 403)

    for (const url of ['/api/session/start', '/api/live', '/api/config', '/api/operator']) {
      const res = await app.inject({
        method: 'POST',
        url,
        headers: {...tunnelHeaders, authorization: 'Bearer ' + token, 'content-type': 'application/json'},
        payload: '{}'
      })
      assert.equal(res.statusCode, 403, url)
    }

    // POST /api/display dari origin HTTPS yang sama melewati guard tunnel (409 karena sessionId dummy), origin asing ditolak (403)
    const displayOk = await app.inject({
      method: 'POST',
      url: '/api/display',
      headers: {...tunnelHeaders, origin: 'https://demo-test.trycloudflare.com', 'content-type': 'application/json'},
      payload: JSON.stringify({sessionId: 'abc', displayId: 'd1', kind: 'game', frames: 1, hidden: false, connected: true})
    })
    assert.equal(displayOk.statusCode, 409)

    const displayBad = await app.inject({
      method: 'POST',
      url: '/api/display',
      headers: {...tunnelHeaders, origin: 'https://evil.example.com', 'content-type': 'application/json'},
      payload: JSON.stringify({sessionId: 'abc', displayId: 'd1', kind: 'game', frames: 1, hidden: false, connected: true})
    })
    assert.equal(displayBad.statusCode, 403)
  } finally {
    await app.close()
  }
})
