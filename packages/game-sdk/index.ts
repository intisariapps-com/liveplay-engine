export interface LiveEvent {
  id: string
  source: 'simulator'
  type: 'COMMENT'
  timestamp: number
  user: {id:string, username:string}
  data: {message:string}
}
export interface GamePlugin<T> {
  onEvent(event:LiveEvent): 'accepted'|'ignored'|'active'|'full'
  snapshot(): T
}
