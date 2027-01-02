/**
 * Ring-buffer Feed Multi-Pendorong Simultan (`PP-ANTISTATIC-V2`):
 * Menampilkan hingga 4 pil nama penonton yang sedang membantu dorong / menjahili secara bersamaan,
 * menggabungkan (coalesce) tap berulang dari akun yang sama, dan membersihkan otomatis setelah TTL.
 */
export type PanjatBoostKind = 'self-tap' | 'tap' | 'naik' | 'kapur' | 'licin'

export type PanjatBoostFeedItem = {
  id: string
  userId: string
  username: string
  kind: PanjatBoostKind
  count: number
  boostM?: number
}

type InternalBoostEntry = PanjatBoostFeedItem & {updatedAt: number}

export const BOOST_FEED_MAX_ITEMS = 4
export const BOOST_FEED_TTL_MS = 3_500

export function createBoostFeed(maxItems = BOOST_FEED_MAX_ITEMS, ttlMs = BOOST_FEED_TTL_MS) {
  let seq = 0
  let entries: InternalBoostEntry[] = []

  function prune(nowMs: number) {
    entries = entries.filter(e => nowMs - e.updatedAt <= ttlMs)
  }

  function push(input: Omit<PanjatBoostFeedItem, 'id'>, nowMs = Date.now()) {
    prune(nowMs)
    const idx = entries.findIndex(e => e.userId === input.userId && e.kind === input.kind)
    if (idx >= 0) {
      const prev = entries[idx]
      const merged: InternalBoostEntry = {
        ...prev,
        username: input.username,
        count: prev.count + input.count,
        ...(input.boostM !== undefined || prev.boostM !== undefined
          ? {boostM: Number(((prev.boostM ?? 0) + (input.boostM ?? 0)).toFixed(2))}
          : {}),
        updatedAt: nowMs
      }
      entries.splice(idx, 1)
      entries.unshift(merged)
    } else {
      entries.unshift({...input, id: `bf-${++seq}`, updatedAt: nowMs})
    }
    if (entries.length > maxItems) entries.length = maxItems
  }

  function snapshot(nowMs = Date.now()): PanjatBoostFeedItem[] {
    prune(nowMs)
    return entries.map(({updatedAt: _u, ...rest}) => rest)
  }

  function reset() {
    entries = []
  }

  return {push, snapshot, reset}
}
