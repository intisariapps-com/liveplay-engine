import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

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

const material = (color: number) => new T.MeshStandardMaterial({color, roughness: 0.88})
const skin = material(0xbd794e)
const navy = material(0x20284b)
const navyDark = material(0x171c35)
const teal = material(0x0cb1ab)
const hair = material(0x191927)
const white = material(0xf4efe5)
const black = material(0x101322)

function sphere(parent: T.Object3D, name: string, mat: T.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
  const mesh = new T.Mesh(new T.SphereGeometry(1, 32, 24), mat)
  mesh.name = name
  mesh.position.set(x, y, z)
  mesh.scale.set(sx, sy, sz)
  parent.add(mesh)
  return mesh
}

function box(parent: T.Object3D, name: string, mat: T.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
  const mesh = new T.Mesh(new RoundedBoxGeometry(sx, sy, sz, 3, Math.min(sx, sy, sz) * .25), mat)
  mesh.name = name
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

/** Karakter 3D prosedural: seluruh bagian utama adalah mesh Three.js dengan pivot nyata. */
export function createNaraHost(): NaraHost {
  const root = new T.Group()
  root.name = 'nara-host-3d'

  // Tubuh dan panel jaket memakai geometri sederhana agar dapat dibuat ulang lewat kode.
  box(root, 'nara-torso', navy, 0, 1.62, 0, 0.88, 0.88, 0.4)
  box(root, 'nara-shirt', navyDark, 0, 1.66, 0.22, 0.26, 0.72, 0.02)
  box(root, 'nara-jacket-panel-left', teal, -0.35, 1.55, 0.21, 0.12, 0.56, 0.03)
  box(root, 'nara-jacket-panel-right', teal, 0.35, 1.55, 0.21, 0.12, 0.56, 0.03)
  sphere(root, 'nara-neck', skin, 0, 2.15, 0, 0.15, 0.18, 0.15)

  const head = new T.Group()
  head.name = 'nara-head'
  head.position.set(0, 2.47, 0)
  root.add(head)
  sphere(head, 'nara-hair-back', hair, 0, -.02, -.13, .46, .53, .32)
  sphere(head, 'nara-face', skin, 0, 0, 0, 0.42, 0.48, 0.36)
  sphere(head, 'nara-left-eye-white', white, -.15, .06, .329, .077, .089, .025)
  sphere(head, 'nara-left-eye', black, -.15, .058, .354, .043, .064, .015)
  sphere(head, 'nara-left-catchlight', white, -.164, .08, .367, .014, .018, .008)
  sphere(head, 'nara-right-eye-white', white, .15, .06, .329, .077, .089, .025)
  sphere(head, 'nara-right-eye', black, .15, .058, .354, .043, .064, .015)
  sphere(head, 'nara-right-catchlight', white, .136, .08, .367, .014, .018, .008)
  sphere(head, 'nara-nose', skin, 0, -.055, .355, .047, .065, .055)
  for(const side of [-1,1]) {
    sphere(head, 'nara-bob-side', hair, side*.37, -.12, -.02, .13, .36, .28)
  }
  box(head, 'nara-left-brow', hair, -0.15, 0.22, 0.329, 0.15, 0.045, 0.025)
  box(head, 'nara-right-brow', hair, 0.15, 0.22, 0.329, 0.15, 0.045, 0.025)
  const mouth = sphere(head, 'nara-mouth', black, 0, -0.22, 0.338, 0.105, 0.035, 0.018)
  sphere(head, 'nara-left-ear', skin, -0.4, -0.015, 0, 0.09, 0.15, 0.1)
  sphere(head, 'nara-right-ear', skin, 0.4, -0.015, 0, 0.09, 0.15, 0.1)

  // Rambut dibagi lima gumpal, bukan helai atau tekstur kompleks.
  for (const [i, x, y, z, sx, sy] of [
    [0, -0.27, 0.37, 0.05, 0.19, 0.19],
    [1, -0.08, 0.44, 0.04, 0.2, 0.17],
    [2, 0.13, 0.45, 0.05, 0.21, 0.17],
    [3, 0.31, 0.33, 0.03, 0.16, 0.18],
    [4, 0.02, 0.35, 0.25, 0.12, 0.17]
  ] as const) sphere(head, `nara-hair-${i}`, i === 4 ? teal : hair, x, y, z, sx, sy, 0.24)
  sphere(head, 'nara-headset', navyDark, -0.42, 0.01, 0, 0.095, 0.14, 0.12)
  const mic = new T.Mesh(new T.TubeGeometry(
    new T.CatmullRomCurve3([new T.Vector3(-0.43, 0, 0.04), new T.Vector3(-0.43, -0.15, 0.19), new T.Vector3(-0.23, -0.24, 0.34)]),
    8, 0.015, 5, false
  ), navyDark)
  mic.name = 'nara-headset-mic'
  head.add(mic)

  function arm(side: -1 | 1) {
    const shoulder = new T.Group()
    shoulder.name = side < 0 ? 'nara-left-shoulder' : 'nara-right-shoulder'
    shoulder.position.set(side * 0.53, 1.99, 0)
    root.add(shoulder)
    sphere(shoulder, 'sleeve', navy, 0, -0.27, 0, 0.19, 0.37, 0.19)
    const elbow = new T.Group()
    elbow.name = side < 0 ? 'nara-left-elbow' : 'nara-right-elbow'
    elbow.position.y = -0.57
    shoulder.add(elbow)
    sphere(elbow, 'forearm', navy, 0, -0.25, 0, 0.16, 0.31, 0.16)
    sphere(elbow, 'hand', skin, 0, -0.55, 0, 0.15, 0.18, 0.12)
    return {shoulder, elbow}
  }
  const left = arm(-1)
  const right = arm(1)

  for (const side of [-1, 1] as const) {
    sphere(root, `nara-leg-${side}`, navyDark, side * 0.23, 0.69, 0, 0.2, 0.68, 0.22)
    box(root, `nara-shoe-${side}`, white, side * 0.23, 0.13, 0.12, 0.38, 0.22, 0.56)
    box(root, `nara-shoe-accent-${side}`, teal, side * 0.23, 0.2, 0.31, 0.29, 0.035, 0.12)
  }

  return {
    root, head, mouth,
    leftShoulder: left.shoulder, rightShoulder: right.shoulder,
    leftElbow: left.elbow, rightElbow: right.elbow
  }
}

/** Dipanggil per frame. speechLevel adalah amplitudo audio TTS ternormalisasi 0..1. */
export function setNaraPose(host: NaraHost, pose: NaraPose, elapsedSec: number, speechLevel = 0) {
  const t = Number.isFinite(elapsedSec) ? elapsedSec : 0
  const audio = Number.isFinite(speechLevel) ? T.MathUtils.clamp(speechLevel, 0, 1) : 0
  host.root.position.y = Math.sin(t * 2.1) * 0.025
  host.head.rotation.set(0, Math.sin(t * 0.8) * 0.055, 0)
  host.leftShoulder.rotation.set(0, 0, -0.06)
  host.rightShoulder.rotation.set(0, 0, 0.06)
  host.leftElbow.rotation.z = 0
  host.rightElbow.rotation.z = 0
  host.mouth.scale.y = 0.035

  if (pose === 'listen') {
    host.head.rotation.z = 0.12
    host.head.rotation.y = -0.16
  } else if (pose === 'think') {
    host.head.rotation.z = -0.08
    host.head.rotation.x = -0.1
    host.rightShoulder.rotation.z = -0.34
    host.rightElbow.rotation.z = -0.7
  } else if (pose === 'speak') {
    host.head.rotation.x = Math.sin(t * 5) * 0.025
    host.rightShoulder.rotation.z = -0.48 + Math.sin(t * 2.5) * 0.11
    host.rightElbow.rotation.z = -0.38
    host.mouth.scale.y = 0.035 * (1 + audio * (0.7 + Math.abs(Math.sin(t * 13))))
  } else if (pose === 'celebrate') {
    host.leftShoulder.rotation.z = 2.4
    host.rightShoulder.rotation.z = -2.4
    host.root.position.y += Math.abs(Math.sin(t * 7)) * 0.09
  }
}

export function disposeNaraHost(host: NaraHost) {
  host.root.traverse((node) => {
    if (!(node instanceof T.Mesh)) return
    node.geometry.dispose()
  })
  host.root.removeFromParent()
}
