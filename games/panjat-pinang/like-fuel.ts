/**
 * Bahan Bakar Mikro Instan Tap Like Panjat Pinang 3D (`PP-LIKE-MICRO-FUEL`, `PP-ANTISTATIC-V2`, `PP-LIVE-TUNING`):
 * - Pemilik avatar yang sedang memanjat (`isSelf = true`): **Self-Tap Boost** default `+0.15m` per `5` tap (cap `<= +0.75m/detik`).
 * - Penonton lain (`isSelf = false`): **Supporter Tap** default `+0.08m` per `5` tap (cap `<= +0.48m/detik`).
 * - Mendukung konfigurasi live tanpa reset (`batchSize`, `supporterBoostM`, `selfBoostM`).
 */
export const LIKE_FUEL_BATCH = 5
export const LIKE_FUEL_BOOST_M = 0.08
export const LIKE_FUEL_MAX_PER_SEC_M = 0.48
export const LIKE_FUEL_SELF_BOOST_M = 0.15
export const LIKE_FUEL_SELF_MAX_PER_SEC_M = 0.75

export type PanjatLikeFuelConfig = {
  batchSize?: number
  supporterBoostM?: number
  selfBoostM?: number
}

function createFuelBucket(initialBoost: number, initialMaxPerSec: number) {
  let batchSize = LIKE_FUEL_BATCH
  let boostPerBatch = initialBoost
  let maxPerSec = initialMaxPerSec
  let carryLikes = 0
  let windowStartMs = -Infinity
  let windowBoostM = 0

  function configure(nextBatch: number, nextBoost: number, minCap: number) {
    batchSize = Math.max(1, Math.min(25, Math.floor(nextBatch)))
    boostPerBatch = Math.max(0.02, Math.min(2, nextBoost))
    maxPerSec = Math.max(minCap, Number((boostPerBatch * 6).toFixed(2)))
  }

  function consume(rawCount: number, nowMs: number): number {
    const count = Math.max(0, Math.floor(Number.isFinite(rawCount) ? rawCount : 0))
    if (count <= 0) return 0
    if (nowMs - windowStartMs >= 1000) {
      windowStartMs = nowMs
      windowBoostM = 0
    }
    carryLikes += count
    const batches = Math.floor(carryLikes / batchSize)
    if (batches <= 0) return 0
    carryLikes %= batchSize
    const remainingCap = Math.max(0, Number((maxPerSec - windowBoostM).toFixed(4)))
    if (remainingCap <= 0) return 0
    const boostM = Number(Math.min(remainingCap, batches * boostPerBatch).toFixed(2))
    windowBoostM = Number((windowBoostM + boostM).toFixed(4))
    return boostM
  }

  function reset() {
    carryLikes = 0
    windowStartMs = -Infinity
    windowBoostM = 0
  }

  return {configure, consume, reset}
}

export function createPanjatLikeFuel(initial?: PanjatLikeFuelConfig) {
  const supporter = createFuelBucket(LIKE_FUEL_BOOST_M, LIKE_FUEL_MAX_PER_SEC_M)
  const self = createFuelBucket(LIKE_FUEL_SELF_BOOST_M, LIKE_FUEL_SELF_MAX_PER_SEC_M)

  function configure(opts?: PanjatLikeFuelConfig) {
    if (!opts) return
    const b = opts.batchSize ?? LIKE_FUEL_BATCH
    supporter.configure(b, opts.supporterBoostM ?? LIKE_FUEL_BOOST_M, LIKE_FUEL_MAX_PER_SEC_M)
    self.configure(b, opts.selfBoostM ?? LIKE_FUEL_SELF_BOOST_M, LIKE_FUEL_SELF_MAX_PER_SEC_M)
  }

  if (initial) configure(initial)

  function consume(rawCount: number, nowMs = Date.now(), isSelf = false): number {
    return (isSelf ? self : supporter).consume(rawCount, nowMs)
  }

  function reset() {
    supporter.reset()
    self.reset()
  }

  return {configure, consume, reset}
}
