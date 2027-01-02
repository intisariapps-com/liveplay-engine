import {randomUUID} from 'node:crypto'
import type {GameDefinition, SessionSnapshot, SessionStatus} from '../game-sdk/index.ts'
import type {GamePlugin, LiveEvent} from '../game-sdk/index.ts'

export const MAX_GIFT_COUNT = 10000

function validText(x:unknown, max:number) {
  return typeof x === 'string' && x.length <= max && x.trim().length > 0
}
function valid(input:unknown): input is LiveEvent {
  const e = input as LiveEvent
  if (!((e?.source === 'simulator'|| e?.source === 'tikfinity') && validText(e.id,128) && validText(e.user?.id,128)
    && validText(e.user?.username,64) && e.data && typeof e.data==='object' && !Array.isArray(e.data)
    && Number.isSafeInteger(e.timestamp) && e.timestamp >= 0
    && (e.user.followStatus===undefined || ['following','not_following','unknown'].includes(e.user.followStatus)))) return false
  switch(e.type){
    case 'COMMENT': return validText(e.data.message,280)
    case 'GIFT':
      if(e.data.giftName!==undefined && !validText(e.data.giftName,40)) return false
      if(e.data.coins!==undefined && !(Number.isSafeInteger(e.data.coins) && e.data.coins>=0 && e.data.coins<=1000000)) return false
      if(!validText(e.data.streakId,128)||!validText(e.data.giftId,128)||typeof e.data.final!=='boolean') return false
      if(!(Number.isSafeInteger(e.data.count) && e.data.count>0 && e.data.count<=MAX_GIFT_COUNT)) return false
      if(e.data.coins!==undefined && !Number.isSafeInteger(e.data.coins * e.data.count)) return false
      return true
    case 'LIKE': return Number.isSafeInteger(e.data.count) && e.data.count>0
    case 'FOLLOW': case 'JOIN': case 'SHARE': return !Object.keys(e.data).length
    default: return false
  }
}

export function session<T>(game:GamePlugin<T>) {
  const seen = new Set<string>()
  const gifts = new Set<string>()
  return {
    dispatch(input:unknown) {
      if (!valid(input)) return 'invalid'
      const key = JSON.stringify([input.source,input.id])
      if (seen.has(key)) return 'duplicate'
      let streak: string | undefined
      if(input.type==='GIFT'){
        if(!input.data.final){
          seen.add(key)
          if (seen.size > 4096) seen.delete(seen.values().next().value!)
          return 'ignored'
        }
        streak = JSON.stringify([input.source,input.user.id,input.data.streakId,input.data.giftId])
        if(gifts.has(streak)) return 'duplicate'
      }
      const outcome = game.onEvent(input)
      seen.add(key)
      if (seen.size > 4096) seen.delete(seen.values().next().value!)
      if (streak) {
        gifts.add(streak)
        if (gifts.size > 4096) gifts.delete(gifts.values().next().value!)
      }
      return outcome
    },
    snapshot: () => game.snapshot()
  }
}

// The factory initializes a fresh plugin for each session, including resets.
export function createSession<T>({gameId, create}: GameDefinition<T>) {
  function initialize() {
    const plugin = create()
    const sessionId = randomUUID()
    plugin.setSessionId?.(sessionId)
    return {plugin, input: session(plugin), sessionId, commands:new Set<string>()}
  }

  let current: ReturnType<typeof initialize> | undefined = initialize()
  let sessionId = current.sessionId
  let seq = 0
  let status: SessionStatus = 'ready'

  function transition(from: SessionStatus, to: SessionStatus, hook: 'start'|'pause'|'resume') {
    if (!current || status !== from) return false
    current.plugin[hook]?.()
    status = to
    seq++
    return true
  }

  function destroy() {
    if (!current) return false
    const previous = current
    current = undefined
    status = 'destroyed'
    seq++
    previous.plugin.destroy?.()
    return true
  }

  return {
    start: () => transition('ready','running','start'),
    pause: () => transition('running','paused','pause'),
    resume: () => transition('paused','running','resume'),
    destroy,
    hostAction(action:string,id:string,expectedSessionId:string){
      if(!current || sessionId!==expectedSessionId) return 'stale'
      if(status!=='running') return status
      if(current.commands.has(id)) return 'duplicate'
      if(!current.plugin.hostAction) return 'unsupported'
      if(!current.plugin.hostAction(action)) return 'busy'
      current.commands.add(id)
      if(current.commands.size>256) current.commands.delete(current.commands.values().next().value!)
      seq++
      return 'accepted'
    },
    configure(settings:unknown){
      if(!current?.plugin.configure?.(settings)) return false
      seq++
      return true
    },
    acknowledgeDialogue(id:number) {
      return status==='running' && Boolean(current?.plugin.acknowledgeDialogue?.(id))
    },
    tick(ms:number) {
      if(!current || status!=='running' || !Number.isSafeInteger(ms) || ms<=0 || ms>1000) return false
      const changed = current.plugin.tick?.(ms) ?? false
      if(changed) seq++
      return changed
    },
    reset() {
      if (!destroy()) return false
      current = initialize()
      sessionId = current.sessionId
      status = 'ready'
      seq = 0
      return true
    },
    dispatch(input: unknown, expectedSessionId: string) {
      if (expectedSessionId !== sessionId) return 'stale'
      if (!current || status !== 'running') return status
      const result = current.input.dispatch(input)
      if (result === 'accepted' || result === 'active') seq++
      return result
    },
    snapshot(): SessionSnapshot<T> {
      return {version: 1, gameId, sessionId, seq, status,
        state: current ? structuredClone(current.plugin.snapshot()) : null}
    }
  }
}
