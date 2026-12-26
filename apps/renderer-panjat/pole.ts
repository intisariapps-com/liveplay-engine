import * as T from 'three'
import {MAX_HEIGHT_M, PRIZES_17AN} from '../../games/panjat-pinang/physics.ts'

/**
 * Tiang Pinang 15m + Cincin 3/6/9/12m + Roda Hadiah 17-an dengan 5 hadiah fisik (Fase 4 · v0.5.0-beta).
 * Roughness & warna tiang berubah secara dinamis mengikuti Kadar Oli (0-100%).
 */
export function createPinangPole(scene: T.Scene) {
  const group = new T.Group()
  group.name = 'panjat-pole'

  // Batang pinang 15 meter
  const poleMat = new T.MeshStandardMaterial({
    color: 0xd4a373,
    roughness: 0.82,
    metalness: 0.06
  })
  const poleMesh = new T.Mesh(new T.CylinderGeometry(0.24, 0.34, MAX_HEIGHT_M, 16), poleMat)
  poleMesh.position.y = MAX_HEIGHT_M / 2
  group.add(poleMesh)

  // Lapisan tetesan kilap oli yang tampak saat oilLevel > 30%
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

  // Cincin penanda ketinggian tiap 3m (3m, 6m, 9m, 12m)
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

  // Bendera merah-putih puncak di atas roda
  const topPole = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 1.4, 6), spokeMat)
  topPole.position.y = 0.7
  const flagRed = new T.Mesh(new T.BoxGeometry(0.95, 0.26, 0.04), new T.MeshBasicMaterial({color: 0xdc2626}))
  flagRed.position.set(0.48, 1.24, 0)
  const flagWhite = new T.Mesh(new T.BoxGeometry(0.95, 0.26, 0.04), new T.MeshBasicMaterial({color: 0xffffff}))
  flagWhite.position.set(0.48, 0.98, 0)
  wheelGroup.add(topPole, flagRed, flagWhite)

  // 5 Hadiah fisik tergantung di sekeliling roda (node anak terpisah per Blueprint §2.1)
  const prizeColors = [0xef4444, 0x38bdf8, 0xa855f7, 0xfacc15, 0xf59e0b]
  const prizeNodes: T.Group[] = PRIZES_17AN.map((p, idx) => {
    const node = new T.Group()
    node.name = p.id
    const angle = (idx / PRIZES_17AN.length) * Math.PI * 2
    const rx = Math.cos(angle) * 1.45
    const rz = Math.sin(angle) * 1.45

    const rope = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 0.65, 6), spokeMat)
    rope.position.y = -0.32
    const box = new T.Mesh(
      idx === 4 ? new T.OctahedronGeometry(0.32, 0) : new T.BoxGeometry(0.46, 0.42, 0.36),
      new T.MeshLambertMaterial({color: prizeColors[idx % prizeColors.length]})
    )
    box.position.y = -0.78
    node.add(rope, box)
    node.position.set(rx, 0, rz)
    wheelGroup.add(node)
    return node
  })

  group.add(wheelGroup)
  scene.add(group)

  const baseColor = new T.Color(0xd4a373)
  const oilColor = new T.Color(0x5c3614)
  const tmpColor = new T.Color()
  let shakeAmp = 0

  function setOilLevel(oilLevel: number) {
    const frac = T.MathUtils.clamp(oilLevel / 100, 0, 1)
    poleMat.roughness = T.MathUtils.lerp(0.85, 0.1, frac)
    poleMat.metalness = T.MathUtils.lerp(0.05, 0.35, frac)
    tmpColor.copy(baseColor).lerp(oilColor, frac * 0.65)
    poleMat.color.copy(tmpColor)
    oilMat.opacity = frac > 0.2 ? (frac - 0.2) * 0.68 : 0
  }

  function triggerShake(strength = 0.25) {
    shakeAmp = Math.max(shakeAmp, strength)
  }

  function step(time: number, dt: number, hidePrizeLabel?: string) {
    wheelGroup.rotation.y = time * 0.45
    if (shakeAmp > 0.002) {
      group.rotation.z = Math.sin(time * 42) * shakeAmp
      shakeAmp = Math.max(0, shakeAmp - dt * 0.55)
    } else {
      group.rotation.z = 0
    }
    prizeNodes.forEach((node, idx) => {
      node.visible = !hidePrizeLabel || PRIZES_17AN[idx].label !== hidePrizeLabel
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
