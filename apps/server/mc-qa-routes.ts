import {randomUUID} from 'node:crypto'
import type {FastifyInstance} from 'fastify'
import type {DatabaseSync} from 'node:sqlite'
import {createMcQaCacheStore} from './mc-qa-cache.ts'
import {defaultMcQaConfig, validateMcQaConfig, type McQaConfig} from './mc-qa-core.ts'
import {createMcQaOrchestrator} from './mc-qa-orchestrator.ts'
import type {TtsClip} from './tts.ts'

const MC_QA_PRESET_KEY = 'panjat-pinang/mc-qa-v1'

export function loadMcQaConfig(db: DatabaseSync): McQaConfig {
  try {
    const row = db.prepare('SELECT config FROM presets WHERE game=?').get(MC_QA_PRESET_KEY) as {config: string} | undefined
    if (!row) return {...defaultMcQaConfig}
    return validateMcQaConfig(JSON.parse(row.config) as Partial<McQaConfig>)
  } catch {
    return {...defaultMcQaConfig}
  }
}

export function registerMcQaRoutes(options: {
  app: FastifyInstance
  db: DatabaseSync
  orchestrator: ReturnType<typeof createMcQaOrchestrator>
  report?: (line: string) => void
}) {
  const {app, db, orchestrator, report} = options

  app.post('/api/panjat/mc-qa', async () => orchestrator.status())

  app.post('/api/panjat/mc-qa/config', async (req, reply) => {
    const body = (req.body ?? {}) as Partial<McQaConfig>
    try {
      const next = orchestrator.updateConfig(body)
      db.prepare('INSERT OR REPLACE INTO presets VALUES(?,?)').run(MC_QA_PRESET_KEY, JSON.stringify(next))
      report?.(`[MC-QA] Konfigurasi diperbarui (enabled=${next.enabled}, dryRun=${next.dryRunMode})`)
      return orchestrator.status()
    } catch (err) {
      return reply.code(400).send({
        result: 'invalid',
        message: err instanceof Error ? err.message : 'Konfigurasi Tanya Jawab MC tidak valid'
      })
    }
  })

  app.post('/api/panjat/mc-qa/trigger', async () => {
    const ran = await orchestrator.runCycleNow()
    return {triggered: ran, ...orchestrator.status()}
  })

  app.post('/api/panjat/mc-qa/health', async () => {
    const health = await orchestrator.checkSidecarHealth()
    return {health, ...orchestrator.status()}
  })

  app.post('/api/panjat/mc-qa/cache/clear', async () => {
    orchestrator.clearCache()
    report?.('[MC-QA] Database cadangan jawaban (mc_qa_cache) dikosongkan.')
    return orchestrator.status()
  })
}

