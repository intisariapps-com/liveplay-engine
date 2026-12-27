import * as T from 'three'
import {SAFE_ZONES, projectHologramAnchor} from './safe-zone.ts'

export type HologramInput = {
  eventId: string
  key: string
  kind: 'flower' | 'coffee' | 'party' | 'rain'
  username?: string
}

export type HologramAccent = {bg: string; border: string; glow: string; title: string}

const ACCENT: Record<string, HologramAccent> = {
  lightning: {bg: 'rgba(30,27,75,0.92)', border: '#facc15', glow: '#fef08a', title: '⚡ BADAI PETIR!'},
  snow: {bg: 'rgba(12,74,110,0.92)', border: '#7dd3fc', glow: '#ffffff', title: '❄️ BADAI SALJU!'},
  nightparty: {bg: 'rgba(88,28,135,0.92)', border: '#f472b6', glow: '#fde047', title: '🌙 MALAM LAMPION'},
  tornado: {bg: 'rgba(120,53,15,0.92)', border: '#fbbf24', glow: '#fef08a', title: '🌪️ TOPAN BAKSO!'},
  chili: {bg: 'rgba(127,29,29,0.92)', border: '#f87171', glow: '#fde047', title: '🌶️ BAKSO MERCON!'},
  giantbakso: {bg: 'rgba(113,63,18,0.92)', border: '#fb923c', glow: '#fef08a', title: '🏀 BAKSO RAKSASA!'},
  antigrav: {bg: 'rgba(15,23,42,0.92)', border: '#38bdf8', glow: '#a5f3fc', title: '🛸 ANTI-GRAVITASI!'},
  corgi: {bg: 'rgba(124,45,18,0.92)', border: '#fb923c', glow: '#fed7aa', title: '🐶 MALING BAKSO!'},
  rose: {bg: 'rgba(136,19,55,0.92)', border: '#fb7185', glow: '#fda4af', title: '🌹 HUJAN MAWAR'},
  coffee: {bg: 'rgba(69,26,3,0.92)', border: '#fbbf24', glow: '#fde68a', title: '☕ TURBO KOPI 2×'},
  drone: {bg: 'rgba(12,74,110,0.92)', border: '#38bdf8', glow: '#7dd3fc', title: '🎥 SUTRADARA 360°'},
  moneygun: {bg: 'rgba(6,78,59,0.92)', border: '#facc15', glow: '#fef08a', title: '💵 SULTAN MONEY GUN'},
  galaxy: {bg: 'rgba(49,16,105,0.94)', border: '#e879f9', glow: '#fef08a', title: '🌌 SULTAN GALAXY'}
}

export function getHologramAccent(key: string): HologramAccent {
  return ACCENT[key] ?? {
    bg: 'rgba(13,61,54,0.9)',
    border: '#2dd4bf',
    glow: '#fde047',
    title: '🎁 TERIMA KASIH'
  }
}

