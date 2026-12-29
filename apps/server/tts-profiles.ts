import type {DatabaseSync} from 'node:sqlite'
import type {GameRegistry, GameTtsRoleSpec} from '../../games/registry.ts'
import {clampPct, DEFAULT_AZURE_VOICES_FALLBACK, isValidVoiceName, type AzureVoiceInfo} from './tts-azure.ts'
import type {ServerTtsEngine} from './tts.ts'

export type VoiceSelectionMode = 'manual' | 'random-per-session'

export type RoleVoiceSetting = {
  voice: string
  ratePct: number
  pitchPct: number
  style?: string
}

export type GameVoiceConfig = {
  selectionMode: VoiceSelectionMode
  presetId: string
  roles: Record<string, RoleVoiceSetting>
  lastRandomSignature?: string
}

export type VoicePresetSpec = {
  id: string
  label: string
  description: string
  primary: RoleVoiceSetting
  secondary: RoleVoiceSetting
}

export const VOICE_PRESETS: readonly VoicePresetSpec[] = [
  {
    id: 'mc-17an-ngebut',
    label: '🎙️ Komentator 17-an Ngebut',
    description: 'Super cepat (+22%), enerjik & responsif untuk lomba live',
    primary: {voice: 'id-ID-ArdiNeural', ratePct: 22, pitchPct: 5},
    secondary: {voice: 'id-ID-GadisNeural', ratePct: 18, pitchPct: 6}
  },
  {
    id: 'heboh-sultan',
    label: '🔥 Heboh Sultan',
    description: 'Cepat, cerah, antusias & penuh sanjungan',
    primary: {voice: 'id-ID-ArdiNeural', ratePct: 10, pitchPct: 4},
    secondary: {voice: 'id-ID-GadisNeural', ratePct: 8, pitchPct: 6}
  },
  {
    id: 'tongkrongan-komedi',
    label: '😂 Tongkrongan Kocak',
    description: 'Koki santai ngebas + warga cerewet lincah',
    primary: {voice: 'id-ID-ArdiNeural', ratePct: 4, pitchPct: -3},
    secondary: {voice: 'id-ID-GadisNeural', ratePct: 12, pitchPct: 8}
  },
  {
    id: 'sultan-elegan',
    label: '👑 Sultan Elegan (Multilingual)',
    description: 'Berwibawa & modern (butuh katalog Azure Multilingual)',
    primary: {voice: 'en-US-AndrewMultilingualNeural', ratePct: 3, pitchPct: 0},
    secondary: {voice: 'en-US-AvaMultilingualNeural', ratePct: 4, pitchPct: 2}
  },
  {
    id: 'ceria-fyp',
    label: '⚡ Ceria FYP (Multilingual)',
    description: 'Energi tinggi & ekspresif buat pancing FYP',
    primary: {voice: 'en-US-BrianMultilingualNeural', ratePct: 8, pitchPct: 3},
    secondary: {voice: 'en-US-EmmaMultilingualNeural', ratePct: 8, pitchPct: 4}
  },
  {
    id: 'warung-adem',
    label: '🌙 Warung Malam Adem',
    description: 'Lembut, hangat, nyaman didengar sesi lama',
    primary: {voice: 'id-ID-ArdiNeural', ratePct: -4, pitchPct: -2},
    secondary: {voice: 'id-ID-GadisNeural', ratePct: -3, pitchPct: 0}
  }
]

const FALLBACK_ROLES: readonly GameTtsRoleSpec[] = [
  {
    id: 'chef',
    label: 'Suara 1 · Utama',
    description: 'Suara utama siaran',
    defaultVoice: 'id-ID-ArdiNeural',
    preferredGender: 'Male',
    sampleText: 'Halo semuanya, selamat datang di siaran interaktif!'
  },
  {
    id: 'customer',
    label: 'Suara 2 · Pendamping',
    description: 'Suara interaksi kedua',
    defaultVoice: 'id-ID-GadisNeural',
    preferredGender: 'Female',
    sampleText: 'Seru banget acaranya, yuk ramaikan bareng-bareng!'
  }
]

const RANDOM_PROSODY_CHOICES = [
  {ratePct: 0, pitchPct: 0},
  {ratePct: 6, pitchPct: 3},
  {ratePct: 10, pitchPct: 4},
  {ratePct: 4, pitchPct: -3},
  {ratePct: -4, pitchPct: -2},
  {ratePct: 8, pitchPct: 6},
  {ratePct: 12, pitchPct: 2}
] as const

