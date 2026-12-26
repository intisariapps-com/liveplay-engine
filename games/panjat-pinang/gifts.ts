import type {PanjatGiftMenuItem} from '../../packages/client/panjat-pinang.ts'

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
