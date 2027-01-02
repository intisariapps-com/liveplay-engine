import {confirmPanjatPresence} from './helpers/panjat-presence.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import {createSession} from '../packages/core/index.ts'
import {oilSlipRatePerSec, effectiveOilSlipPerSec, TURN_START_GRACE_SEC, PRIZES_17AN, pickPrize17an, computeGiftPhysics} from '../games/panjat-pinang/physics.ts'
import {panjatPinang} from '../games/panjat-pinang/play.ts'
import {panjatDefaults} from '../games/panjat-pinang/preset.ts'
import {simulatorPanjatGift} from '../games/panjat-pinang/gifts.ts'

test('v0.2.0-beta physics: 4 zona kadar oli 0-100%, grace period 4 detik, 5 hadiah 17-an, dan efek 14 gift Helper vs Troll', () => {
  assert.equal(oilSlipRatePerSec(15), 0.12)
  assert.equal(oilSlipRatePerSec(35), 0.16)
  assert.equal(oilSlipRatePerSec(60), 0.24)
  assert.equal(oilSlipRatePerSec(85), 0.38)
  assert.equal(TURN_START_GRACE_SEC, 4)
  assert.equal(effectiveOilSlipPerSec(35, 2), 0.04)
  assert.equal(effectiveOilSlipPerSec(35, 5), 0.16)
  assert.equal(PRIZES_17AN.length, 5)
  assert.equal(pickPrize17an(0).id, PRIZES_17AN[0].id)

  const jh = computeGiftPhysics('jarihati', 1, 5, false)
  assert.equal(jh.heightDelta, 1.5)
  assert.equal(jh.oilDelta, -18)

  const donat = computeGiftPhysics('donat', 1, 8, false)
  assert.equal(donat.oilDelta, 30)
  assert.ok(donat.heightDelta < 0)
  assert.equal(donat.triggerCliffhanger, true)

  // Saat shield aktif, serangan Troll diblokir total
  const blocked = computeGiftPhysics('corgi', 1, 8, true)
  assert.equal(blocked.heightDelta, 0)
  assert.equal(blocked.triggerCliffhanger, false)
})

test('v0.2.0-beta 4-State Machine: WIN_SUMMIT (5s) -> HANDOVER (2s, oli turun 40%) -> pemanjat berikutnya + GiftBuffer', () => {
  const s = createSession({gameId: 'panjat-pinang', create: () => panjatPinang({...panjatDefaults, giftMode: 'v1-legacy'})})
  s.start()
  const sid = s.snapshot().sessionId

  // 2 peserta antre via Rose 1k
  const rose = simulatorPanjatGift('rose')
  s.dispatch({id: 'r1', source: 'simulator', timestamp: 1, user: {id: 'u1', username: 'Budi'}, type: 'GIFT', data: {...rose, count: 1, streakId: 'r1', final: true}}, sid)
  confirmPanjatPresence(s, 'u1', 'Budi')
  s.dispatch({id: 'r2', source: 'simulator', timestamp: 2, user: {id: 'u2', username: 'Sari'}, type: 'GIFT', data: {...rose, count: 1, streakId: 'r2', final: true}}, sid)
  assert.equal(s.snapshot().state?.climber?.username, 'Budi')
  assert.equal(s.snapshot().state?.queue[0]?.username, 'Sari')

  // Budi naik dulu ke >= 7m (via Money Gun + habiskan shield 6 dtk), lalu Troll siram Donat Oli
  const mg = simulatorPanjatGift('moneygun')
  s.dispatch({id: 'mg1', source: 'simulator', timestamp: 2, user: {id: 'u1', username: 'Budi'}, type: 'GIFT', data: {...mg, count: 1, streakId: 'mg1', final: true}}, sid)
  for (let i = 0; i < 7; i++) s.tick(1000)

  const donat = simulatorPanjatGift('donat')
  s.dispatch({id: 'd1', source: 'simulator', timestamp: 3, user: {id: 'u3', username: 'Troll'}, type: 'GIFT', data: {...donat, count: 1, streakId: 'd1', final: true}}, sid)
  const oilBeforeWin = s.snapshot().state!.oilLevel
  assert.ok(oilBeforeWin >= 40)

  // Kirim Galaxy (menyelamatkan cliffhanger + melesat ke puncak 15m -> WIN_SUMMIT 5 dtk)
  const gx = simulatorPanjatGift('galaxy')
  s.dispatch({id: 'g1', source: 'simulator', timestamp: 4, user: {id: 'u1', username: 'Budi'}, type: 'GIFT', data: {...gx, count: 1, streakId: 'g1', final: true}}, sid)
  s.dispatch({id: 'g2', source: 'simulator', timestamp: 5, user: {id: 'u1', username: 'Budi'}, type: 'GIFT', data: {...gx, count: 1, streakId: 'g2', final: true}}, sid)
  s.dispatch({id: 'g3', source: 'simulator', timestamp: 6, user: {id: 'u1', username: 'Budi'}, type: 'GIFT', data: {...gx, count: 1, streakId: 'g3', final: true}}, sid)
  const winSnap = s.snapshot().state!
  assert.equal(winSnap.runState, 'WIN_SUMMIT')
  assert.equal(winSnap.lastOutcome?.kind, 'win')
  assert.equal(winSnap.lastOutcome?.climber, 'Budi')
  assert.ok(winSnap.lastOutcome?.prize)
  assert.equal(winSnap.hallOfFame[0]?.username, 'Budi')

  // Kirim gift Coffee saat WIN_SUMMIT -> harus masuk GiftBuffer (tidak hilang!)
  const cf = simulatorPanjatGift('coffee')
  s.dispatch({id: 'cf1', source: 'simulator', timestamp: 6, user: {id: 'u4', username: 'Pendukung'}, type: 'GIFT', data: {...cf, count: 1, streakId: 'cf1', final: true}}, sid)
  assert.equal(s.snapshot().state?.giftBufferCount, 1)

  // 5 detik berlalu -> masuk HANDOVER (2 dtk)
  for (let i = 0; i < 5; i++) s.tick(1000)
  assert.equal(s.snapshot().state?.runState, 'HANDOVER')

  // 2 detik berlalu -> Sari masuk CLIMBING, oli berkurang ~40%, lalu Coffee dari buffer tereksekusi!
  for (let i = 0; i < 2; i++) s.tick(1000)
  confirmPanjatPresence(s, 'u2', 'Sari')
  const nextSnap = s.snapshot().state!
  assert.equal(nextSnap.runState, 'CLIMBING')
  assert.equal(nextSnap.climber?.username, 'Sari')
  assert.ok(nextSnap.oilLevel < oilBeforeWin, `Oli harus turun saat handover (${nextSnap.oilLevel} < ${oilBeforeWin})`)

  s.tick(200)
  assert.equal(s.snapshot().state?.giftBufferCount, 0, 'GiftBuffer harus otomatis dieksekusi saat CLIMBING baru dimulai')
})

