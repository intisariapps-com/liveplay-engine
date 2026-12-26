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

function buildLightningBolt(): T.Group {
  const g = new T.Group()
  g.name = 'gift-weather-lightning'
  const mat = new T.MeshBasicMaterial({color: 0xfef08a})
  const seg1 = new T.Mesh(new T.BoxGeometry(.18, 2.2, .12), mat)
  seg1.position.set(-.15, 7.2, -1.6)
  seg1.rotation.z = -.25
  const seg2 = new T.Mesh(new T.BoxGeometry(.16, 2.0, .12), mat)
  seg2.position.set(.18, 5.4, -1.6)
  seg2.rotation.z = .28
  const seg3 = new T.Mesh(new T.BoxGeometry(.12, 1.8, .12), mat)
  seg3.position.set(-.05, 3.8, -1.6)
  seg3.rotation.z = -.18
  g.add(seg1, seg2, seg3)
  g.visible = false
  return g
}

const LANTERN_COLORS = [0xfb923c, 0x38bdf8, 0xf472b6, 0x4ade80, 0xfacc15, 0xc084fc]

function buildLanterns(): {group: T.Group; mats: T.MeshBasicMaterial[]} {
  const g = new T.Group()
  g.name = 'gift-weather-lanterns'
  const mats: T.MeshBasicMaterial[] = []
  const glowMat = new T.MeshBasicMaterial({color: 0xfef08a, transparent: true, opacity: .65})
  for (let i = 0; i < 6; i++) {
    const x = -3.4 + i * 1.36
    const bodyMat = new T.MeshBasicMaterial({color: LANTERN_COLORS[i % LANTERN_COLORS.length]})
    mats.push(bodyMat)
    const lantern = new T.Mesh(new T.SphereGeometry(.2, 8, 8), bodyMat)
    lantern.position.set(x, 4.9 + (i % 2) * .25, -1.2)
    const halo = new T.Mesh(new T.RingGeometry(.22, .34, 12), glowMat)
    halo.position.copy(lantern.position)
    g.add(lantern, halo)
  }
  g.visible = false
  return {group: g, mats}
}

function buildBuntingFlags(): {group: T.Group; flags: T.Mesh[]} {
  const g = new T.Group()
  g.name = 'gift-weather-bunting'
  const flags: T.Mesh[] = []
  const colors = [0xef4444, 0xfacc15, 0x22c55e, 0x38bdf8, 0xf472b6]
  for (let i = 0; i < 9; i++) {
    const f = new T.Mesh(
      new T.ConeGeometry(.18, .36, 3),
      new T.MeshBasicMaterial({color: colors[i % colors.length]})
    )
    f.rotation.z = Math.PI
    f.position.set(-3.2 + i * .8, 3.65, -1.15)
    flags.push(f)
    g.add(f)
  }
  g.visible = false
  return {group: g, flags}
}

