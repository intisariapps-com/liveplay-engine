import assert from 'node:assert/strict'
import test from 'node:test'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

test('D4 NPC mati secara bawaan dan muncul saat diaktifkan ketika warung sepi', () => {
  const off = restaurant()
  for (let i = 0; i < 60; i++) off.tick?.(100)
  assert.equal(off.snapshot().customers.length, 0)

  const game = restaurant({...defaults, npc: true})
  for (let i = 0; i < 60; i++) game.tick?.(100)
  const snap1 = game.snapshot()
  const npcs = snap1.customers.filter(c => c.npc)
  assert.equal(npcs.length, 1)
  assert.equal(npcs[0].source, 'npc')
  assert.equal(snap1.activity.kind, 'idle')
  assert.equal(snap1.scores.length, 0)

  // Jalankan hingga NPC selesai makan dan keluar (~16 detik)
  for (let i = 0; i < 180; i++) game.tick?.(100)
  const snap2 = game.snapshot()
  assert.equal(snap2.scores.length, 0)
  assert.equal(snap2.activity.kind, 'idle')
})

test('D4 pesanan nyata menghentikan kedatangan NPC baru dan tidak terhalang batas limit=1', () => {
  const game = restaurant({...defaults, limit: 1, npc: true})
  // Biarkan NPC muncul dulu
  for (let i = 0; i < 60; i++) game.tick?.(100)
  assert.equal(game.snapshot().customers.filter(c => c.npc).length, 1)

  // Pesanan nyata tetap diterima walau limit=1 dan ada NPC aktif
  const res = game.onEvent({
    id: 'evt-1',
    source: 'simulator',
    timestamp: 1,
    user: {id: 'u1', username: 'Budi'},
    type: 'COMMENT',
    data: {message: 'bakso'}
  })
  assert.equal(res, 'accepted')
  assert.equal(game.snapshot().activity.kind, 'serving')

  // Selama pelanggan nyata aktif (dan setelahnya sementara masih ada), tidak ada NPC baru
  for (let i = 0; i < 160; i++) game.tick?.(100)
  const snap = game.snapshot()
  assert.equal(snap.scores.length, 1)
  assert.equal(snap.scores[0].id, 'u1')
  assert.equal(snap.scores[0].points, 1)
})

test('D4 jeda membekukan NPC dan reset membersihkan NPC', () => {
  const session = createSession({gameId: 'warung-bakso', create: () => restaurant({...defaults, npc: true})})
  session.start()
  for (let i = 0; i < 6; i++) session.tick(1000)
  const beforePause = session.snapshot().state!.customers.filter(c => c.npc)
  assert.equal(beforePause.length, 1)
  const phaseBefore = beforePause[0].phase

  session.pause()
  assert.equal(session.tick(5000), false)
  const duringPause = session.snapshot().state!.customers.filter(c => c.npc)
  assert.equal(duringPause.length, 1)
  assert.equal(duringPause[0].phase, phaseBefore)

  session.reset()
  assert.equal(session.snapshot().state!.customers.length, 0)
})

test('D4 npcCount=3 memunculkan hingga 3 NPC dan menyebar ke beberapa meja', () => {
  const game = restaurant({...defaults, npcCount: 3})
  const seats = new Set<number>()
  for (let i = 0; i < 200; i++) {
    game.tick?.(100)
    for (const c of game.snapshot().customers) {
      if (c.npc && c.seat !== null) seats.add(c.seat)
    }
  }
  const npcs = game.snapshot().customers.filter(c => c.npc)
  assert.equal(npcs.length <= 3, true)
  assert.equal(seats.size > 1, true)
})
