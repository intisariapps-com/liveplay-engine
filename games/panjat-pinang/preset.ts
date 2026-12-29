import type {PanjatMacroPhaseId, PanjatTimeOfDay} from '../../packages/client/panjat-pinang.ts'

export type PanjatPhaseSpec = {
  id: PanjatMacroPhaseId
  label: string
  sharePct: number
  timeOfDay: PanjatTimeOfDay
  baseOilPct: number
  cliffhangerSec: number
  scoreMultiplier: 1 | 2
}

export type LiveSessionConfig = {
  presetName: string
  totalDurationMinutes: number
  waveLoopEnabled: boolean
  waveDurationMinutes: number
  closingDurationsSec: {failSplash: number; winSummit: number; handover: number}
  phases: readonly PanjatPhaseSpec[]
}

export type PanjatGiftMode = 'v2-hype' | 'v1-legacy'
export type PanjatGiftBoardStyle = 'book-17an' | 'ticker-compact' | 'minimal-fyp'
export type PanjatTtsEngine = 'neural-edge' | 'azure-tts' | 'browser'
export type PanjatAmbienceMode = 'auto' | 'calm' | 'storm' | 'off'

export type PanjatPreset = {
  quality: 'low' | 'medium' | 'high'
  blocked: string
  giftId: string
  durationMinutes: number
  autoDemo: boolean
  cooldown: number
  sessionDurationSec?: number
  autoKillLiveStudio?: boolean
  giftMode?: PanjatGiftMode
  giftBoardStyle?: PanjatGiftBoardStyle
  giftPoints?: boolean
  tts?: boolean
  ttsEngine?: PanjatTtsEngine
  sfxVolume?: number
  ambienceMode?: PanjatAmbienceMode
  ambienceVolume?: number
}

export type PanjatLiveRules = {
  durationMinutes?: number
  autoDemo?: boolean
  cooldown?: number
  sessionDurationSec?: number
  autoKillLiveStudio?: boolean
  giftMode?: PanjatGiftMode
  giftBoardStyle?: PanjatGiftBoardStyle
  giftPoints?: boolean
  tts?: boolean
  ttsEngine?: PanjatTtsEngine
  sfxVolume?: number
  ambienceMode?: PanjatAmbienceMode
  ambienceVolume?: number
}

const VALID_DURATIONS = new Set([4, 30, 60, 120])
const VALID_AMBIENCE = new Set(['auto', 'calm', 'storm', 'off'])
const VALID_BOARD_STYLES = new Set<PanjatGiftBoardStyle>(['book-17an', 'ticker-compact', 'minimal-fyp'])

export const panjatDefaults: PanjatPreset = {
  quality: 'medium',
  blocked: '',
  giftId: '',
  durationMinutes: 60,
  autoDemo: false,
  cooldown: 0,
  sessionDurationSec: 0,
  autoKillLiveStudio: false,
  giftMode: 'v2-hype',
  giftBoardStyle: 'book-17an',
  giftPoints: true,
  tts: true,
  ttsEngine: 'neural-edge',
  sfxVolume: 80,
  ambienceMode: 'auto',
  ambienceVolume: 45
}

export function buildSessionConfig(totalMinutes: number): LiveSessionConfig {
  const safeMinutes = VALID_DURATIONS.has(totalMinutes) ? totalMinutes : 60
  return {
    presetName: `Live_${safeMinutes}_Menit`,
    totalDurationMinutes: safeMinutes,
    waveLoopEnabled: safeMinutes >= 90,
    waveDurationMinutes: safeMinutes >= 90 ? 60 : safeMinutes,
    closingDurationsSec: {failSplash: 4.0, winSummit: 5.0, handover: 2.0},
    phases: [
      {id: 'warmup', label: 'Fase 1 · Pemanasan FYP', sharePct: 15, timeOfDay: 'day', baseOilPct: 15, cliffhangerSec: 2.5, scoreMultiplier: 1},
      {id: 'rivalry', label: 'Fase 2 · Perang Kubu', sharePct: 35, timeOfDay: 'sunset', baseOilPct: 35, cliffhangerSec: 2.2, scoreMultiplier: 1},
      {id: 'chaos', label: 'Fase 3 · Chaos Badai', sharePct: 35, timeOfDay: 'night', baseOilPct: 55, cliffhangerSec: 1.8, scoreMultiplier: 2},
      {id: 'final_push', label: 'Fase 4 · Final Push MVP', sharePct: 15, timeOfDay: 'night', baseOilPct: 40, cliffhangerSec: 2.0, scoreMultiplier: 2}
    ]
  }
}

