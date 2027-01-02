import * as T from 'three'
import {pickAutoCamAngle} from '../../packages/game-sdk/anti-static.ts'

export type PanggungShot = 'wide' | 'host' | 'question'
export type PanggungCameraPose = {
  mode: PanggungShot
  position: [number, number, number]
  lookAt: [number, number, number]
}

const CAMERA_SHOTS: Record<PanggungShot, Omit<PanggungCameraPose, 'mode'>> = {
  wide: {position: [0, 2.7, 9.5], lookAt: [0, 1.65, 0]},
  host: {position: [-0.45, 2.35, 7.4], lookAt: [-0.85, 1.45, 0]},
  question: {position: [0.45, 2.55, 7.5], lookAt: [0.65, 1.95, 0]}
}

export function getPanggungCameraPose(elapsedSec: number): PanggungCameraPose {
  const mode = pickAutoCamAngle(Number.isFinite(elapsedSec) ? elapsedSec : 0,
    ['wide', 'host', 'question'] as const, 14)
  return {mode, ...CAMERA_SHOTS[mode]}
}

const mat = (color: number, emissive = 0) => new T.MeshStandardMaterial({
  color, emissive, emissiveIntensity: emissive ? 0.55 : 0,
  roughness: 0.72, metalness: 0.08
})

function addBox(parent: T.Object3D, name: string, color: number,
  position: [number, number, number], size: [number, number, number], emissive = 0) {
  const mesh = new T.Mesh(new T.BoxGeometry(...size), mat(color, emissive))
  mesh.name = name
  mesh.position.set(...position)
  parent.add(mesh)
  return mesh
}

