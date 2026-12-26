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
  const planet = new T.Mesh(new T.IcosahedronGeometry(.78, 1), new T.MeshLambertMaterial({color: 0x6366f1}))
  const ring = new T.Mesh(new T.TorusGeometry(1.26, .1, 6, 20), new T.MeshBasicMaterial({color: 0xc084fc}))
  ring.rotation.set(Math.PI / 2.6, .25, 0)
  g.add(planet, ring)
  const starMat = new T.MeshBasicMaterial({color: 0xfef08a})
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2
    const star = new T.Mesh(new T.OctahedronGeometry(.12, 0), starMat)
    star.position.set(Math.cos(angle) * 1.75, Math.sin(angle * 2) * .45, Math.sin(angle) * 1.75)
    g.add(star)
  }
  g.position.set(0, 5.2, -1.2)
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

export function createGiftPremium(scene: T.Scene) {
  const drone = buildDroneProp()
  const moneygun = buildMoneyGunProp()
  const galaxy = buildGalaxyProp()

  const moneyBills = new T.InstancedMesh(
    new T.BoxGeometry(.36, .03, .2),
    new T.MeshBasicMaterial({color: 0x22c55e}),
    28
  )
  moneyBills.name = 'gift-premium-money-bills'

  // 24 koin emas 3D memantul di lantai saat Money Gun (Blueprint V3)
  const moneyCoins = new T.InstancedMesh(
    new T.CylinderGeometry(.16, .16, .045, 12),
    new T.MeshLambertMaterial({color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: .3}),
    24
  )
  moneyCoins.name = 'gift-premium-money-coins'

  const galaxyStars = new T.InstancedMesh(
    new T.OctahedronGeometry(.1, 0),
    new T.MeshBasicMaterial({color: 0xfef08a, transparent: true, opacity: .92}),
    36
  )
  galaxyStars.name = 'gift-premium-stars'

  for (const m of [moneyBills, moneyCoins, galaxyStars]) {
    m.frustumCulled = false
    m.visible = false
    scene.add(m)
  }
  scene.add(drone, moneygun, galaxy)

  const dummy = new T.Object3D()
  let active: GiftPremiumKey | null = null

  function update(giftKey: string | null | undefined) {
    active = giftKey === 'drone' || giftKey === 'moneygun' || giftKey === 'galaxy' ? giftKey : null
    drone.visible = active === 'drone'
    moneygun.visible = active === 'moneygun'
    moneyBills.visible = active === 'moneygun'
    moneyCoins.visible = active === 'moneygun'
    galaxy.visible = active === 'galaxy'
    galaxyStars.visible = active === 'galaxy'
  }

  function step(time: number) {
    if (active === 'drone') {
      const a = time * 1.65
      drone.position.set(Math.sin(a) * 3.2, 4.4 + Math.sin(time * 3.1) * .35, 1.2 + Math.cos(a) * 2.1)
      drone.rotation.y = a + Math.PI
    } else if (active === 'moneygun') {
      moneygun.position.y = 2.75 + Math.sin(time * 4.2) * .18
      moneygun.rotation.y = time * 2.2
      for (let i = 0; i < moneyBills.count; i++) {
        const y = 10 - ((time * 2.6 + i * 1.43) % 10)
        const x = ((i * 3.91) % 8.4) - 4.2 + Math.sin(time * 3 + i) * .45
        const z = ((i * 2.57) % 7.2) - 2.6
        dummy.position.set(x, y, z)
        dummy.rotation.set(time * 3 + i, time * 2.4 + i, Math.sin(time * 4 + i) * .8)
        dummy.scale.setScalar(.9 + .25 * Math.sin(time * 3 + i))
        dummy.updateMatrix()
        moneyBills.setMatrixAt(i, dummy.matrix)
      }
      moneyBills.instanceMatrix.needsUpdate = true
      for (let i = 0; i < moneyCoins.count; i++) {
        const bounce = Math.abs(Math.sin(time * 4.2 + i * 1.1))
        const angle = i * 2.399 + time * .6
        const r = 1.1 + (i % 5) * .85
        dummy.position.set(Math.cos(angle) * r, .15 + bounce * 2.2, .4 + Math.sin(angle) * r * .75)
        dummy.rotation.set(Math.PI / 2, time * 5 + i, time * 2)
        dummy.scale.setScalar(.85 + .2 * bounce)
        dummy.updateMatrix()
        moneyCoins.setMatrixAt(i, dummy.matrix)
      }
      moneyCoins.instanceMatrix.needsUpdate = true
    } else if (active === 'galaxy') {
      galaxy.position.y = 5.2 + Math.sin(time * 1.8) * .25
      galaxy.rotation.y = time * 1.1
      galaxy.rotation.z = Math.sin(time * .9) * .12
      for (let i = 0; i < galaxyStars.count; i++) {
        const angle = (i / galaxyStars.count) * Math.PI * 2 + time * .45
        const r = 1.6 + (i % 5) * .95
        const y = 3.2 + (i % 6) * .85 + Math.sin(time * 2 + i) * .2
        const twinkle = .55 + .55 * Math.abs(Math.sin(time * 4.2 + i * 1.3))
        dummy.position.set(Math.cos(angle) * r, y, -2 + Math.sin(angle) * r * .6)
        dummy.rotation.set(time + i, time * 1.4, 0)
        dummy.scale.setScalar(twinkle)
        dummy.updateMatrix()
        galaxyStars.setMatrixAt(i, dummy.matrix)
      }
      galaxyStars.instanceMatrix.needsUpdate = true
    }
  }

  function dispose() {
    for (const g of [drone, moneygun, galaxy]) disposeGroup(scene, g)
    for (const m of [moneyBills, moneyCoins, galaxyStars]) {
      scene.remove(m)
      m.geometry.dispose()
      ;(m.material as T.Material).dispose()
      m.dispose()
    }
  }

  return {update, step, dispose}
}
