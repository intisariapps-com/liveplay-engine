import type {DatabaseSync} from 'node:sqlite'
import type {
  PortalConfig,
  PortalMode,
  PortalPhase,
  PortalSnapshot,
  PortalSwitchRequest,
  SummonContext
} from '../../packages/game-sdk/index.ts'
import type {ResolvedTikTokGift} from '../../packages/game-sdk/gift-catalog.ts'

const PORTAL_CONFIG_KEY = 'global/portal-v1'
const MAX_BUFFER_EVENTS = 50
const MAX_BUFFER_AGE_MS = 5_000

export const DEFAULT_PORTAL_CONFIG: PortalConfig = {
  portalEnabled: false,
  portalMode: 'hybrid',
  portalCountdownSec: 8,
  portalLockSec: 300,
  portalBarTargetCoins: 300,
  portalGiftMap: {},
  portalPlaylist: [],
  transitionMs: 2500
}

export type PortalSwitchDeps = {
  db: DatabaseSync
  getActiveGameId: () => string
  getGameTitle: (gameId: string) => string | undefined
  hasGame: (gameId: string) => boolean
  getLiveCyclePhase: () => string
  announce: (text: string) => void
  broadcast: () => void
  executeHotSwap: (req: PortalSwitchRequest, summon: SummonContext) => {ok: boolean; sessionId?: string}
  replayEvent: (event: unknown, id: string) => void
  report?: (line: string) => void
  now?: () => number
}

export type PortalRequestResult = {
  ok: boolean
  code?: 'same_game' | 'unknown_game' | 'not_in_playlist' | 'cycle_closing' | 'portal_busy' | 'portal_locked'
  message?: string
}

type BufferedEvent = {event: unknown; id: string; at: number}

function sanitizeConfig(raw: Partial<PortalConfig>, base: PortalConfig): PortalConfig {
  const clamp = (v: unknown, min: number, max: number, fb: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.round(v))) : fb
  const mode: PortalMode = raw.portalMode === 'direct' || raw.portalMode === 'bar' || raw.portalMode === 'hybrid'
    ? raw.portalMode
    : base.portalMode
  const giftMap: Record<string, string> = {}
  if (raw.portalGiftMap && typeof raw.portalGiftMap === 'object' && !Array.isArray(raw.portalGiftMap)) {
    for (const [k, v] of Object.entries(raw.portalGiftMap)) {
      if (typeof k === 'string' && typeof v === 'string' && k.trim() && v.trim()) giftMap[k.trim()] = v.trim()
    }
  } else {
    Object.assign(giftMap, base.portalGiftMap)
  }
  const playlist = Array.isArray(raw.portalPlaylist)
    ? [...new Set(raw.portalPlaylist.filter((x): x is string => typeof x === 'string' && Boolean(x.trim())).map(x => x.trim()))]
    : [...base.portalPlaylist]
  return {
    portalEnabled: typeof raw.portalEnabled === 'boolean' ? raw.portalEnabled : base.portalEnabled,
    portalMode: mode,
    portalCountdownSec: clamp(raw.portalCountdownSec, 5, 15, base.portalCountdownSec),
    portalLockSec: clamp(raw.portalLockSec, 60, 900, base.portalLockSec),
    portalBarTargetCoins: clamp(raw.portalBarTargetCoins, 50, 5000, base.portalBarTargetCoins),
    portalGiftMap: giftMap,
    portalPlaylist: playlist,
    transitionMs: clamp(raw.transitionMs, 1000, 5000, base.transitionMs)
  }
}

