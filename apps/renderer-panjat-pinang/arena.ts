import {createCharacterCloth} from './character-cloth.ts'
import {createPanjatVillage} from './village.ts'
import * as T from 'three'
import type {PanjatTimeOfDay} from '../../packages/client/panjat-pinang.ts'

const SKY_GRADIENT: Record<PanjatTimeOfDay, string> = {
  day: 'linear-gradient(180deg,#38bdf8,#bae6fd 42%,#fef3c7 68%,#4ade80 100%)',
  sunset: 'linear-gradient(180deg,#4c1d95,#c2410c 36%,#fb923c 64%,#fde68a 100%)',
  night: 'linear-gradient(180deg,#020617,#0f172a 46%,#1e1b4b 78%,#312e81 100%)'
}

const LIGHT_PRESET: Record<PanjatTimeOfDay, {sunHex: number; sunInt: number; hemiSky: number; hemiGround: number; hemiInt: number; fogHex: number}> = {
  day: {sunHex: 0xfff5e0, sunInt: 1.9, hemiSky: 0xe0f2fe, hemiGround: 0x86efac, hemiInt: 1.65, fogHex: 0xbfe9fe},
  sunset: {sunHex: 0xfb923c, sunInt: 1.75, hemiSky: 0xfdba74, hemiGround: 0x7c2d12, hemiInt: 1.35, fogHex: 0xfdba74},
  night: {sunHex: 0xc7d2fe, sunInt: 1.45, hemiSky: 0x818cf8, hemiGround: 0x334155, hemiInt: 1.75, fogHex: 0x1e1b4b}
}

type ChibiSpectator = {
  root: T.Group
  baseX: number
  baseZ: number
  armL: T.Group
  armR: T.Group
  head: T.Group
  eyes: T.Group
  seed: number
  shirtMat: T.MeshLambertMaterial
  baseColor: number
  crown: T.Group
  aura: T.Mesh
  vipUserId: string
  vipRank: number
  vipUsername: string
  vipTalking: boolean
}

export type VipCrowdAnchor = {
  rank: number
  userId: string
  username: string
  headWorldPos: T.Vector3
}

/** Urutan slot bundaran paling bersih & bebas overlap chat TikTok kiri-bawah / kartu Antrian kanan-bawah */
const VIP_SLOT_ORDER = [4, 1, 3, 2] as const

const RAIN_COUNT = 60

/**
 * Arena Desa 17-an Prosedural Low-Poly Hidup & Gemas:
 * - Kolam lumpur + 2 cincin riak BYUR! + 5 gelembung lumpur meletup
 * - Gapura bambu merah-putih + bendera berkibar + 4 lampion hangat saat senja/malam
 * - 6 Penonton Chibi Desa berkarakter + blob shadow menapak rumput
 * - 4 Awan low-poly (berubah mendung saat badai) + 60 rintik hujan 3D + 42 Bintang malam + Fog atmosfer
 */
