import type {FastifyInstance} from 'fastify'
import type {DatabaseSync} from 'node:sqlite'
import {isValidLiveCyclePlan, isValidOperatingWindow, type createLiveCycle, type LiveCycleExecutionMode, type LiveCycleScheduleMode, type LiveCycleSource, type SavedLiveCycleConfig} from './live-cycle.ts'
import {isValidLowViewerPolicy} from './viewer-watchdog.ts'
import type {LiveStudioController, LiveStudioStopResult} from './live-studio.ts'

export type LiveCycleInstance = ReturnType<typeof createLiveCycle>
const LIVE_CYCLE_CONFIG_KEY = 'live-cycle/config-v1'

export type LiveRoutesDeps = {
  getLiveCycle: () => LiveCycleInstance | undefined
  liveStudio: LiveStudioController
  getSessionSnapshot: () => {status: string; state: unknown}
  cancelAutoKill: () => void
  setLastResult: (result: LiveStudioStopResult) => void
  db?: DatabaseSync
  report?: (line: string) => void
}

/**
 * Mendaftarkan seluruh route permanen Kontrol TikTok LIVE & Siklus LIVE
 * untuk semua gameId (warung-bakso, panjat-pinang, dan gameId mendatang).
 */
export function registerLiveRoutes(app: FastifyInstance, deps: LiveRoutesDeps) {
  const {getLiveCycle, liveStudio, getSessionSnapshot, cancelAutoKill, setLastResult, db, report} = deps

  function loadSavedConfig(): SavedLiveCycleConfig | null {
    if (!db) return null
    try {
      const row = db.prepare('SELECT config FROM presets WHERE game=?').get(LIVE_CYCLE_CONFIG_KEY) as {config?: string} | undefined
      if (!row?.config) return null
      return JSON.parse(row.config) as SavedLiveCycleConfig
    } catch {
      return null
    }
  }

  function persistConfig(cfg: SavedLiveCycleConfig): void {
    if (!db) return
    db.prepare('INSERT OR REPLACE INTO presets(game,config) VALUES(?,?)').run(LIVE_CYCLE_CONFIG_KEY, JSON.stringify(cfg))
  }

  app.post('/api/live-studio/status', async () => {
    const status = liveStudio.status
      ? await liveStudio.status()
      : {available: false, label: 'unknown', detail: 'Pemeriksaan status LIVE Studio tidak tersedia.'}
    return {result: 'accepted', liveStudioStatus: status}
  })

  app.post<{Body: {confirm?: unknown}}>('/api/live-studio/stop', async (req, reply) => {
    if (req.body?.confirm !== true) return reply.code(400).send({result: 'invalid'})
    if (getLiveCycle()?.isActive()) {
      return reply.code(409).send({result: 'cycle_active', message: 'Hentikan siklus LIVE terlebih dahulu sebelum memakai close-app legacy.'})
    }
    cancelAutoKill()
    const outcome = await liveStudio.stop()
    setLastResult(outcome)
    report?.('[LIVE Studio] ' + outcome.detail)
    return {result: 'accepted', liveStudio: outcome}
  })

  app.post<{Body: {confirm?: unknown}}>('/api/live-studio/end', async (req, reply) => {
    if (req.body?.confirm !== true) return reply.code(400).send({result: 'invalid'})
    const cycle = getLiveCycle()
    if (cycle?.isActive() && cycle.status().phase !== 'waiting_offline') {
      return reply.code(409).send({result: 'cycle_active', message: 'Hentikan siklus dan tunggu sesi aktif berakhir sebelum End LIVE manual.'})
    }
    cancelAutoKill()
    const outcome = await liveStudio.endStream?.()
    if (!outcome) {
      return reply.code(503).send({result: 'unavailable', message: 'End LIVE saja tidak tersedia; aplikasi Studio tidak disentuh.'})
    }
    setLastResult({
      ok: outcome.ok,
      status: outcome.ok ? 'stopped' : 'error',
      method: 'streamdeck-only',
      streamStatus: outcome.streamStatus,
      detail: outcome.detail
    })
    report?.('[LIVE Studio] ' + outcome.detail)
    return {result: 'accepted', liveStudio: outcome}
  })

  app.post<{Body: {confirm?: unknown}}>('/api/live-studio/start', async (req, reply) => {
    if (req.body?.confirm !== true) return reply.code(400).send({result: 'invalid'})
    if (getLiveCycle()?.isActive()) {
      return reply.code(409).send({result: 'cycle_active', message: 'Kontrol LIVE manual dikunci selama siklus berjalan.'})
    }
    const snapshot = getSessionSnapshot()
    const gameState = snapshot.state as {liveSession?: {phase?: string}} | undefined
    if (snapshot.status !== 'running' || gameState?.liveSession?.phase === 'closing' || gameState?.liveSession?.phase === 'closed') {
      return reply.code(409).send({result: 'not_ready', message: 'Jalankan game dan pastikan belum dalam fase penutupan sebelum memulai LIVE.'})
    }
    const outcome = await liveStudio.start?.()
    if (!outcome) {
      return reply.code(503).send({result: 'unavailable', message: 'Start LIVE tidak tersedia; Studio tidak diluncurkan.'})
    }
    if (outcome.ok) cancelAutoKill()
    report?.('[LIVE Studio] ' + outcome.detail)
    return {result: 'accepted', liveStudio: outcome}
  })

  app.post('/api/live-cycle/status', async (_req, reply) => {
    const cycle = getLiveCycle()
    if (!cycle) return reply.code(409).send({result: 'unsupported'})
    return {result: 'accepted', liveCycle: cycle.status(), savedConfig: loadSavedConfig()}
  })

  app.post<{Body: {
    plan?: unknown
    source?: unknown
    scheduleMode?: unknown
    startImmediately?: unknown
    executionMode?: unknown
    operatingWindow?: unknown
    lowViewerPolicy?: unknown
  }}>('/api/live-cycle/save', async (req, reply) => {
    const source: LiveCycleSource = req.body?.source === 'local-https' ? 'local-https' : 'tunnel'
    const scheduleMode: LiveCycleScheduleMode = req.body?.scheduleMode === 'rest-interval' ? 'rest-interval' : 'fixed-clock'
    const executionMode: LiveCycleExecutionMode = req.body?.executionMode === 'simulator' ? 'simulator' : 'live-studio'
    const startImmediately = scheduleMode === 'rest-interval' && req.body?.startImmediately === true
    if (req.body?.operatingWindow !== undefined && !isValidOperatingWindow(req.body.operatingWindow)) {
      return reply.code(400).send({result: 'invalid'})
    }
    if (req.body?.lowViewerPolicy !== undefined && !isValidLowViewerPolicy(req.body.lowViewerPolicy)) {
      return reply.code(400).send({result: 'invalid'})
    }
    if (!isValidLiveCyclePlan(req.body?.plan, {scheduleMode, startImmediately})) {
      return reply.code(400).send({result: 'invalid'})
    }
    const savedConfig: SavedLiveCycleConfig = {
      plan: req.body.plan,
      source,
      scheduleMode,
      startImmediately,
      executionMode,
      ...(req.body.operatingWindow ? {operatingWindow: req.body.operatingWindow} : {}),
      ...(req.body.lowViewerPolicy ? {lowViewerPolicy: req.body.lowViewerPolicy} : {}),
      savedAt: new Date().toISOString()
    }
    persistConfig(savedConfig)
    report?.(`[Siklus LIVE] Konfigurasi tersimpan (${executionMode === 'simulator' ? 'Simulator' : 'LIVE Studio'}, ${savedConfig.plan.length} sesi).`)
    return {result: 'accepted', savedConfig}
  })

  app.post<{Body: {
    confirm?: unknown
    plan?: unknown
    source?: unknown
    scheduleMode?: unknown
    startImmediately?: unknown
    executionMode?: unknown
    operatingWindow?: unknown
    lowViewerPolicy?: unknown
  }}>('/api/live-cycle/arm', async (req, reply) => {
    if (req.body?.confirm !== true) return reply.code(400).send({result: 'invalid'})
    const cycle = getLiveCycle()
    if (!cycle) return reply.code(409).send({result: 'unsupported'})
    const rawSource = req.body.source
    if (rawSource !== undefined && rawSource !== 'tunnel' && rawSource !== 'local-https') {
      return reply.code(400).send({result: 'invalid'})
    }
    const rawMode = req.body.scheduleMode
    if (rawMode !== undefined && rawMode !== 'fixed-clock' && rawMode !== 'rest-interval') {
      return reply.code(400).send({result: 'invalid'})
    }
    const rawExec = req.body.executionMode
    if (rawExec !== undefined && rawExec !== 'live-studio' && rawExec !== 'simulator') {
      return reply.code(400).send({result: 'invalid'})
    }
    const rawStartImm = req.body.startImmediately
    if (rawStartImm !== undefined && typeof rawStartImm !== 'boolean') {
      return reply.code(400).send({result: 'invalid'})
    }
    const options: Parameters<LiveCycleInstance['arm']>[1] = {
      ...(rawSource ? {source: rawSource} : {}),
      ...(rawMode ? {scheduleMode: rawMode} : {}),
      ...(rawExec ? {executionMode: rawExec} : {}),
      ...(rawStartImm !== undefined ? {startImmediately: rawStartImm} : {}),
      ...(req.body.operatingWindow !== undefined ? {operatingWindow: req.body.operatingWindow as never} : {}),
      ...(req.body.lowViewerPolicy !== undefined ? {lowViewerPolicy: req.body.lowViewerPolicy as never} : {})
    }
    const state = await cycle.arm(
      req.body.plan as Parameters<LiveCycleInstance['arm']>[0],
      Object.keys(options).length ? options : undefined
    )
    if (state.phase === 'fault') return reply.code(409).send({result: 'rejected', liveCycle: state})
    const savedConfig: SavedLiveCycleConfig = {
      plan: req.body.plan as SavedLiveCycleConfig['plan'],
      source: rawSource ?? 'tunnel',
      scheduleMode: rawMode ?? 'fixed-clock',
      startImmediately: Boolean(rawStartImm),
      executionMode: rawExec ?? 'live-studio',
      ...(req.body.operatingWindow ? {operatingWindow: req.body.operatingWindow as SavedLiveCycleConfig['operatingWindow']} : {}),
      ...(req.body.lowViewerPolicy ? {lowViewerPolicy: req.body.lowViewerPolicy as SavedLiveCycleConfig['lowViewerPolicy']} : {}),
      savedAt: new Date().toISOString()
    }
    persistConfig(savedConfig)
    return {result: 'accepted', liveCycle: state, savedConfig}
  })

  app.post<{Body: {confirm?: unknown}}>('/api/live-cycle/stop', async (req, reply) => {
    if (req.body?.confirm !== true) return reply.code(400).send({result: 'invalid'})
    const cycle = getLiveCycle()
    if (!cycle) return reply.code(409).send({result: 'unsupported'})
    return {result: 'accepted', liveCycle: cycle.stop()}
  })
}

