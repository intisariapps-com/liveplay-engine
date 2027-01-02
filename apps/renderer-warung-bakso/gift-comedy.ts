import * as T from 'three'
import {createFloatingBadgeSprite} from './hologram.ts'

export type GiftComedyKey = 'chili' | 'giantbakso' | 'antigrav' | 'corgi'

function buildChiliProp(): T.Group {
  const g = new T.Group()
  g.name = 'gift-comedy-chili'
  const pod = new T.Mesh(new T.ConeGeometry(0.32, 1.25, 10), new T.MeshLambertMaterial({color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.35}))
  pod.rotation.z = 0.55
  const stem = new T.Mesh(new T.CylinderGeometry(0.05, 0.06, 0.28, 6), new T.MeshLambertMaterial({color: 0x16a34a}))
  stem.position.set(-0.34, 0.54, 0)
  stem.rotation.z = 0.55
  const flame1 = new T.Mesh(new T.DodecahedronGeometry(0.28, 0), new T.MeshBasicMaterial({color: 0xf97316}))
  flame1.position.set(0.36, 0.34, 0.1)
  const flame2 = new T.Mesh(new T.DodecahedronGeometry(0.22, 0), new T.MeshBasicMaterial({color: 0xfacc15}))
  flame2.position.set(0.54, 0.62, -0.05)
  g.add(pod, stem, flame1, flame2)
  g.position.set(0.95, 2.35, -1.25)
  g.visible = false
  return g
}

function buildChiliHeatRing(): T.Group {
  const g = new T.Group()
  g.name = 'gift-comedy-chili-ring'
  const outer = new T.Mesh(
    new T.TorusGeometry(1.75, 0.09, 8, 24),
    new T.MeshBasicMaterial({color: 0xf97316, transparent: true, opacity: 0.72})
  )
  outer.rotation.x = Math.PI / 2
  const inner = new T.Mesh(
    new T.TorusGeometry(1.15, 0.07, 8, 20),
    new T.MeshBasicMaterial({color: 0xfef08a, transparent: true, opacity: 0.8})
  )
  inner.rotation.x = Math.PI / 2
  g.add(outer, inner)
  g.position.set(-0.35, 1.15, -2.05)
  g.visible = false
  return g
}

function buildGiantBakso(): T.Group {
  const g = new T.Group()
  g.name = 'gift-comedy-giantbakso'
  const ball = new T.Mesh(new T.IcosahedronGeometry(1.28, 2), new T.MeshLambertMaterial({color: 0x8d6e63}))
  const garnish = new T.Mesh(new T.TorusGeometry(0.74, 0.13, 6, 16), new T.MeshLambertMaterial({color: 0x22c55e}))
  garnish.rotation.x = Math.PI / 2
  garnish.position.y = 0.94
  const brothRing = new T.Mesh(
    new T.TorusGeometry(1.05, 0.08, 6, 18),
    new T.MeshBasicMaterial({color: 0xfde047, transparent: true, opacity: 0.78})
  )
  brothRing.rotation.x = Math.PI / 2
  brothRing.position.y = -0.3
  g.add(ball, garnish, brothRing)
  g.position.set(0, 3.2, 0.45)
  g.visible = false
  return g
}

function buildGiantTargetAndShockwave(): {target: T.Mesh; shockwave: T.Mesh} {
  const target = new T.Mesh(
    new T.RingGeometry(0.55, 1.35, 24),
    new T.MeshBasicMaterial({color: 0xef4444, transparent: true, opacity: 0.55, side: T.DoubleSide})
  )
  target.name = 'gift-comedy-giantbakso-target'
  target.rotation.x = -Math.PI / 2
  target.position.set(0, 0.08, 0.45)
  target.visible = false

  const shockwave = new T.Mesh(
    new T.RingGeometry(0.85, 1.45, 28),
    new T.MeshBasicMaterial({color: 0xfacc15, transparent: true, opacity: 0.85, side: T.DoubleSide})
  )
  shockwave.name = 'gift-comedy-giantbakso-shockwave'
  shockwave.rotation.x = -Math.PI / 2
  shockwave.position.set(0, 0.11, 0.45)
  shockwave.visible = false
  return {target, shockwave}
}

