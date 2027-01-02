/** Server-owned timing for SRS 08. Callers supply moderated, deduplicated events. */
export type SessionControlConfig = {
  enabled: boolean
  every: number
  mode: 'tap' | 'read-comments' | 'mc-qa'
  baseTarget: number
  increment: number
  tapSec: number
  commentTarget: number
  commentSec: number
}

type Phase = 'idle' | 'calling' | 'countdown' | 'break-tap' | 'break-comments' | 'break-reading' | 'break-qa' | 'break-result' | 'closed'
type Transition = 'start-turn' | 'call-timeout' | 'resume-queue' | null

export const sessionControlDefaults: SessionControlConfig = {
  enabled: false, every: 3, mode: 'tap', baseTarget: 1000, increment: 250,
  tapSec: 45, commentTarget: 5, commentSec: 30
}

export function validateSessionControlConfig(input: Partial<SessionControlConfig>): SessionControlConfig {
  const config = {...sessionControlDefaults, ...input}
  for (const key of ['every', 'baseTarget', 'increment', 'tapSec', 'commentTarget', 'commentSec'] as const) {
    if (!Number.isSafeInteger(config[key]) || config[key] < 1 || config[key] > 1000000000) throw new Error(`Invalid ${key}`)
  }
  if (config.every > 10 || config.baseTarget < 1000 ||
      typeof config.enabled !== 'boolean' || !['tap', 'read-comments', 'mc-qa'].includes(config.mode)) {
    throw new Error('Invalid session control configuration')
  }
  if (Object.keys(input).some(key => !Object.hasOwn(sessionControlDefaults, key))) throw new Error('Unknown session setting')
  return config
}

const PRESENCE_CANCEL_RE = /\b(keluar|batal|skip|cancel|nggak|tidak|gak)\b/i
const PRESENCE_CONFIRM_RE = /^(?:hadir+[a-z]*|siap+|gas+|gaskeun|gass+|oke+|ok+|yuk+|ayo+|ikut+|masuk+|mulai+|aku|saya|me|1)$/i

/** Memvalidasi balasan natural peserta yang sedang dipanggil pada fase CALLING (PP08-02). */
export function isPanjatPresenceConfirmation(rawText: string): boolean {
  const cleaned = rawText.replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim()
  if (!cleaned || cleaned.length > 32) return false
  if (PRESENCE_CANCEL_RE.test(cleaned)) return false
  const words = cleaned.split(' ')
  if (words.some(w => /^hadir+[a-z]*$/i.test(w))) return true
  if (words.length <= 2 && PRESENCE_CONFIRM_RE.test(words[0])) return true
  return false
}

export function createPanjatSessionControl(input: Partial<SessionControlConfig> = {}) {
  let config = validateSessionControlConfig(input)
  let pendingConfig = config
  let phase: Phase = 'idle'
  let remainingMs = 0
  let id = 0
  let completed = 0
  let breakNumber = 0
  let lastTarget = 0
  let target = 0
  let progress = 0
  let outcome: 'target-met' | 'timeout' | undefined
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
      config = pendingConfig
      outcome = undefined
      called = {userId, username}
      phase = 'calling'
      remainingMs = 15000
      id++
      return true
    },
    confirm(userId: string, text: string): boolean {
      if (phase !== 'calling' || called?.userId !== userId || !isPanjatPresenceConfirmation(text)) return false
      phase = 'countdown'
      remainingMs = 3000
      return true
    },
    confirmByLike(userId: string): boolean {
      if (phase !== 'calling' || called?.userId !== userId) return false
      phase = 'countdown'
      remainingMs = 3000
      return true
    },
    triggerReadyQaBreak(): boolean {
      if (phase !== 'idle') return false
      config = pendingConfig
      if (!config.enabled || config.mode !== 'mc-qa') return false
      id++
      progress = 0
      outcome = undefined
      breakNumber++
      commenters.clear()
      phase = 'break-qa'
      target = 0
      remainingMs = 60000
      return true
    },
    finishTurn(realParticipant: boolean): boolean {
      if (phase !== 'idle' || !realParticipant) return false
      config = pendingConfig
      if (!config.enabled) {completed = 0; return false}
      completed++
      if (completed < config.every) return false
      id++
      progress = 0
      outcome = undefined
      breakNumber++
      commenters.clear()
      if (config.mode === 'read-comments') {
        phase = 'break-reading'
        target = 0
        remainingMs = 60000
      } else if (config.mode === 'mc-qa') {
        phase = 'break-qa'
        target = 0
        remainingMs = 60000
      } else {
        target = lastTarget === 0 ? config.baseTarget : Math.max(config.baseTarget, lastTarget + config.increment)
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
      if (breakId !== id || !['break-tap', 'break-comments', 'break-reading', 'break-qa'].includes(phase)) return false
      remainingMs += 15000
      return true
    },
    tick(ms: number): Transition {
      if (!Number.isFinite(ms) || ms <= 0 || phase === 'idle' || phase === 'closed') return null
      if ((phase === 'break-tap' || phase === 'break-comments') && progress >= target) {
        phase = 'break-result'
        outcome = 'target-met'
        remainingMs = 2000
        return null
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
        case 'break-comments': phase = 'break-result'; outcome = 'timeout'; remainingMs = 2000; return null
        case 'break-reading':
        case 'break-qa':
        case 'break-result': finishBreak(); return 'resume-queue'
      }
      return null
    },
    configure(input: Partial<SessionControlConfig>) {pendingConfig = validateSessionControlConfig(input)},
    cancelCall() {
      if (phase !== 'calling' && phase !== 'countdown') return false
      idle()
      return true
    },
    close() {phase = 'closed'; remainingMs = 0; called = undefined; commenters.clear()},
    reset() {idle(); id++; completed = 0; breakNumber = 0; lastTarget = 0; target = 0; progress = 0; outcome = undefined; commenters.clear()},
    snapshot() {return {id, phase, breakNumber, outcome, remainingMs, target, progress, completed, called: called ? {...called} : undefined}}
  }
}
