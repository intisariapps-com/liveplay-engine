/**
 * Bahan Bakar Mikro Instan Tap Like Panjat Pinang 3D (`PP-LIKE-MICRO-FUEL`):
 * - Setiap akumulasi `5` tap Like memberi dorongan mikro `+0.06m` saat pemanjat aktif.
 * - Dibatasi ketat `<= +0.36m/detik` (anti-spam) agar tetap di bawah Komentar (`+0.65m`) & Gift (`+2m..15m`).
 * - Memicu *Endowment Effect* & *instant cause-and-effect* tanpa merusak nilai saweran.
 */
export const LIKE_FUEL_BATCH = 5
export const LIKE_FUEL_BOOST_M = 0.06
export const LIKE_FUEL_MAX_PER_SEC_M = 0.36

export function createPanjatLikeFuel() {
  let carryLikes = 0
  let windowStartMs = -Infinity
  let windowBoostM = 0

  function consume(rawCount: number, nowMs = Date.now()): number {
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

    const remainingCap = Math.max(0, Number((LIKE_FUEL_MAX_PER_SEC_M - windowBoostM).toFixed(4)))
    if (remainingCap <= 0) return 0

    const boostM = Number(Math.min(remainingCap, batches * LIKE_FUEL_BOOST_M).toFixed(2))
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
