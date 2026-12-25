import assert from 'node:assert/strict'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {createSession} from '../packages/core/index.ts'
import {buildServer} from '../apps/server/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

test('S11 maxBowls=0 bawaan tidak menumpuk mangkuk dan tidak menghentikan antrean', () => {
  const game = restaurant()
  assert.equal(game.onEvent({
    id: 'e1', source: 'simulator', timestamp: 1,
    user: {id: 'u1', username: 'Budi'}, type: 'COMMENT', data: {message: 'bakso'}
  }), 'accepted')
  for (let i = 0; i < 160; i++) game.tick?.(100)
  const snap = game.snapshot()
  assert.equal(snap.scores[0].points, 1)
  assert.ok(snap.tables.every(t => t.bowls === 0 && !t.spilled))
})

test('S11 mangkuk menumpuk hingga tumpah, menghentikan antrean, lalu dibersihkan via komentar bersih', () => {
  const game = restaurant({...defaults, maxBowls: 2, autoCleanSec: 0})
  const order = (id: string) => game.onEvent({
    id: 'o-' + id, source: 'simulator', timestamp: 1,
    user: {id, username: id}, type: 'COMMENT', data: {message: 'bakso'}
  })

  // Pelanggan 1 & 2 makan di meja 0 (berurutan satu per satu) -> meja 0 tumpah!
  for (const id of ['u1', 'u2']) {
    assert.equal(order(id), 'accepted')
    for (let i = 0; i < 160; i++) game.tick?.(100)
  }
  let snap = game.snapshot()
  assert.equal(snap.tables[0].bowls, 2)
  assert.equal(snap.tables[0].spilled, true)

  // Pelanggan 3 masuk antrean, tapi tertahan di RECEIVING karena ada meja tumpah
  assert.equal(order('u3'), 'accepted')
  for (let i = 0; i < 100; i++) game.tick?.(100)
  snap = game.snapshot()
  const u3 = snap.customers.find(c => c.id === 'u3')!
  assert.equal(u3.phase, 'RECEIVING')
  assert.equal(u3.seat, null)

  // Komentar 'bersih' memicu koki keluar membersihkan meja 0 tanpa poin
  assert.equal(game.onEvent({
    id: 'clean-1', source: 'simulator', timestamp: 2,
    user: {id: 'u4', username: 'Sari'}, type: 'COMMENT', data: {message: '  BERSIH '}
  }), 'accepted')
  assert.equal(game.snapshot().chef.phase, 'clean')
  assert.equal(game.snapshot().chef.targetSeat, 0)

  // Selesaikan pembersihan (4 detik) + pelanggan u3 duduk & makan
  for (let i = 0; i < 140; i++) game.tick?.(100)
  snap = game.snapshot()
  assert.equal(snap.tables[0].spilled, false)
  assert.equal(snap.tables[0].bowls, 1) // u3 sudah makan di meja 0 setelah bersih
  assert.equal(snap.scores.some(s => s.id === 'u4'), false)
})

test('S11 autoCleanSec membersihkan meja otomatis dan membeku saat jeda', () => {
  const session = createSession({
    gameId: 'warung-bakso',
    create: () => restaurant({...defaults, maxBowls: 1, autoCleanSec: 5})
  })
  session.start()
  session.dispatch({
    id: 'o1', source: 'simulator', timestamp: 1,
    user: {id: 'u1', username: 'Budi'}, type: 'COMMENT', data: {message: 'bakso'}
  }, session.snapshot().sessionId)
  for (let i = 0; i < 13; i++) session.tick(1000)
  assert.equal(session.snapshot().state!.tables[0].spilled, true)

  // Jeda 6 detik -> timer auto-clean membeku
  session.pause()
  assert.equal(session.tick(6000), false)
  assert.equal(session.snapshot().state!.tables[0].spilled, true)
  assert.equal(session.snapshot().state!.chef.phase, 'idle')

  // Lanjutkan -> setelah 5 detik auto-clean mulai, lalu 4 detik selesai
  session.resume()
  for (let i = 0; i < 5; i++) session.tick(1000)
  assert.equal(session.snapshot().state!.chef.phase, 'clean')
  for (let i = 0; i < 4; i++) session.tick(1000)
  assert.equal(session.snapshot().state!.tables[0].spilled, false)
  assert.equal(session.snapshot().state!.tables[0].bowls, 0)
})

test('S11 POST /api/live menerima maxBowls dan autoCleanSec tanpa reset', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-s11-'))
  const db = join(dir, 'settings.db')
  const token = 's11-token'
  const app = buildServer({token, database: db})
  const origin = await app.listen({host: '127.0.0.1', port: 0})
  try {
    const auth = {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'}
    await fetch(origin + '/api/session/start', {method: 'POST', headers: auth, body: '{}'})

    const ok = await fetch(origin + '/api/live', {
      method: 'POST', headers: auth, body: JSON.stringify({cooldown: 0, npc: false, maxBowls: 4, autoCleanSec: 12})
    })
    assert.equal(ok.status, 200)

    const bad = await fetch(origin + '/api/live', {
      method: 'POST', headers: auth, body: JSON.stringify({cooldown: 0, maxBowls: 99})
    })
    assert.equal(bad.status, 400)

    const op = await fetch(origin + '/api/operator', {method: 'POST', headers: auth, body: '{}'})
    const data = await op.json() as {preset: {maxBowls?: number, autoCleanSec?: number}}
    assert.equal(data.preset.maxBowls, 4)
    assert.equal(data.preset.autoCleanSec, 12)
  } finally {
    await app.close()
    rmSync(dir, {recursive: true, force: true})
  }
})
