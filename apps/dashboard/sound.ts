export const modes = {
  auto:'Otomatis',
  pagi:'Pagi',
  warung:'Warung ramai',
  angin:'Angin',
  malam:'Malam',
  hujan:'Hujan',
  petir:'Petir',
  off:'Mati'
} as const
export type Sound = {mode:keyof typeof modes, volume:number, scene:'pagi'|'warung'|'angin'|'malam'|'hujan'|'petir'}

export function currentSound(sound?:Sound) {
  if (!sound) return 'Menunggu'
  if (sound.mode==='off') return modes.off
  return modes[sound.scene]+' · '+sound.volume+'%'
}

export function readSound(mode:string, volume:number) {
  if (!Object.hasOwn(modes,mode) || !Number.isInteger(volume) || volume<0 || volume>100) return null
  return {mode,volume}
}
