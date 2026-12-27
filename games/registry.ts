import {defaultMix, type Mix} from './warung-bakso/ambience.ts'
import {restaurant} from './warung-bakso/play.ts'
import {defaults, isLiveRules, isPreset, type LiveRules, type Preset} from './warung-bakso/preset.ts'
import {panjatPinang} from './panjat-pinang/play.ts'
import {panjatDefaults, isPanjatLiveRules, isPanjatPreset, type PanjatLiveRules, type PanjatPreset} from './panjat-pinang/preset.ts'
import type {GamePlugin} from '../packages/game-sdk/index.ts'

export type ExplainReason = 'blocked' | 'other' | 'cooldown'
export type ExplainFn = (reason: ExplainReason) => void

export type RegisteredGame<TPreset = unknown, TState = unknown> = {
  gameId: string
  title: string
  version?: string
  defaultPreset: TPreset
  isPreset(value: unknown): value is TPreset
  isLiveRules(value: unknown): boolean
  mergeLiveRules?(preset: TPreset, rules: unknown): TPreset
  create(preset: TPreset, explain?: ExplainFn, mix?: Mix, mode?: 'simulator'|'tikfinity'): GamePlugin<TState>
}

export type GameSummary = {gameId: string; title: string; version?: string}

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
      return Array.from(map.values(), ({gameId, title, version}) => ({
        gameId,
        title,
        ...(version ? {version} : {})
      }))
    },
    has(gameId: string) {
      return map.has(gameId)
    }
  }
}

const warungBaksoGame: RegisteredGame<Preset, ReturnType<ReturnType<typeof restaurant>['snapshot']>> = {
  gameId: 'warung-bakso',
  title: 'Warung Bakso Nusantara',
  version: '4.1.1',
  defaultPreset: defaults,
  isPreset,
  isLiveRules,
  mergeLiveRules(preset, rawRules) {
    const rules = rawRules as LiveRules
    return {
      ...preset,
      cooldown: rules.cooldown,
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
      ...(rules.giftMode !== undefined ? {giftMode: rules.giftMode} : {})
    }
  },
  create(preset, explain, mix = defaultMix, mode = 'simulator') {
    return restaurant(preset, explain, mix, mode)
  }
}

const panjatPinangGame: RegisteredGame<PanjatPreset, ReturnType<ReturnType<typeof panjatPinang>['snapshot']>> = {
  gameId: 'panjat-pinang',
  title: 'Panjat Pinang 3D',
  version: '3.1.2',
  defaultPreset: panjatDefaults,
  isPreset: isPanjatPreset,
  isLiveRules: isPanjatLiveRules,
  mergeLiveRules(preset, rawRules) {
    const rules = rawRules as PanjatLiveRules
    return {
      ...preset,
      ...(rules.durationMinutes !== undefined ? {durationMinutes: rules.durationMinutes} : {}),
      ...(rules.autoDemo !== undefined ? {autoDemo: rules.autoDemo} : {}),
      ...(rules.cooldown !== undefined ? {cooldown: rules.cooldown} : {}),
      ...(rules.sessionDurationSec !== undefined ? {sessionDurationSec: rules.sessionDurationSec} : {}),
      ...(rules.autoKillLiveStudio !== undefined ? {autoKillLiveStudio: rules.autoKillLiveStudio} : {}),
      ...(rules.giftMode !== undefined ? {giftMode: rules.giftMode} : {}),
      ...(rules.tts !== undefined ? {tts: rules.tts} : {}),
      ...(rules.ttsEngine !== undefined ? {ttsEngine: rules.ttsEngine} : {}),
      ...(rules.sfxVolume !== undefined ? {sfxVolume: rules.sfxVolume} : {}),
      ...(rules.ambienceMode !== undefined ? {ambienceMode: rules.ambienceMode} : {}),
      ...(rules.ambienceVolume !== undefined ? {ambienceVolume: rules.ambienceVolume} : {})
    }
  },
  create(preset, explain) {
    return panjatPinang(preset, explain)
  }
}

export const defaultRegistry = createGameRegistry([warungBaksoGame, panjatPinangGame])

export function getGame(gameId: string): RegisteredGame | undefined {
  return defaultRegistry.getGame(gameId)
}

export function listGames(): GameSummary[] {
  return defaultRegistry.listGames()
}
