import * as T from 'three'
import type {PanjatClimber, PanjatRunState} from '../../packages/client/panjat-pinang.ts'
import {createCharacterCloth} from './character-cloth.ts'
import {applySquashStretch, createSpring, secondaryWave} from './spring.ts'

const SHIRT_COLORS = [0xef4444, 0x0ea5e9, 0x10b981, 0xf59e0b, 0xa855f7, 0xec4899, 0x14b8a6, 0xf97316]

export type ClimberExpression = 'normal' | 'excited' | 'panic' | 'dizzy' | 'happy'
export type ClimberComedyTint = 'none' | 'spicy' | 'frozen' | 'zapped'

/**
 * Karakter Pemanjat Chibi Gemoy 3D Prosedural:
 * - Proporsi chibi imut (kepala besar, tubuh bulat, sepatu mungil, 2 pita ikat kepala berkibar)
 * - 5 ekspresi wajah kartun prosedural (normal+kedip, excited, panic O_O + keringat, dizzy X_X, happy ^_^)
 * - Volume-preserving Squash & Stretch + Hooke Spring Bounce + Blob Shadow dinamis
 * - Jarak peluk 3/4 dinamis mengikuti tirus tiang (0.34m -> 0.24m), jatuh gravitasi kuadratik sinkron BYUR!,
 *   dan HANDOVER lari tepi kolam + lompat parabola mulus ke tiang.
 */
