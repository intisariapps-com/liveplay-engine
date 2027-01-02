import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {createBatikMaterial} from './materials.ts'

export type NaraPose = 'idle' | 'listen' | 'think' | 'speak' | 'celebrate'

export type NaraHost = {
  root: T.Group
  head: T.Group
  leftShoulder: T.Group
  rightShoulder: T.Group
  leftElbow: T.Group
  rightElbow: T.Group
  mouth: T.Mesh
}

type NaraAnimRig = {
  upperBody: T.Group
  leftEye: T.Group
  rightEye: T.Group
  leftHappyEye: T.Mesh
  rightHappyEye: T.Mesh
  leftBrow: T.Mesh
  rightBrow: T.Mesh
  smileArc: T.Mesh
  mouthCavity: T.Group
  hairAccent: T.Mesh
  rightHand: T.Group
  leftHand: T.Group
  pointer: T.Group
  lastTime: number | null
}

const RIGS = new WeakMap<NaraHost, NaraAnimRig>()

const mat = (color: number, roughness = 0.56, metalness = 0.04) =>
  new T.MeshStandardMaterial({color, roughness, metalness})

const skin = mat(0xdca06f, 0.52, 0.02)
const blazerMat = mat(0x1f3a4d, 0.62, 0.05)
const skirtMat = mat(0x19253b, 0.68, 0.04)
const blouseMat = mat(0xf6efe1, 0.58, 0.02)
const batikMat = createBatikMaterial(0x213b4e, 0xe7ad4f, 0x1eb8a8)
const hairMat = mat(0x231e24, 0.45, 0.08)
const tealAccent = mat(0x1dbab0, 0.42, 0.08)
const goldMat = mat(0xe6b14c, 0.28, 0.72)
const shoeMat = mat(0x2e252a, 0.44, 0.1)
const eyeMat = mat(0x151520, 0.1, 0.12)
const catchlightMat = new T.MeshBasicMaterial({color: 0xffffff})
const blushMat = mat(0xe48878, 0.78, 0)
const smileMat = mat(0x522a1e, 0.6, 0)
const mouthDark = mat(0x411520, 0.45, 0)
const tongueMat = mat(0xeb7888, 0.55, 0)
const woodPointerMat = mat(0xb8763e, 0.46, 0.06)
const notebookMat = mat(0xc85d46, 0.65, 0.03)
const pageMat = mat(0xfaf4e8, 0.85, 0)
const headsetMat = mat(0x2a3142, 0.42, 0.24)

/** Membuat helai rambut / lengkung meruncing halus sepanjang kurva 3D. */
function taperedTube(
  points: T.Vector3[],
  rStart: number,
  rEnd: number,
  tubularSegments = 18,
  radialSegments = 12
) {
  const curve = new T.CatmullRomCurve3(points)
  const geom = new T.TubeGeometry(curve, tubularSegments, 1, radialSegments, false)
  const pos = geom.attributes.position
  const v = new T.Vector3()
  const center = new T.Vector3()
  const ringSize = radialSegments + 1

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments
    curve.getPointAt(u, center)
    const taper = Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.5)
    const radius = T.MathUtils.lerp(rStart, rEnd, Math.pow(u, 0.85)) * (0.85 + 0.15 * taper)
    for (let j = 0; j < ringSize; j++) {
      const idx = i * ringSize + j
      v.fromBufferAttribute(pos, idx)
      v.sub(center).multiplyScalar(radius).add(center)
      pos.setXYZ(idx, v.x, v.y, v.z)
    }
  }
  pos.needsUpdate = true
  geom.computeVertexNormals()
  return geom
}

function addMesh(parent: T.Object3D, name: string, geom: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geom, material)
  mesh.name = name
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function sphere(parent: T.Object3D, name: string, material: T.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
  const mesh = addMesh(parent, name, new T.SphereGeometry(1, 32, 24), material, x, y, z)
  mesh.scale.set(sx, sy, sz)
  return mesh
}

function box(parent: T.Object3D, name: string, material: T.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
  return addMesh(parent, name, new RoundedBoxGeometry(sx, sy, sz, 3, Math.min(sx, sy, sz) * 0.28), material, x, y, z)
}

function damp(current: number, target: number, alpha: number) {
  return current + (target - current) * alpha
}

