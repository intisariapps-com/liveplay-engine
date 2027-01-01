import type {Customer, Restaurant} from './types.ts'

/** A short game-clock receipt for the renderer and legacy serve speech. */
export function createServingShot(){
  let sequence=0
  let active:Restaurant['servingShot']
  return {
    start(customer:Customer,kind:'regular'|'vip',dialogueId?:number){
      if(active) return false
      active={id:++sequence,source:customer.source,customerId:customer.id,kind,remainingMs:3000,...(dialogueId?{dialogueId}:{})}
      return true
    },
    tick(ms:number){if(active){active.remainingMs=Math.max(0,active.remainingMs-ms);if(active.remainingMs===0) active=undefined}},
    snapshot(){return active?{...active}:undefined},
    reset(){sequence=0;active=undefined}
  }
}
