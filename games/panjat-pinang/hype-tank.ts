import type {PanjatGiftKey} from './gifts.ts'
import {PANJAT_PINANG_V3_CONFIG} from './config.ts'

export type PanjatHypeLevel = 1 | 2 | 3 | 4 | 5
export type PanjatCameraCue = 'climberFollow' | 'widePole' | 'closeupHero' | 'orbit360' | 'summitHero'
export type HypeOverflowCapMode = 'cap-1-wave' | 'no-overflow' | 'unlimited'

export type PanjatHypeBurst = {
  level: PanjatHypeLevel
  label: string
  icon: string
  finisher: string
  wave: number
  giftKey: PanjatGiftKey
  cameraMode: PanjatCameraCue
  isFinale: boolean
}

export type PanjatHypeSnapshot = {
  wave: number
  energy: number
  maxEnergy: number
  nextLevel: PanjatHypeLevel
  nextLevelLabel: string
  nextLevelIcon: string
  nextThreshold: number
  levelThresholds: [number, number, number, number, number]
  unlockedLevels: PanjatHypeLevel[]
  overflowBank: number
  finaleLockSec: number
  sniping: boolean
  likeCount: number
  likeTarget: number
  lastFinisher?: {level: PanjatHypeLevel; label: string; username: string; wave: number}
}

const C = PANJAT_PINANG_V3_CONFIG

export const PANJAT_HYPE_RULES_V2 = {
  coinToEnergy: C.universalCoinToEnergy,
  followEnergy: C.freeInteractions.follow.energy,
  shareEnergy: C.freeInteractions.share.energy,
  pinangEnergy: C.freeInteractions.chatRegisterKeyword.energy,
  naikEnergy: C.freeInteractions.chatDuelKeywords.energy,
  licinEnergy: C.freeInteractions.chatDuelKeywords.energy,
  likeBaseTarget: C.freeInteractions.likeMilestone.baseTarget,
  likeWaveGrowth: C.freeInteractions.likeMilestone.waveGrowthFactor,
  likeMaxTarget: C.freeInteractions.likeMilestone.maxTarget,
  likeRewardEnergy: C.freeInteractions.likeMilestone.energyReward,
  idleDecayIntervalMs: C.freeInteractions.likeMilestone.idleDecaySec * 1000,
  idleDecayFactor: 1 - C.freeInteractions.likeMilestone.idleDecayPct,
  levelWaveGrowthPct: C.levelWaveGrowthPct,
  levelMaxScale: C.levelMaxScale,
  finaleLockMs: C.finaleLockMs,
  overflowDrainPerSec: C.overflowDrainPerSec,
  snipingRatio: C.snipingRatio,
  baseThresholds: C.baseThresholds
} as const

/** Tangga Eskalasi 5 Level Native Panjat Pinang V3 (Blueprint §5). */
const LEVEL_META: Record<
  PanjatHypeLevel,
  {label: string; icon: string; keys: readonly PanjatGiftKey[]; camera: PanjatCameraCue}
> = {
  1: {label: 'Kapur vs Keringat', icon: '🫰', keys: ['jarihati', 'petir'], camera: 'climberFollow'},
  2: {label: 'Hujan Sabun 17-an', icon: '🫧', keys: ['topi', 'eskrim'], camera: 'widePole'},
  3: {label: 'Ember Oli vs Pegas', icon: '🛢️', keys: ['donat'], camera: 'closeupHero'},
  4: {label: 'Corgi Tabrak 360°', icon: '🐶', keys: ['corgi'], camera: 'orbit360'},
  5: {label: 'Grand Finale 17-an 2×', icon: '🌌', keys: ['galaxy'], camera: 'summitHero'}
}

export function panjatLikeTargetForWave(wave: number): number {
  const idx = Math.max(0, Math.floor(wave) - 1)
  const scaled = Math.round(PANJAT_HYPE_RULES_V2.likeBaseTarget * Math.pow(PANJAT_HYPE_RULES_V2.likeWaveGrowth, idx))
  return Math.max(PANJAT_HYPE_RULES_V2.likeBaseTarget, Math.min(PANJAT_HYPE_RULES_V2.likeMaxTarget, scaled))
}