function buildAntiGravProps(): T.Group {
  const g = new T.Group()
  g.name = 'gift-comedy-antigrav'
  const items: [number, number, number, number, number][] = [
    [-2.5, 0.4, 0.8, 0xef4444, 0.25],
    [2.5, 0.6, 0.6, 0xf59e0b, 0.25],
    [-1.4, 0.9, 2.6, 0xfef3c7, 0.28],
    [1.6, 0.5, 2.4, 0x10b981, 0.25],
    [-2.9, 1.1, 2.2, 0x38bdf8, 0.22],
    [2.8, 1.0, 1.9, 0xf472b6, 0.22],
    [0.1, 0.8, 2.9, 0xfacc15, 0.26],
    [-0.9, 1.2, -0.4, 0x8d6e63, 0.22]
  ]
  for (const [x, y, z, color, r] of items) {
    const prop = new T.Mesh(new T.CylinderGeometry(r, r * 0.72, 0.36, 10), new T.MeshLambertMaterial({color}))
    prop.position.set(x, y, z)
    g.add(prop)
  }
  g.position.set(0, 0.6, 0)
  g.visible = false
  return g
}

function buildUfoRing(): T.Group {
  const g = new T.Group()
  g.name = 'gift-comedy-ufo'
  const saucer = new T.Mesh(new T.TorusGeometry(1.32, 0.2, 10, 24), new T.MeshLambertMaterial({color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45}))
  saucer.rotation.x = Math.PI / 2
  const dome = new T.Mesh(new T.SphereGeometry(0.64, 14, 10), new T.MeshBasicMaterial({color: 0xa5f3fc, transparent: true, opacity: 0.82}))
  dome.position.y = 0.2
  const beam = new T.Mesh(
    new T.ConeGeometry(2.35, 4.3, 20, 1, true),
    new T.MeshBasicMaterial({color: 0x7dd3fc, transparent: true, opacity: 0.26, side: T.DoubleSide})
  )
  beam.position.y = -2.15
  g.add(saucer, dome, beam)
  // Lampu neon keliling piring terbang
  const bulbGeo = new T.SphereGeometry(0.11, 8, 8)
  const bulbColors = [0xfacc15, 0x4ade80, 0xf472b6, 0xffffff]
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const bulb = new T.Mesh(bulbGeo, new T.MeshBasicMaterial({color: bulbColors[i % bulbColors.length]}))
    bulb.position.set(Math.cos(a) * 1.32, -0.04, Math.sin(a) * 1.32)
    g.add(bulb)
  }
  // Posisi y=4.65 agar berada rapi di bawah Zona Emas Hologram
  g.position.set(0, 4.65, 0.5)
  g.visible = false
  return g
}

