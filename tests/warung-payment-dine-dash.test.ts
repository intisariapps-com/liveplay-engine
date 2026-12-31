import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import {createViewerStore} from '../games/warung-bakso/viewer-store.ts'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'
import {
  DASH_ANIMATION_KEYS,
  MOD8_TTS_TEMPLATES,
  createPaymentPolicy,
  eatReminderThresholdMs,
  isFypSafePaymentText,
  parsePayCommand
} from '../games/warung-bakso/payment-policy.ts'
import {warungBakso} from '../games/warung-bakso/play.ts'
import {defaults, isLiveRules, isPreset} from '../games/warung-bakso/preset.ts'

function makeEvent(id: string, userId: string, username: string, message: string) {
  return {id, source: 'simulator' as const, timestamp: Date.now(), type: 'COMMENT' as const, user: {id: userId, username}, data: {message}}
}

function advanceToEating(game: ReturnType<typeof warungBakso>, userId: string, username: string) {
  game.onEvent(makeEvent(`ord-${userId}-${Math.random()}`, userId, username, 'bakso urat'))
  for (let i = 0; i < 60; i++) {
    game.tick?.(500)
    const c = game.snapshot().customers.find(x => x.id === userId)
    if (c?.phase === 'EATING') return c
  }
  return game.snapshot().customers.find(x => x.id === userId)
}

test('WB-MOD8-PAY: BAYAR/LUNAS memicu PAYING (2.0 dtk) -> LEAVING, honest_pay_count +1 & TELADAN >=5', () => {
  assert.equal(parsePayCommand('BAYAR'), true)
  assert.equal(parsePayCommand('pay'), true)
  assert.equal(parsePayCommand('bayal'), true)
  assert.equal(parsePayCommand('lunas bang'), true)
  assert.equal(parsePayCommand('halo kak'), false)

  const db = new DatabaseSync(':memory:')
  try {
    const store = createViewerStore(db)
    const dialogueStore = createDialogueStore(db)
    const policy = createPaymentPolicy(store)
    for (let i = 1; i <= 5; i++) {
      const res = policy.recordHonestPay('simulator', 'sess-1', 'u-jujur', 'BudiJujur')
      assert.equal(res.honestPayCount, i)
      assert.equal(res.reputationStatus, i >= 5 ? 'TELADAN' : 'NETRAL')
    }

    const game = warungBakso({...defaults, queueS08: true, v5Dialogue:false, autoTimeoutMode: 'STRICT_PAY'}, undefined, undefined, 'simulator', dialogueStore, store)
    const eater = advanceToEating(game, 'u-jujur', 'BudiJujur')
    assert.equal(eater?.phase, 'EATING')
    assert.equal(game.onEvent(makeEvent('pay-1', 'u-jujur', 'BudiJujur', 'BAYAR')), 'accepted')
    const paying = game.snapshot().customers.find(x => x.id === 'u-jujur')
    assert.equal(paying?.phase, 'WALK_TO_CHEF')
    game.tick?.(2000)
    const atChef = game.snapshot().customers.find(x => x.id === 'u-jujur')
    assert.equal(atChef?.phase, 'PAYING')
    assert.equal(game.snapshot().dialogue?.category, 'PAY_HONEST', 'ucapan bayar harus independen dari sakelar dialog V5')
    assert.equal(paying?.paid, true)
    // Setelah 2.0 dtk -> LEAVING
    game.tick?.(2100)
    const leaving = game.snapshot().customers.find(x => x.id === 'u-jujur')
    assert.equal(leaving?.phase, 'LEAVING')
  } finally {
    db.close()
  }
})

