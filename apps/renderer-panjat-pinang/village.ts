import * as T from 'three'
import {createVillageFestival} from './village-festival.ts'
import {panjatVillageEvent} from './village-cycle.ts'

/** Low-poly scenery lives at the edge of the field, outside the player and VIP paths. */
export function createPanjatVillage(parent: T.Group, cloth: T.Texture) {
  const village = new T.Group()
  village.name = 'kampung-17-agustus'
  parent.add(village)
  const festival = createVillageFestival(village, cloth)

  const materials = new Map<number, T.MeshLambertMaterial>()
  const cube = new T.BoxGeometry(1, 1, 1)
  const sphere = new T.SphereGeometry(1, 8, 6)
  const material = (color: number) => {
    let mat = materials.get(color)
    if (!mat) {
      mat = new T.MeshLambertMaterial({color})
      materials.set(color, mat)
    }
    return mat
  }
  function mesh(
    parent: T.Group, geometry: T.BufferGeometry, color: number,
    x: number, y: number, z: number, width: number, height: number, depth: number
  ) {
    const object = new T.Mesh(geometry, material(color))
    object.position.set(x, y, z)
    object.scale.set(width, height, depth)
    parent.add(object)
    return object
  }

  const timber = 0x623921, tile = 0xa44832, red = 0xc71f30, white = 0xfff4dd
  const housePositions = [[-10, -12], [-5, -16], [4, -16], [10, -12], [-13, 4], [13, 4], [-8, 13], [8, 13]]
  housePositions.forEach(([x, z], index) => {
    const house = new T.Group()
    house.position.set(x, 0, z)
    house.rotation.y = Math.atan2(-x, -z)
    village.add(house)
    const wall = [0xf3ca86, 0x91b9ae, 0xe4a07c, 0xc6cf98][index % 4]
    mesh(house, cube, wall, 0, 1.05, 0, 3.5, 2.1, 2.75)
    for (const side of [-1, 1]) {
      const roof = mesh(house, cube, tile, side * 0.99, 2.5, 0, 2.35, 0.19, 3.35)
      roof.rotation.z = -side * 0.47
      mesh(house, cube, timber, side * 1.13, 1.33, 1.39, 0.66, 0.69, 0.08)
      mesh(house, cube, 0xf8d694, side * 1.13, 1.33, 1.44, 0.44, 0.47, 0.04)
      mesh(house, cube, timber, side * 1.72, 1.25, 2.22, 0.13, 2.5, 0.13)
    }
    mesh(house, cube, timber, 0, 0.79, 1.4, 0.65, 1.55, 0.08)
    mesh(house, cube, tile, 0, 2.5, 1.73, 3.83, 0.15, 1.05)
    mesh(house, cube, 0xb4a084, 0, 0.08, 1.84, 3.9, 0.16, 1.1)

    const flagX = index % 2 ? 2.05 : -2.05
    mesh(house, cube, timber, flagX, 1.65, 1.73, 0.075, 3.3, 0.075)
    mesh(house, cube, red, flagX + 0.35, 3.03, 1.73, 0.7, 0.22, 0.05)
    mesh(house, cube, white, flagX + 0.35, 2.81, 1.73, 0.7, 0.22, 0.05)
  })

  for (const x of [-12, 12]) {
    for (let i = 0; i < 9; i++) {
      mesh(village, cube, 0xc5a46d, x + i * 0.7 - 2.8, 0.48, -8, 0.13, 0.96, 0.12)
    }
    for (const y of [0.28, 0.7]) mesh(village, cube, timber, x, y, -8, 5.8, 0.1, 0.1)
  }
  const leaf = new T.ConeGeometry(1, 1, 5)
  for (const [x, z] of [[-15,-10],[-10,-16],[8,-17],[15,-8],[-16,0],[15,9],[-13,10],[2,16]]) {
    mesh(village, cube, timber, x, 1.55, z, 0.29, 3.1, 0.32)
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 0.4
      const frond = mesh(village, leaf, i % 2 ? 0x397c47 : 0x5b9d44,
        x + Math.cos(angle) * 0.87, 3.05, z + Math.sin(angle) * 0.87, 0.49, 2.25, 0.23)
      frond.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(Math.cos(angle), -0.15, Math.sin(angle)).normalize())
    }
  }

  const bunting = new T.Group()
  bunting.position.set(0, 4.2, -9)
  village.add(bunting)
  const pennant = new T.ConeGeometry(0.23, 0.49, 3)
  for (let i = 0; i < 23; i++) {
    const x = (i - 11) * 0.64
    const flag = mesh(bunting, pennant, i % 2 ? white : red, x, 0.016 * x * x, 0, 1, 1, 0.38)
    flag.rotation.z = Math.PI
  }

  const parade = new T.Group()
  const balloons = new T.Group()
  const birds = new T.Group()
  village.add(parade, balloons, birds)
  const steps: T.Group[] = []
  for (let i = 0; i < 4; i++) {
    const walker = new T.Group()
    walker.position.set(i * 0.85, 0, (i % 2) * 0.65)
    parade.add(walker)
    steps.push(walker)
    mesh(walker, sphere, 0xd39263, 0, 1.36, 0, 0.22, 0.25, 0.22)
    mesh(walker, cube, i % 2 ? white : red, 0, 0.83, 0, 0.45, 0.62, 0.31)
    mesh(walker, cube, timber, 0, 0.24, 0, 0.31, 0.48, 0.21)
    mesh(walker, cube, timber, 0.29, 1.43, 0, 0.045, 1.4, 0.045)
    mesh(walker, cube, red, 0.5, 2.03, 0, 0.42, 0.14, 0.05)
    mesh(walker, cube, white, 0.5, 1.89, 0, 0.42, 0.14, 0.05)
  }
  for (let i = 0; i < 6; i++) {
    mesh(balloons, sphere, i % 2 ? white : red, i * 0.52, Math.sin(i * 3) * 0.45, (i % 3) * 0.63, 0.31, 0.4, 0.31)
    mesh(balloons, cube, white, i * 0.52, Math.sin(i * 3) * 0.45 - 0.72, (i % 3) * 0.63, 0.014, 0.66, 0.014)
  }
  const wings: T.Mesh[] = []
  for (let i = 0; i < 5; i++) {
    for (const side of [-1, 1]) {
      wings.push(mesh(birds, cube, 0xffe7c1, i * 0.8 + side * 0.18, i % 2, i * 0.35, 0.37, 0.038, 0.13))
    }
  }

  function step(time: number, sessionSeconds: number, showEvents: boolean) {
    festival.step(time)
    bunting.rotation.x = Math.sin(time * 1.8) * 0.12
    const event = showEvents ? panjatVillageEvent(sessionSeconds) : undefined
    parade.visible = event?.kind === 'parade'
    balloons.visible = event?.kind === 'balloons'
    birds.visible = event?.kind === 'birds'
    if (!event) return
    if (parade.visible) {
      parade.position.set(-19 + event.progress * 37, 0, -7.8)
      steps.forEach((walker, index) => { walker.position.y = Math.abs(Math.sin(time * 9 + index)) * 0.14 })
    } else if (balloons.visible) {
      balloons.position.set(-4 + event.progress * 4.5, 1.5 + event.progress * 9, -8.7)
    } else {
      birds.position.set(-12 + event.progress * 24, 6.9, -10)
      wings.forEach((wing, index) => { wing.rotation.z = Math.sin(time * 12 + index / 2) * (index % 2 ? 0.55 : -0.55) })
    }
  }
  step(0, 0, false)
  return {step}
}