function buildCorgiProp(): {group: T.Group; legs: T.Mesh[]; tail: T.Mesh; ears: T.Mesh[]} {
  const g = new T.Group()
  g.name = 'gift-comedy-corgi'
  const body = new T.Mesh(new T.BoxGeometry(0.84, 0.42, 0.46), new T.MeshLambertMaterial({color: 0xf59e0b}))
  body.position.y = 0.38
  const belly = new T.Mesh(new T.BoxGeometry(0.7, 0.18, 0.47), new T.MeshLambertMaterial({color: 0xfffbeb}))
  belly.position.y = 0.23
  const head = new T.Mesh(new T.BoxGeometry(0.4, 0.36, 0.38), new T.MeshLambertMaterial({color: 0xf59e0b}))
  head.position.set(0.5, 0.58, 0)
  const earL = new T.Mesh(new T.ConeGeometry(0.1, 0.24, 4), new T.MeshLambertMaterial({color: 0xd97706}))
  earL.position.set(0.48, 0.84, 0.12)
  const earR = earL.clone()
  earR.position.z = -0.12
  const tail = new T.Mesh(new T.BoxGeometry(0.2, 0.14, 0.14), new T.MeshLambertMaterial({color: 0xfffbeb}))
  tail.position.set(-0.48, 0.5, 0)
  const loot = new T.Mesh(new T.SphereGeometry(0.2, 10, 10), new T.MeshLambertMaterial({color: 0x8d6e63}))
  loot.position.set(0.78, 0.52, 0)

  const legGeo = new T.BoxGeometry(0.13, 0.24, 0.13)
  const legMat = new T.MeshLambertMaterial({color: 0xfffbeb})
  const legs: T.Mesh[] = []
  for (const [lx, lz] of [[0.26, 0.15], [0.26, -0.15], [-0.26, 0.15], [-0.26, -0.15]]) {
    const leg = new T.Mesh(legGeo, legMat)
    leg.position.set(lx, 0.13, lz)
    legs.push(leg)
    g.add(leg)
  }
  g.add(body, belly, head, earL, earR, tail, loot)
  g.scale.setScalar(1.35)
  g.position.set(-4.5, 0, 1.15)
  g.visible = false
  return {group: g, legs, tail, ears: [earL, earR]}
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
  const chiliRing = buildChiliHeatRing()
  const giant = buildGiantBakso()
  const {target: giantTarget, shockwave: giantShockwave} = buildGiantTargetAndShockwave()
  const antigrav = buildAntiGravProps()
  const ufo = buildUfoRing()
  const corgiRig = buildCorgiProp()
  const corgi = corgiRig.group

  // Badge 3D proporsional di atas Corgi agar tidak bertabrakan dengan HUD
  const corgiBadge = createFloatingBadgeSprite('🐶 BAKSO SULTAN!')
  corgiBadge.sprite.position.set(0.15, 1.38, 0)
  corgiBadge.sprite.scale.set(1.85, 0.44, 1)
  corgi.add(corgiBadge.sprite)

  // Semburan 45 bola api & asap dari depan koki (S18)
  const chiliFlames = new T.InstancedMesh(
    new T.DodecahedronGeometry(0.18, 0),
    new T.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.9}),
    45
  )
  chiliFlames.name = 'gift-comedy-chili-flames'
  const firePalette = [0xef4444, 0xf97316, 0xfacc15, 0xfef08a]
  const tmpColor = new T.Color()
  for (let i = 0; i < chiliFlames.count; i++) {
    tmpColor.setHex(firePalette[i % firePalette.length])
    chiliFlames.setColorAt(i, tmpColor)
  }
  if (chiliFlames.instanceColor) chiliFlames.instanceColor.needsUpdate = true

  // 32 pecahan bakso memantul parabolik ke seluruh teras (S18)
  const giantShards = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.24, 0),
    new T.MeshLambertMaterial({color: 0x8d6e63}),
    32
  )
  giantShards.name = 'gift-comedy-giantbakso-shards'

  // 14 kepulan debu lari di belakang kaki Corgi (S18)
  const corgiDust = new T.InstancedMesh(
    new T.DodecahedronGeometry(0.18, 0),
    new T.MeshBasicMaterial({color: 0xfacc15, transparent: true, opacity: 0.78}),
    14
  )
  corgiDust.name = 'gift-comedy-corgi-dust'

  for (const m of [chiliFlames, giantShards, corgiDust]) {
    m.frustumCulled = false
    m.visible = false
    scene.add(m)
  }
  scene.add(chili, chiliRing, giant, giantTarget, giantShockwave, antigrav, ufo, corgi)

  const dummy = new T.Object3D()
  let active: GiftComedyKey | null = null
  let corgiStartedAt: number | undefined

  function update(giftKey: string | null | undefined) {
    const next =
      giftKey === 'chili' || giftKey === 'giantbakso' || giftKey === 'antigrav' || giftKey === 'corgi'
        ? giftKey
        : null
    if (next !== active) corgiStartedAt = undefined
    active = next
    chili.visible = active === 'chili'
    chiliRing.visible = active === 'chili'
    chiliFlames.visible = active === 'chili'
    giant.visible = active === 'giantbakso'
    giantTarget.visible = active === 'giantbakso'
    giantShockwave.visible = active === 'giantbakso'
    giantShards.visible = active === 'giantbakso'
    antigrav.visible = active === 'antigrav'
    ufo.visible = active === 'antigrav'
    corgi.visible = active === 'corgi'
    corgiDust.visible = active === 'corgi'
    if (!active) {
      antigrav.position.y = 0.6
      giant.position.y = 3.2
      corgi.position.x = -4.5
    }
  }

  function step(time: number) {
    if (active === 'chili') {
      chili.position.y = 2.35 + Math.sin(time * 9) * 0.2
      chili.rotation.y = time * 2.8
      chili.scale.setScalar(1.0 + Math.abs(Math.sin(time * 12)) * 0.22)
      chiliRing.rotation.y = time * 4.2
      chiliRing.scale.setScalar(0.92 + Math.abs(Math.sin(time * 8)) * 0.24)
      for (let i = 0; i < chiliFlames.count; i++) {
        const h = (time * 2.1 + i * 0.11) % 1
        // Semburan maju keluar dari depan mulut koki (-0.38, 2.0, -2.0) ke arah teras
        const spread = (i % 9 - 4) * 0.18 * h
        const burstZ = -1.9 + h * 3.4
        const burstY = 2.0 + Math.sin(h * Math.PI) * 1.15 + ((i % 3) - 1) * 0.25 * h
        dummy.position.set(-0.35 + spread + Math.sin(time * 7 + i) * 0.18, burstY, burstZ)
        dummy.rotation.set(time * 5 + i, time * 4, i)
        dummy.scale.setScalar(0.45 + Math.sin(h * Math.PI) * 1.15)
        dummy.updateMatrix()
        chiliFlames.setMatrixAt(i, dummy.matrix)
      }
      chiliFlames.instanceMatrix.needsUpdate = true
    } else if (active === 'giantbakso') {
      const cycle = (time * 0.9) % 1
      const falling = cycle < 0.45
      if (falling) {
        const p = cycle / 0.45
        giant.position.y = 5.2 - p * p * 4.05
        giant.scale.setScalar(0.9 + p * 0.2)
        giantTarget.visible = true
        giantTarget.scale.setScalar(0.55 + p * 0.75)
        giantShockwave.visible = false
      } else {
        const p = (cycle - 0.45) / 0.55
        giant.position.y = 1.15 + Math.abs(Math.sin(p * Math.PI * 2)) * 0.72
        giant.scale.setScalar(Math.max(0.58, 1.08 - p * 0.38))
        giantTarget.visible = false
        giantShockwave.visible = true
        giantShockwave.scale.setScalar(0.6 + p * 2.8)
        ;(giantShockwave.material as T.MeshBasicMaterial).opacity = Math.max(0, 0.88 * (1 - p))
      }
      giant.rotation.x = time * 1.8
      giant.rotation.z = Math.sin(time * 2.2) * 0.28
      for (let i = 0; i < giantShards.count; i++) {
        const p = falling ? 0 : (cycle - 0.45) / 0.55
        const spread = p * 3.4
        const angle = (i / giantShards.count) * Math.PI * 2
        const bounce = falling ? 0 : Math.abs(Math.sin(p * Math.PI * 2 + i * 0.7)) * (1.45 * (1 - p * 0.4))
        dummy.position.set(Math.cos(angle) * spread, 0.35 + bounce, 0.45 + Math.sin(angle) * spread * 0.85)
        dummy.rotation.set(time * 4.5 + i, time * 3.5 + i, 0)
        dummy.scale.setScalar(falling ? 0.001 : 0.95)
        dummy.updateMatrix()
        giantShards.setMatrixAt(i, dummy.matrix)
      }
      giantShards.instanceMatrix.needsUpdate = true
    } else if (active === 'antigrav') {
      antigrav.position.y = 1.35 + Math.sin(time * 2.4) * 0.5
      antigrav.rotation.y = time * 1.1
      ufo.rotation.y = time * 2.4
      ufo.position.y = 4.65 + Math.sin(time * 2.6) * 0.2
    } else if (active === 'corgi') {
      corgiStartedAt ??= time
      const elapsed = ((time - corgiStartedAt) % 5.5 + 5.5) % 5.5
      const runInEnd = 2.2
      const centerHoldEnd = 3.2
      if (elapsed < runInEnd) {
        corgi.position.x = -4.6 + (elapsed / runInEnd) * 4.6
      } else if (elapsed < centerHoldEnd) {
        corgi.position.x = 0
      } else {
        corgi.position.x = ((elapsed - centerHoldEnd) / (5.5 - centerHoldEnd)) * 4.6
      }
      const centerJump = elapsed >= runInEnd && elapsed < centerHoldEnd
        ? Math.abs(Math.sin((elapsed - runInEnd) * Math.PI * 2)) * 0.72
        : 0
      corgi.position.z = 1.15 + Math.sin(elapsed * 4.2) * 0.65
      corgi.position.y = centerJump + Math.abs(Math.sin(elapsed * 16)) * 0.12
      corgi.rotation.y = Math.cos(time * 4.2) * 0.22
      const legPhase = time * 18
      corgiRig.legs.forEach((leg, idx) => {
        leg.rotation.z = Math.sin(legPhase + (idx % 2 === 0 ? 0 : Math.PI)) * 0.62
      })
      corgiRig.ears.forEach((ear, idx) => {
        ear.rotation.z = Math.sin(time * 16 + idx * 0.6) * 0.22
      })
      corgiRig.tail.rotation.z = 0.38 + Math.sin(time * 22) * 0.48
      corgiBadge.step(time)
      for (let i = 0; i < corgiDust.count; i++) {
        const age = (elapsed * 0.58 + i * 0.22) % 1
        dummy.position.set(
          corgi.position.x - 0.65 - age * 1.8,
          0.18 + age * 0.55,
          corgi.position.z + Math.sin(i * 2.4) * 0.28
        )
        dummy.rotation.set(time * 3 + i, time * 2, 0)
        dummy.scale.setScalar((1 - age) * 1.1)
        dummy.updateMatrix()
        corgiDust.setMatrixAt(i, dummy.matrix)
      }
      corgiDust.instanceMatrix.needsUpdate = true
    }
  }

  function dispose() {
    corgi.remove(corgiBadge.sprite)
    corgiBadge.dispose()
    for (const g of [chili, chiliRing, giant, antigrav, ufo, corgi]) disposeGroup(scene, g)
    for (const mesh of [giantTarget, giantShockwave]) {
      scene.remove(mesh)
      mesh.geometry.dispose()
      ;(mesh.material as T.Material).dispose()
    }
    for (const m of [chiliFlames, giantShards, corgiDust]) {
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