const presetKeys = new Set([
  'quality', 'blocked', 'giftId', 'durationMinutes', 'autoDemo', 'cooldown',
  'sessionDurationSec', 'autoKillLiveStudio', 'giftMode', 'giftBoardStyle', 'giftPoints',
  'tts', 'ttsEngine', 'sfxVolume', 'ambienceMode', 'ambienceVolume'
])
const liveKeys = new Set([
  'durationMinutes', 'autoDemo', 'cooldown', 'sessionDurationSec', 'autoKillLiveStudio', 'giftMode', 'giftBoardStyle', 'giftPoints',
  'tts', 'ttsEngine', 'sfxVolume', 'ambienceMode', 'ambienceVolume'
])

const validAudioFields = (o: PanjatLiveRules) =>
  (o.tts === undefined || typeof o.tts === 'boolean') &&
  (o.ttsEngine === undefined || o.ttsEngine === 'neural-edge' || o.ttsEngine === 'azure-tts' || o.ttsEngine === 'browser') &&
  (o.sfxVolume === undefined || (Number.isInteger(o.sfxVolume) && o.sfxVolume >= 0 && o.sfxVolume <= 100)) &&
  (o.ambienceMode === undefined || VALID_AMBIENCE.has(o.ambienceMode)) &&
  (o.ambienceVolume === undefined || (Number.isInteger(o.ambienceVolume) && o.ambienceVolume >= 0 && o.ambienceVolume <= 100))

export function isPanjatPreset(input: unknown): input is PanjatPreset {
  const p = input as PanjatPreset
  if (!p || typeof p !== 'object' || Array.isArray(p)) return false
  const keys = Object.keys(p)
  return keys.length >= 3 && keys.every(k => presetKeys.has(k)) &&
    ['low', 'medium', 'high'].includes(p.quality) &&
    typeof p.blocked === 'string' && p.blocked.length <= 500 &&
    typeof p.giftId === 'string' && p.giftId.length <= 64 &&
    VALID_DURATIONS.has(p.durationMinutes) &&
    typeof p.autoDemo === 'boolean' &&
    Number.isInteger(p.cooldown) && p.cooldown >= 0 && p.cooldown <= 120 &&
    (p.sessionDurationSec === undefined || (Number.isInteger(p.sessionDurationSec) && p.sessionDurationSec >= 0 && p.sessionDurationSec <= 43200)) &&
    (p.autoKillLiveStudio === undefined || typeof p.autoKillLiveStudio === 'boolean') &&
    (p.giftMode === undefined || p.giftMode === 'v2-hype' || p.giftMode === 'v1-legacy') &&
    (p.giftBoardStyle === undefined || VALID_BOARD_STYLES.has(p.giftBoardStyle)) &&
    (p.giftPoints === undefined || typeof p.giftPoints === 'boolean') &&
    validAudioFields(p)
}

export function isPanjatLiveRules(input: unknown): input is PanjatLiveRules {
  const r = input as PanjatLiveRules
  if (!r || typeof r !== 'object' || Array.isArray(r)) return false
  const keys = Object.keys(r)
  return keys.length >= 1 && keys.every(k => liveKeys.has(k)) &&
    (r.durationMinutes === undefined || VALID_DURATIONS.has(r.durationMinutes)) &&
    (r.autoDemo === undefined || typeof r.autoDemo === 'boolean') &&
    (r.cooldown === undefined || (Number.isInteger(r.cooldown) && r.cooldown >= 0 && r.cooldown <= 120)) &&
    (r.sessionDurationSec === undefined || (Number.isInteger(r.sessionDurationSec) && r.sessionDurationSec >= 0 && r.sessionDurationSec <= 43200)) &&
    (r.autoKillLiveStudio === undefined || typeof r.autoKillLiveStudio === 'boolean') &&
    (r.giftMode === undefined || r.giftMode === 'v2-hype' || r.giftMode === 'v1-legacy') &&
    (r.giftBoardStyle === undefined || VALID_BOARD_STYLES.has(r.giftBoardStyle)) &&
    (r.giftPoints === undefined || typeof r.giftPoints === 'boolean') &&
    validAudioFields(r)
}
