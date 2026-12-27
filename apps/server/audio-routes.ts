import {randomUUID} from 'node:crypto'
import type {FastifyInstance} from 'fastify'
import type {AzureEndpointMode, AzureSecretStore} from './tts-secrets.ts'
import type {RoleVoiceSetting, VoiceProfileStore} from './tts-profiles.ts'
import type {createTtsRouter} from './tts-router.ts'
import type {ServerTtsEngine, TtsRole} from './tts.ts'

export type PreviewClipStore = {
  store(audio: Buffer): string
  get(id: string): Buffer | undefined
  clear(): void
}

export function createPreviewClipStore(maxClips = 16): PreviewClipStore {
  const map = new Map<string, Buffer>()
  return {
    store(audio: Buffer) {
      const id = randomUUID()
      map.set(id, audio)
      if (map.size > maxClips) {
        const oldest = map.keys().next().value
        if (oldest !== undefined) map.delete(oldest)
      }
      return id
    },
    get(id: string) {
      return map.get(id)
    },
    clear() {
      map.clear()
    }
  }
}

export type RegisterAudioRoutesOptions = {
  app: FastifyInstance
  secrets: AzureSecretStore
  profiles: VoiceProfileStore
  ttsRouter: ReturnType<typeof createTtsRouter>
  previewClips: PreviewClipStore
  getActiveGameId: () => string
  getActiveTtsEngine: () => ServerTtsEngine
  onAzureKeyDeleted: () => void
  report?: (line: string) => void
}

const VALID_ROLES = new Set<string>(['chef', 'customer'])

