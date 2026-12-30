import * as T from 'three'
import {longTableUnit,meal} from './art.ts'
import {longTableCenters,tables} from './layout.ts'

export type TableSnapshot = {bowls:number, spilled:boolean}

export function createTableFurniture(scene: T.Scene) {
  const baseTable = longTableUnit()
  const units = longTableCenters.map(([x, z], idx) => {
    const mesh = idx === 0 ? baseTable : baseTable.clone()
    mesh.name = `table-furniture-${idx}`
    mesh.position.set(x, 0, z)
    scene.add(mesh)
    return mesh
  })
  return {
    baseTable,
    stepAntiGrav(active: boolean, time: number, dt = 0.05) {
      const alpha = Math.min(1, Math.max(0.08, dt * 5))
      units.forEach((mesh, idx) => {
        const targetY = active ? 1.15 + Math.sin(time * 2.3 + idx * 1.4) * 0.34 : 0
        const targetRotX = active ? Math.sin(time * 1.5 + idx) * 0.14 : 0
        const targetRotY = active ? Math.sin(time * 1.1 + idx * 0.9) * 0.45 : 0
        const targetRotZ = active ? Math.cos(time * 1.7 + idx) * 0.12 : 0
        mesh.position.y = T.MathUtils.lerp(mesh.position.y, targetY, alpha)
        mesh.rotation.x = T.MathUtils.lerp(mesh.rotation.x, targetRotX, alpha)
        mesh.rotation.y = T.MathUtils.lerp(mesh.rotation.y, targetRotY, alpha)
        mesh.rotation.z = T.MathUtils.lerp(mesh.rotation.z, targetRotZ, alpha)
      })
    }
  }
}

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
    },
    stepAntiGrav(active: boolean, time: number, dt = 0.05) {
      const alpha = Math.min(1, Math.max(0.08, dt * 5))
      groups.forEach(({group}, idx) => {
        const targetY = active ? 2.15 + Math.sin(time * 2.3 + idx * 1.4) * 0.34 : 1
        group.position.y = T.MathUtils.lerp(group.position.y, targetY, alpha)
      })
    }
  }
}
