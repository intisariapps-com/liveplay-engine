import type {FastifyInstance} from 'fastify'
import type {DatabaseSync} from 'node:sqlite'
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
}

export function createPanjatMcQaBridge(options: {
  app: FastifyInstance
  db: DatabaseSync
  synthesizeQaClip: (text: string, meta: {qaQuestion: string; qaUsername: string; qaIndex: number; qaTotal: number}) => Promise<TtsClip | null>
  emitTtsClip: (clip: TtsClip) => void
  report?: (line: string) => void
}) {
  const orchestrator = createMcQaOrchestrator({
    initialConfig: loadMcQaConfig(options.db),
    synthesizeClip: async (item, _sid, index, total) =>
      options.synthesizeQaClip(item.replyText, {
        qaQuestion: item.questionClean,
        qaUsername: item.selectedComment.username,
        qaIndex: index,
        qaTotal: total
      }),
    report: options.report
  })
  registerMcQaRoutes({app: options.app, db: options.db, orchestrator, report: options.report})

  let lastBreakKey = ''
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
        liveSession?: {phase?: string}
        sessionControl?: {id?: number; phase?: string}
      } | undefined
      if (snapshot.status !== 'running' || st?.liveSession?.phase === 'closed') {
        lastBreakKey = ''
        orchestrator.clearReadyClips()
        return
      }
      if (orchestrator.status().config.enabled && orchestrator.status().state === 'IDLE') {
        orchestrator.start()
      }
      const sc = st?.sessionControl
      if (sc?.phase === 'break-qa' && typeof sc.id === 'number') {
        const key = `${snapshot.sessionId}:${sc.id}`
        if (lastBreakKey !== key) {
          lastBreakKey = key
          const clips = orchestrator.drainReadyClipsForSession(snapshot.sessionId)
          for (const clip of clips) {
            options.emitTtsClip({
              ...clip,
              panjatScope: `${snapshot.sessionId}:${sc.id}:break-qa:0`
            })
          }
        }
      } else {
        lastBreakKey = ''
      }
    },
    stop() {
      orchestrator.stop()
    }
  }
}
