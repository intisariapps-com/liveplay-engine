import type {PanjatClimber} from '../../packages/client/panjat-pinang.ts'
import {PANJAT_PINANG_V3_CONFIG} from './config.ts'

export type QueueUser = {id: string; username: string}
export type QueueSource = 'vip' | 'gift' | 'fast-track' | 'pinang'

export type EnqueueOptions = {
  vip?: boolean
  source?: QueueSource
  coins?: number
  staminaBonusPct?: number
  shieldSec?: number
}

export type EnqueueOutcome = {
  status: 'queued' | 'vip-queued' | 'vip-promoted' | 'chalk-boost' | 'pooled' | 'full'
  climber?: PanjatClimber
}

export type QueueMeta = {
  activeCount: number
  maxSlots: number
  vipCount: number
  regularCount: number
  poolCount: number
  maxPool: number
  estWaitMin: number
}

type InternalSlot = {
  climber: PanjatClimber
  source: QueueSource
  paid: boolean
  coins: number
  legacyVipOrder: boolean
  seq: number
}

const MAX_ACTIVE = PANJAT_PINANG_V3_CONFIG.queue.maxActiveSlots
const MAX_POOL = PANJAT_PINANG_V3_CONFIG.queue.maxWaitingPool
const MAX_FALLBACK_QUEUE = 10
const MAX_BUFFER = 24
const BUFFER_INTERVAL_MS = 650

const SOURCE_RANK: Record<QueueSource, number> = {
  vip: 4,
  gift: 3,
  'fast-track': 2,
  pinang: 1
}

import {GLOBAL_FAKE_VIEWER_NAMES} from '../../packages/game-sdk/fake-viewers.ts'

function pickNaturalDemoName(seq: number): string {
  const idx = Math.abs(seq - 1) % GLOBAL_FAKE_VIEWER_NAMES.length
  return GLOBAL_FAKE_VIEWER_NAMES[idx]
}

function colorFromUser(id: string, username: string): number {
  const seed = (id + ':' + username)
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  return h % 8
}

function makeClimber(user: QueueUser, vip: boolean, staminaBonusPct = 0, shieldSec = 0): PanjatClimber {
  return {
    id: user.id,
    username: user.username,
    vip,
    chalkBonusPct: Math.min(50, Math.max(0, Math.round(staminaBonusPct))),
    shieldSec: Math.max(0, shieldSec),
    colorIdx: colorFromUser(user.id, user.username)
  }
}

/**
 * Antrian Pemanjat Terbatas Panjat Pinang 3D V3 (Bounded Queue Maks 8 Slot + Waiting Pool 25):
 * - Slot #1-#2: Jalur VIP (Gift Tier 2-4 >= 10 koin, shield 4 dtk, urutan koin tertinggi/terbaru).
 * - Slot #3-#8: Jalur Reguler (Prioritas: Gift Tier 1 > Follow/Share Fast-Track > Komentar PINANG).
 * - Saat Penuh (8/8):
 *   - Dobel -> bonus stamina/kapur + shield (tidak menggandakan slot).
 *   - Gratis (PINANG/Follow/Share) -> Waiting Pool (Follow/Share di puncak Pool gratis).
 *   - Gift Tier 1 -> Prioritas #1 Waiting Pool.
 *   - VIP -> Salip Slot #1, hanya menggeser peserta gratis terbawah ke puncak Pool (peserta berbayar tidak pernah tergusur).
 * - Kompatibel penuh dengan panggilan legacy V1 (`enqueue(u, {vip})` & `registerFreeFallback`).
 */
