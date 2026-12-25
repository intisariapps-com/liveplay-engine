const labels = ['Tamu Warung', 'Pelanggan Tetap', 'Pembeli Lokal'] as const
const idleDelayMs = 4000

export type NpcCustomer = {
  id: string
  source: 'npc'
  username: string
  seat: null
  phase: 'SPAWN'
  remaining: number
  npc: true
}

/** Spawns labeled NPCs up to maxNpc when no real customers are present. */
export function npcSpawner() {
  let idleMs = 0
  let seq = 0

  return {
    onRealOrder() {
      idleMs = 0
    },
    tick(ms: number, hasRealCustomer: boolean, activeNpcCount: number, maxNpc: number): NpcCustomer | undefined {
      if (hasRealCustomer || activeNpcCount >= maxNpc) {
        idleMs = 0
        return undefined
      }
      idleMs += ms
      if (idleMs < idleDelayMs) return undefined
      idleMs = 0
      const label = labels[seq % labels.length]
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