function blinkScale(t: number) {
  const cycle = ((t % 3.6) + 3.6) % 3.6
  if (cycle < 0.14) {
    return 1 - Math.sin((cycle / 0.14) * Math.PI) * 0.92
  }
  const doubleCycle = ((t % 10.8) + 10.8) % 10.8
  if (doubleCycle > 0.24 && doubleCycle < 0.36) {
    return 1 - Math.sin(((doubleCycle - 0.24) / 0.12) * Math.PI) * 0.88
  }
  return 1
}

/** Bu Guru Nara: karakter vinyl-toy chibi 3D dengan blazer batik Kawung, rok A-line, kacamata emas, dan pointer kayu. */
export function createNaraHost(): NaraHost {
  const root = new T.Group()
  root.name = 'nara-host-3d'

  // Kaki ramping + sepatu pantofel guru rapi menapak di podium (postur berdiri rileks).
  for (const side of [-1, 1] as const) {
    const legX = side * 0.165
    const legZ = side > 0 ? 0.03 : -0.02
    addMesh(root, `nara-leg-${side}`, new T.CapsuleGeometry(0.088, 0.44, 10, 20), skin, legX, 0.44, legZ)

    const shoeGroup = new T.Group()
    shoeGroup.name = `nara-shoe-group-${side}`
    shoeGroup.position.set(legX, 0, legZ + 0.05)
    shoeGroup.rotation.y = side * 0.14
    root.add(shoeGroup)
    box(shoeGroup, `nara-shoe-${side}`, shoeMat, 0, 0.065, 0.04, 0.22, 0.11, 0.42)
    box(shoeGroup, `nara-shoe-heel-${side}`, shoeMat, 0, 0.055, -0.11, 0.16, 0.11, 0.1)
    box(shoeGroup, `nara-shoe-strap-${side}`, goldMat, 0, 0.125, 0.03, 0.2, 0.022, 0.05)
  }

  // Rok midi A-line rapi (LatheGeometry lembut bergelombang halus).
  const skirtProfile = [
    new T.Vector2(0.01, 0.0),
    new T.Vector2(0.45, 0.02),
    new T.Vector2(0.41, 0.22),
    new T.Vector2(0.35, 0.46),
    new T.Vector2(0.28, 0.64),
    new T.Vector2(0.01, 0.65)
  ]
  const skirt = addMesh(root, 'nara-skirt', new T.LatheGeometry(skirtProfile, 36), skirtMat, 0, 0.56, 0)
  skirt.scale.set(1.04, 1, 0.82)
  // Sabuk / lis emas pinggang.
  addMesh(root, 'nara-waist-belt', new T.TorusGeometry(0.285, 0.024, 10, 32), goldMat, 0, 1.2, 0).rotateX(Math.PI / 2)

  // Pivot tubuh atas untuk napas, condong, dan gestur mengajar.
  const upperBody = new T.Group()
  upperBody.name = 'nara-upper-body'
  upperBody.position.set(0, 1.2, 0)
  root.add(upperBody)

  // Torso blazer wanita terpahat (pinggang ramping, bahu lembut).
  const torsoProfile = [
    new T.Vector2(0.01, 0.0),
    new T.Vector2(0.3, 0.02),
    new T.Vector2(0.29, 0.22),
    new T.Vector2(0.35, 0.52),
    new T.Vector2(0.37, 0.72),
    new T.Vector2(0.31, 0.82),
    new T.Vector2(0.16, 0.85),
    new T.Vector2(0.01, 0.85)
  ]
  const torso = addMesh(upperBody, 'nara-torso', new T.LatheGeometry(torsoProfile, 32), blazerMat, 0, 0, 0)
  torso.scale.set(1.05, 1, 0.64)

  // Blus krem rapi di bagian dalam blazer (bentuk V di dada).
  const blouseShape = new T.Shape()
  blouseShape.moveTo(-0.14, 0.82)
  blouseShape.lineTo(0.14, 0.82)
  blouseShape.lineTo(0.09, 0.14)
  blouseShape.lineTo(-0.09, 0.14)
  blouseShape.closePath()
  const blouseGeom = new T.ExtrudeGeometry(blouseShape, {depth: 0.04, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 2})
  addMesh(upperBody, 'nara-shirt', blouseGeom, blouseMat, 0, 0.02, 0.2)

  // Panel & kerah Batik Kawung Nusantara di kiri-kanan blazer (ciri khas Ibu Guru Indonesia).
  const batikLapel = new T.Shape()
  batikLapel.moveTo(0, 0)
  batikLapel.lineTo(0.21, 0)
  batikLapel.lineTo(0.16, 0.66)
  batikLapel.lineTo(0.02, 0.74)
  batikLapel.closePath()
  const lapelGeom = new T.ExtrudeGeometry(batikLapel, {depth: 0.032, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 3})
  const leftPanel = addMesh(upperBody, 'nara-jacket-panel-left', lapelGeom, batikMat, -0.34, 0.06, 0.19)
  leftPanel.rotation.y = -0.2
  const rightPanel = addMesh(upperBody, 'nara-jacket-panel-right', lapelGeom.clone(), batikMat, 0.34, 0.06, 0.19)
  rightPanel.scale.x = -1
  rightPanel.rotation.y = 0.2

  // Lencana nama guru kecil di dada kiri + bros emas kecil di kerah.
  box(upperBody, 'nara-teacher-badge', goldMat, -0.2, 0.56, 0.245, 0.12, 0.055, 0.02)
  sphere(upperBody, 'nara-brooch', goldMat, 0.0, 0.73, 0.25, 0.032, 0.032, 0.016)

  // Kerah leher & leher ramping.
  addMesh(upperBody, 'nara-collar', new T.CylinderGeometry(0.18, 0.22, 0.11, 24), blouseMat, 0, 0.85, 0).scale.set(1.02, 1, 0.86)
  addMesh(upperBody, 'nara-neck', new T.CylinderGeometry(0.11, 0.13, 0.22, 24), skin, 0, 0.96, 0)

  // Kepala chibi feminin yang lembut.
  const head = new T.Group()
  head.name = 'nara-head'
  head.position.set(0, 1.37, 0.02)
  upperBody.add(head)

  sphere(head, 'nara-face', skin, 0, 0, 0, 0.45, 0.435, 0.415)
  sphere(head, 'nara-left-ear', skin, -0.44, -0.02, -0.01, 0.08, 0.115, 0.07)
  sphere(head, 'nara-right-ear', skin, 0.44, -0.02, -0.01, 0.08, 0.115, 0.07)
  // Anting mutiara emas kecil.
  sphere(head, 'nara-earring-left', goldMat, -0.44, -0.12, 0.01, 0.028, 0.028, 0.028)
  sphere(head, 'nara-earring-right', goldMat, 0.44, -0.12, 0.01, 0.028, 0.028, 0.028)

  // Mata oval glossy + bulu mata halus di sudut luar + mata lengkung ^ ^ untuk selebrasi.
  function buildEye(side: -1 | 1) {
    const label = side < 0 ? 'left' : 'right'
    const eyeGroup = new T.Group()
    eyeGroup.name = `nara-${label}-eye-group`
    eyeGroup.position.set(side * 0.155, 0.025, 0.382)
    eyeGroup.rotation.y = side * 0.18
    head.add(eyeGroup)
    addMesh(eyeGroup, `nara-${label}-eye`, new T.CapsuleGeometry(0.052, 0.056, 10, 20), eyeMat, 0, 0, 0).scale.set(1, 1, 0.44)
    sphere(eyeGroup, `nara-${label}-catchlight`, catchlightMat, -0.018, 0.032, 0.023, 0.018, 0.018, 0.008)
    sphere(eyeGroup, `nara-${label}-catchlight-sub`, catchlightMat, 0.016, -0.022, 0.021, 0.009, 0.009, 0.005)
    // Bulu mata melengkung lembut di sudut luar atas.
    const lashCurve = new T.CatmullRomCurve3([
      new T.Vector3(-side * 0.04, 0.055, 0.014),
      new T.Vector3(side * 0.02, 0.068, 0.018),
      new T.Vector3(side * 0.075, 0.058, 0.01)
    ])
    addMesh(eyeGroup, `nara-${label}-lash`, new T.TubeGeometry(lashCurve, 10, 0.01, 6, false), eyeMat)

    // Mata senang ^ ^ (tampil saat pose celebrate).
    const happyCurve = new T.CatmullRomCurve3([
      new T.Vector3(-0.065, -0.01, 0.016),
      new T.Vector3(0, 0.042, 0.022),
      new T.Vector3(0.065, -0.01, 0.016)
    ])
    const happyEye = addMesh(head, `nara-${label}-happy-eye`, new T.TubeGeometry(happyCurve, 12, 0.013, 8, false), eyeMat, side * 0.155, 0.025, 0.382)
    happyEye.rotation.y = side * 0.18
    happyEye.visible = false
    return {eyeGroup, happyEye}
  }
  const leftEye = buildEye(-1)
  const rightEye = buildEye(1)

  // Kacamata bulat bingkai emas tipis (ikon Ibu Guru!).
  const glasses = new T.Group()
  glasses.name = 'nara-glasses'
  glasses.position.set(0, 0.025, 0.422)
  head.add(glasses)
  addMesh(glasses, 'glasses-left', new T.TorusGeometry(0.112, 0.011, 10, 28), goldMat, -0.16, 0, 0).rotation.y = -0.14
  addMesh(glasses, 'glasses-right', new T.TorusGeometry(0.112, 0.011, 10, 28), goldMat, 0.16, 0, 0).rotation.y = 0.14
  addMesh(glasses, 'glasses-bridge', new T.CylinderGeometry(0.009, 0.009, 0.095, 10), goldMat, 0, 0.015, 0.012).rotateZ(Math.PI / 2)
  for (const side of [-1, 1] as const) {
    const temple = addMesh(glasses, `glasses-temple-${side}`, new T.CylinderGeometry(0.008, 0.008, 0.38, 8), goldMat, side * 0.36, 0.01, -0.19)
    temple.rotation.x = Math.PI / 2
    temple.rotation.z = side * -0.22
  }

  // Alis melengkung rapi & lembut.
  const browGeom = new T.CapsuleGeometry(0.016, 0.095, 8, 14)
  browGeom.rotateZ(Math.PI / 2)
  const leftBrow = addMesh(head, 'nara-left-brow', browGeom, hairMat, -0.16, 0.185, 0.382)
  leftBrow.rotation.y = -0.16
  const rightBrow = addMesh(head, 'nara-right-brow', browGeom.clone(), hairMat, 0.16, 0.185, 0.382)
  rightBrow.rotation.y = 0.16

  // Hidung mungil & pipi merona hangat.
  sphere(head, 'nara-nose', skin, 0, -0.052, 0.412, 0.034, 0.028, 0.032)
  sphere(head, 'nara-cheek-left', blushMat, -0.25, -0.088, 0.338, 0.068, 0.035, 0.015)
  sphere(head, 'nara-cheek-right', blushMat, 0.25, -0.088, 0.338, 0.068, 0.035, 0.015)

  // Senyum melengkung ramah untuk pose diam.
  const smileCurve = new T.CatmullRomCurve3([
    new T.Vector3(-0.082, -0.155, 0.388),
    new T.Vector3(0, -0.192, 0.408),
    new T.Vector3(0.082, -0.155, 0.388)
  ])
  const smileArc = addMesh(head, 'nara-smile-arc', new T.TubeGeometry(smileCurve, 16, 0.011, 8, false), smileMat)

  // Rongga mulut + lidah merah muda saat berbicara.
  const mouthCavity = new T.Group()
  mouthCavity.name = 'nara-mouth-cavity'
  mouthCavity.position.set(0, -0.18, 0.388)
  head.add(mouthCavity)
  const mouth = sphere(mouthCavity, 'nara-mouth', mouthDark, 0, 0, 0, 0.09, 0.035, 0.024)
  sphere(mouth, 'nara-tongue', tongueMat, 0, -0.35, 0.55, 0.62, 0.38, 0.45)

  // Rambut Ibu Guru: bob rapi membingkai pipi + cepol rapi di belakang + jepit emas + poni menyamping.
  sphere(head, 'nara-hair-back', hairMat, 0, 0.05, -0.09, 0.495, 0.48, 0.46)
  sphere(head, 'nara-hair-crown', hairMat, 0, 0.22, -0.02, 0.465, 0.31, 0.43)
  // Cepol belakang rapi + ikat rambut emas-batik.
  sphere(head, 'nara-hair-bun', hairMat, 0, 0.14, -0.49, 0.22, 0.21, 0.18)
  addMesh(head, 'nara-bun-ring', new T.TorusGeometry(0.16, 0.024, 10, 24), goldMat, 0, 0.14, -0.39)

  // Helai bob feminin membingkai pipi kiri & kanan.
  addMesh(head, 'nara-hair-0', taperedTube([
    new T.Vector3(-0.18, 0.39, 0.04),
    new T.Vector3(-0.42, 0.3, 0.14),
    new T.Vector3(-0.5, 0.04, 0.16),
    new T.Vector3(-0.43, -0.22, 0.12)
  ], 0.155, 0.04), hairMat)

  addMesh(head, 'nara-hair-1', taperedTube([
    new T.Vector3(0.18, 0.39, 0.04),
    new T.Vector3(0.42, 0.3, 0.14),
    new T.Vector3(0.5, 0.04, 0.16),
    new T.Vector3(0.43, -0.22, 0.12)
  ], 0.155, 0.04), hairMat)

  // Poni lembut menyamping membingkai dahi.
  addMesh(head, 'nara-hair-2', taperedTube([
    new T.Vector3(-0.28, 0.38, 0.1),
    new T.Vector3(-0.1, 0.44, 0.26),
    new T.Vector3(0.14, 0.39, 0.33),
    new T.Vector3(0.35, 0.24, 0.29)
  ], 0.145, 0.03), hairMat)

  addMesh(head, 'nara-hair-3', taperedTube([
    new T.Vector3(-0.24, 0.42, 0.02),
    new T.Vector3(-0.34, 0.34, 0.22),
    new T.Vector3(-0.37, 0.16, 0.28)
  ], 0.12, 0.028), hairMat)

  // Aksen poni tipis teal + jepit emas kecil di sisi rambut (identitas LivePlay yang tetap anggun).
  const hairAccent = addMesh(head, 'nara-hair-4', taperedTube([
    new T.Vector3(0.02, 0.42, 0.22),
    new T.Vector3(0.2, 0.43, 0.3),
    new T.Vector3(0.37, 0.34, 0.28)
  ], 0.075, 0.018), tealAccent)
  box(head, 'nara-hairpin', goldMat, -0.28, 0.29, 0.33, 0.11, 0.026, 0.024).rotation.z = 0.35

  // Headset mic tipis (tetap terasa host live modern).
  const earcup = addMesh(head, 'nara-headset', new T.CylinderGeometry(0.085, 0.085, 0.055, 20), headsetMat, -0.46, -0.01, 0.01)
  earcup.rotation.z = Math.PI / 2
  const micCurve = new T.CatmullRomCurve3([
    new T.Vector3(-0.46, -0.03, 0.05),
    new T.Vector3(-0.44, -0.16, 0.23),
    new T.Vector3(-0.23, -0.21, 0.38)
  ])
  addMesh(head, 'nara-headset-mic', new T.TubeGeometry(micCurve, 14, 0.011, 8, false), headsetMat)
  sphere(head, 'nara-headset-tip', headsetMat, -0.21, -0.21, 0.39, 0.026, 0.022, 0.032)

  // Lengan blazer + manset krem + tangan mitten.
  function arm(side: -1 | 1) {
    const label = side < 0 ? 'left' : 'right'
    const shoulder = new T.Group()
    shoulder.name = `nara-${label}-shoulder`
    shoulder.position.set(side * 0.42, 0.71, 0)
    upperBody.add(shoulder)
    sphere(shoulder, 'shoulder-cap', blazerMat, 0, 0, 0, 0.12, 0.12, 0.12)
    addMesh(shoulder, 'sleeve', new T.CapsuleGeometry(0.1, 0.27, 10, 20), blazerMat, 0, -0.21, 0)

    const elbow = new T.Group()
    elbow.name = `nara-${label}-elbow`
    elbow.position.set(0, -0.42, 0)
    shoulder.add(elbow)
    sphere(elbow, 'elbow-joint', blazerMat, 0, 0, 0, 0.095, 0.095, 0.095)
    addMesh(elbow, 'forearm', new T.CapsuleGeometry(0.09, 0.25, 10, 20), blazerMat, 0, -0.19, 0)
    addMesh(elbow, 'wrist-cuff', new T.CylinderGeometry(0.094, 0.088, 0.055, 20), blouseMat, 0, -0.34, 0)

    const handGroup = new T.Group()
    handGroup.name = 'hand'
    handGroup.position.set(0, -0.42, 0.02)
    elbow.add(handGroup)
    sphere(handGroup, 'palm', skin, 0, -0.02, 0, 0.095, 0.115, 0.068)
    const thumb = addMesh(handGroup, 'thumb', new T.CapsuleGeometry(0.028, 0.06, 8, 14), skin, -side * 0.08, 0.01, 0.022)
    thumb.rotation.z = side * 0.65
    thumb.rotation.x = 0.25
    return {shoulder, elbow, handGroup}
  }
  const left = arm(-1)
  const right = arm(1)

  // Buku catatan pelajaran tipis di tangan kiri Bu Guru.
  const notebook = new T.Group()
  notebook.name = 'nara-notebook'
  notebook.position.set(0.06, -0.05, 0.08)
  notebook.rotation.set(0.35, -0.3, 0.25)
  box(notebook, 'notebook-cover', notebookMat, 0, 0, 0, 0.28, 0.36, 0.045)
  box(notebook, 'notebook-pages', pageMat, 0.015, 0, 0, 0.25, 0.33, 0.032)
  box(notebook, 'notebook-band', goldMat, 0.08, 0, 0, 0.025, 0.365, 0.05)
  left.handGroup.add(notebook)

  // Tongkat penunjuk (pointer) kayu jati berujung kuningan di tangan kanan Bu Guru!
  const pointer = new T.Group()
  pointer.name = 'nara-pointer'
  pointer.position.set(0.04, -0.04, 0.04)
  pointer.rotation.set(-0.2, 0.1, -0.35)
  const shaft = addMesh(pointer, 'pointer-shaft', new T.CylinderGeometry(0.011, 0.018, 0.72, 12), woodPointerMat, 0, -0.3, 0)
  shaft.rotation.z = 0
  addMesh(pointer, 'pointer-tip', new T.SphereGeometry(0.022, 12, 10), goldMat, 0, -0.66, 0)
  addMesh(pointer, 'pointer-handle', new T.CylinderGeometry(0.021, 0.021, 0.12, 12), goldMat, 0, 0.04, 0)
  right.handGroup.add(pointer)

  const host: NaraHost = {
    root, head, mouth,
    leftShoulder: left.shoulder, rightShoulder: right.shoulder,
    leftElbow: left.elbow, rightElbow: right.elbow
  }
  RIGS.set(host, {
    upperBody,
    leftEye: leftEye.eyeGroup,
    rightEye: rightEye.eyeGroup,
    leftHappyEye: leftEye.happyEye,
    rightHappyEye: rightEye.happyEye,
    leftBrow,
    rightBrow,
    smileArc,
    mouthCavity,
    hairAccent,
    rightHand: right.handGroup,
    leftHand: left.handGroup,
    pointer,
    lastTime: null
  })
  return host
}

