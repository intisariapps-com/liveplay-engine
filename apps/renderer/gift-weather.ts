import * as T from 'three'
import type {Scene} from '../../games/warung-bakso/ambience.ts'

export type GiftWeatherKey = 'lightning' | 'snow' | 'nightparty' | 'tornado'

/** Memetakan gift cuaca/premium ke scene ambience sementara; pulih ke scene asli saat selesai. */
export function weatherOverrideForGift(giftKey: string | null | undefined, baseScene: Scene): Scene {
  if (giftKey === 'lightning') return 'petir'
  if (giftKey === 'nightparty' || giftKey === 'galaxy') return 'malam'
  if (giftKey === 'tornado') return 'angin'
  return baseScene
}

function buildStormClouds(): T.Group {
  const g = new T.Group()
  g.name = 'gift-weather-storm-clouds'
  const darkMat = new T.MeshLambertMaterial({color: 0x1e293b})
  const rimMat = new T.MeshLambertMaterial({color: 0x334155})
  const puffs: [number, number, number, number, boolean][] = [
    [-2.4, 5.1, -2.0, 0.92, false],
    [-1.1, 5.35, -1.9, 1.05, true],
    [0.2, 5.25, -1.8, 1.12, false],
    [1.6, 5.3, -1.95, 0.98, true],
    [2.7, 5.05, -2.1, 0.85, false]
  ]
  for (const [x, y, z, r, rim] of puffs) {
    const m = new T.Mesh(new T.DodecahedronGeometry(r, 1), rim ? rimMat : darkMat)
    m.scale.set(1.25, 0.62, 0.9)
    m.position.set(x, y, z)
    g.add(m)
  }
  g.visible = false
  return g
}

function buildLightningBolt(): T.Group {
  const g = new T.Group()
  g.name = 'gift-weather-lightning'
  const coreMat = new T.MeshBasicMaterial({color: 0xffffff})
  const glowMat = new T.MeshBasicMaterial({color: 0xfacc15, transparent: true, opacity: 0.78})

  const segments: [number, number, number, number, number, number][] = [
    [-0.25, 4.9, -1.1, 0.24, 1.55, -0.32],
    [0.22, 3.6, -1.0, 0.21, 1.6, 0.34],
    [-0.14, 2.2, -0.9, 0.17, 1.55, -0.24],
    // Cabang kiri
    [-0.82, 3.5, -1.15, 0.12, 1.05, -0.62],
    // Cabang kanan
    [0.78, 2.75, -0.95, 0.11, 0.95, 0.58]
  ]
  for (const [x, y, z, w, h, rz] of segments) {
    const core = new T.Mesh(new T.BoxGeometry(w * 0.6, h, 0.12), coreMat)
    core.position.set(x, y, z)
    core.rotation.z = rz
    const glow = new T.Mesh(new T.BoxGeometry(w * 1.45, h * 1.04, 0.16), glowMat)
    glow.position.set(x, y, z - 0.04)
    glow.rotation.z = rz
    g.add(core, glow)
  }
  // Cincin kilat sambaran di lantai teras
  const impact = new T.Mesh(
    new T.RingGeometry(0.4, 1.25, 20),
    new T.MeshBasicMaterial({color: 0xfef08a, transparent: true, opacity: 0.65, side: T.DoubleSide})
  )
  impact.rotation.x = -Math.PI / 2
  impact.position.set(0, 0.09, -0.4)
  g.add(impact)
  g.visible = false
  return g
}