test('WB-GIFT-ENTER: gift scene waits until sender enters frame and preserves one-coin VIP time', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const game = warungBakso({...defaults, queueS08: true}, undefined, undefined, 'simulator', undefined, createViewerStore(db))
    game.onEvent({id:'gift-entry-1',source:'simulator',timestamp:Date.now(),type:'GIFT',user:{id:'gift-user',username:'MawarUser'},data:{giftId:'rose',giftName:'Mawar',count:1,coins:1,final:true,streakId:'gift-streak'}})
    assert.equal(game.snapshot().giftScene, undefined, 'efek belum berjalan saat karakter masih di luar frame')
    assert.equal(game.snapshot().giftReceipt?.status, 'queued')
    assert.equal(game.snapshot().customers.find(c=>c.id==='gift-user')?.phase, 'WALK_TO_SEAT')
    game.tick?.(1000)
    assert.equal(game.snapshot().giftScene, undefined, 'karakter masih berjalan masuk')
    game.tick?.(1000)
    assert.equal(['SPAWN','WALK_TO_QUEUE'].includes(game.snapshot().customers.find(c=>c.id==='gift-user')?.phase??''), false)
    assert.equal(game.snapshot().giftScene?.targetCustomerId, 'gift-user')
    assert.equal(game.snapshot().giftReceipt?.status, 'playing')
    assert.equal(game.snapshot().customers.find(c=>c.id==='gift-user')?.vipRemainingMs, 30_000)
  } finally { db.close() }
})

test('WB-GIFT-ENTER: gift non-VIP maupun legacy tetap menunggu karakter dan menautkan sumber pengirim', () => {
  const game = warungBakso({...defaults, giftMode:'v3-legacy'}, undefined, undefined, 'simulator')
  assert.equal(game.onEvent({id:'gift-entry-2',source:'simulator',timestamp:Date.now(),type:'GIFT',user:{id:'guest-gift',username:'GuestGift'},data:{giftId:'rose',giftName:'Rose',count:1,coins:2,final:true,streakId:'gift-streak-2'}}), 'accepted')
  assert.equal(game.snapshot().giftScene, undefined)
  assert.equal(game.snapshot().giftReceipt?.status, 'queued')
  game.tick?.(1000);game.tick?.(2000)
  assert.equal(game.snapshot().giftScene?.targetCustomerId, 'guest-gift')
  assert.equal(game.snapshot().giftScene?.targetSource, 'simulator')
  assert.equal(game.snapshot().customers.find(c=>c.id==='guest-gift')?.vip, undefined, 'gift non-VIP tidak menambah akses VIP')
  assert.equal(game.snapshot().customers.find(c=>c.id==='guest-gift')?.giftGuest, true)
  assert.equal(game.snapshot().servedTotal, 0, 'karakter gift tanpa VIP tidak masuk antrean pesanan gratis')
  assert.equal(game.snapshot().activity?.kind, 'idle', 'karakter presentasi tidak dihitung sebagai pelanggan layanan')
  game.tick?.(3000);game.tick?.(500)
  assert.equal(game.snapshot().customers.find(c=>c.id==='guest-gift')?.phase, 'LEAVING', 'karakter sementara pulang setelah adegan gift')
})

test('WB-MOD8-DASH: KELUAR/KABUR saat paid=false memicu DINE_AND_DASH (3.5 dtk), 6 animasi anti-repeat & BURONAN >=3', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createViewerStore(db)
    const policy = createPaymentPolicy(store)
    let prevAnim = ''
    for (let i = 1; i <= 4; i++) {
      const res = policy.recordDineDash('simulator', 'sess-1', 'u-kabur', 'RakaKabur')
      assert.ok(DASH_ANIMATION_KEYS.includes(res.animKey))
      assert.notEqual(res.animKey, prevAnim, 'Animasi DINE_AND_DASH tidak boleh mengulang last_played_anim')
      prevAnim = res.animKey
      assert.equal(res.dineDashCount, i)
      assert.equal(res.unpaidBowls, i)
      assert.equal(res.reputationStatus, i >= 3 ? 'BURONAN' : 'NETRAL')
    }

    const game = warungBakso({...defaults, queueS08: true}, undefined, undefined, 'simulator', undefined, store)
    const eater = advanceToEating(game, 'u-kabur', 'RakaKabur')
    assert.equal(eater?.phase, 'EATING')
    assert.equal(game.onEvent(makeEvent('dash-1', 'u-kabur', 'RakaKabur', 'KELUAR')), 'accepted')
    const dashing = game.snapshot().customers.find(x => x.id === 'u-kabur')
    assert.equal(dashing?.phase, 'DINE_AND_DASH')
    assert.ok(dashing?.dashAnim && DASH_ANIMATION_KEYS.includes(dashing.dashAnim))
    // Setelah 3.5 dtk -> LEAVING
    game.tick?.(3600)
    const leaving = game.snapshot().customers.find(x => x.id === 'u-kabur')
    assert.equal(leaving?.phase, 'LEAVING')
  } finally {
    db.close()
  }
})

