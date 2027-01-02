import type {LiveEvent} from '../../packages/game-sdk/index.ts'
import type {ViewerStore} from './viewer-store.ts'
import type {Customer} from './types.ts'
import type {NonFollowerOrderLimit} from './preset.ts'

export function resolveOrderFollowStatus(event:LiveEvent,store?:ViewerStore){
  if(event.source!=='simulator'||event.user.followStatus==='following'||event.user.followStatus==='not_following') return event.user.followStatus
  try {return (store?.find('warung-bakso','simulator',event.user.id)?.follows??0)>0?'following':'unknown'}
  catch {return 'unknown'}
}

export function nextWaitingOrder(customers:Customer[]){
  const waiting=customers.filter(c=>c.phase==='WAITING'&&!c.giftGuest)
  return waiting.find(c=>c.vip)??waiting.find(c=>!c.npc&&c.followStatus==='following')
    ??waiting.find(c=>!c.npc)??waiting[0]
}

/** Kuota order yang diterima; sumber dan sesi terisolasi. Gagal baca/tulis DB berarti order ditahan. */
export function createOrderGate(store?:ViewerStore){
  let sessionId='local'
  const local=new Map<string,number>()
  return {
    setSessionId(id:string){sessionId=id;local.clear()},
    getSessionId(){return sessionId},
    accept(source:LiveEvent['source'],userId:string,status:LiveEvent['user']['followStatus'],limit:NonFollowerOrderLimit=2){
      const key=JSON.stringify([source,userId])
      try {
        const used=store?store.acceptedBaksoOrders('warung-bakso',source,sessionId,userId):local.get(key)??0
        if(limit!=='unlimited' && used>=limit && status!=='following') return 'follow_required' as const
        if(store) store.acceptBaksoOrder('warung-bakso',source,sessionId,userId)
        else local.set(key,used+1)
        return 'accepted' as const
      } catch {return 'storage_error' as const}
    }
  }
}