function buildIceFrost(): T.Group {
  const g = new T.Group()
  g.name = 'gift-weather-ice-frost'
  const frostMat = new T.MeshBasicMaterial({color: 0xe0f2fe, transparent: true, opacity: 0.34, side: T.DoubleSide})
  const floorPatch = new T.Mesh(new T.CircleGeometry(4.6, 24), frostMat)
  floorPatch.rotation.x = -Math.PI / 2
  floorPatch.position.set(0, 0.06, 0.8)
  g.add(floorPatch)
  const crystalMat = new T.MeshLambertMaterial({color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.28})
  for (const [x, z, h] of [[-3.5, 2.2, 0.65], [3.6, 2.0, 0.72], [-3.8, -0.5, 0.55], [3.7, -0.4, 0.6]]) {
    const crystal = new T.Mesh(new T.ConeGeometry(0.24, h, 5), crystalMat)
    crystal.position.set(x, h * 0.5, z)
    g.add(crystal)
  }
  g.visible = false
  return g
}

const LANTERN_COLORS = [0xfb923c, 0x38bdf8, 0xf472b6, 0x4ade80, 0xfacc15, 0xc084fc]

function buildLanterns(): {group: T.Group; mats: T.MeshBasicMaterial[]} {
  const g = new T.Group()
  g.name = 'gift-weather-lanterns'
  const mats: T.MeshBasicMaterial[] = []
  const glowMat = new T.MeshBasicMaterial({color: 0xfef08a, transparent: true, opacity: 0.62, side: T.DoubleSide})
  const cordMat = new T.MeshBasicMaterial({color: 0xfde047})
  // 8 lampion gantung rapi di bawah kanopi (y=3.85-4.15, bebas dari Hologram di Zona 3!)
  for (let i = 0; i < 8; i++) {
    const x = -3.5 + i * 1.0
    const y = 3.92 + (i % 2) * 0.2
    const bodyMat = new T.MeshBasicMaterial({color: LANTERN_COLORS[i % LANTERN_COLORS.length]})
    mats.push(bodyMat)
    const cord = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.35, 5), cordMat)
    cord.position.set(x, y + 0.32, -1.1)
    const lantern = new T.Mesh(new T.SphereGeometry(0.23, 10, 10), bodyMat)
    lantern.scale.set(1, 1.2, 1)
    lantern.position.set(x, y, -1.1)
    const halo = new T.Mesh(new T.RingGeometry(0.26, 0.42, 14), glowMat)
    halo.position.set(x, y, -1.08)
    g.add(cord, lantern, halo)
  }
  g.visible = false
  return {group: g, mats}
}

function createHeartGeometry(): T.ExtrudeGeometry {
  const shape = new T.Shape()
  shape.moveTo(0, -0.14)
  shape.bezierCurveTo(0.18, 0.02, 0.22, 0.2, 0.08, 0.22)
  shape.bezierCurveTo(0.02, 0.23, 0, 0.16, 0, 0.13)
  shape.bezierCurveTo(0, 0.16, -0.02, 0.23, -0.08, 0.22)
  shape.bezierCurveTo(-0.22, 0.2, -0.18, 0.02, 0, -0.14)
  const geo = new T.ExtrudeGeometry(shape, {depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2})
  geo.center()
  return geo
}

function buildBuntingFlags(): {group: T.Group; flags: T.Mesh[]} {
  const g = new T.Group()
  g.name = 'gift-weather-bunting'
  const flags: T.Mesh[] = []
  const colors = [0xef4444, 0xfacc15, 0x22c55e, 0x38bdf8, 0xf472b6]
  for (let i = 0; i < 9; i++) {
    const f = new T.Mesh(
      new T.ConeGeometry(0.2, 0.4, 3),
      new T.MeshBasicMaterial({color: colors[i % colors.length]})
    )
    f.rotation.z = Math.PI
    f.position.set(-3.2 + i * 0.8, 3.65, -1.15)
    flags.push(f)
    g.add(f)
  }
  g.visible = false
  return {group: g, flags}
}

