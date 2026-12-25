import assert from 'node:assert/strict'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {buildServer} from '../apps/server/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'

test('live configure mengubah cooldown dan npc tanpa reset sesi', () => {
  const game = restaurant()
  // Bawaan npc mati
  for (let i = 0; i < 50; i++) game.tick?.(100)
  assert.equal(game.snapshot().customers.length, 0)

  // Aktifkan npc & set cooldown 10 detik secara live
  assert.equal(game.configure?.({cooldown: 10, npc: true}), true)
  for (let i = 0; i < 45; i++) game.tick?.(100)
  assert.equal(game.snapshot().customers.filter(c => c.npc).length, 1)

  // Kirim pesanan pertama, lalu tunggu selesai dan keluar (~15 detik)
  assert.equal(game.onEvent({
    id: 'e1', source: 'simulator', timestamp: 1,
    user: {id: 'u1', username: 'Budi'}, type: 'COMMENT', data: {message: 'bakso'}
  }), 'accepted')
  for (let i = 0; i < 200; i++) game.tick?.(100)
  assert.equal(game.snapshot().scores[0].points, 1)

  // Matikan cooldown secara live -> pesanan kedua langsung diterima
  assert.equal(game.configure?.({cooldown: 0, npc: false}), true)
  assert.equal(game.onEvent({
    id: 'e2', source: 'simulator', timestamp: 2,
    user: {id: 'u1', username: 'Budi'}, type: 'COMMENT', data: {message: 'bakso'}
  }), 'accepted')
})

test('POST /api/live memperbarui cooldown dan npc saat sesi running dan bertahan di SQLite', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-live-'))
  const db = join(dir, 'settings.db')
  const token = 'secret-live-token'
  const app = buildServer({token, database: db})
  const origin = await app.listen({host: '127.0.0.1', port: 0})
  try {
    const auth = {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'}
    const start = await fetch(origin + '/api/session/start', {method: 'POST', headers: auth, body: '{}'})
    assert.equal(start.status, 200)

    // Tolak tanpa token
    const unauth = await fetch(origin + '/api/live', {
      method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({cooldown: 5, npc: true})
    })
    assert.equal(unauth.status, 401)

    // Tolak nilai tidak valid
    const bad = await fetch(origin + '/api/live', {
      method: 'POST', headers: auth, body: JSON.stringify({cooldown: 999, npc: true})
    })
    assert.equal(bad.status, 400)

    // Terima saat running
    const ok = await fetch(origin + '/api/live', {
      method: 'POST', headers: auth, body: JSON.stringify({cooldown: 15, npc: true})
    })
    assert.equal(ok.status, 200)

    const op = await fetch(origin + '/api/operator', {method: 'POST', headers: auth, body: '{}'})
    const data = await op.json() as {preset: {cooldown: number, npc?: boolean}}
    assert.equal(data.preset.cooldown, 15)
    assert.equal(data.preset.npc, true)
  } finally {
    await app.close()
    rmSync(dir, {recursive: true, force: true})
  }
})