/** Studio 3D orisinal untuk prototype latar, tanpa aset gambar/kios dari referensi. */
export function createPanggungStage(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'panggung-tanya-stage'
  scene.add(root)

  const backdrop = new T.Mesh(new T.PlaneGeometry(14, 10),
    new T.MeshBasicMaterial({color: 0x11172f, side: T.DoubleSide}))
  backdrop.name = 'panggung-backdrop'
  backdrop.position.set(0, 2.8, -4)
  root.add(backdrop)

  // Dinding studio berlapis memberi kedalaman tanpa mengambil ruang host dan kartu.
  for (const [i, x, height, color] of [
    [0, -2.65, 2.3, 0x18375a], [1, -2.18, 1.8, 0x285571],
    [2, 2.18, 1.9, 0x285571], [3, 2.65, 2.45, 0x18375a]
  ] as const) {
    addBox(root, `panggung-wall-fin-${i}`, color, [x, height / 2 + 0.15, -2.9],
      [0.31, height, 0.27])
    addBox(root, `panggung-wall-fin-light-${i}`, i % 2 ? 0xf3b85c : 0x4bc4ba,
      [x, height + 0.17, -2.74], [0.33, 0.075, 0.08], i % 2 ? 0xf3b85c : 0x4bc4ba)
  }

  const floor = new T.Mesh(new T.CylinderGeometry(3.2, 3.35, 0.28, 48), mat(0x263154))
  floor.name = 'panggung-platform'
  floor.position.y = -0.18
  root.add(floor)
  const innerFloor = new T.Mesh(new T.CylinderGeometry(2.65, 2.65, 0.015, 48), mat(0x303e63))
  innerFloor.position.y = -0.03
  root.add(innerFloor)
  const rim = new T.Mesh(new T.TorusGeometry(3.13, 0.055, 8, 48), mat(0x18bdb4, 0x18bdb4))
  rim.rotation.x = Math.PI / 2
  rim.position.y = -0.025
  root.add(rim)

  // Area kiri sengaja kosong untuk host final; penanda ini hanya bagian panggung.
  const hostAnchor = new T.Group()
  hostAnchor.name = 'panggung-host-anchor'
  hostAnchor.position.set(-1.1, 0.015, 0.15)
  root.add(hostAnchor)
  const hostDisc = new T.Mesh(new T.CylinderGeometry(0.68, 0.68, 0.025, 32), mat(0x1d807f, 0x08a9a8))
  hostAnchor.add(hostDisc)
  const hostRing = new T.Mesh(new T.TorusGeometry(0.73, 0.026, 6, 32), mat(0xf9ba5b, 0xf9ba5b))
  hostRing.rotation.x = Math.PI / 2
  hostAnchor.add(hostRing)

  for (let i = 0; i < 5; i++) {
    const step = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.018, 12), mat(i % 2 ? 0x4c6990 : 0x5c8293))
    step.name = `panggung-floor-mark-${i}`
    step.position.set(-0.7 + i * 0.42, -0.008, 1.35)
    root.add(step)
  }

  const screen = new T.Group()
  screen.name = 'panggung-question-screen'
  screen.position.set(0.9, 2.15, -0.42)
  root.add(screen)
  addBox(screen, 'screen-body', 0x1b2948, [0, 0, 0], [1.72, 1.25, 0.1])
  addBox(screen, 'screen-inset', 0x101b32, [0, 0, 0.06], [1.57, 1.09, 0.02])
  addBox(screen, 'screen-top', 0x23bdb8, [0, 0.66, 0.03], [1.8, 0.055, 0.08], 0x23bdb8)
  addBox(screen, 'screen-bottom', 0xe5a952, [0, -0.66, 0.03], [1.8, 0.045, 0.08], 0xe5a952)
  addBox(screen, 'screen-side-left', 0x23bdb8, [-0.89, 0, 0.03], [0.055, 1.27, 0.08], 0x23bdb8)
  addBox(screen, 'screen-side-right', 0x23bdb8, [0.89, 0, 0.03], [0.055, 1.27, 0.08], 0x23bdb8)
  const screenHalo = new T.Mesh(new T.TorusGeometry(0.11, 0.027, 6, 20), mat(0xf0b75d, 0xf0b75d))
  screenHalo.name = 'panggung-screen-halo'
  screenHalo.position.set(0, 0.37, 0.105)
  screen.add(screenHalo)

  const arch = new T.Mesh(new T.TorusGeometry(2.2, 0.045, 8, 60), mat(0x227d8e, 0x227d8e))
  arch.name = 'panggung-arch'
  arch.position.set(0, 2.2, -2.2)
  arch.scale.set(1.12, 0.93, 1)
  root.add(arch)
  const archInner = new T.Mesh(new T.TorusGeometry(1.85, 0.022, 6, 60), mat(0x9c5eb1, 0x9c5eb1))
  archInner.position.set(0, 2.2, -2.15)
  archInner.scale.set(1.1, 0.95, 1)
  root.add(archInner)

  const ambientOrb = new T.Mesh(new T.IcosahedronGeometry(0.11, 1), mat(0xffc46e, 0xffc46e))
  ambientOrb.name = 'panggung-ambient-orb'
  root.add(ambientOrb)
  const ambientOrb2 = new T.Mesh(new T.IcosahedronGeometry(0.075, 1), mat(0x5adbd0, 0x5adbd0))
  ambientOrb2.name = 'panggung-ambient-orb-2'
  root.add(ambientOrb2)

  const keyLight = new T.PointLight(0xffc98c, 25, 10)
  keyLight.name = 'panggung-key-light'
  keyLight.position.set(-1.8, 3.8, 2.5)
  root.add(keyLight)
  const rimLight = new T.PointLight(0x68d5e0, 13, 9)
  rimLight.position.set(2.2, 3.5, -0.2)
  root.add(rimLight)

  function update(elapsedSec: number) {
    const t = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0
    const phase = Math.floor(t / 40) % 3
    keyLight.color.setHex([0xffc98c, 0x9bd7ff, 0xd4a5ff][phase])
    rimLight.color.setHex([0x68d5e0, 0xe5ad78, 0x61cec0][phase])
    ambientOrb.position.set(-2.15 + Math.sin(t * 0.32) * 0.18,
      2.0 + Math.sin(t * 1.6) * 0.2, 0.6)
    ambientOrb2.position.set(2.1 + Math.sin(t * 0.45) * 0.22,
      1.65 + Math.cos(t * 1.2) * 0.18, -0.2)
    ambientOrb.rotation.y = t * 0.65
    ambientOrb2.rotation.y = -t * 0.45
    screen.position.y = 2.15 + Math.sin(t * 0.85) * 0.025
    arch.rotation.z = Math.sin(t * 0.22) * 0.018
    rim.rotation.z = t * 0.025
  }

  function dispose() {
    root.traverse(node => {
      if (!(node instanceof T.Mesh)) return
      node.geometry.dispose()
      const mats = Array.isArray(node.material) ? node.material : [node.material]
      for (const material of mats) material.dispose()
    })
    root.removeFromParent()
  }

  update(0)
  return {root, hostAnchor, screen, ambientOrb, keyLight, update, dispose}
}
