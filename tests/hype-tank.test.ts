import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createHypeTank,
  HYPE_RULES_V41,
  levelThresholdsForWave,
  likeTargetForWave
} from '../games/warung-bakso/hype-tank.ts'

test('V4.1 Bagian 1: rumus konversi energi (Like, Follow, BAKSO, Gift universal) & Zona Sniping 85%-99%', () => {
  assert.equal(HYPE_RULES_V41.coinToEnergy, 15)
  assert.equal(HYPE_RULES_V41.coinToBowls, 2)
  assert.equal(HYPE_RULES_V41.followEnergy, 40)
  assert.equal(HYPE_RULES_V41.chatEnergy, 6)
  assert.equal(HYPE_RULES_V41.likeRewardEnergy, 25)
  assert.deepEqual(levelThresholdsForWave(1), [100, 300, 700, 1500, 3000])
  // Wave 2 naik +12%, dan wave tinggi dibatasi maksimal 2x dasar
  assert.deepEqual(levelThresholdsForWave(2), [112, 336, 784, 1680, 3360])
  assert.deepEqual(levelThresholdsForWave(50), [200, 600, 1400, 3000, 6000])

  const tank = createHypeTank()
  // Follow (+40) + 8x BAKSO (+48) = 88 / 100 -> Zona Sniping (88% >= 85%)!
  assert.deepEqual(tank.addFollow('Dimas'), [])
  for (let i = 0; i < 8; i++) assert.deepEqual(tank.addChat('Budi'), [])
  const snap88 = tank.snapshot()
  assert.equal(snap88.energy, 88)
  assert.equal(snap88.nextLevel, 1)
  assert.equal(snap88.nextThreshold, 100)
  assert.equal(snap88.sniping, true, '88/100 (88%) wajib menyalakan zona sniping')

  // Gift receh 1 koin (+15) -> 103 -> menembus Lv.1 dengan Last-Hit @Sari!
  const bursts = tank.addGift('Sari', 1, 'Rose')
  assert.equal(bursts.length, 1)
  assert.equal(bursts[0].level, 1)
  assert.equal(bursts[0].finisher, 'Sari')
  assert.equal(tank.snapshot().unlockedLevels.includes(1), true)
  assert.equal(tank.snapshot().lastFinisher?.username, 'Sari')
  assert.equal(tank.snapshot().lastFinisher?.level, 1)
})

test('V4.1 Bagian 1: Adaptive Like Scaling (50 -> 73 -> max 1000) & Idle Decay (-20% tiap 60 dtk, lantai 50)', () => {
  assert.equal(likeTargetForWave(1), 50)
  assert.equal(likeTargetForWave(2), 73)
  assert.equal(likeTargetForWave(20), 1000)

  const tank = createHypeTank()
  // Kirim 49 Like -> belum reward; tambah 51 Like -> total 100 -> 2x reward (+50⚡)
  assert.deepEqual(tank.addLikes('Sari', 49), [])
  assert.equal(tank.snapshot().likeCount, 49)
  assert.equal(tank.snapshot().energy, 0)

  tank.addLikes('Sari', 51)
  assert.equal(tank.snapshot().energy, 50)
  assert.equal(tank.snapshot().likeCount, 0)

  // Dorong ke Wave 2 -> likeTarget naik ke 73
  tank.addGift('Sultan', 200, 'Big') // +3000 -> tembus Lv.5 -> FINALE_LOCK 6s
  tank.tick(6000)
  assert.equal(tank.snapshot().wave, 2)
  assert.equal(tank.snapshot().likeTarget, 73)

  // Sepi 60 detik tanpa ledakan -> likeTarget turun -20% (floor 50): round(73 * 0.8) = 58
  tank.tick(60000)
  assert.equal(tank.snapshot().likeTarget, 58)
  // Sepi 60 detik lagi -> round(58 * 0.8) = 46 -> dikunci lantai minimum 50
  tank.tick(60000)
  assert.equal(tank.snapshot().likeTarget, 50)
})

test('V4.1 Bagian 1: Kondisi Batas Overflow Bank (Zero Lost Coins), FINALE_LOCK (6 dtk), Wave Rollover & Drain 160/dtk', () => {
  const tank = createHypeTank()
  // Isi ke 2.800 ⚡ (kurang 200 menuju Lv.5 = 3.000)
  tank.addGift('Helper', 186, 'Gift') // 186 * 15 = 2790
  tank.addChat('Budi') // +6 = 2796
  tank.addChat('Budi') // +6 = 2802 (sudah unlock Lv.1..Lv.4)
  assert.equal(tank.snapshot().wave, 1)
  assert.deepEqual(tank.snapshot().unlockedLevels, [1, 2, 3, 4])

  // Sultan kirim Money Gun 500 koin = +7.500⚡ -> 198⚡ tembus Lv.5, sisa 7.302⚡ masuk overflowBank!
  const bursts = tank.addGift('SultanRaka', 500, 'Money Gun')
  assert.equal(bursts.some(b => b.level === 5 && b.finisher === 'SultanRaka'), true)
  const locked = tank.snapshot()
  assert.equal(locked.energy, 3000)
  assert.equal(locked.finaleLockSec, 6)
  assert.equal(locked.overflowBank, 7302)

  // Aksi masuk selama FINALE_LOCK tidak hangus -> tambah ke overflowBank!
  const duringLock = tank.addFollow('FollowerBaru') // +40⚡
  assert.deepEqual(duringLock, [])
  assert.equal(tank.snapshot().overflowBank, 7342)

  // Setelah 3 detik masih FINALE_LOCK
  assert.deepEqual(tank.tick(3000), [])
  assert.equal(tank.snapshot().wave, 1)
  assert.equal(tank.snapshot().finaleLockSec, 3)

  // Setelah 3 detik lagi (total 6 detik) -> Wave rollover ke Wave 2!
  tank.tick(3000)
  const w2 = tank.snapshot()
  assert.equal(w2.wave, 2)
  assert.equal(w2.finaleLockSec, 0)
  assert.equal(w2.energy, 0)
  assert.deepEqual(w2.unlockedLevels, [])
  assert.equal(w2.overflowBank, 7342)

  // Drain bertahap 160⚡/dtk di Wave 2 -> dalam 1 detik mengalir +160⚡ -> langsung ledakkan Lv.1 Wave 2 (ambang 112⚡)!
  const drainBursts = tank.tick(1000)
  assert.equal(drainBursts.length, 1)
  assert.equal(drainBursts[0].level, 1)
  assert.equal(tank.snapshot().energy, 160)
  assert.equal(tank.snapshot().overflowBank, 7342 - 160)
})

