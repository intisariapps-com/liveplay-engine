export type LiveEvent = {
  id: string
  source: 'simulator'|'tikfinity'
  timestamp: number
  user: {id:string, username:string}
 } & (
  | {type:'COMMENT',data:{message:string}}
  | {type:'LIKE',data:{count:number}}
  | {type:'GIFT',data:{giftId:string,count:number,streakId:string,final:boolean}}
  | {type:'FOLLOW'|'JOIN'|'SHARE',data:Record<string,never>}
)
export interface GamePlugin<T> {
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
