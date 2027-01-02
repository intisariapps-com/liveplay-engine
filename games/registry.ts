import {defaultMix, type Mix} from './warung-bakso/ambience.ts'
import {restaurant} from './warung-bakso/play.ts'
import {defaults, isLiveRules, isPreset, type LiveRules, type Preset} from './warung-bakso/preset.ts'
import {panjatPinang} from './panjat-pinang/play.ts'
import {panjatDefaults, isPanjatLiveRules, isPanjatPreset, type PanjatLiveRules, type PanjatPreset} from './panjat-pinang/preset.ts'
import type {GamePlugin} from '../packages/game-sdk/index.ts'
import type {DialogueStore} from './warung-bakso/dialogue-store.ts'
import type {ViewerStore} from './warung-bakso/viewer-store.ts'

export type ExplainReason = 'blocked' | 'other' | 'cooldown'
export type ExplainFn = (reason: ExplainReason) => void

export type GameTtsRoleSpec = {
  id: string
  label: string
  description: string
  defaultVoice: string
  preferredGender?: 'Male' | 'Female' | 'Any'
  sampleText: string
}

export type GameDashboardCapabilities = {
  closedLabel?: string
  cameraModes?: boolean
  coreLimitField?: boolean
}

export type RegisteredGame<TPreset = unknown, TState = unknown> = {
  gameId: string
  title: string
  version?: string
  role?: 'game' | 'hub'
  ttsRoles?: readonly GameTtsRoleSpec[]
  capabilities?: GameDashboardCapabilities
  defaultPreset: TPreset
  isPreset(value: unknown): value is TPreset
  isLiveRules(value: unknown): boolean
  mergeLiveRules?(preset: TPreset, rules: unknown): TPreset
  create(preset: TPreset, explain?: ExplainFn, mix?: Mix, mode?: 'simulator'|'tikfinity', dialogueStore?: DialogueStore, viewerStore?: ViewerStore): GamePlugin<TState>
}

export type GameSummary = {
  gameId: string
  title: string
  version?: string
  role?: 'game' | 'hub'
  ttsRoles?: readonly GameTtsRoleSpec[]
  capabilities?: GameDashboardCapabilities
}

export type GameRegistry = {
  getGame(gameId: string): RegisteredGame | undefined
  listGames(): GameSummary[]
  has(gameId: string): boolean
}

export const DEFAULT_GAME_ID = 'warung-bakso'

export function isValidGameId(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 48 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
}

export function createGameRegistry(entries: readonly RegisteredGame<any, any>[]): GameRegistry {
  const map = new Map<string, RegisteredGame>()
  for (const entry of entries) {
    if (!isValidGameId(entry.gameId)) {
      throw new Error(`Invalid gameId "${String(entry.gameId)}"`)
    }
    if (map.has(entry.gameId)) {
      throw new Error(`Duplicate gameId "${entry.gameId}"`)
    }
    map.set(entry.gameId, entry as RegisteredGame)
  }
  return {
    getGame(gameId: string) {
      return map.get(gameId)
    },
    listGames() {
      return Array.from(map.values(), ({gameId, title, version, ttsRoles, capabilities}) => ({
        gameId,
        title,
        ...(version ? {version} : {}),
        ...(ttsRoles && ttsRoles.length > 0 ? {ttsRoles} : {}),
        ...(capabilities ? {capabilities} : {})
      }))
    },
    has(gameId: string) {
      return map.has(gameId)
    }
  }
}

const WARUNG_TTS_ROLES: readonly GameTtsRoleSpec[] = [
  {
    id: 'chef',
    label: 'Suara 1 · Koki Warung',
    description: 'Ucapan sambutan, sajian bakso, gift & ajakan utama',
    defaultVoice: 'id-ID-ArdiNeural',
    preferredGender: 'Male',
    sampleText: 'Siap Kak Sultan, bakso hangat spesial baru matang nih!'
  },
  {
    id: 'customer',
    label: 'Suara 2 · Pelanggan / Warga',
    description: 'Sahutan pujian, sorakan & duet interaksi warung',
    defaultVoice: 'id-ID-GadisNeural',
    preferredGender: 'Female',
    sampleText: 'Wah keren banget Kak, kuahnya mantap bikin ketagihan!'
  }
]

