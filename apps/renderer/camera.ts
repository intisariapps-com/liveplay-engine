import * as T from 'three'

export type CameraGiftScene = {
  eventId: string
  key: string
  kind: 'flower' | 'coffee' | 'party' | 'rain'
}

export const DEFAULT_CAMERA_FRUSTUM = 5.65
export const DEFAULT_CAMERA_POS: [number, number, number] = [0.9, 11.8, 28.05]
export const DEFAULT_CAMERA_LOOK: [number, number, number] = [0, 1.55, 1.45]

/**
 * Mengelola kamera ortografik siaran 9:16 secara aman:
 * - sudut default tetap menampilkan papan, koki, empat meja, dan HUD;
 * - override acara dibatasi amplitudonya dan dikurangi pada kualitas rendah;
 * - selalu pulih mulus ke default setelah acara berakhir atau reset seketika.
 */
export function createCameraRig(camera: T.OrthographicCamera) {
  const basePos = new T.Vector3(...DEFAULT_CAMERA_POS)
  const baseLook = new T.Vector3(...DEFAULT_CAMERA_LOOK)
  const targetPos = basePos.clone()
  const targetLook = baseLook.clone()
  const currentLook = baseLook.clone()

  let eventClock = 0
  let lastEventId = ''

  function reset() {
    eventClock = 0
    lastEventId = ''
    targetPos.copy(basePos)
    targetLook.copy(baseLook)
    currentLook.copy(baseLook)
    camera.position.copy(basePos)
    camera.zoom = 1
    camera.lookAt(baseLook)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }

  function step(dt: number, giftScene: CameraGiftScene | null | undefined, lowQuality: boolean) {
    if (dt <= 0) return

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
          const angle = Math.sin(eventClock * 1.45) * 0.28 * scale
          const radius = Math.hypot(basePos.x, basePos.z - baseLook.z)
          targetPos.set(
            Math.sin(angle) * radius,
            basePos.y + Math.sin(eventClock * 1.9) * 0.65 * scale,
            baseLook.z + Math.cos(angle) * radius
          )
          targetZoom = 1 + 0.04 * scale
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
        case 'galaxy':
        case 'moneygun': {
          targetZoom = 1 + 0.055 * scale
          targetLook.set(baseLook.x, baseLook.y + 0.22 * scale, baseLook.z - 0.35 * scale)
          break
        }
        default: {
          targetZoom = 1 + 0.025 * scale
          break
        }
      }
    }

    const alpha = Math.min(1, dt * (giftScene ? 7.5 : 5.5))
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
  return {step, reset}
}
