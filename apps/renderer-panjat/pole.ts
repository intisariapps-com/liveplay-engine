import * as T from 'three'
import {MAX_HEIGHT_M, PRIZES_17AN} from '../../games/panjat-pinang/physics.ts'
import {createSpring} from './spring.ts'

/** Membangun 5 properti 3D ikonik 17-an untuk Roda Hadiah Puncak (selaras PRIZES_17AN). */
function buildIconicPrize(idx: number): {mesh: T.Group; fanBlades?: T.Group} {
  const g = new T.Group()
  if (idx === 0) {
    // 1. Sepeda 17-an Mini (2 roda + rangka merah + setang)
    const wheelMat = new T.MeshLambertMaterial({color: 0x1e293b})
    const frameMat = new T.MeshLambertMaterial({color: 0xef4444})
    const wheelGeo = new T.TorusGeometry(0.18, 0.045, 6, 14)
    const wL = new T.Mesh(wheelGeo, wheelMat)
    wL.position.set(-0.24, -0.14, 0)
    const wR = new T.Mesh(wheelGeo, wheelMat)
    wR.position.set(0.24, -0.14, 0)
    const bar = new T.Mesh(new T.BoxGeometry(0.52, 0.07, 0.06), frameMat)
    bar.position.set(0, 0.04, 0)
    const fork = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.34, 6), frameMat)
    fork.position.set(0.20, 0.04, 0)
    fork.rotation.z = 0.25
    const handle = new T.Mesh(new T.BoxGeometry(0.06, 0.05, 0.32), wheelMat)
    handle.position.set(0.16, 0.22, 0)
    g.add(wL, wR, bar, fork, handle)
    return {mesh: g}
  }
  if (idx === 1) {
    // 2. Kipas Angin 17-an (jaring bulat + baling-baling berputar!)
    const cageMat = new T.MeshLambertMaterial({color: 0x38bdf8})
    const bladeMat = new T.MeshBasicMaterial({color: 0xfef08a})
    const cage = new T.Mesh(new T.TorusGeometry(0.27, 0.045, 6, 16), cageMat)
    const stand = new T.Mesh(new T.CylinderGeometry(0.06, 0.16, 0.24, 8), cageMat)
    stand.position.y = -0.32
    const fanBlades = new T.Group()
    const bladeGeo = new T.BoxGeometry(0.42, 0.09, 0.03)
    for (let i = 0; i < 3; i++) {
      const b = new T.Mesh(bladeGeo, bladeMat)
      b.rotation.z = (i * Math.PI) / 3
      fanBlades.add(b)
    }
    g.add(cage, stand, fanBlades)
    return {mesh: g, fanBlades}
  }
  if (idx === 2) {
    // 3. TV Retro Lucu (kotak ungu + layar menyala + antena kelinci V)
    const body = new T.Mesh(new T.BoxGeometry(0.54, 0.42, 0.34), new T.MeshLambertMaterial({color: 0x6d28d9}))
    const screen = new T.Mesh(new T.BoxGeometry(0.42, 0.30, 0.04), new T.MeshBasicMaterial({color: 0x38bdf8}))
    screen.position.z = 0.17
    const antMat = new T.MeshBasicMaterial({color: 0xfef3c7})
    const aL = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 0.34, 5), antMat)
    aL.position.set(-0.12, 0.34, 0)
    aL.rotation.z = 0.45
    const aR = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 0.34, 5), antMat)
    aR.position.set(0.12, 0.34, 0)
    aR.rotation.z = -0.45
    g.add(body, screen, aL, aR)
    return {mesh: g}
  }
  if (idx === 3) {
    // 4. Panci Emas 17-an (selaras prize_pot di physics.ts: badan panci emas + tutup + kenop + 2 kuping)
    const potGold = new T.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.25,
      metalness: 0.55,
      emissive: 0x713f12,
      emissiveIntensity: 0.22
    })
    const handleMat = new T.MeshLambertMaterial({color: 0x991b1b})
    const body = new T.Mesh(new T.CylinderGeometry(0.26, 0.23, 0.30, 14), potGold)
    body.position.y = -0.04
    const lid = new T.Mesh(new T.SphereGeometry(0.265, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), potGold)
    lid.position.y = 0.10
    const knob = new T.Mesh(new T.SphereGeometry(0.06, 8, 6), handleMat)
    knob.position.y = 0.24
    const earGeo = new T.TorusGeometry(0.085, 0.025, 6, 10)
    const earL = new T.Mesh(earGeo, handleMat)
    earL.position.set(-0.27, 0.02, 0)
    const earR = new T.Mesh(earGeo, handleMat)
    earR.position.set(0.27, 0.02, 0)
    g.add(body, lid, knob, earL, earR)
    return {mesh: g}
  }
  // 5. Piala Emas 17-an Raksasa (cawan + 2 gagang + alas kayu)
  const goldMat = new T.MeshLambertMaterial({color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.38})
  const cup = new T.Mesh(new T.CylinderGeometry(0.26, 0.13, 0.36, 12), goldMat)
  cup.position.y = 0.06
  const handleGeo = new T.TorusGeometry(0.13, 0.032, 6, 12)
  const hL = new T.Mesh(handleGeo, goldMat)
  hL.position.set(-0.22, 0.1, 0)
  const hR = new T.Mesh(handleGeo, goldMat)
  hR.position.set(0.22, 0.1, 0)
  const base = new T.Mesh(new T.CylinderGeometry(0.16, 0.22, 0.14, 10), new T.MeshLambertMaterial({color: 0x78350f}))
  base.position.y = -0.18
  g.add(cup, hL, hR, base)
  return {mesh: g}
}

