/** Server-owned timing for SRS 08. Callers supply moderated, deduplicated events. */
export type SessionControlConfig = {
  enabled: boolean
  every: number
  mode: 'tap' | 'read-comments'
  baseTarget: number
  increment: number
  tapSec: number
  commentTarget: number
  commentSec: number
}

type Phase = 'idle' | 'calling' | 'countdown' | 'break-tap' | 'break-comments' | 'break-reading' | 'break-result' | 'closed'
type Transition = 'start-turn' | 'call-timeout' | 'resume-queue' | null

const defaults: SessionControlConfig = {
  enabled: false, every: 3, mode: 'tap', baseTarget: 1000, increment: 250,
  tapSec: 45, commentTarget: 5, commentSec: 30
}

export function createPanjatSessionControl(input: Partial<SessionControlConfig> = {}) {
  const config = {...defaults, ...input}
  for (const key of ['every', 'baseTarget', 'increment', 'tapSec', 'commentTarget', 'commentSec'] as const) {
    if (!Number.isSafeInteger(config[key]) || config[key] < 1) throw new Error(`Invalid ${key}`)
  }
  if (config.every > 10 || config.baseTarget < 1000 ||
      typeof config.enabled !== 'boolean' || !['tap', 'read-comments'].includes(config.mode)) {
    throw new Error('Invalid session control configuration')
  }
  let phase: Phase = 'idle'
  let remainingMs = 0
  let id = 0
  let completed = 0
  let lastTarget = 0
  let target = 0
  let progress = 0
  let called: {userId: string; username: string} | undefined
  const commenters = new Set<string>()

  function idle() {
    phase = 'idle'
    remainingMs = 0
    called = undefined
  }

  function finishBreak() {
    completed = 0
    idle()
  }

  return {
    call(userId: string, username: string): boolean {
      if (phase !== 'idle') return false
      called = {userId, username}
      phase = 'calling'
      remainingMs = 15000
      id++
      return true
    },
    confirm(userId: string, text: string): boolean {
      if (phase !== 'calling' || called?.userId !== userId || text.trim().toUpperCase() !== 'HADIR') return false
      phase = 'countdown'
      remainingMs = 3000
      return true
    },
    finishTurn(realParticipant: boolean): boolean {
      if (phase !== 'idle' || !realParticipant || !config.enabled) return false
      completed++
      if (completed < config.every) return false
      id++
      progress = 0
      commenters.clear()
      if (config.mode === 'read-comments') {
        phase = 'break-reading'
        target = 0
        remainingMs = 60000
      } else {
        target = lastTarget === 0 ? config.baseTarget : lastTarget + config.increment
        if (!Number.isSafeInteger(target)) throw new Error('Tap target exceeds supported integer range')
        lastTarget = target
        phase = 'break-tap'
        remainingMs = config.tapSec * 1000
      }
      return true
    },
    likes(count: number): boolean {
      if (phase !== 'break-tap' || !Number.isSafeInteger(count) || count <= 0) return false
      progress = Math.min(target, progress + count)
      return true
    },
    comment(userId: string, text: string): boolean {
      if (phase !== 'break-comments' || !userId || !text.trim() || commenters.has(userId) ||
          /^(PINANG|HADIR|KELUAR|NAIK|LICIN|KAPUR)$/i.test(text.trim())) return false
      commenters.add(userId)
      progress++
      return true
    },
    resume(breakId: number): boolean {
      if (breakId !== id || !phase.startsWith('break-')) return false
      finishBreak()
      return true
    },
    extend(breakId: number): boolean {
      if (breakId !== id || !['break-tap', 'break-comments', 'break-reading'].includes(phase)) return false
      remainingMs += 15000
      return true
    },
    tick(ms: number): Transition {
      if (!Number.isFinite(ms) || ms <= 0 || phase === 'idle' || phase === 'closed') return null
      if ((phase === 'break-tap' || phase === 'break-comments') && progress >= target) {
        finishBreak()
        return 'resume-queue'
      }
      remainingMs = Math.max(0, remainingMs - ms)
      if (remainingMs > 0) return null
      switch (phase) {
        case 'calling': idle(); return 'call-timeout'
        case 'countdown': idle(); return 'start-turn'
        case 'break-tap':
          phase = 'break-comments'
          target = config.commentTarget
          progress = 0
          commenters.clear()
          remainingMs = config.commentSec * 1000
          return null
        case 'break-comments': phase = 'break-result'; remainingMs = 2000; return null
        case 'break-reading':
        case 'break-result': finishBreak(); return 'resume-queue'
      }
      return null
    },
    close() {phase = 'closed'; remainingMs = 0; called = undefined; commenters.clear()},
    reset() {idle(); id++; completed = 0; lastTarget = 0; target = 0; progress = 0; commenters.clear()},
    snapshot() {return {id, phase, remainingMs, target, progress, completed, called: called ? {...called} : undefined}}
  }
}