function sanitizeRoleSetting(raw: unknown, fallbackVoice: string): RoleVoiceSetting {
  if (!raw || typeof raw !== 'object') {
    return {voice: fallbackVoice, ratePct: 0, pitchPct: 0}
  }
  const r = raw as Partial<RoleVoiceSetting>
  const voice = typeof r.voice === 'string' && isValidVoiceName(r.voice) ? r.voice.trim() : fallbackVoice
  const ratePct = clampPct(r.ratePct, -25, 45)
  const pitchPct = clampPct(r.pitchPct, -20, 20)
  const style = typeof r.style === 'string' && /^[a-z-]{2,32}$/.test(r.style.trim()) ? r.style.trim() : undefined
  return {voice, ratePct, pitchPct, ...(style ? {style} : {})}
}

function signatureOf(roles: Record<string, RoleVoiceSetting>): string {
  return Object.keys(roles)
    .sort()
    .map(k => {
      const s = roles[k]
      return `${k}:${s.voice}:${s.ratePct}:${s.pitchPct}:${s.style ?? ''}`
    })
    .join('|')
}

export type VoiceProfileStore = {
  getRolesForGame(gameId: string): readonly GameTtsRoleSpec[]
  getConfig(gameId: string): GameVoiceConfig
  saveConfig(gameId: string, patch: Partial<GameVoiceConfig>): GameVoiceConfig
  applyPreset(gameId: string, presetId: string, availableVoices?: readonly AzureVoiceInfo[]): GameVoiceConfig
  randomizeRoles(
    gameId: string,
    availableVoices: readonly AzureVoiceInfo[],
    engine: ServerTtsEngine
  ): GameVoiceConfig
  onNewSessionStart(
    gameId: string,
    availableVoices: readonly AzureVoiceInfo[],
    engine: ServerTtsEngine
  ): GameVoiceConfig | null
  resolveRoleSetting(gameId: string, roleId: string): RoleVoiceSetting
}

