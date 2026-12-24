export interface LiveEvent {
  id: string
  source: 'simulator'
  type: 'COMMENT'
  timestamp: number
  user: {id:string, username:string}
  data: {message:string}
}
export interface GamePlugin<T> {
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