export function createPanjatArena(
  scene: T.Scene,
  stage: HTMLElement | null,
  sun: T.DirectionalLight,
  hemi: T.HemisphereLight
) {
  const group = new T.Group()
  group.name = 'panjat-arena'

  // Lapangan rumput + tepi kolam lumpur
  const grass = new T.Mesh(
    new T.CylinderGeometry(24, 24, 0.35, 28),
    new T.MeshLambertMaterial({color: 0x4d9c48})
  )
  grass.position.y = -0.2
  group.add(grass)

  const mudRim = new T.Mesh(
    new T.TorusGeometry(3.45, 0.24, 8, 24),
    new T.MeshLambertMaterial({color: 0x78350f})
  )
  mudRim.rotation.x = Math.PI / 2
  mudRim.position.y = 0.04
  group.add(mudRim)

  const mudPool = new T.Mesh(
    new T.CylinderGeometry(3.35, 3.35, 0.14, 24),
    new T.MeshStandardMaterial({color: 0x5c361c, roughness: 0.28, metalness: 0.08})
  )
  mudPool.position.y = 0.01
  group.add(mudPool)

  // 5 Gelembung lumpur meletup-letup lucu di kolam lumpur
  const bubbleGeo = new T.SphereGeometry(0.18, 8, 6)
  const bubbleMat = new T.MeshStandardMaterial({color: 0x7c4a26, roughness: 0.2, metalness: 0.12})
  const mudBubbles: {mesh: T.Mesh; phase: number; speed: number}[] = [
    [-1.7, 1.3], [-1.2, -1.6], [1.4, -1.4], [0.8, 2.2], [-2.2, -0.3]
  ].map(([bx, bz], i) => {
    const m = new T.Mesh(bubbleGeo, bubbleMat)
    m.position.set(bx, 0.07, bz)
    group.add(m)
    return {mesh: m, phase: i * 1.3, speed: 0.9 + (i % 3) * 0.25}
  })

  // 2 cincin riak lumpur saat FAIL_SPLASH
  const rippleGeo = new T.RingGeometry(0.45, 0.65, 24)
  const rippleMats = [
    new T.MeshBasicMaterial({color: 0xd6b08c, transparent: true, opacity: 0, side: T.DoubleSide}),
    new T.MeshBasicMaterial({color: 0x92400e, transparent: true, opacity: 0, side: T.DoubleSide})
  ]
  const ripples = rippleMats.map(mat => {
    const m = new T.Mesh(rippleGeo, mat)
    m.rotation.x = -Math.PI / 2
    m.position.y = 0.11
    m.visible = false
    group.add(m)
    return m
  })

  // Gapura bambu merah-putih di belakang arena
  const bambooMat = new T.MeshLambertMaterial({color: 0xb45309})
  const redMat = new T.MeshLambertMaterial({color: 0xdc2626})
  const whiteMat = new T.MeshLambertMaterial({color: 0xfffbeb})
  for (const side of [-1, 1]) {
    const pillar = new T.Mesh(new T.CylinderGeometry(0.18, 0.22, 6.2, 8), bambooMat)
    pillar.position.set(side * 4.4, 3.1, -4.8)
    group.add(pillar)
    const accent = new T.Mesh(new T.BoxGeometry(0.55, 0.45, 0.55), side < 0 ? redMat : whiteMat)
    accent.position.set(side * 4.4, 6.2, -4.8)
    group.add(accent)
  }
  const archTop = new T.Mesh(new T.BoxGeometry(9.4, 0.65, 0.35), redMat)
  archTop.position.set(0, 6.0, -4.8)
  const archStripe = new T.Mesh(new T.BoxGeometry(9.4, 0.26, 0.38), whiteMat)
  archStripe.position.set(0, 5.55, -4.8)
  group.add(archTop, archStripe)

  // 4 Lampion 17-an gantung di gapura (menyala hangat saat senja & malam)
  const lanternMat = new T.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.15,
    roughness: 0.4
  })
  const lanternGeo = new T.SphereGeometry(0.24, 10, 8)
  const lanterns: T.Mesh[] = []
  for (const lx of [-3.4, -1.2, 1.2, 3.4]) {
    const lt = new T.Mesh(lanternGeo, lanternMat)
    lt.scale.set(1, 1.2, 1)
    lt.position.set(lx, 4.95, -4.55)
    lanterns.push(lt)
    group.add(lt)
  }

  // Bendera merah-putih berkibar
  const flagMeshes: T.Mesh[] = []
  for (let i = 0; i < 6; i++) {
    const x = -4.0 + i * 1.6
    const f = new T.Mesh(
      new T.PlaneGeometry(0.65, 0.42),
      new T.MeshBasicMaterial({color: i % 2 === 0 ? 0xef4444 : 0xffffff, side: T.DoubleSide})
    )
    f.position.set(x, 5.2, -4.6)
    flagMeshes.push(f)
    group.add(f)
  }

  // 6 Penonton Chibi Desa Berkarakter + blob shadow menapak rumput
  const crowdGroup = new T.Group()
  crowdGroup.name = 'panjat-crowd'
  const cloth = createCharacterCloth()
  const crowdPalette = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xa855f7, 0xec4899]
  const crowdBase: [number, number][] = [
    [-4.3, 1.4], [-3.8, -1.6], [-2.5, -3.2],
    [2.5, -3.2], [3.8, -1.6], [4.3, 1.4]
  ]
  const skinMat = new T.MeshLambertMaterial({color: 0xffd2a6})
  const eyeMat = new T.MeshBasicMaterial({color: 0x111827})
  const blushMat = new T.MeshBasicMaterial({color: 0xfb7185})
  const stickMat = new T.MeshBasicMaterial({color: 0xfef3c7})
  const flagSmallRed = new T.MeshBasicMaterial({color: 0xef4444, side: T.DoubleSide})
  const pomMat = new T.MeshBasicMaterial({color: 0xfacc15})
  const shadowGeo = new T.CircleGeometry(0.42, 12)
  const shadowMat = new T.MeshBasicMaterial({color: 0x0f172a, transparent: true, opacity: 0.24, depthWrite: false})

  const bodyGeo = new T.SphereGeometry(0.32, 10, 8)
  const headGeo = new T.SphereGeometry(0.32, 12, 10)
  const armGeo = new T.CylinderGeometry(0.065, 0.06, 0.34, 6)
  const eyeGeo = new T.SphereGeometry(0.048, 8, 6)
  const hairGeo = new T.SphereGeometry(0.326, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.46)
  const hairMat = new T.MeshLambertMaterial({color: 0x2c211e})
  const shortsMat = new T.MeshLambertMaterial({color: 0x263651})
  const shortsGeo = new T.CylinderGeometry(0.22, 0.24, 0.22, 10)
  const shoeMat = new T.MeshLambertMaterial({color: 0xfff4dd})
  const shoeGeo = new T.SphereGeometry(0.115, 8, 6)
  const shineGeo = new T.SphereGeometry(0.018, 6, 5)
  const bandGeo = new T.TorusGeometry(0.30, 0.025, 5, 15)
  const smileGeo = new T.TorusGeometry(0.043, 0.011, 5, 10, Math.PI)
  const smileMat = new T.MeshBasicMaterial({color: 0x7f1d1d})
  const blushGeo = new T.SphereGeometry(0.045, 6, 6)
  const crownBaseGeo = new T.CylinderGeometry(0.22, 0.18, 0.14, 7)
  const crownTipGeo = new T.ConeGeometry(0.065, 0.14, 5)
  const crownMat = new T.MeshStandardMaterial({color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.55})
  const auraGeo = new T.RingGeometry(0.46, 0.64, 20)
  const auraMat = new T.MeshBasicMaterial({color: 0xfde047, side: T.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false})

  const spectators: ChibiSpectator[] = crowdBase.map(([x, z], i) => {
    const sp = new T.Group()
    const baseColor = crowdPalette[i % crowdPalette.length]
    const shirtMat = new T.MeshLambertMaterial({color: baseColor, map: cloth})
    const shirt = new T.Mesh(bodyGeo, shirtMat)
    shirt.scale.set(0.91, 1.02, 0.85)
    shirt.position.y = 0.57
    const shorts = new T.Mesh(shortsGeo, shortsMat)
    shorts.position.y = 0.31
    const shoes = new T.Group()
    for (const side of [-1, 1]) {
      const shoe = new T.Mesh(shoeGeo, shoeMat)
      shoe.position.set(side * 0.13, 0.10, 0.08)
      shoe.scale.set(0.93, 0.73, 1.18)
      shoes.add(shoe)
    }

    const head = new T.Group()
    head.position.y = 1.10
    const hMesh = new T.Mesh(headGeo, skinMat)
    const eL = new T.Mesh(eyeGeo, eyeMat)
    eL.position.set(-0.11, 0.03, 0.28)
    const eR = new T.Mesh(eyeGeo, eyeMat)
    eR.position.set(0.11, 0.03, 0.28)
    const bL = new T.Mesh(blushGeo, blushMat)
    bL.position.set(-0.19, -0.05, 0.24)
    const bR = new T.Mesh(blushGeo, blushMat)
    bR.position.set(0.19, -0.05, 0.24)
    const crown = new T.Group()
    crown.position.y = 0.34
    const cBase = new T.Mesh(crownBaseGeo, crownMat)
    crown.add(cBase)
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2
      const tip = new T.Mesh(crownTipGeo, crownMat)
      tip.position.set(Math.cos(a) * 0.14, 0.11, Math.sin(a) * 0.14)
      crown.add(tip)
    }
    crown.visible = false
    const eyes = new T.Group()
    eyes.add(eL, eR)
    for (const eye of [eL, eR]) {
      const glint = new T.Mesh(shineGeo, shoeMat)
      glint.position.set(eye.position.x + 0.014, 0.044, 0.325)
      eyes.add(glint)
    }
    const hair = new T.Mesh(hairGeo, hairMat)
    hair.position.y = 0.024
    const band = new T.Mesh(bandGeo, i % 2 ? shoeMat : flagSmallRed)
    band.rotation.x = Math.PI / 2
    band.position.y = 0.12
    const smile = new T.Mesh(smileGeo, smileMat)
    smile.rotation.z = Math.PI
    smile.position.set(0, -0.065, 0.307)
    head.add(hMesh, hair, band, eyes, smile, bL, bR, crown)

    const armL = new T.Group()
    armL.position.set(-0.26, 0.72, 0)
    const aL = new T.Mesh(armGeo, skinMat)
    aL.position.y = 0.14
    armL.add(aL)
    armL.rotation.z = 2.55

    const armR = new T.Group()
    armR.position.set(0.26, 0.72, 0)
    const aR = new T.Mesh(armGeo, skinMat)
    aR.position.y = 0.14
    armR.add(aR)
    armR.rotation.z = -1.14
    if (i % 2 === 0) {
      const pole = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.55, 5), stickMat)
      pole.position.set(0, 0.44, 0)
      const fl = new T.Mesh(new T.PlaneGeometry(0.32, 0.20), flagSmallRed)
      fl.position.set(0.16, 0.60, 0)
      armR.add(pole, fl)
    } else {
      const pom = new T.Mesh(new T.DodecahedronGeometry(0.15, 0), pomMat)
      pom.position.set(0, 0.34, 0)
      armR.add(pom)
    }

    sp.add(shirt, shorts, shoes, head, armL, armR)
    sp.position.set(x, 0, z)
    sp.rotation.y = Math.atan2(-x, -z) * 0.64
    crowdGroup.add(sp)

    // Blob shadow statis di rumput tepat di bawah posisi penonton
    const sh = new T.Mesh(shadowGeo, shadowMat)
    sh.rotation.x = -Math.PI / 2
    sh.position.set(x, 0.015, z)
    crowdGroup.add(sh)

    // Cincin aura emas khusus VIP antrean di bundaran
    const aura = new T.Mesh(auraGeo, auraMat)
    aura.rotation.x = -Math.PI / 2
    aura.position.set(x, 0.03, z)
    aura.visible = false
    crowdGroup.add(aura)

    return {
      root: sp,
      baseX: x,
      baseZ: z,
      armL,
      armR,
      head,
      eyes,
      seed: i * 1.15,
      shirtMat,
      baseColor,
      crown,
      aura,
      vipUserId: '',
      vipRank: 0,
      vipUsername: '',
      vipTalking: false
    }
  })
  group.add(crowdGroup)

  // 4 Awan Low-Poly Siang/Senja (berubah abu-abu mendung saat badai)
  const cloudGroup = new T.Group()
  cloudGroup.name = 'panjat-clouds'
  const cloudMat = new T.MeshLambertMaterial({color: 0xffffff})
  const cloudPuffGeo = new T.SphereGeometry(0.95, 10, 8)
  const clouds: {g: T.Group; baseX: number; speed: number}[] = [
    [-7.5, 14.5, -11, 0.35],
    [6.5, 17.5, -12, 0.28],
    [-4.5, 20.5, -13, 0.22],
    [8.0, 11.5, -10, 0.32]
  ].map(([cx, cy, cz, speed]) => {
    const cg = new T.Group()
    const p1 = new T.Mesh(cloudPuffGeo, cloudMat)
    const p2 = new T.Mesh(cloudPuffGeo, cloudMat)
    p2.scale.setScalar(0.75)
    p2.position.set(-0.85, -0.15, 0)
    const p3 = new T.Mesh(cloudPuffGeo, cloudMat)
    p3.scale.setScalar(0.72)
    p3.position.set(0.85, -0.18, 0)
    cg.add(p1, p2, p3)
    cg.position.set(cx, cy, cz)
    cloudGroup.add(cg)
    return {g: cg, baseX: cx, speed}
  })
  group.add(cloudGroup)

  // 60 Rintik Hujan 3D (InstancedMesh sekali alokasi, tampil saat badai/storm)
  const rainDummy = new T.Object3D()
  const rainMesh = new T.InstancedMesh(
    new T.BoxGeometry(0.025, 0.65, 0.025),
    new T.MeshBasicMaterial({color: 0xe0f2fe, transparent: true, opacity: 0.58}),
    RAIN_COUNT
  )
  rainMesh.name = 'panjat-rain'
  rainMesh.frustumCulled = false
  rainMesh.visible = false
  const rainSeeds = Array.from({length: RAIN_COUNT}, (_, i) => ({
    x: ((i * 37) % 13) - 6.5,
    z: (((i * 23) % 11) - 5.5) * 0.8,
    phase: (i * 0.73) % 1,
    speed: 13 + (i % 5) * 1.8
  }))
  group.add(rainMesh)

  // Bintang malam (tampil saat timeOfDay === 'night')
  const dummy = new T.Object3D()
  const stars = new T.InstancedMesh(
    new T.OctahedronGeometry(0.12, 0),
    new T.MeshBasicMaterial({color: 0xfef9c3}),
    42
  )
  stars.name = 'panjat-stars'
  for (let i = 0; i < stars.count; i++) {
    const a = (i / stars.count) * Math.PI * 2
    const r = 10 + (i % 5) * 2.2
    dummy.position.set(Math.cos(a) * r, 10 + (i % 8) * 1.4, -8 - (i % 4) * 2)
    dummy.scale.setScalar(0.7 + (i % 3) * 0.25)
    dummy.updateMatrix()
    stars.setMatrixAt(i, dummy.matrix)
  }
  stars.instanceMatrix.needsUpdate = true
  stars.visible = false
  group.add(stars)

  const village = createPanjatVillage(group, cloth)
  scene.add(group)

  const fog = new T.FogExp2(LIGHT_PRESET.day.fogHex, 0.016)
  scene.fog = fog

  let lastTod: PanjatTimeOfDay | '' = ''
  let baseSunIntensity = LIGHT_PRESET.day.sunInt
  let baseFogHex = LIGHT_PRESET.day.fogHex
  let splashClock = -1

  function setTimeOfDay(tod: PanjatTimeOfDay) {
    if (tod === lastTod) return
    lastTod = tod
    const p = LIGHT_PRESET[tod]
    baseSunIntensity = p.sunInt
    baseFogHex = p.fogHex
    sun.color.setHex(p.sunHex)
    sun.intensity = p.sunInt
    hemi.color.setHex(p.hemiSky)
    hemi.groundColor.setHex(p.hemiGround)
    hemi.intensity = p.hemiInt
    fog.color.setHex(p.fogHex)
    stars.visible = tod === 'night'
    cloudGroup.visible = tod !== 'night'
    lanternMat.emissiveIntensity = tod === 'night' ? 1.15 : tod === 'sunset' ? 0.65 : 0.12
    if (stage?.style) stage.style.background = SKY_GRADIENT[tod]
  }

  function triggerSplash() {
    splashClock = 0
  }

  function step(time: number, dt: number, cheering: boolean, windy: boolean, laughing = false, emoteKind: 'dance' | 'jump' | 'cheer' | 'laugh' | null = null, villageSeconds = time, showVillageEvents = false) {
    village.step(time, villageSeconds, showVillageEvents && !windy)
    const waveSpeed = windy ? 14 : 4.2
    const waveAmp = windy ? 0.65 : 0.22
    flagMeshes.forEach((f, i) => {
      f.rotation.y = Math.sin(time * waveSpeed + i * 0.7) * waveAmp
    })
    lanterns.forEach((lt, i) => {
      lt.rotation.z = Math.sin(time * (windy ? 7 : 2.2) + i) * (windy ? 0.25 : 0.08)
    })

    // Awan melayang lembut & berubah mendung + rintik hujan 3D + kilat ringan saat badai
    cloudMat.color.setHex(windy ? 0x64748b : 0xffffff)
    fog.color.setHex(windy ? 0x334155 : baseFogHex)
    fog.density = windy ? 0.022 : 0.016
    if (windy) {
      const lightning = Math.sin(time * 7.3) > 0.975 ? 1.4 : 0
      sun.intensity = baseSunIntensity * 0.78 + lightning
    } else {
      sun.intensity = baseSunIntensity
    }

    rainMesh.visible = windy
    if (windy) {
      for (let i = 0; i < RAIN_COUNT; i++) {
        const s = rainSeeds[i]
        const fall = (time * s.speed + s.phase * 22) % 22
        const y = 21 - fall
        const x = s.x - fall * 0.16
        rainDummy.position.set(x, y, s.z)
        rainDummy.rotation.set(0, 0, -0.18)
        rainDummy.updateMatrix()
        rainMesh.setMatrixAt(i, rainDummy.matrix)
      }
      rainMesh.instanceMatrix.needsUpdate = true
    }

    if (cloudGroup.visible) {
      for (const c of clouds) {
        c.g.position.x = ((c.baseX + 27 + villageSeconds * c.speed * 2.6) % 54) - 27
      }
    }

    // Gelembung lumpur membesar lalu meletup
    for (const b of mudBubbles) {
      const cyc = (time * b.speed + b.phase) % 2.4
      if (cyc < 1.5) {
        const s = Math.sin((cyc / 1.5) * Math.PI) * 1.1
        b.mesh.visible = s > 0.05
        b.mesh.scale.set(s, s * 0.72, s)
      } else {
        b.mesh.visible = false
      }
    }

    // Feet stay planted at rest. Gestures use different phases and blend into reactions.
    for (const sp of spectators) {
      const isVip = Boolean(sp.vipUserId)
      const excited = cheering || sp.vipTalking
      const rhythm = time * (1.35 + sp.seed * 0.09) + sp.seed
      const bounce = Math.sin(time * 8 + sp.seed)
      const sway = Math.sin(rhythm)
      const lift = emoteKind === 'jump' ? 0.46 : excited ? 0.19 : 0
      const wave = Math.sin(time * (excited ? 7.4 : 2.45) + sp.seed)
      const blend = 1 - Math.exp(-dt * 11)
      sp.root.position.y = T.MathUtils.lerp(sp.root.position.y, Math.max(0, bounce) ** 2 * lift, blend)
      const tilt = emoteKind === 'dance' ? bounce * 0.20 : (laughing ? bounce * 0.12 : sway * 0.055)
      sp.root.rotation.z = T.MathUtils.lerp(sp.root.rotation.z, tilt, blend)
      sp.head.rotation.x = T.MathUtils.lerp(sp.head.rotation.x, laughing ? -0.18 + bounce * 0.10 : -0.075 + sway * 0.05, blend)
      sp.head.rotation.y = T.MathUtils.lerp(sp.head.rotation.y, Math.sin(rhythm * 0.72) * 0.20, blend)
      const left = excited || emoteKind === 'dance' ? 0.84 + wave * 0.44 : 2.55 + sway * 0.13
      sp.armL.rotation.z = T.MathUtils.lerp(sp.armL.rotation.z, left, blend)
      sp.armR.rotation.z = T.MathUtils.lerp(sp.armR.rotation.z, (excited ? -0.81 : -1.14) + wave * (excited ? 0.39 : 0.14), blend)
      sp.armR.rotation.x = T.MathUtils.lerp(sp.armR.rotation.x, Math.cos(rhythm) * 0.17, blend)
      const blink = (time + sp.seed * 0.77) % (3.6 + sp.seed * 0.13)
      sp.eyes.scale.y = blink < 0.16 ? 1 - Math.sin(blink / 0.16 * Math.PI) * 0.86 : 1
      if (isVip) {
        const pulse = sp.vipTalking ? 1.15 + Math.sin(time * 10) * 0.11 : 1 + sway * 0.05
        sp.aura.scale.setScalar(pulse)
      }
    }

    if (splashClock >= 0) {
      splashClock += dt
      ripples.forEach((r, idx) => {
        const local = splashClock - idx * 0.18
        if (local < 0 || local > 1.2) {
          r.visible = false
        } else {
          r.visible = true
          const frac = local / 1.2
          r.scale.setScalar(1 + frac * 4.2)
          rippleMats[idx].opacity = (1 - frac) * 0.75
        }
      })
      if (splashClock > 1.45) splashClock = -1
    }
  }

  function dispose() {
    scene.remove(group)
    if (scene.fog === fog) scene.fog = null
    const geos = new Set<T.BufferGeometry>()
    const mats = new Set<T.Material>()
    group.traverse(obj => {
      if (obj instanceof T.InstancedMesh) obj.dispose()
      const m = obj as T.Mesh
      if (m.geometry) geos.add(m.geometry)
      if (m.material) {
        if (Array.isArray(m.material)) m.material.forEach(x => mats.add(x))
        else mats.add(m.material)
      }
    })
    for (const g of geos) g.dispose()
    for (const m of mats) m.dispose()
    cloth.dispose()
  }

  function syncVipSlots(vips: readonly {id: string; username: string}[], talkingUserIds: ReadonlySet<string>) {
    for (const sp of spectators) {
      sp.vipUserId = ''
      sp.vipRank = 0
      sp.vipUsername = ''
      sp.vipTalking = false
      sp.crown.visible = false
      sp.aura.visible = false
      sp.shirtMat.color.setHex(sp.baseColor)
      sp.root.scale.setScalar(1)
    }
    const maxVips = Math.min(vips.length, VIP_SLOT_ORDER.length)
    for (let i = 0; i < maxVips; i++) {
      const sp = spectators[VIP_SLOT_ORDER[i]]
      const vip = vips[i]
      if (!sp || !vip) continue
      sp.vipUserId = vip.id
      sp.vipRank = i + 1
      sp.vipUsername = vip.username
      sp.vipTalking = talkingUserIds.has(vip.id)
      sp.crown.visible = true
      sp.aura.visible = true
      sp.shirtMat.color.setHex(i === 0 ? 0xd97706 : 0xdc2626)
      sp.root.scale.setScalar(1.12)
    }
  }

  function getVipAnchors(): VipCrowdAnchor[] {
    const out: VipCrowdAnchor[] = []
    for (const idx of VIP_SLOT_ORDER) {
      const sp = spectators[idx]
      if (!sp?.vipUserId) continue
      const pos = new T.Vector3(sp.root.position.x, sp.root.position.y + 1.65, sp.root.position.z)
      out.push({rank: sp.vipRank, userId: sp.vipUserId, username: sp.vipUsername, headWorldPos: pos})
    }
    return out
  }

  setTimeOfDay('day')
  return {group, setTimeOfDay, triggerSplash, syncVipSlots, getVipAnchors, step, dispose}
}
