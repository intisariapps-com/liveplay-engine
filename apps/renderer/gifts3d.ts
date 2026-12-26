import * as T from 'three'
import {formatThanks, type ThanksBanner} from '../../games/warung-bakso/phrases.ts'

type GiftEffects = {flower?: number; coffee?: number; party?: number; rain?: number}
type GiftSceneRef = {eventId?: string; key?: string; kind?: 'flower' | 'coffee' | 'party' | 'rain'}

function buildRoseBouquet(): T.Group {
  const g = new T.Group()
  g.name = 'gift-rose-bouquet'
  const wrap = new T.Mesh(
    new T.ConeGeometry(.24, .56, 8),
    new T.MeshLambertMaterial({color: 0xfef3c7})
  )
  wrap.rotation.x = Math.PI
  wrap.position.y = -.05
  const stem = new T.Mesh(
    new T.CylinderGeometry(.04, .05, .42, 6),
    new T.MeshLambertMaterial({color: 0x15803d})
  )
  stem.position.y = .18
  g.add(wrap, stem)
  const petalOffsets: [number, number, number, number][] = [
    [0, .42, 0, 0xf43f5e],
    [-.14, .34, .09, 0xfb7185],
    [.14, .34, .07, 0xe11d48]
  ]
  for (const [x, y, z, color] of petalOffsets) {
    const bud = new T.Mesh(new T.DodecahedronGeometry(.14, 0), new T.MeshLambertMaterial({color}))
    bud.position.set(x, y, z)
    g.add(bud)
  }
  g.position.set(.42, 1.72, -1.78)
  g.visible = false
  return g
}

function buildCoffeeCup(): T.Group {
  const g = new T.Group()
  g.name = 'gift-coffee-cup'
  const cup = new T.Mesh(
    new T.CylinderGeometry(.22, .16, .46, 12),
    new T.MeshLambertMaterial({color: 0xfef3c7})
  )
  const sleeve = new T.Mesh(
    new T.CylinderGeometry(.205, .185, .18, 12),
    new T.MeshLambertMaterial({color: 0x92400e})
  )
  const lid = new T.Mesh(
    new T.CylinderGeometry(.24, .23, .08, 12),
    new T.MeshLambertMaterial({color: 0x451a03})
  )
  lid.position.y = .26
  const steamRing = new T.Mesh(
    new T.TorusGeometry(.11, .025, 6, 12),
    new T.MeshBasicMaterial({color: 0xfffbeb, transparent: true, opacity: .75})
  )
  steamRing.rotation.x = Math.PI / 2
  steamRing.position.y = .45
  g.add(cup, sleeve, lid, steamRing)
  g.position.set(.26, 1.96, -1.78)
  g.visible = false
  return g
}

