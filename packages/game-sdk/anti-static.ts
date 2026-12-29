/**
 * Kontrak & Helper Bersama Anti-Static dan FYP-Safe (`S28` · `docs/srs/10-standar-game-baru-anti-static.md`):
 * Digunakan oleh setiap game baru di `games/registry.ts` serta Anti-Static Gate di `scripts/audit-interactions.mjs`.
 */

export const ANTI_STATIC_CONTRACT = {
  maxAutoCamIntervalSec: 15,
  defaultAutoCamIntervalSec: 14,
  minTtsBankSize: 40,
  minTtsLruWindow: 10,
  maxLinesPerFile: 1000
} as const

const HARD_SELL_OR_BAIT_RE = /\b(?:wajib\s+(?:gift|koin|kirim|sawer)|harus\s+(?:gift|koin|kirim|sawer)|follow\s*back|fast-?track|hadiah\s+(?:uang|fisik)|transfer\s+uang)\b/i

export function pickAutoCamAngle<T extends string>(
  clockSec: number,
  modes: readonly T[],
  intervalSec: number = ANTI_STATIC_CONTRACT.defaultAutoCamIntervalSec
): T {
  const safeInterval = Math.max(4, Math.min(ANTI_STATIC_CONTRACT.maxAutoCamIntervalSec, intervalSec))
  const idx = Math.floor(Math.max(0, clockSec) / safeInterval) % modes.length
  return modes[idx]
}

export function isFypSafeText(text: string): boolean {
  if (!text) return true
  return !HARD_SELL_OR_BAIT_RE.test(text)
}

export function computeFrameByteDiffRatio(a: Uint8Array, b: Uint8Array): number {
  const maxLen = Math.max(a.length, b.length)
  if (maxLen === 0) return 0
  const minLen = Math.min(a.length, b.length)
  let diff = Math.abs(a.length - b.length)
  for (let i = 0; i < minLen; i++) {
    if (a[i] !== b[i]) diff++
  }
  return diff / maxLen
}

export function evaluateTtsVariety(ids: readonly string[], minUniqueRatio = 0.65): {
  ok: boolean
  total: number
  unique: number
  ratio: number
} {
  const total = ids.length
  if (total === 0) return {ok: false, total: 0, unique: 0, ratio: 0}
  const unique = new Set(ids).size
  const ratio = unique / total
  return {ok: ratio >= minUniqueRatio, total, unique, ratio}
}
