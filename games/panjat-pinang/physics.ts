export const MAX_HEIGHT_M = 15
export const START_HEIGHT_M = 1.5
export const TURN_START_GRACE_SEC = 4
export const TURN_START_GRACE_SLIP_PER_SEC = 0.04
export const CLIFFHANGER_MIN_HEIGHT_M = 3.0
export const CLIFFHANGER_RESCUE_JUMP_M = 1.2
export const CLIFFHANGER_NAIK_NEEDED = 3

export type Prize17an = {
  id: 'prize_bike' | 'prize_fan' | 'prize_tv' | 'prize_pot' | 'prize_trophy'
  label: string
  icon: string
}

/** 5 Hadiah Fisik Roda 17-an di puncak 15m (GDD §1 & Blueprint §2.1). */
export const PRIZES_17AN: readonly Prize17an[] = [
  {id: 'prize_bike', label: 'Sepeda 17-an', icon: '🚲'},
  {id: 'prize_fan', label: 'Kipas Angin', icon: '🌀'},
  {id: 'prize_tv', label: 'TV Retro', icon: '📺'},
  {id: 'prize_pot', label: 'Panci Emas', icon: '🍲'},
  {id: 'prize_trophy', label: 'Piala Jackpot', icon: '🏆'}
]

export function pickPrize17an(seed: number): Prize17an {
  const idx = Math.abs(Math.floor(seed)) % PRIZES_17AN.length
  return PRIZES_17AN[idx]
}

/** Laju melorot alami (meter/detik) sesuai 4 zona Kadar Oli bertahap (PP-PHYSICS-OIL35). */
export function oilSlipRatePerSec(oilLevel: number): number {
  if (oilLevel <= 30) return 0.12
  if (oilLevel <= 55) return 0.16
  if (oilLevel <= 75) return 0.24
  return 0.38
}

/**
 * Laju melorot efektif memperhitungkan Grace Period awal giliran (0..4 dtk)
 * agar pemanjat pada fase oli 35% tidak langsung jatuh dalam 6–7 detik.
 */
export function effectiveOilSlipPerSec(oilLevel: number, turnElapsedSec: number): number {
  if (turnElapsedSec >= 0 && turnElapsedSec < TURN_START_GRACE_SEC) {
    return Math.min(oilSlipRatePerSec(oilLevel), TURN_START_GRACE_SLIP_PER_SEC)
  }
  return oilSlipRatePerSec(oilLevel)
}

/**
 * Tambahan laju melorot (meter/detik) oleh Fatigue Timer V3:
 * - 0..60 dtk: 0 m/dtk (stamina penuh).
 * - 60..120 dtk: naik bertahap 0.08 -> 0.55 m/dtk agar 1 giliran tuntas ±1-1,5 menit.
 */
export function fatigueExtraSlipPerSec(turnElapsedSec: number, startSec = 60, hardCapSec = 120): number {
  if (turnElapsedSec <= startSec) return 0
  const span = Math.max(1, hardCapSec - startSec)
  const t = Math.max(0, Math.min(1, (turnElapsedSec - startSec) / span))
  return Number((0.08 + t * 0.47).toFixed(3))
}

export type GiftPhysicsDelta = {
  heightDelta: number
  oilDelta: number
  shieldSec: number
  boostSec: number
  goldenRoundSec: number
  cameraOrbitSec: number
  triggerCliffhanger: boolean
  instantSummit: boolean
  blockedByShield: boolean
}

/** Menghitung dampak fisika 14 Gift Panjat Pinang V2 secara deterministik. */
export function computeGiftPhysics(
  giftKey: string,
  count: number,
  currentHeightM: number,
  shieldActive: boolean
): GiftPhysicsDelta {
  const qty = Math.max(1, Math.min(20, Math.floor(count)))
  const zero: GiftPhysicsDelta = {
    heightDelta: 0,
    oilDelta: 0,
    shieldSec: 0,
    boostSec: 0,
    goldenRoundSec: 0,
    cameraOrbitSec: 0,
    triggerCliffhanger: false,
    instantSummit: false,
    blockedByShield: false
  }

  // Kubu Helper
  switch (giftKey) {
    case 'rose':
      return {...zero, heightDelta: 0.8 * qty, oilDelta: -4 * qty}
    case 'coffee':
      return {...zero, heightDelta: 0.9 * qty, boostSec: 2}
    case 'jarihati':
      return {...zero, heightDelta: 1.5 * qty, oilDelta: -18 * qty}
    case 'parfum':
      return {...zero, heightDelta: 3.0 * qty, shieldSec: 3}
    case 'moneygun':
      return {...zero, heightDelta: 6.0 * qty, shieldSec: 6}
    case 'galaxy':
      return {...zero, heightDelta: 9.0 * qty, instantSummit: currentHeightM + 9.0 * qty >= MAX_HEIGHT_M}
    case 'kacamata':
      return {...zero, cameraOrbitSec: 6}
    case 'confetti':
      return {...zero, goldenRoundSec: 15}
    case 'unknown':
      return {...zero, heightDelta: 0.5 * qty}
  }

  // Kubu Troll: diblokir jika Shield anti-oli sedang aktif
  if (shieldActive) {
    return {...zero, blockedByShield: true}
  }

  switch (giftKey) {
    case 'cabai':
      return {...zero, heightDelta: -1.0 * qty, oilDelta: 8 * qty}
    case 'petir':
      return {...zero, heightDelta: -1.2 * qty}
    case 'eskrim':
      return {...zero, heightDelta: -1.0 * qty, oilDelta: 10 * qty}
    case 'donat':
      return {
        ...zero,
        heightDelta: -2.8 * qty,
        oilDelta: 30 * qty,
        triggerCliffhanger: currentHeightM >= CLIFFHANGER_MIN_HEIGHT_M
      }
    case 'topi':
      return {
        ...zero,
        heightDelta: -3.5 * qty,
        triggerCliffhanger: currentHeightM >= CLIFFHANGER_MIN_HEIGHT_M
      }
    case 'corgi':
      return {
        ...zero,
        heightDelta: -4.8 * qty,
        triggerCliffhanger: currentHeightM >= CLIFFHANGER_MIN_HEIGHT_M
      }
    default:
      return zero
  }
}

export function clampHeight(h: number): number {
  return Math.max(0, Math.min(MAX_HEIGHT_M, Number(h.toFixed(2))))
}

export function clampOil(oil: number): number {
  return Math.max(0, Math.min(100, Math.round(oil)))
}
