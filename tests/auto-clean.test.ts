import assert from 'node:assert/strict'
import test from 'node:test'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults, isLiveRules, isPreset} from '../games/warung-bakso/preset.ts'

function orderEvent(id: string, message = 'bakso') {
  return {
    id: `evt-${id}-${message}`,
    source: 'simulator' as const,
    timestamp: 1,
    user: {id, username: id},
    type: 'COMMENT' as const,
    data: {message}
  }
}

test('S14 defaults baru memakai maxBowls=3, autoCleanSec=5 dan preset lama tetap valid', () => {
  assert.equal(defaults.maxBowls, 3)
  assert.equal(defaults.autoCleanSec, 5)
  assert.equal(isPreset(defaults), true)
  assert.equal(isPreset({...defaults, maxBowls: 0, autoCleanSec: 15}), true)
  assert.equal(isLiveRules({cooldown: 0, maxBowls: 0, autoCleanSec: 15}), true)
  assert.equal(isLiveRules({cooldown: 0, maxBowls: 3, autoCleanSec: 5}), true)

  const legacy = restaurant({...defaults, maxBowls: 0, autoCleanSec: 15})
  assert.equal(legacy.onEvent(orderEvent('u1')), 'accepted')
  for (let i = 0; i < 160; i++) legacy.tick?.(100)
  const snap = legacy.snapshot()
  assert.equal(snap.scores[0].points, 1)
  assert.ok(snap.tables.every(t => t.bowls === 0 && !t.spilled))
})

test('S14 auto-clean membersihkan meja kosong kotor sebelum sempat tumpah', () => {
  const game = restaurant({...defaults, maxBowls: 3, autoCleanSec: 5})
  assert.equal(game.onEvent(orderEvent('u1')), 'accepted')
  for (let i = 0; i < 160; i++) game.tick?.(100)

  let snap = game.snapshot()
  const dirtyIdx = snap.tables.findIndex(t => t.bowls === 1)
  assert.ok(dirtyIdx >= 0)
  assert.equal(snap.tables[dirtyIdx].spilled, false)

  // Setelah ~5 detik tanpa klik host, koki mulai membersihkan meja kotor itu
  for (let i = 0; i < 50; i++) game.tick?.(100)
  snap = game.snapshot()
  assert.equal(snap.chef.phase, 'clean')
  assert.equal(snap.chef.targetSeat, dirtyIdx)

  // Selesai bersih (4s) -> mangkuk kembali 0, tanpa poin tambahan
  for (let i = 0; i < 40; i++) game.tick?.(100)
  snap = game.snapshot()
  assert.equal(snap.tables[dirtyIdx].bowls, 0)
  assert.equal(snap.tables[dirtyIdx].spilled, false)
  assert.equal(snap.chef.cleanups, 1)
  assert.equal(snap.scores.length, 1)
})

test('S14 satu meja tumpah hanya menutup meja itu, pelanggan tetap duduk di meja lain', () => {
  const game = restaurant({...defaults, maxBowls: 1, autoCleanSec: 0})
  assert.equal(game.onEvent(orderEvent('u1')), 'accepted')
  for (let i = 0; i < 160; i++) game.tick?.(100)

  const spilledIdx = game.snapshot().tables.findIndex(t => t.spilled)
  assert.ok(spilledIdx >= 0)

  // Pelanggan ke-2 tetap bisa duduk di meja lain yang tersedia
  assert.equal(game.onEvent(orderEvent('u2')), 'accepted')
  for (let i = 0; i < 160; i++) game.tick?.(100)
  const snap = game.snapshot()
  assert.equal(snap.scores.find(s => s.id === 'u2')?.points, 1)
  assert.equal(snap.tables.filter(t => t.spilled).length, 2)
})

test('S14 semua meja tumpah/terisi menahan RECEIVING, lalu lanjut saat satu meja dibersihkan', () => {
  const game = restaurant({...defaults, maxBowls: 1, autoCleanSec: 0})
  for (const id of ['u1', 'u2', 'u3', 'u4']) {
    assert.equal(game.onEvent(orderEvent(id)), 'accepted')
    for (let i = 0; i < 160; i++) game.tick?.(100)
  }
  assert.ok(game.snapshot().tables.every(t => t.spilled))

  // Pelanggan ke-5 menunggu di RECEIVING karena semua 4 meja spilled
  assert.equal(game.onEvent(orderEvent('u5')), 'accepted')
  for (let i = 0; i < 100; i++) game.tick?.(100)
  const waiting = game.snapshot().customers.find(c => c.id === 'u5')!
  assert.equal(waiting.phase, 'RECEIVING')
  assert.equal(waiting.seat, null)

  // Bersihkan satu meja -> pelanggan ke-5 langsung duduk dan selesai makan
  assert.equal(game.hostAction('clean'), true)
  for (let i = 0; i < 160; i++) game.tick?.(100)
  assert.equal(game.snapshot().scores.find(s => s.id === 'u5')?.points, 1)
})

