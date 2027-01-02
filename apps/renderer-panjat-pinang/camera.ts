import * as T from 'three'
import type {PanjatRunState} from '../../packages/client/panjat-pinang.ts'

export const PANJAT_CAM_FOV = 44

export function panjatBreakShot(elapsedSec: number): 'left' | 'right' {
  return Math.floor(Math.max(0, elapsedSec) / 12) % 2 === 0 ? 'left' : 'right'
}

/**
 * Kamera Vertikal 3-Lapis Panjat Pinang 3D (Fase 4 · v0.5.0-beta):
 * - Lapis 1: Mengikuti ketinggian pemanjat (0m..15m) + gentle vertical/horizontal sway.
 * - Lapis 2: Event Auto-Cut (WIN_SUMMIT orbit puncak 15m, FAIL_SPLASH shake kolam lumpur,
 *   kacamata Drone Orbit 360°, corgi low-angle pangkal tiang, galaxy tilt-up).
 */
export function createPanjatCameraRig(camera: T.PerspectiveCamera) {
  const targetPos = new T.Vector3(0, 5.2, 21.5)
  const targetLook = new T.Vector3(0, 3.6, 0)
  const currentLook = targetLook.clone()

  let clock = 0
  let shakeAmp = 0

  function reset() {
    clock = 0
    shakeAmp = 0
    targetPos.set(0, 5.2, 21.5)
    targetLook.set(0, 3.6, 0)
    currentLook.copy(targetLook)
    camera.position.copy(targetPos)
    camera.fov = PANJAT_CAM_FOV
    camera.lookAt(targetLook)
    camera.updateProjectionMatrix()
  }

  function triggerShake(strength = 0.55) {
    shakeAmp = Math.max(shakeAmp, strength)
  }

  function step(
    dt: number,
    heightM: number,
    runState: PanjatRunState,
    activeGiftKey: string | null,
    lowQuality: boolean,
    cameraMode?: 'climberFollow' | 'widePole' | 'closeupHero' | 'orbit360' | 'summitHero',
    autoCam = true,
    restShot?: 'left' | 'right'
  ) {
    if (dt <= 0) return
    clock += dt
    const scale = lowQuality ? 0.45 : 1
    const baseY = T.MathUtils.clamp(heightM + 2.2, 4.2, 16.2)
    let targetFov = PANJAT_CAM_FOV
    const autoDirectorMode = !cameraMode && !activeGiftKey && autoCam && runState === 'CLIMBING'
      ? (['climberFollow', 'widePole', 'closeupHero', 'summitHero'] as const)[Math.floor(clock / 12) % 4]
      : undefined
    const effectiveMode = cameraMode ?? autoDirectorMode

    if (runState === 'WIN_SUMMIT') {
      // Hero front-arc (-35°..+35°) & framing lebih tinggi agar pemanjat + piala + nameplate @username
      // tampil utuh di jendela tengah (bebas dari banner JUARA PUNCAK! di atas & CTA di bawah)
      const a = Math.sin(clock * 0.72 * scale) * 0.62
      targetPos.set(Math.sin(a) * 19.0, 18.2, Math.cos(a) * 19.0)
      targetLook.set(0, 16.9, 0)
      targetFov = PANJAT_CAM_FOV
    } else if (runState === 'FAIL_SPLASH') {
      targetPos.set(Math.sin(clock * 1.4) * 1.6, 4.0, 15.8)
      targetLook.set(0, 1.2, 0.6)
    } else if (effectiveMode === 'orbit360' || activeGiftKey === 'kacamata') {
      // Hanya untuk tombol manual Orbit atau Gift kacamata; kecepatan halus ~11 dtk/putaran
      const a = clock * 0.55 * scale
      targetPos.set(Math.sin(a) * 18.5, baseY + 1.4, Math.cos(a) * 18.5)
      targetLook.set(0, Math.max(2.5, heightM + 0.8), 0)
    } else if (effectiveMode === 'closeupHero') {
      targetPos.set(Math.sin(clock * 0.75) * 1.3 * scale, baseY + 0.4, 13.6)
      targetLook.set(0, Math.max(2.2, heightM + 0.7), 0)
      targetFov = PANJAT_CAM_FOV - 3 * scale
    } else if (effectiveMode === 'widePole') {
      targetPos.set(Math.sin(clock * 0.55) * 2.2 * scale, Math.max(6.2, baseY + 1.6), 25.2)
      targetLook.set(0, Math.max(4.0, heightM + 1.2), 0)
      targetFov = PANJAT_CAM_FOV + 2 * scale
    } else if (activeGiftKey === 'corgi') {
      targetPos.set(3.2 * scale, 2.8, 15.2)
      targetLook.set(0, 1.4, 0)
    } else if (effectiveMode === 'summitHero' || activeGiftKey === 'galaxy') {
      targetPos.set(Math.sin(clock * 0.8) * 2.2, Math.max(4.0, heightM - 1.2), 20.5)
      targetLook.set(0, Math.min(17.5, heightM + 3.5), 0)
      targetFov = PANJAT_CAM_FOV + 4 * scale
    } else if (runState === 'BREAK' && restShot && !effectiveMode && !activeGiftKey) {
      const side = restShot === 'left' ? -1 : 1
      targetPos.set(side * 5.2, 4.8, 4.2)
      targetLook.set(side * 5.2, 1.35, -5.1)
      targetFov = PANJAT_CAM_FOV - 2
    } else {
      const swayX = Math.sin(clock * 0.55) * 1.8 * scale
      targetPos.set(swayX, baseY + 1.4, 21.5)
      targetLook.set(0, Math.max(2.6, heightM + 0.8), 0)
    }

    if (shakeAmp > 0.01) {
      targetPos.x += Math.sin(clock * 46) * shakeAmp * scale
      targetPos.y += Math.cos(clock * 52) * shakeAmp * 0.7 * scale
      shakeAmp = Math.max(0, shakeAmp - dt * 1.4)
    }

    const alpha = Math.min(1, dt * 5.2)
    camera.position.lerp(targetPos, alpha)
    currentLook.lerp(targetLook, alpha)
    const nextFov = T.MathUtils.lerp(camera.fov, targetFov, alpha)
    if (Math.abs(nextFov - camera.fov) > 1e-3) {
      camera.fov = nextFov
      camera.updateProjectionMatrix()
    }
    camera.lookAt(currentLook)
    camera.updateMatrixWorld()
  }

  reset()
  return {step, reset, triggerShake}
}