export function panjatLevelThresholdsForWave(wave: number): [number, number, number, number, number] {
  const idx = Math.max(0, Math.floor(wave) - 1)
  const scale = Math.min(PANJAT_HYPE_RULES_V2.levelMaxScale, 1 + idx * PANJAT_HYPE_RULES_V2.levelWaveGrowthPct)
  return PANJAT_HYPE_RULES_V2.baseThresholds.map(v => Math.round(v * scale)) as [number, number, number, number, number]
}

export function createPanjatHypeTank() {
  let wave = 1
  let energy = 0
  let overflowBank = 0
  let overflowMode: HypeOverflowCapMode = 'unlimited'
  let finaleLockMs = 0

  function clampOverflow() {
    if (overflowMode === 'no-overflow') overflowBank = 0
    else if (overflowMode === 'cap-1-wave') {
      const nextCap = panjatLevelThresholdsForWave(wave + 1)[4]
      overflowBank = Math.min(overflowBank, nextCap)
    }
  }
  let likeCount = 0
  let likeTarget = panjatLikeTargetForWave(1)
  let lastLikeMilestones = 0
  let idleMs = 0
  let overflowCarry = 0
  let burstCounter = 0
  let lastContributor = 'Penonton'
  let unlocked = new Set<PanjatHypeLevel>()
  let lastFinisher: PanjatHypeSnapshot['lastFinisher']

  function pickGiftKey(level: PanjatHypeLevel): PanjatGiftKey {
    const keys = LEVEL_META[level].keys
    return keys[burstCounter++ % keys.length]
  }

  function applyEnergy(amount: number, actor: string, allowTrigger = true): PanjatHypeBurst[] {
    if (amount <= 0) return []
    const who = actor.trim() || lastContributor
    lastContributor = who

    if (finaleLockMs > 0 || !allowTrigger) {
      overflowBank += amount
      clampOverflow()
      return []
    }

    const thresholds = panjatLevelThresholdsForWave(wave)
    const maxEnergy = thresholds[4]
    const nextTotal = energy + amount
    const bursts: PanjatHypeBurst[] = []

    const cappedEnergy = Math.min(maxEnergy, nextTotal)
    const excess = Math.max(0, nextTotal - maxEnergy)
    energy = cappedEnergy

    const newlyUnlocked: PanjatHypeLevel[] = []
    for (let i = 0; i < 5; i++) {
      const level = (i + 1) as PanjatHypeLevel
      if (!unlocked.has(level) && energy >= thresholds[i]) {
        unlocked.add(level)
        idleMs = 0
        newlyUnlocked.push(level)
      }
    }

    // Tanpa overflow: satu aksi hanya menayangkan ledakan level tertinggi yang dicapai.
    // Level di bawahnya tetap tercatat terbuka, tetapi tidak membuat rentetan animasi.
    const burstLevels = overflowMode === 'no-overflow' ? newlyUnlocked.slice(-1) : newlyUnlocked
    for (const level of burstLevels) {
      const meta = LEVEL_META[level]
      lastFinisher = {level, label: meta.label, username: who, wave}
      bursts.push({
        level,
        label: meta.label,
        icon: meta.icon,
        finisher: who,
        wave,
        giftKey: pickGiftKey(level),
        cameraMode: meta.camera,
        isFinale: level === 5
      })
    }

    if (unlocked.has(5)) {
      overflowBank += excess
      clampOverflow()
      finaleLockMs = PANJAT_HYPE_RULES_V2.finaleLockMs
    }

    return bursts
  }

  function rolloverWave() {
    wave += 1
    energy = 0
    unlocked = new Set<PanjatHypeLevel>()
    likeTarget = panjatLikeTargetForWave(wave)
    idleMs = 0
    overflowCarry = 0
  }

  return {
    setOverflowMode(mode: HypeOverflowCapMode) {
      overflowMode = mode
      clampOverflow()
    },
    addLikes(username: string, count: number, allowTrigger = true): PanjatHypeBurst[] {
      const safe = Math.max(0, Math.floor(count))
      lastLikeMilestones = 0
      if (!safe) return []
      likeCount += safe
      let rewards = 0
      while (likeCount >= likeTarget) {
        likeCount -= likeTarget
        rewards += 1
      }
      lastLikeMilestones = rewards
      if (rewards === 0) return []
      return applyEnergy(rewards * PANJAT_HYPE_RULES_V2.likeRewardEnergy, username, allowTrigger)
    },
    consumeLikeRewards(): number {
      const n = lastLikeMilestones
      lastLikeMilestones = 0
      return n
    },
    addFollow(username: string, allowTrigger = true): PanjatHypeBurst[] {
      return applyEnergy(PANJAT_HYPE_RULES_V2.followEnergy, username, allowTrigger)
    },
    addShare(username: string, allowTrigger = true): PanjatHypeBurst[] {
      return applyEnergy(PANJAT_HYPE_RULES_V2.shareEnergy, username, allowTrigger)
    },
    addPinang(username: string, allowTrigger = true): PanjatHypeBurst[] {
      return applyEnergy(PANJAT_HYPE_RULES_V2.pinangEnergy, username, allowTrigger)
    },
    addNaik(username: string, allowTrigger = true): PanjatHypeBurst[] {
      return applyEnergy(PANJAT_HYPE_RULES_V2.naikEnergy, username, allowTrigger)
    },
    addLicin(username: string, allowTrigger = true): PanjatHypeBurst[] {
      return applyEnergy(PANJAT_HYPE_RULES_V2.licinEnergy, username, allowTrigger)
    },
    addGift(username: string, totalCoins: number, allowTrigger = true): PanjatHypeBurst[] {
      const safeCoins = Math.max(1, Math.round(totalCoins))
      return applyEnergy(safeCoins * PANJAT_HYPE_RULES_V2.coinToEnergy, username, allowTrigger)
    },
    tick(ms: number, isClimbing = true): PanjatHypeBurst[] {
      if (ms <= 0) return []
      if (finaleLockMs > 0) {
        finaleLockMs = Math.max(0, finaleLockMs - ms)
        if (finaleLockMs === 0) rolloverWave()
        return []
      }

      let bursts: PanjatHypeBurst[] = []
      if (overflowBank > 0) {
        if (!isClimbing) return []
        overflowCarry += (PANJAT_HYPE_RULES_V2.overflowDrainPerSec * ms) / 1000
        const step = Math.min(overflowBank, Math.floor(overflowCarry))
        if (step > 0) {
          overflowCarry -= step
          overflowBank -= step
          bursts = applyEnergy(step, lastContributor, true)
        }
        if (overflowBank > 0 || bursts.length > 0) return bursts
      }

      idleMs += ms
      if (idleMs >= PANJAT_HYPE_RULES_V2.idleDecayIntervalMs) {
        idleMs -= PANJAT_HYPE_RULES_V2.idleDecayIntervalMs
        if (likeTarget > PANJAT_HYPE_RULES_V2.likeBaseTarget) {
          likeTarget = Math.max(
            PANJAT_HYPE_RULES_V2.likeBaseTarget,
            Math.round(likeTarget * PANJAT_HYPE_RULES_V2.idleDecayFactor)
          )
        }
      }
      return bursts
    },
    snapshot(): PanjatHypeSnapshot {
      const thresholds = panjatLevelThresholdsForWave(wave)
      const nextIdx = ([0, 1, 2, 3, 4] as const).find(i => !unlocked.has((i + 1) as PanjatHypeLevel)) ?? 4
      const nextLevel = (nextIdx + 1) as PanjatHypeLevel
      const prevThreshold = nextIdx === 0 ? 0 : thresholds[nextIdx - 1]
      const nextThreshold = thresholds[nextIdx]
      const span = Math.max(1, nextThreshold - prevThreshold)
      const ratio = (energy - prevThreshold) / span
      const sniping = finaleLockMs === 0 && !unlocked.has(5) && ratio >= PANJAT_HYPE_RULES_V2.snipingRatio && energy < nextThreshold
      const meta = LEVEL_META[nextLevel]
      return {
        wave,
        energy: Math.round(energy),
        maxEnergy: thresholds[4],
        nextLevel,
        nextLevelLabel: meta.label,
        nextLevelIcon: meta.icon,
        nextThreshold,
        levelThresholds: thresholds,
        unlockedLevels: ([1, 2, 3, 4, 5] as const).filter(l => unlocked.has(l)),
        overflowBank: Math.round(overflowBank),
        finaleLockSec: Math.ceil(finaleLockMs / 1000),
        sniping,
        likeCount,
        likeTarget,
        ...(lastFinisher ? {lastFinisher} : {})
      }
    }
  }
}