test('S14 meja yang sedang diduduki atau dituju pelanggan tidak dibersihkan', () => {
  const game = restaurant({...defaults, maxBowls: 3, autoCleanSec: 0})
  assert.equal(game.onEvent(orderEvent('c1')), 'accepted')
  for (let i = 0; i < 160; i++) game.tick?.(100)
  // Meja 0 punya 1 mangkuk, meja 1..3 punya 0.
  // Sekarang c2, c3, c4 duduk di meja 1, 2, 3, lalu c5 duduk di meja 0 (WALK_TO_SEAT)
  assert.equal(game.onEvent(orderEvent('c2')), 'accepted')
  assert.equal(game.onEvent(orderEvent('c3')), 'accepted')
  assert.equal(game.onEvent(orderEvent('c4')), 'accepted')
  assert.equal(game.onEvent(orderEvent('c5')), 'accepted')
  let reachedSeat0 = false
  for (let i = 0; i < 200; i++) {
    game.tick?.(100)
    const c5 = game.snapshot().customers.find(c => c.id === 'c5')
    if (c5 && c5.seat === 0 && (c5.phase === 'WALK_TO_SEAT' || c5.phase === 'EATING')) {
      reachedSeat0 = true
      break
    }
  }
  assert.equal(reachedSeat0, true)
  // Aktifkan autoCleanSec=1 -> meja 0 yang sedang diduduki/dituju c5 tidak boleh dibersihkan
  assert.equal(game.configure?.({cooldown: 0, maxBowls: 3, autoCleanSec: 1}), true)
  for (let i = 0; i < 20; i++) {
    game.tick?.(100)
    const snap = game.snapshot()
    const c5Now = snap.customers.find(c => c.id === 'c5')
    if (c5Now?.seat === 0 && snap.chef.phase === 'clean') {
      assert.notEqual(snap.chef.targetSeat, 0)
    }
  }
})

test('S14 komentar bersih dan hostAction saat semua bersih diabaikan tanpa inspect dan tanpa menahan antrean', () => {
  const game = restaurant({...defaults, maxBowls: 3, autoCleanSec: 5})
  assert.equal(game.onEvent(orderEvent('u1', 'bersih')), 'ignored')
  assert.equal(game.hostAction('clean'), false)
  assert.equal(game.snapshot().chef.phase, 'idle')

  // Pelanggan baru tidak tertahan
  assert.equal(game.onEvent(orderEvent('u2', 'bakso')), 'accepted')
  for (let i = 0; i < 70; i++) game.tick?.(100)
  const u2 = game.snapshot().customers.find(c => c.id === 'u2')!
  assert.notEqual(u2.seat, null)
})

test('S14 spam bersih saat koki sibuk tidak membuat pekerjaan ganda', () => {
  const game = restaurant({...defaults, maxBowls: 3, autoCleanSec: 0})
  assert.equal(game.onEvent(orderEvent('u1')), 'accepted')
  for (let i = 0; i < 160; i++) game.tick?.(100)

  assert.equal(game.onEvent(orderEvent('u2', 'bersih')), 'accepted')
  assert.equal(game.snapshot().chef.phase, 'clean')

  assert.equal(game.onEvent(orderEvent('u3', 'bersih')), 'ignored')
  assert.equal(game.hostAction('clean'), false)

  for (let i = 0; i < 65; i++) game.tick?.(100)
  assert.equal(game.snapshot().chef.cleanups, 1)
  assert.equal(game.snapshot().chef.phase, 'idle')
})

test('S14 pause membekukan timer auto-clean dan reset mengosongkan timer serta mangkuk', () => {
  const session = createSession({
    gameId: 'warung-bakso',
    create: () => restaurant({...defaults, maxBowls: 3, autoCleanSec: 5})
  })
  session.start()
  session.dispatch(orderEvent('u1'), session.snapshot().sessionId)
  for (let i = 0; i < 13; i++) session.tick(1000)
  assert.ok(session.snapshot().state!.tables.some(t => t.bowls === 1))

  // Tunggu 2 detik lagi (total 3 detik akumulasi), lalu pause 10 detik -> belum boleh mulai bersih
  for (let i = 0; i < 2; i++) session.tick(1000)
  assert.equal(session.snapshot().state!.chef.phase, 'idle')
  session.pause()
  assert.equal(session.tick(10000), false)
  assert.equal(session.snapshot().state!.chef.phase, 'idle')

  // Resume dan tunggu 2 detik -> mulai bersih
  session.resume()
  for (let i = 0; i < 2; i++) session.tick(1000)
  assert.equal(session.snapshot().state!.chef.phase, 'clean')

  // Reset -> kembali idle dan semua meja bersih
  session.reset()
  const state = session.snapshot().state!
  assert.equal(state.chef.phase, 'idle')
  assert.ok(state.tables.every(t => t.bowls === 0 && !t.spilled))
})
