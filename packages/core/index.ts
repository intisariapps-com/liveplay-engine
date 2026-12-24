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
