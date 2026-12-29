import type {PanjatGiftMenuItem} from '../../packages/client/panjat-pinang.ts'
import {PANJAT_PINANG_V3_CONFIG} from './config.ts'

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

/** Empat belas konsep gift simulator Panjat Pinang; bukan katalog/harga resmi TikTok akun. */
export const PANJAT_GIFTS = [
  // Baris 1 — Tiket Antrian & Kubu Helper
  {key: 'rose', icon: '🌹', label: 'Rose', fxShort: 'Antre / +0.8m', side: 'helper', coins: 1, simulatorId: '5655', aliases: ['mawar', 'flower'], queueTicket: 'regular'},
  {key: 'coffee', icon: '☕', label: 'Coffee', fxShort: 'Jamu +0.9m', side: 'helper', coins: 1, simulatorId: 'coffee', aliases: ['kopi', 'jamu']},
  {key: 'jarihati', icon: '🫰', label: 'Jari Hati', fxShort: 'Kapur -18% Oli', side: 'helper', coins: 5, simulatorId: 'jarihati', ids: ['5487'], aliases: ['jari hati', 'finger heart', 'heart me']},
  {key: 'parfum', icon: '🧴', label: 'Parfum', fxShort: 'Prioritas VIP / +3m', side: 'helper', coins: 20, simulatorId: 'parfum', aliases: ['perfume', 'little crown', 'vip'], queueTicket: 'vip'},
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

export function panjatGiftGroups() {
  return {
    helper: PANJAT_GIFTS.filter(g => g.side === 'helper'),
    troll: PANJAT_GIFTS.filter(g => g.side === 'troll')
  }
}

/** Keterangan UI untuk mode aktif; angka koin di katalog hanya fixture simulator. */
export function panjatGiftDisplayAction(gift: PanjatGiftEntry, mode: 'v1-legacy' | 'v2-hype'): string {
  if (mode === 'v1-legacy') return gift.fxShort
  if (gift.key === 'cabai') return 'Pedas langsung + energi bersama'
  if (gift.key === 'donat') return 'Oli langsung + energi bersama'
  if (gift.key === 'corgi') return 'Tabrak langsung + energi bersama'
  if (gift.key === 'petir') return 'Kaget visual + dorong kecil + energi'
  if (gift.key === 'eskrim') return 'Beku visual + dorong kecil + energi'
  if (gift.coins < PANJAT_PINANG_V3_CONFIG.queue.vipMinCoins) return 'Antre + dorong kecil + energi'
  const action: Record<string, string> = {
    parfum: 'Jalur VIP + kabut kilau',
    moneygun: 'Jalur VIP + tangga uang',
    galaxy: 'Jalur VIP + roket puncak',
    topi: 'Jalur VIP + topan',
    kacamata: 'Jalur VIP + kamera 360°',
    confetti: 'Jalur VIP + pesta cuaca'
  }
  return `${action[gift.key] ?? 'Jalur VIP + aksi'} + energi`
}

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

export function resolvePanjatGift(giftId: string, giftName?: string): PanjatGiftEntry {
  const id = norm(giftId)
  const name = giftName ? norm(giftName) : ''
  const matched = findById(id) ?? (name ? findByName(name) : undefined) ?? findByName(id)
  if (matched) return matched
  return {
    key: 'unknown',
    icon: '🎁',
    label: giftName?.trim() || `Hadiah ${giftId}`,
    fxShort: 'Dorong +0.5m',
    side: 'helper',
    coins: 1,
    simulatorId: id || 'unknown'
  }
}

export function panjatGiftMenu(filter = ''): PanjatGiftMenuItem[] {
  if (filter) {
    const g = resolvePanjatGift(filter)
    return [{key: g.key, icon: g.icon, gift: g.label, action: g.fxShort, side: g.side, coins: g.coins}]
  }
  return PANJAT_GIFTS.map(g => ({
    key: g.key,
    icon: g.icon,
    gift: g.label,
    action: g.fxShort,
    side: g.side,
    coins: g.coins
  }))
}
