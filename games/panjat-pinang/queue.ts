import type {PanjatClimber} from '../../packages/client/panjat-pinang.ts'

export type QueueUser = {id: string; username: string}
export type EnqueueOutcome = {
  status: 'queued' | 'vip-queued' | 'vip-promoted' | 'chalk-boost' | 'full'
  climber?: PanjatClimber
}

const MAX_PAID_QUEUE = 30
const MAX_FALLBACK_QUEUE = 10
const MAX_BUFFER = 24
const BUFFER_INTERVAL_MS = 650

function colorFromUser(id: string, username: string): number {
  const seed = (id + ':' + username)
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  return h % 8
}

function makeClimber(user: QueueUser, vip: boolean): PanjatClimber {
  return {
    id: user.id,
    username: user.username,
    vip,
    chalkBonusPct: 0,
    shieldSec: vip ? 3 : 0,
    colorIdx: colorFromUser(user.id, user.username)
  }
}

/**
 * Antrian Pemanjat Panjat Pinang V2 (GDD §2):
 * - Rose 1 koin: reguler (anti-dobel -> +10% kapur awal, maks 50%).
 * - Parfum 20 koin: VIP Salip ke Antrian #1 (atau di belakang VIP terdahulu) + shield 3 dtk.
 * - Fallback gratis komentar NAIK + opsional peserta demo lokal agar tiang tidak kosong.
 */
export function createClimberQueue() {
  const paid: PanjatClimber[] = []
  const fallback: QueueUser[] = []
  let demoCounter = 0

  function insertVip(climber: PanjatClimber) {
    const firstRegular = paid.findIndex(c => !c.vip)
    if (firstRegular < 0) paid.push(climber)
    else paid.splice(firstRegular, 0, climber)
  }

  function enqueue(user: QueueUser, opts: {vip?: boolean} = {}): EnqueueOutcome {
    const isVip = Boolean(opts.vip)
    const idx = paid.findIndex(c => c.id === user.id)
    if (idx >= 0) {
      const existing = paid[idx]
      existing.username = user.username
      if (isVip && !existing.vip) {
        existing.vip = true
        existing.shieldSec = Math.max(existing.shieldSec, 3)
        paid.splice(idx, 1)
        insertVip(existing)
        return {status: 'vip-promoted', climber: existing}
      }
      existing.chalkBonusPct = Math.min(50, existing.chalkBonusPct + 10)
      if (isVip) existing.shieldSec = Math.max(existing.shieldSec, 3)
      return {status: 'chalk-boost', climber: existing}
    }
    if (paid.length >= MAX_PAID_QUEUE) return {status: 'full'}
    const climber = makeClimber(user, isVip)
    if (isVip) {
      insertVip(climber)
      return {status: 'vip-queued', climber}
    }
    paid.push(climber)
    return {status: 'queued', climber}
  }

  function registerFreeFallback(user: QueueUser) {
    if (paid.some(c => c.id === user.id)) return
    if (fallback.some(c => c.id === user.id)) return
    fallback.push({id: user.id, username: user.username})
    if (fallback.length > MAX_FALLBACK_QUEUE) fallback.shift()
  }

  function popNext(autoDemo: boolean): PanjatClimber | null {
    const nextPaid = paid.shift()
    if (nextPaid) return nextPaid
    const nextFree = fallback.shift()
    if (nextFree) return makeClimber(nextFree, false)
    if (autoDemo) {
      demoCounter += 1
      return makeClimber({id: `demo-${demoCounter}`, username: `Warga17an-${demoCounter}`}, false)
    }
    return null
  }

  function clear() {
    paid.length = 0
    fallback.length = 0
    demoCounter = 0
  }

  return {
    enqueue,
    registerFreeFallback,
    popNext,
    clear,
    list: () => paid.map(c => ({...c})),
    size: () => paid.length
  }
}

/**
 * Anti-Collision Gift Buffer (GDD §5.3 & Blueprint §3.3):
 * Menampung gift Helper/Troll selama FAIL_SPLASH/WIN_SUMMIT/HANDOVER lalu memutar
 * berurutan dengan jeda 650ms begitu pemanjat baru masuk ke CLIMBING.
 */
export function createGiftBuffer<T>() {
  const items: T[] = []
  let cooldownMs = 0

  function push(item: T): boolean {
    if (items.length >= MAX_BUFFER) return false
    items.push(item)
    return true
  }

  function tick(ms: number, climbing: boolean): T | null {
    if (!climbing) {
      cooldownMs = 0
      return null
    }
    if (cooldownMs > 0) {
      cooldownMs = Math.max(0, cooldownMs - ms)
      if (cooldownMs > 0) return null
    }
    if (!items.length) return null
    const next = items.shift()!
    cooldownMs = BUFFER_INTERVAL_MS
    return next
  }

  function clear() {
    items.length = 0
    cooldownMs = 0
  }

  return {
    push,
    tick,
    clear,
    size: () => items.length
  }
}
