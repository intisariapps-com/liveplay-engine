import type {GamePlugin} from '../../packages/game-sdk/index.ts'
type Customer = {source:string, id:string, username:string}
export function bakso():GamePlugin<Customer[]> {
  const queue:Customer[] = []
  return {
    onEvent(e) {
      if (e.type!=='COMMENT' || !/^bakso(?:\s+1)?$/i.test(e.data.message.trim())) return 'ignored'
      if (queue.some(p => p.source === e.source && p.id === e.user.id)) return 'active'
      if (queue.length >= 30) return 'full'
      queue.push({source:e.source,id:e.user.id,username:e.user.username})
      return 'accepted'
    },
    snapshot: () => structuredClone(queue)
  }
}