function buildTornadoFunnel(): T.Group {
  const g = new T.Group()
  g.name = 'gift-weather-funnel'
  const ringMat = new T.MeshBasicMaterial({color: 0xf8fafc, transparent: true, opacity: 0.68})
  const coreMat = new T.MeshBasicMaterial({color: 0xcbd5e1, transparent: true, opacity: 0.24, side: T.DoubleSide})
  const core = new T.Mesh(new T.CylinderGeometry(2.15, 0.42, 4.9, 16, 1, true), coreMat)
  core.position.y = 2.95
  g.add(core)
  for (let i = 0; i < 9; i++) {
    const frac = i / 8
    const ring = new T.Mesh(new T.TorusGeometry(0.48 + frac * 1.95, 0.085, 6, 18), ringMat)
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.55 + frac * 4.5
    g.add(ring)
  }
  g.position.set(0, 0, 0.55)
  g.visible = false
  return g
}

function disposeGroup(scene: T.Scene, group: T.Group) {
  scene.remove(group)
  const geos = new Set<T.BufferGeometry>()
  const mats = new Set<T.Material>()
  group.traverse(obj => {
    const mesh = obj as T.Mesh
    if (mesh.geometry) geos.add(mesh.geometry)
    if (mesh.material) {
      if (Array.isArray(mesh.material)) mesh.material.forEach(m => mats.add(m))
      else mats.add(mesh.material)
    }
  })
  for (const g of geos) g.dispose()
  for (const m of mats) m.dispose()
}

