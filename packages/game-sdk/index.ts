export type LiveEvent = {
  id: string
  source: 'simulator'|'tikfinity'
  timestamp: number
  user: {id:string, username:string}
 } & (
  | {type:'COMMENT',data:{message:string}}
  | {type:'LIKE',data:{count:number}}
  | {type:'GIFT',data:{giftId:string,giftName?:string,count:number,streakId:string,final:boolean,coins?:number}}
  | {type:'FOLLOW'|'JOIN'|'SHARE',data:Record<string,never>}
)
export interface GamePlugin<T> {
  hostAction?(action:string):boolean
  configure?(settings:unknown):boolean
  tick?(ms:number):boolean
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

export type DisplayReport = {
  sessionId:string
  displayId:string
  kind:'game'|'preview'
  frames:number
  hidden:boolean
  connected:boolean
  shownDialogueId?:number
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
  return Object.keys(r).length===(hasShown?7:6) &&
    (!hasShown || (typeof r.shownDialogueId==='number' && Number.isSafeInteger(r.shownDialogueId) && r.shownDialogueId>0)) &&
    id(r.sessionId) && id(r.displayId) &&
    (r.kind==='game'||r.kind==='preview') && typeof r.frames==='number' &&
    Number.isSafeInteger(r.frames) && r.frames>=0 && typeof r.hidden==='boolean' && typeof r.connected==='boolean'
}

/** Menormalkan teks komentar penonton (termasuk font Unicode TikTok seperti `𝙗𝙖𝙠𝙨𝙤`/`𝙣𝙖𝙞𝙠`) menjadi teks bersih standar global. */
export function normalizeViewerText(raw: string): string {
  return raw.normalize('NFKD').replace(/\s+/g, ' ').trim()
}
