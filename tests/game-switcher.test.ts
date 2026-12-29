import assert from 'node:assert/strict'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {buildServer} from '../apps/server/index.ts'

function waitMessage(ws: WebSocket, predicate: (msg: Record<string, unknown>) => boolean, timeoutMs = 4000) {
  return new Promise<Record<string, unknown>>((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.removeEventListener('message', onMsg)
      reject(new Error('WS timeout waiting for matching snapshot'))
    }, timeoutMs)
    function onMsg(ev: MessageEvent) {
      const parsed = JSON.parse(String(ev.data)) as Record<string, unknown>
      if (predicate(parsed)) {
        clearTimeout(timer)
        ws.removeEventListener('message', onMsg)
        resolve(parsed)
      }
    }
    ws.addEventListener('message', onMsg)
  })
}

test('POST /api/game/switch mengganti game aktif tanpa restart server, mengisolasi SQLite, dan menyiarkan gameId baru ke WS', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-switch-'))
  const db = join(dir, 'settings.db')
  const token = 'switch-token'
  const app = buildServer({gameId: 'warung-bakso', token, database: db, evalChat: false, clock: false})
  const origin = await app.listen({host: '127.0.0.1', port: 0})
  const auth = {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'}
  let ws: WebSocket | undefined

  try {
    // Awalnya warung-bakso
    const html1 = await (await fetch(origin + '/game')).text()
    assert.match(html1, /game\.js/)

    ws = new WebSocket(origin.replace('http', 'ws') + '/ws')
    const initialSnap = await waitMessage(ws, m => m.gameId === 'warung-bakso')
    assert.equal(initialSnap.gameId, 'warung-bakso')

    // Mulai sesi warung-bakso -> switch tanpa force harus ditolak 409 busy
    await (await fetch(origin + '/api/session/start', {method: 'POST', headers: auth, body: '{}'})).text()
    const busyRes = await fetch(origin + '/api/game/switch', {
      method: 'POST', headers: auth, body: JSON.stringify({gameId: 'panjat-pinang'})
    })
    assert.equal(busyRes.status, 409)
    assert.equal((await busyRes.json()).result, 'busy')

    // Switch dengan force: true -> berhasil pindah ke panjat-pinang & WS langsung terima gameId baru
    const waitPanjatWs = waitMessage(ws, m => m.gameId === 'panjat-pinang')
    const okRes = await fetch(origin + '/api/game/switch', {
      method: 'POST', headers: auth, body: JSON.stringify({gameId: 'panjat-pinang', force: true})
    })
    assert.equal(okRes.status, 200)
    const okBody = await okRes.json()
    assert.equal(okBody.result, 'accepted')
    assert.equal(okBody.gameId, 'panjat-pinang')

    const panjatSnap = await waitPanjatWs
    assert.equal(panjatSnap.gameId, 'panjat-pinang')
    assert.equal(panjatSnap.status, 'ready')

    // /game sekarang otomatis melayani bundle panjat-pinang!
    const html2 = await (await fetch(origin + '/game')).text()
    assert.match(html2, /game-panjat-pinang\.js/)

    // /api/operator melaporkan gameId baru
    const opRes = await fetch(origin + '/api/operator', {method: 'POST', headers: auth, body: '{}'})
    const op = await opRes.json()
    assert.equal(op.gameId, 'panjat-pinang')
    assert.equal(op.gameTitle, 'Panjat Pinang 3D')

    // Simpan live rules khusus panjat-pinang, lalu pindah balik ke warung-bakso tanpa force (karena status ready)
    const liveRes = await fetch(origin + '/api/live', {
      method: 'POST', headers: auth, body: JSON.stringify({durationMinutes: 4, autoDemo: true})
    })
    assert.equal(liveRes.status, 200)
    await liveRes.text()

    const backRes = await fetch(origin + '/api/game/switch', {
      method: 'POST', headers: auth, body: JSON.stringify({gameId: 'warung-bakso'})
    })
    assert.equal(backRes.status, 200)
    assert.equal((await backRes.json()).gameId, 'warung-bakso')
    const html3 = await (await fetch(origin + '/game')).text()
    assert.match(html3, /game\.js/)

    // Kembali ke panjat-pinang -> preset SQLite panjat-pinang tetap terjaga!
    const reSwitch = await fetch(origin + '/api/game/switch', {
      method: 'POST', headers: auth, body: JSON.stringify({gameId: 'panjat-pinang'})
    })
    assert.equal(reSwitch.status, 200)
    await reSwitch.text()
    const opAgain = await (await fetch(origin + '/api/operator', {method: 'POST', headers: auth, body: '{}'})).json()
    assert.equal(opAgain.preset.durationMinutes, 4)
    assert.equal(opAgain.preset.autoDemo, true)
  } finally {
    ws?.close()
    await app.close()
    rmSync(dir, {recursive: true, force: true})
  }
})