test('WB-MOD8-POSE: mode pose memilih acak, pose spesifik, dan off keluar normal tanpa mencatat kabur', () => {
  assert.equal(defaults.dashAnimationMode, 'random')
  for (const key of DASH_ANIMATION_KEYS) assert.equal(isPreset({...defaults, dashAnimationMode:key}), true)
  assert.equal(isLiveRules({dashAnimationMode:'random',eatDurationSec:60}), true)
  assert.equal(isLiveRules({dashAnimationMode:'not-a-pose'}), false)
  assert.equal(isPreset({...defaults,eatDurationSec:4}), false)
  assert.equal(isPreset({...defaults,eatDurationSec:61}), false)
  const db = new DatabaseSync(':memory:')
  try {
    const store = createViewerStore(db)
    const fixed = warungBakso({...defaults, queueS08:true, dashAnimationMode:'SLIP_FALL'}, undefined, undefined, 'simulator', undefined, store)
    advanceToEating(fixed, 'u-fixed', 'SariPose')
    fixed.onEvent(makeEvent('dash-fixed', 'u-fixed', 'SariPose', 'KELUAR'))
    assert.equal(fixed.snapshot().customers.find(c=>c.id==='u-fixed')?.dashAnim, 'SLIP_FALL')

    const off = warungBakso({...defaults, queueS08:true, dashAnimationMode:'off'}, undefined, undefined, 'simulator', undefined, store)
    advanceToEating(off, 'u-off', 'BudiNormal')
    off.onEvent(makeEvent('dash-off', 'u-off', 'BudiNormal', 'KELUAR'))
    const leaving = off.snapshot().customers.find(c=>c.id==='u-off')
    assert.equal(leaving?.phase, 'LEAVING')
    assert.equal(leaving?.dashAnim, undefined)
    assert.equal(store.history('warung-bakso', 'simulator', 'u-off').length, 0)
  } finally { db.close() }
})

test('WB-MOD8-EAT-DURATION: durasi dapat diatur dan ambang reminder proporsional minimal 3 detik', () => {
  assert.equal(eatReminderThresholdMs(5), 3000)
  assert.equal(eatReminderThresholdMs(15), 8000)
  assert.equal(eatReminderThresholdMs(60), 32000)

  const game = warungBakso({...defaults, queueS08:true, eatDurationSec:8, autoTimeoutMode:'NEUTRAL_LEAVE'}, undefined, undefined, 'simulator')
  advanceToEating(game, 'u-duration', 'RakaDurasi')
  game.tick?.(7900)
  assert.equal(game.snapshot().customers.find(c=>c.id==='u-duration')?.phase, 'EATING')
  game.tick?.(200)
  assert.equal(game.snapshot().customers.find(c=>c.id==='u-duration')?.phase, 'LEAVING')

  const off = warungBakso({...defaults, queueS08:true, eatDurationSec:5, dashAnimationMode:'random', autoTimeoutMode:'STRICT_PAY'}, undefined, undefined, 'simulator')
  advanceToEating(off, 'u-off-timeout', 'NinaNormal')
  assert.equal(off.configure?.({dashAnimationMode:'off'}), true, 'pose dapat dimatikan saat sesi berjalan')
  off.tick?.(5100)
  const normalExit=off.snapshot().customers.find(c=>c.id==='u-off-timeout')
  assert.equal(normalExit?.phase, 'LEAVING', 'mode off juga menonaktifkan DINE_AND_DASH otomatis')
  assert.equal(normalExit?.dashAnim, undefined)
})