/**
 * Tiang Pinang 15m + Ruas Batang + Tetesan Oli Dinamis + Cincin 3/6/9/12m + Roda 5 Hadiah 17-an.
 */
export function createPinangPole(scene: T.Scene) {
  const group = new T.Group()
  group.name = 'panjat-pole'

  const poleMat = new T.MeshStandardMaterial({
    color: 0xd4a373,
    roughness: 0.82,
    metalness: 0.06
  })
  const poleMesh = new T.Mesh(new T.CylinderGeometry(0.24, 0.34, MAX_HEIGHT_M, 16), poleMat)
  poleMesh.position.y = MAX_HEIGHT_M / 2
  group.add(poleMesh)

  // Ruas batang pinang halus agar permukaan tiang tidak terlihat polos datar
  const nodeRingMat = new T.MeshLambertMaterial({color: 0xb07d4f})
  for (const h of [1.5, 4.5, 7.5, 10.5, 13.5]) {
    const t = h / MAX_HEIGHT_M
    const r = 0.34 - t * 0.1 + 0.008
    const nodeRing = new T.Mesh(new T.TorusGeometry(r, 0.016, 6, 16), nodeRingMat)
    nodeRing.rotation.x = Math.PI / 2
    nodeRing.position.y = h
    group.add(nodeRing)
  }

  const oilMat = new T.MeshStandardMaterial({
    color: 0x3f2305,
    roughness: 0.08,
    metalness: 0.45,
    transparent: true,
    opacity: 0
  })
  const oilSheen = new T.Mesh(new T.CylinderGeometry(0.255, 0.355, MAX_HEIGHT_M - 0.6, 16), oilMat)
  oilSheen.position.y = MAX_HEIGHT_M / 2
  group.add(oilSheen)

  // 6 Tetesan oli animasi meluncur ke bawah saat kadar oli > 35%
  const dripGeo = new T.SphereGeometry(0.055, 8, 6)
  const dripMat = new T.MeshStandardMaterial({color: 0x451a03, roughness: 0.06, metalness: 0.5})
  const oilDrips: {mesh: T.Mesh; angle: number; phase: number; speed: number}[] = Array.from({length: 6}, (_, i) => {
    const m = new T.Mesh(dripGeo, dripMat)
    m.scale.set(0.8, 1.85, 0.8)
    m.visible = false
    group.add(m)
    return {mesh: m, angle: (i / 6) * Math.PI * 2 + 0.4, phase: i * 2.3, speed: 0.9 + (i % 3) * 0.35}
  })

  const ringMat = new T.MeshBasicMaterial({color: 0xfacc15})
  for (const h of [3, 6, 9, 12]) {
    const t = h / MAX_HEIGHT_M
    const r = 0.34 - t * 0.1 + 0.03
    const ring = new T.Mesh(new T.TorusGeometry(r, 0.035, 8, 18), ringMat)
    ring.rotation.x = Math.PI / 2
    ring.position.y = h
    group.add(ring)
  }

  // Roda Hadiah 17-an di puncak 15m
  const wheelGroup = new T.Group()
  wheelGroup.name = 'prize-wheel-17an'
  wheelGroup.position.y = MAX_HEIGHT_M + 0.25

  const wheelRim = new T.Mesh(
    new T.TorusGeometry(1.55, 0.09, 8, 24),
    new T.MeshLambertMaterial({color: 0xdc2626})
  )
  wheelRim.rotation.x = Math.PI / 2
  wheelGroup.add(wheelRim)

  const spokeMat = new T.MeshLambertMaterial({color: 0xfef3c7})
  for (let i = 0; i < 4; i++) {
    const spoke = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 3.05, 6), spokeMat)
    spoke.rotation.z = Math.PI / 2
    spoke.rotation.y = (i * Math.PI) / 4
    wheelGroup.add(spoke)
  }

  const topPole = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 1.4, 6), spokeMat)
  topPole.position.y = 0.7
  const flagRed = new T.Mesh(new T.BoxGeometry(0.95, 0.26, 0.04), new T.MeshBasicMaterial({color: 0xdc2626}))
  flagRed.position.set(0.48, 1.24, 0)
  const flagWhite = new T.Mesh(new T.BoxGeometry(0.95, 0.26, 0.04), new T.MeshBasicMaterial({color: 0xffffff}))
  flagWhite.position.set(0.48, 0.98, 0)
  wheelGroup.add(topPole, flagRed, flagWhite)

  let fanBladesRef: T.Group | undefined
  const prizeNodes: T.Group[] = PRIZES_17AN.map((p, idx) => {
    const node = new T.Group()
    node.name = p.id
    const angle = (idx / PRIZES_17AN.length) * Math.PI * 2
    const rx = Math.cos(angle) * 1.45
    const rz = Math.sin(angle) * 1.45

    const rope = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 0.65, 6), spokeMat)
    rope.position.y = -0.32
    const built = buildIconicPrize(idx)
    built.mesh.position.y = -0.82
    if (built.fanBlades) fanBladesRef = built.fanBlades
    node.add(rope, built.mesh)
    node.position.set(rx, 0, rz)
    wheelGroup.add(node)
    return node
  })

  group.add(wheelGroup)
  scene.add(group)

  const baseColor = new T.Color(0xd4a373)
  const oilColor = new T.Color(0x5c3614)
  const tmpColor = new T.Color()
  const pendulumSpring = createSpring(0, 65, 4.5)
  let shakeAmp = 0
  let currentOilFrac = 0

  function setOilLevel(oilLevel: number) {
    const frac = T.MathUtils.clamp(oilLevel / 100, 0, 1)
    currentOilFrac = frac
    poleMat.roughness = T.MathUtils.lerp(0.85, 0.1, frac)
    poleMat.metalness = T.MathUtils.lerp(0.05, 0.35, frac)
    tmpColor.copy(baseColor).lerp(oilColor, frac * 0.65)
    poleMat.color.copy(tmpColor)
    oilMat.opacity = frac > 0.2 ? (frac - 0.2) * 0.68 : 0
  }

  function triggerShake(strength = 0.25) {
    shakeAmp = Math.max(shakeAmp, strength)
    pendulumSpring.impulse(strength * 14)
  }

  function step(time: number, dt: number, hidePrizeLabel?: string) {
    wheelGroup.rotation.y = time * 0.5
    if (fanBladesRef) fanBladesRef.rotation.z = time * 14

    if (shakeAmp > 0.002) {
      group.rotation.z = Math.sin(time * 42) * shakeAmp
      shakeAmp = Math.max(0, shakeAmp - dt * 0.55)
    } else {
      group.rotation.z = 0
    }

    // Animasi tetesan oli meluncur turun saat tiang licin (>35%)
    const showDrips = currentOilFrac > 0.35
    const dripSpeedMult = 0.8 + currentOilFrac * 1.4
    for (const d of oilDrips) {
      d.mesh.visible = showDrips
      if (!showDrips) continue
      const y = MAX_HEIGHT_M - 0.8 - (((time * d.speed * dripSpeedMult) + d.phase) % (MAX_HEIGHT_M - 1.4))
      const t = y / MAX_HEIGHT_M
      const r = 0.34 - t * 0.1 + 0.03
      d.mesh.position.set(Math.cos(d.angle) * r, y, Math.sin(d.angle) * r)
    }

    const swing = pendulumSpring.step(dt)
    prizeNodes.forEach((node, idx) => {
      node.visible = !hidePrizeLabel || PRIZES_17AN[idx].label !== hidePrizeLabel
      node.rotation.z = swing + Math.sin(time * 2.4 + idx * 1.2) * 0.08
      node.rotation.x = Math.cos(time * 2.1 + idx) * 0.06
    })
  }

  function dispose() {
    scene.remove(group)
    const geos = new Set<T.BufferGeometry>()
    const mats = new Set<T.Material>()
    group.traverse(obj => {
      const m = obj as T.Mesh
      if (m.geometry) geos.add(m.geometry)
      if (m.material) {
        if (Array.isArray(m.material)) m.material.forEach(x => mats.add(x))
        else mats.add(m.material)
      }
    })
    for (const g of geos) g.dispose()
    for (const m of mats) m.dispose()
  }

  return {group, wheelGroup, setOilLevel, triggerShake, step, dispose}
}