export function createClimberActor(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'panjat-climber'

  const body = new T.Group()
  root.add(body)

  const skinMat = new T.MeshLambertMaterial({color: 0xffd2a6})
  const cloth = createCharacterCloth()
  const shirtMat = new T.MeshLambertMaterial({color: SHIRT_COLORS[0], map: cloth})
  const bandMat = new T.MeshBasicMaterial({color: 0xdc2626})
  const pantsMat = new T.MeshLambertMaterial({color: 0x1e293b})
  const shoeMat = new T.MeshLambertMaterial({color: 0xffffff})
  const hairMat = new T.MeshLambertMaterial({color: 0x271c19})
  const eyeMat = new T.MeshBasicMaterial({color: 0x111827})
  const shineMat = new T.MeshBasicMaterial({color: 0xffffff})
  const blushMat = new T.MeshBasicMaterial({color: 0xfb7185, transparent: true, opacity: 0.72})
  const mouthMat = new T.MeshBasicMaterial({color: 0x7f1d1d})
  const sweatMat = new T.MeshBasicMaterial({color: 0x38bdf8})

  // Tubuh Chibi gembul
  const torso = new T.Mesh(new T.SphereGeometry(0.34, 14, 12), shirtMat)
  torso.scale.set(1.0, 1.15, 0.92)
  torso.position.y = 0.66

  const shorts = new T.Mesh(new T.CylinderGeometry(0.28, 0.30, 0.24, 12), pantsMat)
  shorts.position.y = 0.38

  // Kepala Chibi besar (child group independen untuk nod, wobble & tatap kamera)
  const headGroup = new T.Group()
  headGroup.name = 'chibi-head'
  headGroup.position.set(0, 1.32, 0.02)

  const head = new T.Mesh(new T.SphereGeometry(0.41, 18, 14), skinMat)
  head.scale.set(1.04, 0.96, 1.0)
  headGroup.add(head)

  // Jambul rambut lucu di atas kepala
  const hairCap = new T.Mesh(
    new T.SphereGeometry(0.42, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
    hairMat
  )
  hairCap.position.y = 0.04
  const hairTuft = new T.Mesh(new T.ConeGeometry(0.11, 0.24, 6), hairMat)
  hairTuft.position.set(0.05, 0.47, 0.06)
  hairTuft.rotation.z = -0.35
  headGroup.add(hairCap, hairTuft)

  // Ikat kepala 17-an + 2 pita berkibar (secondary motion)
  const headband = new T.Mesh(new T.TorusGeometry(0.41, 0.055, 8, 20), bandMat)
  headband.rotation.x = Math.PI / 2
  headband.position.y = 0.14
  const tailL = new T.Mesh(new T.BoxGeometry(0.08, 0.36, 0.03), bandMat)
  tailL.position.set(-0.1, 0.04, -0.44)
  const tailR = new T.Mesh(new T.BoxGeometry(0.08, 0.30, 0.03), bandMat)
  tailR.position.set(0.1, 0.06, -0.44)
  headGroup.add(headband, tailL, tailR)

  // === WAJAH KARTUN 5 EKSPRESI (menghadap +Z ke kamera) ===
  const faceGroup = new T.Group()
  faceGroup.name = 'chibi-face'
  faceGroup.position.set(0, -0.02, 0.37)

  const eyesNormal = new T.Group()
  const makeEye = (x: number) => {
    const g = new T.Group()
    g.position.set(x, 0.06, 0)
    const pupil = new T.Mesh(new T.SphereGeometry(0.072, 10, 8), eyeMat)
    pupil.scale.set(1, 1.15, 0.55)
    const glint = new T.Mesh(new T.SphereGeometry(0.025, 8, 6), shineMat)
    glint.position.set(0.022, 0.028, 0.035)
    g.add(pupil, glint)
    return g
  }
  const eyeL = makeEye(-0.15)
  const eyeR = makeEye(0.15)
  eyesNormal.add(eyeL, eyeR)

  const eyesHappy = new T.Group()
  const arcGeo = new T.TorusGeometry(0.065, 0.018, 6, 12, Math.PI)
  const happyL = new T.Mesh(arcGeo, eyeMat)
  happyL.position.set(-0.15, 0.04, 0.01)
  const happyR = new T.Mesh(arcGeo, eyeMat)
  happyR.position.set(0.15, 0.04, 0.01)
  eyesHappy.add(happyL, happyR)
  eyesHappy.visible = false

  const eyesDizzy = new T.Group()
  const barGeo = new T.BoxGeometry(0.13, 0.024, 0.02)
  for (const ex of [-0.15, 0.15]) {
    const a = new T.Mesh(barGeo, eyeMat)
    a.position.set(ex, 0.06, 0.015)
    a.rotation.z = Math.PI / 4
    const b = new T.Mesh(barGeo, eyeMat)
    b.position.set(ex, 0.06, 0.015)
    b.rotation.z = -Math.PI / 4
    eyesDizzy.add(a, b)
  }
  eyesDizzy.visible = false

  const blushGeo = new T.SphereGeometry(0.062, 8, 6)
  const blushL = new T.Mesh(blushGeo, blushMat)
  blushL.scale.set(1.25, 0.68, 0.35)
  blushL.position.set(-0.24, -0.03, -0.02)
  const blushR = blushL.clone()
  blushR.position.x = 0.24

  const mouthSmile = new T.Mesh(new T.TorusGeometry(0.065, 0.018, 6, 12, Math.PI), mouthMat)
  mouthSmile.rotation.z = Math.PI
  mouthSmile.position.set(0, -0.06, 0.02)

  const mouthPanic = new T.Mesh(new T.SphereGeometry(0.068, 10, 8), mouthMat)
  mouthPanic.scale.set(0.85, 1.25, 0.5)
  mouthPanic.position.set(0, -0.10, 0.02)
  mouthPanic.visible = false

  const sweatDrop = new T.Mesh(new T.ConeGeometry(0.045, 0.12, 6), sweatMat)
  sweatDrop.position.set(0.36, 0.18, -0.05)
  sweatDrop.visible = false

  faceGroup.add(eyesNormal, eyesHappy, eyesDizzy, blushL, blushR, mouthSmile, mouthPanic, sweatDrop)
  headGroup.add(faceGroup)

  const makeLimb = (mat: T.Material, len: number, r: number, tipMat: T.Material) => {
    const g = new T.Group()
    const shaft = new T.Mesh(new T.CylinderGeometry(r, r * 0.9, len, 8), mat)
    shaft.position.y = -len * 0.45
    const tip = new T.Mesh(new T.SphereGeometry(r * 1.25, 8, 8), tipMat)
    tip.position.y = -len * 0.92
    g.add(shaft, tip)
    return g
  }

  const leftArm = makeLimb(skinMat, 0.44, 0.082, skinMat)
  leftArm.position.set(-0.34, 0.88, -0.04)
  const rightArm = makeLimb(skinMat, 0.44, 0.082, skinMat)
  rightArm.position.set(0.34, 0.88, -0.04)

  const leftLeg = makeLimb(pantsMat, 0.36, 0.095, shoeMat)
  leftLeg.position.set(-0.15, 0.36, 0)
  const rightLeg = makeLimb(pantsMat, 0.36, 0.095, shoeMat)
  rightLeg.position.set(0.15, 0.36, 0)

  body.add(torso, shorts, headGroup, leftArm, rightArm, leftLeg, rightLeg)

  // Dua ruas lengan mengitari sisi tiang; telapak tetap menyentuh tiang saat kaki mengayuh.
  const hugArms = new T.Group()
  const makeHugArm = (side: number) => {
    const shoulder = new T.Vector3(side * 0.33, 0.87, -0.03)
    const elbow = new T.Vector3(side * 0.49, 0.68, -0.20)
    const hand = new T.Group()
    hand.name = side < 0 ? 'pole-grip-left' : 'pole-grip-right'
    const palm = new T.Mesh(new T.SphereGeometry(0.105, 8, 8), skinMat)
    hand.add(palm)
    const upper = new T.Mesh(new T.CylinderGeometry(0.078, 0.085, 1, 8), skinMat)
    const forearm = new T.Mesh(new T.CylinderGeometry(0.072, 0.078, 1, 8), skinMat)
    hugArms.add(upper, forearm, hand)
    return {side, shoulder, elbow, hand, upper, forearm}
  }
  const hugLeft = makeHugArm(-1)
  const hugRight = makeHugArm(1)
  const hugPair = [hugLeft, hugRight]
  const segmentMid = new T.Vector3()
  const segmentDir = new T.Vector3()
  const up = new T.Vector3(0, 1, 0)
  const setSegment = (mesh: T.Mesh, from: T.Vector3, to: T.Vector3) => {
    segmentDir.subVectors(to, from)
    mesh.position.copy(segmentMid.addVectors(from, to).multiplyScalar(0.5))
    mesh.scale.y = segmentDir.length()
    mesh.quaternion.setFromUnitVectors(up, segmentDir.normalize())
  }
  hugArms.visible = false
  body.add(hugArms)

  // Aura VIP Emas & Shield Anti-Oli
  const vipRing = new T.Mesh(
    new T.TorusGeometry(0.58, 0.045, 8, 20),
    new T.MeshBasicMaterial({color: 0xfacc15, transparent: true, opacity: 0.85})
  )
  vipRing.rotation.x = Math.PI / 2
  vipRing.position.y = 0.72
  vipRing.visible = false
  body.add(vipRing)

  const shieldSphere = new T.Mesh(
    new T.SphereGeometry(0.92, 16, 12),
    new T.MeshBasicMaterial({color: 0x38bdf8, transparent: true, opacity: 0.16, depthWrite: false})
  )
  shieldSphere.position.y = 0.92
  shieldSphere.visible = false
  body.add(shieldSphere)

  // Cincin Peringatan Merah Cliffhanger 1 Tangan
  const dangerRing = new T.Mesh(
    new T.TorusGeometry(0.78, 0.055, 8, 22),
    new T.MeshBasicMaterial({color: 0xef4444})
  )
  dangerRing.rotation.x = Math.PI / 2
  dangerRing.position.y = 0.92
  dangerRing.visible = false
  body.add(dangerRing)

  // 3 Bintang Pusing di atas kepala saat FAIL_SPLASH
  const dizzyGroup = new T.Group()
  dizzyGroup.position.y = 1.92
  const starGeo = new T.OctahedronGeometry(0.105, 0)
  const starMat = new T.MeshBasicMaterial({color: 0xfde047})
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2
    const st = new T.Mesh(starGeo, starMat)
    st.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42)
    dizzyGroup.add(st)
  }
  dizzyGroup.visible = false
  body.add(dizzyGroup)

  // Piala Emas 17-an + Parasut Merah-Putih saat WIN_SUMMIT
  const trophyHold = new T.Group()
  const cup = new T.Mesh(
    new T.CylinderGeometry(0.24, 0.13, 0.34, 10),
    new T.MeshLambertMaterial({color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.4})
  )
  const cupBase = new T.Mesh(new T.CylinderGeometry(0.16, 0.2, 0.1, 10), new T.MeshLambertMaterial({color: 0x78350f}))
  cupBase.position.y = -0.2
  trophyHold.add(cup, cupBase)
  trophyHold.position.set(0, 2.02, 0.12)
  trophyHold.visible = false
  body.add(trophyHold)

  const parachute = new T.Group()
  const canopyRed = new T.Mesh(
    new T.SphereGeometry(1.22, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new T.MeshLambertMaterial({color: 0xdc2626, side: T.DoubleSide})
  )
  const canopyTrim = new T.Mesh(
    new T.TorusGeometry(1.18, 0.06, 6, 20),
    new T.MeshBasicMaterial({color: 0xffffff})
  )
  canopyTrim.rotation.x = Math.PI / 2
  canopyTrim.position.y = 0.08
  parachute.add(canopyRed, canopyTrim)
  parachute.position.set(0, 2.5, 0)
  parachute.visible = false
  body.add(parachute)

  // Blob Shadow dinamis di permukaan kolam/rumput untuk depth perception 3D
  const shadowMat = new T.MeshBasicMaterial({color: 0x0f172a, transparent: true, opacity: 0.28, depthWrite: false})
  const blobShadow = new T.Mesh(new T.CircleGeometry(0.55, 16), shadowMat)
  blobShadow.name = 'panjat-climber-shadow'
  blobShadow.rotation.x = -Math.PI / 2
  blobShadow.position.set(0.24, 0.09, 0.44)
  scene.add(blobShadow)

  root.position.set(0.24, 1.5, 0.44)
  scene.add(root)

  const normalSkin = new T.Color(0xffd2a6)
  const muddyColor = new T.Color(0x5c361c)
  const spicySkin = new T.Color(0xf87171)
  const frozenSkin = new T.Color(0x93c5fd)
  const zapSkin = new T.Color(0xfef08a)

  let baseShirtHex = SHIRT_COLORS[0]
  let visualY = 1.5
  let fallStartY = 1.5
  let prevTargetY = 1.5
  let prevState: PanjatRunState = 'CLIMBING'
  let splatFired = false
  let comedyTint: ClimberComedyTint = 'none'
  let currentExpr: ClimberExpression = 'normal'

  const squashSpring = createSpring(1, 170, 10)

  function setComedyTint(tint: ClimberComedyTint) {
    comedyTint = tint
  }

  function applyProfile(profile: PanjatClimber | null) {
    baseShirtHex = SHIRT_COLORS[(profile?.colorIdx ?? 0) % SHIRT_COLORS.length]
    bandMat.color.setHex(profile?.vip ? 0xfacc15 : 0xdc2626)
    vipRing.visible = Boolean(profile?.vip)
    shieldSphere.visible = Boolean((profile?.shieldSec ?? 0) > 0)
  }

  function applySurfaceTint(muddy: boolean, time: number) {
    if (muddy) {
      skinMat.color.copy(muddyColor)
      shirtMat.color.setHex(0x6b4226)
      return
    }
    if (comedyTint === 'spicy') {
      skinMat.color.copy(spicySkin)
      shirtMat.color.setHex(baseShirtHex)
    } else if (comedyTint === 'frozen') {
      skinMat.color.copy(frozenSkin)
      shirtMat.color.setHex(0x38bdf8)
    } else if (comedyTint === 'zapped') {
      const flash = Math.sin(time * 38) > 0
      skinMat.color.copy(flash ? zapSkin : normalSkin)
      shirtMat.color.setHex(flash ? 0xfacc15 : baseShirtHex)
    } else {
      skinMat.color.copy(normalSkin)
      shirtMat.color.setHex(baseShirtHex)
    }
  }

  function applyExpression(expr: ClimberExpression, time: number) {
    currentExpr = expr
    eyesNormal.visible = expr === 'normal' || expr === 'excited' || expr === 'panic'
    eyesHappy.visible = expr === 'happy'
    eyesDizzy.visible = expr === 'dizzy'
    mouthSmile.visible = expr === 'normal' || expr === 'excited' || expr === 'happy'
    mouthPanic.visible = expr === 'panic' || expr === 'dizzy'
    sweatDrop.visible = expr === 'panic'

    if (expr === 'panic') {
      const jitter = 1.18 + Math.sin(time * 24) * 0.08
      eyeL.scale.set(jitter, jitter, 1)
      eyeR.scale.set(jitter, jitter, 1)
      sweatDrop.position.y = 0.18 - ((time * 1.8) % 0.22)
      blushMat.opacity = 0.4
    } else if (expr === 'excited') {
      eyeL.scale.set(1.14, 1.24, 1)
      eyeR.scale.set(1.14, 1.24, 1)
      blushMat.opacity = 0.9
    } else if (expr === 'normal') {
      const blink = (time % 3.1) < 0.13
      eyeL.scale.set(1, blink ? 0.12 : 1, 1)
      eyeR.scale.set(1, blink ? 0.12 : 1, 1)
      blushMat.opacity = 0.65
    } else {
      blushMat.opacity = expr === 'happy' ? 0.95 : 0.25
    }
  }

  function step(
    time: number,
    dt: number,
    heightM: number,
    runState: PanjatRunState,
    stateRemainingSec: number,
    cliffhanger: boolean,
    profile: PanjatClimber | null,
    crowdEmote: 'dance' | 'jump' | 'cheer' | 'laugh' | null = null,
    onSplashImpact?: () => void
  ) {
    root.visible = Boolean(profile) && !['CALLING', 'COUNTDOWN', 'BREAK'].includes(runState)
    applyProfile(profile)
    const alpha = Math.min(1, Math.max(0.1, dt * 8))
    dizzyGroup.visible = false
    trophyHold.visible = false
    parachute.visible = false
    dangerRing.visible = cliffhanger && runState === 'CLIMBING'
    hugArms.visible = runState === 'CLIMBING' && !cliffhanger
    leftArm.visible = !hugArms.visible
    rightArm.visible = !hugArms.visible
    body.rotation.set(0, 0, 0)
    headGroup.rotation.set(0, 0, 0)

    if (runState !== prevState) {
      if (runState === 'FAIL_SPLASH') {
        splatFired = false
        fallStartY = Math.max(1.2, visualY)
      }
      if (runState === 'WIN_SUMMIT') squashSpring.impulse(3.2)
      prevState = runState
    }

    // Secondary motion: 2 pita ikat kepala & jambul ikut berkibar elastis
    tailL.rotation.x = 0.35 + secondaryWave(time, 9, 0.28, 0.2)
    tailL.rotation.z = -0.22 + secondaryWave(time, 7, 0.18, 0.35)
    tailR.rotation.x = 0.30 + secondaryWave(time, 9.5, 0.28, 0.45)
    tailR.rotation.z = 0.22 - secondaryWave(time, 7, 0.18, 0.15)
    hairTuft.rotation.z = -0.35 + secondaryWave(time, 11, 0.22, 0.1)

    if (runState === 'CLIMBING') {
      applySurfaceTint(false, time)
      const dy = heightM - prevTargetY
      if (dy > 0.25) squashSpring.impulse(Math.min(3.5, dy * 1.4))
      else if (dy < -0.35) squashSpring.impulse(-2.2)
      prevTargetY = heightM

      visualY = T.MathUtils.lerp(visualY, heightM, alpha)
      // Jarak peluk dinamis mengikuti tiang tirus (0.34m pangkal -> 0.24m puncak)
      const tPole = T.MathUtils.clamp(visualY / 15, 0, 1)
      const poleR = T.MathUtils.lerp(0.34, 0.24, tPole)
      root.position.set(0, visualY, poleR + 0.16)
      body.rotation.y = 0
      headGroup.rotation.y = Math.sin(time * 2.6) * 0.12

      if (cliffhanger) {
        applyExpression('panic', time)
        body.rotation.z = Math.sin(time * 16) * 0.38
        headGroup.rotation.z = -body.rotation.z * 0.6
        leftArm.rotation.set(-2.6, 0, -0.3)
        rightArm.rotation.set(0.5 + Math.sin(time * 18) * 0.5, 0, 0.7)
        leftLeg.rotation.x = Math.sin(time * 17) * 0.78
        rightLeg.rotation.x = -Math.sin(time * 17) * 0.78
        dangerRing.scale.setScalar(1 + 0.18 * Math.sin(time * 18))
      } else {
        applyExpression(crowdEmote ? 'happy' : (dy > 0.2 || comedyTint === 'spicy' ? 'excited' : 'normal'), time)
        const climbFreq = comedyTint === 'spicy' ? 16 : comedyTint === 'frozen' ? 2.5 : 7.5
        const climbPhase = time * climbFreq
        body.rotation.z = Math.sin(climbPhase) * (crowdEmote === 'dance' ? 0.28 : 0.11)
        headGroup.rotation.z = Math.cos(climbPhase) * (crowdEmote === 'dance' ? 0.22 : 0.08)
        if (crowdEmote === 'jump') root.position.y += Math.abs(Math.sin(time * 12)) * 0.22
        for (const arm of hugPair) {
          const reach = Math.sin(climbPhase + (arm.side < 0 ? 0 : Math.PI)) * 0.10
          arm.hand.position.set(arm.side * (poleR + 0.025), 0.82 + reach, -root.position.z + 0.06)
          setSegment(arm.upper, arm.shoulder, arm.elbow)
          setSegment(arm.forearm, arm.elbow, arm.hand.position)
        }
        leftLeg.rotation.x = Math.sin(climbPhase) * 0.55
        rightLeg.rotation.x = -Math.sin(climbPhase) * 0.55
        if (comedyTint === 'frozen') {
          root.position.x += Math.sin(time * 48) * 0.045
        } else if (comedyTint === 'spicy') {
          root.position.y += Math.abs(Math.sin(time * 18)) * 0.16
        }
      }
    } else if (runState === 'FAIL_SPLASH') {
      const elapsed = Math.max(0, 4.0 - stateRemainingSec)
      const fallDur = 0.65
      if (elapsed < fallDur) {
        // Jatuh gravitasi kuadratik (f^2) -> mulus dan tepat menyentuh kolam di t = 0.65s!
        applySurfaceTint(false, time)
        applyExpression('panic', time)
        const f = elapsed / fallDur
        visualY = T.MathUtils.lerp(fallStartY, 0.08, f * f)
        root.position.set(0.24 * (1 - f), visualY, 0.44 + f * 0.96)
        body.rotation.x = elapsed * 10.2
        body.rotation.z = elapsed * 6.4
      } else if (elapsed < 3.2) {
        if (!splatFired) {
          splatFired = true
          squashSpring.impulse(-4.8) // Gepeng kenyal BYUR! tepat saat menyentuh lumpur
          onSplashImpact?.()
        }
        applySurfaceTint(true, time)
        applyExpression('dizzy', time)
        visualY = 0.05
        root.position.set(0, 0.05, 1.4)
        dizzyGroup.visible = true
        dizzyGroup.rotation.y = time * 4.8
        body.rotation.z = Math.sin(time * 6.5) * 0.20
        headGroup.rotation.z = Math.cos(time * 6.5) * 0.18
        leftArm.rotation.set(0.2, 0, -0.85)
        rightArm.rotation.set(0.2, 0, 0.85)
      } else {
        applySurfaceTint(true, time)
        applyExpression('dizzy', time)
        const walkF = (elapsed - 3.2) / 0.8
        root.position.set(walkF * 3.8, 0.08 + Math.abs(Math.sin(time * 14)) * 0.14, 1.4)
        body.rotation.y = Math.PI / 2
        body.rotation.z = Math.sin(time * 14) * 0.16
        leftLeg.rotation.x = Math.sin(time * 14) * 0.6
        rightLeg.rotation.x = -Math.sin(time * 14) * 0.6
      }
    } else if (runState === 'WIN_SUMMIT') {
      applySurfaceTint(false, time)
      applyExpression('happy', time)
      const elapsed = Math.max(0, 5.0 - stateRemainingSec)
      if (elapsed < 3.8) {
        visualY = T.MathUtils.lerp(visualY, 15.32, alpha)
        const bounce = Math.abs(Math.sin(time * 8.5)) * 0.24
        root.position.set(0, visualY + bounce, 0.42)
        body.rotation.y = Math.sin(time * 6) * 0.35
        body.rotation.z = Math.sin(time * 11) * 0.14
        headGroup.rotation.z = -body.rotation.z * 0.6
        trophyHold.visible = true
        trophyHold.rotation.y = time * 3.8
        leftArm.rotation.set(-2.75, 0, -0.25)
        rightArm.rotation.set(-2.75, 0, 0.25)
        leftLeg.rotation.x = Math.sin(time * 11) * 0.35
        rightLeg.rotation.x = -Math.sin(time * 11) * 0.35
      } else {
        const glideF = (elapsed - 3.8) / 1.2
        parachute.visible = true
        trophyHold.visible = true
        root.position.set(glideF * 3.2, 15.32 - glideF * 8.5, 0.9 + glideF * 1.4)
        body.rotation.z = Math.sin(time * 5.5) * 0.22
        leftLeg.rotation.x = Math.sin(time * 10) * 0.45
        rightLeg.rotation.x = -Math.sin(time * 10) * 0.45
      }
    } else {
      // HANDOVER (2.0 dtk): Lari di tepi kolam (0..65%) lalu lompat parabola memeluk tiang (65..100%)!
      applySurfaceTint(false, time)
      applyExpression('excited', time)
      const inF = T.MathUtils.clamp((2.0 - stateRemainingSec) / 2.0, 0, 1)
      if (inF < 0.65) {
        const runF = inF / 0.65
        const hop = Math.abs(Math.sin(time * 14)) * 0.16
        visualY = 0.08 + hop
        prevTargetY = 1.5
        root.position.set(T.MathUtils.lerp(-3.6, -0.65, runF), visualY, 0.44)
        body.rotation.y = Math.PI / 2
        leftArm.rotation.set(Math.sin(time * 14) * 0.65, 0, -0.2)
        rightArm.rotation.set(-Math.sin(time * 14) * 0.65, 0, 0.2)
        leftLeg.rotation.x = -Math.sin(time * 14) * 0.65
        rightLeg.rotation.x = Math.sin(time * 14) * 0.65
      } else {
        const jumpF = (inF - 0.65) / 0.35
        const arc = Math.sin(jumpF * Math.PI) * 0.65
        visualY = T.MathUtils.lerp(0.08, 1.5, jumpF) + arc
        prevTargetY = 1.5
        root.position.set(T.MathUtils.lerp(-0.65, 0.23, jumpF), visualY, 0.43)
        body.rotation.y = T.MathUtils.lerp(Math.PI / 2, -0.38, jumpF)
        leftArm.rotation.set(-1.8, 0, -0.25)
        rightArm.rotation.set(-1.8, 0, 0.25)
        leftLeg.rotation.x = 0.45
        rightLeg.rotation.x = -0.35
      }
    }

    // Update Blob Shadow di bawah posisi X/Z pemanjat (mengecil & memudar saat makin tinggi)
    const shScale = T.MathUtils.clamp(1.05 - root.position.y * 0.045, 0.35, 1.05)
    blobShadow.position.set(root.position.x, 0.09, root.position.z)
    blobShadow.scale.setScalar(shScale)
    shadowMat.opacity = T.MathUtils.clamp(0.32 - root.position.y * 0.015, 0.08, 0.32)

    // Terapkan Volume-Preserving Squash & Stretch + pernapasan halus
    const breathing = Math.sin(time * 4.5) * 0.025
    const sy = squashSpring.step(dt) + breathing
    applySquashStretch(body, sy)

    if (vipRing.visible) vipRing.rotation.z = time * 2.5
    if (shieldSphere.visible) shieldSphere.rotation.y = time * 1.8
  }

  function dispose() {
    scene.remove(root)
    scene.remove(blobShadow)
    const geos = new Set<T.BufferGeometry>()
    const mats = new Set<T.Material>()
    for (const objRoot of [root, blobShadow]) {
      objRoot.traverse(obj => {
        const m = obj as T.Mesh
        if (m.geometry) geos.add(m.geometry)
        if (m.material) {
          if (Array.isArray(m.material)) m.material.forEach(x => mats.add(x))
          else mats.add(m.material)
        }
      })
    }
    for (const g of geos) g.dispose()
    for (const m of mats) m.dispose()
    cloth.dispose()
  }

  return {root, body, headGroup, setComedyTint, expression: () => currentExpr, step, dispose}
}
