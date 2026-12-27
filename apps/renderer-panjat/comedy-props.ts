import * as T from 'three'
import type {ClimberComedyTint} from './climber.ts'

/**
 * Properti Komedi Slapstick 3D per Gift & Bebek Karet Kolam Lumpur (Fase B · v1.1.0):
 * Seluruh mesh dialokasi sekali saat inisialisasi (zero `new THREE.Mesh()` di loop gift):
 * - Es Krim: Balok es kristal biru membungkus pemanjat menggigil
 * - Cabai: 2 kepulan api/asap kartun menyembur dari telinga kanan & kiri
 * - Donat: Donat glaze pink bermeises raksasa nyangkut goyang di tubuh pemanjat
 * - Petir: 3 kilatan zap kuning berkedip cepat di sekeliling tubuh
 * - Topi/Topan: 3 cincin pusaran angin kartun berputar
 * - Bebek Karet Kuning 3D: mengapung di kolam lumpur, terpental berputar lucu saat BYUR!
 */
export function createPanjatComedyProps(scene: T.Scene, climberRoot: T.Group) {
  const climberAttach = new T.Group()
  climberAttach.name = 'panjat-comedy-attach'
  climberRoot.add(climberAttach)

  // 1. Balok Es Beku (Es Krim)
  const iceBlock = new T.Group()
  iceBlock.name = 'comedy-ice-block'
  const iceCube = new T.Mesh(
    new T.BoxGeometry(1.18, 1.85, 1.18),
    new T.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0.48,
      depthWrite: false
    })
  )
  iceCube.position.y = 0.96
  const iceRim = new T.Mesh(
    new T.BoxGeometry(1.22, 1.89, 1.22),
    new T.MeshBasicMaterial({color: 0xe0f2fe, wireframe: true, transparent: true, opacity: 0.45})
  )
  iceRim.position.y = 0.96
  iceBlock.add(iceCube, iceRim)
  iceBlock.visible = false
  climberAttach.add(iceBlock)

  // 2. Asap & Api Pedas Telinga (Cabai)
  const spicySteam = new T.Group()
  spicySteam.name = 'comedy-spicy-steam'
  const flameMat = new T.MeshBasicMaterial({color: 0xf97316})
  const tipMat = new T.MeshBasicMaterial({color: 0xfef08a})
  const steamL = new T.Group()
  const steamR = new T.Group()
  for (const [grp, dir] of [[steamL, -1], [steamR, 1]] as const) {
    const c1 = new T.Mesh(new T.ConeGeometry(0.16, 0.55, 7), flameMat)
    c1.rotation.z = dir * -Math.PI / 2
    c1.position.set(dir * 0.72, 1.36, 0)
    const c2 = new T.Mesh(new T.SphereGeometry(0.13, 8, 6), tipMat)
    c2.position.set(dir * 1.05, 1.42, 0)
    grp.add(c1, c2)
    spicySteam.add(grp)
  }
  spicySteam.visible = false
  climberAttach.add(spicySteam)

  // 3. Donat Glaze Pink Bermeises Raksasa (Donat)
  const giantDonut = new T.Group()
  giantDonut.name = 'comedy-giant-donut'
  const dough = new T.Mesh(
    new T.TorusGeometry(0.66, 0.24, 10, 22),
    new T.MeshLambertMaterial({color: 0xd97706})
  )
  dough.rotation.x = Math.PI / 2
  const icing = new T.Mesh(
    new T.TorusGeometry(0.66, 0.21, 8, 22),
    new T.MeshLambertMaterial({color: 0xf472b6})
  )
  icing.rotation.x = Math.PI / 2
  icing.position.y = 0.06
  giantDonut.add(dough, icing)
  const sprinklePalette = [0xfef08a, 0x38bdf8, 0x4ade80, 0xffffff]
  const sprinkleGeo = new T.BoxGeometry(0.05, 0.04, 0.14)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const sp = new T.Mesh(sprinkleGeo, new T.MeshBasicMaterial({color: sprinklePalette[i % sprinklePalette.length]}))
    sp.position.set(Math.cos(a) * 0.66, 0.26, Math.sin(a) * 0.66)
    sp.rotation.y = a + 0.5
    giantDonut.add(sp)
  }
  giantDonut.position.y = 0.78
  giantDonut.visible = false
  climberAttach.add(giantDonut)

  // 4. Kilat Zap Kartun (Petir)
  const zapGroup = new T.Group()
  zapGroup.name = 'comedy-zap'
  const zapMat = new T.MeshBasicMaterial({color: 0xfef08a})
  const zapBars: T.Mesh[] = []
  for (let i = 0; i < 3; i++) {
    const bar = new T.Mesh(new T.OctahedronGeometry(0.24, 0), zapMat)
    bar.scale.set(0.35, 2.2, 0.35)
    const a = (i / 3) * Math.PI * 2
    bar.position.set(Math.cos(a) * 0.72, 1.05, Math.sin(a) * 0.72)
    zapBars.push(bar)
    zapGroup.add(bar)
  }
  zapGroup.visible = false
  climberAttach.add(zapGroup)

  // 5. Pusaran Angin Topan Mini (Topi)
  const windGroup = new T.Group()
  windGroup.name = 'comedy-wind'
  const windMat = new T.MeshBasicMaterial({color: 0xe0f2fe, transparent: true, opacity: 0.75})
  const windRings: T.Mesh[] = []
  for (let i = 0; i < 3; i++) {
    const r = new T.Mesh(new T.TorusGeometry(0.55 + i * 0.22, 0.045, 6, 18, Math.PI * 1.35), windMat)
    r.rotation.x = Math.PI / 2
    r.position.y = 0.35 + i * 0.55
    windRings.push(r)
    windGroup.add(r)
  }
  windGroup.visible = false
  climberAttach.add(windGroup)

  // 6. Bebek Karet Kuning 3D di Kolam Lumpur (terpental lucu saat FAIL_SPLASH!)
  const duck = new T.Group()
  duck.name = 'comedy-rubber-duck'
  const duckYellow = new T.MeshLambertMaterial({color: 0xfacc15})
  const duckBeakMat = new T.MeshLambertMaterial({color: 0xf97316})
  const duckEyeMat = new T.MeshBasicMaterial({color: 0x111827})
  const dBody = new T.Mesh(new T.SphereGeometry(0.32, 12, 10), duckYellow)
  dBody.scale.set(1.2, 0.85, 0.95)
  dBody.position.y = 0.22
  const dHead = new T.Mesh(new T.SphereGeometry(0.22, 12, 10), duckYellow)
  dHead.position.set(0.24, 0.48, 0)
  const dBeak = new T.Mesh(new T.ConeGeometry(0.08, 0.18, 6), duckBeakMat)
  dBeak.rotation.z = -Math.PI / 2
  dBeak.position.set(0.46, 0.45, 0)
  const dEyeL = new T.Mesh(new T.SphereGeometry(0.036, 6, 6), duckEyeMat)
  dEyeL.position.set(0.36, 0.54, 0.14)
  const dEyeR = dEyeL.clone()
  dEyeR.position.z = -0.14
  const dTail = new T.Mesh(new T.ConeGeometry(0.1, 0.18, 5), duckYellow)
  dTail.rotation.z = 0.65
  dTail.position.set(-0.34, 0.34, 0)
  duck.add(dBody, dHead, dBeak, dEyeL, dEyeR, dTail)
  duck.position.set(2.05, 0.08, 1.75)
  duck.rotation.y = -2.3
  scene.add(duck)

  let activeProp: 'none' | 'eskrim' | 'cabai' | 'donat' | 'petir' | 'topi' = 'none'
  let propRemaining = 0
  let duckBounce = -1

  function triggerGift(key: string) {
    if (key === 'eskrim' || key === 'cabai' || key === 'donat' || key === 'petir' || key === 'topi') {
      activeProp = key
      propRemaining = key === 'donat' || key === 'eskrim' ? 3.2 : 2.6
    }
  }

  function triggerMudSplash() {
    duckBounce = 0
  }

  function currentTint(): ClimberComedyTint {
    if (propRemaining <= 0) return 'none'
    if (activeProp === 'cabai') return 'spicy'
    if (activeProp === 'eskrim') return 'frozen'
    if (activeProp === 'petir') return 'zapped'
    return 'none'
  }

  function step(time: number, dt: number) {
    if (propRemaining > 0) {
      propRemaining = Math.max(0, propRemaining - dt)
      if (propRemaining === 0) activeProp = 'none'
    }

    iceBlock.visible = activeProp === 'eskrim'
    spicySteam.visible = activeProp === 'cabai'
    giantDonut.visible = activeProp === 'donat'
    zapGroup.visible = activeProp === 'petir'
    windGroup.visible = activeProp === 'topi'

    if (spicySteam.visible) {
      const pulse = 0.85 + Math.abs(Math.sin(time * 18)) * 0.45
      steamL.scale.set(pulse, pulse, pulse)
      steamR.scale.set(pulse, pulse, pulse)
    }
    if (giantDonut.visible) {
      giantDonut.rotation.y = time * 3.8
      giantDonut.rotation.z = Math.sin(time * 9) * 0.24
      giantDonut.position.y = 0.78 + Math.sin(time * 10) * 0.12
    }
    if (zapGroup.visible) {
      zapGroup.rotation.y = time * 16
      zapBars.forEach((b, i) => {
        b.visible = Math.sin(time * 36 + i * 2) > -0.2
      })
    }
    if (windGroup.visible) {
      windRings.forEach((r, i) => {
        r.rotation.z = time * (8 + i * 3)
      })
    }

    // Bebek karet mengapung santai -> terpental salto lucu saat BYUR!
    if (duckBounce >= 0) {
      duckBounce += dt
      if (duckBounce < 1.35) {
        const f = duckBounce / 1.35
        duck.position.set(2.05 + Math.sin(f * Math.PI) * 0.55, 0.08 + Math.sin(f * Math.PI) * 2.4, 1.75)
        duck.rotation.z = f * Math.PI * 4
        duck.rotation.y = -2.3 + f * Math.PI * 2
      } else {
        duckBounce = -1
        duck.rotation.z = 0
      }
    } else {
      duck.position.set(2.05, 0.08 + Math.sin(time * 3.2) * 0.05, 1.75)
      duck.rotation.y = -2.3 + Math.sin(time * 1.4) * 0.35
      duck.rotation.z = Math.sin(time * 2.8) * 0.12
    }
  }

  function dispose() {
    climberRoot.remove(climberAttach)
    scene.remove(duck)
    const geos = new Set<T.BufferGeometry>()
    const mats = new Set<T.Material>()
    for (const root of [climberAttach, duck]) {
      root.traverse(obj => {
        const m = obj as T.Mesh
        if (m.geometry) geos.add(m.geometry)
        if (m.material) {
          if (Array.isArray(m.material)) m.material.forEach(x => mats.add(x))
          else mats.add(m.material)
        }
      })
    }
    for (const g of geos) g.dispose()
    for (const m of mats) m.dispose()
  }

  return {climberAttach, duck, triggerGift, triggerMudSplash, currentTint, step, dispose}
}