export function createPortalSwitcher(deps: PortalSwitchDeps) {
  const now = deps.now ?? (() => Date.now())
  let config: PortalConfig = loadStoredConfig()
  let phase: PortalPhase = 'idle'
  let remainingMs = 0
  let phaseStartedAt = 0
  let phaseDurationMs = 0
  let pendingReq: PortalSwitchRequest | undefined
  let barCoins = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  const buffer: BufferedEvent[] = []

  function loadStoredConfig(): PortalConfig {
    try {
      const row = deps.db.prepare('SELECT config FROM presets WHERE game=?').get(PORTAL_CONFIG_KEY) as {config?: string} | undefined
      if (!row?.config) return {...DEFAULT_PORTAL_CONFIG, portalGiftMap: {}, portalPlaylist: []}
      return sanitizeConfig(JSON.parse(String(row.config)) as Partial<PortalConfig>, DEFAULT_PORTAL_CONFIG)
    } catch {
      return {...DEFAULT_PORTAL_CONFIG, portalGiftMap: {}, portalPlaylist: []}
    }
  }

  function clearTimer() {
    if (timer !== undefined) { clearTimeout(timer); timer = undefined }
  }

  function currentRemainingMs(): number {
    if (phase === 'idle') return 0
    if (phaseDurationMs <= 0) return Math.max(0, remainingMs)
    return Math.max(0, phaseDurationMs - (now() - phaseStartedAt))
  }

  function scheduleNext(durationMs: number, nextFn: () => void) {
    clearTimer()
    phaseStartedAt = now()
    phaseDurationMs = durationMs
    remainingMs = durationMs
    timer = setTimeout(() => {
      timer = undefined
      nextFn()
    }, durationMs)
    timer.unref?.()
  }

  function resetToIdle() {
    clearTimer()
    phase = 'idle'
    remainingMs = 0
    phaseDurationMs = 0
    pendingReq = undefined
    buffer.length = 0
    deps.broadcast()
  }

  function finishTransition() {
    if (phase !== 'transitioning' || !pendingReq) return
    const req = pendingReq
    const fromGameId = deps.getActiveGameId()
    const summon: SummonContext = {
      fromGameId,
      reason: req.reason,
      summonedBy: req.summonedBy,
      giftName: req.giftName,
      coins: req.coins,
      overflowCoins: req.overflowCoins,
      switchedAt: now()
    }
    const buffered = buffer.splice(0, buffer.length).filter(b => now() - b.at <= MAX_BUFFER_AGE_MS)
    try {
      const res = deps.executeHotSwap(req, summon)
      if (!res.ok) throw new Error('hot_swap_rejected')
    } catch (err) {
      deps.report?.(`[Portal] Rollback aman ke ${fromGameId}: gagal hot-swap ke ${req.targetGameId} (${err instanceof Error ? err.message : String(err)})`)
      resetToIdle()
      return
    }
    for (const item of buffered) {
      try { deps.replayEvent(item.event, item.id) } catch { /* isolasi replay */ }
    }
    const targetTitle = deps.getGameTitle(req.targetGameId) ?? req.targetGameId
    const by = req.summonedBy ? ` oleh ${req.summonedBy}` : ''
    deps.announce(`Arena ${targetTitle} baru saja dibuka${by}! Selamat datang di panggung baru!`)
    phase = 'locked'
    pendingReq = undefined
    scheduleNext(config.portalLockSec * 1000, () => {
      if (phase === 'locked') resetToIdle()
    })
    deps.broadcast()
  }

  function enterTransitioning() {
    if (phase !== 'countdown' || !pendingReq) return
    phase = 'transitioning'
    buffer.length = 0
    scheduleNext(config.transitionMs, finishTransition)
    deps.broadcast()
  }

  function requestSwitch(req: PortalSwitchRequest): PortalRequestResult {
    const active = deps.getActiveGameId()
    if (!deps.hasGame(req.targetGameId)) return {ok: false, code: 'unknown_game', message: `Game '${req.targetGameId}' tidak terdaftar.`}
    if (req.targetGameId === active) return {ok: false, code: 'same_game', message: 'Game tujuan sama dengan game aktif.'}
    if (req.reason !== 'operator' && config.portalPlaylist.length > 0 && !config.portalPlaylist.includes(req.targetGameId)) {
      return {ok: false, code: 'not_in_playlist', message: 'Game tujuan tidak aktif di playlist portal.'}
    }
    const cyclePhase = deps.getLiveCyclePhase()
    if (cyclePhase === 'closing' || cyclePhase === 'ending') {
      return {ok: false, code: 'cycle_closing', message: 'Siklus LIVE sedang dalam fase penutupan.'}
    }
    if (phase === 'locked') return {ok: false, code: 'portal_locked', message: 'Portal sedang dikunci sementara untuk menjaga hype.'}
    if (phase !== 'idle') return {ok: false, code: 'portal_busy', message: 'Transisi portal lain sedang berlangsung.'}

    pendingReq = {...req}
    phase = 'countdown'
    const targetTitle = deps.getGameTitle(req.targetGameId) ?? req.targetGameId
    const who = req.summonedBy ? `${req.summonedBy} ` : 'Penonton '
    deps.announce(`${who}membuka Portal ke ${targetTitle}! Bersiap pindah arena!`)
    deps.report?.(`[Portal] COUNTDOWN ${config.portalCountdownSec}d -> ${targetTitle} (${req.reason}${req.summonedBy ? `, oleh ${req.summonedBy}` : ''})`)
    scheduleNext(config.portalCountdownSec * 1000, enterTransitioning)
    deps.broadcast()
    return {ok: true}
  }

  function cancel(): boolean {
    if (phase !== 'countdown') return false
    deps.report?.('[Portal] Hitung mundur portal dibatalkan oleh operator.')
    resetToIdle()
    return true
  }

  function bufferIfTransitioning(event: unknown, id: string): boolean {
    if (phase !== 'transitioning') return false
    const evType = (event as {type?: unknown})?.type
    if (evType !== 'GIFT' && evType !== 'FOLLOW') return false
    if (buffer.length >= MAX_BUFFER_EVENTS) buffer.shift()
    buffer.push({event, id, at: now()})
    return true
  }

  function pickBarTarget(activeGameId: string): string | undefined {
    const candidates = config.portalPlaylist.filter(id => id !== activeGameId && deps.hasGame(id))
    return candidates[0]
  }

  function onGift(
    resolved: ResolvedTikTokGift,
    count: number,
    activeGameId: string,
    user: {id: string; username: string}
  ): {triggered: boolean; overflowCoins?: number; targetGameId?: string} {
    if (!config.portalEnabled || phase !== 'idle') return {triggered: false}
    const totalCoins = Math.max(0, Math.floor(resolved.coins * Math.max(1, count)))
    if (totalCoins <= 0) return {triggered: false}

    if (config.portalMode === 'direct' || config.portalMode === 'hybrid') {
      for (const [targetId, giftKey] of Object.entries(config.portalGiftMap)) {
        if (targetId !== activeGameId && giftKey === resolved.key) {
          const res = requestSwitch({
            targetGameId: targetId,
            reason: 'gift-direct',
            summonedBy: user.username,
            summonerUserId: user.id,
            giftKey: resolved.key,
            giftName: resolved.name,
            coins: totalCoins
          })
          if (res.ok) return {triggered: true, targetGameId: targetId}
        }
      }
    }

    if (config.portalMode === 'bar' || config.portalMode === 'hybrid') {
      const targetId = pickBarTarget(activeGameId)
      if (!targetId) return {triggered: false}
      barCoins += totalCoins
      if (barCoins >= config.portalBarTargetCoins) {
        const overflow = barCoins - config.portalBarTargetCoins
        barCoins = 0
        const res = requestSwitch({
          targetGameId: targetId,
          reason: 'gift-bar',
          summonedBy: user.username,
          summonerUserId: user.id,
          giftKey: resolved.key,
          giftName: resolved.name,
          coins: totalCoins,
          overflowCoins: overflow
        })
        if (res.ok) return {triggered: true, overflowCoins: overflow, targetGameId: targetId}
      }
    }
    return {triggered: false}
  }

  function saveConfig(patch: Partial<PortalConfig>): PortalConfig {
    config = sanitizeConfig(patch, config)
    deps.db.prepare('INSERT OR REPLACE INTO presets VALUES(?,?)').run(PORTAL_CONFIG_KEY, JSON.stringify(config))
    deps.broadcast()
    return getConfig()
  }

  function getConfig(): PortalConfig {
    return {...config, portalGiftMap: {...config.portalGiftMap}, portalPlaylist: [...config.portalPlaylist]}
  }

  function snapshot(): PortalSnapshot | undefined {
    if (phase === 'idle') return undefined
    const barTarget = pickBarTarget(deps.getActiveGameId())
    return {
      phase,
      ...(pendingReq?.targetGameId ? {targetGameId: pendingReq.targetGameId, targetTitle: deps.getGameTitle(pendingReq.targetGameId)} : {}),
      remainingMs: currentRemainingMs(),
      ...(pendingReq?.summonedBy ? {summonedBy: pendingReq.summonedBy} : {}),
      ...(pendingReq?.giftName ? {giftName: pendingReq.giftName} : {}),
      ...(config.portalEnabled && (config.portalMode === 'bar' || config.portalMode === 'hybrid') ? {
        bar: {enabled: true, currentCoins: barCoins, targetCoins: config.portalBarTargetCoins, targetGameId: barTarget}
      } : {})
    }
  }

  function getStatus() {
    return {
      phase,
      remainingMs: currentRemainingMs(),
      activeGameId: deps.getActiveGameId(),
      snapshot: snapshot() ?? null,
      config: getConfig(),
      bar: {currentCoins: barCoins, targetCoins: config.portalBarTargetCoins, targetGameId: pickBarTarget(deps.getActiveGameId())}
    }
  }

  /** Helper deterministik khusus unit test untuk memajukan timer state machine tanpa menunggu real-time. */
  function advanceForTest(ms: number) {
    if (phase === 'idle') return
    phaseStartedAt -= ms
    if (currentRemainingMs() > 0) return
    clearTimer()
    if (phase === 'countdown') enterTransitioning()
    else if (phase === 'transitioning') finishTransition()
    else if (phase === 'locked') resetToIdle()
  }

  function dispose() {
    clearTimer()
    buffer.length = 0
  }

  return {
    requestSwitch,
    cancel,
    bufferIfTransitioning,
    onGift,
    saveConfig,
    getConfig,
    snapshot,
    getStatus,
    advanceForTest,
    dispose
  }
}

export type PortalSwitcher = ReturnType<typeof createPortalSwitcher>
