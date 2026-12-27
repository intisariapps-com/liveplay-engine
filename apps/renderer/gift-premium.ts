import * as T from 'three'

export type GiftPremiumKey = 'drone' | 'moneygun' | 'galaxy'

function buildDroneProp(): {group: T.Group; rotors: T.Mesh[]; strobeRed: T.Mesh; strobeBlue: T.Mesh} {
  const g = new T.Group()
  g.name = 'gift-premium-drone'
  const body = new T.Mesh(new T.BoxGeometry(0.68, 0.22, 0.46), new T.MeshLambertMaterial({color: 0x334155}))
  const lens = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.16, 12), new T.MeshBasicMaterial({color: 0x38bdf8}))
  lens.rotation.x = Math.PI / 2
  lens.position.set(0, -0.04, 0.26)
  const strobeRed = new T.Mesh(new T.SphereGeometry(0.075, 8, 8), new T.MeshBasicMaterial({color: 0xef4444}))
  strobeRed.position.set(-0.32, 0.04, 0.2)
  const strobeBlue = new T.Mesh(new T.SphereGeometry(0.075, 8, 8), new T.MeshBasicMaterial({color: 0x38bdf8}))
  strobeBlue.position.set(0.32, 0.04, 0.2)
  g.add(body, lens, strobeRed, strobeBlue)

  const rotorMat = new T.MeshBasicMaterial({color: 0xf8fafc, transparent: true, opacity: 0.85})
  const rotors: T.Mesh[] = []
  for (const [rx, rz] of [[-0.46, -0.34], [0.46, -0.34], [-0.46, 0.34], [0.46, 0.34]]) {
    const rotor = new T.Mesh(new T.BoxGeometry(0.36, 0.025, 0.06), rotorMat)
    rotor.position.set(rx, 0.16, rz)
    rotors.push(rotor)
    g.add(rotor)
  }
  g.position.set(0, 4.1, 1.5)
  g.visible = false
  return {group: g, rotors, strobeRed, strobeBlue}
}

function buildMoneyGunProp(): T.Group {
  const g = new T.Group()
  g.name = 'gift-premium-moneygun'
  // Mahkota emas Sultan besar berkilau di atas panggung depan (terlihat jelas di Low-Angle Hero!)
  const band = new T.Mesh(
    new T.CylinderGeometry(0.58, 0.48, 0.34, 10),
    new T.MeshLambertMaterial({color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.35})
  )
  const gem = new T.Mesh(new T.OctahedronGeometry(0.2, 0), new T.MeshBasicMaterial({color: 0xfef08a}))
  gem.position.set(0, 0.36, 0)
  const ring = new T.Mesh(new T.TorusGeometry(0.78, 0.055, 8, 20), new T.MeshBasicMaterial({color: 0xfde047}))
  ring.rotation.x = Math.PI / 2
  ring.position.y = -0.06
  g.add(band, gem, ring)
  g.position.set(0, 3.35, -0.8)
  g.visible = false
  return g
}

function buildMoneyCannons(): T.Group {
  const g = new T.Group()
  g.name = 'gift-premium-cannons'
  const barrelMat = new T.MeshLambertMaterial({color: 0xd97706, emissive: 0x78350f, emissiveIntensity: 0.3})
  const trimMat = new T.MeshBasicMaterial({color: 0xfef08a})
  for (const side of [-1, 1]) {
    const cannon = new T.Group()
    const barrel = new T.Mesh(new T.CylinderGeometry(0.22, 0.3, 0.95, 12), barrelMat)
    barrel.rotation.z = side * 0.55
    const nozzle = new T.Mesh(new T.TorusGeometry(0.23, 0.05, 8, 14), trimMat)
    nozzle.position.set(-side * 0.25, 0.4, 0)
    nozzle.rotation.set(Math.PI / 2, 0, side * 0.55)
    cannon.add(barrel, nozzle)
    cannon.position.set(side * 3.35, 0.72, 2.35)
    g.add(cannon)
  }
  g.visible = false
  return g
}