export function createGiftWeather(scene: T.Scene, stage?: HTMLElement) {
  const stormClouds = buildStormClouds()
  const bolt = buildLightningBolt()
  const iceFrost = buildIceFrost()
  const lanternRig = buildLanterns()
  const lanterns = lanternRig.group
  const funnel = buildTornadoFunnel()
  const buntingRig = buildBuntingFlags()
  const bunting = buntingRig.group

  // 95 garis hujan badai deras 3D saat gift Petir (S18 Galaxy-Grade)
  const stormRain = new T.InstancedMesh(
    new T.BoxGeometry(0.042, 0.78, 0.042),
    new T.MeshBasicMaterial({color: 0xbae6fd, transparent: true, opacity: 0.85}),
    95
  )
  stormRain.name = 'gift-weather-storm-rain'

  // 90 kristal salju 2-ukuran (S18)
  const snowMesh = new T.InstancedMesh(
    new T.OctahedronGeometry(0.14, 0),
    new T.MeshBasicMaterial({color: 0xf8fafc, transparent: true, opacity: 0.94}),
    90
  )
  snowMesh.name = 'gift-weather-snow'

  // 36 partikel Hati 3D sejati untuk Jari Hati / Malam Lampion (S18)
  const heartsMesh = new T.InstancedMesh(
    createHeartGeometry(),
    new T.MeshBasicMaterial({color: 0xffffff}),
    36
  )
  heartsMesh.name = 'gift-weather-hearts'
  const heartPalette = [0xf472b6, 0xfb7185, 0xfde047, 0xe879f9]
  const tmpColor = new T.Color()
  for (let i = 0; i < heartsMesh.count; i++) {
    tmpColor.setHex(heartPalette[i % heartPalette.length])
    heartsMesh.setColorAt(i, tmpColor)
  }
  if (heartsMesh.instanceColor) heartsMesh.instanceColor.needsUpdate = true

  // 48 objek 3D berputar dalam angin topan (24 donat warna glasir + 14 bakso + 10 mangkok) + 18 debu lantai
  const tornadoMesh = new T.InstancedMesh(
    new T.TorusGeometry(0.28, 0.11, 8, 14),
    new T.MeshLambertMaterial({color: 0xffffff}),
    24
  )
  tornadoMesh.name = 'gift-weather-tornado'
  const donutPalette = [0xf472b6, 0xf59e0b, 0x92400e, 0xfacc15, 0x38bdf8]
  for (let i = 0; i < tornadoMesh.count; i++) {
    tmpColor.setHex(donutPalette[i % donutPalette.length])
    tornadoMesh.setColorAt(i, tmpColor)
  }
  if (tornadoMesh.instanceColor) tornadoMesh.instanceColor.needsUpdate = true

  const tornadoMeatballs = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.2, 0),
    new T.MeshLambertMaterial({color: 0x8d6e63}),
    14
  )
  tornadoMeatballs.name = 'gift-weather-tornado-meatballs'

  const tornadoBowls = new T.InstancedMesh(
    new T.CylinderGeometry(0.26, 0.15, 0.2, 10),
    new T.MeshLambertMaterial({color: 0xfff4cf}),
    10
  )
  tornadoBowls.name = 'gift-weather-tornado-bowls'

  const tornadoDust = new T.InstancedMesh(
    new T.DodecahedronGeometry(0.24, 0),
    new T.MeshBasicMaterial({color: 0xe2e8f0, transparent: true, opacity: 0.55}),
    18
  )
  tornadoDust.name = 'gift-weather-tornado-dust'

  for (const m of [stormRain, snowMesh, heartsMesh, tornadoMesh, tornadoMeatballs, tornadoBowls, tornadoDust]) {
    m.frustumCulled = false
    m.visible = false
    scene.add(m)
  }
  scene.add(stormClouds, bolt, iceFrost, lanterns, funnel, bunting)

  let flashEl: HTMLDivElement | null = null
  if (stage && typeof document !== 'undefined') {
    flashEl = document.createElement('div')
    flashEl.className = 'weather-flash'
    flashEl.style.opacity = '0'
    stage.append(flashEl)
  }

  const dummy = new T.Object3D()
  let active: GiftWeatherKey | null = null

  function update(giftKey: string | null | undefined) {
    active =
      giftKey === 'lightning' || giftKey === 'snow' || giftKey === 'nightparty' || giftKey === 'tornado'
        ? giftKey
        : null
    stormClouds.visible = active === 'lightning'
    bolt.visible = active === 'lightning'
    stormRain.visible = active === 'lightning'
    snowMesh.visible = active === 'snow'
    iceFrost.visible = active === 'snow'
    heartsMesh.visible = active === 'nightparty'
    lanterns.visible = active === 'nightparty'
    tornadoMesh.visible = active === 'tornado'
    tornadoMeatballs.visible = active === 'tornado'
    tornadoBowls.visible = active === 'tornado'
    tornadoDust.visible = active === 'tornado'
    funnel.visible = active === 'tornado'
    bunting.visible = active === 'tornado'
    if (flashEl && active !== 'lightning') flashEl.style.opacity = '0'
  }

  function stepSwirl(mesh: T.InstancedMesh, time: number, offset: number, total: number) {
    for (let i = 0; i < mesh.count; i++) {
      const idx = i + offset
      const frac = idx / total
      const angle = time * 6.2 + idx * 1.12
      const radius = 0.65 + frac * 2.55
      const y = 0.65 + frac * 4.4
      dummy.position.set(Math.cos(angle) * radius + funnel.position.x, y, Math.sin(angle) * radius + 0.55)
      dummy.rotation.set(time * 3.6 + idx, angle, time * 2.4)
      dummy.scale.setScalar(0.85 + frac * 0.45)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }

  function step(time: number) {
    if (active === 'lightning') {
      const pulse = Math.abs(Math.sin(time * 14))
      stormClouds.position.x = Math.sin(time * 1.4) * 0.45
      bolt.scale.setScalar(0.85 + pulse * 0.32)
      bolt.position.x = Math.sin(time * 9) * 0.9
      bolt.visible = pulse > 0.25
      for (let i = 0; i < stormRain.count; i++) {
        const y = 11 - ((time * 10.5 + i * 1.13) % 11)
        const x = ((i * 3.73) % 10.4) - 5.2
        const z = ((i * 2.41) % 8.8) - 3.2
        dummy.position.set(x, y, z)
        dummy.rotation.set(0, 0, 0.2)
        dummy.scale.setScalar(1)
        dummy.updateMatrix()
        stormRain.setMatrixAt(i, dummy.matrix)
      }
      stormRain.instanceMatrix.needsUpdate = true
      if (flashEl) {
        const flash = pulse > 0.72 ? (pulse - 0.72) * 1.15 : 0
        flashEl.style.opacity = String(Math.min(0.32, Number(flash.toFixed(3))))
      }
    } else if (active === 'snow') {
      iceFrost.rotation.y = time * 0.12
      for (let i = 0; i < snowMesh.count; i++) {
        const big = i % 4 === 0
        const y = 11 - ((time * (big ? 1.55 : 2.25) + i * 1.23) % 11)
        const x = ((i * 4.37) % 9.6) - 4.8 + Math.sin(time * 1.8 + i) * 0.65
        const z = ((i * 2.81) % 8.4) - 3.2
        dummy.position.set(x, y, z)
        dummy.rotation.set(time * 1.4 + i, time * 1.1, i)
        dummy.scale.setScalar((big ? 1.35 : 0.72) + 0.25 * Math.sin(i + time))
        dummy.updateMatrix()
        snowMesh.setMatrixAt(i, dummy.matrix)
      }
      snowMesh.instanceMatrix.needsUpdate = true
    } else if (active === 'nightparty') {
      lanterns.position.y = Math.sin(time * 2.4) * 0.1
      const colorShift = Math.floor(time * 1.9)
      lanternRig.mats.forEach((m, idx) => {
        m.color.setHex(LANTERN_COLORS[(idx + colorShift) % LANTERN_COLORS.length])
      })
      for (let i = 0; i < heartsMesh.count; i++) {
        const h = (time * 0.62 + i * 0.17) % 1
        const angle = i * 2.15 + time * 1.05
        const r = 1.45 + (i % 4) * 0.78
        dummy.position.set(Math.cos(angle) * r, 0.8 + h * 5.2, Math.sin(angle) * r - 0.4)
        dummy.rotation.set(0, time * 2.2 + i, Math.sin(time * 3 + i) * 0.25)
        dummy.scale.setScalar(0.9 + 0.45 * Math.sin(h * Math.PI))
        dummy.updateMatrix()
        heartsMesh.setMatrixAt(i, dummy.matrix)
      }
      heartsMesh.instanceMatrix.needsUpdate = true
    } else if (active === 'tornado') {
      funnel.rotation.y = time * 5.2
      funnel.position.x = Math.sin(time * 1.9) * 1.35
      stepSwirl(tornadoMesh, time, 0, 48)
      stepSwirl(tornadoMeatballs, time, 24, 48)
      stepSwirl(tornadoBowls, time, 38, 48)
      for (let i = 0; i < tornadoDust.count; i++) {
        const angle = time * 7 + (i / tornadoDust.count) * Math.PI * 2
        const r = 0.75 + (i % 3) * 0.55
        dummy.position.set(funnel.position.x + Math.cos(angle) * r, 0.28 + (i % 3) * 0.22, 0.55 + Math.sin(angle) * r)
        dummy.rotation.set(time * 3, angle, 0)
        dummy.scale.setScalar(0.8 + 0.45 * Math.abs(Math.sin(time * 5 + i)))
        dummy.updateMatrix()
        tornadoDust.setMatrixAt(i, dummy.matrix)
      }
      tornadoDust.instanceMatrix.needsUpdate = true
      buntingRig.flags.forEach((flag, idx) => {
        flag.rotation.x = Math.sin(time * 18 + idx * 0.9) * 0.82
        flag.rotation.z = Math.PI + Math.cos(time * 15 + idx) * 0.6
      })
    }
  }

  function dispose() {
    for (const g of [stormClouds, bolt, iceFrost, lanterns, funnel, bunting]) disposeGroup(scene, g)
    for (const m of [stormRain, snowMesh, heartsMesh, tornadoMesh, tornadoMeatballs, tornadoBowls, tornadoDust]) {
      scene.remove(m)
      m.geometry.dispose()
      ;(m.material as T.Material).dispose()
      m.dispose()
    }
    flashEl?.remove()
    flashEl = null
  }

  return {update, step, dispose}
}
