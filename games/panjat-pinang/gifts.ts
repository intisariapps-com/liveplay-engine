import type {PanjatGiftMenuItem} from '../../packages/client/panjat-pinang.ts'
import {curatedGiftMenu, resolveTikTokGift, type GiftTierId} from '../../packages/game-sdk/gift-catalog.ts'

const PANJAT_TIER_FX: Record<GiftTierId, string> = {
  T1: 'Kapur & Antre',
  T2: 'VIP #1–#2 + Perisai',
  T3: 'Topan & Oli +35%',
  T4: 'Panggung 17-an 360°',
  T5: 'Tangga & Roket Puncak',
  T6: 'Pesta Kemerdekaan'
}

/** 6 Gift Unggulan 100% NON-MAKANAN Khas Lomba Panjat Pinang 17-an (dari Katalog 46 Gift TikTok). */
export const PANJAT_CURATED_17AN_MENU: readonly PanjatGiftMenuItem[] = [
  {key: 'rose', icon: '🪙', gift: 'Nusantara Coin', action: 'Kapur & Antre', side: 'helper', coins: 1},
  {key: 'parfum', icon: '🍾', gift: 'Botol Harapan', action: 'VIP #1–#2 + Perisai', side: 'helper', coins: 9},
  {key: 'topi', icon: '🧢', gift: 'Topi', action: 'Topan & Oli +35%', side: 'troll', coins: 99},
  {key: 'confetti', icon: '🎉', gift: 'Konfeti', action: 'Panggung 17-an 360°', side: 'troll', coins: 100},
  {key: 'moneygun', icon: '🎆', gift: 'Kembang Api', action: 'Tangga & Roket Puncak', side: 'helper', coins: 1088},
  {key: 'galaxy', icon: '🏛️', gift: 'Bundaran HI', action: 'Pesta Kemerdekaan', side: 'helper', coins: 16999}
] as const

export type PanjatGiftSequenceItem = PanjatGiftMenuItem & {
  simulatorKey: string
  animation: string
}

/** Data kartu Daftar 6 Gift: visual key game, gift simulator resmi, dan nama animasi yang tampil. */
export const PANJAT_GIFT_SEQUENCE: readonly PanjatGiftSequenceItem[] = [
  {key: 'rose', simulatorKey: 'nusantara-coin', icon: '🪙', gift: 'Nusantara Coin', action: 'Kapur & Antre', animation: 'Kapur putih + tiket antre', side: 'helper', coins: 1},
  {key: 'parfum', simulatorKey: 'botol-harapan', icon: '🍾', gift: 'Botol Harapan', action: 'VIP #1–#2 + Perisai', animation: 'Aura VIP + perisai', side: 'helper', coins: 9},
  {key: 'topi', simulatorKey: 'topi', icon: '🧢', gift: 'Topi', action: 'Topan & Oli +35%', animation: 'Pusaran angin + oli', side: 'troll', coins: 99},
  {key: 'confetti', simulatorKey: 'confetti', icon: '🎉', gift: 'Konfeti', action: 'Panggung 17-an 360°', animation: 'Ledakan kembang api 17-an', side: 'troll', coins: 100},
  {key: 'moneygun', simulatorKey: 'fireworks', icon: '🎆', gift: 'Kembang Api', action: 'Tangga & Roket Puncak', animation: 'Jetpack roket merah-putih + tangga', side: 'helper', coins: 1088},
  {key: 'galaxy', simulatorKey: 'bundaran-hi', icon: '🏛️', gift: 'Bundaran HI', action: 'Pesta Kemerdekaan', animation: 'Jetpack roket + finale (visual inti dipakai bersama)', side: 'helper', coins: 16999}
]

export type PanjatGiftSide = 'helper' | 'troll'

export type PanjatGiftEntry = {
  key: string
  icon: string
  label: string
  fxShort: string
  side: PanjatGiftSide
  coins: number
  simulatorId: string
  ids?: readonly string[]
  aliases?: readonly string[]
  /** Tiket antrian (rose/parfum) langsung didaftarkan di repeatCount=1. */
  queueTicket?: 'regular' | 'vip'
}

