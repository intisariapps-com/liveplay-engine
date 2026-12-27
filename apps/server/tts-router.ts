import {createHash} from 'node:crypto'
import {existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import type {DatabaseSync} from 'node:sqlite'
import {
  AzureTtsError,
  createAzureTtsClient,
  DEFAULT_AZURE_VOICES_FALLBACK,
  type AzureTtsClient,
  type AzureVoiceInfo
} from './tts-azure.ts'
import {createEdgeTtsProvider} from './tts-edge.ts'
import {VOICE_PRESETS, type GameVoiceConfig, type VoiceProfileStore} from './tts-profiles.ts'
import {AZURE_SPEECH_REGIONS, type AzurePublicStatus, type AzureSecretStore} from './tts-secrets.ts'
import type {ServerTtsEngine, TtsProvider, TtsRole, TtsSynthesizeContext} from './tts.ts'

export type AzureHealthState =
  | 'ready'
  | 'unconfigured'
  | 'auth_error'
  | 'quota_exceeded'
  | 'quota_cap_reached'
  | 'degraded'

export type TtsQuotaUsage = {
  monthKey: string
  dayKey: string
  charsUsedMonth: number
  charsUsedToday: number
  monthlySoftCap: number
  hardTierLimit: number
  autoFallback: boolean
}

export type TtsAudioStatus = {
  azure: AzurePublicStatus
  azureHealth: {
    state: AzureHealthState
    message: string
    cooldownRemainingSec: number
    consecutiveFailures: number
    lastTestedAt?: number
  }
  usage: TtsQuotaUsage
  voices: readonly AzureVoiceInfo[]
  presets: typeof VOICE_PRESETS
  regions: readonly string[]
  voiceConfig: GameVoiceConfig
  roles: ReturnType<VoiceProfileStore['getRolesForGame']>
}

export type AzureTestResult = {
  ok: boolean
  voicesCount: number
  sampleBytes: number
  latencyMs: number
  error?: string
}

export type TtsRouterOptions = {
  db: DatabaseSync
  cacheDir: string
  secrets: AzureSecretStore
  profiles: VoiceProfileStore
  azureClient?: AzureTtsClient
  edgeProvider?: TtsProvider
  nowFn?: () => number
  report?: (line: string) => void
}

const USAGE_KEY = 'global/tts-usage-v1'
const VOICES_KEY = 'global/tts-voices-v1'
const DEFAULT_SOFT_CAP = 450_000
const DEFAULT_HARD_LIMIT = 500_000
const BREAKER_COOLDOWN_MS = 90_000
const MAX_L1_ENTRIES = 64
const MAX_DISK_CACHE_BYTES = 150 * 1024 * 1024

function formatMonthKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 7)
}
function formatDayKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}