export function createClimberQueue() {
  const active: InternalSlot[] = []
  const pool: InternalSlot[] = []
  const fallback: (QueueUser & {seq: number})[] = []
  let reserved: InternalSlot | undefined
  let reservedRetry = false
  const retries: {slot: InternalSlot; blockers: Set<number>}[] = []
  let seqCounter = 0
  let demoCounter = 0

  function insertOrdered(list: InternalSlot[], slot: InternalSlot) {
    const rank = SOURCE_RANK[slot.source]
    let idx = list.length
    for (let i = 0; i < list.length; i++) {
      const cur = list[i]
      const curRank = SOURCE_RANK[cur.source]
      if (rank > curRank) {
        idx = i
        break
      }
      if (rank === curRank && slot.source === 'vip' && !slot.legacyVipOrder) {
        // V3 VIP: koin tertinggi / terbaru langsung salip di atas VIP lama
        if (slot.coins >= cur.coins) {
          idx = i
          break
        }
      }
    }
    list.splice(idx, 0, slot)
  }

  function insertIntoPool(slot: InternalSlot): boolean {
    if (pool.length >= MAX_POOL) {
      // Jika slot baru lebih tinggi prioritasnya dari elemen terbawah Pool, gantikan yang paling bawah
      const last = pool[pool.length - 1]
      if (!last || SOURCE_RANK[slot.source] <= SOURCE_RANK[last.source]) return false
      pool.pop()
    }
    insertOrdered(pool, slot)
    return true
  }

  function insertDisplacedFreeToPool(displaced: InternalSlot) {
    const firstFree = pool.findIndex(s => !s.paid)
    if (firstFree < 0) pool.push(displaced)
    else pool.splice(firstFree, 0, displaced)
    if (pool.length > MAX_POOL) pool.pop()
  }

  function promoteFromPool() {
    while (active.length < MAX_ACTIVE && pool.length > 0) {
      const next = pool.shift()!
      insertOrdered(active, next)
    }
  }

  function enqueue(user: QueueUser, opts: EnqueueOptions = {}): EnqueueOutcome {
    const legacyCall = opts.source === undefined
    const source: QueueSource = opts.source ?? (opts.vip ? 'vip' : 'gift')
    const isVip = source === 'vip' || Boolean(opts.vip)
    const paid = source === 'vip' || source === 'gift'
    const coins = Math.max(0, Math.round(opts.coins ?? (source === 'vip' ? 20 : source === 'gift' ? 1 : 0)))
    const defaultShield = isVip ? (legacyCall ? 3 : PANJAT_PINANG_V3_CONFIG.queue.vipShieldSec) : 0
    const shieldSec = Math.max(defaultShield, opts.shieldSec ?? 0)
    const staminaBonus = opts.staminaBonusPct ?? 0

    const held = reserved?.climber.id === user.id ? reserved : retries.find(r => r.slot.climber.id === user.id)?.slot
    if (held) {
      held.climber.username = user.username
      held.paid ||= paid
      held.coins = Math.max(held.coins, coins)
      held.climber.vip ||= isVip
      held.climber.shieldSec = Math.max(held.climber.shieldSec, shieldSec)
      held.climber.chalkBonusPct = Math.min(50, held.climber.chalkBonusPct + (staminaBonus || 10))
      if (SOURCE_RANK[source] > SOURCE_RANK[held.source]) held.source = source
      return {status: 'chalk-boost', climber: {...held.climber}}
    }

    // 1. Cek apakah user sudah berada di Antrian Aktif (#1-#8) -> anti-dobel!
    const actIdx = active.findIndex(s => s.climber.id === user.id)
    if (actIdx >= 0) {
      const existing = active[actIdx]
      existing.climber.username = user.username
      existing.paid = existing.paid || paid
      existing.coins = Math.max(existing.coins, coins)
      existing.climber.shieldSec = Math.max(existing.climber.shieldSec, shieldSec)
      if (isVip && !existing.climber.vip) {
        existing.climber.vip = true
        existing.source = 'vip'
        existing.legacyVipOrder = legacyCall
        active.splice(actIdx, 1)
        insertOrdered(active, existing)
        return {status: 'vip-promoted', climber: {...existing.climber}}
      }
      const boost = staminaBonus > 0 ? staminaBonus : 10
      existing.climber.chalkBonusPct = Math.min(50, existing.climber.chalkBonusPct + boost)
      return {status: 'chalk-boost', climber: {...existing.climber}}
    }

    // 2. Cek apakah user sudah ada di Waiting Pool -> upgrade prioritas bila naik kelas
    const poolIdx = pool.findIndex(s => s.climber.id === user.id)
    if (poolIdx >= 0) {
      const existing = pool[poolIdx]
      existing.climber.username = user.username
      existing.paid = existing.paid || paid
      existing.coins = Math.max(existing.coins, coins)
      existing.climber.shieldSec = Math.max(existing.climber.shieldSec, shieldSec)
      existing.climber.chalkBonusPct = Math.min(50, existing.climber.chalkBonusPct + (staminaBonus > 0 ? staminaBonus : 10))
      if (SOURCE_RANK[source] > SOURCE_RANK[existing.source]) {
        pool.splice(poolIdx, 1)
        existing.source = source
        existing.climber.vip = existing.climber.vip || isVip
        existing.legacyVipOrder = legacyCall
        // Jika baru naik ke VIP dan ada slot gratis di active, langsung salip masuk!
        if (isVip) {
          const freeIdx = findLastFreeIndex()
          if (freeIdx >= 0) {
            const [displaced] = active.splice(freeIdx, 1)
            insertDisplacedFreeToPool(displaced)
            insertOrdered(active, existing)
            return {status: 'vip-promoted', climber: {...existing.climber}}
          }
        }
        insertIntoPool(existing)
      }
      return {status: 'pooled', climber: {...existing.climber}}
    }

    const slot: InternalSlot = {
      climber: makeClimber(user, isVip, staminaBonus, shieldSec),
      source,
      paid,
      coins,
      legacyVipOrder: legacyCall,
      seq: ++seqCounter
    }

    // 3. Masih ada slot kosong di Antrian Aktif (< 8)
    if (active.length < MAX_ACTIVE) {
      insertOrdered(active, slot)
      return {status: isVip ? 'vip-queued' : 'queued', climber: {...slot.climber}}
    }

    // 4. Antrian Aktif PENUH (8/8)
    if (isVip) {
      const freeIdx = findLastFreeIndex()
      if (freeIdx >= 0) {
        // Geser peserta jalur gratis paling belakang ke puncak Waiting Pool
        const [displaced] = active.splice(freeIdx, 1)
        insertDisplacedFreeToPool(displaced)
        insertOrdered(active, slot)
        return {status: 'vip-queued', climber: {...slot.climber}}
      }
      // Semua 8 slot berbayar koin -> anti-gusur peserta berbayar; VIP masuk puncak Waiting Pool
      return insertIntoPool(slot)
        ? {status: 'pooled', climber: {...slot.climber}}
        : {status: 'full'}
    }

    return insertIntoPool(slot)
      ? {status: 'pooled', climber: {...slot.climber}}
      : {status: 'full'}
  }

  function findLastFreeIndex(): number {
    for (let i = active.length - 1; i >= 0; i--) {
      if (!active[i].paid) return i
    }
    return -1
  }

  function registerFreeFallback(user: QueueUser) {
    if (reserved?.climber.id === user.id || retries.some(r => r.slot.climber.id === user.id)) return
    if (active.some(s => s.climber.id === user.id)) return
    if (pool.some(s => s.climber.id === user.id)) return
    if (fallback.some(c => c.id === user.id)) return
    fallback.push({id: user.id, username: user.username, seq: ++seqCounter})
    if (fallback.length > MAX_FALLBACK_QUEUE) fallback.shift()
  }

  function popNext(autoDemo: boolean): PanjatClimber | null {
    const nextSlot = active.shift()
    if (nextSlot) {
      promoteFromPool()
      return {...nextSlot.climber}
    }
    const nextFree = fallback.shift()
    if (nextFree) return makeClimber(nextFree, false)
    if (autoDemo) {
      demoCounter += 1
      const name = pickNaturalDemoName(demoCounter)
      return makeClimber({id: `demo-${demoCounter}`, username: name}, false)
    }
    return null
  }

  function reserveNext(autoDemo: boolean): PanjatClimber | null {
    if (reserved) return {...reserved.climber}
    const waiting = new Set([...active, ...pool, ...fallback].map(s => s.seq))
    const ready = retries.findIndex(r => ![...r.blockers].some(seq => waiting.has(seq)))
    reservedRetry = ready >= 0
    if (ready >= 0) reserved = retries.splice(ready, 1)[0].slot
    else {
      reserved = active.shift()
      promoteFromPool()
    }
    if (!reserved && fallback.length) {
      const user = fallback.shift()!
      reserved = {climber: makeClimber(user, false), source: 'pinang', paid: false, coins: 0, legacyVipOrder: false, seq: user.seq}
    }
    if (reserved) return {...reserved.climber}
    return popNext(autoDemo)
  }

  function releaseReservation(timeout: boolean): 'retry-scheduled' | 'missed' | 'released' {
    let outcome: 'retry-scheduled' | 'missed' | 'released' = timeout && reserved?.paid && reservedRetry ? 'missed' : 'released'
    if (reserved && timeout && reserved.paid && !reservedRetry) {
      outcome = 'retry-scheduled'
      retries.push({slot: reserved, blockers: new Set([...active, ...pool, ...fallback].map(s => s.seq))})
    }
    reserved = undefined
    reservedRetry = false
    return outcome
  }

  function meta(): QueueMeta {
    const vipCount = active.filter(s => s.climber.vip).length
    const activeCount = active.length
    return {
      activeCount,
      maxSlots: MAX_ACTIVE,
      vipCount,
      regularCount: activeCount - vipCount,
      poolCount: pool.length,
      maxPool: MAX_POOL,
      estWaitMin: activeCount === 0 ? 0 : Math.max(1, Math.round(activeCount * PANJAT_PINANG_V3_CONFIG.queue.estMinutesPerSlot))
    }
  }

  function removeUser(userId: string): boolean {
    const aIdx = active.findIndex(s => s.climber.id === userId)
    if (aIdx >= 0) {
      active.splice(aIdx, 1)
      promoteFromPool()
      return true
    }
    const pIdx = pool.findIndex(s => s.climber.id === userId)
    if (pIdx >= 0) {
      pool.splice(pIdx, 1)
      return true
    }
    const retryIdx = retries.findIndex(r => r.slot.climber.id === userId)
    if (retryIdx >= 0) { retries.splice(retryIdx, 1); return true }
    const fIdx = fallback.findIndex(c => c.id === userId)
    if (fIdx >= 0) {
      fallback.splice(fIdx, 1)
      return true
    }
    return false
  }

  function clear() {
    reserved = undefined
    reservedRetry = false
    retries.length = 0
    active.length = 0
    pool.length = 0
    fallback.length = 0
    seqCounter = 0
    demoCounter = 0
  }

  return {
    reserveNext,
    releaseReservation,
    reservedClimber: () => reserved ? {...reserved.climber} : null,
    enqueue,
    registerFreeFallback,
    popNext,
    removeUser,
    clear,
    meta,
    list: () => active.map(s => ({...s.climber})),
    poolList: () => pool.map(s => ({...s.climber})),
    size: () => active.length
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