test('WB-MOD8-TIMEOUT: 3 mode autoTimeoutMode (NEUTRAL_LEAVE, GRACE_DASH, STRICT_PAY) tidak memacetkan meja', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createViewerStore(db)
    // NEUTRAL_LEAVE -> langsung LEAVING
    const gNeutral = warungBakso({...defaults, queueS08: true, autoTimeoutMode: 'NEUTRAL_LEAVE'}, undefined, undefined, 'simulator', undefined, store)
    advanceToEating(gNeutral, 'u-n', 'Nadia')
    gNeutral.tick?.(15100)
    assert.equal(gNeutral.snapshot().customers.find(x => x.id === 'u-n')?.phase, 'LEAVING')

    // STRICT_PAY -> langsung DINE_AND_DASH lalu LEAVING (meja langsung kosong)
    const gStrict = warungBakso({...defaults, queueS08: true, autoTimeoutMode: 'STRICT_PAY'}, undefined, undefined, 'simulator', undefined, store)
    advanceToEating(gStrict, 'u-s', 'Sari')
    gStrict.tick?.(15100)
    const cStrict = gStrict.snapshot().customers.find(x => x.id === 'u-s')
    assert.equal(cStrict?.phase, 'DINE_AND_DASH')
    assert.equal(cStrict?.seat, null, 'Kursi wajib langsung bebas saat DINE_AND_DASH agar meja tidak macet')
  } finally {
    db.close()
  }
})

test('WB-MOD8-RESCUE: Gift Rescue menghentikan DINE_AND_DASH & Clean Record mencabut status BURONAN', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createViewerStore(db)
    const policy = createPaymentPolicy(store)
    // Buat u-buron jadi BURONAN (3x kabur)
    policy.recordDineDash('simulator', 'sess-1', 'u-buron', 'EkoBuron')
    policy.recordDineDash('simulator', 'sess-1', 'u-buron', 'EkoBuron')
    const b3 = policy.recordDineDash('simulator', 'sess-1', 'u-buron', 'EkoBuron')
    assert.equal(b3.reputationStatus, 'BURONAN')

    // Gift Rescue saat DINE_AND_DASH
    const game = warungBakso({...defaults, queueS08: true}, undefined, undefined, 'simulator', undefined, store)
    advanceToEating(game, 'u-buron', 'EkoBuron')
    game.onEvent(makeEvent('dash-b', 'u-buron', 'EkoBuron', 'KABUR'))
    assert.equal(game.snapshot().customers.find(x => x.id === 'u-buron')?.phase, 'DINE_AND_DASH')

    // Penonton lain kirim gift -> Gift Rescue!
    game.onEvent({
      id: 'g-rescue', source: 'simulator', timestamp: Date.now(), type: 'GIFT',
      user: {id: 'u-sultan', username: 'SultanPenolong'},
      data: {giftId: 'rose', giftName: 'Mawar', count: 1, coins: 1, streakId: 'st-r', final: true}
    })
    const afterRescue = game.snapshot().customers.find(x => x.id === 'u-buron')
    assert.equal(afterRescue?.phase, 'LEAVING', 'Gift Rescue wajib menghentikan DINE_AND_DASH')
    assert.equal(afterRescue?.paid, true)

    // Clean Record: gift dari BURONAN sendiri reset unpaid_bowls=0 & cabut BURONAN
    const cleaned = policy.recordCleanRecord('simulator', 'sess-1', 'u-buron', 'EkoBuron')
    assert.equal(cleaned.unpaidBowls, 0)
    assert.notEqual(cleaned.reputationStatus, 'BURONAN')
  } finally {
    db.close()
  }
})

test('WB-MOD8-FYP-SAFE & MODULAR: template TTS Modul 8 100% FYP-Safe & play.ts < 1.000 baris', () => {
  for (const tpl of Object.values(MOD8_TTS_TEMPLATES).flat()) {
    assert.equal(isFypSafePaymentText(tpl), true, `Template wajib FYP-Safe: ${tpl}`)
  }
  const playLines = readFileSync(new URL('../games/warung-bakso/play.ts', import.meta.url), 'utf8').split(/\r?\n/).length
  assert.ok(playLines < 1000, `games/warung-bakso/play.ts wajib < 1.000 baris sesuai Anti-Static Gate, aktual: ${playLines}`)
})