test('v0.2.0-beta Cliffhanger & FAIL_SPLASH (4s): selamat lewat 3x NAIK, atau nyebur jika waktu habis / diserang Troll', () => {
  const s = createSession({gameId: 'panjat-pinang', create: () => panjatPinang({...panjatDefaults, giftMode: 'v1-legacy'})})
  s.start()
  const sid = s.snapshot().sessionId

  // Masuk sebagai Budi & naik ke ketinggian >= 6m
  const rose = simulatorPanjatGift('rose')
  s.dispatch({id: 'r1', source: 'simulator', timestamp: 1, user: {id: 'u1', username: 'Budi'}, type: 'GIFT', data: {...rose, count: 1, streakId: 'r1', final: true}}, sid)
  confirmPanjatPresence(s, 'u1', 'Budi')
  const mg = simulatorPanjatGift('moneygun')
  s.dispatch({id: 'm1', source: 'simulator', timestamp: 2, user: {id: 'u1', username: 'Budi'}, type: 'GIFT', data: {...mg, count: 1, streakId: 'm1', final: true}}, sid)
  assert.ok(s.snapshot().state!.heightM >= 6)

  // Habiskan shield MoneyGun (6 dtk)
  for (let i = 0; i < 7; i++) s.tick(1000)

  // Serangan Topi -> memicu Cliffhanger 1 tangan
  const topi = simulatorPanjatGift('topi')
  s.dispatch({id: 'tp1', source: 'simulator', timestamp: 3, user: {id: 'u9', username: 'RianTroll'}, type: 'GIFT', data: {...topi, count: 1, streakId: 'tp1', final: true}}, sid)
  assert.equal(s.snapshot().state?.cliffhanger.active, true)

  // 3x NAIK menyelamatkan Budi dari Cliffhanger (+1.2m)
  const hBeforeSave = s.snapshot().state!.heightM
  for (let k = 1; k <= 3; k++) {
    s.dispatch({id: 'save-' + k, source: 'simulator', timestamp: 4 + k, user: {id: 'h' + k, username: 'Helper' + k}, type: 'COMMENT', data: {message: 'NAIK'}}, sid)
  }
  assert.equal(s.snapshot().state?.cliffhanger.active, false)
  assert.ok(s.snapshot().state!.heightM > hBeforeSave)

  // Picu Cliffhanger lagi lalu biarkan habis (3 detik) -> masuk FAIL_SPLASH (4 dtk)
  s.dispatch({id: 'tp2', source: 'simulator', timestamp: 10, user: {id: 'u9', username: 'RianTroll'}, type: 'GIFT', data: {...topi, count: 1, streakId: 'tp2', final: true}}, sid)
  assert.equal(s.snapshot().state?.cliffhanger.active, true)
  for (let i = 0; i < 3; i++) s.tick(1000)
  const failSnap = s.snapshot().state!
  assert.equal(failSnap.runState, 'FAIL_SPLASH')
  assert.equal(failSnap.lastOutcome?.kind, 'fail')
  assert.equal(failSnap.lastOutcome?.by, 'RianTroll')
})
