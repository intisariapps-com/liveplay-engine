import * as T from 'three'
import {meal} from './art.ts'
import {tables} from './layout.ts'

export type TableSnapshot = {bowls:number, spilled:boolean}
const grumbles = [
  'Waduh, bersih semua kok! Siapa nih yang jail?!',
  'Mejanya kinclong semua! Jangan iseng ketik BERSIH!',
  'Capek-capek dicek, nggak ada mangkuk sama sekali!'
]

export function createTableStacks(scene: T.Scene, stage: HTMLElement) {
  const baseBowl = meal()
  const groups = tables.map(([x, z]) => {
    const group = new T.Group()
    const items: T.Object3D[] = []
    for (let i = 0; i < 15; i++) {
      const m = baseBowl.clone()
      m.visible = false
      group.add(m)
      items.push(m)
    }
    group.position.set(x, 1, z - .18)
    scene.add(group)
    return {group, items}
  })

  const alert = document.createElement('div')
  alert.className = 'table-alert'
  let wasInspect = false
  let grumbleIdx = 0

  return {
    baseBowl,
    update(state?: TableSnapshot[], inspecting = false) {
      let anySpilled = false
      groups.forEach(({items}, idx) => {
        const t = state?.[idx]
        const count = Math.min(items.length, t?.bowls ?? 0)
        const spilled = !!t?.spilled
        if (spilled) anySpilled = true
        items.forEach((m, k) => {
          m.visible = k < count
          if (!m.visible) return
          if (spilled && k >= Math.max(0, count - 3)) {
            const side = k % 2 ? 1 : -1
            m.position.set(side * (.35 + (k % 3) * .12), -.92, .45 + (k % 2) * .25)
            m.rotation.set(.7 * side, k * 1.1, .9 * side)
          } else {
            m.position.set(((k % 3) - 1) * .02, k * .11, 0)
            m.rotation.set(0, k * .4, 0)
          }
        })
      })
      if (inspecting && !wasInspect) grumbleIdx = (grumbleIdx + 1) % grumbles.length
      wasInspect = inspecting
      if (anySpilled) {
        alert.className = 'table-alert'
        alert.textContent = 'Meja penuh mangkuk! Ketik BERSIH!'
        if (!alert.isConnected) stage.append(alert)
      } else if (inspecting) {
        alert.className = 'table-alert inspect'
        alert.textContent = grumbles[grumbleIdx]
        if (!alert.isConnected) stage.append(alert)
      } else if (alert.isConnected) {
        alert.remove()
      }
    }
  }
}
