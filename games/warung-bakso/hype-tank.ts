export type HypeLevel = 1 | 2 | 3 | 4 | 5
export type HypeOverflowCapMode = 'cap-1-wave' | 'no-overflow' | 'unlimited'

export type HypeBurst = {
  level: HypeLevel
  label: string
  icon: string
  finisher: string
  wave: number
  giftKey: string
  durationMs: number
  isFinale: boolean
}

export type HypeSnapshot = {
  wave: number
  energy: number
  maxEnergy: number
  nextLevel: HypeLevel
  nextLevelLabel: string
  nextLevelIcon: string
  nextThreshold: number
  levelThresholds: [number, number, number, number, number]
  unlockedLevels: HypeLevel[]
  overflowBank: number
  finaleLockSec: number
  sniping: boolean
  likeCount: number
  likeTarget: number
  lastFinisher?: {level: HypeLevel; label: string; username: string; wave: number}
}

export const HYPE_RULES_V41 = {
  coinToEnergy: 15,
  coinToBowls: 2,
  followEnergy: 40,
  followBowls: 2,
  chatEnergy: 6,
  chatBowls: 1,
  likePerPoint: 50,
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

const LEVEL_META: Record<HypeLevel, {label: string; icon: string; durationMs: number; keys: readonly string[]}> = {
  1: {label: 'Chaos Ringan', icon: '⚡', durationMs: 3500, keys: ['chili', 'lightning', 'coffee']},
  2: {label: 'Suasana & Komedi', icon: '❄️', durationMs: 4500, keys: ['snow', 'nightparty', 'giantbakso']},
  3: {label: 'Donat Topan Bakso', icon: '🌪️', durationMs: 5500, keys: ['tornado']},
  4: {label: 'Spectacle Anti-Grav & Corgi', icon: '🛸', durationMs: 6500, keys: ['antigrav', 'corgi', 'drone']},
  5: {label: 'Grand Finale Galaxy 2×', icon: '🌌', durationMs: 8000, keys: ['galaxy']}
}

export function likeTargetForWave(wave: number): number {
  const idx = Math.max(0, Math.floor(wave) - 1)
  const scaled = Math.round(HYPE_RULES_V41.likeBaseTarget * Math.pow(HYPE_RULES_V41.likeWaveGrowth, idx))
  return Math.max(HYPE_RULES_V41.likeBaseTarget, Math.min(HYPE_RULES_V41.likeMaxTarget, scaled))
}

export function levelThresholdsForWave(wave: number): [number, number, number, number, number] {
  const idx = Math.max(0, Math.floor(wave) - 1)
  const scale = Math.min(HYPE_RULES_V41.levelMaxScale, 1 + idx * HYPE_RULES_V41.levelWaveGrowthPct)
  return HYPE_RULES_V41.baseThresholds.map(v => Math.round(v * scale)) as [number, number, number, number, number]
}

export function createHypeTank() {
  let wave = 1
  let energy = 0
  let overflowBank = 0
  let overflowMode: HypeOverflowCapMode = 'unlimited'
  let finaleLockMs = 0

  function clampOverflow() {
    if (overflowMode === 'no-overflow') overflowBank = 0
    else if (overflowMode === 'cap-1-wave') {
      const nextCap = levelThresholdsForWave(wave + 1)[4]
      overflowBank = Math.min(overflowBank, nextCap)
    }
  }
  let likeCount = 0
  let likeTarget = likeTargetForWave(1)
  let idleMs = 0
  let overflowCarry = 0
  let burstCounter = 0
  let lastContributor = 'Penonton'
  let unlocked = new Set<HypeLevel>()
  let lastFinisher: HypeSnapshot['lastFinisher']

  function pickGiftKey(level: HypeLevel): string {
    const keys = LEVEL_META[level].keys
    return keys[burstCounter++ % keys.length]
  }

  function applyEnergy(amount: number, actor: string): HypeBurst[] {
    if (amount <= 0) return []
    const who = actor.trim() || lastContributor
    lastContributor = who

    // Saat FINALE_LOCK: energi tidak hangus -> simpan ke overflowBank!
    if (finaleLockMs > 0) {
      overflowBank += amount
      clampOverflow()
      return []
    }

    const thresholds = levelThresholdsForWave(wave)
    const maxEnergy = thresholds[4]
    const nextTotal = energy + amount
    const bursts: HypeBurst[] = []

    const cappedEnergy = Math.min(maxEnergy, nextTotal)
    const excess = Math.max(0, nextTotal - maxEnergy)
    energy = cappedEnergy

    const newlyUnlocked: HypeLevel[] = []
    for (let i = 0; i < 5; i++) {
      const level = (i + 1) as HypeLevel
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
        durationMs: meta.durationMs,
        isFinale: level === 5
      })
    }

    if (unlocked.has(5)) {
      overflowBank += excess
      clampOverflow()
      finaleLockMs = HYPE_RULES_V41.finaleLockMs
    }

    return bursts
  }

  function rolloverWave() {
    wave += 1
    energy = 0
    unlocked = new Set<HypeLevel>()
    likeTarget = likeTargetForWave(wave)
    idleMs = 0
    overflowCarry = 0
  }

  return {
    setOverflowMode(mode: HypeOverflowCapMode) {
      overflowMode = mode
      clampOverflow()
    },
    addLikes(username: string, count: number): HypeBurst[] {
      const safeCount = Math.max(0, Math.floor(count))
      if (!safeCount) return []
      likeCount += safeCount
      let rewards = 0
      while (likeCount >= likeTarget) {
        likeCount -= likeTarget
        rewards += 1
      }
      if (rewards === 0) return []
      return applyEnergy(rewards * HYPE_RULES_V41.likeRewardEnergy, username)
    },
    addFollow(username: string): HypeBurst[] {
      return applyEnergy(HYPE_RULES_V41.followEnergy, username)
    },
    addChat(username: string): HypeBurst[] {
      return applyEnergy(HYPE_RULES_V41.chatEnergy, username)
    },
    addGift(username: string, totalCoins: number, _giftName?: string): HypeBurst[] {
      const safeCoins = Math.max(1, Math.round(totalCoins))
      return applyEnergy(safeCoins * HYPE_RULES_V41.coinToEnergy, username)
    },
    tick(ms: number): HypeBurst[] {
      if (ms <= 0) return []
      if (finaleLockMs > 0) {
        finaleLockMs = Math.max(0, finaleLockMs - ms)
        if (finaleLockMs === 0) rolloverWave()
        return []
      }

      // Alirkan cadangan overflowBank bertahap (+160⚡/dtk) agar Chain Reaction tetap teratur
      let bursts: HypeBurst[] = []
      if (overflowBank > 0) {
        overflowCarry += (HYPE_RULES_V41.overflowDrainPerSec * ms) / 1000
        const step = Math.min(overflowBank, Math.floor(overflowCarry))
        if (step > 0) {
          overflowCarry -= step
          overflowBank -= step
          bursts = applyEnergy(step, lastContributor)
        }
        if (overflowBank > 0 || bursts.length > 0) return bursts
      }

      // Idle Decay saat sepi > 60 detik tanpa ledakan level -> turunkan likeTarget -20% (lantai 50)
      idleMs += ms
      if (idleMs >= HYPE_RULES_V41.idleDecayIntervalMs) {
        idleMs -= HYPE_RULES_V41.idleDecayIntervalMs
        if (likeTarget > HYPE_RULES_V41.likeBaseTarget) {
          likeTarget = Math.max(
            HYPE_RULES_V41.likeBaseTarget,
            Math.round(likeTarget * HYPE_RULES_V41.idleDecayFactor)
          )
        }
      }
      return bursts
    },
    snapshot(): HypeSnapshot {
      const thresholds = levelThresholdsForWave(wave)
      const nextIdx = ([0, 1, 2, 3, 4] as const).find(i => !unlocked.has((i + 1) as HypeLevel)) ?? 4
      const nextLevel = (nextIdx + 1) as HypeLevel
      const prevThreshold = nextIdx === 0 ? 0 : thresholds[nextIdx - 1]
      const nextThreshold = thresholds[nextIdx]
      const span = Math.max(1, nextThreshold - prevThreshold)
      const ratio = (energy - prevThreshold) / span
      const sniping = finaleLockMs === 0 && !unlocked.has(5) && ratio >= HYPE_RULES_V41.snipingRatio && energy < nextThreshold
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