const PANJAT_TTS_ROLES: readonly GameTtsRoleSpec[] = [
  {
    id: 'chef',
    label: 'Suara 1 · MC Panjat Pinang',
    description: 'Komentator lomba, kudeta sultan & pengumuman juara',
    defaultVoice: 'id-ID-ArdiNeural',
    preferredGender: 'Male',
    sampleText: 'Awas licin, sebentar lagi tembus puncak panjat pinang!'
  },
  {
    id: 'customer',
    label: 'Suara 2 · Warga Desa',
    description: 'Sorakan penonton & reaksi lucu warga 17-an',
    defaultVoice: 'id-ID-GadisNeural',
    preferredGender: 'Female',
    sampleText: 'Waduh licin banget tiangnya, semangat terus ya Kak!'
  }
]

const warungBaksoGame: RegisteredGame<Preset, ReturnType<ReturnType<typeof restaurant>['snapshot']>> = {
  gameId: 'warung-bakso',
  title: 'Warung Bakso Nusantara',
  version: '5.0.0-beta.12',
  ttsRoles: WARUNG_TTS_ROLES,
  capabilities: {closedLabel: 'Warung tutup', cameraModes: true, coreLimitField: true},
  defaultPreset: defaults,
  isPreset,
  isLiveRules,
  mergeLiveRules(preset, rawRules) {
    const rules = rawRules as LiveRules
    return {
      ...preset,
      ...(rules.cooldown !== undefined ? {cooldown: rules.cooldown} : {}),
      ...(rules.serveIntervalSec !== undefined ? {serveIntervalSec: rules.serveIntervalSec} : {}),
      ...(rules.npc !== undefined ? {npc: rules.npc} : {}),
      ...(rules.npcCount !== undefined ? {npcCount: rules.npcCount} : rules.npc !== undefined ? {npcCount: rules.npc ? 1 : 0} : {}),
      ...(rules.maxBowls !== undefined ? {maxBowls: rules.maxBowls} : {}),
      ...(rules.autoCleanSec !== undefined ? {autoCleanSec: rules.autoCleanSec} : {}),
      ...(rules.tts !== undefined ? {tts: rules.tts} : {}),
      ...(rules.ttsEngine !== undefined ? {ttsEngine: rules.ttsEngine} : {}),
      ...(rules.queueS08 !== undefined ? {queueS08: rules.queueS08} : {}),
      ...(rules.sessionDurationSec !== undefined ? {sessionDurationSec: rules.sessionDurationSec} : {}),
      ...(rules.autoKillLiveStudio !== undefined ? {autoKillLiveStudio: rules.autoKillLiveStudio} : {}),
      ...(rules.autoCam !== undefined ? {autoCam: rules.autoCam} : {}),
      ...(rules.giftPoints !== undefined ? {giftPoints: rules.giftPoints} : {}),
      ...(rules.giftMode !== undefined ? {giftMode: rules.giftMode} : {}),
      ...(rules.hypeOverflowCap !== undefined ? {hypeOverflowCap: rules.hypeOverflowCap} : {}),
      ...(rules.autoTimeoutMode !== undefined ? {autoTimeoutMode: rules.autoTimeoutMode} : {}),
      ...(rules.dashAnimationMode !== undefined
        ? {dashAnimationMode: rules.dashAnimationMode, dashAnimsEnabled: rules.dashAnimationMode !== 'off'}
        : rules.dashAnimsEnabled !== undefined
          ? {dashAnimationMode: rules.dashAnimsEnabled ? 'random' as const : 'off' as const, dashAnimsEnabled: rules.dashAnimsEnabled}
          : {}),
      ...(rules.eatDurationSec !== undefined ? {eatDurationSec: rules.eatDurationSec} : {}),
      ...(rules.nonFollowerOrderLimit !== undefined ? {nonFollowerOrderLimit: rules.nonFollowerOrderLimit} : {}),
      ...(rules.menuStyle !== undefined ? {menuStyle: rules.menuStyle} : {}),
      ...(rules.v5Dialogue !== undefined ? {v5Dialogue: rules.v5Dialogue} : {}),
      ...(rules.otherChatReplyEnabled !== undefined ? {otherChatReplyEnabled: rules.otherChatReplyEnabled} : {}),
      ...(rules.dialogueStyle !== undefined ? {dialogueStyle: rules.dialogueStyle} : {}),
      ...(rules.dramaEnabled !== undefined ? {dramaEnabled: rules.dramaEnabled} : {}),
      ...(rules.joinEnabled !== undefined ? {joinEnabled: rules.joinEnabled} : {}),
      ...(rules.duetEnabled !== undefined ? {duetEnabled: rules.duetEnabled} : {}),
      ...(rules.dramaIntervalSec !== undefined ? {dramaIntervalSec: rules.dramaIntervalSec} : {}),
      ...(rules.joinCooldownSec !== undefined ? {joinCooldownSec: rules.joinCooldownSec} : {}),
      ...(rules.microChallengesEnabled !== undefined ? {microChallengesEnabled: rules.microChallengesEnabled} : {}),
      ...(rules.microChallengeIntervalSec !== undefined ? {microChallengeIntervalSec: rules.microChallengeIntervalSec} : {})
    }
  },
  create(preset, explain, mix = defaultMix, mode = 'simulator', dialogueStore, viewerStore) {
    return restaurant(preset, explain, mix, mode, dialogueStore, viewerStore)
  }
}

