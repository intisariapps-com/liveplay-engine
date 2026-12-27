import * as T from 'three'
import type {ThanksBanner} from '../../games/warung-bakso/phrases.ts'

type GiftEffects = {flower?: number; coffee?: number; party?: number; rain?: number}
type GiftSceneRef = {eventId?: string; key?: string; kind?: 'flower' | 'coffee' | 'party' | 'rain'}

function createPetalGeometry(): T.ShapeGeometry {
  const shape = new T.Shape()
  shape.moveTo(0, -0.14)
  shape.bezierCurveTo(0.15, -0.04, 0.16, 0.14, 0, 0.18)
  shape.bezierCurveTo(-0.16, 0.14, -0.15, -0.04, 0, -0.14)
  return new T.ShapeGeometry(shape, 8)
}

function buildRoseBouquet(): T.Group {
  const g = new T.Group()
  g.name = 'gift-rose-bouquet'
  const wrap = new T.Mesh(
    new T.ConeGeometry(0.32, 0.72, 10),
    new T.MeshLambertMaterial({color: 0xfef3c7})
  )
  wrap.rotation.x = Math.PI
  wrap.position.y = -0.05
  const stem = new T.Mesh(
    new T.CylinderGeometry(0.05, 0.06, 0.52, 6),
    new T.MeshLambertMaterial({color: 0x15803d})
  )
  stem.position.y = 0.22
  const aura = new T.Mesh(
    new T.TorusGeometry(0.46, 0.035, 8, 20),
    new T.MeshBasicMaterial({color: 0xfde047, transparent: true, opacity: 0.72})
  )
  aura.rotation.x = Math.PI / 2
  aura.position.y = 0.26
  g.add(wrap, stem, aura)
  const petalOffsets: [number, number, number, number][] = [
    [0, 0.54, 0, 0xf43f5e],
    [-0.18, 0.44, 0.12, 0xfb7185],
    [0.18, 0.44, 0.1, 0xe11d48],
    [0, 0.42, -0.16, 0xfda4af]
  ]
  for (const [x, y, z, color] of petalOffsets) {
    const bud = new T.Mesh(new T.DodecahedronGeometry(0.17, 0), new T.MeshLambertMaterial({color}))
    bud.position.set(x, y, z)
    g.add(bud)
  }
  g.position.set(0.46, 1.82, -1.65)
  g.visible = false
  return g
}

function buildCoffeeCup(): T.Group {
  const g = new T.Group()
  g.name = 'gift-coffee-cup'
  const cup = new T.Mesh(
    new T.CylinderGeometry(0.32, 0.22, 0.64, 14),
    new T.MeshLambertMaterial({color: 0xfef3c7})
  )
  const sleeve = new T.Mesh(
    new T.CylinderGeometry(0.295, 0.265, 0.24, 14),
    new T.MeshLambertMaterial({color: 0x92400e})
  )
  const lid = new T.Mesh(
    new T.CylinderGeometry(0.34, 0.33, 0.1, 14),
    new T.MeshLambertMaterial({color: 0x451a03})
  )
  lid.position.y = 0.36
  const energyRing = new T.Mesh(
    new T.TorusGeometry(0.56, 0.045, 8, 22),
    new T.MeshBasicMaterial({color: 0xfacc15, transparent: true, opacity: 0.85})
  )
  energyRing.rotation.x = Math.PI / 2
  energyRing.position.y = 0.05
  const steamRing = new T.Mesh(
    new T.TorusGeometry(0.16, 0.035, 6, 14),
    new T.MeshBasicMaterial({color: 0xfffbeb, transparent: true, opacity: 0.8})
  )
  steamRing.rotation.x = Math.PI / 2
  steamRing.position.y = 0.62
  g.add(cup, sleeve, lid, energyRing, steamRing)
  g.position.set(0.32, 2.1, -1.68)
  g.visible = false
  return g
}