export function registerSessionApiRoutes(app: FastifyInstance, deps: {
  controlSession: (action: 'start' | 'pause' | 'resume' | 'reset') => boolean
  getGame: () => {
    snapshot: () => {status: string; sessionId: string; state: unknown}
    hostAction: (action: string, id: string, sessionId: string) => string
  }
  getMode: () => 'simulator' | 'tikfinity'
  getGameId: () => string
  dispatch: (event: unknown, sessionId: string) => string
  mapTikFinity: (frame: unknown, now: number, source: 'simulator' | 'tikfinity') => unknown
  mapTikFinityViewerCount?: (frame: unknown) => number | null
  onViewerCount?: (count: number) => void
  isWebmBuffer: (body: unknown) => body is Buffer
  saveEvaluationRecording: (dir: string, gameId: string, body: Buffer) => {relativePath: string; bytes: number}
  resetViewerQuota?: () => void
  recordingsDir: string
  broadcast: () => void
  report?: (line: string) => void
}) {
  for (const action of ['start', 'pause', 'resume', 'reset'] as const) {
    app.post('/api/session/' + action, async (req, reply) => {
      if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) || Object.keys(req.body).length) {
        return reply.code(400).send({result: 'invalid'})
      }
      if (!deps.controlSession(action)) return reply.code(409).send({result: deps.getGame().snapshot().status})
      return {result: 'accepted'}
    })
  }
  app.post('/api/session/close', async (req, reply) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) || Object.keys(req.body).length) {
      return reply.code(400).send({result: 'invalid'})
    }
    const snap = deps.getGame().snapshot()
    if (snap.status !== 'running') return reply.code(409).send({result: snap.status})
    const outcome = deps.getGame().hostAction('close-soon', 'close-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8), snap.sessionId)
    if (outcome !== 'accepted') return reply.code(409).send({result: outcome})
    deps.report?.('[Sesi] Penutupan sesi dimulai (30 detik terakhir)')
    deps.broadcast()
    const nextState = deps.getGame().snapshot().state as {liveSession?: unknown} | null
    return {result: 'accepted', liveSession: nextState?.liveSession}
  })
  app.post<{Body: {sessionId?: string; event?: unknown}}>('/api/simulate', async (req, reply) => {
    const {sessionId, event} = req.body ?? {}
    if (typeof sessionId !== 'string' || !event) return reply.code(400).send({result: 'invalid'})
    if (deps.getMode() !== 'simulator') return reply.code(409).send({result: 'disabled'})
    if ((event as {source?: string}).source !== 'simulator') return reply.code(400).send({result: 'invalid'})
    const result = deps.dispatch(event, sessionId)
    if (result === 'invalid') reply.code(400)
    if (['stale', 'ready', 'paused', 'destroyed'].includes(result)) reply.code(409)
    return {result}
  })
  app.post<{Body: {sessionId?: string; frame?: unknown}}>('/api/simulate/tikfinity-frame', async (req, reply) => {
    const {sessionId, frame} = req.body ?? {}
    if (typeof sessionId !== 'string' || frame === undefined) return reply.code(400).send({result: 'invalid'})
    if (deps.getMode() !== 'simulator') return reply.code(409).send({result: 'disabled'})
    const viewerCount = deps.mapTikFinityViewerCount?.(frame) ?? null
    if (viewerCount !== null) {
      const snap = deps.getGame().snapshot()
      if (snap.sessionId !== sessionId) return reply.code(409).send({result: 'stale'})
      deps.onViewerCount?.(viewerCount)
      return {result: 'accepted', viewerCount}
    }
    const event = deps.mapTikFinity(frame, Date.now(), 'simulator')
    if (!event) return reply.code(400).send({result: 'invalid'})
    const result = deps.dispatch(event, sessionId)
    if (result === 'invalid') reply.code(400)
    if (['stale', 'ready', 'paused', 'destroyed'].includes(result)) reply.code(409)
    return {result}
  })
  app.post('/api/recording', async (req, reply) => {
    if (deps.getMode() !== 'simulator') return reply.code(409).send({result: 'disabled'})
    if (!deps.isWebmBuffer(req.body)) return reply.code(400).send({result: 'invalid'})
    const saved = deps.saveEvaluationRecording(deps.recordingsDir, deps.getGameId(), req.body)
    deps.report?.('[Evaluasi] Rekaman tersimpan: ' + saved.relativePath + ' (' + Math.round(saved.bytes / 1024) + ' KB)')
    return {result: 'accepted', path: saved.relativePath, bytes: saved.bytes}
  })
  app.post('/api/viewer/quota/reset', async () => {
    deps.resetViewerQuota?.()
    deps.report?.(`[Viewer] Kuota sesi penonton direset (${deps.getGameId()})`)
    return {result: 'accepted'}
  })
}

