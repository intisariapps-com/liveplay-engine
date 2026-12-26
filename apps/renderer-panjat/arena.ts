import * as T from 'three'
import type {PanjatTimeOfDay} from '../../packages/client/panjat-pinang.ts'

const SKY_GRADIENT: Record<PanjatTimeOfDay, string> = {
  day: 'linear-gradient(180deg,#38bdf8,#bae6fd 42%,#fef3c7 68%,#4ade80 100%)',
  sunset: 'linear-gradient(180deg,#4c1d95,#c2410c 36%,#fb923c 64%,#fde68a 100%)',
  night: 'linear-gradient(180deg,#020617,#0f172a 46%,#1e1b4b 78%,#312e81 100%)'
}

const LIGHT_PRESET: Record<PanjatTimeOfDay, {sunHex: number; sunInt: number; hemiSky: number; hemiGround: number; hemiInt: number}> = {
  day: {sunHex: 0xfff5e0, sunInt: 1.9, hemiSky: 0xe0f2fe, hemiGround: 0x86efac, hemiInt: 1.65},
  sunset: {sunHex: 0xfb923c, sunInt: 1.75, hemiSky: 0xfdba74, hemiGround: 0x7c2d12, hemiInt: 1.35},
  night: {sunHex: 0xc7d2fe, sunInt: 1.45, hemiSky: 0x818cf8, hemiGround: 0x334155, hemiInt: 1.75}
}

/**
 * Arena Desa 17-an Prosedural Low-Poly (Fase 4 · v0.5.0-beta):
 * - Kolam lumpur + 2 cincin riak animasi BYUR!
 * - Gapura bambu merah-putih + umbul-umbul/bendera berkibar
 * - 6 penonton desa InstancedMesh bersorak + bintang malam
 */
