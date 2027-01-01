import assert from 'node:assert/strict'
import type {LiveEvent} from '../../packages/game-sdk/index.ts'
import type {PanjatState} from '../../packages/client/panjat-pinang.ts'

let sequence = 0
/** Explicitly confirm the fixture participant before exercising climbing mechanics. */
export function confirmPanjatPresence(target: {
  snapshot(): unknown
  tick?(ms: number): unknown
  dispatch?(event: LiveEvent, sessionId: string): unknown
  onEvent?(event: LiveEvent): unknown
}, id: string, username = id, source: 'simulator' | 'tikfinity' = 'simulator') {
  const snapshot = target.snapshot() as PanjatState & {state?: PanjatState; sessionId?: string}
  const state = snapshot.state ?? snapshot
  assert.equal(state.runState, 'CALLING')
  const event: LiveEvent = {id: `presence-fixture-${++sequence}`, source, timestamp: 0, type: 'COMMENT', user: {id, username}, data: {message: 'HADIR'}}
  if (target.dispatch) target.dispatch(event, snapshot.sessionId!)
  else target.onEvent?.(event)
  for (let i = 0; i < 3; i++) target.tick?.(1000)
  const started = target.snapshot() as PanjatState & {state?: PanjatState}
  assert.equal((started.state ?? started).runState, 'CLIMBING')
}
