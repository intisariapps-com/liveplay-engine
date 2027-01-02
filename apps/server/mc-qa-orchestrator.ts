import type {TtsClip} from './tts.ts'
import {
  buildMcQaPrompt,
  createCircuitBreaker,
  createCommentBuffer,
  defaultMcQaConfig,
  parseAndValidateMcQaReplies,
  validateMcQaConfig,
  type IncomingMcQaComment,
  type McQaConfig,
  type ValidatedMcQaReply
} from './mc-qa-core.ts'

export type McQaDryRunPreview = {
  cycleId: string
  at: string
  accountId?: string
  latencyMs?: number
  replies: {id: string; username: string; questionClean: string; replyText: string; confidence: number}[]
}

export type McQaSidecarHealth = {
  ok: boolean
  checkedAt: string
  activeAccounts?: number
  error?: string
}

export type McQaOrchestratorStatus = {
  state: 'IDLE' | 'COLLECTING' | 'DISPATCHING' | 'COOLDOWN' | 'DEGRADED'
  config: McQaConfig
  bufferCount: number
  readyClipCount: number
  circuitState: 'CLOSED' | 'OPEN' | 'HALF-OPEN'
  consecutiveFailures: number
  lastCycleAt?: string
  lastSkipReason?: string
  lastError?: string
  lastDryRun?: McQaDryRunPreview
  sidecarHealth?: McQaSidecarHealth
}

type StoredQaClip = {sessionId: string; clip: TtsClip}

