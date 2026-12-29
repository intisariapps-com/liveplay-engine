/**
 * Konfigurasi Terpusat Panjat Pinang 3D V3 (`TLG-002`):
 * Mesin Poin Universal Akumulatif & Batasan Antrian Total (Dual-Layer).
 * Satu sumber kebenaran bagi `queue.ts`, `hype-tank.ts`, `gifts.ts`, `physics.ts`, dan `play.ts`.
 */
export const PANJAT_PINANG_V3_CONFIG = {
  gameId: 'panjat-pinang',
  code: 'TLG-002',
  version: '3.0',
  universalCoinToEnergy: 15,
  universalCoinToScore: 2,
  overflowDrainPerSec: 160,
  finaleLockMs: 6000,
  feverDurationSec: 15,
  snipingRatio: 0.85,
  levelWaveGrowthPct: 0.12,
  levelMaxScale: 2,
  baseThresholds: [100, 300, 700, 1500, 3000] as readonly [number, number, number, number, number],
  queue: {
    maxActiveSlots: 8,
    vipSlots: 2,
    regularSlots: 6,
    maxWaitingPool: 25,
    vipMinCoins: 10,
    vipShieldSec: 4,
    tier1PushPerCoinM: 0.25,
    tier1MaxPushM: 2.25,
    turnFatigueStartSec: 45,
    turnHardCapSec: 60,
    turnWarningSec: 15,
    turnSuddenDeathSec: 10,
    estMinutesPerSlot: 1.1
  },
  freeInteractions: {
    likeMilestone: {
      baseTarget: 50,
      waveGrowthFactor: 1.45,
      maxTarget: 1000,
      idleDecaySec: 60,
      idleDecayPct: 0.2,
      energyReward: 25,
      oilReducePct: 8,
      pushHeightM: 0.5
    },
    follow: {
      energy: 40,
      score: 2,
      queuePriority: 'fast_track_regular' as const,
      staminaBonusPct: 15
    },
    share: {
      energy: 30,
      score: 2,
      queuePriority: 'fast_track_regular' as const,
      shieldSec: 2
    },
    chatRegisterKeyword: {
      word: 'PINANG',
      energy: 6,
      score: 1,
      queuePriority: 'regular' as const
    },
    chatDuelKeywords: {
      up: 'NAIK',
      down: 'LICIN',
      energy: 4,
      upHeightM: 0.65,
      downOilPct: 5,
      downHeightM: 0.45
    }
  },
  signatureBypass: [
    {giftKey: 'cabai' as const, alias: 'chili', coins: 1, instantFx: 'troll_spicy_slip'},
    {giftKey: 'donat' as const, alias: 'donut', coins: 30, instantFx: 'troll_oil_bucket_cliffhanger'},
    {giftKey: 'corgi' as const, alias: 'corgi', coins: 299, instantFx: 'troll_corgi_pole_crash'}
  ]
} as const

export type PanjatV3Config = typeof PANJAT_PINANG_V3_CONFIG
