/**
 * Profil Pacing NPC Demo Anti-Loop (`PP-ANTISTATIC-V2`):
 * Mencegah bot demo mengulang pola statis 27 detik (1.5m -> 0m -> fail_splash).
 * Setiap giliran demo memilih profil ketinggian, kecepatan panjat, dan jeda puncak berbeda.
 */
export type NpcDemoProfile = {
  id: string
  targetHeightM: number
  climbRatePerSec: number
  holdAtPeakMs: number
}

const DEMO_PROFILES: readonly NpcDemoProfile[] = [
  {id: 'warm-low', targetHeightM: 4.2, climbRatePerSec: 0.42, holdAtPeakMs: 2600},
  {id: 'mid-sprint', targetHeightM: 7.8, climbRatePerSec: 0.56, holdAtPeakMs: 3400},
  {id: 'high-drama', targetHeightM: 11.4, climbRatePerSec: 0.68, holdAtPeakMs: 4000},
  {id: 'near-summit', targetHeightM: 13.8, climbRatePerSec: 0.78, holdAtPeakMs: 4500}
]

export function createNpcDemoPacing() {
  let cursor = 0
  let active: NpcDemoProfile = DEMO_PROFILES[0]
  let reachedPeak = false
  let holdMs = 0

  function nextProfile(): NpcDemoProfile {
    const idx = cursor % DEMO_PROFILES.length
    cursor = (cursor + 1) % DEMO_PROFILES.length
    active = DEMO_PROFILES[idx]
    reachedPeak = false
    holdMs = 0
    return active
  }

  /**
   * Mengembalikan delta ketinggian (+m) untuk bot demo sebelum mencapai puncak targetnya.
   * Setelah `holdAtPeakMs` habis, mengembalikan `0` agar fisika oli mengambil alih secara alami.
   */
  function stepClimb(dtMs: number, currentHeightM: number): number {
    if (dtMs <= 0) return 0
    if (!reachedPeak) {
      if (currentHeightM >= active.targetHeightM) {
        reachedPeak = true
        holdMs = active.holdAtPeakMs
        return 0
      }
      const delta = active.climbRatePerSec * (dtMs / 1000)
      return Math.min(delta, Math.max(0, active.targetHeightM - currentHeightM))
    }
    if (holdMs > 0) {
      holdMs = Math.max(0, holdMs - dtMs)
      return 0.04 * (dtMs / 1000)
    }
    return 0
  }

  function reset() {
    cursor = 0
    active = DEMO_PROFILES[0]
    reachedPeak = false
    holdMs = 0
  }

  return {nextProfile, stepClimb, current: () => active, isHoldingOrClimbing: () => !reachedPeak || holdMs > 0, reset}
}
