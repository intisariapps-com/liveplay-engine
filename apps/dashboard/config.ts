import type {DisplayState} from './health.ts'
import {isDashAnimationMode, type DashAnimationMode} from '../../games/warung-bakso/dash-animation-config.ts'
export type TtsEngineChoice = 'browser' | 'neural-edge' | 'azure-tts'

export type GameTtsRoleSpec = {
  id: string
  label: string
  description: string
  defaultVoice: string
  preferredGender?: 'Male' | 'Female' | 'Any'
  sampleText: string
}

export type RoleVoiceSettingDto = {
  voice: string
  ratePct: number
  pitchPct: number
  style?: string
}

export type AzureVoiceInfoDto = {
  shortName: string
  displayName: string
  localName: string
  gender: 'Male' | 'Female' | 'Neutral'
  locale: string
  group: 'native-id' | 'multilingual-id'
  styles: string[]
}

export type TtsAudioStatusDto = {
  azure: {
    configured: boolean
    source: 'dashboard' | 'env' | 'none'
    maskedKey: string
    region: string
    endpointMode: 'regional' | 'custom'
    customEndpoint?: string
  }
  azureHealth: {
    state: 'ready' | 'unconfigured' | 'auth_error' | 'quota_exceeded' | 'quota_cap_reached' | 'degraded'
    message: string
    cooldownRemainingSec: number
    consecutiveFailures: number
    lastTestedAt?: number
  }
  usage: {
    monthKey: string
    dayKey: string
    charsUsedMonth: number
    charsUsedToday: number
    monthlySoftCap: number
    hardTierLimit: number
    autoFallback: boolean
  }
  voices: AzureVoiceInfoDto[]
  presets: {id: string; label: string; description: string}[]
  regions: string[]
  voiceConfig: {
    selectionMode: 'manual' | 'random-per-session'
    presetId: string
    roles: Record<string, RoleVoiceSettingDto>
    lastRandomSignature?: string
  }
  roles: GameTtsRoleSpec[]
}

export type Configuration = {
  mode:'simulator'|'tikfinity'
  preset:{
    limit:number,cooldown:number,quality:'low'|'medium'|'high',blocked:string,giftId:string,
    npc?:boolean,npcCount?:number,maxBowls?:number,autoCleanSec?:number,serveIntervalSec?:number,tts?:boolean,ttsEngine?:TtsEngineChoice,queueS08?:boolean,
    sessionDurationSec?:number,autoKillLiveStudio?:boolean,autoCam?:boolean,giftPoints?:boolean,giftMode?:'v4-hype'|'v3-legacy',
    v5Dialogue?:boolean,otherChatReplyEnabled?:boolean,dialogueStyle?:string,dramaEnabled?:boolean,joinEnabled?:boolean,duetEnabled?:boolean,dramaIntervalSec?:number,joinCooldownSec?:number,
    microChallengesEnabled?:boolean,microChallengeIntervalSec?:number
  }
}
export type TunnelState = {
  status: 'off' | 'connecting' | 'ready' | 'error'
  url?: string
  error?: string
}

export type Operator = Configuration & DisplayState & {
  connection:'connected'|'connecting'|'retrying'|'stopped'
  tikPort?:number
  tikfinityDiagnostics?:{
    framesReceived:number
    eventsMapped:number
    lastFrameAt:number|null
    lastEventAt:number|null
    lastInvalidFrame:{at:number;detail:string}|null
  }
  engineVersion?:string
  totalLikesRoom?:number|null
  gameId?:string
  gameTitle?:string
  gameVersion?:string
  games?:{gameId:string; title:string; version?:string; ttsRoles?:GameTtsRoleSpec[]; capabilities?:{closedLabel?:string; cameraModes?:boolean; coreLimitField?:boolean}}[]
  tunnel?:TunnelState
  localHttpsEnabled?:boolean
  localHttps?:{
    state:'active'|'needs-restart'|'setup-running'|'unavailable'|'failed'|'not-installed'|'disabled'
    transport:'http'|'https'
    helperAvailable:boolean
    message?:string
  }
  linkMode?:'local-https'|'quick'|'named'
  dailyCoins?:{
    date:string
    source:'tikfinity'|'simulator'
    totalCoins:number
    verifiedCoins:number
    giftCount:number
    giftEvents:number
    topGift?:{name:string;coins:number}
    byGame:{gameId:string;totalCoins:number;giftCount:number}[]
  }
  ttsAudio?:TtsAudioStatusDto
  liveStudio?:{ok:boolean; status:string; detail:string}
}

