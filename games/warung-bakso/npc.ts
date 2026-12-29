import {npcLabels} from './phrases.ts'

const idleDelayMs = 1500

export type NpcCustomer = {
  id: string
  source: 'npc'
  username: string
  seat: null
  phase: 'SPAWN'
  remaining: number
  npc: true
}

/** Spawns uniquely named random NPCs up to maxNpc when no real customers are present. */
export function npcSpawner(rng: () => number = Math.random) {
  let idleMs = 0
  let seq = 0

  return {
    onRealOrder() {
      idleMs = 0
    },
    tick(
      ms: number,
      busyWithReal: boolean,
      activeNpcCount: number,
      maxNpc: number,
      activeNames?: ReadonlySet<string>
    ): NpcCustomer | undefined {
      if (busyWithReal || activeNpcCount >= maxNpc) {
        idleMs = 0
        return undefined
      }
      idleMs += ms
      if (idleMs < idleDelayMs) return undefined
      idleMs = 0
      const available = activeNames
        ? npcLabels.filter(name => !activeNames.has(name))
        : npcLabels
      const pool = available.length > 0 ? available : npcLabels
      const idx = Math.min(pool.length - 1, Math.max(0, Math.floor(rng() * pool.length)))
      const label = pool[idx]
      seq += 1
      return {
        id: `npc:${seq}`,
        source: 'npc',
        username: label,
        seat: null,
        phase: 'SPAWN',
        remaining: 1000,
        npc: true
      }
    }
  }
}