function buildFallbackBowl(): T.Group {
  const g = new T.Group()
  g.name = 'gift-fallback-bowl'
  const bowl = new T.Mesh(
    new T.CylinderGeometry(.32, .18, .26, 12),
    new T.MeshLambertMaterial({color: 0xf59e0b})
  )
  const broth = new T.Mesh(
    new T.CircleGeometry(.28, 12),
    new T.MeshBasicMaterial({color: 0xfef08a})
  )
  broth.rotation.x = -Math.PI / 2
  broth.position.y = .135
  const ring = new T.Mesh(
    new T.TorusGeometry(.36, .035, 8, 16),
    new T.MeshBasicMaterial({color: 0xfde047})
  )
  ring.rotation.x = Math.PI / 2
  ring.position.y = .26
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

export function giftEffects3d(scene: T.Scene, stage: HTMLElement) {
  const flowerMesh = new T.InstancedMesh(
    new T.CircleGeometry(.18, 5),
    new T.MeshBasicMaterial({color: 0xf43f5e, side: T.DoubleSide}),
    28
  )
  const coffeeMesh = new T.InstancedMesh(
    new T.IcosahedronGeometry(.14, 0),
    new T.MeshLambertMaterial({color: 0x78350f}),
    22
  )
  // 95 keping konfeti warna-warni meledak saat Galaxy & Pesta (Blueprint V3)
  const partyMesh = new T.InstancedMesh(
    new T.BoxGeometry(.18, .06, .18),
    new T.MeshBasicMaterial({color: 0xffffff}),
    95
  )
  const confettiPalette = [0xfacc15, 0xf472b6, 0x38bdf8, 0x4ade80, 0xfb923c, 0xc084fc]
  const tmpColor = new T.Color()
  for (let i = 0; i < partyMesh.count; i++) {
    tmpColor.setHex(confettiPalette[i % confettiPalette.length])
    partyMesh.setColorAt(i, tmpColor)
  }
  if (partyMesh.instanceColor) partyMesh.instanceColor.needsUpdate = true

  const roseProp = buildRoseBouquet()
  const coffeeProp = buildCoffeeCup()
  const fallbackProp = buildFallbackBowl()

  for (const m of [flowerMesh, coffeeMesh, partyMesh]) {
    m.frustumCulled = false
    m.visible = false
    scene.add(m)
  }
  scene.add(roseProp, coffeeProp, fallbackProp)

  const dummy = new T.Object3D()
  let active = {flower: false, coffee: false, party: false, rain: false}
  let banner: HTMLDivElement | null = null
  let lastText = ''

  function update(effects?: GiftEffects, giftScene?: GiftSceneRef) {
    const hasScene = Boolean(giftScene?.kind)
    active = {
      flower: hasScene ? giftScene?.kind === 'flower' : !!effects?.flower,
      coffee: hasScene ? giftScene?.kind === 'coffee' : !!effects?.coffee,
      party: hasScene ? giftScene?.kind === 'party' : !!effects?.party,
      rain: hasScene ? giftScene?.kind === 'rain' : false
    }
    flowerMesh.visible = active.flower
    coffeeMesh.visible = active.coffee
    partyMesh.visible = active.party
    roseProp.visible = active.flower
    coffeeProp.visible = active.coffee
    fallbackProp.visible = active.rain
  }

  function step(time: number) {
    if (active.flower) {
      roseProp.position.set(.42 + Math.sin(time * 2.1) * .06, 1.72 + Math.sin(time * 3.2) * .1, -1.78)
      roseProp.rotation.y = Math.sin(time * 2.1) * .45
      for (let i = 0; i < flowerMesh.count; i++) {
        const y = 11 - ((time * 2.4 + i * 1.9) % 11)
        dummy.position.set(((i * 5.7) % 8.4) - 4.2 + Math.sin(time * 2 + i) * .4, y, (i % 7) - 1)
        dummy.rotation.set(time * 1.8 + i, time * 1.2 + i * .7, i)
        dummy.scale.setScalar(.8 + .4 * Math.sin(time * 3 + i))
        dummy.updateMatrix()
        flowerMesh.setMatrixAt(i, dummy.matrix)
      }
      flowerMesh.instanceMatrix.needsUpdate = true
    }
    if (active.coffee) {
      coffeeProp.position.set(.35 + Math.cos(time * 2.4) * .45, 2.0 + Math.sin(time * 4) * .12, -1.7 + Math.sin(time * 2.4) * .28)
      coffeeProp.rotation.y = time * 1.9
      for (let i = 0; i < coffeeMesh.count; i++) {
        const h = (time * .9 + i * .23) % 1
        const angle = time * 1.7 + i * 1.3
        dummy.position.set(Math.cos(angle) * (1.2 + (i % 3) * .8), .8 + h * 5.5, Math.sin(angle) * (1.2 + (i % 3) * .8))
        dummy.rotation.set(time + i, time * 1.4, 0)
        dummy.scale.setScalar(1.1 - h * .6)
        dummy.updateMatrix()
        coffeeMesh.setMatrixAt(i, dummy.matrix)
      }
      coffeeMesh.instanceMatrix.needsUpdate = true
    }
    if (active.party) {
      for (let i = 0; i < partyMesh.count; i++) {
        const t = (time * 3.1 + i * .73) % 3.5
        const spread = t * 1.6
        const angle = i * 2.399
        dummy.position.set(Math.cos(angle) * spread, 9 - t * t * .9 + Math.sin(i) * .8, Math.sin(angle) * spread)
        dummy.rotation.set(time * 4 + i, time * 5 + i, time * 3)
        dummy.scale.setScalar(Math.max(.2, 1.3 - t * .3))
        dummy.updateMatrix()
        partyMesh.setMatrixAt(i, dummy.matrix)
      }
      partyMesh.instanceMatrix.needsUpdate = true
    }
    if (active.rain) {
      fallbackProp.position.y = 2.02 + Math.abs(Math.sin(time * 4.5)) * .16
      fallbackProp.rotation.y = time * 1.9
    }
  }

  function syncThanks(thanks?: ThanksBanner) {
    if (!thanks) {
      if (banner) {
        banner.remove()
        banner = null
        lastText = ''
      }
      return
    }
    const text = formatThanks(thanks)
    if (!banner) {
      banner = document.createElement('div')
      banner.className = 'thanks-banner'
      stage.append(banner)
    }
    if (text !== lastText) {
      banner.textContent = text
      lastText = text
    }
  }

  function dispose() {
    for (const m of [flowerMesh, coffeeMesh, partyMesh]) {
      scene.remove(m)
      m.geometry.dispose()
      ;(m.material as T.Material).dispose()
      m.dispose()
    }
    for (const prop of [roseProp, coffeeProp, fallbackProp]) {
      disposeGroup(scene, prop)
    }
    banner?.remove()
  }

  return {update, step, syncThanks, dispose}
}