export function createMcQaOrchestrator(options: {
  initialConfig?: Partial<McQaConfig>
  fetchFn?: typeof fetch
  synthesizeClip: (item: ValidatedMcQaReply, sessionId: string, index: number, total: number) => Promise<TtsClip | null>
  onReactiveAutoHeal?: () => Promise<boolean>
  report?: (line: string) => void
  nowFn?: () => number
}) {
  const fetchFn = options.fetchFn ?? fetch
  const nowFn = options.nowFn ?? (() => Date.now())
  const REACTIVE_HEAL_COOLDOWN_MS = 20 * 60_000
  let config = validateMcQaConfig(options.initialConfig ?? defaultMcQaConfig)
  const buffer = createCommentBuffer(nowFn)
  const breaker = createCircuitBreaker(nowFn)

  let state: McQaOrchestratorStatus['state'] = 'IDLE'
  let sessionId = ''
  let cycleTimer: ReturnType<typeof setTimeout> | null = null
  let activeAbort: AbortController | null = null
  let recentReplies: string[] = []
  let readyClips: StoredQaClip[] = []
  let lastHealAt = -Infinity
  let lastCycleAt: string | undefined
  let lastSkipReason: string | undefined
  let lastError: string | undefined
  let lastDryRun: McQaDryRunPreview | undefined
  let sidecarHealth: McQaSidecarHealth | undefined

  function clearTimer() {
    if (cycleTimer) {
      clearTimeout(cycleTimer)
      cycleTimer = null
    }
  }

  function scheduleNext(delayMs: number) {
    clearTimer()
    if (!config.enabled) {
      state = 'IDLE'
      return
    }
    state = breaker.state() === 'OPEN' ? 'DEGRADED' : 'COLLECTING'
    cycleTimer = setTimeout(() => {
      void runCycle(false)
    }, delayMs)
    if (typeof cycleTimer === 'object' && 'unref' in cycleTimer) cycleTimer.unref()
  }

  async function runCycle(manual: boolean): Promise<boolean> {
    if (state === 'DISPATCHING') return false
    if (!config.enabled && !manual) return false
    const cycleId = `mcqa_${nowFn()}`
    lastCycleAt = new Date(nowFn()).toISOString()

    if (!breaker.canAttempt() || !breaker.hasHourlyQuota(config.maxCallsPerHour)) {
      lastSkipReason = 'BREAKER_OR_QUOTA'
      scheduleNext(breaker.state() === 'OPEN' ? breaker.remainingOpenMs() : config.cycleIntervalSec * 1000)
      return false
    }

    const batch = buffer.drainBatch(config, 20)
    if (batch.length === 0) {
      lastSkipReason = 'EMPTY_BUFFER'
      scheduleNext(config.cycleIntervalSec * 1000)
      return false
    }

    const targetSession = sessionId
    state = 'DISPATCHING'
    lastSkipReason = undefined
    lastError = undefined
    activeAbort = new AbortController()
    const timeout = setTimeout(() => activeAbort?.abort(), 35_000)
    if (typeof timeout === 'object' && 'unref' in timeout) timeout.unref()

    try {
      breaker.recordCall()
      const prompt = buildMcQaPrompt(batch, config, recentReplies)
      const res = await fetchFn(`${config.sidecarUrl}/v1/chat/completions`, {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({prompt}),
        signal: activeAbort.signal
      })
      if (!res.ok) {
        const errText = (await res.text().catch(() => '')).slice(0, 160)
        const err = new Error(`Sidecar HTTP ${res.status}${errText ? ': ' + errText : ''}`) as Error & {httpStatus?: number}
        err.httpStatus = res.status
        throw err
      }
      const data = (await res.json()) as {text?: string; raw_text?: string; account_id?: string; latency_ms?: number}
      const rawText = typeof data.text === 'string' ? data.text : typeof data.raw_text === 'string' ? data.raw_text : ''
      const replies = parseAndValidateMcQaReplies(rawText, batch, config)
      breaker.recordSuccess()

      if (replies.length === 0) {
        lastSkipReason = 'AI_NO_REPLY'
        scheduleNext(config.cycleIntervalSec * 1000)
        return true
      }

      if (config.dryRunMode) {
        lastDryRun = {
          cycleId,
          at: new Date(nowFn()).toISOString(),
          accountId: data.account_id,
          latencyMs: data.latency_ms,
          replies: replies.map(r => ({
            id: r.selectedComment.id,
            username: r.selectedComment.username,
            questionClean: r.questionClean,
            replyText: r.replyText,
            confidence: r.confidence
          }))
        }
        options.report?.(`[MC-QA] Dry-run memilih ${replies.length} pertanyaan (${data.latency_ms ?? 0}ms)`)
        scheduleNext(config.cycleIntervalSec * 1000)
        return true
      }

      const produced: StoredQaClip[] = []
      for (let i = 0; i < replies.length; i++) {
        if (targetSession && sessionId !== targetSession) break
        const item = replies[i]
        try {
          const clip = await options.synthesizeClip(item, targetSession, i + 1, replies.length)
          if (clip && (!targetSession || sessionId === targetSession)) {
            produced.push({sessionId: targetSession, clip})
            buffer.markUserAnswered(item.selectedComment.userId)
            recentReplies = [...recentReplies.slice(-4), `${item.selectedComment.username}: ${item.replyText}`]
          }
        } catch (err) {
          options.report?.(`[MC-QA] Sintesis TTS gagal: ${err instanceof Error ? err.message : 'error'}`)
        }
      }
      if (produced.length > 0 && (!targetSession || sessionId === targetSession)) {
        readyClips = [...readyClips, ...produced].slice(-config.maxRepliesPerCycle)
        options.report?.(`[MC-QA] ${produced.length} klip Tanya Jawab siap diputar saat sesi istirahat`)
      }
      scheduleNext(config.cycleIntervalSec * 1000)
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sidecar gagal dihubungi'
      const status = (err as {httpStatus?: number} | null)?.httpStatus
      lastError = msg
      if (
        status === 502 &&
        /UNAUTHENTICATED|NO_ACTIVE_SESSIONS/i.test(msg) &&
        options.onReactiveAutoHeal &&
        nowFn() - lastHealAt >= REACTIVE_HEAL_COOLDOWN_MS
      ) {
        lastHealAt = nowFn()
        options.report?.('[MC-QA] Sesi sidecar 502 — memicu Reactive Auto-Heal cookie (cooldown 20 menit)…')
        await options.onReactiveAutoHeal().catch(() => false)
        scheduleNext(15_000)
        return false
      }
      const bState = breaker.recordFailure()
      options.report?.(`[MC-QA] Kurasi gagal (${bState}): ${msg}`)
      scheduleNext(bState === 'OPEN' ? breaker.remainingOpenMs() : config.cycleIntervalSec * 1000)
      return false
    } finally {
      clearTimeout(timeout)
      activeAbort = null
    }
  }

  return {
    setSession(nextSessionId: string) {
      if (sessionId === nextSessionId) return
      sessionId = nextSessionId
      readyClips = []
      buffer.clear()
      activeAbort?.abort()
    },
    start() {
      if (!config.enabled || state !== 'IDLE') return
      scheduleNext(config.cycleIntervalSec * 1000)
    },
    stop() {
      clearTimer()
      activeAbort?.abort()
      activeAbort = null
      readyClips = []
      state = 'IDLE'
    },
    updateConfig(patch: Partial<McQaConfig>): McQaConfig {
      config = validateMcQaConfig({...config, ...patch})
      if (!config.enabled) {
        clearTimer()
        activeAbort?.abort()
        state = 'IDLE'
      } else if (state === 'IDLE') {
        scheduleNext(config.cycleIntervalSec * 1000)
      }
      return config
    },
    ingestComment(comment: IncomingMcQaComment): boolean {
      if (!config.enabled) return false
      return buffer.push(comment, config)
    },
    runCycleNow(): Promise<boolean> {
      clearTimer()
      return runCycle(true)
    },
    drainReadyClipsForSession(expectedSessionId: string): TtsClip[] {
      const matching = readyClips.filter(entry => entry.sessionId === expectedSessionId).map(entry => entry.clip)
      readyClips = []
      return matching
    },
    clearReadyClips() {
      readyClips = []
    },
    async checkSidecarHealth(): Promise<McQaSidecarHealth> {
      const checkedAt = new Date(nowFn()).toISOString()
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 5000)
      if (typeof timer === 'object' && 'unref' in timer) timer.unref()
      try {
        const res = await fetchFn(`${config.sidecarUrl}/v1/health`, {signal: ctrl.signal})
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const body = (await res.json().catch(() => ({}))) as {active?: number; active_accounts?: number}
        sidecarHealth = {ok: true, checkedAt, activeAccounts: body.active ?? body.active_accounts}
      } catch (err) {
        sidecarHealth = {ok: false, checkedAt, error: err instanceof Error ? err.message : 'Tidak terjangkau'}
      } finally {
        clearTimeout(timer)
      }
      return sidecarHealth
    },
    status(): McQaOrchestratorStatus {
      return {
        state,
        config: {...config},
        bufferCount: buffer.size(),
        readyClipCount: readyClips.length,
        circuitState: breaker.state(),
        consecutiveFailures: breaker.consecutiveFailures(),
        lastCycleAt,
        lastSkipReason,
        lastError,
        lastDryRun,
        sidecarHealth
      }
    }
  }
}
