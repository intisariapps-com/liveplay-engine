export const scenes=['pagi','warung','angin','malam','hujan','petir'] as const
export type Scene=typeof scenes[number]
export type Mix={mode:Scene|'auto'|'off',volume:number}
export const defaultMix:Mix={mode:'auto',volume:30}
export function validMix(value:unknown):value is Mix {
  const p=value as Mix
  return !!p && Object.keys(p).length===2 && [...scenes,'auto','off'].includes(p.mode)
    && Number.isInteger(p.volume) && p.volume>=0 && p.volume<=100
}
export function sceneAt(ms:number,mode:Mix['mode']):Scene {
  if(mode==='off') return 'warung'
  if(mode!=='auto') return mode
  const elapsed=ms%200000
  return elapsed<60000?'warung'
    :elapsed<90000?'angin'
    :elapsed<120000?'hujan'
    :elapsed<140000?'petir'
    :elapsed<170000?'malam'
    :'pagi'
}