function makeTextTexture(
  line1: string,
  line2: string,
  bg: string,
  border: string,
  flash: boolean,
  width = 512,
  height = 148
): T.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = bg
  ctx.strokeStyle = flash ? '#ffffff' : border
  ctx.lineWidth = flash ? 9 : 6
  const r = 26
  ctx.beginPath()
  ctx.roundRect?.(10, 10, width - 20, height - 20, r)
  if (!ctx.roundRect) ctx.rect(10, 10, width - 20, height - 20)
  ctx.fill()
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (line2) {
    ctx.fillStyle = flash ? '#fef08a' : border
    ctx.font = '900 28px system-ui, sans-serif'
    ctx.fillText(line1, width / 2, height * 0.34, width - 48)
    ctx.fillStyle = '#ffffff'
    ctx.font = '950 44px system-ui, sans-serif'
    ctx.fillText(flash ? `✦ ${line2} ✦` : line2, width / 2, height * 0.7, width - 44)
  } else {
    ctx.fillStyle = flash ? '#fef08a' : '#ffffff'
    ctx.font = '950 40px system-ui, sans-serif'
    ctx.fillText(flash ? `✦ ${line1} ✦` : line1, width / 2, height * 0.52, width - 36)
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

/**
 * Hologram Username 3D `THREE.Sprite` di langit terbuka (Blueprint V3 Bagian 3):
 * selalu menghadap kamera walau sedang Orbit 360° dengan animasi kedip neon 2-fase.
 */
export function createHologramSky(scene: T.Scene) {
  const material = new T.SpriteMaterial({transparent: true, opacity: 0.96, depthTest: false})
  const sprite = new T.Sprite(material)
  sprite.name = 'hologram-sky'
  sprite.position.set(0, 7.65, -1.5)
  sprite.scale.set(5.4, 1.55, 1)
  sprite.visible = false
  scene.add(sprite)

  let texNormal: T.CanvasTexture | null = null
  let texFlash: T.CanvasTexture | null = null
  let activeKey = ''
  let activeId = ''
  let isGalaxy = false

  function clearTextures() {
    texNormal?.dispose()
    texFlash?.dispose()
    texNormal = null
    texFlash = null
    material.map = null
  }

  function update(input: HologramInput | null | undefined) {
    if (!input?.eventId) {
      sprite.visible = false
      activeId = ''
      activeKey = ''
      return
    }
    sprite.visible = true
    isGalaxy = input.key === 'galaxy'
    const nextId = `${input.eventId}|${input.key}|${input.username ?? ''}`
    if (nextId === activeId) return
    activeId = nextId
    activeKey = input.key
    clearTextures()

    const theme = getHologramAccent(input.key)
    const cleanUser = (input.username ?? 'PENONTON').replace(/\s+/g, ' ').trim().slice(0, 16)
    const label = `@${cleanUser}`
    texNormal = makeTextTexture(theme.title, label, theme.bg, theme.border, false)
    texFlash = makeTextTexture(theme.title, label, theme.bg, theme.glow, true)
    material.map = texNormal
    material.needsUpdate = true
    sprite.renderOrder = 25
    sprite.scale.set(isGalaxy ? 5.6 : 4.5, isGalaxy ? 1.45 : 1.2, 1)
  }

  function step(time: number, camera?: T.PerspectiveCamera) {
    if (!sprite.visible) return
    const flashOn = Math.floor(time / 0.28) % 2 === 1
    const desired = flashOn ? texFlash : texNormal
    if (desired && material.map !== desired) {
      material.map = desired
      material.needsUpdate = true
    }
    const pulse = 1 + (isGalaxy ? 0.05 : 0.032) * Math.sin(time * 5.2)
    if (camera) {
      // Camera-Locked Unproject (S18): Hologram SELALU mendarat di Zona Emas 34.5% di SEMUA 13 kamera gift!
      const anchor = projectHologramAnchor(camera, {
        targetTopPct: SAFE_ZONES.hologramCenterPct,
        distance: 14,
        bobPct: Math.sin(time * 2.8) * 0.65,
        scaleMultiplier: (isGalaxy ? 1.08 : 0.96) * pulse
      })
      sprite.position.copy(anchor.position)
      sprite.scale.set(anchor.worldWidth, anchor.worldHeight, 1)
    } else {
      sprite.scale.set((isGalaxy ? 5.6 : 4.5) * pulse, (isGalaxy ? 1.45 : 1.2) * pulse, 1)
      sprite.position.y = (isGalaxy ? 7.05 : 6.75) + Math.sin(time * 2.8) * 0.12
    }
  }

  function dispose() {
    scene.remove(sprite)
    clearTextures()
    material.dispose()
  }

  return {sprite, update, step, dispose, activeKey: () => activeKey}
}

/** 2 Lampu Sorot Panggung Volumetrik menyapu warung saat Drone, Money Gun, Galaxy & FEVER 2×. */
export function createStageSpotlights(scene: T.Scene) {
  const group = new T.Group()
  group.name = 'stage-spotlights'
  const coneGeo = new T.ConeGeometry(1.85, 11.4, 16, 1, true)
  coneGeo.translate(0, -5.7, 0)
  const leftMat = new T.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.17,
    side: T.DoubleSide,
    depthWrite: false
  })
  const rightMat = new T.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.17,
    side: T.DoubleSide,
    depthWrite: false
  })
  const leftBeam = new T.Mesh(coneGeo, leftMat)
  leftBeam.position.set(-4.3, 8.8, -1.6)
  const rightBeam = new T.Mesh(coneGeo, rightMat)
  rightBeam.position.set(4.3, 8.8, -1.6)
  group.add(leftBeam, rightBeam)
  group.visible = false
  scene.add(group)

  function update(active: boolean, feverMode = false) {
    group.visible = active
    if (feverMode) {
      leftMat.color.setHex(0xfacc15)
      rightMat.color.setHex(0xf97316)
    } else {
      leftMat.color.setHex(0xfde047)
      rightMat.color.setHex(0x38bdf8)
    }
  }

  function step(time: number) {
    if (!group.visible) return
    leftBeam.rotation.z = 0.34 + Math.sin(time * 2.1) * 0.32
    leftBeam.rotation.x = 0.12 + Math.cos(time * 1.4) * 0.1
    rightBeam.rotation.z = -0.34 - Math.sin(time * 2.1 + 0.6) * 0.32
    rightBeam.rotation.x = 0.12 + Math.sin(time * 1.5) * 0.1
    const op = 0.14 + 0.06 * Math.abs(Math.sin(time * 3.8))
    leftMat.opacity = op
    rightMat.opacity = op
  }

  function dispose() {
    scene.remove(group)
    coneGeo.dispose()
    leftMat.dispose()
    rightMat.dispose()
  }

  return {group, update, step, dispose}
}

