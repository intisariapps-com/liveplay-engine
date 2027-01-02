export type LiveEvent = {
  id: string
  source: 'simulator'|'tikfinity'
  timestamp: number
  user: {id:string, username:string, followStatus?:'following'|'not_following'|'unknown'}
 } & (
  | {type:'COMMENT',data:{message:string}}
  | {type:'LIKE',data:{count:number}}
  | {type:'GIFT',data:{giftId:string,giftName?:string,count:number,streakId:string,final:boolean,coins?:number}}
  | {type:'FOLLOW'|'JOIN'|'SHARE',data:Record<string,never>}
)
export type PortalSwitchReason = 'gift-direct' | 'gift-bar' | 'hub-poll' | 'operator'
export type PortalPhase = 'idle' | 'countdown' | 'transitioning' | 'locked'
export type PortalMode = 'direct' | 'bar' | 'hybrid'
export type PortalSwitchRequest = {
  targetGameId: string
  reason: PortalSwitchReason
  summonedBy?: string
  summonerUserId?: string
  giftKey?: string
  giftName?: string
  coins?: number
  overflowCoins?: number
}
export type SummonContext = {
  fromGameId: string
  reason: PortalSwitchReason
  summonedBy?: string
  giftName?: string
  coins?: number
  overflowCoins?: number
  switchedAt: number
}
export type PortalSnapshot = {
  phase: Exclude<PortalPhase, 'idle'>
  targetGameId?: string
  targetTitle?: string
  remainingMs: number
  summonedBy?: string
  giftName?: string
  bar?: {
    enabled: boolean
    currentCoins: number
    targetCoins: number
    targetGameId?: string
  }
}
export type PortalConfig = {
  portalEnabled: boolean
  portalMode: PortalMode
  portalCountdownSec: number
  portalLockSec: number
  portalBarTargetCoins: number
  portalGiftMap: Record<string, string>
  portalPlaylist: string[]
  transitionMs: number
}

export interface GamePlugin<T> {
  setSessionId?(id:string):void
  hostAction?(action:string):boolean
  configure?(settings:unknown):boolean
  tick?(ms:number):boolean
  acknowledgeDialogue?(id:number):boolean
  onSummon?(ctx:SummonContext):void
  start?(): void
  pause?(): void
  resume?(): void
  destroy?(): void
  onEvent(event:LiveEvent): 'accepted'|'ignored'|'active'|'full'
  snapshot(): T
}

export type SessionStatus = 'ready' | 'running' | 'paused' | 'destroyed'
export interface GameDefinition<T> {
  gameId: string
  create(): GamePlugin<T>
}
export interface SessionSnapshot<T> {
  version: 1
  gameId: string
  sessionId: string
  seq: number
  status: SessionStatus
  state: T | null
}

export type PlaybackReport = {utteranceId:string;stage:'playback_started'|'playback_finished'} | {utteranceId:string;stage:'playback_failed';reason:'play_rejected'|'media_error'|'start_timeout'|'speech_error'}

export type DisplayReport = {
  sessionId:string
  displayId:string
  kind:'game'|'preview'
  frames:number
  hidden:boolean
  connected:boolean
  shownDialogueId?:number
  playback?:PlaybackReport[]
}
export type DisplayHealth = Pick<DisplayReport,'displayId'|'kind'> & {
  status:'healthy'|'waiting'|'hidden'|'stalled'|'disconnected'|'stale'
  ageMs:number
}
export const reportIntervalMs=2000
export const staleAfterMs=8000
export function isDisplayReport(value:unknown):value is DisplayReport {
  if(!value || typeof value!=='object' || Array.isArray(value)) return false
  const r=value as Partial<DisplayReport>
  const id=(s:unknown)=>typeof s==='string' && /^[A-Za-z0-9_-]{1,64}$/.test(s)
  const hasShown=Object.hasOwn(r,'shownDialogueId')
  const hasPlayback=Object.hasOwn(r,'playback')
  return Object.keys(r).length===6+Number(hasShown)+Number(hasPlayback) &&
    (!hasPlayback || (Array.isArray(r.playback) && r.playback.length<=4 && r.playback.every(p=>
      p && id(p.utteranceId) && (p.stage==='playback_failed'
        ? Object.keys(p).length===3 && ['play_rejected','media_error','start_timeout','speech_error'].includes(p.reason)
        : Object.keys(p).length===2 && (p.stage==='playback_started' || p.stage==='playback_finished'))))) &&
    (!hasShown || (typeof r.shownDialogueId==='number' && Number.isSafeInteger(r.shownDialogueId) && r.shownDialogueId>0)) &&
    id(r.sessionId) && id(r.displayId) &&
    (r.kind==='game'||r.kind==='preview') && typeof r.frames==='number' &&
    Number.isSafeInteger(r.frames) && r.frames>=0 && typeof r.hidden==='boolean' && typeof r.connected==='boolean'
}

/** Mode kamera standar permanen yang wajib didukung oleh seluruh renderer game (Dashboard -> Pratinjau 9:16). */
export type CameraMode = 'default' | 'iso' | 'closeup' | 'orbit'
export {TIKTOK_STUDIO_STANDARD, mountSafeZoneGuideIfRequested} from './tiktok-safe-zone.ts'
export {classifyOtherChat, type OtherChatBucket, type OtherChatIntent, type OtherChatKeyword} from './other-chat-router.ts'

/** Menormalkan teks komentar penonton (termasuk font Unicode TikTok seperti `𝙗𝙖𝙠𝙨𝙤`/`𝙣𝙖𝙞𝙠`) menjadi teks bersih standar global. */
export function normalizeViewerText(raw: string): string {
  return raw.normalize('NFKD').replace(/\s+/g, ' ').trim()
}

const MENU_SLOT_RE = /^(?:(?:no\.?|nomor|nomer|menu|pilih|pesan|pesen|mau|aksi|#)\s*)?([1-9])(?:[.)])?(?:\s+(?:bang|pak|mang|kak|min|mas|dong|ya|yuk|pls))?$/i

/**
 * Standar lintas-game untuk memetakan ketikan angka menu penonton (1..maxSlot),
 * termasuk variasi alami seperti "1.", "no 1", "nomor 2", "pesan 3", "pilih 4", "6 bang", dan font Unicode.
 */
export function parseMenuSlotNumber(message: string, maxSlot = 6): number | undefined {
  const text = normalizeViewerText(message).toLowerCase()
  if (!text || text.length > 24) return undefined
  const match = MENU_SLOT_RE.exec(text)
  if (!match) return undefined
  const slot = Number(match[1])
  return slot >= 1 && slot <= maxSlot ? slot : undefined
}

/**
 * Menentukan apakah layar overlay (/game atau /game.html) perlu reload saat server berganti gameId.
 * Iframe pratinjau Dashboard (?preview=1) tidak perlu self-reload karena React mengganti iframe secara langsung.
 */
export function shouldReloadOverlayForGame(
  pathname: string,
  incomingGameId: string | undefined,
  expectedGameId: string,
  search = ''
): boolean {
  if (!incomingGameId || incomingGameId === expectedGameId) return false
  if (pathname !== '/game' && pathname !== '/game.html') return false
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  if (params.get('preview') === '1') return false
  return true
}

export * from './anti-static.ts'
