import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createPanjatHypeTank,
  PANJAT_HYPE_RULES_V2,
  panjatLevelThresholdsForWave,
  panjatLikeTargetForWave
} from '../games/panjat-pinang/hype-tank.ts'

test('Panjat V2 Bagian 1: konversi energi (Like, Follow, NAIK, LICIN, Gift 1k=+15⚡) & Zona Sniping 85%-99%', () => {
  assert.equal(PANJAT_HYPE_RULES_V2.coinToEnergy, 15)
  assert.equal(PANJAT_HYPE_RULES_V2.followEnergy, 40)
  assert.equal(PANJAT_HYPE_RULES_V2.naikEnergy, 6)
  assert.equal(PANJAT_HYPE_RULES_V2.licinEnergy, 4)
  assert.deepEqual(panjatLevelThresholdsForWave(1), [100, 300, 700, 1500, 3000])
  assert.deepEqual(panjatLevelThresholdsForWave(2), [112, 336, 784, 1680, 3360])
  assert.equal(panjatLikeTargetForWave(1), 50)
  assert.equal(panjatLikeTargetForWave(2), 73)
  assert.equal(panjatLikeTargetForWave(20), 1000)

  const tank = createPanjatHypeTank()
  assert.deepEqual(tank.addFollow('Dimas'), []) // +40
  assert.deepEqual(tank.addLikes('Sari', 50), []) // +25 -> 65
  for (let i = 0; i < 3; i++) tank.addNaik('Budi') // +18 -> 83
  tank.addLicin('Tono') // +4 -> 87 / 100 (87% >= 85% -> Zona Sniping!)
  const sn = tank.snapshot()
  assert.equal(sn.energy, 87)
  assert.equal(sn.sniping, true)

  const bursts = tank.addGift('Rina', 1) // +15 -> 102 -> Lv.1!
  assert.equal(bursts.length, 1)
  assert.equal(bursts[0].level, 1)
  assert.equal(bursts[0].finisher, 'Rina')
  assert.equal(bursts[0].giftKey, 'jarihati')
  assert.equal(tank.snapshot().lastFinisher?.username, 'Rina')
})

test('Panjat V2 Bagian 1: Overflow Bank (Zero Lost Coins), FINALE_LOCK 6 dtk, Wave Rollover, Drain 160/dtk & Idle Decay', () => {
  const tank = createPanjatHypeTank()
  // Gift 500 koin = +7.500⚡ -> tembus Lv.1..Lv.5 (3.000), sisa 4.500⚡ masuk overflowBank + FINALE_LOCK 6 dtk!
  const bursts = tank.addGift('SultanRaka', 500)
  assert.equal(bursts.length, 5)
  assert.equal(bursts[4].level, 5)
  assert.equal(bursts[4].giftKey, 'galaxy')
  assert.equal(bursts[4].isFinale, true)
  assert.equal(tank.snapshot().finaleLockSec, 6)
  assert.equal(tank.snapshot().overflowBank, 4500)

  // Aksi masuk saat FINALE_LOCK tetap aman di overflowBank
  assert.deepEqual(tank.addFollow('FollowerBaru'), [])
  assert.equal(tank.snapshot().overflowBank, 4540)

  // Lewati 6 detik FINALE_LOCK -> masuk Wave 2!
  tank.tick(6000)
  assert.equal(tank.snapshot().wave, 2)
  assert.equal(tank.snapshot().likeTarget, 73)
  assert.equal(tank.snapshot().energy, 0)

  // Drain bertahap 160⚡/dtk di Wave 2 (hanya saat isClimbing=true)
  assert.deepEqual(tank.tick(1000, false), [], 'saat bukan CLIMBING overflow ditahan aman')
  const drained = tank.tick(1000, true)
  assert.equal(drained.length, 1)
  assert.equal(drained[0].level, 1)
  assert.equal(tank.snapshot().energy, 160)
  assert.equal(tank.snapshot().overflowBank, 4540 - 160)

  // Idle Decay saat sepi 60 dtk pada tangki tanpa overflow
  const t2 = createPanjatHypeTank()
  t2.addGift('A', 200) // 3000 pas -> overflow 0
  t2.tick(6000) // Wave 2, likeTarget 73
  assert.equal(t2.snapshot().likeTarget, 73)
  t2.tick(60000, true) // -20% -> 58
  assert.equal(t2.snapshot().likeTarget, 58)
  t2.tick(60000, true) // floor 50
  assert.equal(t2.snapshot().likeTarget, 50)
})
