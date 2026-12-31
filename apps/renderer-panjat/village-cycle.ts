import type {PanjatTimeOfDay, PanjatWeatherKind} from '../../packages/client/panjat-pinang.ts'

export function panjatVillageScene(seconds: number, vote?: PanjatWeatherKind, closing = false) {
  const offset = seconds % 120
  const baseSky: PanjatTimeOfDay = offset < 40 ? 'day' : offset < 80 ? 'sunset' : 'night'
  const sky = closing ? 'night' : vote && vote !== 'storm' ? vote : baseSky
  const rain = vote === 'storm' || (!vote && !closing && offset >= 104 && offset < 114)
  return {sky, rain}
}

const activityKinds = ['parade', 'balloons', 'birds'] as const

export function panjatVillageEvent(seconds: number) {
  const round = Math.floor(seconds / 72)
  const offset = seconds % 72
  if (round === 0 || offset >= 12) return undefined
  return {kind: activityKinds[(round - 1) % activityKinds.length], progress: offset / 12}
}
