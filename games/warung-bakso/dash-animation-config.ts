export const DASH_ANIMATION_KEYS = [
  'CHEF_LADLE_CHASE',
  'SLIP_FALL',
  'DISHWASH_PENALTY',
  'SNEAK_SPOTLIGHT',
  'LEFT_SHOE_DASH',
  'PET_CHASE'
] as const

export type DashAnimKey = (typeof DASH_ANIMATION_KEYS)[number]
export type DashAnimationMode = 'random' | 'off' | DashAnimKey

export function isDashAnimationMode(value: unknown): value is DashAnimationMode {
  return value === 'random' || value === 'off' || (typeof value === 'string' && (DASH_ANIMATION_KEYS as readonly string[]).includes(value))
}