export function createPanjatMcQaBridge(options: {
  app: FastifyInstance
  db: DatabaseSync
  synthesizeQaClip: (text: string, meta: {qaQuestion: string; qaUsername: string; qaIndex: number; qaTotal: number}) => Promise<TtsClip | null>
  getTtsEngine?: () => string
  onAutoResumeBreak?: (breakId: number) => void
  onTriggerReadyQaBreak?: () => void
  onReactiveAutoHeal?: () => Promise<boolean>
  onIdleFallback?: (sessionId: string) => Promise<boolean>
  emitTtsClip: (clip: TtsClip) => void
  report?: (line: string) => void
}) {
  let latestArenaContext: {phaseLabel?: string; oilLevel?: number; timeOfDay?: string; totalWins?: number} = {}
  const cacheStore = createMcQaCacheStore(options.db)
  const orchestrator = createMcQaOrchestrator({
    initialConfig: loadMcQaConfig(options.db),
    gameId: 'panjat-pinang',
    cacheStore,
    getArenaContext: () => latestArenaContext,
    onReactiveAutoHeal: options.onReactiveAutoHeal,
    onIdleFallback: options.onIdleFallback,
    synthesizeClip: async (item, _sid, index, total) => {
      const meta = {
        qaQuestion: item.questionClean,
        qaUsername: item.selectedComment.username,
        qaIndex: index,
        qaTotal: total
      }
      const makeBrowserClip = (): TtsClip => ({
        id: randomUUID(),
        url: '',
        role: 'chef',
        engine: 'browser',
        category: 'MC_QA',
        text: item.replyText,
        ...meta
      })
      if (options.getTtsEngine?.() === 'browser') {
        return makeBrowserClip()
      }
      const neural = await options.synthesizeQaClip(item.replyText, meta)
      if (neural) return neural
      options.report?.('[MC-QA] Neural TTS gagal/timeout — fallback ke browser TTS & kartu Q&A 9:16')
      return makeBrowserClip()
    },
    report: options.report
  })
  registerMcQaRoutes({app: options.app, db: options.db, orchestrator, report: options.report})

  let lastBreakKey = ''
  let autoResumeTimer: ReturnType<typeof setTimeout> | null = null
  function clearAutoResume() {
    if (autoResumeTimer) {
      clearTimeout(autoResumeTimer)
      autoResumeTimer = null
    }
  }

  return {
    onComment(gameId: string, event: unknown) {
      if (gameId !== 'panjat-pinang') return
      const ev = event as {id?: unknown; user?: {id?: unknown; username?: unknown}; data?: {message?: unknown}}
      const text = typeof ev?.data?.message === 'string' ? ev.data.message : ''
      const userId = typeof ev?.user?.id === 'string' ? ev.user.id : ''
      if (!text || !userId) return
      const id = typeof ev?.id === 'string' && ev.id ? ev.id : `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
      const username = typeof ev?.user?.username === 'string' && ev.user.username ? ev.user.username : 'Penonton'
      orchestrator.ingestComment({id, userId, username, text, receivedAt: Date.now()})
    },
    onSnapshot(snapshot: {sessionId: string; status: string; state?: unknown}) {
      orchestrator.setSession(snapshot.sessionId)
      const st = snapshot.state as {
        runState?: string
        oilLevel?: number
        totalWins?: number
        phase?: {label?: string; timeOfDay?: string}
        climber?: {id?: string} | null
        liveSession?: {phase?: string}
        sessionControl?: {id?: number; phase?: string}
      } | undefined
      if (st) {
        latestArenaContext = {
          phaseLabel: st.phase?.label,
          oilLevel: st.oilLevel,
          timeOfDay: st.phase?.timeOfDay,
          totalWins: st.totalWins
        }
      }
      if (snapshot.status !== 'running' || st?.liveSession?.phase === 'closed') {
        lastBreakKey = ''
        clearAutoResume()
        orchestrator.clearReadyClips()
        return
      }
      const orchStatus = orchestrator.status()
      if (orchStatus.config.enabled && orchStatus.state === 'IDLE') {
        orchestrator.start()
      }
      const sc = st?.sessionControl
      // Pemicu otomatis break-qa saat klip AI siap & transisi handover/idle demo (PP08-08)
      if (
        orchStatus.config.enabled &&
        orchStatus.readyClipCount > 0 &&
        sc?.phase === 'idle' &&
        (st?.runState === 'HANDOVER' || (st?.runState === 'CLIMBING' && (!st.climber || st.climber.id?.startsWith('demo-'))))
      ) {
        options.onTriggerReadyQaBreak?.()
        return
      }
      if (sc?.phase === 'break-qa' && typeof sc.id === 'number') {
        const key = `${snapshot.sessionId}:${sc.id}`
        if (lastBreakKey !== key) {
          lastBreakKey = key
          clearAutoResume()
          const breakId = sc.id
          const emitBreakClips = (clips: TtsClip[]) => {
            let estMs = 0
            for (const clip of clips) {
              estMs += Math.max(4000, Math.min(18000, (clip.text?.length ?? 60) * 75))
              options.emitTtsClip({
                ...clip,
                panjatScope: `${snapshot.sessionId}:${breakId}:break-qa:0`
              })
            }
            if (options.onAutoResumeBreak) {
              const delayMs = clips.length > 0 ? Math.min(58_000, estMs + 2500) : 4000
              autoResumeTimer = setTimeout(() => {
                autoResumeTimer = null
                if (lastBreakKey === key) options.onAutoResumeBreak?.(breakId)
              }, delayMs)
              if (typeof autoResumeTimer === 'object' && 'unref' in autoResumeTimer) autoResumeTimer.unref()
            }
          }
          const ready = orchestrator.drainReadyClipsForSession(snapshot.sessionId)
          if (ready.length > 0) {
            emitBreakClips(ready)
          } else if (
            orchStatus.config.enabled &&
            !orchStatus.config.dryRunMode &&
            (orchStatus.bufferCount > 0 || orchStatus.config.idleBanterEnabled)
          ) {
            // Kurasi On-Demand saat break-qa mulai lebih cepat dari timer siklus (PP08-08-V2)
            options.report?.('[MC-QA] Sesi istirahat mulai dengan 0 klip siap — menjalankan kurasi on-demand…')
            void orchestrator.runCycleNow().then(() => {
              if (lastBreakKey !== key) return
              emitBreakClips(orchestrator.drainReadyClipsForSession(snapshot.sessionId))
            })
          } else {
            emitBreakClips([])
          }
        }
      } else {
        lastBreakKey = ''
        clearAutoResume()
      }
    },
    stop() {
      clearAutoResume()
      orchestrator.stop()
    }
  }
}
