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
  for (let i = 0; i < 260; i++) legacy.tick?.(100)
  const snap = legacy.snapshot()
  assert.equal(snap.scores[0].points, 1)
  assert.ok(snap.tables.every(t => t.bowls === 0 && !t.spilled))
})

test('WB-CHALLENGE-LIVE: tantangan aktif secara default dan interval menerima batas 60–600 detik', () => {
  assert.equal(defaults.microChallengesEnabled, true)
  assert.equal(defaults.microChallengeIntervalSec, 120)
  assert.equal(isLiveRules({microChallengesEnabled: false, microChallengeIntervalSec: 60}), true)
  assert.equal(isLiveRules({microChallengeIntervalSec: 600}), true)
  assert.equal(isLiveRules({microChallengeIntervalSec: 59}), false)
  assert.equal(isLiveRules({microChallengeIntervalSec: 601}), false)
})

test('S14 auto-clean membersihkan meja kosong kotor sebelum sempat tumpah', () => {
  const game = restaurant({...defaults, maxBowls: 3, autoCleanSec: 5})
  assert.equal(game.onEvent(orderEvent('u1')), 'accepted')
  for (let i = 0; i < 260; i++) game.tick?.(100)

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
  for (let i = 0; i < 260; i++) game.tick?.(100)

  const spilledIdx = game.snapshot().tables.findIndex(t => t.spilled)
  assert.ok(spilledIdx >= 0)

  // Pelanggan ke-2 tetap bisa duduk di meja lain yang tersedia
  assert.equal(game.onEvent(orderEvent('u2')), 'accepted')
  for (let i = 0; i < 260; i++) game.tick?.(100)
  const snap = game.snapshot()
  assert.equal(snap.scores.find(s => s.id === 'u2')?.points, 1)
  assert.equal(snap.tables.filter(t => t.spilled).length, 2)
})

test('S14 semua meja tumpah/terisi menahan RECEIVING, lalu lanjut saat satu meja dibersihkan', () => {
  const game = restaurant({...defaults, maxBowls: 1, autoCleanSec: 0})
  for (let n = 1; n <= 12; n++) {
    assert.equal(game.onEvent(orderEvent(`u${n}`)), 'accepted')
    for (let i = 0; i < 260; i++) game.tick?.(100)
  }
  assert.ok(game.snapshot().tables.every(t => t.spilled))

  // Pelanggan ke-13 menunggu di RECEIVING karena semua 12 kursi spilled
  assert.equal(game.onEvent(orderEvent('u13')), 'accepted')
  for (let i = 0; i < 100; i++) game.tick?.(100)
  const waiting = game.snapshot().customers.find(c => c.id === 'u13')!
  assert.equal(waiting.phase, 'RECEIVING')
  assert.equal(waiting.seat, null)

  // Bersihkan satu meja -> pelanggan ke-13 langsung duduk dan selesai makan
  assert.equal(game.hostAction('clean'), true)
  for (let i = 0; i < 260; i++) game.tick?.(100)
  assert.equal(game.snapshot().scores.find(s => s.id === 'u13')?.points, 1)
})