function buildGalaxyProp(): {group: T.Group; aurora: T.Mesh} {
  const g = new T.Group()
  g.name = 'gift-premium-galaxy'
  const planet = new T.Mesh(new T.IcosahedronGeometry(0.84, 1), new T.MeshLambertMaterial({color: 0x6366f1, emissive: 0x312e81, emissiveIntensity: 0.35}))
  const ring = new T.Mesh(new T.TorusGeometry(1.36, 0.11, 8, 24), new T.MeshBasicMaterial({color: 0xc084fc}))
  ring.rotation.set(Math.PI / 2.6, 0.25, 0)
  const aurora = new T.Mesh(
    new T.TorusGeometry(2.15, 0.075, 8, 32),
    new T.MeshBasicMaterial({color: 0x38bdf8, transparent: true, opacity: 0.52})
  )
  aurora.name = 'gift-premium-galaxy-aurora'
  aurora.rotation.set(Math.PI / 2.2, -0.35, 0.2)
  g.add(planet, ring, aurora)
  const starMat = new T.MeshBasicMaterial({color: 0xfef08a})
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2
    const star = new T.Mesh(new T.OctahedronGeometry(0.13, 0), starMat)
    star.position.set(Math.cos(angle) * 1.85, Math.sin(angle * 2) * 0.48, Math.sin(angle) * 1.85)
    g.add(star)
  }
  g.position.set(0, 5.1, -1.2)
  g.visible = false
  return {group: g, aurora}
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

