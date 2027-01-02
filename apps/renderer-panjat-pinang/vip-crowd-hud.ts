import * as T from 'three'
import type {PanjatVipBubble} from '../../packages/client/panjat-pinang.ts'
import type {VipCrowdAnchor} from './arena.ts'

type VipSlotDom = {
  root: HTMLDivElement
  bubble: HTMLDivElement
  badge: HTMLDivElement
}

const MAX_VIP_SLOTS = 4

/**
 * Overlay Proyeksi 3D -> 2D untuk Karakter VIP di Bundaran Bersorak:
 * - Menampilkan label permanen `👑 VIP #N · @Username` di atas kepala karakter VIP antrean.
 * - Menampilkan gelembung komentar live (`💬 <pesan>`) tepat di atas karakter VIP setiap dia berkomentar.
 */
export function createPanjatVipCrowdHud(stage: HTMLElement) {
  const layer = document.createElement('div')
  layer.className = 'pp-vip-crowd-layer'
  stage.append(layer)

  const slots: VipSlotDom[] = Array.from({length: MAX_VIP_SLOTS}, () => {
    const root = document.createElement('div')
    root.className = 'pp-vip-anchor'
    root.hidden = true

    const bubble = document.createElement('div')
    bubble.className = 'pp-vip-bubble'
    bubble.hidden = true

    const badge = document.createElement('div')
    badge.className = 'pp-vip-tag'

    root.append(bubble, badge)
    layer.append(root)
    return {root, bubble, badge}
  })

  const projected = new T.Vector3()
  const lastBubbleIds = new Array<string>(MAX_VIP_SLOTS).fill('')

  function step(
    anchors: readonly VipCrowdAnchor[],
    camera: T.Camera,
    bubbles: readonly PanjatVipBubble[] | undefined
  ) {
    const bubbleByUser = new Map<string, PanjatVipBubble>()
    if (bubbles) {
      for (const b of bubbles) bubbleByUser.set(b.userId, b)
    }

    for (let i = 0; i < MAX_VIP_SLOTS; i++) {
      const dom = slots[i]
      const anchor = anchors[i]
      if (!anchor) {
        if (!dom.root.hidden) dom.root.hidden = true
        lastBubbleIds[i] = ''
        continue
      }

      projected.copy(anchor.headWorldPos).project(camera)
      if (projected.z < -1 || projected.z > 1) {
        if (!dom.root.hidden) dom.root.hidden = true
        continue
      }

      const rawX = (projected.x * 0.5 + 0.5) * 100
      const rawY = (-projected.y * 0.5 + 0.5) * 100
      const xPct = Math.max(15, Math.min(85, rawX))
      const yPct = Math.max(18, Math.min(82, rawY))

      dom.root.hidden = false
      dom.root.style.left = `${xPct.toFixed(1)}%`
      dom.root.style.top = `${yPct.toFixed(1)}%`
      const shortName = anchor.username.length > 14 ? `${anchor.username.slice(0, 13)}…` : anchor.username
      const repTag = anchor.rank === 1 ? '👑 VIP #1' : `⭐ VIP #${anchor.rank}`
      const nextLabel = `${repTag} @${shortName}`
      if (dom.badge.textContent !== nextLabel) dom.badge.textContent = nextLabel

      const activeBubble = bubbleByUser.get(anchor.userId)
      if (activeBubble) {
        dom.bubble.hidden = false
        if (lastBubbleIds[i] !== activeBubble.id) {
          lastBubbleIds[i] = activeBubble.id
          dom.bubble.textContent = `💬 ${activeBubble.text}`
          dom.bubble.classList.remove('is-pop')
          void dom.bubble.offsetWidth
          dom.bubble.classList.add('is-pop')
        }
      } else {
        if (!dom.bubble.hidden) dom.bubble.hidden = true
        lastBubbleIds[i] = ''
      }
    }
  }

  function dispose() {
    layer.remove()
  }

  return {step, dispose}
}