export function createPanjatArena(
  scene: T.Scene,
  stage: HTMLElement | null,
  sun: T.DirectionalLight,
  hemi: T.HemisphereLight
) {
  const group = new T.Group()
  group.name = 'panjat-arena'

  // Lapangan rumput + tepi kolam lumpur
  const grass = new T.Mesh(
    new T.CylinderGeometry(18, 18, 0.35, 24),
    new T.MeshLambertMaterial({color: 0x4d9c48})
  )
  grass.position.y = -0.2
  group.add(grass)

  const mudRim = new T.Mesh(
    new T.TorusGeometry(3.45, 0.24, 8, 24),
    new T.MeshLambertMaterial({color: 0x78350f})
  )
  mudRim.rotation.x = Math.PI / 2
  mudRim.position.y = 0.04
  group.add(mudRim)

  const mudPool = new T.Mesh(
    new T.CylinderGeometry(3.35, 3.35, 0.14, 24),
    new T.MeshStandardMaterial({color: 0x5c361c, roughness: 0.28, metalness: 0.08})
  )
  mudPool.position.y = 0.01
  group.add(mudPool)

  // 2 cincin riak lumpur saat FAIL_SPLASH
  const rippleGeo = new T.RingGeometry(0.45, 0.65, 24)
  const rippleMats = [
    new T.MeshBasicMaterial({color: 0xd6b08c, transparent: true, opacity: 0, side: T.DoubleSide}),
    new T.MeshBasicMaterial({color: 0x92400e, transparent: true, opacity: 0, side: T.DoubleSide})
  ]
  const ripples = rippleMats.map(mat => {
    const m = new T.Mesh(rippleGeo, mat)
    m.rotation.x = -Math.PI / 2
    m.position.y = 0.11
    m.visible = false
    group.add(m)
    return m
  })

  // Gapura bambu merah-putih di belakang arena
  const bambooMat = new T.MeshLambertMaterial({color: 0xb45309})
  const redMat = new T.MeshLambertMaterial({color: 0xdc2626})
  const whiteMat = new T.MeshLambertMaterial({color: 0xfffbeb})
  for (const side of [-1, 1]) {
    const pillar = new T.Mesh(new T.CylinderGeometry(0.18, 0.22, 6.2, 8), bambooMat)
    pillar.position.set(side * 4.4, 3.1, -4.8)
    group.add(pillar)
    const accent = new T.Mesh(new T.BoxGeometry(0.55, 0.45, 0.55), side < 0 ? redMat : whiteMat)
    accent.position.set(side * 4.4, 6.2, -4.8)
    group.add(accent)
  }
  const archTop = new T.Mesh(new T.BoxGeometry(9.4, 0.65, 0.35), redMat)
  archTop.position.set(0, 6.0, -4.8)
  const archStripe = new T.Mesh(new T.BoxGeometry(9.4, 0.26, 0.38), whiteMat)
  archStripe.position.set(0, 5.55, -4.8)
  group.add(archTop, archStripe)

  // Bendera merah-putih berkibar di kanan & kiri
  const flagMeshes: T.Mesh[] = []
  for (let i = 0; i < 6; i++) {
    const x = -4.0 + i * 1.6
    const f = new T.Mesh(
      new T.PlaneGeometry(0.65, 0.42),
      new T.MeshBasicMaterial({color: i % 2 === 0 ? 0xef4444 : 0xffffff, side: T.DoubleSide})
    )
    f.position.set(x, 5.1, -4.6)
    flagMeshes.push(f)
    group.add(f)
  }

  // 6 Penonton desa InstancedMesh (hemat draw call, bersorak)
  const crowdGeo = new T.CylinderGeometry(0.28, 0.34, 1.35, 8)
  const crowdMat = new T.MeshLambertMaterial({color: 0xffffff})
  const crowd = new T.InstancedMesh(crowdGeo, crowdMat, 6)
  crowd.name = 'panjat-crowd'
  const crowdPalette = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xa855f7, 0xec4899]
  const tmpColor = new T.Color()
  const crowdBase: [number, number][] = [
    [-4.3, 1.4], [-3.8, -1.6], [-2.5, -3.2],
    [2.5, -3.2], [3.8, -1.6], [4.3, 1.4]
  ]
  const dummy = new T.Object3D()
  crowdBase.forEach(([x, z], i) => {
    tmpColor.setHex(crowdPalette[i % crowdPalette.length])
    crowd.setColorAt(i, tmpColor)
    dummy.position.set(x, 0.68, z)
    dummy.updateMatrix()
    crowd.setMatrixAt(i, dummy.matrix)
  })
  if (crowd.instanceColor) crowd.instanceColor.needsUpdate = true
  crowd.instanceMatrix.needsUpdate = true
  group.add(crowd)

  // Bintang malam (tampil saat timeOfDay === 'night')
  const stars = new T.InstancedMesh(
    new T.OctahedronGeometry(0.12, 0),
    new T.MeshBasicMaterial({color: 0xfef9c3}),
    42
  )
  stars.name = 'panjat-stars'
  for (let i = 0; i < stars.count; i++) {
    const a = (i / stars.count) * Math.PI * 2
    const r = 10 + (i % 5) * 2.2
    dummy.position.set(Math.cos(a) * r, 10 + (i % 8) * 1.4, -8 - (i % 4) * 2)
    dummy.scale.setScalar(0.7 + (i % 3) * 0.25)
    dummy.updateMatrix()
    stars.setMatrixAt(i, dummy.matrix)
  }
  stars.instanceMatrix.needsUpdate = true
  stars.visible = false
  group.add(stars)

  scene.add(group)

  let lastTod: PanjatTimeOfDay | '' = ''
  let splashClock = -1

  function setTimeOfDay(tod: PanjatTimeOfDay) {
    if (tod === lastTod) return
    lastTod = tod
    const p = LIGHT_PRESET[tod]
    sun.color.setHex(p.sunHex)
    sun.intensity = p.sunInt
    hemi.color.setHex(p.hemiSky)
    hemi.groundColor.setHex(p.hemiGround)
    hemi.intensity = p.hemiInt
    stars.visible = tod === 'night'
    if (stage?.style) stage.style.background = SKY_GRADIENT[tod]
  }

  function triggerSplash() {
    splashClock = 0
  }

  function step(time: number, dt: number, cheering: boolean, windy: boolean) {
    const waveSpeed = windy ? 14 : 4.2
    const waveAmp = windy ? 0.65 : 0.22
    flagMeshes.forEach((f, i) => {
      f.rotation.y = Math.sin(time * waveSpeed + i * 0.7) * waveAmp
    })

    const hopAmp = cheering ? 0.34 : 0.08
    const hopFreq = cheering ? 9.5 : 3.2
    crowdBase.forEach(([x, z], i) => {
      dummy.position.set(x, 0.68 + Math.abs(Math.sin(time * hopFreq + i * 1.1)) * hopAmp, z)
      dummy.rotation.set(0, Math.atan2(-x, -z), 0)
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      crowd.setMatrixAt(i, dummy.matrix)
    })
    crowd.instanceMatrix.needsUpdate = true

    if (splashClock >= 0) {
      splashClock += dt
      ripples.forEach((r, idx) => {
        const local = splashClock - idx * 0.18
        if (local < 0 || local > 1.2) {
          r.visible = false
        } else {
          r.visible = true
          const frac = local / 1.2
          r.scale.setScalar(1 + frac * 4.2)
          rippleMats[idx].opacity = (1 - frac) * 0.75
        }
      })
      if (splashClock > 1.45) splashClock = -1
    }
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
    crowd.dispose()
    stars.dispose()
  }

  setTimeOfDay('day')
  return {group, setTimeOfDay, triggerSplash, step, dispose}
}