function buildFallbackBowl(): T.Group {
  const g = new T.Group()
  g.name = 'gift-fallback-bowl'
  const bowl = new T.Mesh(
    new T.CylinderGeometry(0.32, 0.18, 0.26, 12),
    new T.MeshLambertMaterial({color: 0xf59e0b})
  )
  const broth = new T.Mesh(
    new T.CircleGeometry(0.28, 12),
    new T.MeshBasicMaterial({color: 0xfef08a})
  )
  broth.rotation.x = -Math.PI / 2
  broth.position.y = 0.135
  const ring = new T.Mesh(
    new T.TorusGeometry(0.36, 0.035, 8, 16),
    new T.MeshBasicMaterial({color: 0xfde047})
  )
  ring.rotation.x = Math.PI / 2
  ring.position.y = 0.26
  g.add(bowl, broth, ring)
  g.position.set(0, 2.02, -1.78)
  g.visible = false
  return g
}

function disposeGroup(scene: T.Scene, group: T.Group) {
  scene.remove(group)
  group.traverse(obj => {
    const mesh = obj as T.Mesh
    if (mesh.geometry) mesh.geometry.dispose()
    if (mesh.material) {
      if (Array.isArray(mesh.material)) mesh.material.forEach(m => m.dispose())
      else mesh.material.dispose()
    }
  })
}

