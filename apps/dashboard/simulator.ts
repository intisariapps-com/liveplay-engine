export type Action = 'COMMENT' | 'LIKE' | 'FOLLOW' | 'GIFT' | 'JOIN' | 'SHARE'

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

export function burst() {
  const suffix = crypto.randomUUID().slice(0,4)
  return ['Ayu','Bima','Caca','Dito','Eka','Fani','Gilang','Hana','Indra','Joko']
    .map(name => simulate('COMMENT', name + suffix))
}
