import * as T from 'three'
import {applySquashStretch, createSpring, secondaryWave} from './spring.ts'

const POOL_CAPACITY = 120

type ParticleSlot = {
  active: boolean
  age: number
  life: number
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  gravity: number
  scale: number
}

/**
 * Object Pooling Partikel <= 120 mesh sekali alokasi (Blueprint §5.1):
 * Dilarang memanggil `new THREE.Mesh()` di dalam loop gift — seluruh partikel lumpur BYUR!,
 * oli tumpah, kapur putih, dan kembang api 17-an memakai 1 InstancedMesh berkapasitas 120.
 */
export function createParticlePool(scene: T.Scene) {
  const geo = new T.DodecahedronGeometry(1, 0)
  const mat = new T.MeshBasicMaterial({color: 0xffffff})
  const mesh = new T.InstancedMesh(geo, mat, POOL_CAPACITY)
  mesh.name = 'panjat-particle-pool'
  mesh.frustumCulled = false

  const slots: ParticleSlot[] = Array.from({length: POOL_CAPACITY}, () => ({
    active: false, age: 0, life: 1, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, gravity: 9, scale: 0.0001
  }))
  const dummy = new T.Object3D()
  const tmpColor = new T.Color()

  for (let i = 0; i < POOL_CAPACITY; i++) {
    dummy.position.set(0, -99, 0)
    dummy.scale.setScalar(0.0001)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
    mesh.setColorAt(i, tmpColor.setHex(0xffffff))
  }
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  scene.add(mesh)

  let cursor = 0

  function spawnBurst(
    origin: T.Vector3,
    count: number,
    colorHex: number,
    speed: number,
    gravity: number,
    lifeSec: number,
    scale: number
  ) {
    const n = Math.min(POOL_CAPACITY, Math.max(1, Math.floor(count)))
    tmpColor.setHex(colorHex)
    for (let k = 0; k < n; k++) {
      const idx = cursor
      cursor = (cursor + 1) % POOL_CAPACITY
      const s = slots[idx]
      const angle = (k / n) * Math.PI * 2 + (idx % 7) * 0.31
      const spread = 0.45 + ((idx * 17) % 10) * 0.08
      s.active = true
      s.age = 0
      s.life = Math.max(0.25, lifeSec * (0.75 + ((idx * 13) % 5) * 0.1))
      s.x = origin.x
      s.y = origin.y
      s.z = origin.z
      s.vx = Math.cos(angle) * speed * spread
      s.vy = speed * (0.55 + ((idx * 11) % 6) * 0.12)
      s.vz = Math.sin(angle) * speed * spread
      s.gravity = gravity
      s.scale = scale
      mesh.setColorAt(idx, tmpColor)
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }

  function step(dt: number) {
    if (dt <= 0) return
    let dirty = false
    for (let i = 0; i < POOL_CAPACITY; i++) {
      const s = slots[i]
      if (!s.active) continue
      dirty = true
      s.age += dt
      if (s.age >= s.life) {
        s.active = false
        dummy.position.set(0, -99, 0)
        dummy.scale.setScalar(0.0001)
      } else {
        s.vy -= s.gravity * dt
        s.x += s.vx * dt
        s.y = Math.max(0.05, s.y + s.vy * dt)
        s.z += s.vz * dt
        const fade = 1 - s.age / s.life
        dummy.position.set(s.x, s.y, s.z)
        dummy.rotation.set(s.age * 5 + i, s.age * 3, 0)
        dummy.scale.setScalar(Math.max(0.01, s.scale * fade))
      }
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    if (dirty) mesh.instanceMatrix.needsUpdate = true
  }

  function activeCount() {
    let n = 0
    for (const s of slots) if (s.active) n++
    return n
  }

  function dispose() {
    scene.remove(mesh)
    geo.dispose()
    mat.dispose()
    mesh.dispose()
  }

  return {capacity: POOL_CAPACITY, mesh, spawnBurst, step, activeCount, dispose}
}

/** Aktor Chibi Corgi Gemoy 3D serangan Troll 299 koin: mata berbinar, lidah pink goyang, telinga flop, butt wiggle & BONK! */
export function createCorgiActor(scene: T.Scene) {
  const group = new T.Group()
  group.name = 'panjat-corgi'

  const rig = new T.Group()
  group.add(rig)

  const fur = new T.MeshLambertMaterial({color: 0xf59e0b})
  const white = new T.MeshLambertMaterial({color: 0xfffbeb})
  const dark = new T.MeshLambertMaterial({color: 0xb45309})
  const black = new T.MeshBasicMaterial({color: 0x111827})
  const pink = new T.MeshBasicMaterial({color: 0xfb7185})

  // Badan loaf membulat gemoy + dada & bokong putih
  const body = new T.Mesh(new T.SphereGeometry(0.46, 14, 10), fur)
  body.scale.set(1.38, 0.72, 0.78)
  body.position.y = 0.44
  const chest = new T.Mesh(new T.SphereGeometry(0.32, 10, 8), white)
  chest.position.set(0.34, 0.36, 0)
  const butt = new T.Mesh(new T.SphereGeometry(0.30, 10, 8), white)
  butt.position.set(-0.44, 0.42, 0)

  // Kepala Chibi Corgi + moncong + hidung + 2 mata berbinar + lidah pink menjulur + telinga flop
  const head = new T.Group()
  head.position.set(0.62, 0.68, 0)
  const skull = new T.Mesh(new T.SphereGeometry(0.30, 14, 10), fur)
  skull.scale.set(1.06, 0.96, 1.0)
  const snout = new T.Mesh(new T.SphereGeometry(0.15, 10, 8), white)
  snout.scale.set(1.15, 0.8, 0.95)
  snout.position.set(0.24, -0.05, 0)
  const nose = new T.Mesh(new T.SphereGeometry(0.055, 8, 6), black)
  nose.position.set(0.39, -0.01, 0)
  const tongue = new T.Mesh(new T.BoxGeometry(0.12, 0.04, 0.10), pink)
  tongue.position.set(0.30, -0.14, 0)
  tongue.rotation.z = -0.45

  const eyeGeo = new T.SphereGeometry(0.052, 8, 6)
  const glintGeo = new T.SphereGeometry(0.02, 6, 6)
  for (const ez of [0.15, -0.15]) {
    const e = new T.Mesh(eyeGeo, black)
    e.position.set(0.22, 0.08, ez)
    const gl = new T.Mesh(glintGeo, white)
    gl.position.set(0.26, 0.10, ez + Math.sign(ez) * 0.01)
    head.add(e, gl)
  }

  const earGeo = new T.ConeGeometry(0.12, 0.30, 5)
  const earL = new T.Mesh(earGeo, dark)
  earL.position.set(-0.02, 0.30, 0.16)
  earL.rotation.x = 0.25
  const earR = new T.Mesh(earGeo, dark)
  earR.position.set(-0.02, 0.30, -0.16)
  earR.rotation.x = -0.25
  head.add(skull, snout, nose, tongue, earL, earR)

  const tail = new T.Mesh(new T.SphereGeometry(0.13, 8, 6), white)
  tail.position.set(-0.72, 0.58, 0)

  const legs: T.Mesh[] = []
  const legGeo = new T.CylinderGeometry(0.08, 0.07, 0.26, 8)
  for (const [lx, lz] of [[0.34, 0.18], [0.34, -0.18], [-0.34, 0.18], [-0.34, -0.18]]) {
    const leg = new T.Mesh(legGeo, white)
    leg.position.set(lx, 0.14, lz)
    legs.push(leg)
    rig.add(leg)
  }
  rig.add(body, chest, butt, head, tail)
  group.visible = false
  scene.add(group)

  const squash = createSpring(1, 180, 10)
  let runClock = -1
  let bonkFired = false

  function trigger() {
    runClock = 0
    bonkFired = false
    squash.snap(1)
    group.visible = true
    group.position.set(-5.8, 0, 0.78)
    group.rotation.set(0, 0, 0)
  }

  function step(dt: number) {
    if (runClock < 0) return
    runClock += dt
    if (runClock < 1.0) {
      // Lari gemoy + butt wiggle menuju pangkal tiang!
      const f = runClock / 1.0
      group.position.set(-5.8 + f * 5.0, Math.abs(Math.sin(runClock * 20)) * 0.26, 0.78)
      group.rotation.set(0, 0, 0)
      rig.rotation.x = Math.sin(runClock * 22) * 0.18 // butt wiggle!
    } else if (runClock < 1.45) {
      // BONK! Gepeng kenyal & memantul lucu
      if (!bonkFired) {
        bonkFired = true
        squash.impulse(-5.2)
      }
      const f = (runClock - 1.0) / 0.45
      group.position.set(-0.8 - f * 1.25, Math.sin(f * Math.PI) * 0.85, 0.78)
      group.rotation.z = Math.sin(f * Math.PI) * 0.55
      rig.rotation.x = 0
    } else if (runClock < 2.7) {
      // Lari keluar arena dengan lidah menjulur goyang
      const f = (runClock - 1.45) / 1.25
      group.position.set(-2.05 + f * 8.4, Math.abs(Math.sin(runClock * 18)) * 0.22, 1.35)
      group.rotation.z = 0
      rig.rotation.x = Math.sin(runClock * 20) * 0.16
    } else {
      runClock = -1
      group.visible = false
      return
    }

    // Secondary motion telinga, lidah pink, ekor pom-pom & volume-preserving squash-stretch
    earL.rotation.z = secondaryWave(runClock, 20, 0.28, 0.1)
    earR.rotation.z = -secondaryWave(runClock, 20, 0.28, 0.25)
    tongue.rotation.z = -0.45 + Math.sin(runClock * 28) * 0.25
    tail.position.z = Math.sin(runClock * 30) * 0.12
    applySquashStretch(rig, squash.step(dt))

    legs.forEach((leg, i) => {
      leg.rotation.z = Math.sin(runClock * 24 + (i % 2 === 0 ? 0 : Math.PI)) * 0.65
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

  return {group, trigger, step, dispose}
}

/**
 * Nameplate 3D Berkedip 2-Fase (`THREE.Sprite`) dengan Reuse 2 Canvas (Blueprint §5.2):
 * Tidak pernah membuat `CanvasTexture` baru setiap pergantian pemanjat -> zero memory leak 2-3 jam live!
 */
export function createNameplateSprite(scene: T.Scene) {
  const mat = new T.SpriteMaterial({transparent: true, depthTest: false})
  const sprite = new T.Sprite(mat)
  sprite.name = 'panjat-nameplate'
  sprite.scale.set(3.2, 0.78, 1)
  sprite.visible = false
  scene.add(sprite)

  let canvasA: HTMLCanvasElement | null = null
  let canvasB: HTMLCanvasElement | null = null
  let texA: T.CanvasTexture | null = null
  let texB: T.CanvasTexture | null = null
  if (typeof document !== 'undefined') {
    canvasA = document.createElement('canvas')
    canvasA.width = 448
    canvasA.height = 108
    canvasB = document.createElement('canvas')
    canvasB.width = 448
    canvasB.height = 108
    texA = new T.CanvasTexture(canvasA)
    texA.colorSpace = T.SRGBColorSpace
    texB = new T.CanvasTexture(canvasB)
    texB.colorSpace = T.SRGBColorSpace
    mat.map = texA
  }

  let lastKey = ''

  function drawOne(canvas: HTMLCanvasElement | null, tex: T.CanvasTexture | null, label: string, vip: boolean, flash: boolean) {
    if (!canvas || !tex) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = vip ? 'rgba(120,53,15,0.92)' : 'rgba(13,61,54,0.9)'
    ctx.strokeStyle = flash ? '#ffffff' : vip ? '#facc15' : '#5eead4'
    ctx.lineWidth = flash ? 8 : 5
    ctx.beginPath()
    if (ctx.roundRect) ctx.roundRect(8, 8, canvas.width - 16, canvas.height - 16, 22)
    else ctx.rect(8, 8, canvas.width - 16, canvas.height - 16)
    ctx.fill()
    ctx.stroke()

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = flash ? '#fef08a' : '#ffffff'
    ctx.font = '900 40px system-ui, sans-serif'
    const tag = vip ? `👑 @${label}` : `@${label}`
    ctx.fillText(flash ? `✦ ${tag} ✦` : tag, canvas.width / 2, canvas.height / 2, canvas.width - 36)
    tex.needsUpdate = true
  }

  function update(username: string | null | undefined, vip: boolean) {
    if (!username) {
      sprite.visible = false
      lastKey = ''
      return
    }
    sprite.visible = true
    const clean = username.replace(/\s+/g, ' ').trim().slice(0, 16)
    const key = `${clean}|${vip ? '1' : '0'}`
    if (key === lastKey) return
    lastKey = key
    drawOne(canvasA, texA, clean, vip, false)
    drawOne(canvasB, texB, clean, vip, true)
  }

  function step(time: number, climberPos: T.Vector3, extraYOffset = 0) {
    if (!sprite.visible) return
    sprite.position.set(climberPos.x, climberPos.y + 2.25 + extraYOffset, climberPos.z + 0.15)
    const desired = Math.floor(time / 0.28) % 2 === 1 ? texB : texA
    if (desired && mat.map !== desired) {
      mat.map = desired
      mat.needsUpdate = true
    }
  }

  function dispose() {
    scene.remove(sprite)
    texA?.dispose()
    texB?.dispose()
    mat.dispose()
  }

  return {sprite, update, step, dispose}
}
