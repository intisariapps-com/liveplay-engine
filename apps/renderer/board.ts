import * as T from 'three'
import type {Snapshot} from '../../packages/client/index.ts'

export type BoardTone = 'normal' | 'thanks' | 'warn' | 'spilled'
export type BoardMessage = {tone: BoardTone; title: string; sub: string}

export function resolveBoardMessage(snapshot: Snapshot, inspecting: boolean): BoardMessage {
  const state = snapshot.state
  const title = 'WARUNG BAKSO'
  const sub = 'N U S A N T A R A'
  if (state?.tables?.some(t => t.spilled)) return {tone: 'spilled', title, sub}
  if (inspecting || state?.reminder) return {tone: 'warn', title, sub}
  if (state?.thanks) return {tone: 'thanks', title, sub}
  return {tone: 'normal', title, sub}
}

const PALETTE: Record<BoardTone, {bg: string; border: string; title: string; sub: string}> = {
  normal: {bg: '#9f2d20', border: '#ffe899', title: '#fff8da', sub: '#ffdd71'},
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
  mesh.position.set(0, 5.42, -2.26)
  scene.add(mesh)

  let lastKey = ''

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
    ctx.font = 'bold 70px sans-serif'
    ctx.fillText(msg.sub, 512, 212, 950)
    texture.needsUpdate = true
  }

  draw({tone: 'normal', title: 'WARUNG BAKSO', sub: 'N U S A N T A R A'})

  return {
    update(snapshot: Snapshot, inspecting = false) {
      draw(resolveBoardMessage(snapshot, inspecting))
    },
    dispose() {
      scene.remove(mesh)
      geometry.dispose()
      material.dispose()
      texture.dispose()
    }
  }
}