/** Sprite badge berkedip 2-fase menempel di atas karakter 3D (mis. `🐶 MALING BAKSO!`). */
export function createFloatingBadgeSprite(text: string) {
  const texA = makeTextTexture(text, '', 'rgba(153,27,27,0.92)', '#fde047', false, 448, 96)
  const texB = makeTextTexture(text, '', 'rgba(180,83,9,0.95)', '#ffffff', true, 448, 96)
  const mat = new T.SpriteMaterial({map: texA, transparent: true, depthTest: false})
  const sprite = new T.Sprite(mat)
  sprite.name = 'floating-badge-sprite'
  sprite.scale.set(2.35, 0.56, 1)

  function step(time: number) {
    const flash = Math.floor(time / 0.24) % 2 === 1
    const desired = flash ? texB : texA
    if (desired && mat.map !== desired) {
      mat.map = desired
      mat.needsUpdate = true
    }
    const pulse = 1 + 0.06 * Math.sin(time * 9)
    sprite.scale.set(2.35 * pulse, 0.56 * pulse, 1)
  }

  function dispose() {
    texA?.dispose()
    texB?.dispose()
    mat.dispose()
  }

  return {sprite, step, dispose}
}

/** Mahkota emas 3D ringan untuk avatar pelanggan peringkat #1 (`👑 Sultan Bakso`). */
export function createCrownMesh(): T.Group {
  const g = new T.Group()
  g.name = 'vip-crown-3d'
  const goldMat = new T.MeshLambertMaterial({color: 0xfacc15, emissive: 0x713f12, emissiveIntensity: 0.25})
  const gemMat = new T.MeshBasicMaterial({color: 0xfef08a})
  const band = new T.Mesh(new T.CylinderGeometry(0.24, 0.2, 0.14, 8), goldMat)
  g.add(band)
  const spikeGeo = new T.ConeGeometry(0.06, 0.14, 4)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2
    const spike = new T.Mesh(spikeGeo, goldMat)
    spike.position.set(Math.cos(a) * 0.18, 0.12, Math.sin(a) * 0.18)
    g.add(spike)
  }
  const gem = new T.Mesh(new T.OctahedronGeometry(0.075, 0), gemMat)
  gem.position.set(0, 0.16, 0)
  g.add(gem)
  g.position.set(0, 1.88, 0)
  return g
}
