import * as T from 'three'
import {createFloatingBadgeSprite} from './hologram.ts'

export type GiftComedyKey = 'chili' | 'giantbakso' | 'antigrav' | 'corgi'

function buildChiliProp(): T.Group {
  const g = new T.Group()
  g.name = 'gift-comedy-chili'
  const pod = new T.Mesh(new T.ConeGeometry(.24, .95, 10), new T.MeshLambertMaterial({color: 0xdc2626}))
  pod.rotation.z = .55
  const stem = new T.Mesh(new T.CylinderGeometry(.04, .05, .22, 6), new T.MeshLambertMaterial({color: 0x16a34a}))
  stem.position.set(-.26, .42, 0)
  stem.rotation.z = .55
  const flame1 = new T.Mesh(new T.DodecahedronGeometry(.22, 0), new T.MeshBasicMaterial({color: 0xf97316}))
  flame1.position.set(.28, .28, .08)
  const flame2 = new T.Mesh(new T.DodecahedronGeometry(.16, 0), new T.MeshBasicMaterial({color: 0xfacc15}))
  flame2.position.set(.42, .52, -.05)
  g.add(pod, stem, flame1, flame2)
  g.position.set(0, 2.2, -1.6)
  g.visible = false
  return g
}

function buildGiantBakso(): T.Group {
  const g = new T.Group()
  g.name = 'gift-comedy-giantbakso'
  const ball = new T.Mesh(new T.IcosahedronGeometry(.95, 1), new T.MeshLambertMaterial({color: 0x8d6e63}))
  const garnish = new T.Mesh(new T.TorusGeometry(.55, .1, 6, 12), new T.MeshLambertMaterial({color: 0x22c55e}))
  garnish.rotation.x = Math.PI / 2
  garnish.position.y = .72
  g.add(ball, garnish)
  g.position.set(0, 3.2, .4)
  g.visible = false
  return g
}

function buildAntiGravProps(): T.Group {
  const g = new T.Group()
  g.name = 'gift-comedy-antigrav'
  const items: [number, number, number, number][] = [
    [-2.4, .4, .8, 0xef4444],
    [2.4, .6, .6, 0xf59e0b],
    [-1.4, .9, 2.6, 0xfef3c7],
    [1.6, .5, 2.4, 0x10b981]
  ]
  for (const [x, y, z, color] of items) {
    const prop = new T.Mesh(new T.CylinderGeometry(.22, .16, .34, 10), new T.MeshLambertMaterial({color}))
    prop.position.set(x, y, z)
    g.add(prop)
  }
  g.position.set(0, .6, 0)
  g.visible = false
  return g
}

function buildUfoRing(): T.Group {
  const g = new T.Group()
  g.name = 'gift-comedy-ufo'
  const saucer = new T.Mesh(new T.TorusGeometry(1.15, .16, 8, 20), new T.MeshBasicMaterial({color: 0x38bdf8}))
  saucer.rotation.x = Math.PI / 2
  const dome = new T.Mesh(new T.SphereGeometry(.55, 12, 8), new T.MeshBasicMaterial({color: 0xa5f3fc, transparent: true, opacity: .75}))
  dome.position.y = .15
  const beam = new T.Mesh(
    new T.ConeGeometry(1.85, 4.4, 16, 1, true),
    new T.MeshBasicMaterial({color: 0x7dd3fc, transparent: true, opacity: .22, side: T.DoubleSide})
  )
  beam.position.y = -2.2
  g.add(saucer, dome, beam)
  g.position.set(0, 5.4, .5)
  g.visible = false
  return g
}

