import * as T from 'three'

export type CameraGiftScene = {
  eventId: string
  key: string
  kind: 'flower' | 'coffee' | 'party' | 'rain'
}

export type CameraManualMode = 'default' | 'closeup' | 'orbit'

export const DEFAULT_CAMERA_FRUSTUM = 5.65
export const DEFAULT_CAMERA_POS: [number, number, number] = [0.9, 11.8, 28.05]
export const DEFAULT_CAMERA_LOOK: [number, number, number] = [0, 1.55, 1.45]

/**
 * Mengelola kamera ortografik siaran 9:16 secara aman (Hybrid Camera Phase B):
 * - sudut default tetap menampilkan papan, koki, empat meja, dan HUD;
 * - idle sway lembut saat sepi;
 * - override acara (corgiTrack, galaxyTilt, drone 360°, shake teredam, zoom);
 * - kontrol manual operator (default | closeup | orbit) dan pemulihan penuh saat reset.
 */
export function createCameraRig(camera: T.OrthographicCamera) {
  const basePos = new T.Vector3(...DEFAULT_CAMERA_POS)
  const baseLook = new T.Vector3(...DEFAULT_CAMERA_LOOK)
  const targetPos = basePos.clone()
  const targetLook = baseLook.clone()
  const currentLook = baseLook.clone()

  let eventClock = 0
  let idleClock = 0
  let lastEventId = ''
  let manualMode: CameraManualMode = 'default'

  function reset() {
    eventClock = 0
    idleClock = 0
    lastEventId = ''
    manualMode = 'default'
    targetPos.copy(basePos)
    targetLook.copy(baseLook)
    currentLook.copy(baseLook)
    camera.position.copy(basePos)
    camera.zoom = 1
    camera.lookAt(baseLook)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }

  function setManualMode(mode: CameraManualMode) {
    manualMode = mode
  }

  function step(
    dt: number,
    giftScene: CameraGiftScene | null | undefined,
    lowQuality: boolean,
    corgiX?: number
  ) {
    if (dt <= 0) return

    idleClock += dt
    const id = giftScene?.eventId ?? ''
    if (id !== lastEventId) {
      lastEventId = id
      eventClock = 0
    }
    eventClock += dt

    const scale = lowQuality ? 0.45 : 1
    targetPos.copy(basePos)
    targetLook.copy(baseLook)
    let targetZoom = 1

    if (giftScene) {
      switch (giftScene.key) {
        case 'drone': {
          const angle = Math.sin(eventClock * 1.65) * 0.36 * scale
          const radius = Math.hypot(basePos.x, basePos.z - baseLook.z)
          targetPos.set(
            Math.sin(angle) * radius,
            basePos.y + Math.sin(eventClock * 1.9) * 0.75 * scale,
            baseLook.z + Math.cos(angle) * radius
          )
          targetZoom = 1 + 0.045 * scale
          break
        }
        case 'corgi': {
          const trackX = T.MathUtils.clamp((corgiX ?? 0) * 0.55, -2.4, 2.4) * scale
          targetPos.set(basePos.x + trackX, basePos.y - 0.65 * scale, basePos.z)
          targetLook.set(trackX * 0.65, baseLook.y - 0.25 * scale, baseLook.z + 0.35 * scale)
          targetZoom = 1 + 0.05 * scale
          break
        }
        case 'galaxy': {
          targetPos.set(basePos.x * 0.5, basePos.y - 0.85 * scale, basePos.z)
          targetLook.set(baseLook.x, baseLook.y + 0.95 * scale, baseLook.z - 0.85 * scale)
          targetZoom = 1 + 0.075 * scale
          break
        }
        case 'lightning':
        case 'giantbakso':
        case 'tornado': {
          const damp = Math.exp(-eventClock * 1.6)
          const amp = 0.28 * scale * (0.35 + 0.65 * damp)
          targetPos.set(
            basePos.x + Math.sin(eventClock * 38) * amp,
            basePos.y + Math.cos(eventClock * 44) * amp * 0.7,
            basePos.z
          )
          break
        }
        case 'rose':
        case 'coffee':
        case 'chili':
        case 'moneygun': {
          targetZoom = 1 + 0.06 * scale
          targetLook.set(baseLook.x, baseLook.y + 0.22 * scale, baseLook.z - 0.35 * scale)
          break
        }
        default: {
          targetZoom = 1 + 0.025 * scale
          break
        }
      }
    } else if (manualMode === 'closeup') {
      targetPos.set(0.25, basePos.y - 1.1 * scale, basePos.z)
      targetLook.set(0, baseLook.y + 0.45 * scale, baseLook.z - 1.4 * scale)
      targetZoom = 1 + 0.18 * scale
    } else if (manualMode === 'orbit') {
      const angle = Math.sin(idleClock * 0.9) * 0.34 * scale
      const radius = Math.hypot(basePos.x, basePos.z - baseLook.z)
      targetPos.set(
        Math.sin(angle) * radius,
        basePos.y + Math.sin(idleClock * 1.2) * 0.45 * scale,
        baseLook.z + Math.cos(angle) * radius
      )
    } else {
      // Idle cinematic sway halus saat sepi
      targetPos.set(
        basePos.x + Math.sin(idleClock * 0.55) * 0.32 * scale,
        basePos.y + Math.sin(idleClock * 0.38) * 0.14 * scale,
        basePos.z
      )
    }

    const alpha = Math.min(1, dt * (giftScene || manualMode !== 'default' ? 7.5 : 4.5))
    camera.position.lerp(targetPos, alpha)
    currentLook.lerp(targetLook, alpha)
    const nextZoom = T.MathUtils.lerp(camera.zoom, targetZoom, alpha)
    if (Math.abs(nextZoom - camera.zoom) > 1e-4) {
      camera.zoom = nextZoom
      camera.updateProjectionMatrix()
    }
    camera.lookAt(currentLook)
    camera.updateMatrixWorld()
  }

  reset()
  return {step, reset, setManualMode}
}
