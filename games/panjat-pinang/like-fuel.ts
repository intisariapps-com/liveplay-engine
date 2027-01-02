/**
 * Bahan Bakar Mikro Instan Tap Like Panjat Pinang 3D (`PP-LIKE-MICRO-FUEL` & `PP-ANTISTATIC-V2`):
 * - Pemilik avatar yang sedang memanjat (`isSelf = true`): **Self-Tap Boost** `+0.15m` per `5` tap (cap `<= +0.75m/detik`).
 * - Penonton lain (`isSelf = false`): **Supporter Tap** `+0.08m` per `5` tap (cap `<= +0.48m/detik`).
 * - Tetap berada di bawah nilai Gift (`+2m..15m`) namun langsung terasa responsif di layar.
 */
export const LIKE_FUEL_BATCH = 5
export const LIKE_FUEL_BOOST_M = 0.08
export const LIKE_FUEL_MAX_PER_SEC_M = 0.48
export const LIKE_FUEL_SELF_BOOST_M = 0.15
export const LIKE_FUEL_SELF_MAX_PER_SEC_M = 0.75

function createFuelBucket(boostPerBatch: number, maxPerSec: number) {
  let carryLikes = 0
  let windowStartMs = -Infinity
  let windowBoostM = 0

  function consume(rawCount: number, nowMs: number): number {
    const count = Math.max(0, Math.floor(Number.isFinite(rawCount) ? rawCount : 0))
    if (count <= 0) return 0
    if (nowMs - windowStartMs >= 1000) {
      windowStartMs = nowMs
      windowBoostM = 0
    }
    carryLikes += count
    const batches = Math.floor(carryLikes / LIKE_FUEL_BATCH)
    if (batches <= 0) return 0
    carryLikes %= LIKE_FUEL_BATCH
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

  return {consume, reset}
}

export function createPanjatLikeFuel() {
  const supporter = createFuelBucket(LIKE_FUEL_BOOST_M, LIKE_FUEL_MAX_PER_SEC_M)
  const self = createFuelBucket(LIKE_FUEL_SELF_BOOST_M, LIKE_FUEL_SELF_MAX_PER_SEC_M)

  function consume(rawCount: number, nowMs = Date.now(), isSelf = false): number {
    return (isSelf ? self : supporter).consume(rawCount, nowMs)
  }

  function reset() {
    supporter.reset()
    self.reset()
  }

  return {consume, reset}
}
