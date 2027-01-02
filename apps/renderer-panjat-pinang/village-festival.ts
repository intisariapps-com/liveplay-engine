import * as T from 'three'

type Piece = {
  position: T.Vector3
  size: T.Vector3
  angle: number
  color: number
}

const RED = 0xc51f34
const WHITE = 0xffefd7
const WOOD = 0x744830
const SHIRTS = [0xcd3345, 0xdda635, 0x379883, 0x466da8, 0xa96191]

/** Scenery and spectators along the field edge, with shared batches for the small props. */
export function createVillageFestival(parent: T.Group, cloth: T.Texture) {
  const festival = new T.Group()
  festival.name = 'pasar-dan-warga-17-an'
  parent.add(festival)
  const boxes: Piece[] = []
  const rounds: Piece[] = []

  function piece(
    list: Piece[], color: number, x: number, y: number, z: number,
    width: number, height: number, depth: number, angle = 0
  ) {
    list.push({position: new T.Vector3(x, y, z), size: new T.Vector3(width, height, depth), angle, color})
  }

  // Two stalls frame the gapura. Their counters face the field.
  for (const [x, z, accent] of [[-5.7, -8.0, RED], [5.5, -7.8, 0x287b77]]) {
    for (const dx of [-1.45, 1.45]) {
      for (const dz of [-0.85, 0.85]) {
        piece(boxes, WOOD, x + dx, 1.35, z + dz, 0.13, 2.7, 0.13)
      }
    }
    piece(boxes, 0xd5a567, x, 0.59, z + 0.6, 2.72, 1.18, 0.62)
    piece(boxes, WOOD, x, 1.24, z + 0.64, 2.97, 0.16, 0.84)
    for (let stripe = 0; stripe < 8; stripe++) {
      const stripeX = x + (stripe - 3.5) * 0.43
      const color = stripe % 2 ? WHITE : accent
      piece(boxes, color, stripeX, 2.65, z, 0.43, 0.12, 2.23)
      piece(boxes, color, stripeX, 2.49, z + 1.09, 0.43, 0.23, 0.12)
    }
    for (let tray = 0; tray < 4; tray++) {
      const trayX = x + (tray - 1.5) * 0.56
      piece(boxes, WHITE, trayX, 1.34, z + 0.67, 0.42, 0.07, 0.38)
      piece(rounds, tray % 2 ? 0xe1a432 : 0xca6440, trayX, 1.48, z + 0.67, 0.16, 0.11, 0.15)
    }
    piece(boxes, WOOD, x + 1.85, 0.26, z + 0.8, 0.62, 0.52, 0.62)
    piece(boxes, 0xc09254, x + 1.85, 0.53, z + 0.8, 0.65, 0.08, 0.65)
  }

  // Lomba makan kerupuk behind the field, with a clear opening through the center.
  for (const x of [-2.55, 2.55]) {
    piece(boxes, WOOD, x, 1.3, -9.5, 0.105, 2.6, 0.105)
  }
  piece(boxes, RED, 0, 2.58, -9.5, 5.2, 0.085, 0.085)
  for (const x of [-2.05, -1.43, -0.82, 0.82, 1.43, 2.05]) {
    piece(boxes, WHITE, x, 2.28, -9.5, 0.023, 0.55, 0.023)
    piece(rounds, 0xf0ca7a, x, 1.93, -9.5, 0.17, 0.15, 0.054)
  }

  // Stepping stones and small planters break up the grass at both edges.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const x = side * (7.1 + Math.sin(i * 0.43) * 0.84)
      const z = 6.7 - i * 1.18
      piece(boxes, i % 2 ? 0xb99166 : 0xc8a57a, x, 0.008, z, 1.15, 0.055, 0.72, Math.sin(i) * 0.2)
    }
    for (const [x, z] of [[8.7, 5.1], [9.2, -3.2], [4.7, -8.5]]) {
      piece(boxes, 0x945139, side * x, 0.19, z, 0.72, 0.42, 0.62)
      for (let i = 0; i < 3; i++) {
        const stemX = side * x + (i - 1) * 0.18
        piece(rounds, 0x527c33, stemX, 0.5, z, 0.17, 0.23, 0.16)
        piece(rounds, i % 2 ? WHITE : RED, stemX, 0.71, z, 0.085, 0.068, 0.083)
      }
    }
    const flagX = side * 4.55
    piece(boxes, WOOD, flagX, 1.65, -7.3, 0.09, 3.3, 0.09)
    piece(boxes, RED, flagX - side * 0.43, 3.00, -7.3, 0.88, 0.25, 0.06)
    piece(boxes, WHITE, flagX - side * 0.43, 2.75, -7.3, 0.88, 0.25, 0.06)
  }

  const box = new T.BoxGeometry(1, 1, 1)
  const round = new T.SphereGeometry(1, 8, 6)
  const material = new T.MeshLambertMaterial({color: 0xffffff})
  const dummy = new T.Object3D()
  const tint = new T.Color()
  function batch(geometry: T.BufferGeometry, pieces: Piece[]) {
    const mesh = new T.InstancedMesh(geometry, material, pieces.length)
    pieces.forEach((item, index) => {
      dummy.position.copy(item.position)
      dummy.scale.copy(item.size)
      dummy.rotation.set(0, item.angle, 0)
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
      mesh.setColorAt(index, tint.setHex(item.color))
    })
    festival.add(mesh)
  }
  batch(box, boxes)
  batch(round, rounds)

  // Keep the moving spectators on the two flanks, away from the center sightline.
  const crowdPositions = [
    [-7.3,-4.9],[-6.1,-5.4],[-5.2,-4.9],[-4.3,-5.5],[-3.4,-5.6],[-2.7,-5.8],
    [2.7,-5.8],[3.5,-5.3],[4.4,-5.6],[5.3,-4.8],[6.3,-5.1],[7.4,-4.4],
    [-8.5,-2.6],[-7.3,-2.8],[7.5,-2.7],[8.7,-2.3],
    [-2.35,-8.7],[-1.55,-8.4],[-0.9,-8.6],[0.9,-8.6],[1.55,-8.4],[2.35,-8.7]
  ]
  const shirts = new T.InstancedMesh(round, new T.MeshLambertMaterial({map: cloth}), crowdPositions.length)
  const residents = new T.InstancedMesh(round, material, crowdPositions.length * 8)
  shirts.instanceMatrix.setUsage(T.DynamicDrawUsage)
  shirts.frustumCulled = false
  residents.name = 'warga-kampung-17-an'
  residents.instanceMatrix.setUsage(T.DynamicDrawUsage)
  residents.frustumCulled = false
  festival.add(shirts, residents)

  const skinTones = [0xc78354, 0xe1aa77, 0x9b6042, 0xf1b986]
  for (let i = 0; i < crowdPositions.length; i++) {
    const skin = skinTones[i % skinTones.length]
    shirts.setColorAt(i, tint.setHex(SHIRTS[i % SHIRTS.length]))
    const colors = [skin, i % 3 ? 0x222023 : WHITE, skin, skin, 0x27364c, 0x27364c, 0x231a21, 0x231a21]
    colors.forEach((color, part) => residents.setColorAt(i * colors.length + part, tint.setHex(color)))
  }

  function pose(batch: T.InstancedMesh, index: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, lean = 0) {
    dummy.position.set(x, y, z)
    dummy.scale.set(sx, sy, sz)
    dummy.rotation.set(0, 0, lean)
    dummy.updateMatrix()
    batch.setMatrixAt(index, dummy.matrix)
  }

  let previousTime = -1
  function step(time: number) {
    if (time === previousTime) return
    previousTime = time
    crowdPositions.forEach(([x, z], index) => {
      const offset = index * 1.77
      const height = 0.86 + (index % 4) * 0.06
      const sway = Math.sin(time * 1.6 + offset) * 0.08
      const wave = Math.sin(time * 3.1 + offset)
      const base = index * 8
      const lean = sway * 0.72
      pose(shirts, index, x + sway, 0.66 * height, z, 0.28, 0.39 * height, 0.2, -lean)
      pose(residents, base, x + sway * 1.35, 1.20 * height, z + 0.015, 0.23, 0.24, 0.22)
      pose(residents, base + 1, x + sway * 1.35, 1.37 * height, z, 0.231, 0.12, 0.22)
      pose(residents, base + 2, x - 0.28 + sway, 0.62 * height, z + 0.06, 0.08, 0.23, 0.08, -0.28 + sway)
      pose(residents, base + 3, x + 0.28 + sway, (0.85 + wave * 0.13) * height, z + 0.05, 0.08, 0.23, 0.08, -0.6 - wave * 0.52)
      pose(residents, base + 4, x - 0.13, 0.18 * height, z + 0.01, 0.12, 0.185 * height, 0.13)
      pose(residents, base + 5, x + 0.13, 0.18 * height, z + 0.01, 0.12, 0.185 * height, 0.13)
      pose(residents, base + 6, x + sway * 1.35 - 0.073, 1.22 * height, z + 0.221, 0.029, 0.036, 0.019)
      pose(residents, base + 7, x + sway * 1.35 + 0.073, 1.22 * height, z + 0.221, 0.029, 0.036, 0.019)
    })
    shirts.instanceMatrix.needsUpdate = true
    residents.instanceMatrix.needsUpdate = true
  }

  step(0)
  return {step}
}