test('no-overflow emits one highest-level burst per event and never chains a stored burst', () => {
  const tank = createHypeTank()
  tank.setOverflowMode('no-overflow')

  const bursts = tank.addGift('Sultan', 500, 'Money Gun')
  assert.equal(bursts.length, 1, 'satu gift yang menembus banyak level hanya boleh mengeluarkan satu ledakan')
  assert.equal(bursts[0].level, 5, 'ledakan tunggal mewakili level tertinggi yang dicapai')
  assert.equal(bursts[0].isFinale, true)
  assert.deepEqual(tank.snapshot().unlockedLevels, [1, 2, 3, 4, 5], 'level yang dilompati tetap tercatat terbuka')
  assert.equal(tank.snapshot().overflowBank, 0, 'energi sisa tidak dibawa ke wave berikutnya')

  assert.deepEqual(tank.tick(6000), [], 'pergantian wave tidak boleh memicu ledakan susulan dari gift yang sama')
  assert.equal(tank.snapshot().wave, 2)
  assert.equal(tank.snapshot().overflowBank, 0)
})

test('V4.1 Bagian 2: integrasi play.ts (3 Signature Bypass, Wave Rollover tanpa reset Sultan Bakso, Kudeta Takhta & toggle giftMode)', async () => {
  const {createSession} = await import('../packages/core/index.ts')
  const {restaurant} = await import('../games/warung-bakso/play.ts')
  const {defaults} = await import('../games/warung-bakso/preset.ts')
  const {V4_COIN_TIERS, V4_SIGNATURE_BYPASS, simulatorGift} = await import('../games/warung-bakso/gifts.ts')

  assert.equal(V4_COIN_TIERS.length, 4)
  assert.equal(V4_SIGNATURE_BYPASS.length, 3)

  const s = createSession({gameId: 'warung-bakso', create: () => restaurant({...defaults, hypeOverflowCap: 'unlimited'})})
  s.start()
  const sid = s.snapshot().sessionId
  assert.equal(s.snapshot().state?.giftMode, 'v4-hype')

  // Follow -> +40⚡ & +2 porsi ke Dimas (#1 pertama)
  s.dispatch({id: 'f1', source: 'simulator', timestamp: 1, user: {id: 'u1', username: 'Dimas'}, type: 'FOLLOW', data: {}}, sid)
  assert.equal(s.snapshot().state?.hype?.energy, 40)
  assert.equal(s.snapshot().state?.scores[0]?.username, 'Dimas')
  assert.equal(s.snapshot().state?.scores[0]?.points, 2)

  // Signature Bypass Cabai (1 koin) -> memicu chili, membuka VIP, dan tidak menambah Hype bersama
  const chili = simulatorGift('chili')
  s.dispatch({id: 'ch1', source: 'simulator', timestamp: 2, user: {id: 'u2', username: 'Sari'}, type: 'GIFT', data: {...chili, count: 1, streakId: 'ch1', final: true}}, sid)
  assert.equal(s.snapshot().state?.giftScene?.key, 'chili')
  assert.equal(s.snapshot().state?.hype?.energy, 40)

  // SultanRaka kirim Money Gun (500 koin = +7.500⚡ & +1.000 porsi) -> Kudeta Takhta + Lv.5 Finale + overflowBank!
  const mg = simulatorGift('moneygun')
  s.dispatch({id: 'mg1', source: 'simulator', timestamp: 3, user: {id: 'u3', username: 'SultanRaka'}, type: 'GIFT', data: {...mg, count: 1, streakId: 'mg1', final: true}}, sid)
  const stFinale = s.snapshot().state!
  assert.equal(stFinale.hype?.finaleLockSec, 6)
  assert.ok((stFinale.hype?.overflowBank ?? 0) > 4000, 'sisa energi Money Gun wajib masuk overflowBank')
  assert.equal(stFinale.hype?.crownCoup?.username, 'SultanRaka', 'pergantian #1 wajib memicu Kudeta Takhta')
  assert.equal(stFinale.fever?.active, true, 'Lv.5 wajib mengaktifkan FEVER 2x')

  // Lewati 6 detik FINALE_LOCK -> masuk Wave 2, tetapi skor SultanRaka TIDAK reset!
  for (let i = 0; i < 6; i++) s.tick(1000)
  const stWave2 = s.snapshot().state!
  assert.equal(stWave2.hype?.wave, 2)
  assert.equal(stWave2.scores[0]?.username, 'SultanRaka')
  assert.ok((stWave2.scores[0]?.points ?? 0) >= 1000, 'skor Sultan Bakso wajib permanen lintas Wave')

  // Toggle live ke v3-legacy tanpa reset sesi
  assert.equal(s.configure({cooldown: 0, giftMode: 'v3-legacy'}), true)
  assert.equal(s.snapshot().state?.giftMode, 'v3-legacy')
})
