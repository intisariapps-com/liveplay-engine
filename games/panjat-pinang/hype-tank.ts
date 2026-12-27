import type {PanjatGiftKey} from './gifts.ts'

export type PanjatHypeLevel = 1 | 2 | 3 | 4 | 5

export type PanjatHypeBurst = {
  level: PanjatHypeLevel
  label: string
  icon: string
  finisher: string
  wave: number
  giftKey: PanjatGiftKey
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

export const PANJAT_HYPE_RULES_V2 = {
  coinToEnergy: 15,
  followEnergy: 40,
  naikEnergy: 6,
  licinEnergy: 4,
  likeBaseTarget: 50,
  likeWaveGrowth: 1.45,
  likeMaxTarget: 1000,
  likeRewardEnergy: 25,
  idleDecayIntervalMs: 60000,
  idleDecayFactor: 0.8,
  levelWaveGrowthPct: 0.12,
  levelMaxScale: 2,
  finaleLockMs: 6000,
  overflowDrainPerSec: 160,
  snipingRatio: 0.85,
  baseThresholds: [100, 300, 700, 1500, 3000] as const
} as const

const LEVEL_META: Record<PanjatHypeLevel, {label: string; icon: string; keys: readonly PanjatGiftKey[]}> = {
  1: {label: 'Dorongan Kapur', icon: '🫰', keys: ['jarihati', 'coffee']},
  2: {label: 'Guncangan Tiang', icon: '⚡', keys: ['petir', 'topi', 'cabai']},
  3: {label: 'Serbuan Corgi 360°', icon: '🐶', keys: ['corgi', 'kacamata']},
  4: {label: 'Tangga Sultan', icon: '💵', keys: ['moneygun']},
  5: {label: 'Roket Puncak 2×', icon: '🌌', keys: ['galaxy']}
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
  let finaleLockMs = 0
  let likeCount = 0
  let likeTarget = panjatLikeTargetForWave(1)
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
      return []
    }

    const thresholds = panjatLevelThresholdsForWave(wave)
    const maxEnergy = thresholds[4]
    const nextTotal = energy + amount
    const bursts: PanjatHypeBurst[] = []

    const cappedEnergy = Math.min(maxEnergy, nextTotal)
    const excess = Math.max(0, nextTotal - maxEnergy)
    energy = cappedEnergy

    for (let i = 0; i < 5; i++) {
      const level = (i + 1) as PanjatHypeLevel
      if (!unlocked.has(level) && energy >= thresholds[i]) {
        unlocked.add(level)
        idleMs = 0
        const meta = LEVEL_META[level]
        lastFinisher = {level, label: meta.label, username: who, wave}
        bursts.push({
          level,
          label: meta.label,
          icon: meta.icon,
          finisher: who,
          wave,
          giftKey: pickGiftKey(level),
          isFinale: level === 5
        })
      }
    }

    if (unlocked.has(5)) {
      overflowBank += excess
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
    addLikes(username: string, count: number, allowTrigger = true): PanjatHypeBurst[] {
      const safe = Math.max(0, Math.floor(count))
      if (!safe) return []
      likeCount += safe
      let rewards = 0
      while (likeCount >= likeTarget) {
        likeCount -= likeTarget
        rewards += 1
      }
      if (rewards === 0) return []
      return applyEnergy(rewards * PANJAT_HYPE_RULES_V2.likeRewardEnergy, username, allowTrigger)
    },
    addFollow(username: string, allowTrigger = true): PanjatHypeBurst[] {
      return applyEnergy(PANJAT_HYPE_RULES_V2.followEnergy, username, allowTrigger)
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
