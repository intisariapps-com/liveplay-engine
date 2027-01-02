import * as T from 'three'

export type CameraGiftScene = {
  eventId: string
  key: string
  kind: 'flower' | 'coffee' | 'party' | 'rain'
}
export type CameraServiceFocus = {id:number;customerX:number;customerZ:number;kind:'regular'|'vip';phase?:'prepare'|'pickup'|'handoff'|'follow'|'return';chefX?:number;chefZ?:number}
export type CameraReminderFocus = {id:string;customerX:number;customerZ:number}

export type CameraManualMode = 'default' | 'iso' | 'closeup' | 'orbit'

export function shouldFrameServiceAsHero(serviceId:number|undefined,autoCam:boolean,mode:CameraManualMode,hasGift:boolean){return Boolean(serviceId&&!hasGift&&(mode==='closeup'||(mode==='default'&&autoCam)))}
export function shouldRenderServiceQueueVisitor(isQueued:boolean,queueIndex:number,isTarget:boolean){return !isQueued||queueIndex<10||isTarget}

export const DEFAULT_CAMERA_FOV = 40
export const DEFAULT_CAMERA_POS: [number, number, number] = [1.4, 10.8, 26.2]
export const DEFAULT_CAMERA_LOOK: [number, number, number] = [0, 2.8, 1.45]

/**
 * Mengelola kamera perspektif siaran 9:16 secara aman (Phase 1 PerspectiveCamera):
 * - sudut default menampilkan papan, koki, empat meja, dan langit lega dengan kedalaman 3D sejati;
 * - idle sway lembut saat sepi;
 * - override acara (corgiTrack, nebula/galaxyTilt, drone 360°, shake teredam, push-in);
 * - kontrol manual operator (default | iso | closeup | orbit) dan pemulihan penuh saat reset.
 */
