export const defaults={limit:30,cooldown:0,blocked:'',giftId:'',quality:'medium'}
export type Preset=typeof defaults
export function isPreset(input:unknown):input is Preset {
  const p=input as Preset
  return !!p && Object.keys(p).length===5 &&
    Number.isInteger(p.limit) && p.limit>=1 && p.limit<=30 &&
    Number.isInteger(p.cooldown) && p.cooldown>=0 && p.cooldown<=120 &&
    typeof p.blocked==='string' && p.blocked.length<=500 &&
    typeof p.giftId==='string' && p.giftId.length<=64 &&
    ['low','medium','high'].includes(p.quality)
}