function buildTornadoFunnel(): T.Group {
  const g = new T.Group()
  g.name = 'gift-weather-funnel'
  const ringMat = new T.MeshBasicMaterial({color: 0xe2e8f0, transparent: true, opacity: .45})
  for (let i = 0; i < 6; i++) {
    const frac = i / 5
    const ring = new T.Mesh(new T.TorusGeometry(.55 + frac * 1.9, .06, 6, 16), ringMat)
    ring.rotation.x = Math.PI / 2
    ring.position.y = .8 + frac * 5.2
    g.add(ring)
  }
  g.position.set(0, 0, .4)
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
  const bolt = buildLightningBolt()
  const lanternRig = buildLanterns()
  const lanterns = lanternRig.group
  const funnel = buildTornadoFunnel()
  const buntingRig = buildBuntingFlags()
  const bunting = buntingRig.group

  // 85 garis hujan badai deras 3D saat gift Petir (Blueprint V3)
  const stormRain = new T.InstancedMesh(
    new T.BoxGeometry(.035, .68, .035),
    new T.MeshBasicMaterial({color: 0xbae6fd, transparent: true, opacity: .78}),
    85
  )
  stormRain.name = 'gift-weather-storm-rain'

  // 80 kristal salju 3D (Blueprint V3)
  const snowMesh = new T.InstancedMesh(
    new T.OctahedronGeometry(.11, 0),
    new T.MeshBasicMaterial({color: 0xf0f9ff, transparent: true, opacity: .9}),
    80
  )
  snowMesh.name = 'gift-weather-snow'

  const heartsMesh = new T.InstancedMesh(
    new T.DodecahedronGeometry(.16, 0),
    new T.MeshBasicMaterial({color: 0xf472b6, transparent: true, opacity: .92}),
    28
  )
  heartsMesh.name = 'gift-weather-hearts'

  // 42 objek 3D berputar dalam angin topan (20 donat + 12 bakso + 10 mangkok ayam jago)
  const tornadoMesh = new T.InstancedMesh(
    new T.TorusGeometry(.24, .09, 6, 12),
    new T.MeshLambertMaterial({color: 0xf59e0b}),
    20
  )
  tornadoMesh.name = 'gift-weather-tornado'

  const tornadoMeatballs = new T.InstancedMesh(
    new T.IcosahedronGeometry(.18, 0),
    new T.MeshLambertMaterial({color: 0x8d6e63}),
    12
  )
  tornadoMeatballs.name = 'gift-weather-tornado-meatballs'

  const tornadoBowls = new T.InstancedMesh(
    new T.CylinderGeometry(.24, .14, .18, 10),
    new T.MeshLambertMaterial({color: 0xfff4cf}),
    10
  )
  tornadoBowls.name = 'gift-weather-tornado-bowls'

  for (const m of [stormRain, snowMesh, heartsMesh, tornadoMesh, tornadoMeatballs, tornadoBowls]) {
    m.frustumCulled = false
    m.visible = false
    scene.add(m)
  }
  scene.add(bolt, lanterns, funnel, bunting)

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
    bolt.visible = active === 'lightning'
    stormRain.visible = active === 'lightning'
    snowMesh.visible = active === 'snow'
    heartsMesh.visible = active === 'nightparty'
    lanterns.visible = active === 'nightparty'
    tornadoMesh.visible = active === 'tornado'
    tornadoMeatballs.visible = active === 'tornado'
    tornadoBowls.visible = active === 'tornado'
    funnel.visible = active === 'tornado'
    bunting.visible = active === 'tornado'
    if (flashEl && active !== 'lightning') flashEl.style.opacity = '0'
  }

  function stepSwirl(mesh: T.InstancedMesh, time: number, offset: number, total: number) {
    for (let i = 0; i < mesh.count; i++) {
      const idx = i + offset
      const frac = idx / total
      const angle = time * 5.8 + idx * 1.15
      const radius = .72 + frac * 2.75
      const y = .85 + frac * 6.0
      dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius + .4)
      dummy.rotation.set(time * 3.2 + idx, angle, time * 2.2)
      dummy.scale.setScalar(.8 + frac * .42)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }

  function step(time: number) {
    if (active === 'lightning') {
      const pulse = Math.abs(Math.sin(time * 14))
      bolt.scale.setScalar(.85 + pulse * .28)
      bolt.position.x = Math.sin(time * 9) * .6
      for (let i = 0; i < stormRain.count; i++) {
        const y = 13 - ((time * 9.5 + i * 1.17) % 13)
        const x = ((i * 3.73) % 10.6) - 5.3
        const z = ((i * 2.41) % 9.2) - 3.4
        dummy.position.set(x, y, z)
        dummy.rotation.set(0, 0, 0.16)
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
      for (let i = 0; i < snowMesh.count; i++) {
        const y = 13 - ((time * 1.9 + i * 1.27) % 13)
        const x = ((i * 4.37) % 9.6) - 4.8 + Math.sin(time * 1.5 + i) * .5
        const z = ((i * 2.81) % 8.4) - 3.2
        dummy.position.set(x, y, z)
        dummy.rotation.set(time + i, time * .8, 0)
        dummy.scale.setScalar(.7 + .45 * Math.sin(i + time))
        dummy.updateMatrix()
        snowMesh.setMatrixAt(i, dummy.matrix)
      }
      snowMesh.instanceMatrix.needsUpdate = true
    } else if (active === 'nightparty') {
      lanterns.position.y = Math.sin(time * 2.2) * .12
      const colorShift = Math.floor(time * 1.8)
      lanternRig.mats.forEach((m, idx) => {
        m.color.setHex(LANTERN_COLORS[(idx + colorShift) % LANTERN_COLORS.length])
      })
      for (let i = 0; i < heartsMesh.count; i++) {
        const h = (time * .65 + i * .19) % 1
        const angle = i * 2.1 + time * .9
        const r = 1.6 + (i % 4) * .72
        dummy.position.set(Math.cos(angle) * r, .9 + h * 6.6, Math.sin(angle) * r - .5)
        dummy.rotation.set(0, time * 1.8 + i, 0)
        dummy.scale.setScalar(.78 + .38 * Math.sin(h * Math.PI))
        dummy.updateMatrix()
        heartsMesh.setMatrixAt(i, dummy.matrix)
      }
      heartsMesh.instanceMatrix.needsUpdate = true
    } else if (active === 'tornado') {
      funnel.rotation.y = time * 4.6
      funnel.position.x = Math.sin(time * 1.8) * 1.2
      stepSwirl(tornadoMesh, time, 0, 42)
      stepSwirl(tornadoMeatballs, time, 20, 42)
      stepSwirl(tornadoBowls, time, 32, 42)
      buntingRig.flags.forEach((flag, idx) => {
        flag.rotation.x = Math.sin(time * 18 + idx * .9) * .75
        flag.rotation.z = Math.PI + Math.cos(time * 15 + idx) * .55
      })
    }
  }

  function dispose() {
    for (const g of [bolt, lanterns, funnel, bunting]) disposeGroup(scene, g)
    for (const m of [stormRain, snowMesh, heartsMesh, tornadoMesh, tornadoMeatballs, tornadoBowls]) {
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
