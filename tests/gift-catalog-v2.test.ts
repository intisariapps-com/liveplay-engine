import assert from 'node:assert/strict'
import test from 'node:test'
import {
  GIFT_PSYCHOLOGY_TIERS,
  TIKTOK_GIFT_CATALOG,
  classifyGiftTier,
  curatedGiftMenu,
  resolveTikTokGift
} from '../packages/game-sdk/gift-catalog.ts'

test('S25 katalog gift 6-tier mencakup seluruh 5 kategori koin daftar-gift-tiktok-koin.md (1 s/d 44.999 koin)', () => {
  assert.equal(GIFT_PSYCHOLOGY_TIERS.length, 6)
  assert.deepEqual(
    GIFT_PSYCHOLOGY_TIERS.map(t => t.id),
    ['T1', 'T2', 'T3', 'T4', 'T5', 'T6']
  )
  assert.ok(TIKTOK_GIFT_CATALOG.length >= 45, `katalog harus memuat >= 45 gift ikonik & lokal RI, aktual: ${TIKTOK_GIFT_CATALOG.length}`)

  // Kategori 1: 1 koin (Global & Lokal Indonesia)
  const rose = resolveTikTokGift('5655', 'Rose')
  assert.equal(rose.coins, 1)
  assert.equal(rose.tier, 'T1')
  const nasiUduk = resolveTikTokGift('nasi-uduk', 'Nasi Uduk')
  assert.equal(nasiUduk.coins, 1)
  assert.equal(nasiUduk.tier, 'T1')
  const esTeh = resolveTikTokGift('es-teh', 'Es Teh')
  assert.equal(esTeh.coins, 1)
  assert.equal(esTeh.tier, 'T1')

  // Kategori 2: 2–99 koin (T2: 2–29, T3: 30–99)
  assert.equal(resolveTikTokGift('jarihati', 'Jari Hati').tier, 'T2')
  assert.equal(resolveTikTokGift('jarihati', 'Jari Hati').coins, 5)
  assert.equal(resolveTikTokGift('parfum', 'Parfum').tier, 'T2')
  assert.equal(resolveTikTokGift('parfum', 'Parfum').coins, 20)
  assert.equal(resolveTikTokGift('donat', 'Donat').tier, 'T3')
  assert.equal(resolveTikTokGift('donat', 'Donat').coins, 30)
  assert.equal(resolveTikTokGift('topi', 'Topi').tier, 'T3')
  assert.equal(resolveTikTokGift('topi', 'Topi').coins, 99)

  // Kategori 3: 100–999 koin (T4: 100–499, T5: 500–9999)
  assert.equal(resolveTikTokGift('kacamata', 'Sunglasses').tier, 'T4')
  assert.equal(resolveTikTokGift('kacamata', 'Sunglasses').coins, 199)
  assert.equal(resolveTikTokGift('corgi', 'Corgi').tier, 'T4')
  assert.equal(resolveTikTokGift('corgi', 'Corgi').coins, 299)
  assert.equal(resolveTikTokGift('tumpeng', 'Nasi Tumpeng').tier, 'T4')
  assert.equal(resolveTikTokGift('tumpeng', 'Nasi Tumpeng').coins, 300)
  assert.equal(resolveTikTokGift('moneygun', 'Money Gun').tier, 'T5')
  assert.equal(resolveTikTokGift('moneygun', 'Money Gun').coins, 500)
  assert.equal(resolveTikTokGift('sunset-bali', 'Sunset in Bali').tier, 'T5')
  assert.equal(resolveTikTokGift('sunset-bali', 'Sunset in Bali').coins, 799)

  // Kategori 4: 1.000–9.999 koin (T5)
  assert.equal(resolveTikTokGift('5269', 'Galaxy').tier, 'T5')
  assert.equal(resolveTikTokGift('5269', 'Galaxy').coins, 1000)
  assert.equal(resolveTikTokGift('jet', 'Jet Pribadi').tier, 'T5')
  assert.equal(resolveTikTokGift('jet', 'Jet Pribadi').coins, 4888)

  // Kategori 5: 10.000–44.999 koin (T6 Legenda Sultan)
  assert.equal(resolveTikTokGift('bundaran-hi', 'Bundaran HI').tier, 'T6')
  assert.equal(resolveTikTokGift('bundaran-hi', 'Bundaran HI').coins, 16999)
  assert.equal(resolveTikTokGift('singa', 'Lion').tier, 'T6')
  assert.equal(resolveTikTokGift('singa', 'Lion').coins, 29999)
  assert.equal(resolveTikTokGift('universe', 'TikTok Universe').tier, 'T6')
  assert.equal(resolveTikTokGift('universe', 'TikTok Universe').coins, 44999)
})

test('S25 nilai coins eksplisit dari TikFinity menjadi prioritas utama untuk gift tak dikenal', () => {
  const custom = resolveTikTokGift('seasonal-9999', 'Gift Musiman Baru', 12000)
  assert.equal(custom.coins, 12000)
  assert.equal(custom.tier, 'T6')
  assert.equal(classifyGiftTier(1), 'T1')
  assert.equal(classifyGiftTier(29), 'T2')
  assert.equal(classifyGiftTier(30), 'T3')
  assert.equal(classifyGiftTier(100), 'T4')
  assert.equal(classifyGiftTier(500), 'T5')
  assert.equal(classifyGiftTier(10000), 'T6')
})

test('S25 menu HUD kurasi ringkas 6 kartu FYP-Safe (tanpa harga IDR/USD dan tanpa kata memaksa)', () => {
  const menu = curatedGiftMenu()
  assert.equal(menu.length, 6)
  assert.deepEqual(menu.map(m => m.tier), ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'])
  for (const item of menu) {
    const combined = `${item.gift} ${item.action}`
    assert.doesNotMatch(combined, /Rp|\$|USD|IDR|wajib|harus/i, `menu publik dilarang memuat harga/hard-sell: ${combined}`)
  }
})


import {resolveGift} from '../games/warung-bakso/gifts.ts'

test('S25 Warung Bakso memetakan gift 6-Tier baru (Nasi Uduk, Nasi Tumpeng, Bundaran HI, TikTok Universe) ke visual key 3D aktif', () => {
  assert.equal(resolveGift('nasi-uduk', 'Nasi Uduk').key, 'rose')
  assert.equal(resolveGift('es-teh', 'Es Teh').key, 'coffee')
  assert.equal(resolveGift('tumpeng', 'Nasi Tumpeng').key, 'moneygun')
  assert.equal(resolveGift('jet', 'Jet Pribadi').key, 'galaxy')
  assert.equal(resolveGift('bundaran-hi', 'Bundaran HI').key, 'galaxy')
  assert.equal(resolveGift('bundaran-hi', 'Bundaran HI').coins, 16999)
  assert.equal(resolveGift('universe', 'TikTok Universe').key, 'galaxy')
  assert.equal(resolveGift('universe', 'TikTok Universe').coins, 44999)
  assert.equal(resolveGift('mystery-box', 'Hadiah Misteri').key, 'unknown')
})
