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

function buildLanterns(): T.Group {
  const g = new T.Group()
  g.name = 'gift-weather-lanterns'
  const bodyMat = new T.MeshBasicMaterial({color: 0xfb923c})
  const glowMat = new T.MeshBasicMaterial({color: 0xfef08a, transparent: true, opacity: .65})
  for (let i = 0; i < 6; i++) {
    const x = -3.4 + i * 1.36
    const lantern = new T.Mesh(new T.SphereGeometry(.2, 8, 8), bodyMat)
    lantern.position.set(x, 4.9 + (i % 2) * .25, -1.2)
    const halo = new T.Mesh(new T.RingGeometry(.22, .34, 12), glowMat)
    halo.position.copy(lantern.position)
    g.add(lantern, halo)
  }
  g.visible = false
  return g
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
  const mats = new Set<T.Material>()
  group.traverse(obj => {
    const mesh = obj as T.Mesh
    if (mesh.geometry) mesh.geometry.dispose()
    if (mesh.material) {
      if (Array.isArray(mesh.material)) mesh.material.forEach(m => mats.add(m))
      else mats.add(mesh.material)
    }
  })
  for (const m of mats) m.dispose()
}

export function createGiftWeather(scene: T.Scene, stage?: HTMLElement) {
  const bolt = buildLightningBolt()
  const lanterns = buildLanterns()
  const funnel = buildTornadoFunnel()

  const snowMesh = new T.InstancedMesh(
    new T.OctahedronGeometry(.11, 0),
    new T.MeshBasicMaterial({color: 0xf0f9ff, transparent: true, opacity: .9}),
    60
  )
  snowMesh.name = 'gift-weather-snow'

  const heartsMesh = new T.InstancedMesh(
    new T.DodecahedronGeometry(.16, 0),
    new T.MeshBasicMaterial({color: 0xf472b6, transparent: true, opacity: .92}),
    28
  )
  heartsMesh.name = 'gift-weather-hearts'

  const tornadoMesh = new T.InstancedMesh(
    new T.TorusGeometry(.24, .09, 6, 12),
    new T.MeshLambertMaterial({color: 0xf59e0b}),
    22
  )
  tornadoMesh.name = 'gift-weather-tornado'

  for (const m of [snowMesh, heartsMesh, tornadoMesh]) {
    m.frustumCulled = false
    m.visible = false
    scene.add(m)
  }
  scene.add(bolt, lanterns, funnel)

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
    snowMesh.visible = active === 'snow'
    heartsMesh.visible = active === 'nightparty'
    lanterns.visible = active === 'nightparty'
    tornadoMesh.visible = active === 'tornado'
    funnel.visible = active === 'tornado'
    if (flashEl && active !== 'lightning') flashEl.style.opacity = '0'
  }

  function step(time: number) {
    if (active === 'lightning') {
      const pulse = Math.abs(Math.sin(time * 14))
      bolt.scale.setScalar(.85 + pulse * .28)
      bolt.position.x = Math.sin(time * 9) * .6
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
      for (let i = 0; i < tornadoMesh.count; i++) {
        const frac = i / tornadoMesh.count
        const angle = time * 5.6 + i * 1.15
        const radius = .75 + frac * 2.6
        const y = .9 + frac * 5.8
        dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius + .4)
        dummy.rotation.set(time * 3 + i, angle, time * 2)
        dummy.scale.setScalar(.8 + frac * .45)
        dummy.updateMatrix()
        tornadoMesh.setMatrixAt(i, dummy.matrix)
      }
      tornadoMesh.instanceMatrix.needsUpdate = true
    }
  }

  function dispose() {
    for (const g of [bolt, lanterns, funnel]) disposeGroup(scene, g)
    for (const m of [snowMesh, heartsMesh, tornadoMesh]) {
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
