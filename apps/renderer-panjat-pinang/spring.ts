import * as T from 'three'

export type SpringState = {
  setTarget(target: number): void
  impulse(velocityDelta: number): void
  snap(value: number): void
  step(dt: number): number
  value(): number
}

/**
 * Hooke's Law Spring Damper ringan (F = -k*(x - target) - d*v)
 * untuk animasi kartun kenyal: overshoot, bounce, ayunan hadiah, & pantulan lumpur.
 */
export function createSpring(initial = 0, stiffness = 140, damping = 14): SpringState {
  let pos = initial
  let target = initial
  let vel = 0

  return {
    setTarget(next: number) {
      target = next
    },
    impulse(velocityDelta: number) {
      vel += velocityDelta
    },
    snap(next: number) {
      pos = next
      target = next
      vel = 0
    },
    step(dt: number) {
      const safeDt = Math.min(0.05, Math.max(0, dt))
      if (safeDt <= 0) return pos
      const force = -stiffness * (pos - target) - damping * vel
      vel += force * safeDt
      pos += vel * safeDt
      return pos
    },
    value() {
      return pos
    }
  }
}

/**
 * Volume-Preserving Squash & Stretch (ScaleXZ = 1 / sqrt(ScaleY)):
 * Menjaga volume badan tetap utuh agar gerak melar/gepeng terasa kenyal & gemas.
 */
export function applySquashStretch(target: T.Object3D, scaleY: number, minY = 0.6, maxY = 1.45): {x: number; y: number; z: number} {
  const sy = T.MathUtils.clamp(scaleY, minY, maxY)
  const sxz = 1 / Math.sqrt(sy)
  target.scale.set(sxz, sy, sxz)
  return {x: sxz, y: sy, z: sxz}
}

/** Gelombang secondary motion dengan fase tunda (pita ikat kepala, telinga, ekor). */
export function secondaryWave(time: number, freq: number, amp: number, lag = 0.4): number {
  return Math.sin((time - lag) * freq) * amp
}