export function createGiftPremium(scene: T.Scene, stage?: HTMLElement) {
  const droneRig = buildDroneProp()
  const drone = droneRig.group
  const moneygun = buildMoneyGunProp()
  const cannons = buildMoneyCannons()
  const galaxyRig = buildGalaxyProp()
  const galaxy = galaxyRig.group

  // 40 lembaran uang hijau melayang penuh (S18)
  const moneyBills = new T.InstancedMesh(
    new T.BoxGeometry(0.42, 0.035, 0.24),
    new T.MeshBasicMaterial({color: 0x22c55e}),
    40
  )
  moneyBills.name = 'gift-premium-money-bills'

  // 36 koin emas 3D berkilau ditembakkan dari 2 meriam & memantul di teras (S18)
  const moneyCoins = new T.InstancedMesh(
    new T.CylinderGeometry(0.19, 0.19, 0.055, 14),
    new T.MeshLambertMaterial({color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.38}),
    36
  )
  moneyCoins.name = 'gift-premium-money-coins'

  const galaxyStars = new T.InstancedMesh(
    new T.OctahedronGeometry(0.11, 0),
    new T.MeshBasicMaterial({color: 0xfef08a, transparent: true, opacity: 0.94}),
    48
  )
  galaxyStars.name = 'gift-premium-stars'

  for (const m of [moneyBills, moneyCoins, galaxyStars]) {
    m.frustumCulled = false
    m.visible = false
    scene.add(m)
  }
  scene.add(drone, moneygun, cannons, galaxy)

  // Overlay bingkai Viewfinder Drone `● REC 360°` di zona aman bawah-kiri (tidak menyentuh Header Poin)
  let recFrame: HTMLDivElement | null = null
  if (stage && typeof document !== 'undefined') {
    recFrame = document.createElement('div')
    recFrame.className = 'drone-rec-frame'
    recFrame.hidden = true
    const pill = document.createElement('div')
    pill.className = 'drone-rec-pill'
    const dot = document.createElement('span')
    dot.className = 'drone-rec-dot'
    const txt = document.createElement('span')
    txt.textContent = 'REC 360°'
    pill.append(dot, txt)
    recFrame.append(pill)
    stage.append(recFrame)
  }

  const dummy = new T.Object3D()
  let active: GiftPremiumKey | null = null

  function update(giftKey: string | null | undefined) {
    active = giftKey === 'drone' || giftKey === 'moneygun' || giftKey === 'galaxy' ? giftKey : null
    drone.visible = active === 'drone'
    if (recFrame) recFrame.hidden = active !== 'drone'
    moneygun.visible = active === 'moneygun'
    cannons.visible = active === 'moneygun'
    moneyBills.visible = active === 'moneygun'
    moneyCoins.visible = active === 'moneygun'
    galaxy.visible = active === 'galaxy'
    galaxyStars.visible = active === 'galaxy'
  }

  function step(time: number) {
    if (active === 'drone') {
      const a = time * 1.65
      drone.position.set(Math.sin(a) * 3.1, 4.05 + Math.sin(time * 3.1) * 0.32, 1.1 + Math.cos(a) * 2.0)
      drone.rotation.y = a + Math.PI
      for (const rotor of droneRig.rotors) rotor.rotation.y = time * 26
      const blink = Math.floor(time * 6) % 2 === 0
      droneRig.strobeRed.visible = blink
      droneRig.strobeBlue.visible = !blink
    } else if (active === 'moneygun') {
      moneygun.position.y = 3.35 + Math.sin(time * 4.2) * 0.22
      moneygun.rotation.y = time * 2.3
      cannons.position.y = Math.abs(Math.sin(time * 7)) * 0.08
      for (let i = 0; i < moneyBills.count; i++) {
        const t = (time * 0.95 + i * 0.13) % 1
        const side = i % 2 === 0 ? -1 : 1
        const startX = side * 3.1
        const x = startX * (1 - t) + Math.sin(i * 2.7 + time * 2.4) * (1.8 + t * 2.4)
        const y = 1.0 + Math.sin(t * Math.PI) * 5.2
        const z = 2.2 * (1 - t) + (((i * 2.57) % 5.4) - 2.2) * t
        dummy.position.set(x, y, z)
        dummy.rotation.set(time * 3.4 + i, time * 2.6 + i, Math.sin(time * 4 + i) * 0.9)
        dummy.scale.setScalar(0.92 + 0.25 * Math.sin(time * 3 + i))
        dummy.updateMatrix()
        moneyBills.setMatrixAt(i, dummy.matrix)
      }
      moneyBills.instanceMatrix.needsUpdate = true
      for (let i = 0; i < moneyCoins.count; i++) {
        const bounce = Math.abs(Math.sin(time * 4.6 + i * 0.95))
        const angle = i * 2.399 + time * 0.85
        const r = 0.9 + (i % 6) * 0.72
        dummy.position.set(Math.cos(angle) * r, 0.18 + bounce * 2.6, 0.55 + Math.sin(angle) * r * 0.75)
        dummy.rotation.set(Math.PI / 2, time * 6 + i, time * 2.2)
        dummy.scale.setScalar(0.9 + 0.22 * bounce)
        dummy.updateMatrix()
        moneyCoins.setMatrixAt(i, dummy.matrix)
      }
      moneyCoins.instanceMatrix.needsUpdate = true
    } else if (active === 'galaxy') {
      galaxy.position.y = 5.1 + Math.sin(time * 1.8) * 0.24
      galaxy.rotation.y = time * 1.1
      galaxy.rotation.z = Math.sin(time * 0.9) * 0.12
      galaxyRig.aurora.rotation.z = time * 1.4
      for (let i = 0; i < galaxyStars.count; i++) {
        const angle = (i / galaxyStars.count) * Math.PI * 2 + time * 0.45
        const r = 1.5 + (i % 6) * 0.88
        const y = 3.0 + (i % 6) * 0.88 + Math.sin(time * 2 + i) * 0.22
        const twinkle = 0.55 + 0.55 * Math.abs(Math.sin(time * 4.2 + i * 1.3))
        dummy.position.set(Math.cos(angle) * r, y, -2 + Math.sin(angle) * r * 0.6)
        dummy.rotation.set(time + i, time * 1.4, 0)
        dummy.scale.setScalar(twinkle)
        dummy.updateMatrix()
        galaxyStars.setMatrixAt(i, dummy.matrix)
      }
      galaxyStars.instanceMatrix.needsUpdate = true
    }
  }

  function dispose() {
    for (const g of [drone, moneygun, cannons, galaxy]) disposeGroup(scene, g)
    for (const m of [moneyBills, moneyCoins, galaxyStars]) {
      scene.remove(m)
      m.geometry.dispose()
      ;(m.material as T.Material).dispose()
      m.dispose()
    }
    recFrame?.remove()
    recFrame = null
  }

  return {update, step, dispose}
}
