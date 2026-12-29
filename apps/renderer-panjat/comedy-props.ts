import * as T from 'three'
import type {ClimberComedyTint} from './climber.ts'

/**
 * Properti Komedi Slapstick 3D 100% Tema 17-an (Zero Makanan/Hewan) & Bebek Karet Kolam Lumpur:
 * Seluruh mesh dialokasi sekali saat inisialisasi (zero `new THREE.Mesh()` di loop gift):
 * - Kabut Embun Dingin (key `eskrim`): Balok embun biru dingin membekukan pemanjat
 * - Obor & Petasan 17-an (key `cabai`): 2 semburan api obor menyembur di sisi kepala
 * - Ember & Ring Oli Hitam 17-an (key `donat`): Ring oli hitam mengkilap + tetesan oli membelit pemanjat
 * - Petir: 3 kilatan zap kuning berkedip cepat di sekeliling tubuh
 * - Topi/Topan: 3 cincin pusaran angin kartun berputar
 * - Aura VIP (key `parfum`): Kabut kilau emas-merah putih melingkar
 * - Kapur Putih 3D (key `jarihati`): lingkar kapur putih 3D berputar saat oli berkurang
 * - Roket / Kembang Api 17-an (key `galaxy`/`moneygun`): Jetpack roket merah-emas di punggung pemanjat
 * - Bebek Karet Kuning 3D: mengapung di kolam lumpur, terpental berputar lucu saat BYUR!
 */
