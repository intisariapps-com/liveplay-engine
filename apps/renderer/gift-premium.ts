import * as T from 'three'

export type GiftPremiumKey = 'drone' | 'moneygun' | 'galaxy'

function buildDroneProp(): T.Group {
  const g = new T.Group()
  g.name = 'gift-premium-drone'
  const body = new T.Mesh(new T.BoxGeometry(.55, .18, .38), new T.MeshLambertMaterial({color: 0x334155}))
  const lens = new T.Mesh(new T.CylinderGeometry(.09, .09, .14, 10), new T.MeshBasicMaterial({color: 0x38bdf8}))
  lens.rotation.x = Math.PI / 2
  lens.position.set(0, -.04, .22)
  g.add(body, lens)
  const rotorMat = new T.MeshBasicMaterial({color: 0xf8fafc})
  for (const [rx, rz] of [[-.38, -.28], [.38, -.28], [-.38, .28], [.38, .28]]) {
    const rotor = new T.Mesh(new T.CylinderGeometry(.16, .16, .03, 10), rotorMat)
    rotor.position.set(rx, .14, rz)
    g.add(rotor)
  }
  g.position.set(0, 4.4, 1.5)
  g.visible = false
  return g
}

function buildMoneyGunProp(): T.Group {
  const g = new T.Group()
  g.name = 'gift-premium-moneygun'
  // Mahkota emas simbolik + kilau ringan tanpa klaim nilai uang
  const band = new T.Mesh(new T.CylinderGeometry(.38, .32, .24, 8), new T.MeshLambertMaterial({color: 0xfacc15}))
  const gem = new T.Mesh(new T.OctahedronGeometry(.13, 0), new T.MeshBasicMaterial({color: 0xfef08a}))
  gem.position.set(0, .24, 0)
  const ring = new T.Mesh(new T.TorusGeometry(.52, .04, 6, 16), new T.MeshBasicMaterial({color: 0xfde047}))
  ring.rotation.x = Math.PI / 2
  ring.position.y = -.04
  g.add(band, gem, ring)
  g.position.set(-.18, 2.75, -2.05)
  g.visible = false
  return g
}

function buildGalaxyProp(): T.Group {
  const g = new T.Group()
  g.name = 'gift-premium-galaxy'
  const planet = new T.Mesh(new T.IcosahedronGeometry(.72, 1), new T.MeshLambertMaterial({color: 0x6366f1}))
  const ring = new T.Mesh(new T.TorusGeometry(1.18, .09, 6, 20), new T.MeshBasicMaterial({color: 0xc084fc}))
  ring.rotation.set(Math.PI / 2.6, .25, 0)
  g.add(planet, ring)
  const starMat = new T.MeshBasicMaterial({color: 0xfef08a})
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2
    const star = new T.Mesh(new T.OctahedronGeometry(.11, 0), starMat)
    star.position.set(Math.cos(angle) * 1.65, Math.sin(angle * 2) * .45, Math.sin(angle) * 1.65)
    g.add(star)
  }
  g.position.set(0, 5.2, -1.2)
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

export function createGiftPremium(scene: T.Scene) {
  const drone = buildDroneProp()
  const moneygun = buildMoneyGunProp()
  const galaxy = buildGalaxyProp()
  scene.add(drone, moneygun, galaxy)

  let active: GiftPremiumKey | null = null

  function update(giftKey: string | null | undefined) {
    active = giftKey === 'drone' || giftKey === 'moneygun' || giftKey === 'galaxy' ? giftKey : null
    drone.visible = active === 'drone'
    moneygun.visible = active === 'moneygun'
    galaxy.visible = active === 'galaxy'
  }

  function step(time: number) {
    if (active === 'drone') {
      const a = time * 1.65
      drone.position.set(Math.sin(a) * 3.2, 4.4 + Math.sin(time * 3.1) * .35, 1.2 + Math.cos(a) * 2.1)
      drone.rotation.y = a + Math.PI
    } else if (active === 'moneygun') {
      moneygun.position.y = 2.75 + Math.sin(time * 4.2) * .18
      moneygun.rotation.y = time * 2.2
    } else if (active === 'galaxy') {
      galaxy.position.y = 5.2 + Math.sin(time * 1.8) * .25
      galaxy.rotation.y = time * 1.1
      galaxy.rotation.z = Math.sin(time * .9) * .12
    }
  }

  function dispose() {
    for (const g of [drone, moneygun, galaxy]) disposeGroup(scene, g)
  }

  return {update, step, dispose}
}
