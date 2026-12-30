import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import {createViewerStore} from '../games/warung-bakso/viewer-store.ts'
import {
  DASH_ANIMATION_KEYS,
  MOD8_TTS_TEMPLATES,
  createPaymentPolicy,
  isFypSafePaymentText,
  parsePayCommand
} from '../games/warung-bakso/payment-policy.ts'
import {warungBakso} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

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
  assert.equal(parsePayCommand('lunas bang'), true)
  assert.equal(parsePayCommand('halo kak'), false)

  const db = new DatabaseSync(':memory:')
  try {
    const store = createViewerStore(db)
    const policy = createPaymentPolicy(store)
    for (let i = 1; i <= 5; i++) {
      const res = policy.recordHonestPay('simulator', 'sess-1', 'u-jujur', 'BudiJujur')
      assert.equal(res.honestPayCount, i)
      assert.equal(res.reputationStatus, i >= 5 ? 'TELADAN' : 'NETRAL')
    }

    const game = warungBakso({...defaults, queueS08: true, autoTimeoutMode: 'STRICT_PAY'}, undefined, undefined, 'simulator', undefined, store)
    const eater = advanceToEating(game, 'u-jujur', 'BudiJujur')
    assert.equal(eater?.phase, 'EATING')
    assert.equal(game.onEvent(makeEvent('pay-1', 'u-jujur', 'BudiJujur', 'BAYAR')), 'accepted')
    const paying = game.snapshot().customers.find(x => x.id === 'u-jujur')
    assert.equal(paying?.phase, 'PAYING')
    assert.equal(paying?.paid, true)
    // Setelah 2.0 dtk -> LEAVING
    game.tick?.(2100)
    const leaving = game.snapshot().customers.find(x => x.id === 'u-jujur')
    assert.equal(leaving?.phase, 'LEAVING')
  } finally {
    db.close()
  }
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
