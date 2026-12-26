import * as T from 'three'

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

function buildCorgiProp(): T.Group {
  const g = new T.Group()
  g.name = 'gift-comedy-corgi'
  const body = new T.Mesh(new T.BoxGeometry(.75, .38, .42), new T.MeshLambertMaterial({color: 0xf59e0b}))
  body.position.y = .34
  const belly = new T.Mesh(new T.BoxGeometry(.62, .16, .43), new T.MeshLambertMaterial({color: 0xfffbeb}))
  belly.position.y = .2
  const head = new T.Mesh(new T.BoxGeometry(.36, .32, .34), new T.MeshLambertMaterial({color: 0xf59e0b}))
  head.position.set(.44, .52, 0)
  const earL = new T.Mesh(new T.ConeGeometry(.09, .2, 4), new T.MeshLambertMaterial({color: 0xd97706}))
  earL.position.set(.42, .74, .11)
  const earR = earL.clone()
  earR.position.z = -.11
  const loot = new T.Mesh(new T.SphereGeometry(.14, 8, 8), new T.MeshLambertMaterial({color: 0x8d6e63}))
  loot.position.set(.68, .46, 0)
  g.add(body, belly, head, earL, earR, loot)
  g.position.set(-4.5, 0, .95)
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

export function createGiftComedy(scene: T.Scene) {
  const chili = buildChiliProp()
  const giant = buildGiantBakso()
  const antigrav = buildAntiGravProps()
  const corgi = buildCorgiProp()
  scene.add(chili, giant, antigrav, corgi)

  let active: GiftComedyKey | null = null

  function update(giftKey: string | null | undefined) {
    active =
      giftKey === 'chili' || giftKey === 'giantbakso' || giftKey === 'antigrav' || giftKey === 'corgi'
        ? giftKey
        : null
    chili.visible = active === 'chili'
    giant.visible = active === 'giantbakso'
    antigrav.visible = active === 'antigrav'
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
    } else if (active === 'giantbakso') {
      const bounce = Math.abs(Math.sin(time * 3.8))
      giant.position.y = 1.05 + bounce * 2.4
      giant.rotation.x = time * 1.4
      giant.rotation.z = Math.sin(time * 2) * .25
    } else if (active === 'antigrav') {
      antigrav.position.y = 1.45 + Math.sin(time * 2.4) * .55
      antigrav.rotation.y = time * .9
    } else if (active === 'corgi') {
      const phase = ((time * .75) % 1 + 1) % 1
      corgi.position.x = -4.6 + phase * 9.2
      corgi.position.y = Math.abs(Math.sin(time * 16)) * .22
      corgi.rotation.y = 0
    }
  }

  function dispose() {
    for (const g of [chili, giant, antigrav, corgi]) disposeGroup(scene, g)
  }

  return {update, step, dispose}
}