export function registerAudioRoutes(opts: RegisterAudioRoutesOptions): void {
  const {app, secrets, profiles, ttsRouter, previewClips, getActiveGameId, getActiveTtsEngine, onAzureKeyDeleted, report} = opts

  app.post('/api/audio/tts/status', async () => ({
    result: 'accepted',
    ttsAudio: ttsRouter.getStatus(getActiveGameId())
  }))

  app.post<{
    Body: {
      apiKey?: unknown
      region?: unknown
      endpointMode?: unknown
      customEndpoint?: unknown
      monthlySoftCap?: unknown
      autoFallback?: unknown
    }
  }>('/api/audio/azure/config', async (req, reply) => {
    const body = req.body ?? {}
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return reply.code(400).send({result: 'invalid'})
    }
    const hasSecretChange =
      body.apiKey !== undefined ||
      body.region !== undefined ||
      body.endpointMode !== undefined ||
      body.customEndpoint !== undefined
    if (hasSecretChange) {
      try {
        secrets.save({
          ...(typeof body.apiKey === 'string' && body.apiKey.trim() ? {apiKey: body.apiKey} : {}),
          ...(typeof body.region === 'string' ? {region: body.region} : {}),
          ...(body.endpointMode === 'regional' || body.endpointMode === 'custom'
            ? {endpointMode: body.endpointMode as AzureEndpointMode}
            : {}),
          ...(typeof body.customEndpoint === 'string' ? {customEndpoint: body.customEndpoint} : {})
        })
        ttsRouter.resetBreaker()
        report?.('[Audio] Konfigurasi Azure AI Speech tersimpan terenkripsi secara lokal')
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Konfigurasi Azure tidak valid'
        return reply.code(400).send({result: 'invalid', message})
      }
    }
    if (body.monthlySoftCap !== undefined || body.autoFallback !== undefined) {
      ttsRouter.updateQuotaPolicy({
        ...(typeof body.monthlySoftCap === 'number' ? {monthlySoftCap: body.monthlySoftCap} : {}),
        ...(typeof body.autoFallback === 'boolean' ? {autoFallback: body.autoFallback} : {})
      })
    }
    return {
      result: 'accepted',
      ttsAudio: ttsRouter.getStatus(getActiveGameId())
    }
  })

  app.post('/api/audio/azure/test', async () => {
    const ac = new AbortController()
    const timer = setTimeout(() => ac.abort(), 12000)
    if (typeof timer === 'object' && 'unref' in timer) timer.unref()
    try {
      const test = await ttsRouter.testAzureConnection(ac.signal)
      report?.(
        test.ok
          ? `[Audio] Tes Azure OK (${test.voicesCount} suara Bahasa Indonesia, ${test.latencyMs} ms)`
          : `[Audio] Tes Azure gagal: ${test.error ?? 'tidak diketahui'}`
      )
      return {
        result: 'accepted',
        test,
        ttsAudio: ttsRouter.getStatus(getActiveGameId())
      }
    } finally {
      clearTimeout(timer)
    }
  })

  app.post('/api/audio/azure/voices', async (_req, reply) => {
    const ac = new AbortController()
    const timer = setTimeout(() => ac.abort(), 12000)
    if (typeof timer === 'object' && 'unref' in timer) timer.unref()
    try {
      const voices = await ttsRouter.refreshVoices(ac.signal)
      return {
        result: 'accepted',
        voicesCount: voices.length,
        ttsAudio: ttsRouter.getStatus(getActiveGameId())
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal memuat daftar suara Azure'
      return reply.code(400).send({result: 'invalid', message, ttsAudio: ttsRouter.getStatus(getActiveGameId())})
    } finally {
      clearTimeout(timer)
    }
  })

  app.post('/api/audio/azure/delete-key', async () => {
    secrets.clear()
    ttsRouter.resetBreaker()
    onAzureKeyDeleted()
    report?.('[Audio] API Key Azure lokal dihapus — engine dialihkan aman ke Neural Edge')
    return {
      result: 'accepted',
      ttsAudio: ttsRouter.getStatus(getActiveGameId())
    }
  })

  app.post<{
    Body: {
      gameId?: unknown
      selectionMode?: unknown
      presetId?: unknown
      applyPreset?: unknown
      roles?: unknown
    }
  }>('/api/audio/voice-config', async (req, reply) => {
    const body = req.body ?? {}
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return reply.code(400).send({result: 'invalid'})
    }
    const targetGameId = typeof body.gameId === 'string' && body.gameId.trim() ? body.gameId.trim() : getActiveGameId()
    if (body.applyPreset === true && typeof body.presetId === 'string') {
      profiles.applyPreset(targetGameId, body.presetId, ttsRouter.getCachedVoices())
    }
    const patch: {
      selectionMode?: 'manual' | 'random-per-session'
      presetId?: string
      roles?: Record<string, RoleVoiceSetting>
    } = {}
    if (body.selectionMode === 'manual' || body.selectionMode === 'random-per-session') {
      patch.selectionMode = body.selectionMode
    }
    if (body.applyPreset !== true && typeof body.presetId === 'string') {
      patch.presetId = body.presetId
    }
    if (body.roles && typeof body.roles === 'object' && !Array.isArray(body.roles)) {
      patch.roles = body.roles as Record<string, RoleVoiceSetting>
    }
    if (Object.keys(patch).length > 0) {
      profiles.saveConfig(targetGameId, patch)
    }
    return {
      result: 'accepted',
      ttsAudio: ttsRouter.getStatus(targetGameId)
    }
  })

  app.post<{Body: {gameId?: unknown; engine?: unknown}}>('/api/audio/voice-randomize', async req => {
    const body = req.body ?? {}
    const targetGameId = typeof body.gameId === 'string' && body.gameId.trim() ? body.gameId.trim() : getActiveGameId()
    const engine: ServerTtsEngine =
      body.engine === 'azure-tts' || body.engine === 'neural-edge' ? body.engine : getActiveTtsEngine()
    profiles.randomizeRoles(targetGameId, ttsRouter.getCachedVoices(), engine)
    return {
      result: 'accepted',
      ttsAudio: ttsRouter.getStatus(targetGameId)
    }
  })

  app.post<{
    Body: {gameId?: unknown; role?: unknown; duet?: unknown; engine?: unknown; text?: unknown}
  }>('/api/audio/tts/preview', async (req, reply) => {
    const body = req.body ?? {}
    const targetGameId = typeof body.gameId === 'string' && body.gameId.trim() ? body.gameId.trim() : getActiveGameId()
    const engine: ServerTtsEngine =
      body.engine === 'azure-tts' || body.engine === 'neural-edge' ? body.engine : getActiveTtsEngine()
    const rolesSpec = profiles.getRolesForGame(targetGameId)
    const wantedRoles = body.duet === true
      ? rolesSpec
      : [rolesSpec.find(r => r.id === body.role) ?? rolesSpec[0]]
    const customText = typeof body.text === 'string' && body.text.trim() ? body.text.trim().slice(0, 120) : undefined
    const ac = new AbortController()
    const timer = setTimeout(() => ac.abort(), 15000)
    if (typeof timer === 'object' && 'unref' in timer) timer.unref()
    try {
      const clips: {id: string; url: string; role: string; label: string; text: string}[] = []
      for (const spec of wantedRoles) {
        const ttsRole: TtsRole = VALID_ROLES.has(spec.id) ? (spec.id as TtsRole) : 'chef'
        const text = body.duet === true ? spec.sampleText : customText ?? spec.sampleText
        const audio = await ttsRouter.synthesizePreview({
          gameId: targetGameId,
          role: ttsRole,
          engine,
          text,
          signal: ac.signal
        })
        const id = previewClips.store(audio)
        clips.push({id, url: `/tts/${id}.mp3`, role: spec.id, label: spec.label, text})
      }
      return {result: 'accepted', clips, ttsAudio: ttsRouter.getStatus(targetGameId)}
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal membuat pratinjau audio TTS'
      return reply.code(502).send({result: 'error', message})
    } finally {
      clearTimeout(timer)
    }
  })
}
