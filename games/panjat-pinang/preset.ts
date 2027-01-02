import {validateSessionControlConfig, type SessionControlConfig} from './session-control.ts'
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
export type PanjatOverflowCapMode = 'cap-1-wave' | 'no-overflow' | 'unlimited'
export type PanjatTtsEngine = 'neural-edge' | 'azure-tts' | 'browser'
export type PanjatAmbienceMode = 'auto' | 'calm' | 'storm' | 'off'
export type PanjatMcStyle = 'heboh' | 'santai' | 'kompor'

export type PanjatInteractionPreset = {
  mcEnabled?: boolean
  turnWarningTts?: boolean
  mcStyle?: PanjatMcStyle
  idleCallSec?: number
  queueCueCooldownSec?: number
  joinEnabled?: boolean
  joinCooldownSec?: number
}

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
  hypeOverflowCap?: PanjatOverflowCapMode
  giftPoints?: boolean
  turnLimitSec?: number
  oilScale?: number
  chatUpHeightM?: number
  chatDownHeightM?: number
  chatDownOilPct?: number
  likeBatchSize?: number
  likeSupporterBoostM?: number
  likeSelfBoostM?: number
  vipShieldSec?: number
  vipBubblesEnabled?: boolean
  autoCam?: boolean
  sessionBreak?: SessionControlConfig
  interaction?: PanjatInteractionPreset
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
  hypeOverflowCap?: PanjatOverflowCapMode
  giftPoints?: boolean
  turnLimitSec?: number
  oilScale?: number
  chatUpHeightM?: number
  chatDownHeightM?: number
  chatDownOilPct?: number
  likeBatchSize?: number
  likeSupporterBoostM?: number
  likeSelfBoostM?: number
  vipShieldSec?: number
  vipBubblesEnabled?: boolean
  autoCam?: boolean
  sessionBreak?: SessionControlConfig
  interaction?: PanjatInteractionPreset
  tts?: boolean
  ttsEngine?: PanjatTtsEngine
  sfxVolume?: number
  ambienceMode?: PanjatAmbienceMode
  ambienceVolume?: number
}

const VALID_DURATIONS = new Set([4, 30, 60, 120])
const VALID_AMBIENCE = new Set(['auto', 'calm', 'storm', 'off'])
const VALID_BOARD_STYLES = new Set<PanjatGiftBoardStyle>(['book-17an', 'ticker-compact', 'minimal-fyp'])
const VALID_OIL_SCALES = new Set([0.7, 1, 1.4])
const VALID_MC_STYLES = new Set<PanjatMcStyle>(['heboh', 'santai', 'kompor'])
const VALID_OVERFLOW_CAPS = new Set<PanjatOverflowCapMode>(['cap-1-wave', 'no-overflow', 'unlimited'])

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
  hypeOverflowCap: 'cap-1-wave',
  giftPoints: true,
  turnLimitSec: 60,
  oilScale: 1,
  chatUpHeightM: 0.65,
  chatDownHeightM: 0.45,
  chatDownOilPct: 5,
  likeBatchSize: 5,
  likeSupporterBoostM: 0.08,
  likeSelfBoostM: 0.15,
  vipShieldSec: 4,
  vipBubblesEnabled: true,
  autoCam: true,
  interaction: {mcEnabled: true, turnWarningTts: true, mcStyle: 'heboh', idleCallSec: 12, queueCueCooldownSec: 8, joinEnabled: true, joinCooldownSec: 10},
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
  'sessionDurationSec', 'autoKillLiveStudio', 'giftMode', 'giftBoardStyle', 'hypeOverflowCap', 'giftPoints',
  'turnLimitSec', 'oilScale', 'chatUpHeightM', 'chatDownHeightM', 'chatDownOilPct', 'likeBatchSize', 'likeSupporterBoostM', 'likeSelfBoostM', 'vipShieldSec', 'vipBubblesEnabled', 'autoCam', 'interaction', 'sessionBreak',
  'tts', 'ttsEngine', 'sfxVolume', 'ambienceMode', 'ambienceVolume'
])
const liveKeys = new Set([
  'durationMinutes', 'autoDemo', 'cooldown', 'sessionDurationSec', 'autoKillLiveStudio', 'giftMode', 'giftBoardStyle', 'hypeOverflowCap', 'giftPoints',
  'turnLimitSec', 'oilScale', 'chatUpHeightM', 'chatDownHeightM', 'chatDownOilPct', 'likeBatchSize', 'likeSupporterBoostM', 'likeSelfBoostM', 'vipShieldSec', 'vipBubblesEnabled', 'autoCam', 'interaction', 'sessionBreak',
  'tts', 'ttsEngine', 'sfxVolume', 'ambienceMode', 'ambienceVolume'
])

const validInteraction = (v: unknown): boolean => {
  if (v === undefined) return true
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false
  const i = v as PanjatInteractionPreset
  const ks = Object.keys(i)
  const okKeys = new Set(['mcEnabled', 'turnWarningTts', 'mcStyle', 'idleCallSec', 'queueCueCooldownSec', 'joinEnabled', 'joinCooldownSec'])
  return ks.every(k => okKeys.has(k)) &&
    (i.mcEnabled === undefined || typeof i.mcEnabled === 'boolean') &&
    (i.turnWarningTts === undefined || typeof i.turnWarningTts === 'boolean') &&
    (i.mcStyle === undefined || VALID_MC_STYLES.has(i.mcStyle)) &&
    (i.idleCallSec === undefined || (Number.isInteger(i.idleCallSec) && i.idleCallSec >= 6 && i.idleCallSec <= 60)) &&
    (i.queueCueCooldownSec === undefined || (Number.isInteger(i.queueCueCooldownSec) && i.queueCueCooldownSec >= 5 && i.queueCueCooldownSec <= 60)) &&
    (i.joinEnabled === undefined || typeof i.joinEnabled === 'boolean') &&
    (i.joinCooldownSec === undefined || (Number.isInteger(i.joinCooldownSec) && i.joinCooldownSec >= 3 && i.joinCooldownSec <= 60))
}