const panjatPinangGame: RegisteredGame<PanjatPreset, ReturnType<ReturnType<typeof panjatPinang>['snapshot']>> = {
  gameId: 'panjat-pinang',
  title: 'Panjat Pinang 3D',
  version: '3.3.0',
  ttsRoles: PANJAT_TTS_ROLES,
  capabilities: {closedLabel: 'Arena tutup', cameraModes: true, coreLimitField: false},
  defaultPreset: panjatDefaults,
  isPreset: isPanjatPreset,
  isLiveRules: isPanjatLiveRules,
  mergeLiveRules(preset, rawRules) {
    const rules = rawRules as PanjatLiveRules
    return {
      ...preset,
      ...(rules.sessionBreak !== undefined ? {sessionBreak: rules.sessionBreak} : {}),
      ...(rules.durationMinutes !== undefined ? {durationMinutes: rules.durationMinutes} : {}),
      ...(rules.autoDemo !== undefined ? {autoDemo: rules.autoDemo} : {}),
      ...(rules.cooldown !== undefined ? {cooldown: rules.cooldown} : {}),
      ...(rules.sessionDurationSec !== undefined ? {sessionDurationSec: rules.sessionDurationSec} : {}),
      ...(rules.autoKillLiveStudio !== undefined ? {autoKillLiveStudio: rules.autoKillLiveStudio} : {}),
      ...(rules.giftMode !== undefined ? {giftMode: rules.giftMode} : {}),
      ...(rules.giftPoints !== undefined ? {giftPoints: rules.giftPoints} : {}),
      ...(rules.tts !== undefined ? {tts: rules.tts} : {}),
      ...(rules.ttsEngine !== undefined ? {ttsEngine: rules.ttsEngine} : {}),
      ...(rules.sfxVolume !== undefined ? {sfxVolume: rules.sfxVolume} : {}),
      ...(rules.ambienceMode !== undefined ? {ambienceMode: rules.ambienceMode} : {}),
      ...(rules.ambienceVolume !== undefined ? {ambienceVolume: rules.ambienceVolume} : {})
    }
  },
  create(preset, explain, _mix, sourceMode, _dialogueStore, viewerStore) {
    return panjatPinang(preset, explain, sourceMode, viewerStore)
  }
}

export const defaultRegistry = createGameRegistry([warungBaksoGame, panjatPinangGame])

export function getGame(gameId: string): RegisteredGame | undefined {
  return defaultRegistry.getGame(gameId)
}

export function listGames(): GameSummary[] {
  return defaultRegistry.listGames()
}
