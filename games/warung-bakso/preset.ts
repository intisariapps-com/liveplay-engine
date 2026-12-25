export type Preset={limit:number,cooldown:number,blocked:string,giftId:string,quality:string,npc?:boolean}
export const defaults:Preset={limit:30,cooldown:0,blocked:'',giftId:'',quality:'medium',npc:false}
export function isPreset(input:unknown):input is Preset {
  const p=input as Preset
  const keys=p && typeof p==='object'?Object.keys(p).length:0
  return !!p && (keys===5 || (keys===6 && typeof p.npc==='boolean')) &&
    Number.isInteger(p.limit) && p.limit>=1 && p.limit<=30 &&
    Number.isInteger(p.cooldown) && p.cooldown>=0 && p.cooldown<=120 &&
    typeof p.blocked==='string' && p.blocked.length<=500 &&
    typeof p.giftId==='string' && p.giftId.length<=64 &&
    ['low','medium','high'].includes(p.quality)
}