export function giftEffects3d(scene: T.Scene, _stage: HTMLElement) {
  // 55 kelopak mawar 3D organik multi-warna (S18 Galaxy-Grade)
  const flowerMesh = new T.InstancedMesh(
    createPetalGeometry(),
    new T.MeshBasicMaterial({color: 0xffffff, side: T.DoubleSide}),
    55
  )
  flowerMesh.name = 'gift-rose-petals'
  const rosePalette = [0xf43f5e, 0xfb7185, 0xfda4af, 0xfde047, 0xe11d48]
  const tmpColor = new T.Color()
  for (let i = 0; i < flowerMesh.count; i++) {
    tmpColor.setHex(rosePalette[i % rosePalette.length])
    flowerMesh.setColorAt(i, tmpColor)
  }
  if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true

  const coffeeMesh = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.16, 0),
    new T.MeshLambertMaterial({color: 0x78350f}),
    26
  )
  coffeeMesh.name = 'gift-coffee-beans'

  // 24 garis kecepatan vertikal emas untuk Turbo Kopi 2× (S18)
  const coffeeSpeedLines = new T.InstancedMesh(
    new T.BoxGeometry(0.055, 1.35, 0.055),
    new T.MeshBasicMaterial({color: 0xfde047, transparent: true, opacity: 0.72}),
    24
  )
  coffeeSpeedLines.name = 'gift-coffee-speedlines'

  // 95 keping konfeti warna-warni meledak saat Galaxy & Pesta (Blueprint V3)
  const partyMesh = new T.InstancedMesh(
    new T.BoxGeometry(0.18, 0.06, 0.18),
    new T.MeshBasicMaterial({color: 0xffffff}),
    95
  )
  const confettiPalette = [0xfacc15, 0xf472b6, 0x38bdf8, 0x4ade80, 0xfb923c, 0xc084fc]
  for (let i = 0; i < partyMesh.count; i++) {
    tmpColor.setHex(confettiPalette[i % confettiPalette.length])
    partyMesh.setColorAt(i, tmpColor)
  }
  if (partyMesh.instanceColor) partyMesh.instanceColor.needsUpdate = true

  const roseProp = buildRoseBouquet()
  const coffeeProp = buildCoffeeCup()
  const fallbackProp = buildFallbackBowl()

  for (const m of [flowerMesh, coffeeMesh, coffeeSpeedLines, partyMesh]) {
    m.frustumCulled = false
    m.visible = false
    scene.add(m)
  }
  scene.add(roseProp, coffeeProp, fallbackProp)

  const dummy = new T.Object3D()
  let active = {flower: false, coffee: false, party: false, rain: false}

  function update(effects?: GiftEffects, giftScene?: GiftSceneRef) {
    const hasScene = Boolean(giftScene?.kind)
    active = {
      flower: hasScene ? giftScene?.kind === 'flower' : !!effects?.flower,
      coffee: hasScene ? giftScene?.kind === 'coffee' : !!effects?.coffee,
      party: hasScene ? giftScene?.kind === 'party' : !!effects?.party,
      rain: hasScene ? giftScene?.kind === 'rain' && giftScene.key === 'unknown' : false
    }
    flowerMesh.visible = active.flower
    coffeeMesh.visible = active.coffee
    coffeeSpeedLines.visible = active.coffee
    partyMesh.visible = active.party
    roseProp.visible = active.flower
    coffeeProp.visible = active.coffee
    fallbackProp.visible = active.rain
  }

  function step(time: number) {
    if (active.flower) {
      roseProp.position.set(0.46 + Math.sin(time * 2.1) * 0.08, 1.82 + Math.sin(time * 3.2) * 0.12, -1.65)
      roseProp.rotation.y = Math.sin(time * 2.1) * 0.55
      for (let i = 0; i < flowerMesh.count; i++) {
        const y = 9.5 - ((time * 2.1 + i * 1.47) % 9.5)
        dummy.position.set(((i * 5.7) % 8.6) - 4.3 + Math.sin(time * 2.4 + i) * 0.55, y, (i % 7) - 1.5)
        dummy.rotation.set(time * 2.1 + i, time * 1.4 + i * 0.7, Math.sin(time * 2 + i))
        dummy.scale.setScalar(0.85 + 0.45 * Math.sin(time * 3 + i))
        dummy.updateMatrix()
        flowerMesh.setMatrixAt(i, dummy.matrix)
      }
      flowerMesh.instanceMatrix.needsUpdate = true
    }
    if (active.coffee) {
      coffeeProp.position.set(0.32 + Math.cos(time * 2.6) * 0.42, 2.12 + Math.sin(time * 4.5) * 0.14, -1.65 + Math.sin(time * 2.6) * 0.25)
      coffeeProp.rotation.y = time * 2.4
      for (let i = 0; i < coffeeMesh.count; i++) {
        const h = (time * 1.15 + i * 0.21) % 1
        const angle = time * 2.2 + i * 1.3
        dummy.position.set(Math.cos(angle) * (1.2 + (i % 3) * 0.78), 0.75 + h * 4.6, Math.sin(angle) * (1.2 + (i % 3) * 0.78))
        dummy.rotation.set(time * 1.6 + i, time * 1.8, 0)
        dummy.scale.setScalar(1.15 - h * 0.55)
        dummy.updateMatrix()
        coffeeMesh.setMatrixAt(i, dummy.matrix)
      }
      coffeeMesh.instanceMatrix.needsUpdate = true
      for (let i = 0; i < coffeeSpeedLines.count; i++) {
        const h = (time * 2.8 + i * 0.19) % 1
        const angle = (i / coffeeSpeedLines.count) * Math.PI * 2 + time * 0.6
        const r = 1.6 + (i % 3) * 1.05
        dummy.position.set(Math.cos(angle) * r, 0.5 + h * 5.2, Math.sin(angle) * r - 0.6)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(1, 0.7 + h * 0.9, 1)
        dummy.updateMatrix()
        coffeeSpeedLines.setMatrixAt(i, dummy.matrix)
      }
      coffeeSpeedLines.instanceMatrix.needsUpdate = true
    }
    if (active.party) {
      for (let i = 0; i < partyMesh.count; i++) {
        const t = (time * 3.1 + i * 0.73) % 3.5
        const spread = t * 1.6
        const angle = i * 2.399
        dummy.position.set(Math.cos(angle) * spread, 8.2 - t * t * 0.85 + Math.sin(i) * 0.7, Math.sin(angle) * spread)
        dummy.rotation.set(time * 4 + i, time * 5 + i, time * 3)
        dummy.scale.setScalar(Math.max(0.2, 1.3 - t * 0.3))
        dummy.updateMatrix()
        partyMesh.setMatrixAt(i, dummy.matrix)
      }
      partyMesh.instanceMatrix.needsUpdate = true
    }
    if (active.rain) {
      fallbackProp.position.y = 2.02 + Math.abs(Math.sin(time * 4.5)) * 0.16
      fallbackProp.rotation.y = time * 1.9
    }
  }

  // Pertahankan tanda tangan syncThanks (no-op) untuk kompatibilitas mundur; banner ditangani oleh HUD + Hologram S18.
  function syncThanks(_thanks?: ThanksBanner) {}

  function dispose() {
    for (const m of [flowerMesh, coffeeMesh, coffeeSpeedLines, partyMesh]) {
      scene.remove(m)
      m.geometry.dispose()
      ;(m.material as T.Material).dispose()
      m.dispose()
    }
    for (const prop of [roseProp, coffeeProp, fallbackProp]) {
      disposeGroup(scene, prop)
    }
  }

  return {update, step, syncThanks, dispose}
}
