import type {Customer, Restaurant} from './types.ts'

const REGULAR_PICKUP_MS=450
const VIP_PICKUP_MS=4_000*5/11
export const SERVICE_PREPARATION_MS=10_000
const HANDOFF_MS=200
const REGULAR_FOLLOW_MS=2_000-HANDOFF_MS

/** Server-clock service cue. Gameplay is committed only when pickup reaches handoff. */
export function createServingShot(){
  let sequence=0
  let active:Restaurant['servingShot']
  let activeElapsed=0
  let lastServedAt=-Infinity
  let handoffMs=SERVICE_PREPARATION_MS+REGULAR_PICKUP_MS
  let durationMs=SERVICE_PREPARATION_MS+REGULAR_PICKUP_MS+HANDOFF_MS+REGULAR_FOLLOW_MS
  return {
    canServe(clock:number,intervalSec:number,exemptFromInterval=false){return exemptFromInterval||clock-lastServedAt>=intervalSec*1000},
    start(customer:Customer,kind:'regular'|'vip',seat:number|null=customer.seat){
      if(active) return false
      activeElapsed=0
      handoffMs=SERVICE_PREPARATION_MS+(kind==='vip'?VIP_PICKUP_MS:REGULAR_PICKUP_MS)
      durationMs=SERVICE_PREPARATION_MS+(kind==='vip'?4_000:REGULAR_PICKUP_MS+HANDOFF_MS+REGULAR_FOLLOW_MS)
      active={id:++sequence,source:customer.source,customerId:customer.id,seat,kind,phase:'prepare',remainingMs:durationMs}
      return true
    },
    tick(ms:number){
      if(!active) return {handoff:false,finished:false}
      activeElapsed=Math.min(durationMs,activeElapsed+ms)
      active.remainingMs=Math.max(0,durationMs-activeElapsed)
      if(active.phase==='prepare'&&activeElapsed>=SERVICE_PREPARATION_MS) active.phase='pickup'
      if(active.phase==='pickup'&&activeElapsed>=handoffMs){active.phase='handoff';active.remainingMs=Math.max(0,durationMs-activeElapsed);return {handoff:true,finished:false}}
      if(active.phase==='handoff'&&activeElapsed>=handoffMs+HANDOFF_MS){active.phase=active.kind==='vip'?'return':'follow';return {handoff:false,finished:false}}
      if(activeElapsed>=durationMs){active=undefined;return {handoff:false,finished:true}}
      return {handoff:false,finished:false}
    },
    handoff(source:string,customerId:string,dialogueId?:number){
      if(!active||active.phase!=='handoff'||active.source!==source||active.customerId!==customerId) return false
      if(dialogueId) active.dialogueId=dialogueId
      return true
    },
    served(clock:number,countTowardInterval=true){if(countTowardInterval) lastServedAt=clock},
    finish(source:string,customerId:string){
      if(active?.source===source&&active.customerId===customerId){active=undefined;return true}
      return false
    },
    cancel(source:string,customerId:string){
      if(active?.source===source&&active.customerId===customerId){active=undefined;return true}
      return false
    },
    snapshot(){return active?{...active}:undefined},
    reset(){sequence=0;active=undefined;activeElapsed=0;lastServedAt=-Infinity}
  }
}
