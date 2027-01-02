import type {TtsClip} from './tts.ts'
import type {McQaCacheStats, McQaCacheStore} from './mc-qa-cache.ts'
import {
  IDLE_BANTER_TOPICS,
  buildMcIdleBanterPrompt,
  buildMcQaPrompt,
  createCircuitBreaker,
  createCommentBuffer,
  defaultMcQaConfig,
  parseAndValidateMcIdleBanter,
  parseAndValidateMcQaReplies,
  validateMcQaConfig,
  type IncomingMcQaComment,
  type McIdleBanterContext,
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
  cacheStats?: McQaCacheStats
}

type StoredQaClip = {sessionId: string; clip: TtsClip}

export function createMcQaOrchestrator(options: {
  initialConfig?: Partial<McQaConfig>
  gameId?: string
  cacheStore?: McQaCacheStore
  fetchFn?: typeof fetch
  synthesizeClip: (item: ValidatedMcQaReply, sessionId: string, index: number, total: number) => Promise<TtsClip | null>
  getArenaContext?: () => McIdleBanterContext
  onReactiveAutoHeal?: () => Promise<boolean>
  onIdleFallback?: (sessionId: string) => Promise<boolean>
  report?: (line: string) => void
  nowFn?: () => number
}) {
  const gameId = options.gameId ?? 'panjat-pinang'
  const cacheStore = options.cacheStore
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
  let recentBanter: string[] = []
  let banterTopicIdx = 0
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
    // 1. Cek Database Cadangan SQLite (mc_qa_cache) lebih dulu agar hemat kuota Gemini & tahan offline
    const cacheReplies: ValidatedMcQaReply[] = []
    const unmatchedBatch: IncomingMcQaComment[] = []
    const cacheMatchedUsers = new Set<string>()
    if (batch.length > 0 && config.cacheEnabled && cacheStore) {
      for (const c of batch) {
        if (cacheReplies.length < config.maxRepliesPerCycle && !cacheMatchedUsers.has(c.userId)) {
          const hit = cacheStore.findMatch(gameId, c.text, nowFn())
          if (hit) {
            cacheMatchedUsers.add(c.userId)
            cacheReplies.push({
              selectedComment: c,
              questionClean: c.text.slice(0, 100),
              replyText: hit.replyText,
              confidence: Number(hit.score.toFixed(2)),
              emotion: 'friendly'
            })
            continue
          }
        }
        unmatchedBatch.push(c)
      }
    } else {
      unmatchedBatch.push(...batch)
    }

    const needFromGemini = Math.max(0, config.maxRepliesPerCycle - cacheReplies.length)
    const isIdleBanter = batch.length === 0 && config.idleBanterEnabled
    if (cacheReplies.length === 0 && unmatchedBatch.length === 0 && !isIdleBanter) {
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

    let replies: ValidatedMcQaReply[] = [...cacheReplies]
    let metaData: {account_id?: string; latency_ms?: number} = {}

    try {
      const shouldCallSidecar = (isIdleBanter || (needFromGemini > 0 && unmatchedBatch.length > 0)) &&
        breaker.canAttempt() && breaker.hasHourlyQuota(config.maxCallsPerHour)

      if (shouldCallSidecar) {
        breaker.recordCall()
        const topic = isIdleBanter ? IDLE_BANTER_TOPICS[banterTopicIdx++ % IDLE_BANTER_TOPICS.length] : null
        const effectiveCfg = needFromGemini < config.maxRepliesPerCycle
          ? {...config, maxRepliesPerCycle: needFromGemini}
          : config
        const prompt = isIdleBanter && topic
          ? buildMcIdleBanterPrompt(topic, effectiveCfg, recentBanter, options.getArenaContext?.())
          : buildMcQaPrompt(unmatchedBatch, effectiveCfg, recentReplies)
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
        const data = (await res.json()) as {
          text?: string
          raw_text?: string
          choices?: {message?: {content?: string}}[]
          account_id?: string
          latency_ms?: number
        }
        metaData = data
        const rawText = typeof data.text === 'string'
          ? data.text
          : typeof data.raw_text === 'string'
            ? data.raw_text
            : typeof data.choices?.[0]?.message?.content === 'string'
              ? data.choices[0].message.content
              : ''
        if (isIdleBanter && topic) {
          const banterText = parseAndValidateMcIdleBanter(rawText, effectiveCfg)
          if (banterText) {
            replies = [{
              selectedComment: {id: cycleId, userId: '', username: '', text: topic.label, receivedAt: nowFn()},
              questionClean: `🎭 MC 17-an · ${topic.label}`,
              replyText: banterText,
              confidence: 1,
              emotion: 'playful'
            }]
          }
        } else {
          const geminiReplies = parseAndValidateMcQaReplies(rawText, unmatchedBatch, effectiveCfg)
          if (config.cacheEnabled && cacheStore && !config.dryRunMode) {
            for (const gr of geminiReplies) {
              cacheStore.saveEntry({
                gameId,
                questionClean: gr.questionClean,
                replyText: gr.replyText,
                mode: config.selectionMode,
                nowMs: nowFn()
              })
            }
          }
          replies = [...cacheReplies, ...geminiReplies].slice(0, config.maxRepliesPerCycle)
        }
        breaker.recordSuccess()
      } else if (cacheReplies.length === 0) {
        if (config.idleBanterEnabled && !config.dryRunMode && options.onIdleFallback) {
          await options.onIdleFallback(targetSession).catch(() => false)
        }
        lastSkipReason = 'BREAKER_OR_QUOTA'
        scheduleNext(breaker.state() === 'OPEN' ? breaker.remainingOpenMs() : config.cycleIntervalSec * 1000)
        return false
      }

      if (replies.length === 0) {
        lastSkipReason = 'AI_NO_REPLY'
        scheduleNext(config.cycleIntervalSec * 1000)
        return true
      }

      if (config.dryRunMode) {
        lastDryRun = {
          cycleId,
          at: new Date(nowFn()).toISOString(),
          accountId: metaData.account_id,
          latencyMs: metaData.latency_ms,
          replies: replies.map(r => ({
            id: r.selectedComment.id,
            username: r.selectedComment.username,
            questionClean: r.questionClean,
            replyText: r.replyText,
            confidence: r.confidence
          }))
        }
        options.report?.(`[MC-QA] Dry-run memilih ${replies.length} pertanyaan (${metaData.latency_ms ?? 0}ms)`)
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
            if (isIdleBanter) {
              recentBanter = [...recentBanter.slice(-4), item.replyText]
            } else {
              buffer.markUserAnswered(item.selectedComment.userId)
              recentReplies = [...recentReplies.slice(-4), `${item.selectedComment.username}: ${item.replyText}`]
            }
          }
        } catch (err) {
          options.report?.(`[MC-QA] Sintesis TTS gagal: ${err instanceof Error ? err.message : 'error'}`)
        }
      }
      if (produced.length > 0 && (!targetSession || sessionId === targetSession)) {
        readyClips = [...readyClips, ...produced].slice(-config.maxRepliesPerCycle)
        const srcTag = cacheReplies.length > 0 ? ` (cache lokal: ${cacheReplies.length})` : ''
        options.report?.(`[MC-QA] ${produced.length} klip Tanya Jawab siap diputar saat sesi istirahat${srcTag}`)
      }
      scheduleNext(config.cycleIntervalSec * 1000)
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sidecar gagal dihubungi'
      const status = (err as {httpStatus?: number} | null)?.httpStatus
      lastError = msg
      // Jika Sidecar gagal tapi ada cache hit lokal, tetap sintesis dari cache!
      if (cacheReplies.length > 0 && !config.dryRunMode) {
        const produced: StoredQaClip[] = []
        for (let i = 0; i < cacheReplies.length; i++) {
          const item = cacheReplies[i]
          const clip = await options.synthesizeClip(item, targetSession, i + 1, cacheReplies.length).catch(() => null)
          if (clip && (!targetSession || sessionId === targetSession)) produced.push({sessionId: targetSession, clip})
        }
        if (produced.length > 0) {
          readyClips = [...readyClips, ...produced].slice(-config.maxRepliesPerCycle)
          options.report?.(`[MC-QA] Sidecar gagal — memakai ${produced.length} jawaban dari Database Cadangan SQLite`)
        }
      }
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
      if (cacheReplies.length === 0 && config.idleBanterEnabled && !config.dryRunMode && options.onIdleFallback) {
        await options.onIdleFallback(targetSession).catch(() => false)
      }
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
    clearCache() {
      cacheStore?.clear(gameId)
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
        sidecarHealth,
        ...(cacheStore ? {cacheStats: cacheStore.stats(gameId)} : {})
      }
    }
  }
}