function buildCorgiProp(): {group: T.Group; legs: T.Mesh[]; tail: T.Mesh} {
  const g = new T.Group()
  g.name = 'gift-comedy-corgi'
  const body = new T.Mesh(new T.BoxGeometry(.78, .38, .42), new T.MeshLambertMaterial({color: 0xf59e0b}))
  body.position.y = .36
  const belly = new T.Mesh(new T.BoxGeometry(.64, .16, .43), new T.MeshLambertMaterial({color: 0xfffbeb}))
  belly.position.y = .22
  const head = new T.Mesh(new T.BoxGeometry(.36, .32, .34), new T.MeshLambertMaterial({color: 0xf59e0b}))
  head.position.set(.46, .54, 0)
  const earL = new T.Mesh(new T.ConeGeometry(.09, .2, 4), new T.MeshLambertMaterial({color: 0xd97706}))
  earL.position.set(.44, .76, .11)
  const earR = earL.clone()
  earR.position.z = -.11
  const tail = new T.Mesh(new T.BoxGeometry(.18, .12, .12), new T.MeshLambertMaterial({color: 0xfffbeb}))
  tail.position.set(-.44, .46, 0)
  const loot = new T.Mesh(new T.SphereGeometry(.16, 8, 8), new T.MeshLambertMaterial({color: 0x8d6e63}))
  loot.position.set(.7, .48, 0)

  const legGeo = new T.BoxGeometry(.12, .22, .12)
  const legMat = new T.MeshLambertMaterial({color: 0xfffbeb})
  const legs: T.Mesh[] = []
  for (const [lx, lz] of [[.24, .14], [.24, -.14], [-.24, .14], [-.24, -.14]]) {
    const leg = new T.Mesh(legGeo, legMat)
    leg.position.set(lx, .12, lz)
    legs.push(leg)
    g.add(leg)
  }
  g.add(body, belly, head, earL, earR, tail, loot)
  g.position.set(-4.5, 0, .95)
  g.visible = false
  return {group: g, legs, tail}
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

export function createGiftComedy(scene: T.Scene) {
  const chili = buildChiliProp()
  const giant = buildGiantBakso()
  const antigrav = buildAntiGravProps()
  const ufo = buildUfoRing()
  const corgiRig = buildCorgiProp()
  const corgi = corgiRig.group
  // Badge berkedip 3D `🐶 MALING BAKSO!` menempel di atas tubuh Corgi (Blueprint V3)
  const corgiBadge = createFloatingBadgeSprite('🐶 MALING BAKSO!')
  corgiBadge.sprite.position.set(0.15, 1.32, 0)
  corgi.add(corgiBadge.sprite)

  const chiliFlames = new T.InstancedMesh(
    new T.DodecahedronGeometry(.14, 0),
    new T.MeshBasicMaterial({color: 0xf97316, transparent: true, opacity: .88}),
    32
  )
  chiliFlames.name = 'gift-comedy-chili-flames'

  // 26 pecahan bakso kecil memantul ke seluruh teras (Blueprint V3)
  const giantShards = new T.InstancedMesh(
    new T.IcosahedronGeometry(.21, 0),
    new T.MeshLambertMaterial({color: 0x8d6e63}),
    26
  )
  giantShards.name = 'gift-comedy-giantbakso-shards'

  for (const m of [chiliFlames, giantShards]) {
    m.frustumCulled = false
    m.visible = false
    scene.add(m)
  }
  scene.add(chili, giant, antigrav, ufo, corgi)

  const dummy = new T.Object3D()
  let active: GiftComedyKey | null = null

  function update(giftKey: string | null | undefined) {
    active =
      giftKey === 'chili' || giftKey === 'giantbakso' || giftKey === 'antigrav' || giftKey === 'corgi'
        ? giftKey
        : null
    chili.visible = active === 'chili'
    chiliFlames.visible = active === 'chili'
    giant.visible = active === 'giantbakso'
    giantShards.visible = active === 'giantbakso'
    antigrav.visible = active === 'antigrav'
    ufo.visible = active === 'antigrav'
    corgi.visible = active === 'corgi'
    if (!active) {
      antigrav.position.y = .6
      giant.position.y = 3.2
      corgi.position.x = -4.5
    }
  }

  function step(time: number) {
    if (active === 'chili') {
      chili.position.y = 2.2 + Math.sin(time * 9) * .18
      chili.rotation.y = time * 2.6
      chili.scale.setScalar(.95 + Math.abs(Math.sin(time * 12)) * .2)
      for (let i = 0; i < chiliFlames.count; i++) {
        const h = (time * 1.9 + i * .13) % 1
        const angle = i * 1.7 + time * 2.5
        const r = .35 + h * 2.1
        dummy.position.set(Math.cos(angle) * r, 1.5 + h * 3.4, -1.5 + Math.sin(angle) * r * .7)
        dummy.rotation.set(time * 4 + i, time * 3, 0)
        dummy.scale.setScalar(Math.max(.2, 1.2 - h * .9))
        dummy.updateMatrix()
        chiliFlames.setMatrixAt(i, dummy.matrix)
      }
      chiliFlames.instanceMatrix.needsUpdate = true
    } else if (active === 'giantbakso') {
      const cycle = (time * .9) % 1
      const falling = cycle < 0.45
      if (falling) {
        const p = cycle / 0.45
        giant.position.y = 5.4 - p * p * 4.2
        giant.scale.setScalar(1)
      } else {
        const p = (cycle - 0.45) / 0.55
        giant.position.y = 1.15 + Math.abs(Math.sin(p * Math.PI * 2)) * .7
        giant.scale.setScalar(Math.max(.55, 1 - p * .35))
      }
      giant.rotation.x = time * 1.6
      giant.rotation.z = Math.sin(time * 2) * .25
      for (let i = 0; i < giantShards.count; i++) {
        const spread = falling ? 0 : ((cycle - 0.45) / 0.55) * 2.8
        const angle = (i / giantShards.count) * Math.PI * 2
        const bounce = falling ? 0 : Math.abs(Math.sin(((cycle - 0.45) / 0.55) * Math.PI * 2 + i)) * 1.1
        dummy.position.set(Math.cos(angle) * spread, .4 + bounce, .4 + Math.sin(angle) * spread * .8)
        dummy.rotation.set(time * 4 + i, time * 3 + i, 0)
        dummy.scale.setScalar(falling ? 0.001 : .95)
        dummy.updateMatrix()
        giantShards.setMatrixAt(i, dummy.matrix)
      }
      giantShards.instanceMatrix.needsUpdate = true
    } else if (active === 'antigrav') {
      antigrav.position.y = 1.45 + Math.sin(time * 2.4) * .55
      antigrav.rotation.y = time * .9
      ufo.rotation.y = time * 2.1
      ufo.position.y = 5.4 + Math.sin(time * 2.6) * .22
    } else if (active === 'corgi') {
      const phase = ((time * .75) % 1 + 1) % 1
      corgi.position.x = -4.6 + phase * 9.2
      corgi.position.y = Math.abs(Math.sin(time * 16)) * .22
      corgi.rotation.y = 0
      const legPhase = time * 18
      corgiRig.legs.forEach((leg, idx) => {
        leg.rotation.z = Math.sin(legPhase + (idx % 2 === 0 ? 0 : Math.PI)) * .55
      })
      corgiRig.tail.rotation.z = .35 + Math.sin(time * 22) * .45
      corgiBadge.step(time)
    }
  }

  function dispose() {
    corgi.remove(corgiBadge.sprite)
    corgiBadge.dispose()
    for (const g of [chili, giant, antigrav, ufo, corgi]) disposeGroup(scene, g)
    for (const m of [chiliFlames, giantShards]) {
      scene.remove(m)
      m.geometry.dispose()
      ;(m.material as T.Material).dispose()
      m.dispose()
    }
  }

  return {
    update,
    step,
    corgiX: () => (active === 'corgi' ? corgi.position.x : 0),
    dispose
  }
}