test('S14 meja yang sedang diduduki atau dituju pelanggan tidak dibersihkan', () => {
  const game = restaurant({...defaults, maxBowls: 3, autoCleanSec: 0})
  assert.equal(game.onEvent(orderEvent('c1')), 'accepted')
  for (let i = 0; i < 260; i++) game.tick?.(100)
  // Slot 0 punya 1 mangkuk, slot 1..11 punya 0.
  // Sekarang c2..c12 duduk di slot 1..11, lalu c13 duduk di slot 0 (WALK_TO_SEAT)
  for (let n = 2; n <= 13; n++) {
    assert.equal(game.onEvent(orderEvent(`c${n}`)), 'accepted')
  }
  let reachedSeat0 = false
  for (let i = 0; i < 1800; i++) {
    game.tick?.(100)
    const c13 = game.snapshot().customers.find(c => c.id === 'c13')
    if (c13 && c13.seat === 0 && (c13.phase === 'WALK_TO_SEAT' || c13.phase === 'EATING')) {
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
  for (let i = 0; i < 170; i++) game.tick?.(100)
  const u2 = game.snapshot().customers.find(c => c.id === 'u2')!
  assert.notEqual(u2.seat, null)
})

test('S14 spam bersih saat koki sibuk tidak membuat pekerjaan ganda', () => {
  const game = restaurant({...defaults, maxBowls: 3, autoCleanSec: 0})
  assert.equal(game.onEvent(orderEvent('u1')), 'accepted')
  for (let i = 0; i < 260; i++) game.tick?.(100)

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
  for (let i = 0; i < 23; i++) session.tick(1000)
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

test('S14-LONG-TABLE: 1x BERSIH menyapu seluruh slot kosong kotor di 1 meja panjang (6 kursi se-sisi) sekaligus', () => {
  const game = restaurant({...defaults, maxBowls: 1, autoCleanSec: 0, npcCount: 0})
  // Isi 4 pelanggan sampai semua selesai makan & meninggalkan mangkuk tumpah di kedua sisi meja panjang
  for (let n = 1; n <= 4; n++) {
    game.onEvent(orderEvent(`lt-${n}`))
    for (let i = 0; i < 26; i++) game.tick?.(1000)
  }
  const before = game.snapshot().tables
  const leftDirtyBefore = before.filter((t, i) => i % 2 === 0 && t.bowls > 0).length
  const rightDirtyBefore = before.filter((t, i) => i % 2 === 1 && t.bowls > 0).length
  assert.ok(leftDirtyBefore >= 2 && rightDirtyBefore >= 2, `Kedua meja panjang harus punya >=2 slot kotor (kiri=${leftDirtyBefore}, kanan=${rightDirtyBefore})`)

  // 1x BERSIH -> seluruh slot kosong kotor di 1 meja panjang yang disapu langsung bersih (0), meja seberangnya tetap utuh
  assert.equal(game.onEvent({id: 'clean-long-1', source: 'simulator', type: 'COMMENT', user: {id: 'u-clean', username: 'Budi'}, data: {message: 'bersih'}, timestamp: Date.now()}), 'accepted')
  for (let i = 0; i < 5; i++) game.tick?.(1000)
  const after = game.snapshot().tables
  const leftDirtyAfter = after.filter((t, i) => i % 2 === 0 && t.bowls > 0).length
  const rightDirtyAfter = after.filter((t, i) => i % 2 === 1 && t.bowls > 0).length
  assert.ok(
    (leftDirtyAfter === 0 && rightDirtyAfter === rightDirtyBefore) ||
    (rightDirtyAfter === 0 && leftDirtyAfter === leftDirtyBefore),
    `1x BERSIH wajib membersihkan 1 meja panjang utuh (kiri=${leftDirtyAfter}, kanan=${rightDirtyAfter})`
  )
})

test('S14-AUTOCLEAN-REGISTRY: mergeLiveRules menyimpan live rules Mod8 & sampleChefClean keluar lewat samping gerobak (|x|>=3.5)', async () => {
  const {getGame} = await import('../games/registry.ts')
  const {sampleChefClean} = await import('../apps/renderer-warung-bakso/chef.ts')
  const wb = getGame('warung-bakso')!
  const merged = wb.mergeLiveRules!(wb.defaultPreset, {
    hypeOverflowCap: 'no-overflow',
    autoTimeoutMode: 'STRICT_PAY',
    dashAnimsEnabled: true,
    dashAnimationMode: 'SLIP_FALL',
    eatDurationSec: 27,
    nonFollowerOrderLimit: 0,
    menuStyle: 'minimal-fyp',
    joinCooldownSec: 45
  }) as Record<string, unknown>
  assert.equal(merged.hypeOverflowCap, 'no-overflow')
  assert.equal(merged.autoTimeoutMode, 'STRICT_PAY')
  assert.equal(merged.dashAnimsEnabled, true)
  assert.equal(merged.dashAnimationMode, 'SLIP_FALL')
  assert.equal(merged.eatDurationSec, 27)
  assert.equal(merged.nonFollowerOrderLimit, 0)
  assert.equal(merged.menuStyle, 'minimal-fyp')
  assert.equal(merged.joinCooldownSec, 45)

  // Saat keluar dari gerobak (p=0.14), koki wajib melewati samping luar gerobak (|x| >= 3.5) agar tidak menembus dinding depan
  const sideLeft = sampleChefClean(0, 0.14)
  assert.ok(sideLeft.x <= -3.5, `Koki wajib lewat samping kiri gerobak (aktual x=${sideLeft.x})`)
  const sideRight = sampleChefClean(1, 0.14)
  assert.ok(sideRight.x >= 3.5, `Koki wajib lewat samping kanan gerobak (aktual x=${sideRight.x})`)
  const legacyMerged=wb.mergeLiveRules!(wb.defaultPreset,{dashAnimsEnabled:false}) as Record<string,unknown>
  assert.equal(legacyMerged.dashAnimationMode,'off','boolean lama tetap memetakan ke mode pose baru')
})
