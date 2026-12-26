import * as T from 'three'
import type {PanjatClimber, PanjatRunState} from '../../packages/client/panjat-pinang.ts'

const SHIRT_COLORS = [0xef4444, 0x0ea5e9, 0x10b981, 0xf59e0b, 0xa855f7, 0xec4899, 0x14b8a6, 0xf97316]

/**
 * Karakter Pemanjat 3D Prosedural (Fase 4 · v0.5.0-beta):
 * - Warna kaos & ikat kepala unik per peserta (`colorIdx`)
 * - Aura VIP emas + shield ring, efek belepotan lumpur (`FAIL_SPLASH`)
 * - 3 bintang pusing, hadiah puncak di tangan & parasut merah-putih (`WIN_SUMMIT`)
 * - Mendukung seluruh pose state: climb, cliffhanger_1hand, fall_tumble, mud_dizzy, walk_shame, win_grab, parachute_glide, walk_in.
 */
export function createClimberActor(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'panjat-climber'

  const body = new T.Group()
  root.add(body)

  const skinMat = new T.MeshLambertMaterial({color: 0xe6a672})
  const shirtMat = new T.MeshLambertMaterial({color: SHIRT_COLORS[0]})
  const bandMat = new T.MeshBasicMaterial({color: 0xdc2626})
  const pantsMat = new T.MeshLambertMaterial({color: 0x1e293b})

  const torso = new T.Mesh(new T.CylinderGeometry(0.24, 0.28, 0.62, 10), shirtMat)
  torso.position.y = 0.72
  const head = new T.Mesh(new T.IcosahedronGeometry(0.28, 1), skinMat)
  head.position.y = 1.26
  const headband = new T.Mesh(new T.TorusGeometry(0.27, 0.045, 6, 16), bandMat)
  headband.rotation.x = Math.PI / 2
  headband.position.y = 1.34

  const armGeo = new T.CylinderGeometry(0.075, 0.075, 0.54, 8)
  const leftArm = new T.Mesh(armGeo, skinMat)
  leftArm.position.set(-0.28, 0.96, -0.18)
  const rightArm = new T.Mesh(armGeo, skinMat)
  rightArm.position.set(0.28, 0.96, -0.18)

  const legGeo = new T.CylinderGeometry(0.085, 0.075, 0.52, 8)
  const leftLeg = new T.Mesh(legGeo, pantsMat)
  leftLeg.position.set(-0.13, 0.24, -0.05)
  const rightLeg = new T.Mesh(legGeo, pantsMat)
  rightLeg.position.set(0.13, 0.24, -0.05)

  body.add(torso, head, headband, leftArm, rightArm, leftLeg, rightLeg)

  // Aura VIP Emas & Shield Anti-Oli
  const vipRing = new T.Mesh(
    new T.TorusGeometry(0.55, 0.045, 8, 20),
    new T.MeshBasicMaterial({color: 0xfacc15, transparent: true, opacity: 0.85})
  )
  vipRing.rotation.x = Math.PI / 2
  vipRing.position.y = 0.75
  vipRing.visible = false
  body.add(vipRing)

  const shieldSphere = new T.Mesh(
    new T.SphereGeometry(0.84, 16, 12),
    new T.MeshBasicMaterial({color: 0x38bdf8, transparent: true, opacity: 0.16, depthWrite: false})
  )
  shieldSphere.position.y = 0.85
  shieldSphere.visible = false
  body.add(shieldSphere)

  // Cincin Peringatan Merah Cliffhanger 1 Tangan
  const dangerRing = new T.Mesh(
    new T.TorusGeometry(0.75, 0.055, 8, 22),
    new T.MeshBasicMaterial({color: 0xef4444})
  )
  dangerRing.rotation.x = Math.PI / 2
  dangerRing.position.y = 0.9
  dangerRing.visible = false
  body.add(dangerRing)

  // 3 Bintang Pusing di atas kepala saat FAIL_SPLASH (1.5s - 3.2s)
  const dizzyGroup = new T.Group()
  dizzyGroup.position.y = 1.72
  const starGeo = new T.OctahedronGeometry(0.095, 0)
  const starMat = new T.MeshBasicMaterial({color: 0xfde047})
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2
    const st = new T.Mesh(starGeo, starMat)
    st.position.set(Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36)
    dizzyGroup.add(st)
  }
  dizzyGroup.visible = false
  body.add(dizzyGroup)

  // Hadiah puncak yang diangkat + Parasut Merah-Putih saat WIN_SUMMIT
  const trophyHold = new T.Mesh(
    new T.OctahedronGeometry(0.28, 0),
    new T.MeshLambertMaterial({color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.35})
  )
  trophyHold.position.set(0, 1.82, 0)
  trophyHold.visible = false
  body.add(trophyHold)

  const parachute = new T.Group()
  const canopyRed = new T.Mesh(
    new T.SphereGeometry(1.15, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new T.MeshLambertMaterial({color: 0xdc2626, side: T.DoubleSide})
  )
  const canopyTrim = new T.Mesh(
    new T.TorusGeometry(1.12, 0.06, 6, 20),
    new T.MeshBasicMaterial({color: 0xffffff})
  )
  canopyTrim.rotation.x = Math.PI / 2
  canopyTrim.position.y = 0.08
  parachute.add(canopyRed, canopyTrim)
  parachute.position.set(0, 2.35, 0)
  parachute.visible = false
  body.add(parachute)

  root.position.set(0, 1.5, 0.45)
  scene.add(root)

  const normalSkin = new T.Color(0xe6a672)
  const muddyColor = new T.Color(0x5c361c)
  let baseShirtHex = SHIRT_COLORS[0]
  let visualY = 1.5

  function applyProfile(profile: PanjatClimber | null) {
    baseShirtHex = SHIRT_COLORS[(profile?.colorIdx ?? 0) % SHIRT_COLORS.length]
    bandMat.color.setHex(profile?.vip ? 0xfacc15 : 0xdc2626)
    vipRing.visible = Boolean(profile?.vip)
    shieldSphere.visible = Boolean((profile?.shieldSec ?? 0) > 0)
  }

  function setMuddy(muddy: boolean) {
    skinMat.color.copy(muddy ? muddyColor : normalSkin)
    shirtMat.color.setHex(muddy ? 0x6b4226 : baseShirtHex)
  }

  function step(
    time: number,
    dt: number,
    heightM: number,
    runState: PanjatRunState,
    stateRemainingSec: number,
    cliffhanger: boolean,
    profile: PanjatClimber | null
  ) {
    applyProfile(profile)
    const alpha = Math.min(1, Math.max(0.1, dt * 8))
    dizzyGroup.visible = false
    trophyHold.visible = false
    parachute.visible = false
    dangerRing.visible = cliffhanger && runState === 'CLIMBING'
    body.rotation.set(0, 0, 0)

    if (runState === 'CLIMBING') {
      setMuddy(false)
      visualY = T.MathUtils.lerp(visualY, heightM, alpha)
      root.position.set(0, visualY, 0.46)
      if (cliffhanger) {
        // Pose cliffhanger 1 tangan: 1 tangan pegang tiang, badan & kaki mengayun panik
        body.rotation.z = Math.sin(time * 14) * 0.34
        leftArm.rotation.x = -2.4
        rightArm.rotation.x = 0.6 + Math.sin(time * 16) * 0.4
        leftLeg.rotation.x = Math.sin(time * 15) * 0.65
        rightLeg.rotation.x = -Math.sin(time * 15) * 0.65
        dangerRing.scale.setScalar(1 + 0.16 * Math.sin(time * 16))
      } else {
        const climbPhase = time * 6.5
        leftArm.rotation.x = -1.2 + Math.sin(climbPhase) * 0.55
        rightArm.rotation.x = -1.2 - Math.sin(climbPhase) * 0.55
        leftLeg.rotation.x = Math.sin(climbPhase) * 0.45
        rightLeg.rotation.x = -Math.sin(climbPhase) * 0.45
      }
    } else if (runState === 'FAIL_SPLASH') {
      // 4.0 dtk: 0-0.9s jatuh berputar, 0.9-3.2s lumpur + pusing, 3.2-4.0s jalan keluar
      const elapsed = Math.max(0, 4.0 - stateRemainingSec)
      if (elapsed < 0.9) {
        setMuddy(false)
        const f = elapsed / 0.9
        visualY = Math.max(0.1, visualY * (1 - f * 0.35))
        root.position.set(0, visualY, 0.75 + f * 0.65)
        body.rotation.x = elapsed * 8.5
        body.rotation.z = elapsed * 5.2
      } else if (elapsed < 3.2) {
        setMuddy(true)
        visualY = 0.05
        root.position.set(0, 0.05, 1.4)
        dizzyGroup.visible = true
        dizzyGroup.rotation.y = time * 4.5
        body.rotation.z = Math.sin(time * 6) * 0.14
      } else {
        setMuddy(true)
        const walkF = (elapsed - 3.2) / 0.8
        root.position.set(walkF * 3.8, 0.08 + Math.abs(Math.sin(time * 12)) * 0.08, 1.4)
        body.rotation.y = Math.PI / 2
      }
    } else if (runState === 'WIN_SUMMIT') {
      // 5.0 dtk: 0-3.8s angkat hadiah puncak, 3.8-5.0s parasut merah-putih meluncur turun
      setMuddy(false)
      const elapsed = Math.max(0, 5.0 - stateRemainingSec)
      if (elapsed < 3.8) {
        visualY = T.MathUtils.lerp(visualY, 14.3, alpha)
        root.position.set(0, visualY, 0.55)
        trophyHold.visible = true
        trophyHold.rotation.y = time * 3.2
        leftArm.rotation.x = -2.6
        rightArm.rotation.x = -2.6
      } else {
        const glideF = (elapsed - 3.8) / 1.2
        parachute.visible = true
        trophyHold.visible = true
        root.position.set(glideF * 3.2, 14.3 - glideF * 8.5, 0.9 + glideF * 1.4)
        body.rotation.z = Math.sin(time * 5) * 0.18
      }
    } else {
      // HANDOVER (2.0 dtk): pemanjat baru berjalan masuk dari tepi ke pangkal tiang
      setMuddy(false)
      const inF = T.MathUtils.clamp((2.0 - stateRemainingSec) / 2.0, 0, 1)
      visualY = 1.0
      root.position.set(-3.6 * (1 - inF), 0.1 + inF * 1.4, 0.46)
      body.rotation.y = (1 - inF) * (Math.PI / 2)
      leftLeg.rotation.x = Math.sin(time * 12) * 0.45
      rightLeg.rotation.x = -Math.sin(time * 12) * 0.45
    }

    if (vipRing.visible) vipRing.rotation.z = time * 2.5
    if (shieldSphere.visible) shieldSphere.rotation.y = time * 1.8
  }

  function dispose() {
    scene.remove(root)
    const geos = new Set<T.BufferGeometry>()
    const mats = new Set<T.Material>()
    root.traverse(obj => {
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

  return {root, body, step, dispose}
}