/** Katalog resmi 14 Gift Murni Panjat Pinang V2 (6 Helper/Tiket + 8 Troll/Chaos). */
export const PANJAT_GIFTS = [
  // Baris 1 — Tiket Antrian & Kubu Helper
  {key: 'rose', icon: '🌹', label: 'Rose', fxShort: 'Antre / +0.8m', side: 'helper', coins: 1, simulatorId: '5655', aliases: ['mawar', 'flower'], queueTicket: 'regular'},
  {key: 'coffee', icon: '☕', label: 'Coffee', fxShort: 'Jamu +0.9m', side: 'helper', coins: 1, simulatorId: 'coffee', aliases: ['kopi', 'jamu']},
  {key: 'jarihati', icon: '🫰', label: 'Jari Hati', fxShort: 'Kapur -18% Oli', side: 'helper', coins: 5, simulatorId: 'jarihati', ids: ['5487'], aliases: ['jari hati', 'finger heart', 'heart me']},
  {key: 'parfum', icon: '🧴', label: 'Parfum', fxShort: 'VIP #1 / +3m', side: 'helper', coins: 20, simulatorId: 'parfum', aliases: ['perfume', 'little crown', 'vip'], queueTicket: 'vip'},
  {key: 'moneygun', icon: '💵', label: 'Money Gun', fxShort: 'Tangga +6m', side: 'helper', coins: 500, simulatorId: 'moneygun', aliases: ['money gun', 'money']},
  {key: 'galaxy', icon: '🌌', label: 'Galaxy', fxShort: 'Roket Puncak', side: 'helper', coins: 1000, simulatorId: '5269', ids: ['11046'], aliases: ['universe']},
  // Baris 2 — Kubu Troll & Chaos Kamera
  {key: 'cabai', icon: '🌶️', label: 'Cabai', fxShort: 'Pedas -0.9m', side: 'troll', coins: 1, simulatorId: 'cabai', aliases: ['chili', 'chilli', 'cabai mercon']},
  {key: 'petir', icon: '⚡', label: 'Petir', fxShort: 'Kaget -1.2m', side: 'troll', coins: 1, simulatorId: 'petir', aliases: ['lightning', 'thunder']},
  {key: 'eskrim', icon: '🍦', label: 'Es Krim', fxShort: 'Beku -1.0m', side: 'troll', coins: 1, simulatorId: 'eskrim', ids: ['5827'], aliases: ['es krim', 'ice cream', 'ice cream cone']},
  {key: 'donat', icon: '🍩', label: 'Donat', fxShort: 'Oli +30% -2.8m', side: 'troll', coins: 30, simulatorId: 'donat', aliases: ['doughnut', 'donut', 'oli']},
  {key: 'topi', icon: '🧢', label: 'Topi', fxShort: 'Topan -3.5m', side: 'troll', coins: 99, simulatorId: 'topi', aliases: ['hat and mustache', 'cap', 'angin']},
  {key: 'kacamata', icon: '🕶️', label: 'Kacamata', fxShort: 'Kamera 360°', side: 'troll', coins: 199, simulatorId: 'kacamata', aliases: ['sunglasses', 'drone', 'sutradara']},
  {key: 'corgi', icon: '🐶', label: 'Corgi', fxShort: 'Tabrak -4.8m', side: 'troll', coins: 299, simulatorId: 'corgi', ids: ['6267'], aliases: ['dog', 'corgi tabrak']},
  {key: 'confetti', icon: '🎉', label: 'Confetti', fxShort: 'Cuaca & 2× Poin', side: 'troll', coins: 100, simulatorId: 'confetti', aliases: ['party', 'pesta']}
] as const satisfies readonly PanjatGiftEntry[]

export type PanjatGiftKey = typeof PANJAT_GIFTS[number]['key']

/** 4 Tier Dampak Koin Universal Panjat Pinang V3 (selaras Warung Bakso V4.1). */
export const PANJAT_V2_TIERS = [
  {key: 'receh', icon: '🌹', label: 'Receh / Antre', range: '1–9 koin', sampleCoins: 1, sampleGiftKey: 'rose' as PanjatGiftKey, fxShort: 'Reguler +15⚡'},
  {key: 'lompat', icon: '🧴', label: 'VIP Salip', range: '10–49 koin', sampleCoins: 20, sampleGiftKey: 'parfum' as PanjatGiftKey, fxShort: 'VIP #1 +300⚡'},
  {key: 'chain', icon: '🐶', label: 'Chain 360°', range: '50–299 koin', sampleCoins: 299, sampleGiftKey: 'corgi' as PanjatGiftKey, fxShort: 'Corgi +4.485⚡'},
  {key: 'overdrive', icon: '💵', label: 'Sultan Finale', range: '300–1000+ koin', sampleCoins: 500, sampleGiftKey: 'moneygun' as PanjatGiftKey, fxShort: 'Finale +7.500⚡'}
] as const