export function createCameraRig(camera: T.PerspectiveCamera) {
  const basePos = new T.Vector3(...DEFAULT_CAMERA_POS)
  const baseLook = new T.Vector3(...DEFAULT_CAMERA_LOOK)
  const targetPos = basePos.clone()
  const targetLook = baseLook.clone()
  const currentLook = baseLook.clone()

  let eventClock = 0
  let idleClock = 0
  let lastEventId = ''
  let lastServiceId = 0
  let activeServiceId = 0
  let giftBlockedServiceId = 0
  let lastReminderId = ''
  let activeReminderId = ''
  let manualMode: CameraManualMode = 'default'

  function reset() {
    eventClock = 0
    idleClock = 0
    lastEventId = ''
    lastServiceId = 0
    activeServiceId = 0
    giftBlockedServiceId = 0
    lastReminderId = ''
    activeReminderId = ''
    manualMode = 'default'
    targetPos.copy(basePos)
    targetLook.copy(baseLook)
    currentLook.copy(baseLook)
    camera.position.copy(basePos)
    camera.fov = DEFAULT_CAMERA_FOV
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
    corgiX?: number,
    autoCam = true,
    serviceFocus?: CameraServiceFocus,
    reminderFocus?: CameraReminderFocus
  ) {
    if (dt <= 0) return

    idleClock += dt
    const id = giftScene?.eventId ?? ''
    if (id !== lastEventId) {
      lastEventId = id
      eventClock = 0
    }
    eventClock += dt
    if(serviceFocus && serviceFocus.id!==lastServiceId){lastServiceId=serviceFocus.id;giftBlockedServiceId=0}
    if(giftScene&&serviceFocus) giftBlockedServiceId=serviceFocus.id
    activeServiceId=serviceFocus&&serviceFocus.id!==giftBlockedServiceId&&shouldFrameServiceAsHero(serviceFocus.id,autoCam,manualMode,Boolean(giftScene)) ? serviceFocus.id : 0
    if(activeServiceId){activeReminderId='';lastReminderId=''}
    if(giftScene) {activeServiceId=0;activeReminderId=''}
    if(!serviceFocus || serviceFocus.id!==activeServiceId) activeServiceId=0
    if(!reminderFocus || reminderFocus.id!==activeReminderId) activeReminderId=''
    if(!serviceFocus && reminderFocus && !giftScene && manualMode==='default' && autoCam && reminderFocus.id!==lastReminderId){
      activeReminderId=reminderFocus.id
      lastReminderId=reminderFocus.id
    }

    const scale = lowQuality ? 0.45 : 1
    targetPos.copy(basePos)
    targetLook.copy(baseLook)
    let targetFov = DEFAULT_CAMERA_FOV

    if (giftScene) {
      switch (giftScene.key) {
        case 'drone': {
          // Orbit Drone 360° penuh mengelilingi warung selama 8 detik (Blueprint V3)
          const angle = eventClock * ((Math.PI * 2) / 8) * scale
          const radius = Math.hypot(basePos.x, basePos.z - baseLook.z)
          targetPos.set(
            Math.sin(angle) * radius,
            basePos.y + Math.sin(eventClock * 1.6) * 1.15 * scale,
            baseLook.z + Math.cos(angle) * radius
          )
          targetLook.set(0, baseLook.y + 0.35 * scale, baseLook.z - 0.3)
          targetFov = DEFAULT_CAMERA_FOV - 1.5 * scale
          break
        }
        case 'moneygun': {
          // Low-Angle Sultan Hero Sway (identitas unik, tidak sama dengan Orbit Drone 360°)
          targetPos.set(
            basePos.x * 0.4 + Math.sin(eventClock * 1.15) * 4.4 * scale,
            basePos.y - 2.6 * scale,
            basePos.z - 2.4 * scale
          )
          targetLook.set(0, baseLook.y + 1.05 * scale, baseLook.z - 1.1 * scale)
          targetFov = DEFAULT_CAMERA_FOV + 1.4 * scale
          break
        }
        case 'corgi': {
          const trackX = T.MathUtils.clamp((corgiX ?? 0) * 0.85, -3.4, 3.4) * scale
          targetPos.set(
            basePos.x + trackX,
            basePos.y - 2.2 * scale,
            basePos.z - 3.4 * scale
          )
          targetLook.set(trackX * 0.65, baseLook.y - 0.15 * scale, baseLook.z + 0.55 * scale)
          targetFov = DEFAULT_CAMERA_FOV - 0.8 * scale
          break
        }
        case 'galaxy': {
          // Nebula Cam (Benchmark S18): turun lebih rendah lalu mendongak ke langit bintang & nebula
          targetPos.set(
            basePos.x * 0.35 + Math.sin(eventClock * 0.7) * 1.4 * scale,
            basePos.y - 3.8 * scale,
            basePos.z - 2.6 * scale
          )
          targetLook.set(baseLook.x, baseLook.y + 2.6 * scale, baseLook.z - 3.2 * scale)
          targetFov = DEFAULT_CAMERA_FOV + 3.0 * scale
          break
        }
        case 'lightning': {
          const damp = Math.exp(-eventClock * 1.5)
          const amp = 0.34 * scale * (0.35 + 0.65 * damp)
          targetPos.set(
            basePos.x + Math.sin(eventClock * 38) * amp,
            basePos.y + Math.cos(eventClock * 44) * amp * 0.7,
            basePos.z
          )
          targetLook.set(baseLook.x, baseLook.y + 0.85 * scale, baseLook.z - 0.6 * scale)
          break
        }
        case 'giantbakso': {
          // Impact shake tepat pada fase pendaratan bakso raksasa (siklus 0.45)
          const cycle = (eventClock * 0.9) % 1
          const impact = cycle >= 0.43 && cycle <= 0.66 ? Math.exp(-(cycle - 0.43) * 14) : 0.18
          const amp = 0.42 * scale * impact
          targetPos.set(
            basePos.x + Math.sin(eventClock * 42) * amp,
            basePos.y - 0.6 * scale + Math.cos(eventClock * 48) * amp * 0.8,
            basePos.z - 0.8 * scale
          )
          targetLook.set(0, baseLook.y + 0.25 * scale, baseLook.z - 0.2)
          break
        }
        case 'tornado': {
          const damp = Math.exp(-eventClock * 1.4)
          const amp = 0.32 * scale * (0.4 + 0.6 * damp)
          targetPos.set(
            basePos.x + Math.sin(eventClock * 32) * amp,
            basePos.y - 0.4 * scale + Math.cos(eventClock * 36) * amp * 0.7,
            basePos.z + 0.8 * scale
          )
          targetLook.set(0, baseLook.y + 0.55 * scale, baseLook.z - 0.4)
          break
        }
        case 'snow':
        case 'antigrav': {
          // Soft Isometric sedikit mendongak agar langit salju / UFO & panggung tampil utuh
          targetPos.set(
            basePos.x + 4.4 * scale,
            basePos.y - 0.2 * scale,
            basePos.z - 1.6 * scale
          )
          targetLook.set(0, baseLook.y + 0.55 * scale, baseLook.z - 0.45)
          break
        }
        case 'nightparty': {
          // Dolly Sway sinematik lembut untuk Jari Hati / Malam Lampion
          targetPos.set(
            basePos.x + Math.sin(eventClock * 1.05) * 2.6 * scale,
            basePos.y - 0.7 * scale + Math.sin(eventClock * 0.75) * 0.28 * scale,
            basePos.z - 1.1 * scale
          )
          targetLook.set(0, baseLook.y + 0.65 * scale, baseLook.z - 0.5)
          break
        }
        case 'chili': {
          // Hero Medium Close-Up ke wajah koki & semburan api (lega, tidak memotong hologram)
          targetPos.set(0.45, basePos.y - 3.3 * scale, basePos.z - 8.4 * scale)
          targetLook.set(-0.18, baseLook.y + 0.55 * scale, baseLook.z - 2.3 * scale)
          targetFov = DEFAULT_CAMERA_FOV - 1.5 * scale
          break
        }
        case 'rose': {
          // Medium Romantic Sway — ramah hologram & memperlihatkan hujan kelopak mawar penuh
          targetPos.set(
            basePos.x * 0.45 + Math.sin(eventClock * 1.1) * 1.85 * scale,
            basePos.y - 1.8 * scale,
            basePos.z - 4.8 * scale
          )
          targetLook.set(0, baseLook.y + 0.55 * scale, baseLook.z - 1.2 * scale)
          targetFov = DEFAULT_CAMERA_FOV - 1.2 * scale
          break
        }
        case 'coffee': {
          // Front Hero energik dengan push-in mantap untuk Coffee Turbo 2×
          targetPos.set(basePos.x * 0.75, basePos.y - 0.9 * scale, basePos.z - 2.4 * scale)
          targetLook.set(baseLook.x, baseLook.y + 0.45 * scale, baseLook.z - 0.5 * scale)
          targetFov = DEFAULT_CAMERA_FOV - 1.4 * scale
          break
        }
        default: {
          targetFov = DEFAULT_CAMERA_FOV - 0.8 * scale
          break
        }
      }
    } else if (manualMode === 'iso') {
      // Iso View 3D sinematik ala HTML V3
      targetPos.set(
        basePos.x + 6.4 * scale + Math.sin(idleClock * 0.45) * 0.35 * scale,
        basePos.y + 0.4 * scale,
        basePos.z - 2.6 * scale
      )
      targetLook.set(0, baseLook.y - 0.1, baseLook.z - 0.25)
    } else if (activeServiceId && serviceFocus) {
      // Hero Close-Up saat prepare/pickup/handoff, lalu tarik keluar (pull-out) mengikuti avatar saat follow/return.
      const vip=serviceFocus.kind==='vip'
      const pullingOut=serviceFocus.phase==='follow'||serviceFocus.phase==='return'
      const chefRoute=vip&&serviceFocus.phase!=='handoff'&&serviceFocus.chefX!==undefined
      const x=chefRoute?serviceFocus.chefX!:serviceFocus.customerX
      const z=chefRoute?(serviceFocus.chefZ??serviceFocus.customerZ):serviceFocus.customerZ
      if(pullingOut){
        targetPos.set(basePos.x*.65+x*.35,basePos.y-1.2*scale,Math.max(basePos.z-3.4,z+18.5))
        targetLook.set(x*.42,baseLook.y+.1*scale,z*.3+baseLook.z*.45)
        targetFov=DEFAULT_CAMERA_FOV+2
      }else{
        targetPos.set(.45+x*.18,basePos.y-4.4*scale,z+15.2)
        targetLook.set(x*.5,baseLook.y+.35*scale,z-.35)
        targetFov=46
      }
    } else if (manualMode === 'closeup') {
      targetPos.set(0.45, basePos.y - 4.4 * scale, basePos.z - 12.2 * scale)
      targetLook.set(0, baseLook.y + 0.55 * scale, baseLook.z - 2.8 * scale)
      targetFov = DEFAULT_CAMERA_FOV - 2.5 * scale
    } else if (manualMode === 'orbit') {
      const angle = Math.sin(idleClock * 0.85) * 0.42 * scale
      const radius = Math.hypot(basePos.x, basePos.z - baseLook.z)
      targetPos.set(
        Math.sin(angle) * radius,
        basePos.y + Math.sin(idleClock * 1.1) * 0.75 * scale,
        baseLook.z + Math.cos(angle) * radius
      )
    } else if(activeReminderId&&reminderFocus){
      targetPos.set(.4+reminderFocus.customerX*.3,7.6,23)
      targetLook.set(reminderFocus.customerX*.58,1.7,reminderFocus.customerZ*.3-.7)
      targetFov=46
    } else if (!autoCam) {
      // Sakelar Auto-Cam OFF (Lapis 3 Blueprint V3): kunci tenang di Front Hero
      targetPos.copy(basePos)
      targetLook.copy(baseLook)
    } else {
      // Auto-Director Lapis 1 (Blueprint V3): berganti halus tiap 13 dtk antar 3 sudut aman
      const slot = Math.floor(idleClock / 13) % 3
      if (slot === 2) {
        // Soft Isometric
        targetPos.set(
          basePos.x + 4.2 * scale + Math.sin(idleClock * 0.4) * 0.28 * scale,
          basePos.y + 0.25 * scale,
          basePos.z - 1.6 * scale
        )
        targetLook.set(0, baseLook.y - 0.05, baseLook.z - 0.15)
      } else if (slot === 1) {
        // Dolly Sway kiri-kanan lembut
        targetPos.set(
          basePos.x + Math.sin(idleClock * 0.62) * 1.45 * scale,
          basePos.y + Math.sin(idleClock * 0.42) * 0.24 * scale,
          basePos.z
        )
      } else {
        // Front Hero dengan sway sangat halus
        targetPos.set(
          basePos.x + Math.sin(idleClock * 0.55) * 0.42 * scale,
          basePos.y + Math.sin(idleClock * 0.38) * 0.18 * scale,
          basePos.z
        )
      }
    }

    const alpha = Math.min(1, dt * (giftScene || manualMode !== 'default' ? 6.5 : 4.2))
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
  return {step, reset, setManualMode}
}
