export type GiftKind = 'flower' | 'coffee' | 'party' | 'rain'

export type GiftMapping = {kind: GiftKind; label: string}

const FLOWER_KEYS = ['rose', 'mawar', 'flower', 'heart', 'love', '5655']
const COFFEE_KEYS = ['coffee', 'kopi', 'tea', 'teh', 'ice cream']
const PARTY_KEYS = ['galaxy', 'universe', 'lion', 'car', 'unicorn', 'swan', 'fireworks', '5269', '5879', '6064']

function hasAny(text: string, keys: string[]): boolean {
  return keys.some(k => text.includes(k))
}

export function resolveGift(giftId: string, giftName?: string): GiftMapping {
  const cleanName = giftName?.trim()
  const key = `${giftId} ${cleanName ?? ''}`.toLowerCase()
  if (hasAny(key, FLOWER_KEYS)) return {kind: 'flower', label: cleanName || 'Bunga'}
  if (hasAny(key, COFFEE_KEYS)) return {kind: 'coffee', label: cleanName || 'Kopi'}
  if (hasAny(key, PARTY_KEYS)) return {kind: 'party', label: cleanName || 'Pesta'}
  return {kind: 'rain', label: cleanName || `Hadiah ${giftId}`}
}

/** Labels describe existing effects, not future choreography or Coin prices. */
export function giftMenu(filter = ''): {gift:string;action:string}[] {
  if(filter) {
    const names:Record<GiftKind,string>={flower:'Bunga',coffee:'Pusaran kopi',party:'Konfeti',rain:'Hujan bakso'}
    return [{gift:'Gift '+filter,action:names[resolveGift(filter).kind]}]
  }
  return [{gift:'Rose',action:'Bunga'},{gift:'Coffee',action:'Pusaran'},{gift:'Galaxy',action:'Konfeti'}]
}