export type CoreConfiguration = {
  mode:'simulator'|'tikfinity'
  tikPort?:number
  preset:Record<string,unknown>
}

export function readConfig(data:FormData): Configuration|null {
  const field = (key:string)=>String(data.get(key) ?? '').trim()
  const mode = field('mode')
  const quality = field('quality')
  const limit = Number(field('limit'))
  const cooldown = Number(field('cooldown'))
  const blocked = field('blocked')
  const giftId = field('giftId')
  const npc = field('npc')==='on'
  const tts = field('tts')==='on'
  const ttsEngineRaw = field('ttsEngine')
  const ttsEngine: TtsEngineChoice | undefined =
    ttsEngineRaw==='browser' || ttsEngineRaw==='neural-edge' || ttsEngineRaw==='azure-tts' ? ttsEngineRaw : undefined
  const queueS08 = field('queueS08')==='on'
  if (mode!=='simulator' && mode!=='tikfinity') return null
  if (quality!=='low' && quality!=='medium' && quality!=='high') return null
  if (!Number.isInteger(limit) || limit<1 || limit>30) return null
  if (!field('cooldown') || !Number.isInteger(cooldown) || cooldown<0 || cooldown>120) return null
  if (blocked.length>500 || giftId.length>64) return null
  return {mode,preset:{limit,cooldown,quality,blocked,giftId,...(npc?{npc:true}:{}),...(tts?{tts:true}:{}),...(ttsEngine?{ttsEngine}:{}),...(queueS08?{queueS08:true}:{})}}
}

/** Membaca form Sumber & Pengaturan Dasar secara multi-game aware tanpa menyuntikkan field Warung Bakso ke game lain. */
export function readCoreConfig(
  data:FormData,
  gameId:string,
  currentPreset?:Record<string,unknown>
): CoreConfiguration|null {
  const rawTikPort = data.get('tikPort')
  let tikPort: number | undefined
  if (rawTikPort !== null && String(rawTikPort).trim() !== '') {
    const parsedPort = Number(String(rawTikPort).trim())
    if (!Number.isInteger(parsedPort) || parsedPort < 1024 || parsedPort > 65535) return null
    tikPort = parsedPort
  }
  if (gameId === 'warung-bakso') {
    const base = readConfig(data)
    if (!base) return null
    return {
      mode: base.mode,
      ...(tikPort !== undefined ? {tikPort} : {}),
      preset: {
        ...(currentPreset ?? {}),
        ...base.preset,
        npc: Boolean(base.preset.npc),
        tts: Boolean(base.preset.tts),
        queueS08: Boolean(base.preset.queueS08)
      }
    }
  }
  const field = (key:string)=>String(data.get(key) ?? '').trim()
  const mode = field('mode')
  const quality = field('quality')
  const blocked = field('blocked')
  const giftId = field('giftId')
  if (mode!=='simulator' && mode!=='tikfinity') return null
  if (quality!=='low' && quality!=='medium' && quality!=='high') return null
  if (blocked.length>500 || giftId.length>64) return null
  return {
    mode,
    ...(tikPort !== undefined ? {tikPort} : {}),
    preset: {
      ...(currentPreset ?? {}),
      quality,
      blocked,
      giftId
    }
  }
}

