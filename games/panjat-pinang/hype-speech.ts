const PROTES_LINES = [
  'protes ke wasit 17-an! Panitia cek tiang dulu nih!',
  'teriak tiangnya licin curang! Haha namanya juga panjat pinang!',
  'minta VAR ke panitia Agustusan, warga desa langsung ngakak!'
] as const

/**
 * Akumulator jumlah/total Like sesi utuh + carry poin Like per penonton (50 like = +1 poin)
 * dan generator balasan gimmick khas lomba 17-an agar play.ts tetap modular (< 900 baris).
 */
export function createPanjatLikeTracker(likePerPoint = 50) {
  const step = Math.max(1, Math.floor(likePerPoint))
  let totalLikes = 0
  let protesSeq = 0
  const userCarry = new Map<string, number>()

  return {
    add(userId: string, count: number): {totalLikes: number; awardedPoints: number} {
      const safe = Math.max(0, Math.floor(count))
      if (!safe) return {totalLikes, awardedPoints: 0}
      totalLikes += safe
      const carry = (userCarry.get(userId) ?? 0) + safe
      const awardedPoints = Math.floor(carry / step)
      userCarry.set(userId, carry % step)
      return {totalLikes, awardedPoints}
    },
    total(): number {
      return totalLikes
    },
    nextProtesDetail(): string {
      return PROTES_LINES[protesSeq++ % PROTES_LINES.length]
    },
    reset(): void {
      totalLikes = 0
      userCarry.clear()
    }
  }
}
