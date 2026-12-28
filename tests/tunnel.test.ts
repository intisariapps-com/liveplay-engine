import assert from 'node:assert/strict'
import test from 'node:test'
import {buildServer} from '../apps/server/index.ts'
import {extractTunnelUrl, waitForPublicGame} from '../apps/server/tunnel.ts'

test('extractTunnelUrl menangkap URL trycloudflare dari log cloudflared', () => {
  assert.equal(
    extractTunnelUrl('2026-12-25T08:05:50Z INF |  https://online-awards-from-her.trycloudflare.com  |'),
    'https://online-awards-from-her.trycloudflare.com'
  )
  assert.equal(extractTunnelUrl('INF Registered tunnel connection'), null)
})

test('tunnel belum ready sampai halaman game publik benar-benar termuat', async () => {
  let calls = 0
  const ready = await waitForPublicGame('https://demo.trycloudflare.com/game', {
    attempts: 3,
    intervalMs: 0,
    fetcher: async () => {
      calls++
      return calls === 1
        ? new Response('Cloudflare error', {status: 530})
        : new Response('<html><div id="root"></div></html>', {status: 200})
    }
  })
  assert.equal(ready, true)
  assert.equal(calls, 2)
})

test('tunnel DNS gagal atau halaman bukan game tidak boleh dinyatakan ready', async () => {
  const dnsFailed = await waitForPublicGame('https://demo.trycloudflare.com/game', {
    attempts: 2,
    intervalMs: 0,
    fetcher: async () => { throw new Error('ENOTFOUND') }
  })
  const wrongPage = await waitForPublicGame('https://demo.trycloudflare.com/game', {
    attempts: 1,
    intervalMs: 0,
    fetcher: async () => new Response('unrelated page', {status: 200})
  })
  assert.equal(dnsFailed, false)
  assert.equal(wrongPage, false)
})

test('verifikasi tunnel berhenti saat operator membatalkan tunnel', async () => {
  const abort = new AbortController()
  let calls = 0
  const ready = await waitForPublicGame('https://demo.trycloudflare.com/game', {
    attempts: 3,
    intervalMs: 0,
    signal: abort.signal,
    fetcher: async () => {
      calls++
      abort.abort()
      throw new Error('cancelled')
    }
  })
  assert.equal(ready, false)
  assert.equal(calls, 1)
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