/** Dipanggil per frame. speechLevel adalah amplitudo audio TTS ternormalisasi 0..1. */
export function setNaraPose(host: NaraHost, pose: NaraPose, elapsedSec: number, speechLevel = 0) {
  const t = Number.isFinite(elapsedSec) ? elapsedSec : 0
  const audio = Number.isFinite(speechLevel) ? T.MathUtils.clamp(speechLevel, 0, 1) : 0
  const rig = RIGS.get(host)

  const dt = rig && rig.lastTime !== null ? t - rig.lastTime : 0
  const alpha = dt > 0 && dt <= 0.25 ? 1 - Math.exp(-8.5 * dt) : 1
  if (rig) rig.lastTime = t

  const breath = Math.sin(t * 2.1)
  const sway = Math.sin(t * 0.95)
  host.root.position.y = breath * 0.011

  // Default idle: Bu Guru berdiri ramah memegang buku catatan di kiri & pointer santai di kanan.
  let bodyRx = breath * 0.015
  let bodyRy = 0.07 + sway * 0.04
  let bodyRz = Math.sin(t * 0.72) * 0.022
  let headRx = Math.sin(t * 1.15) * 0.024
  let headRy = -0.04 + Math.sin(t * 0.75) * 0.07
  let headRz = Math.sin(t * 0.62) * 0.028
  let lShRx = -0.26 + Math.sin(t * 1.1) * 0.025
  let lShRy = 0.14
  let lShRz = -0.18 - breath * 0.015
  let rShRx = -0.16 - Math.sin(t * 1.1) * 0.025
  let rShRy = -0.06
  let rShRz = 0.16 + breath * 0.015
  let lElRx = -0.82
  let lElRz = 0.34
  let rElRx = -0.38
  let rElRz = -0.12
  let rHandRx = 0.1
  let rHandRz = 0
  let lBrowY = 0.186
  let rBrowY = 0.186
  let lBrowRz = 0.06
  let rBrowRz = -0.06
  let happyEyes = false

  if (pose === 'listen') {
    bodyRx = 0.065 + breath * 0.014
    bodyRy = 0.12 + sway * 0.025
    bodyRz = 0.03
    headRx = 0.03 + Math.sin(t * 2.3) * 0.035
    headRy = -0.13 + Math.sin(t * 0.85) * 0.04
    headRz = 0.11 + Math.sin(t * 1.1) * 0.025
    lShRx = -0.34
    lShRz = -0.16
    lElRx = -0.96
    lElRz = 0.42
    rShRx = -0.35 + Math.sin(t * 1.4) * 0.035
    rShRz = 0.24
    rElRx = -0.68
    rElRz = -0.16
    rHandRx = 0.25
    lBrowY = 0.204
    rBrowY = 0.212
    lBrowRz = 0.12
    rBrowRz = -0.15
  } else if (pose === 'think') {
    bodyRx = -0.035 + breath * 0.014
    bodyRy = -0.05 + sway * 0.02
    bodyRz = -0.03
    headRx = -0.1 + Math.sin(t * 0.9) * 0.022
    headRy = 0.14 + Math.sin(t * 0.65) * 0.035
    headRz = -0.11
    lShRx = -0.32
    lShRz = -0.18
    lElRx = -0.92
    lElRz = 0.42
    rShRx = -0.88 + Math.sin(t * 1.2) * 0.03
    rShRy = -0.2
    rShRz = -0.24
    rElRx = -1.2
    rElRz = -0.52 + Math.sin(t * 1.8) * 0.04
    rHandRx = 0.45
    lBrowY = 0.172
    rBrowY = 0.208
    lBrowRz = -0.14
    rBrowRz = -0.12
  } else if (pose === 'speak') {
    // Pose Ibu Guru menjelaskan: tangan kiri mendekap buku catatan, tangan kanan mengarahkan pointer kayu ke papan tulis!
    const cadence = Math.sin(t * 4.4)
    const accent = Math.sin(t * 2.4)
    const energy = 0.45 + audio * 0.55
    bodyRx = 0.04 + cadence * 0.018 * energy
    bodyRy = 0.14 + Math.sin(t * 1.35) * 0.065
    bodyRz = Math.sin(t * 1.8) * 0.025
    headRx = Math.sin(t * 5.2) * (0.028 + audio * 0.024)
    headRy = -0.08 + Math.sin(t * 1.65) * 0.085
    headRz = Math.sin(t * 2.15) * 0.045
    lShRx = -0.34 + Math.sin(t * 2.2) * 0.05 * energy
    lShRy = 0.16
    lShRz = -0.2
    lElRx = -0.98
    lElRz = 0.44
    rShRx = -0.45 + accent * 0.14 * energy
    rShRy = -0.22
    rShRz = 0.72 + Math.sin(t * 2.5) * 0.12 * energy
    rElRx = -0.64 + Math.sin(t * 3.4) * 0.15 * energy
    rElRz = 0.28 + Math.cos(t * 2.5) * 0.08
    rHandRx = 0.35
    rHandRz = 0.22
    lBrowY = 0.194 + audio * 0.014 + Math.max(0, cadence) * 0.006
    rBrowY = 0.194 + audio * 0.014 + Math.max(0, cadence) * 0.006
    lBrowRz = 0.1
    rBrowRz = -0.1
  } else if (pose === 'celebrate') {
    const hop = Math.abs(Math.sin(t * 6.8))
    host.root.position.y += hop * 0.075
    bodyRx = -0.03 + hop * 0.035
    bodyRy = Math.sin(t * 3.4) * 0.09
    bodyRz = Math.sin(t * 6.8) * 0.045
    headRx = -0.05 + hop * 0.035
    headRy = Math.sin(t * 3.4) * 0.08
    headRz = Math.sin(t * 6.8) * 0.08
    lShRx = -0.28
    lShRz = 2.25 + Math.sin(t * 7.5) * 0.14
    lElRx = -0.28
    lElRz = 0.22 + Math.sin(t * 7.5) * 0.14
    rShRx = -0.28
    rShRz = -2.25 - Math.sin(t * 7.5 + 0.5) * 0.14
    rElRx = -0.28
    rElRz = -0.22 - Math.sin(t * 7.5 + 0.5) * 0.14
    lBrowY = 0.218
    rBrowY = 0.218
    lBrowRz = 0.14
    rBrowRz = -0.14
    happyEyes = true
  }

  host.head.rotation.x = damp(host.head.rotation.x, headRx, alpha)
  host.head.rotation.y = damp(host.head.rotation.y, headRy, alpha)
  host.head.rotation.z = damp(host.head.rotation.z, headRz, alpha)
  host.leftShoulder.rotation.x = damp(host.leftShoulder.rotation.x, lShRx, alpha)
  host.leftShoulder.rotation.y = damp(host.leftShoulder.rotation.y, lShRy, alpha)
  host.leftShoulder.rotation.z = damp(host.leftShoulder.rotation.z, lShRz, alpha)
  host.rightShoulder.rotation.x = damp(host.rightShoulder.rotation.x, rShRx, alpha)
  host.rightShoulder.rotation.y = damp(host.rightShoulder.rotation.y, rShRy, alpha)
  host.rightShoulder.rotation.z = damp(host.rightShoulder.rotation.z, rShRz, alpha)
  host.leftElbow.rotation.x = damp(host.leftElbow.rotation.x, lElRx, alpha)
  host.leftElbow.rotation.z = damp(host.leftElbow.rotation.z, lElRz, alpha)
  host.rightElbow.rotation.x = damp(host.rightElbow.rotation.x, rElRx, alpha)
  host.rightElbow.rotation.z = damp(host.rightElbow.rotation.z, rElRz, alpha)

  if (rig) {
    rig.upperBody.rotation.x = damp(rig.upperBody.rotation.x, bodyRx, alpha)
    rig.upperBody.rotation.y = damp(rig.upperBody.rotation.y, bodyRy, alpha)
    rig.upperBody.rotation.z = damp(rig.upperBody.rotation.z, bodyRz, alpha)
    rig.upperBody.scale.set(1 - breath * 0.008, 1 + breath * 0.012, 1 + breath * 0.01)

    rig.rightHand.rotation.x = damp(rig.rightHand.rotation.x, rHandRx, alpha)
    rig.rightHand.rotation.z = damp(rig.rightHand.rotation.z, rHandRz, alpha)

    const eyeScaleY = blinkScale(t)
    rig.leftEye.scale.y = eyeScaleY
    rig.rightEye.scale.y = eyeScaleY
    rig.leftEye.visible = !happyEyes
    rig.rightEye.visible = !happyEyes
    rig.leftHappyEye.visible = happyEyes
    rig.rightHappyEye.visible = happyEyes

    rig.leftBrow.position.y = damp(rig.leftBrow.position.y, lBrowY, alpha)
    rig.rightBrow.position.y = damp(rig.rightBrow.position.y, rBrowY, alpha)
    rig.leftBrow.rotation.z = damp(rig.leftBrow.rotation.z, lBrowRz, alpha)
    rig.rightBrow.rotation.z = damp(rig.rightBrow.rotation.z, rBrowRz, alpha)
    rig.hairAccent.rotation.z = Math.sin(t * 2.2) * 0.035
    rig.pointer.visible = pose !== 'celebrate'
  }

  // Kontrak PT-CHAR-05: rongga mulut tampil & bergerak hanya saat bicara aktif.
  const speaking = pose === 'speak' && audio > 0
  if (speaking) {
    const syllable = 0.55 + Math.abs(Math.sin(t * 13.5)) * 0.72 + Math.abs(Math.sin(t * 7.2)) * 0.28
    host.mouth.scale.y = T.MathUtils.clamp(0.035 * (1 + audio * syllable), 0.036, 0.105)
    host.mouth.scale.x = 0.09 * (1 - audio * 0.12 + Math.sin(t * 10.5) * 0.08 * audio)
    if (rig) {
      rig.mouthCavity.visible = true
      rig.smileArc.visible = false
    }
  } else {
    host.mouth.scale.y = 0.035
    host.mouth.scale.x = 0.09
    if (rig) {
      rig.mouthCavity.visible = false
      rig.smileArc.visible = true
      rig.smileArc.scale.set(pose === 'celebrate' ? 1.2 : 1, pose === 'celebrate' ? 1.28 : 1, 1)
    }
  }
}

export function disposeNaraHost(host: NaraHost) {
  RIGS.delete(host)
  host.root.traverse((node) => {
    if (!(node instanceof T.Mesh)) return
    node.geometry.dispose()
  })
  host.root.removeFromParent()
}