const validSessionBreak = (value: unknown): boolean => {
  if (value === undefined) return true
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  try { validateSessionControlConfig(value); return true } catch { return false }
}

const validRange = (v: unknown, min: number, max: number) =>
  v === undefined || (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max)

const validExtendedRules = (o: PanjatLiveRules) =>
  (o.turnLimitSec === undefined || (Number.isInteger(o.turnLimitSec) && o.turnLimitSec >= 30 && o.turnLimitSec <= 120)) &&
  (o.oilScale === undefined || (typeof o.oilScale === 'number' && VALID_OIL_SCALES.has(o.oilScale))) &&
  validRange(o.chatUpHeightM, 0.1, 3) &&
  validRange(o.chatDownHeightM, 0.05, 2.5) &&
  (o.chatDownOilPct === undefined || (Number.isInteger(o.chatDownOilPct) && o.chatDownOilPct >= 0 && o.chatDownOilPct <= 20)) &&
  (o.likeBatchSize === undefined || (Number.isInteger(o.likeBatchSize) && o.likeBatchSize >= 1 && o.likeBatchSize <= 25)) &&
  validRange(o.likeSupporterBoostM, 0.02, 1.5) &&
  validRange(o.likeSelfBoostM, 0.02, 2) &&
  (o.vipShieldSec === undefined || (Number.isInteger(o.vipShieldSec) && o.vipShieldSec >= 0 && o.vipShieldSec <= 10)) &&
  (o.vipBubblesEnabled === undefined || typeof o.vipBubblesEnabled === 'boolean') &&
  (o.autoCam === undefined || typeof o.autoCam === 'boolean') &&
  (o.hypeOverflowCap === undefined || VALID_OVERFLOW_CAPS.has(o.hypeOverflowCap)) &&
  validInteraction(o.interaction) && validSessionBreak(o.sessionBreak)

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
    validExtendedRules(p) &&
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
    validExtendedRules(r) &&
    validAudioFields(r)
}

export function mergePanjatLiveRules(preset: PanjatPreset, value: PanjatLiveRules): PanjatPreset {
  return {
    ...preset,
    ...(value.sessionBreak !== undefined ? {sessionBreak: value.sessionBreak} : {}),
    ...(value.durationMinutes !== undefined ? {durationMinutes: value.durationMinutes} : {}),
    ...(value.autoDemo !== undefined ? {autoDemo: value.autoDemo} : {}),
    ...(value.cooldown !== undefined ? {cooldown: value.cooldown} : {}),
    ...(value.sessionDurationSec !== undefined ? {sessionDurationSec: value.sessionDurationSec} : {}),
    ...(value.autoKillLiveStudio !== undefined ? {autoKillLiveStudio: value.autoKillLiveStudio} : {}),
    ...(value.giftMode !== undefined ? {giftMode: value.giftMode} : {}),
    ...(value.giftBoardStyle !== undefined ? {giftBoardStyle: value.giftBoardStyle} : {}),
    ...(value.hypeOverflowCap !== undefined ? {hypeOverflowCap: value.hypeOverflowCap} : {}),
    ...(value.giftPoints !== undefined ? {giftPoints: value.giftPoints} : {}),
    ...(value.turnLimitSec !== undefined ? {turnLimitSec: value.turnLimitSec} : {}),
    ...(value.oilScale !== undefined ? {oilScale: value.oilScale} : {}),
    ...(value.chatUpHeightM !== undefined ? {chatUpHeightM: value.chatUpHeightM} : {}),
    ...(value.chatDownHeightM !== undefined ? {chatDownHeightM: value.chatDownHeightM} : {}),
    ...(value.chatDownOilPct !== undefined ? {chatDownOilPct: value.chatDownOilPct} : {}),
    ...(value.likeBatchSize !== undefined ? {likeBatchSize: value.likeBatchSize} : {}),
    ...(value.likeSupporterBoostM !== undefined ? {likeSupporterBoostM: value.likeSupporterBoostM} : {}),
    ...(value.likeSelfBoostM !== undefined ? {likeSelfBoostM: value.likeSelfBoostM} : {}),
    ...(value.vipShieldSec !== undefined ? {vipShieldSec: value.vipShieldSec} : {}),
    ...(value.vipBubblesEnabled !== undefined ? {vipBubblesEnabled: value.vipBubblesEnabled} : {}),
    ...(value.autoCam !== undefined ? {autoCam: value.autoCam} : {}),
    ...(value.interaction !== undefined ? {interaction: {...preset.interaction, ...value.interaction}} : {}),
    ...(value.tts !== undefined ? {tts: value.tts} : {}),
    ...(value.ttsEngine !== undefined ? {ttsEngine: value.ttsEngine} : {}),
    ...(value.sfxVolume !== undefined ? {sfxVolume: value.sfxVolume} : {}),
    ...(value.ambienceMode !== undefined ? {ambienceMode: value.ambienceMode} : {}),
    ...(value.ambienceVolume !== undefined ? {ambienceVolume: value.ambienceVolume} : {})
  }
}
