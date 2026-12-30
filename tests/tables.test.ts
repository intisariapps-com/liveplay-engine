import assert from 'node:assert/strict'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {createSession} from '../packages/core/index.ts'
import {buildServer} from '../apps/server/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

test('S11 maxBowls=0 tidak menumpuk mangkuk dan tidak menghentikan antrean', () => {
  const game = restaurant({...defaults, maxBowls: 0})
  assert.equal(game.onEvent({
    id: 'e1', source: 'simulator', timestamp: 1,
    user: {id: 'u1', username: 'Budi'}, type: 'COMMENT', data: {message: 'bakso'}
  }), 'accepted')
  for (let i = 0; i < 160; i++) game.tick?.(100)
  const snap = game.snapshot()
  assert.equal(snap.scores[0].points, 1)
  assert.ok(snap.tables.every(t => t.bowls === 0 && !t.spilled))
})

test('S14 mangkuk menumpuk hingga tumpah hanya menutup meja itu, lalu dibersihkan via komentar bersih', () => {
  const game = restaurant({...defaults, maxBowls: 2, autoCleanSec: 0})
  const order = (id: string) => game.onEvent({
    id: 'o-' + id, source: 'simulator', timestamp: 1,
    user: {id, username: id}, type: 'COMMENT', data: {message: 'bakso'}
  })

  // 6 pelanggan berurutan menyebar ke 6 slot kursi (1 mangkuk per slot), pelanggan ke-7 menumpahkan 1 slot
  for (const id of ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7']) {
    assert.equal(order(id), 'accepted')
    for (let i = 0; i < 160; i++) game.tick?.(100)
  }
  let snap = game.snapshot()
  assert.ok(snap.tables.every(t => t.bowls >= 1))
  const dirty = snap.tables.findIndex(t => t.spilled)
  assert.ok(dirty >= 0)
  assert.equal(snap.tables[dirty].bowls, 2)

  // Pelanggan 8 tetap dapat duduk di slot lain yang belum spilled
  assert.equal(order('u8'), 'accepted')
  for (let i = 0; i < 160; i++) game.tick?.(100)
  snap = game.snapshot()
  assert.equal(snap.scores.find(s => s.id === 'u8')?.points, 1)

  // Komentar 'bersih' memicu koki keluar membersihkan meja paling kotor (spilled) tanpa poin
  assert.equal(game.onEvent({
    id: 'clean-1', source: 'simulator', timestamp: 2,
    user: {id: 'u9', username: 'Sari'}, type: 'COMMENT', data: {message: '  BERSIH '}
  }), 'accepted')
  assert.equal(game.snapshot().chef.phase, 'clean')
  assert.equal(game.snapshot().chef.targetSeat, dirty)

  // Selesaikan pembersihan (4 detik)
  for (let i = 0; i < 65; i++) game.tick?.(100)
  snap = game.snapshot()
  assert.equal(snap.tables[dirty].spilled, false)
  assert.equal(snap.tables[dirty].bowls, 0)
  assert.equal(snap.scores.some(s => s.id === 'u9'), false)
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
  const dirty = session.snapshot().state!.tables.findIndex(t => t.spilled)
  assert.ok(dirty >= 0)

  // Jeda 6 detik -> timer auto-clean membeku
  session.pause()
  assert.equal(session.tick(6000), false)
  assert.equal(session.snapshot().state!.tables[dirty].spilled, true)
  assert.equal(session.snapshot().state!.chef.phase, 'idle')

  // Lanjutkan -> setelah 5 detik auto-clean mulai, lalu 4 detik selesai
  session.resume()
  for (let i = 0; i < 5; i++) session.tick(1000)
  assert.equal(session.snapshot().state!.chef.phase, 'clean')
  for (let i = 0; i < 4; i++) session.tick(1000)
  assert.equal(session.snapshot().state!.tables[dirty].spilled, false)
  assert.equal(session.snapshot().state!.tables[dirty].bowls, 0)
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

test('S14 bersih saat semua meja bersih diabaikan tanpa inspect, saat ada bowls>0 membersihkan meja bermangkuk', () => {
  const session = createSession({
    gameId: 'warung-bakso',
    create: () => restaurant({...defaults, maxBowls: 5, autoCleanSec: 0})
  })
  session.start()

  // Meja bersih semua -> komentar bersih diabaikan tanpa inspect dan tanpa menahan antrean
  assert.equal(session.dispatch({
    id: 'b1', source: 'simulator', timestamp: 1,
    user: {id: 'u1', username: 'Budi'}, type: 'COMMENT', data: {message: 'bersih'}
  }, session.snapshot().sessionId), 'ignored')
  assert.equal(session.snapshot().state!.chef.phase, 'idle')

  assert.equal(session.dispatch({
    id: 'o1', source: 'simulator', timestamp: 3,
    user: {id: 'u3', username: 'Andi'}, type: 'COMMENT', data: {message: 'bakso'}
  }, session.snapshot().sessionId), 'accepted')

  // Andi tidak tertahan dan selesai makan (1 mangkuk di salah satu meja)
  for (let i = 0; i < 16; i++) session.tick(1000)
  assert.equal(session.snapshot().state!.tables.some(t => t.bowls === 1), true)

  // Sekarang ada bowls > 0 (belum spilled) -> komentar bersih memicu clean, spam ditolak
  assert.equal(session.dispatch({
    id: 'b3', source: 'simulator', timestamp: 4,
    user: {id: 'u4', username: 'Dina'}, type: 'COMMENT', data: {message: 'bersih'}
  }, session.snapshot().sessionId), 'accepted')
  assert.equal(session.snapshot().state!.chef.phase, 'clean')
  assert.equal(session.dispatch({
    id: 'b4', source: 'simulator', timestamp: 5,
    user: {id: 'u5', username: 'Eka'}, type: 'COMMENT', data: {message: 'bersih'}
  }, session.snapshot().sessionId), 'ignored')

  for (let i = 0; i < 5; i++) session.tick(1000)
  assert.equal(session.snapshot().state!.tables.every(t => t.bowls === 0), true)

  session.reset()
  assert.equal(session.snapshot().state!.chef.phase, 'idle')
})
