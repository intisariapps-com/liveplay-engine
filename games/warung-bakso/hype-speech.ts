import type {DialogueCategory} from './dialogue-seed.ts'
import type {DialogueVars} from './dialogue-engine.ts'
import type {HypeBurst, HypeSnapshot} from './hype-tank.ts'

export type SayFn = (
  category: DialogueCategory,
  vars: DialogueVars,
  eventId?: string,
  ctaIntent?: 'gift' | 'follow' | 'free',
  ctaContext?: 'hype' | 'interaction' | 'periodic',
  subIntent?: string
) => boolean

/**
 * Akumulator jumlah/total Like sesi utuh + konversi Like -> Poin berbasis carry per penonton.
 * Mencegah tap kecil (mis. 15 + 20 + 15 = 50) hangus karena pembulatan.
 */
export function createLikeScoreTracker(likePerPoint = 50) {
  const step = Math.max(1, Math.floor(likePerPoint))
  let totalLikes = 0
  const userLikes = new Map<string, number>()
  const userCarry = new Map<string, number>()

  return {
    add(userId: string, count: number): {totalLikes: number; userTotal: number; awardedPoints: number} {
      const safe = Math.max(0, Math.floor(count))
      if (!safe) return {totalLikes, userTotal: userLikes.get(userId) ?? 0, awardedPoints: 0}
      totalLikes += safe
      const nextUser = (userLikes.get(userId) ?? 0) + safe
      userLikes.set(userId, nextUser)
      const nextCarry = (userCarry.get(userId) ?? 0) + safe
      const awardedPoints = Math.floor(nextCarry / step)
      userCarry.set(userId, nextCarry % step)
      return {totalLikes, userTotal: nextUser, awardedPoints}
    },
    total(): number {
      return totalLikes
    },
    ofUser(userId: string): number {
      return userLikes.get(userId) ?? 0
    },
    reset(): void {
      totalLikes = 0
      userLikes.clear()
      userCarry.clear()
    }
  }
}

/**
 * Jembatan 4 pemicu Hype V4.1 -> S.A.N.J.U.N.G. V5/V6 dengan cooldown anti-spam:
 * 1. CROWN_COUP (perebutan #1 Sultan Bakso)
 * 2. SNIPING (energi Hype >= 85% menuju ledakan level berikutnya)
 * 3. HYPE_BURST (ledakan Lv.1..Lv.5 & Wave Rollover)
 * 4. FEVER_ACTIVE (mode FEVER 2x aktif)
 */
export function createHypeSpeechBridge(say: SayFn) {
  let lastCoupAt = -Infinity
  let lastSnipeAt = -Infinity
  let lastSnipeKey = ''
  let lastFeverAt = -Infinity

  return {
    onCrownCoup(clock: number, username: string, prevLeader: string | undefined, points: number): boolean {
      if (clock - lastCoupAt < 15000) return false
      if (!say('CROWN_COUP', {name: username, leader: username, rival: prevLeader ?? 'juara lama', points})) return false
      lastCoupAt = clock
      return true
    },
    onSnipingCheck(clock: number, snap: HypeSnapshot, actor: string): boolean {
      const key = `${snap.wave}:${snap.nextLevel}`
      if (!snap.sniping) {
        if (lastSnipeKey === key) lastSnipeKey = ''
        return false
      }
      if (lastSnipeKey === key || clock - lastSnipeAt < 35000) return false
      const energyLeft = Math.max(1, snap.nextThreshold - snap.energy)
      if (!say('SNIPING', {name: actor, level: snap.nextLevel, wave: snap.wave, energyLeft})) return false
      lastSnipeKey = key
      lastSnipeAt = clock
      return true
    },
    onHypeBursts(clock: number, bursts: readonly HypeBurst[]): boolean {
      if (!bursts.length) return false
      const top = bursts.reduce((best, b) => (b.level >= best.level ? b : best), bursts[0])
      const eventId = `hype-say-${top.wave}-${top.level}-${Math.floor(clock)}`
      return say('EGO_SPARK', {name: top.finisher, level: top.level, wave: top.wave}, eventId, undefined, undefined, 'hype_burst')
    },
    onFeverStarted(clock: number, actor = 'Warung'): boolean {
      if (clock - lastFeverAt < 20000) return false
      if (!say('EGO_SPARK', {name: actor}, undefined, undefined, undefined, 'fever_active')) return false
      lastFeverAt = clock
      return true
    },
    reset(): void {
      lastCoupAt = -Infinity
      lastSnipeAt = -Infinity
      lastSnipeKey = ''
      lastFeverAt = -Infinity
    }
  }
}
