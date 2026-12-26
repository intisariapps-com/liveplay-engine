export type Action = 'COMMENT' | 'LIKE' | 'FOLLOW' | 'GIFT' | 'JOIN' | 'SHARE'
import {V3_GIFTS, simulatorGift, type SimulatorGiftKey, type V3GiftKey} from '../../games/warung-bakso/gifts.ts'
export type GiftPreset = SimulatorGiftKey

export const VIEWER_NAMES = [
  'RakaPratama', 'SitiAulia', 'DimasKurnia', 'NabilaPutri', 'FajarSidik', 'CitraLestari',
  'BagasSaputra', 'TiaraKusuma', 'DewiAnggraini', 'IlhamMaulana', 'YogaPermana', 'SalsaBila',
  'ArifBudiman', 'MayaSari', 'RezaPahlevi', 'NadiaPutri', 'BayuSetiawan', 'AyuLestari',
  'BimaArya', 'CacaMarica', 'DitoPradana', 'EkaWijaya', 'FaniRahma', 'GilangDirga',
  'HanaPertiwi', 'IndraLesmana', 'JokoSusilo', 'KiranaLaras', 'LutfiHakim', 'MiraSantika',
  'NandaPratama', 'OkiSetiana', 'PutraWijaya', 'RinaAmelia', 'TaufikHidayat', 'WahyuNugroho'
] as const

export const ORDER_MESSAGES = [
  'beli bakso bang',
  'mau baso 1',
  'ngebakso dong',
  'pesan bakso hangat',
  'baksonya satu kak',
  'mampir beli baso',
  'bakso pedas mercon',
  'mau baso pedes',
  'pesan bakso sambal',
  'bakso jumbo komplit',
  'mau baso besar',
  'pesan bakso jumbo'
] as const

function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = copy[i]
    copy[i] = copy[j]
    copy[j] = tmp
  }
  return copy
}

export function pickRandomViewer(excludeIds?: ReadonlySet<string>): string {
  const available = VIEWER_NAMES.filter(n => !excludeIds?.has(n.toLowerCase()))
  if (available.length > 0) {
    return available[Math.floor(Math.random() * available.length)]
  }
  for (let attempt = 0; attempt < 40; attempt++) {
    const base = VIEWER_NAMES[Math.floor(Math.random() * VIEWER_NAMES.length)]
    const num = 10 + Math.floor(Math.random() * 90)
    const candidate = `${base}${num}`
    if (!excludeIds?.has(candidate.toLowerCase())) return candidate
  }
  return `Penonton${crypto.randomUUID().slice(0, 4)}`
}

export function pickRandomOrder(lastMessage?: string): string {
  const prev = lastMessage?.trim()
  const pool = ORDER_MESSAGES.filter(m => m !== prev)
  return pool[Math.floor(Math.random() * pool.length)]
}

export function pickRandomGift(excludeKey?: string): V3GiftKey {
  const keys = V3_GIFTS.map(g => g.key)
  const pool = keys.filter(k => k !== excludeKey)
  return pool[Math.floor(Math.random() * pool.length)] ?? keys[0]
}

export function simulate(type: Action, name: string, message = 'bakso') {
  const id = crypto.randomUUID()
  const username = name.trim()
  const user = {id: username.toLowerCase(), username}
  const base = {id, user, source: 'simulator' as const, timestamp: Date.now()}
  switch (type) {
    case 'COMMENT': return {...base, type, data: {message: message.trim()}}
    case 'LIKE': return {...base, type, data: {count: 100}}
    case 'GIFT': return {...base, type, data: {giftId: 'rose', count: 1, streakId: id, final: true}}
    default: return {...base, type, data: {}}
  }
}

export function simulateGift(name: string, kind: GiftPreset, count = 1) {
  const g = simulatorGift(kind)
  return simulateCustomGift(name, g.giftId, g.giftName, count)
}

export function simulateCustomGift(name: string, giftId: string, giftName: string, count = 1) {
  const id = crypto.randomUUID()
  const username = name.trim()
  return {
    id,
    user: {id: username.toLowerCase(), username},
    source: 'simulator' as const,
    timestamp: Date.now(),
    type: 'GIFT' as const,
    data: {giftId, giftName, count, streakId: id, final: true}
  }
}

export function voteBurst(scene: 'hujan' | 'malam' | 'pagi') {
  const suffix = crypto.randomUUID().slice(0, 4)
  return ['V1', 'V2', 'V3'].map(tag => simulate('COMMENT', `${tag}${suffix}`, scene))
}

export function burst(excludeIds?: ReadonlySet<string>) {
  const used = new Set<string>(excludeIds ? [...excludeIds] : [])
  const names: string[] = []
  for (const candidate of shuffle(VIEWER_NAMES)) {
    const key = candidate.toLowerCase()
    if (!used.has(key)) {
      used.add(key)
      names.push(candidate)
      if (names.length === 10) break
    }
  }
  while (names.length < 10) {
    const extra = pickRandomViewer(used)
    used.add(extra.toLowerCase())
    names.push(extra)
  }
  // Ambil 10 dari 12 ORDER_MESSAGES teracak -> dijamin memuat reguler, pedas, dan jumbo secara bergantian
  const orders = shuffle(ORDER_MESSAGES).slice(0, 10)
  return names.map((viewer, idx) => simulate('COMMENT', viewer, orders[idx]))
}
