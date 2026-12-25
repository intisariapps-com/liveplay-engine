export type Action = 'COMMENT' | 'LIKE' | 'FOLLOW' | 'GIFT' | 'JOIN' | 'SHARE'
export type GiftPreset = 'rose' | 'coffee' | 'galaxy' | 'doughnut'

const GIFTS: Record<GiftPreset, {giftId: string; giftName: string}> = {
  rose: {giftId: '5655', giftName: 'Rose'},
  coffee: {giftId: 'coffee', giftName: 'Coffee'},
  galaxy: {giftId: '5269', giftName: 'Galaxy'},
  doughnut: {giftId: 'doughnut', giftName: 'Doughnut'}
}

export function simulate(type: Action, name: string, message = 'bakso') {
  const id = crypto.randomUUID()
  const username = name.trim()
  const user = { id: username.toLowerCase(), username }
  const base = { id, user, source: 'simulator' as const, timestamp: Date.now() }
  switch (type) {
    case 'COMMENT': return { ...base, type, data: {message: message.trim()} }
    case 'LIKE': return { ...base, type, data: {count: 100} }
    case 'GIFT': return { ...base, type, data: {giftId:'rose', count:1, streakId:id, final:true} }
    default: return { ...base, type, data: {} }
  }
}

export function simulateGift(name: string, kind: GiftPreset, count = 1) {
  const id = crypto.randomUUID()
  const username = name.trim()
  const g = GIFTS[kind]
  return {
    id,
    user: { id: username.toLowerCase(), username },
    source: 'simulator' as const,
    timestamp: Date.now(),
    type: 'GIFT' as const,
    data: { giftId: g.giftId, giftName: g.giftName, count, streakId: id, final: true }
  }
}

export function voteBurst(scene: 'hujan' | 'malam' | 'pagi') {
  const suffix = crypto.randomUUID().slice(0, 4)
  return ['V1', 'V2', 'V3'].map(tag => simulate('COMMENT', `${tag}${suffix}`, scene))
}

export function burst() {
  const suffix = crypto.randomUUID().slice(0,4)
  return ['Ayu','Bima','Caca','Dito','Eka','Fani','Gilang','Hana','Indra','Joko']
    .map(name => simulate('COMMENT', name + suffix))
}