export function createTtsRouter(options: TtsRouterOptions): TtsProvider & {
  getStatus(gameId: string): TtsAudioStatus
  getCachedVoices(): readonly AzureVoiceInfo[]
  updateQuotaPolicy(patch: {monthlySoftCap?: number; autoFallback?: boolean}): TtsQuotaUsage
  refreshVoices(signal: AbortSignal): Promise<AzureVoiceInfo[]>
  testAzureConnection(signal: AbortSignal): Promise<AzureTestResult>
  synthesizePreview(params: {
    gameId: string
    role: TtsRole
    engine: ServerTtsEngine
    text?: string
    signal?: AbortSignal
  }): Promise<Buffer>
  resetBreaker(): void
} {
  const {db, cacheDir, secrets, profiles, report} = options
  const azureClient = options.azureClient ?? createAzureTtsClient()
  const edgeProvider = options.edgeProvider ?? createEdgeTtsProvider()
  const nowFn = options.nowFn ?? Date.now

  const l1Cache = new Map<string, Buffer>()
  const seenTextHits = new Map<string, number>()

  let healthState: AzureHealthState = secrets.load() ? 'ready' : 'unconfigured'
  let healthMessage = secrets.load() ? 'Azure AI Speech siap digunakan.' : 'API Key Azure belum dipasang (menggunakan Edge gratis).'
  let breakerOpenUntil = 0
  let consecutiveFailures = 0
  let lastTestedAt: number | undefined

  function loadUsage(): TtsQuotaUsage {
    const now = nowFn()
    const monthKey = formatMonthKey(now)
    const dayKey = formatDayKey(now)
    const base: TtsQuotaUsage = {
      monthKey,
      dayKey,
      charsUsedMonth: 0,
      charsUsedToday: 0,
      monthlySoftCap: DEFAULT_SOFT_CAP,
      hardTierLimit: DEFAULT_HARD_LIMIT,
      autoFallback: true
    }
    const row = db.prepare('SELECT config FROM presets WHERE game=?').get(USAGE_KEY)
    if (!row) return base
    try {
      const p = JSON.parse(String(row.config)) as Partial<TtsQuotaUsage>
      const sameMonth = p.monthKey === monthKey
      const sameDay = p.dayKey === dayKey
      return {
        monthKey,
        dayKey,
        charsUsedMonth: sameMonth && typeof p.charsUsedMonth === 'number' ? Math.max(0, Math.round(p.charsUsedMonth)) : 0,
        charsUsedToday: sameDay && typeof p.charsUsedToday === 'number' ? Math.max(0, Math.round(p.charsUsedToday)) : 0,
        monthlySoftCap: typeof p.monthlySoftCap === 'number' && p.monthlySoftCap >= 0 ? Math.round(p.monthlySoftCap) : DEFAULT_SOFT_CAP,
        hardTierLimit: typeof p.hardTierLimit === 'number' && p.hardTierLimit > 0 ? Math.round(p.hardTierLimit) : DEFAULT_HARD_LIMIT,
        autoFallback: typeof p.autoFallback === 'boolean' ? p.autoFallback : true
      }
    } catch {
      return base
    }
  }

  function saveUsage(usage: TtsQuotaUsage): TtsQuotaUsage {
    db.prepare('INSERT OR REPLACE INTO presets VALUES(?,?)').run(USAGE_KEY, JSON.stringify(usage))
    return usage
  }

  function recordAzureChars(chars: number): TtsQuotaUsage {
    const usage = loadUsage()
    usage.charsUsedMonth += chars
    usage.charsUsedToday += chars
    return saveUsage(usage)
  }

  function getCachedVoices(): readonly AzureVoiceInfo[] {
    const row = db.prepare('SELECT config FROM presets WHERE game=?').get(VOICES_KEY)
    if (!row) return DEFAULT_AZURE_VOICES_FALLBACK
    try {
      const parsed = JSON.parse(String(row.config)) as AzureVoiceInfo[]
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_AZURE_VOICES_FALLBACK
    } catch {
      return DEFAULT_AZURE_VOICES_FALLBACK
    }
  }

  function saveCachedVoices(voices: readonly AzureVoiceInfo[]) {
    db.prepare('INSERT OR REPLACE INTO presets VALUES(?,?)').run(VOICES_KEY, JSON.stringify(voices))
  }

  function setL1(key: string, buf: Buffer) {
    if (l1Cache.has(key)) l1Cache.delete(key)
    l1Cache.set(key, buf)
    if (l1Cache.size > MAX_L1_ENTRIES) {
      const oldest = l1Cache.keys().next().value
      if (oldest !== undefined) l1Cache.delete(oldest)
    }
  }

  function diskPathFor(hash: string): string {
    return join(cacheDir, `${hash}.mp3`)
  }

  function readL2(hash: string): Buffer | null {
    const file = diskPathFor(hash)
    if (!existsSync(file)) return null
    try {
      const buf = readFileSync(file)
      return buf.length > 0 ? buf : null
    } catch {
      return null
    }
  }

  function writeL2(hash: string, buf: Buffer) {
    try {
      mkdirSync(cacheDir, {recursive: true})
      writeFileSync(diskPathFor(hash), buf)
      pruneL2IfNeeded()
    } catch {
      // Fail-soft: kegagalan tulis disk cache tidak boleh menghambat TTS
    }
  }

  function pruneL2IfNeeded() {
    try {
      const entries = readdirSync(cacheDir)
        .filter(f => f.endsWith('.mp3'))
        .map(f => {
          const full = join(cacheDir, f)
          const st = statSync(full)
          return {full, size: st.size, mtimeMs: st.mtimeMs}
        })
      let total = entries.reduce((sum, e) => sum + e.size, 0)
      if (total <= MAX_DISK_CACHE_BYTES) return
      entries.sort((a, b) => a.mtimeMs - b.mtimeMs)
      for (const e of entries) {
        if (total <= MAX_DISK_CACHE_BYTES * 0.8) break
        rmSync(e.full, {force: true})
        total -= e.size
      }
    } catch {
      // Abaikan error pruning
    }
  }

  function buildCacheHash(
    providerId: string,
    voice: string,
    ratePct: number,
    pitchPct: number,
    style: string | undefined,
    text: string
  ): string {
    return createHash('sha256')
      .update(`${providerId}|${voice}|${ratePct}|${pitchPct}|${style ?? ''}|${text}`)
      .digest('hex')
      .slice(0, 32)
  }

  function resetBreaker() {
    const hasKey = Boolean(secrets.load())
    healthState = hasKey ? 'ready' : 'unconfigured'
    healthMessage = hasKey ? 'Azure AI Speech siap digunakan.' : 'API Key Azure belum dipasang.'
    breakerOpenUntil = 0
    consecutiveFailures = 0
  }

  function updateQuotaPolicy(patch: {monthlySoftCap?: number; autoFallback?: boolean}): TtsQuotaUsage {
    const usage = loadUsage()
    if (typeof patch.monthlySoftCap === 'number' && Number.isFinite(patch.monthlySoftCap) && patch.monthlySoftCap >= 0) {
      usage.monthlySoftCap = Math.min(10_000_000, Math.round(patch.monthlySoftCap))
    }
    if (typeof patch.autoFallback === 'boolean') {
      usage.autoFallback = patch.autoFallback
    }
    const saved = saveUsage(usage)
    if (healthState === 'quota_cap_reached' && (saved.monthlySoftCap === 0 || saved.charsUsedMonth < saved.monthlySoftCap)) {
      resetBreaker()
    }
    return saved
  }

  async function refreshVoices(signal: AbortSignal): Promise<AzureVoiceInfo[]> {
    const cfg = secrets.load()
    if (!cfg) {
      healthState = 'unconfigured'
      healthMessage = 'API Key Azure belum dipasang.'
      throw new AzureTtsError('not_configured', healthMessage)
    }
    const voices = await azureClient.listVoices(cfg, signal)
    if (voices.length > 0) saveCachedVoices(voices)
    resetBreaker()
    return voices
  }

  async function testAzureConnection(signal: AbortSignal): Promise<AzureTestResult> {
    const start = nowFn()
    const cfg = secrets.load()
    if (!cfg) {
      healthState = 'unconfigured'
      healthMessage = 'API Key Azure belum dipasang.'
      return {ok: false, voicesCount: 0, sampleBytes: 0, latencyMs: 0, error: healthMessage}
    }
    try {
      const voices = await azureClient.listVoices(cfg, signal)
      if (voices.length > 0) saveCachedVoices(voices)
      const sampleText = 'Halo, audio Azure siap dipakai siaran!'
      const sample = await azureClient.synthesize(cfg, {text: sampleText, voice: 'id-ID-ArdiNeural'}, signal)
      recordAzureChars(sampleText.length)
      lastTestedAt = nowFn()
      resetBreaker()
      return {
        ok: true,
        voicesCount: voices.length,
        sampleBytes: sample.length,
        latencyMs: Math.max(0, nowFn() - start)
      }
    } catch (err) {
      const msg = err instanceof AzureTtsError ? err.message : 'Gagal menghubungi layanan Azure AI Speech.'
      if (err instanceof AzureTtsError) {
        if (err.code === 'auth_error') healthState = 'auth_error'
        else if (err.code === 'quota_exceeded') healthState = 'quota_exceeded'
        else healthState = 'degraded'
      } else {
        healthState = 'degraded'
      }
      healthMessage = msg
      return {ok: false, voicesCount: 0, sampleBytes: 0, latencyMs: Math.max(0, nowFn() - start), error: msg}
    }
  }

  function cacheSalt(gameId: string, role: TtsRole, engine: ServerTtsEngine): string {
    const setting = profiles.resolveRoleSetting(gameId, role)
    return `${engine}:${setting.voice}:${setting.ratePct}:${setting.pitchPct}:${setting.style ?? ''}`
  }

  async function synthesize(
    text: string,
    role: TtsRole,
    signal: AbortSignal,
    context?: TtsSynthesizeContext
  ): Promise<Buffer> {
    const gameId = context?.gameId || 'warung-bakso'
    const engine: ServerTtsEngine = context?.engine ?? 'neural-edge'
    const resolved = profiles.resolveRoleSetting(gameId, role)
    const voice = context?.voice ?? resolved.voice
    const ratePct = context?.ratePct ?? resolved.ratePct
    const pitchPct = context?.pitchPct ?? resolved.pitchPct
    const style = context?.style ?? resolved.style

    const hits = (seenTextHits.get(text) ?? 0) + 1
    seenTextHits.set(text, hits)
    if (seenTextHits.size > 400) {
      const oldest = seenTextHits.keys().next().value
      if (oldest !== undefined) seenTextHits.delete(oldest)
    }
    const shouldDiskCache = Boolean(context?.cacheable) || hits >= 2

    if (engine === 'azure-tts') {
      const hash = buildCacheHash('azure', voice, ratePct, pitchPct, style, text)
      const hitL1 = l1Cache.get(hash)
      if (hitL1) {
        setL1(hash, hitL1)
        return hitL1
      }
      const hitL2 = readL2(hash)
      if (hitL2) {
        setL1(hash, hitL2)
        return hitL2
      }

      const cfg = secrets.load()
      const usage = loadUsage()
      const now = nowFn()
      const capReached = usage.monthlySoftCap > 0 && usage.charsUsedMonth + text.length > usage.monthlySoftCap
      const breakerBlocked = healthState === 'auth_error' || now < breakerOpenUntil

      if (!cfg) {
        healthState = 'unconfigured'
        healthMessage = 'API Key Azure belum dipasang — fallback otomatis ke Edge.'
      } else if (capReached && usage.autoFallback) {
        healthState = 'quota_cap_reached'
        healthMessage = `Batas aman F0 (${usage.monthlySoftCap.toLocaleString('id-ID')} kar) tercapai — fallback ke Edge.`
        report?.('[TTS] ' + healthMessage)
      } else if (!breakerBlocked) {
        try {
          const audio = await azureClient.synthesize(cfg, {text, voice, ratePct, pitchPct, style}, signal)
          recordAzureChars(text.length)
          consecutiveFailures = 0
          breakerOpenUntil = 0
          healthState = 'ready'
          healthMessage = 'Azure AI Speech aktif.'
          setL1(hash, audio)
          if (shouldDiskCache) writeL2(hash, audio)
          return audio
        } catch (err) {
          if (err instanceof AzureTtsError && err.code === 'auth_error') {
            healthState = 'auth_error'
            healthMessage = err.message
            report?.('[TTS] ' + err.message + ' Fallback ke Neural Edge.')
          } else if (err instanceof AzureTtsError && err.code === 'quota_exceeded') {
            healthState = 'quota_exceeded'
            healthMessage = err.message
            breakerOpenUntil = now + BREAKER_COOLDOWN_MS
            report?.('[TTS] ' + err.message + ' Fallback ke Neural Edge (90 dtk).')
          } else {
            consecutiveFailures += 1
            if (consecutiveFailures >= 3) {
              healthState = 'degraded'
              healthMessage = 'Koneksi Azure terganggu — sementara memakai Neural Edge.'
              breakerOpenUntil = now + BREAKER_COOLDOWN_MS
              report?.('[TTS] ' + healthMessage)
            }
          }
          if (!usage.autoFallback) throw err
        }
      }
    }

    // Jalur Neural Edge (pilihan langsung atau fallback aman dari Azure)
    const edgeHash = buildCacheHash('edge', voice, ratePct, pitchPct, undefined, text)
    const edgeL1 = l1Cache.get(edgeHash)
    if (edgeL1) {
      setL1(edgeHash, edgeL1)
      return edgeL1
    }
    const edgeBuf = await edgeProvider.synthesize(text, role, signal, {
      engine: 'neural-edge',
      gameId,
      voice,
      ratePct,
      pitchPct
    })
    setL1(edgeHash, edgeBuf)
    return edgeBuf
  }

  async function synthesizePreview(params: {
    gameId: string
    role: TtsRole
    engine: ServerTtsEngine
    text?: string
    signal?: AbortSignal
  }): Promise<Buffer> {
    const roleSpec = profiles.getRolesForGame(params.gameId).find(r => r.id === params.role)
    const sampleText = (params.text?.trim() || roleSpec?.sampleText || 'Halo, ini tes suara LivePlay!').slice(0, 120)
    const ac = new AbortController()
    const signal = params.signal ?? ac.signal
    return synthesize(sampleText, params.role, signal, {
      engine: params.engine,
      gameId: params.gameId,
      cacheable: true
    })
  }

  function getStatus(gameId: string): TtsAudioStatus {
    const pub = secrets.publicStatus()
    if (!pub.configured && healthState === 'ready') {
      healthState = 'unconfigured'
      healthMessage = 'API Key Azure belum dipasang (menggunakan Edge gratis).'
    }
    const remaining = Math.max(0, Math.ceil((breakerOpenUntil - nowFn()) / 1000))
    return {
      azure: pub,
      azureHealth: {
        state: healthState,
        message: healthMessage,
        cooldownRemainingSec: remaining,
        consecutiveFailures,
        ...(lastTestedAt ? {lastTestedAt} : {})
      },
      usage: loadUsage(),
      voices: getCachedVoices(),
      presets: VOICE_PRESETS,
      regions: AZURE_SPEECH_REGIONS,
      voiceConfig: profiles.getConfig(gameId),
      roles: profiles.getRolesForGame(gameId)
    }
  }

  return {
    id: 'tts-router',
    synthesize,
    cacheSalt,
    getStatus,
    getCachedVoices,
    updateQuotaPolicy,
    refreshVoices,
    testAzureConnection,
    synthesizePreview,
    resetBreaker
  }
}
