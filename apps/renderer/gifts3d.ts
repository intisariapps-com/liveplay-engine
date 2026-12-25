import * as T from 'three'
import {formatThanks, type ThanksBanner} from '../../games/warung-bakso/phrases.ts'

type GiftEffects = {flower?: number; coffee?: number; party?: number}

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
  const partyMesh = new T.InstancedMesh(
    new T.BoxGeometry(.18, .06, .18),
    new T.MeshBasicMaterial({color: 0xfacc15}),
    36
  )

  for (const m of [flowerMesh, coffeeMesh, partyMesh]) {
    m.frustumCulled = false
    m.visible = false
    scene.add(m)
  }

  const dummy = new T.Object3D()
  let active = {flower: false, coffee: false, party: false}
  let banner: HTMLDivElement | null = null
  let lastText = ''

  function update(effects?: GiftEffects) {
    active = {
      flower: !!effects?.flower,
      coffee: !!effects?.coffee,
      party: !!effects?.party
    }
    flowerMesh.visible = active.flower
    coffeeMesh.visible = active.coffee
    partyMesh.visible = active.party
  }

  function step(time: number) {
    if (active.flower) {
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
      m.geometry.dispose()
      ;(m.material as T.Material).dispose()
      m.dispose()
    }
    banner?.remove()
  }

  return {update, step, syncThanks, dispose}
}