export function createVoiceProfileStore(
  db: DatabaseSync,
  registry: GameRegistry,
  randomFn: () => number = Math.random
): VoiceProfileStore {
  const storageKey = (gameId: string) => `${gameId}/tts-voice-v1`

  function getRolesForGame(gameId: string): readonly GameTtsRoleSpec[] {
    const entry = registry.getGame(gameId)
    return entry?.ttsRoles && entry.ttsRoles.length > 0 ? entry.ttsRoles : FALLBACK_ROLES
  }

  function defaultConfigFor(gameId: string): GameVoiceConfig {
    const specs = getRolesForGame(gameId)
    const roles: Record<string, RoleVoiceSetting> = {}
    for (const spec of specs) {
      roles[spec.id] = {voice: spec.defaultVoice, ratePct: 0, pitchPct: 0}
    }
    return {
      selectionMode: 'manual',
      presetId: 'heboh-sultan',
      roles
    }
  }

  function persist(gameId: string, config: GameVoiceConfig): GameVoiceConfig {
    db.prepare('INSERT OR REPLACE INTO presets VALUES(?,?)').run(storageKey(gameId), JSON.stringify(config))
    return config
  }

  function getConfig(gameId: string): GameVoiceConfig {
    const specs = getRolesForGame(gameId)
    const fallback = defaultConfigFor(gameId)
    const row = db.prepare('SELECT config FROM presets WHERE game=?').get(storageKey(gameId))
    if (!row) return fallback
    try {
      const parsed = JSON.parse(String(row.config)) as Partial<GameVoiceConfig>
      const selectionMode: VoiceSelectionMode =
        parsed.selectionMode === 'random-per-session' ? 'random-per-session' : 'manual'
      const presetId = typeof parsed.presetId === 'string' && parsed.presetId.trim()
        ? parsed.presetId.trim().slice(0, 48)
        : 'heboh-sultan'
      const rawRoles = parsed.roles && typeof parsed.roles === 'object' ? parsed.roles : {}
      const roles: Record<string, RoleVoiceSetting> = {}
      for (const spec of specs) {
        roles[spec.id] = sanitizeRoleSetting(rawRoles[spec.id], spec.defaultVoice)
      }
      const lastRandomSignature = typeof parsed.lastRandomSignature === 'string'
        ? parsed.lastRandomSignature
        : undefined
      return {
        selectionMode,
        presetId,
        roles,
        ...(lastRandomSignature ? {lastRandomSignature} : {})
      }
    } catch {
      return fallback
    }
  }

  function saveConfig(gameId: string, patch: Partial<GameVoiceConfig>): GameVoiceConfig {
    const specs = getRolesForGame(gameId)
    const current = getConfig(gameId)
    const selectionMode: VoiceSelectionMode = patch.selectionMode === 'random-per-session'
      ? 'random-per-session'
      : patch.selectionMode === 'manual'
        ? 'manual'
        : current.selectionMode
    const presetId = typeof patch.presetId === 'string' && patch.presetId.trim()
      ? patch.presetId.trim().slice(0, 48)
      : current.presetId
    const roles: Record<string, RoleVoiceSetting> = {}
    for (const spec of specs) {
      const incoming = patch.roles?.[spec.id]
      roles[spec.id] = incoming !== undefined
        ? sanitizeRoleSetting(incoming, spec.defaultVoice)
        : current.roles[spec.id] ?? {voice: spec.defaultVoice, ratePct: 0, pitchPct: 0}
    }
    const lastRandomSignature = patch.lastRandomSignature ?? current.lastRandomSignature
    const next: GameVoiceConfig = {
      selectionMode,
      presetId,
      roles,
      ...(lastRandomSignature ? {lastRandomSignature} : {})
    }
    return persist(gameId, next)
  }

  function applyPreset(
    gameId: string,
    presetId: string,
    availableVoices: readonly AzureVoiceInfo[] = DEFAULT_AZURE_VOICES_FALLBACK
  ): GameVoiceConfig {
    const preset = VOICE_PRESETS.find(p => p.id === presetId)
    if (!preset) return getConfig(gameId)
    const specs = getRolesForGame(gameId)
    const availSet = new Set(availableVoices.map(v => v.shortName))
    const roles: Record<string, RoleVoiceSetting> = {}
    specs.forEach((spec, idx) => {
      const base = idx === 0 ? preset.primary : preset.secondary
      const voice = availSet.size > 0 && !availSet.has(base.voice) ? spec.defaultVoice : base.voice
      roles[spec.id] = {voice, ratePct: base.ratePct, pitchPct: base.pitchPct}
    })
    return saveConfig(gameId, {presetId: preset.id, roles})
  }

  function pickOne<T>(items: readonly T[]): T {
    const idx = Math.floor(Math.max(0, Math.min(0.999999, randomFn())) * items.length)
    return items[idx]
  }

  function randomizeRoles(
    gameId: string,
    availableVoices: readonly AzureVoiceInfo[],
    engine: ServerTtsEngine
  ): GameVoiceConfig {
    const specs = getRolesForGame(gameId)
    const current = getConfig(gameId)
    const prevSig = current.lastRandomSignature ?? signatureOf(current.roles)
    const pool = engine === 'azure-tts' && availableVoices.length > 0
      ? availableVoices
      : DEFAULT_AZURE_VOICES_FALLBACK

    let bestRoles: Record<string, RoleVoiceSetting> = {}
    let bestSig = ''

    for (let attempt = 0; attempt < 8; attempt++) {
      const usedVoices = new Set<string>()
      const candidate: Record<string, RoleVoiceSetting> = {}
      for (const spec of specs) {
        const genderMatches = spec.preferredGender && spec.preferredGender !== 'Any'
          ? pool.filter(v => v.gender === spec.preferredGender && !usedVoices.has(v.shortName))
          : []
        const unused = pool.filter(v => !usedVoices.has(v.shortName))
        const choices = genderMatches.length > 0 ? genderMatches : unused.length > 0 ? unused : pool
        const pickedVoice = choices.length > 0 ? pickOne(choices).shortName : spec.defaultVoice
        usedVoices.add(pickedVoice)
        const prosody = pickOne(RANDOM_PROSODY_CHOICES)
        candidate[spec.id] = {
          voice: pickedVoice,
          ratePct: prosody.ratePct,
          pitchPct: prosody.pitchPct
        }
      }
      const sig = signatureOf(candidate)
      bestRoles = candidate
      bestSig = sig
      if (sig !== prevSig) break
    }

    // Jika tetap identik (mis. katalog kecil 2 voice), geser ratePct +4% agar tetap segar
    if (bestSig === prevSig && specs.length > 0) {
      const firstId = specs[0].id
      const cur = bestRoles[firstId]
      const nextRate = cur.ratePct >= 10 ? cur.ratePct - 6 : cur.ratePct + 4
      bestRoles[firstId] = {...cur, ratePct: nextRate}
      bestSig = signatureOf(bestRoles)
    }

    return saveConfig(gameId, {
      presetId: 'random',
      roles: bestRoles,
      lastRandomSignature: bestSig
    })
  }

  function onNewSessionStart(
    gameId: string,
    availableVoices: readonly AzureVoiceInfo[],
    engine: ServerTtsEngine
  ): GameVoiceConfig | null {
    const current = getConfig(gameId)
    if (current.selectionMode !== 'random-per-session') return null
    return randomizeRoles(gameId, availableVoices, engine)
  }

  function resolveRoleSetting(gameId: string, roleId: string): RoleVoiceSetting {
    const cfg = getConfig(gameId)
    if (cfg.roles[roleId]) return cfg.roles[roleId]
    const spec = getRolesForGame(gameId).find(r => r.id === roleId)
    return {
      voice: spec?.defaultVoice ?? (roleId === 'customer' ? 'id-ID-GadisNeural' : 'id-ID-ArdiNeural'),
      ratePct: 0,
      pitchPct: 0
    }
  }

  return {
    getRolesForGame,
    getConfig,
    saveConfig,
    applyPreset,
    randomizeRoles,
    onNewSessionStart,
    resolveRoleSetting
  }
}
