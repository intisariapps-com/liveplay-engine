import {randomUUID} from 'node:crypto'
import type {GameDefinition, SessionSnapshot, SessionStatus} from '../game-sdk/index.ts'
import type {GamePlugin, LiveEvent} from '../game-sdk/index.ts'

function validText(x:unknown, max:number) {
  return typeof x === 'string' && x.length <= max && x.trim().length > 0
}
function valid(input:unknown): input is LiveEvent {
  const e = input as LiveEvent
  return e?.type === 'COMMENT' && e.source === 'simulator'
    && validText(e.id,128) && validText(e.user?.id,128)
    && validText(e.user?.username,64) && validText(e.data?.message,280)
    && Number.isSafeInteger(e.timestamp) && e.timestamp >= 0
}

export function session<T>(game:GamePlugin<T>) {
  const seen = new Set<string>()
  return {
    dispatch(input:unknown) {
      if (!valid(input)) return 'invalid'
      const key = JSON.stringify([input.source,input.id])
      if (seen.has(key)) return 'duplicate'
      seen.add(key)
      if (seen.size > 4096) seen.delete(seen.values().next().value!)
      return game.onEvent(input)
    },
    snapshot: () => game.snapshot()
  }
}

// The factory initializes a fresh plugin for each session, including resets.
export function createSession<T>({gameId, create}: GameDefinition<T>) {
  function initialize() {
    const plugin = create()
    return {plugin, input: session(plugin), sessionId: randomUUID()}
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
      if (result === 'accepted') seq++
      return result
    },
    snapshot(): SessionSnapshot<T> {
      return {version: 1, gameId, sessionId, seq, status,
        state: current ? structuredClone(current.plugin.snapshot()) : null}
    }
  }
}