export function createPanjatComedyProps(
  scene: T.Scene,
  climberRoot: T.Group,
  climberBody?: T.Group,
  climberHead?: T.Group
) {
  const attachParent = climberBody ?? climberRoot
  const climberAttach = new T.Group()
  climberAttach.name = 'panjat-comedy-attach'
  attachParent.add(climberAttach)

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

  // 2. Asap & Api Pedas Telinga (Cabai) — ditempel langsung ke headGroup agar pas di kedua telinga!
  const spicySteam = new T.Group()
  spicySteam.name = 'comedy-spicy-steam'
  const flameMat = new T.MeshBasicMaterial({color: 0xf97316})
  const tipMat = new T.MeshBasicMaterial({color: 0xfef08a})
  const steamL = new T.Group()
  const steamR = new T.Group()
  const earY = climberHead ? 0.04 : 1.36
  const earX = climberHead ? 0.48 : 0.72
  for (const [grp, dir] of [[steamL, -1], [steamR, 1]] as const) {
    const c1 = new T.Mesh(new T.ConeGeometry(0.14, 0.50, 7), flameMat)
    c1.rotation.z = dir * -Math.PI / 2
    c1.position.set(dir * earX, earY, 0)
    const c2 = new T.Mesh(new T.SphereGeometry(0.11, 8, 6), tipMat)
    c2.position.set(dir * (earX + 0.30), earY + 0.05, 0)
    grp.add(c1, c2)
    spicySteam.add(grp)
  }
  spicySteam.visible = false
  ;(climberHead ?? climberAttach).add(spicySteam)

  // 3. Ember & Cincin Oli Hitam 17-an (menggantikan aset makanan lama)
  const giantDonut = new T.Group()
  giantDonut.name = 'comedy-oil-ring'
  const oilRing = new T.Mesh(
    new T.TorusGeometry(0.64, 0.22, 10, 22),
    new T.MeshStandardMaterial({color: 0x1c1917, roughness: 0.14, metalness: 0.65})
  )
  oilRing.rotation.x = Math.PI / 2
  const oilGloss = new T.Mesh(
    new T.TorusGeometry(0.64, 0.18, 8, 22),
    new T.MeshStandardMaterial({color: 0x451a03, roughness: 0.1, metalness: 0.75})
  )
  oilGloss.rotation.x = Math.PI / 2
  oilGloss.position.y = 0.06
  giantDonut.add(oilRing, oilGloss)
  const dropGeo = new T.SphereGeometry(0.08, 7, 6)
  const dropMat = new T.MeshStandardMaterial({color: 0x0c0a09, roughness: 0.12, metalness: 0.7})
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const dr = new T.Mesh(dropGeo, dropMat)
    dr.scale.set(0.85, 1.45, 0.85)
    dr.position.set(Math.cos(a) * 0.66, -0.16, Math.sin(a) * 0.66)
    giantDonut.add(dr)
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

  // 6. Kabut Kilau Parfum VIP (Parfum)
  const perfumeMist = new T.Group()
  perfumeMist.name = 'comedy-perfume-mist'
  const mistMat = new T.MeshBasicMaterial({color: 0xf472b6, transparent: true, opacity: 0.62})
  const mistGoldMat = new T.MeshBasicMaterial({color: 0xfef08a, transparent: true, opacity: 0.78})
  const mistOrbs: T.Mesh[] = []
  const orbGeo = new T.SphereGeometry(0.11, 8, 6)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    const orb = new T.Mesh(orbGeo, i % 2 === 0 ? mistMat : mistGoldMat)
    orb.position.set(Math.cos(a) * 0.72, 0.55 + (i % 3) * 0.38, Math.sin(a) * 0.72)
    mistOrbs.push(orb)
    perfumeMist.add(orb)
  }
  perfumeMist.visible = false
  climberAttach.add(perfumeMist)

  // Kapur Jari Hati: tiga cincin putih muncul di sekitar badan, tidak memakai partikel baru per gift.
  const chalkHalo = new T.Group()
  chalkHalo.name = 'comedy-chalk-halo'
  const chalkMat = new T.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.82})
  for (let i = 0; i < 3; i++) {
    const ring = new T.Mesh(new T.TorusGeometry(0.55 + i * 0.13, 0.035, 6, 24), chalkMat)
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.4 + i * 0.4
    chalkHalo.add(ring)
  }
  chalkHalo.visible = false
  climberAttach.add(chalkHalo)

  // 7. Jetpack Roket 17-an (Galaxy / Money Gun)
  const jetpack = new T.Group()
  jetpack.name = 'comedy-jetpack'
  const tankMat = new T.MeshLambertMaterial({color: 0xdc2626})
  const capMat = new T.MeshLambertMaterial({color: 0xfacc15})
  const jetFlameMat = new T.MeshBasicMaterial({color: 0xf97316})
  const jetFlames: T.Mesh[] = []
  for (const sx of [-0.15, 0.15]) {
    const tank = new T.Mesh(new T.CylinderGeometry(0.10, 0.10, 0.52, 10), tankMat)
    tank.position.set(sx, 0.74, -0.36)
    const cap = new T.Mesh(new T.ConeGeometry(0.10, 0.16, 10), capMat)
    cap.position.set(sx, 1.08, -0.36)
    const fl = new T.Mesh(new T.ConeGeometry(0.09, 0.42, 7), jetFlameMat)
    fl.rotation.x = Math.PI
    fl.position.set(sx, 0.28, -0.36)
    jetFlames.push(fl)
    jetpack.add(tank, cap, fl)
  }
  jetpack.visible = false
  climberAttach.add(jetpack)

  // 8. Bebek Karet Kuning 3D di Kolam Lumpur (terpental lucu saat FAIL_SPLASH!)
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

  let activeProp: 'none' | 'eskrim' | 'cabai' | 'donat' | 'petir' | 'topi' | 'parfum' | 'chalk' | 'jetpack' = 'none'
  let propRemaining = 0
  let duckBounce = -1

  function triggerGift(key: string) {
    if (key === 'eskrim' || key === 'cabai' || key === 'donat' || key === 'petir' || key === 'topi' || key === 'parfum') {
      activeProp = key
      propRemaining = key === 'donat' || key === 'eskrim' ? 3.2 : 2.6
    } else if (key === 'galaxy' || key === 'moneygun') {
      activeProp = 'jetpack'
      propRemaining = 3.0
    } else if (key === 'jarihati') {
      activeProp = 'chalk'
      propRemaining = 2.6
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
    perfumeMist.visible = activeProp === 'parfum'
    chalkHalo.visible = activeProp === 'chalk'
    jetpack.visible = activeProp === 'jetpack'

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
    if (perfumeMist.visible) {
      perfumeMist.rotation.y = time * 3.2
      mistOrbs.forEach((o, i) => {
        const s = 0.85 + Math.sin(time * 8 + i) * 0.35
        o.scale.setScalar(s)
      })
    }
    if (chalkHalo.visible) chalkHalo.rotation.y = time * 4.5
    if (jetpack.visible) {
      const flScale = 0.8 + Math.abs(Math.sin(time * 28)) * 0.75
      for (const fl of jetFlames) fl.scale.set(1, flScale, 1)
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
    climberAttach.parent?.remove(climberAttach)
    spicySteam.parent?.remove(spicySteam)
    scene.remove(duck)
    const geos = new Set<T.BufferGeometry>()
    const mats = new Set<T.Material>()
    for (const root of [climberAttach, spicySteam, duck]) {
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