export function readLive(data:FormData): {cooldown:number,serveIntervalSec:number,npc:boolean,npcCount:number,maxBowls:number,autoCleanSec:number,tts:boolean,ttsEngine:TtsEngineChoice,queueS08:boolean,autoCam:boolean,giftPoints:boolean,giftMode:'v4-hype'|'v3-legacy',autoTimeoutMode:'NEUTRAL_LEAVE'|'GRACE_DASH'|'STRICT_PAY',menuStyle:'book'|'ticker-compact'|'minimal-fyp',dashAnimsEnabled:boolean,dashAnimationMode:DashAnimationMode,eatDurationSec:number,nonFollowerOrderLimit:0|2|'unlimited',microChallengesEnabled:boolean,microChallengeIntervalSec:number}|null {
  const num=(key:string)=>{
    const raw=String(data.get(key)??'').trim()
    const val=Number(raw)
    return raw && Number.isInteger(val) ? val : null
  }
  const cooldown = num('cooldown')
  const serveIntervalSec = num('serveIntervalSec') ?? (data.has('serveIntervalSec') ? null : 0)
  const npcCount = num('npcCount')
  const maxBowls = num('maxBowls')
  const autoCleanSec = num('autoCleanSec')
  const eatDurationRaw = data.get('eatDurationSec')
  const microChallengeIntervalSec = num('microChallengeIntervalSec') ?? (data.has('microChallengeIntervalSec') ? null : 120)
  const tts = String(data.get('tts')??'').trim()==='on'
  const ttsEngineRaw = String(data.get('ttsEngine')??'').trim()
  const ttsEngine: TtsEngineChoice =
    ttsEngineRaw==='browser' ? 'browser' : ttsEngineRaw==='azure-tts' ? 'azure-tts' : 'neural-edge'
  const queueS08 = String(data.get('queueS08')??'').trim()==='on'
  const eatDurationSec = eatDurationRaw === null ? (queueS08 ? 15 : 5) : num('eatDurationSec')
  const orderLimitRaw=String(data.get('nonFollowerOrderLimit')??'2').trim()
  const nonFollowerOrderLimit=orderLimitRaw==='unlimited'?'unlimited':orderLimitRaw==='0'?0:orderLimitRaw==='2'?2:null
  const autoCamRaw = String(data.get('autoCam')??'on').trim()
  const autoCam = autoCamRaw!=='off'
  const giftPointsRaw = String(data.get('giftPoints')??'on').trim()
  const giftPoints = giftPointsRaw!=='off'
  const giftModeRaw = String(data.get('giftMode')??'v4-hype').trim()
  const giftMode = giftModeRaw==='v3-legacy' ? 'v3-legacy' : 'v4-hype'
  const timeoutRaw = String(data.get('autoTimeoutMode')??'NEUTRAL_LEAVE').trim()
  const autoTimeoutMode = timeoutRaw==='GRACE_DASH' ? 'GRACE_DASH' : timeoutRaw==='STRICT_PAY' ? 'STRICT_PAY' : 'NEUTRAL_LEAVE'
  const menuRaw = String(data.get('menuStyle')??'book').trim()
  const menuStyle = menuRaw==='ticker-compact' ? 'ticker-compact' : menuRaw==='minimal-fyp' ? 'minimal-fyp' : 'book'
  const dashRaw = String(data.get('dashAnimationMode')??'').trim()
  const legacyDash = String(data.get('dashAnimsEnabled')??'').trim()
  const dashAnimationMode:DashAnimationMode = isDashAnimationMode(dashRaw) ? dashRaw : (legacyDash === 'on' ? 'random' : 'off')
  const dashAnimsEnabled = dashAnimationMode !== 'off'
  const microChallengesEnabled = String(data.get('microChallengesEnabled')??'on').trim()==='on'
  if (cooldown===null || cooldown<0 || cooldown>120) return null
  if (serveIntervalSec===null || serveIntervalSec<0 || serveIntervalSec>120) return null
  if (npcCount===null || npcCount<0 || npcCount>15) return null
  if (maxBowls===null || maxBowls<0 || maxBowls>15) return null
  if (autoCleanSec===null || autoCleanSec<0 || autoCleanSec>60) return null
  if (eatDurationSec===null || eatDurationSec<5 || eatDurationSec>60) return null
  if (nonFollowerOrderLimit===null) return null
  if (dashRaw && !isDashAnimationMode(dashRaw)) return null
  if (microChallengeIntervalSec===null || microChallengeIntervalSec<60 || microChallengeIntervalSec>600) return null
  return {cooldown,serveIntervalSec,npc:npcCount>0,npcCount,maxBowls,autoCleanSec,tts,ttsEngine,queueS08,autoCam,giftPoints,giftMode,autoTimeoutMode,menuStyle,dashAnimsEnabled,dashAnimationMode,eatDurationSec,nonFollowerOrderLimit,microChallengesEnabled,microChallengeIntervalSec}
}
