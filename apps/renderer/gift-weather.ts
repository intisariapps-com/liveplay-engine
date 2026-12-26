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

export function createGiftWeather(scene: T.Scene) {
  const bolt = buildLightningBolt()

  const snowMesh = new T.InstancedMesh(
    new T.OctahedronGeometry(.11, 0),
    new T.MeshBasicMaterial({color: 0xf0f9ff, transparent: true, opacity: .88}),
    40
  )
  snowMesh.name = 'gift-weather-snow'

  const heartsMesh = new T.InstancedMesh(
    new T.DodecahedronGeometry(.15, 0),
    new T.MeshBasicMaterial({color: 0xf472b6, transparent: true, opacity: .9}),
    24
  )
  heartsMesh.name = 'gift-weather-hearts'

  const tornadoMesh = new T.InstancedMesh(
    new T.TorusGeometry(.22, .08, 6, 12),
    new T.MeshLambertMaterial({color: 0xf59e0b}),
    18
  )
  tornadoMesh.name = 'gift-weather-tornado'

  for (const m of [snowMesh, heartsMesh, tornadoMesh]) {
    m.frustumCulled = false
    m.visible = false
    scene.add(m)
  }
  scene.add(bolt)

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
    tornadoMesh.visible = active === 'tornado'
  }

  function step(time: number) {
    if (active === 'lightning') {
      const pulse = Math.abs(Math.sin(time * 14))
      bolt.scale.setScalar(.85 + pulse * .25)
      bolt.position.x = Math.sin(time * 9) * .6
    } else if (active === 'snow') {
      for (let i = 0; i < snowMesh.count; i++) {
        const y = 12 - ((time * 1.8 + i * 1.47) % 12)
        const x = ((i * 4.37) % 9.2) - 4.6 + Math.sin(time * 1.4 + i) * .45
        const z = ((i * 2.81) % 8.4) - 3.2
        dummy.position.set(x, y, z)
        dummy.rotation.set(time + i, time * .8, 0)
        dummy.scale.setScalar(.7 + .4 * Math.sin(i + time))
        dummy.updateMatrix()
        snowMesh.setMatrixAt(i, dummy.matrix)
      }
      snowMesh.instanceMatrix.needsUpdate = true
    } else if (active === 'nightparty') {
      for (let i = 0; i < heartsMesh.count; i++) {
        const h = (time * .65 + i * .19) % 1
        const angle = i * 2.1 + time * .9
        const r = 1.6 + (i % 4) * .7
        dummy.position.set(Math.cos(angle) * r, .9 + h * 6.4, Math.sin(angle) * r - .5)
        dummy.rotation.set(0, time * 1.8 + i, 0)
        dummy.scale.setScalar(.75 + .35 * Math.sin(h * Math.PI))
        dummy.updateMatrix()
        heartsMesh.setMatrixAt(i, dummy.matrix)
      }
      heartsMesh.instanceMatrix.needsUpdate = true
    } else if (active === 'tornado') {
      for (let i = 0; i < tornadoMesh.count; i++) {
        const frac = i / tornadoMesh.count
        const angle = time * 5.2 + i * 1.15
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
    scene.remove(bolt)
    bolt.traverse(obj => {
      const mesh = obj as T.Mesh
      if (mesh.geometry) mesh.geometry.dispose()
      if (mesh.material) (mesh.material as T.Material).dispose()
    })
    for (const m of [snowMesh, heartsMesh, tornadoMesh]) {
      scene.remove(m)
      m.geometry.dispose()
      ;(m.material as T.Material).dispose()
      m.dispose()
    }
  }

  return {update, step, dispose}
}
