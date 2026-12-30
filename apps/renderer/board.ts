import * as T from 'three'
import type {Snapshot} from '../../packages/client/index.ts'

export type BoardTone = 'normal' | 'thanks' | 'warn' | 'spilled'
export type BoardMessage = {tone: BoardTone; title: string; sub: string}
export type LedMessage = {text: string; accent: string}

function cleanShort(raw: string | undefined, max = 16): string {
  const clean = (raw ?? '').replace(/\s+/g, ' ').trim()
  if (!clean) return ''
  return clean.length > max ? clean.slice(0, max - 1) + '…' : clean
}

export function resolveBoardMessage(snapshot: Snapshot, inspecting: boolean): BoardMessage {
  const state = snapshot.state
  const title = 'WARUNG BAKSO'
  const sub = 'NUSANTARA'
  if (state?.tables?.some(t => t.spilled)) return {tone: 'spilled', title, sub}
  if (inspecting || state?.reminder) return {tone: 'warn', title, sub}
  if (state?.thanks) return {tone: 'thanks', title, sub}
  return {tone: 'normal', title, sub}
}

export function resolveLedText(snapshot: Snapshot, inspecting: boolean): LedMessage {
  const state = snapshot.state
  if (state?.liveSession?.phase === 'closed') {
    return {text: '🌙 WARUNG TUTUP · SAMPAI JUMPA BESOK! 🌙', accent: '#fca5a5'}
  }
  if (state?.liveSession?.phase === 'closing') {
    return {text: `🔔 TUTUP DALAM ${state.liveSession.remainingSec} DETIK · TERIMA KASIH! 🔔`, accent: '#fde047'}
  }
  if (state?.thanks?.kind === 'GIFT') {
    const user = cleanShort(state.thanks.username, 14).toUpperCase() || 'PENONTON'
    const label = cleanShort(state.thanks.giftName, 18).toUpperCase() || cleanShort(state.giftScene?.key, 18).toUpperCase() || 'GIFT'
    return {text: `★ @${user} · ${label} ★`, accent: '#fde047'}
  }
  if (state?.giftScene) {
    const label = cleanShort(state.giftScene.key, 18).toUpperCase() || 'GIFT'
    return {text: `★ GIFT AKTIF · ${label} ★`, accent: '#fde047'}
  }
  if (state?.tables?.some(t => t.spilled)) {
    return {text: '⚠ MEJA PENUH · KETIK BERSIH ⚠', accent: '#fca5a5'}
  }
  if (state?.reminder) {
    const user = cleanShort(state.reminder.username, 14).toUpperCase() || 'TAMU'
    return {text: `★ ${user} · YUK SELESAIKAN ★`, accent: '#fcd34d'}
  }
  if (inspecting) {
    return {text: '★ KOKI CEK MEJA WARUNG ★', accent: '#fcd34d'}
  }
  return {text: '★ WARUNG BAKSO NUSANTARA · KETIK BAKSO ★', accent: '#fde047'}
}

const PALETTE: Record<BoardTone, {bg: string; border: string; title: string; sub: string}> = {
  normal: {bg: '#0c5c46', border: '#facc15', title: '#fffbe8', sub: '#fde047'},
  thanks: {bg: '#0f4c43', border: '#facc15', title: '#fffbe8', sub: '#fde047'},
  warn: {bg: '#b45309', border: '#fde68a', title: '#fffbeb', sub: '#fef3c7'},
  spilled: {bg: '#991b1b', border: '#fecaca', title: '#ffffff', sub: '#fee2e2'}
}

export function createSignBoard(scene: T.Scene) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  const material = new T.MeshBasicMaterial({map: texture, transparent: true})
  const geometry = new T.PlaneGeometry(5.85, 1.48)
  const mesh = new T.Mesh(geometry, material)
  mesh.name = 'sign-main-board'
  mesh.position.set(0, 5.42, -2.26)
  // Papan nama 3D atap disembunyikan karena identitas warung kini tampil utuh di .mb-brand atas Buku Menu
  mesh.visible = false
  scene.add(mesh)

  // Papan LED 3D hitam-kuning tepat di bawah kanopi merah-putih (Phase 3)
  const ledCanvas = document.createElement('canvas')
  ledCanvas.width = 1024
  ledCanvas.height = 96
  const ledCtx = ledCanvas.getContext('2d')!
  const ledTexture = new T.CanvasTexture(ledCanvas)
  ledTexture.colorSpace = T.SRGBColorSpace
  const ledMaterial = new T.MeshBasicMaterial({map: ledTexture, transparent: true})
  const ledGeometry = new T.PlaneGeometry(5.6, 0.44)
  const ledMesh = new T.Mesh(ledGeometry, ledMaterial)
  ledMesh.name = 'sign-led-bar'
  ledMesh.position.set(0, 3.55, -1.26)
  scene.add(ledMesh)

  let lastKey = ''
  let lastLedKey = ''

  function draw(msg: BoardMessage) {
    const key = `${msg.tone}|${msg.title}|${msg.sub}`
    if (key === lastKey) return
    lastKey = key
    const p = PALETTE[msg.tone]
    ctx.clearRect(0, 0, 1024, 256)
    ctx.fillStyle = p.bg
    ctx.fillRect(16, 16, 992, 224)
    ctx.strokeStyle = p.border
    ctx.lineWidth = 14
    ctx.strokeRect(16, 16, 992, 224)
    ctx.textAlign = 'center'
    ctx.fillStyle = p.title
    ctx.font = '1000 104px sans-serif'
    ctx.fillText(msg.title, 512, 126, 950)
    ctx.fillStyle = p.sub
    ctx.font = 'bold 84px sans-serif'
    ctx.fillText(msg.sub, 512, 212, 950)
    texture.needsUpdate = true
  }

  function drawLed(msg: LedMessage) {
    const key = `${msg.accent}|${msg.text}`
    if (key === lastLedKey) return
    lastLedKey = key
    ledCtx.clearRect(0, 0, 1024, 96)
    ledCtx.fillStyle = '#0c1317'
    ledCtx.fillRect(6, 6, 1012, 84)
    ledCtx.strokeStyle = '#f59e0b'
    ledCtx.lineWidth = 6
    ledCtx.strokeRect(6, 6, 1012, 84)
    ledCtx.textAlign = 'center'
    ledCtx.textBaseline = 'middle'
    ledCtx.fillStyle = msg.accent
    ledCtx.font = '900 44px monospace'
    ledCtx.fillText(msg.text, 512, 50, 960)
    ledTexture.needsUpdate = true
  }

  draw({tone: 'normal', title: 'WARUNG BAKSO', sub: 'NUSANTARA'})
  drawLed({text: '★ WARUNG BAKSO NUSANTARA · KETIK BAKSO ★', accent: '#fde047'})

  return {
    update(snapshot: Snapshot, inspecting = false) {
      draw(resolveBoardMessage(snapshot, inspecting))
      drawLed(resolveLedText(snapshot, inspecting))
    },
    dispose() {
      scene.remove(mesh, ledMesh)
      geometry.dispose()
      material.dispose()
      texture.dispose()
      ledGeometry.dispose()
      ledMaterial.dispose()
      ledTexture.dispose()
    }
  }
}
