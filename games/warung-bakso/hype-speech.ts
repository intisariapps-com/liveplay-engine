import type {DialogueCategory} from './dialogue-seed.ts'
import type {DialogueVars} from './dialogue-engine.ts'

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
 * Jembatan dialog Sultan Bakso dan FEVER dengan cooldown anti-spam.
 */
export function createHypeSpeechBridge(say: SayFn) {
  let lastCoupAt = -Infinity
  let lastFeverAt = -Infinity

  return {
    onCrownCoup(clock: number, username: string, prevLeader: string | undefined, points: number): boolean {
      if (clock - lastCoupAt < 15000) return false
      if (!say('CROWN_COUP', {name: username, leader: username, rival: prevLeader ?? 'juara lama', points})) return false
      lastCoupAt = clock
      return true
    },
    onFeverStarted(clock: number, actor = 'Warung'): boolean {
      if (clock - lastFeverAt < 20000) return false
      if (!say('EGO_SPARK', {name: actor}, undefined, undefined, undefined, 'fever_active')) return false
      lastFeverAt = clock
      return true
    },
    reset(): void {
      lastCoupAt = -Infinity
      lastFeverAt = -Infinity
    }
  }
}
