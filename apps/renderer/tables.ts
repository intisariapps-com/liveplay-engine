import * as T from 'three'
import {meal} from './art.ts'
import {tables} from './layout.ts'

export type TableSnapshot = {bowls:number, spilled:boolean}

export function createTableStacks(scene: T.Scene, _stage: HTMLElement) {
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
    group.position.set(x - Math.sign(x) * .34, 1, z + .26)
    scene.add(group)
    return {group, items}
  })

  return {
    baseBowl,
    update(state?: TableSnapshot[]) {
      groups.forEach(({items}, idx) => {
        const t = state?.[idx]
        const count = Math.min(items.length, t?.bowls ?? 0)
        const spilled = !!t?.spilled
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
    }
  }
}