test('POST /api/game/switch menolak gameId asing (400) & akses tunnel HTTPS (403), sementara aset kedua game tersedia lewat tunnel', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-switch-sec-'))
  const db = join(dir, 'settings.db')
  const token = 'sec-token'
  const app = buildServer({gameId: 'warung-bakso', token, database: db, evalChat: false, clock: false})
  const origin = await app.listen({host: '127.0.0.1', port: 0})
  const auth = {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'}
  try {
    const bad = await fetch(origin + '/api/game/switch', {
      method: 'POST', headers: auth, body: JSON.stringify({gameId: 'tidak-ada'})
    })
    assert.equal(bad.status, 400)
    await bad.text()

    const tunnelBlock = await fetch(origin + '/api/game/switch', {
      method: 'POST',
      headers: {...auth, 'x-forwarded-proto': 'https', host: 'demo.trycloudflare.com'},
      body: JSON.stringify({gameId: 'panjat-pinang'})
    })
    assert.equal(tunnelBlock.status, 403)
    await tunnelBlock.text()

    // Kedua bundle JS harus tetap bisa diakses lewat tunnel overlay agar auto-reload OBS tidak pernah 403/404
    for (const asset of ['/game.js', '/game-panjat-pinang.js', '/game-panjat-pinang.css']) {
      const res = await fetch(origin + asset, {
        headers: {'x-forwarded-proto': 'https', host: 'demo.trycloudflare.com'}
      })
      assert.equal(res.status, 200, `aset tunnel harus 200 OK: ${asset}`)
      await res.text()
    }
  } finally {
    await app.close()
    rmSync(dir, {recursive: true, force: true})
  }
})


import {shouldReloadOverlayForGame} from '../packages/game-sdk/index.ts'

test('shouldReloadOverlayForGame mendukung /game & /game.html namun menonaktifkan self-reload pada iframe preview=1', () => {
  assert.equal(shouldReloadOverlayForGame('/game', 'panjat-pinang', 'warung-bakso'), true)
  assert.equal(shouldReloadOverlayForGame('/game.html', 'panjat-pinang', 'warung-bakso'), true)
  assert.equal(shouldReloadOverlayForGame('/game.html', 'warung-bakso', 'panjat-pinang'), true)
  assert.equal(shouldReloadOverlayForGame('/game', 'warung-bakso', 'warung-bakso'), false)
  assert.equal(shouldReloadOverlayForGame('/game', 'panjat-pinang', 'warung-bakso', '?g=warung-bakso&preview=1'), false)
  assert.equal(shouldReloadOverlayForGame('/dashboard', 'panjat-pinang', 'warung-bakso'), false)
})

test('GET /game dan /game.html mengirim Cache-Control: no-store agar perpindahan game cepat tidak kena cache lama', async () => {
  const app = buildServer({database: ':memory:', token: 'switch-cache-tok', clock: false})
  try {
    const base = await app.listen({host: '127.0.0.1', port: 0})
    const res1 = await fetch(base + '/game')
    const res2 = await fetch(base + '/game.html')
    assert.equal(res1.status, 200)
    assert.equal(res2.status, 200)
    assert.match(String(res1.headers.get('cache-control') ?? ''), /no-store/i)
    assert.match(String(res2.headers.get('cache-control') ?? ''), /no-store/i)
  } finally {
    await app.close()
  }
})
