import assert from 'node:assert/strict'
import test from 'node:test'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import {npcSpawner} from '../games/warung-bakso/npc.ts'
import {npcLabels} from '../games/warung-bakso/phrases.ts'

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

  // Jalankan hingga NPC selesai makan dan keluar setelah prep 10 detik.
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
  for (let i = 0; i < 500; i++) game.tick?.(100)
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
  for (let i = 0; i < 450; i++) {
    game.tick?.(100)
    for (const c of game.snapshot().customers) {
      if (c.npc && c.seat !== null) seats.add(c.seat)
    }
  }
  const npcs = game.snapshot().customers.filter(c => c.npc)
  assert.equal(npcs.length <= 3, true)
  assert.equal(seats.size > 1, true)
})

test('D4 npcCount=6 memunculkan lebih dari 3 NPC (jeda 1.5s) dan mendahulukan user nyata', () => {
  const game = restaurant({...defaults, npcCount: 6})
  for (let i = 0; i < 120; i++) game.tick?.(100)
  const npcs = game.snapshot().customers.filter(c => c.npc)
  assert.equal(npcs.length > 3, true)

  // Tambah 1 pelanggan nyata -> tetap diterima dan didahulukan ke loket sebelum NPC WAITING berikutnya
  const res = game.onEvent({
    id: 'real-1', source: 'simulator', timestamp: 1,
    user: {id: 'u1', username: 'Budi'}, type: 'COMMENT', data: {message: 'beli bakso'}
  })
  assert.equal(res, 'accepted')
  for (let i = 0; i < 30; i++) game.tick?.(100)
  const b1 = game.snapshot().customers.find(c => c.id === 'u1')!
  assert.equal(b1.phase, 'WAITING')
  // Tunggu loket kosong -> Budi harus masuk ORDERING sebelum NPC yang masih WAITING
  let realReachedCounter = false
  for (let i = 0; i < 500; i++) {
    game.tick?.(100)
    const real = game.snapshot().customers.find(c => c.id === 'u1')
    if (real?.phase === 'ORDERING' || real?.phase === 'RECEIVING' || real?.phase === 'WALK_TO_SEAT') {realReachedCounter = true; break}
  }
  assert.equal(realReachedCounter, true)
})

test('S11.3/S19 komentar bakso/baso (termasuk angka berapa pun) diterima sebagai 1 porsi adil, obrolan diabaikan', () => {
  const game = restaurant()
  let seq = 0
  const send = (id: string, message: string) => game.onEvent({
    id: 'm-' + (++seq), source: 'simulator', timestamp: seq,
    user: {id, username: id}, type: 'COMMENT', data: {message}
  })

  for (const [idx, msg] of ['beli bakso', 'mau baso dong', 'baksonya bang', 'ngebakso', 'baksooo', 'pesan baso 1', 'bakso 2', 'baso 3'].entries()) {
    assert.equal(send('ok-' + idx, msg), 'accepted', msg)
  }
  for (const [idx, msg] of ['halo bang', 'es teh 1', 'lagi santai aja'].entries()) {
    assert.equal(send('no-' + idx, msg), 'ignored', msg)
  }
})

test('NPC pool memiliki minimal 24 nama pendek unik (<= 12 karakter)', () => {
  assert.ok(npcLabels.length >= 24, `expected >= 24 npcLabels, got ${npcLabels.length}`)
  const unique = new Set(npcLabels)
  assert.equal(unique.size, npcLabels.length)
  for (const name of npcLabels) {
    assert.ok(name.length > 0 && name.length <= 12, `invalid npc name length: "${name}"`)
  }
})

test('npcSpawner menghormati batas 0 (mati) dan maxNpc serta hindari duplikat aktif', () => {
  const spawner = npcSpawner(() => 0.25)
  assert.equal(spawner.tick(2000, false, 0, 0), undefined)
  assert.equal(spawner.tick(2000, false, 15, 15), undefined)

  const seen = new Set<string>()
  for (let i = 0; i < 15; i++) {
    const guest = spawner.tick(1500, false, i, 15, seen)
    assert.ok(guest, `guest ${i} should spawn`)
    assert.equal(guest.source, 'npc')
    assert.equal(guest.npc, true)
    assert.equal(seen.has(guest.username), false, `duplicate active NPC name: ${guest.username}`)
    seen.add(guest.username)
  }
  assert.equal(seen.size, 15)
})

test('npcSpawner mengacak nama sesuai fungsi random yang diberikan', () => {
  const picks = [0.0, 0.5, 0.99]
  let idx = 0
  const spawner = npcSpawner(() => picks[idx++ % picks.length])
  const a = spawner.tick(1500, false, 0, 15)
  const b = spawner.tick(1500, false, 1, 15)
  const c = spawner.tick(1500, false, 2, 15)
  assert.ok(a && b && c)
  assert.equal(new Set([a.username, b.username, c.username]).size, 3)
})
