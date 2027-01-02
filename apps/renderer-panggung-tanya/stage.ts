import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {createIndonesiaMapTexture, createWoodMaterial, createWoodTexture} from './materials.ts'
import {pickAutoCamAngle} from '../../packages/game-sdk/anti-static.ts'

export type PanggungShot = 'wide' | 'host' | 'question'
export type PanggungCameraPose = {mode: PanggungShot; position: [number, number, number]; lookAt: [number, number, number]}
const SHOTS = {
  wide: {position: [0.05, 1.95, 7.6], lookAt: [0.05, 1.55, -0.15]},
  host: {position: [-0.22, 1.98, 7.15], lookAt: [-0.08, 1.62, -0.12]},
  question: {position: [0.28, 2.02, 7.45], lookAt: [0.12, 1.68, -0.18]}
} satisfies Record<PanggungShot, Omit<PanggungCameraPose, 'mode'>>

export function getPanggungCameraPose(t: number): PanggungCameraPose {
  const mode = pickAutoCamAngle(Number.isFinite(t) ? t : 0, ['wide', 'host', 'question'] as const, 14)
  return {mode, ...SHOTS[mode]}
}

/** Studio Kelas Nusantara Modern: panel kisi kayu jati + LED hangat, papan tulis hijau klasik, jam dinding, peta Indonesia, dan podium jati-kuningan. */
export function createPanggungStage(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'panggung-tanya-stage'
  scene.add(root)

  const woodTex = createWoodTexture()
  const mapTex = createIndonesiaMapTexture()

  const teakDark = createWoodMaterial(0x6e4326, woodTex)
  const teakWarm = createWoodMaterial(0x9b6236, woodTex)
  const teakLight = createWoodMaterial(0xb97c46, woodTex)
  const wallMat = new T.MeshStandardMaterial({color: 0x1a2c38, roughness: 0.72, metalness: 0.06})
  const wainscotMat = new T.MeshStandardMaterial({color: 0x152530, roughness: 0.65, metalness: 0.08})
  const floorMat = new T.MeshStandardMaterial({color: 0x261f1d, map: woodTex, bumpMap: woodTex, bumpScale: 0.008, roughness: 0.38, metalness: 0.08})
  const boardGreen = new T.MeshStandardMaterial({color: 0x193f32, roughness: 0.78, metalness: 0.04})
  const brassGlow = new T.MeshStandardMaterial({color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 1.25, roughness: 0.28, metalness: 0.4})
  const warmLed = new T.MeshStandardMaterial({color: 0xffd080, emissive: 0xf59e0b, emissiveIntensity: 1.45, roughness: 0.25})
  const creamDial = new T.MeshStandardMaterial({color: 0xf7efe0, roughness: 0.45})
  const darkHand = new T.MeshStandardMaterial({color: 0x1b2430, roughness: 0.4})
  const redHand = new T.MeshStandardMaterial({color: 0xd9483b, roughness: 0.4})
  const mapMat = new T.MeshStandardMaterial({color: 0xffffff, map: mapTex, roughness: 0.52})
  const terracotta = new T.MeshStandardMaterial({color: 0xb86240, roughness: 0.74})
  const leafDark = new T.MeshStandardMaterial({color: 0x2d6a4f, roughness: 0.68})
  const leafLight = new T.MeshStandardMaterial({color: 0x40916c, roughness: 0.65})
  const podiumTopMat = new T.MeshStandardMaterial({color: 0x243340, roughness: 0.42, metalness: 0.14})

  // Lantai kayu hangat gelap & dinding studio kelas bertingkat.
  const floor = new T.Mesh(new T.CylinderGeometry(8.5, 8.5, 0.2, 48), floorMat)
  floor.name = 'studio-floor'
  floor.position.set(0, -0.22, 0)
  floor.receiveShadow = true
  root.add(floor)

  const backWall = new T.Mesh(new T.BoxGeometry(14, 9, 0.3), wallMat)
  backWall.name = 'studio-back-wall'
  backWall.position.set(0, 3.6, -2.6)
  backWall.receiveShadow = true
  root.add(backWall)

  // Wainscot bawah + lis kayu jati horizontal pemisah dinding.
  const lowerWall = new T.Mesh(new T.BoxGeometry(14, 1.45, 0.34), wainscotMat)
  lowerWall.position.set(0, 0.6, -2.56)
  lowerWall.receiveShadow = true
  root.add(lowerWall)
  const dadoRail = new T.Mesh(new RoundedBoxGeometry(14, 0.1, 0.14, 2, 0.025), teakWarm)
  dadoRail.position.set(0, 1.34, -2.42)
  root.add(dadoRail)

  // Panel kisi kayu jati vertikal (wood slats) di kiri & kanan + garis LED amber hangat.
  for (const side of [-1, 1] as const) {
    const baseX = side * 2.15
    for (let i = 0; i < 6; i++) {
      const slat = new T.Mesh(new T.BoxGeometry(0.11, 3.9, 0.1), i % 2 ? teakWarm : teakDark)
      slat.position.set(baseX + side * (i - 2.5) * 0.22, 3.1, -2.4)
      slat.castShadow = true
      slat.receiveShadow = true
      root.add(slat)
    }
    const ledStrip = new T.Mesh(new RoundedBoxGeometry(0.055, 3.5, 0.05, 2, 0.02), warmLed)
    ledStrip.position.set(side * 1.42, 3.1, -2.42)
    root.add(ledStrip)
  }

  // Bingkai Peta Nusantara di dinding tengah-atas (ciri khas ruang kelas Indonesia).
  const mapGroup = new T.Group()
  mapGroup.name = 'indonesia-map-frame'
  mapGroup.position.set(0.68, 3.42, -2.35)
  root.add(mapGroup)
  const mapFrame = new T.Mesh(new RoundedBoxGeometry(1.78, 0.86, 0.09, 2, 0.025), teakWarm)
  mapFrame.castShadow = true
  mapGroup.add(mapFrame)
  const mapCanvas = new T.Mesh(new T.PlaneGeometry(1.62, 0.7), mapMat)
  mapCanvas.position.set(0, 0, 0.048)
  mapGroup.add(mapCanvas)

  // Jam Dinding Bulat Klasik di kiri atas (jarum bergerak real-time).
  const clockGroup = new T.Group()
  clockGroup.name = 'classroom-wall-clock'
  clockGroup.position.set(-0.96, 3.56, -2.34)
  root.add(clockGroup)
  const clockRim = new T.Mesh(new T.TorusGeometry(0.32, 0.042, 12, 32), teakLight)
  clockRim.castShadow = true
  clockGroup.add(clockRim)
  const clockFace = new T.Mesh(new T.CircleGeometry(0.31, 32), creamDial)
  clockFace.position.z = -0.01
  clockGroup.add(clockFace)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    const tick = new T.Mesh(new T.BoxGeometry(0.016, i % 3 === 0 ? 0.055 : 0.03, 0.01), darkHand)
    tick.position.set(Math.sin(a) * 0.24, Math.cos(a) * 0.24, 0.008)
    tick.rotation.z = -a
    clockGroup.add(tick)
  }
  const hourHand = new T.Mesh(new T.BoxGeometry(0.026, 0.14, 0.012), darkHand)
  hourHand.position.set(0, 0.05, 0.016)
  hourHand.rotation.z = 0.85
  clockGroup.add(hourHand)
  const minuteHand = new T.Mesh(new T.BoxGeometry(0.02, 0.2, 0.012), darkHand)
  minuteHand.position.set(0, 0.075, 0.02)
  clockGroup.add(minuteHand)
  const secondHand = new T.Mesh(new T.BoxGeometry(0.01, 0.23, 0.012), redHand)
  secondHand.position.set(0, 0.08, 0.024)
  clockGroup.add(secondHand)

  // Podium Bundar Kayu Jati berlis Kuningan hangat di bawah Bu Guru Nara.
  const platform = new T.Group()
  platform.name = 'panggung-platform'
  platform.position.set(-0.62, 0, 0.18)
  root.add(platform)

  const podiumBase = new T.Mesh(new T.CylinderGeometry(0.96, 1.04, 0.2, 40), teakDark)
  podiumBase.position.set(0, -0.1, 0)
  podiumBase.castShadow = true
  podiumBase.receiveShadow = true
  platform.add(podiumBase)

  const podiumTop = new T.Mesh(new T.CylinderGeometry(0.88, 0.9, 0.04, 40), podiumTopMat)
  podiumTop.position.set(0, 0.01, 0)
  podiumTop.receiveShadow = true
  platform.add(podiumTop)

  const podiumRing = new T.Mesh(new T.TorusGeometry(0.97, 0.032, 14, 48), brassGlow)
  podiumRing.rotation.x = Math.PI / 2
  podiumRing.position.set(0, -0.05, 0)
  platform.add(podiumRing)

  const hostAnchor = new T.Group()
  hostAnchor.name = 'panggung-host-anchor'
  hostAnchor.position.set(-0.62, 0.03, 0.18)
  root.add(hostAnchor)

  // Papan Tulis Hijau Klasik berbingkai Kayu Jati + rak kapur & penghapus (tetap di (0.65, 2.15, -0.42)).
  const screen = new T.Group()
  screen.name = 'panggung-question-screen'
  screen.position.set(0.65, 2.15, -0.42)
  root.add(screen)

  const board = new T.Mesh(new RoundedBoxGeometry(1.42, 1.12, 0.11, 3, 0.035), teakWarm)
  board.name = 'question-wood-frame'
  board.position.set(0, 0, -0.05)
  board.castShadow = true
  board.receiveShadow = true
  screen.add(board)

  const panel = new T.Mesh(new RoundedBoxGeometry(1.26, 0.96, 0.04, 2, 0.015), boardGreen)
  panel.name = 'question-chalkboard'
  panel.position.set(0, 0, -0.005)
  panel.receiveShadow = true
  screen.add(panel)

  // Lis kuningan halus di tepi dalam bingkai papan tulis.
  const topBrass = new T.Mesh(new RoundedBoxGeometry(0.42, 0.04, 0.04, 2, 0.012), brassGlow)
  topBrass.position.set(0, 0.54, 0.01)
  screen.add(topBrass)

  // Rak kapur kayu di bawah papan tulis + 3 kapur warna + penghapus kayu.
  const chalkTray = new T.Mesh(new RoundedBoxGeometry(1.36, 0.065, 0.14, 2, 0.018), teakLight)
  chalkTray.position.set(0, -0.57, 0.03)
  chalkTray.castShadow = true
  screen.add(chalkTray)

  const chalkColors = [0xfaf6eb, 0xf7d060, 0xe8836b]
  chalkColors.forEach((col, i) => {
    const chalk = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 0.11, 10), new T.MeshStandardMaterial({color: col, roughness: 0.9}))
    chalk.rotation.z = Math.PI / 2
    chalk.position.set(-0.36 + i * 0.14, -0.525, 0.05)
    screen.add(chalk)
  })
  const eraserWood = new T.Mesh(new RoundedBoxGeometry(0.18, 0.048, 0.068, 2, 0.012), teakDark)
  eraserWood.position.set(0.36, -0.515, 0.045)
  screen.add(eraserWood)

  screen.userData.frame = board
  screen.userData.panel = panel

  // Tanaman hias Lidah Mertua (Sansevieria) dalam pot terakota di sudut kanan belakang.
  const plantGroup = new T.Group()
  plantGroup.name = 'classroom-plant'
  plantGroup.position.set(1.58, 0, -1.35)
  root.add(plantGroup)
  const pot = new T.Mesh(new T.CylinderGeometry(0.28, 0.2, 0.44, 18), terracotta)
  pot.position.y = 0.1
  pot.castShadow = true
  pot.receiveShadow = true
  plantGroup.add(pot)
  const leaves: Array<{mesh: T.Mesh; baseZ: number}> = []
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    const h = 0.58 + (i % 3) * 0.16
    const blade = new T.Mesh(new T.ConeGeometry(0.07, h, 8), i % 2 ? leafDark : leafLight)
    blade.position.set(Math.cos(a) * 0.1, 0.32 + h * 0.42, Math.sin(a) * 0.1)
    blade.rotation.z = Math.cos(a) * 0.16
    blade.rotation.x = Math.sin(a) * 0.12
    blade.castShadow = true
    plantGroup.add(blade)
    leaves.push({mesh: blade, baseZ: blade.rotation.z})
  }

  // Partikel cahaya golden hour lembut + ambientOrb kontrak tes.
  const ambientOrb = new T.Mesh(new T.SphereGeometry(0.042, 16, 12), warmLed)
  ambientOrb.name = 'panggung-ambient-orb'
  ambientOrb.position.set(-1.55, 2.25, -0.8)
  root.add(ambientOrb)

  const motes: Array<{mesh: T.Mesh; baseX: number; baseY: number; phase: number}> = []
  for (let i = 0; i < 5; i++) {
    const m = new T.Mesh(new T.SphereGeometry(0.022 + (i % 2) * 0.01, 10, 8), warmLed)
    const bx = -1.6 + i * 0.78
    const by = 0.8 + (i % 3) * 0.9
    m.position.set(bx, by, -1.2 - (i % 2) * 0.4)
    root.add(m)
    motes.push({mesh: m, baseX: bx, baseY: by, phase: i * 1.3})
  }

  // Lampu kunci panggung bernuansa golden hour hangat.
  const keyLight = new T.PointLight(0xffd494, 11, 14)
  keyLight.position.set(-2.2, 3.8, 3.2)
  root.add(keyLight)

  const accentFill = new T.PointLight(0x52c4b8, 4.2, 11)
  accentFill.position.set(2.4, 2.2, 1.4)
  root.add(accentFill)

  function update(elapsedSec: number) {
    const t = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0
    keyLight.color.setHex([0xffd494, 0xffbe76, 0xc9deff][Math.floor(t / 40) % 3])
    brassGlow.emissiveIntensity = 1.15 + Math.sin(t * 1.8) * 0.18
    warmLed.emissiveIntensity = 1.35 + Math.sin(t * 1.5) * 0.2
    secondHand.rotation.z = -(t * Math.PI * 2) / 60
    minuteHand.rotation.z = -0.45 - (t * Math.PI * 2) / 3600
    leaves.forEach(({mesh, baseZ}, i) => {
      mesh.rotation.z = baseZ + Math.sin(t * 1.1 + i * 0.7) * 0.04
    })
    ambientOrb.position.x = -1.55 + Math.sin(t * 0.75) * 0.14
    ambientOrb.position.y = 2.25 + Math.sin(t * 1.55) * 0.16
    motes.forEach(({mesh, baseX, baseY, phase}, i) => {
      mesh.position.x = baseX + Math.sin(t * 0.55 + phase) * 0.1
      mesh.position.y = baseY + Math.sin(t * 0.95 + phase + i * 0.4) * 0.14
    })
  }

  function dispose() {
    const textures = new Set<T.Texture>()
    const materials = new Set<T.Material>()
    root.traverse(node => {
      if (node instanceof T.Mesh) {
        node.geometry.dispose()
        for (const m of Array.isArray(node.material) ? node.material : [node.material]) {
          if (m instanceof T.MeshStandardMaterial) {
            if (m.map) textures.add(m.map)
            if (m.bumpMap) textures.add(m.bumpMap)
          }
          materials.add(m)
        }
      }
    })
    for (const m of materials) m.dispose()
    for (const texture of textures) texture.dispose()
    root.removeFromParent()
  }

  update(0)
  return {root, hostAnchor, screen, ambientOrb, keyLight, update, dispose}
}