export const PANJAT_V3_TIERS = PANJAT_V2_TIERS

/** 3 Signature Bypass resmi Panjat Pinang V3: aksi Troll komedi instan + tetap setor N×15⚡ & tiket antrian. */
export const PANJAT_SIGNATURE_BYPASS = [
  {key: 'cabai' as PanjatGiftKey, icon: '🌶️', label: 'Cabai', coins: 1, fxShort: 'Pedas -1.0m +15⚡'},
  {key: 'donat' as PanjatGiftKey, icon: '🍩', label: 'Donat', coins: 30, fxShort: 'Oli +30% +450⚡'},
  {key: 'corgi' as PanjatGiftKey, icon: '🐶', label: 'Corgi', coins: 299, fxShort: 'Corgi BONK! +4.485⚡'}
] as const

const SIGNATURE_SET = new Set<string>(PANJAT_SIGNATURE_BYPASS.map(s => s.key))

export function isPanjatSignatureBypass(key: string): boolean {
  return SIGNATURE_SET.has(key)
}

const norm = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ')

function findById(id: string): PanjatGiftEntry | undefined {
  return PANJAT_GIFTS.find(g => norm(g.simulatorId) === id || g.key === id || ('ids' in g && g.ids.some(x => norm(x) === id)))
}

function findByName(name: string): PanjatGiftEntry | undefined {
  return PANJAT_GIFTS.find(g => norm(g.label) === name || g.key === name || g.aliases?.some(a => a === name))
}

export function simulatorPanjatGift(key: PanjatGiftKey): {giftId: string; giftName: string} {
  const entry = PANJAT_GIFTS.find(g => g.key === key)!
  return {giftId: entry.simulatorId, giftName: entry.label}
}

function visualKeyForPanjatResolved(resolved: ReturnType<typeof resolveTikTokGift>): PanjatGiftKey {
  if (resolved.tier === 'T6') return 'galaxy'
  if (resolved.key === 'fireworks') return 'moneygun'
  if (resolved.tier === 'T5') return resolved.coins >= 1000 ? 'galaxy' : 'moneygun'
  if (resolved.tier === 'T4') {
    if (resolved.key === 'corgi') return 'corgi'
    if (resolved.key === 'kacamata') return 'kacamata'
    return 'confetti'
  }
  if (resolved.tier === 'T3') return resolved.coins >= 50 ? 'topi' : 'donat'
  if (resolved.tier === 'T2') return resolved.coins >= 9 ? 'parfum' : 'jarihati'
  if (resolved.key === 'petir') return 'petir'
  if (resolved.key === 'cabai') return 'cabai'
  if (resolved.key === 'eskrim') return 'eskrim'
  if (resolved.key === 'kopi') return 'coffee'
  return 'rose'
}

export function resolvePanjatGift(giftId: string, giftName?: string, explicitCoins?: number): PanjatGiftEntry {
  const id = norm(giftId)
  const name = giftName ? norm(giftName) : ''
  const matched = findById(id) ?? (name ? findByName(name) : undefined) ?? findByName(id)
  if (matched) return matched
  const resolved = resolveTikTokGift(giftId, giftName, explicitCoins)
  const vKey = visualKeyForPanjatResolved(resolved)
  const base = PANJAT_GIFTS.find(g => g.key === vKey)!
  return {
    ...base,
    icon: resolved.icon,
    label: giftName?.trim() || resolved.name,
    fxShort: PANJAT_TIER_FX[resolved.tier],
    coins: resolved.coins,
    simulatorId: id || base.simulatorId
  }
}

export function panjatGiftMenu(filter = ''): PanjatGiftMenuItem[] {
  if (filter) {
    const g = resolvePanjatGift(filter)
    return [{key: g.key, icon: g.icon, gift: g.label, action: g.fxShort, side: g.side, coins: g.coins}]
  }
  return PANJAT_CURATED_17AN_MENU.map(({key, icon, gift, action, side, coins}) => ({key, icon, gift, action, side, coins}))
}

export function panjatGiftSequenceCatalog(): PanjatGiftSequenceItem[] {
  return PANJAT_GIFT_SEQUENCE.map(item => ({...item}))
}
