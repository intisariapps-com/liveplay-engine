import * as T from 'three'
import type {Scene} from '../../games/warung-bakso/ambience.ts'

type CloudSpec = {
  baseX: number
  y: number
  z: number
  speed: number
  scale: number
}

const CLOUD_SPECS: readonly CloudSpec[] = [
  {baseX: -5.4, y: 8.6, z: -13.5, speed: 0.24, scale: 1.05},
  {baseX: 0.8, y: 9.8, z: -15.2, speed: 0.18, scale: 1.22},
  {baseX: 5.2, y: 8.2, z: -12.6, speed: 0.28, scale: 0.92},
  {baseX: -2.6, y: 10.7, z: -16.4, speed: 0.15, scale: 0.86}
]

const STAR_COUNT = 64

/**
 * Mengelola properti langit 3D (Phase 2):
 * - 4 gugus awan 3D putih low-poly yang melayang lembut saat siang/pagi/angin/hujan;
 * - 64 bintang 3D berkerlip penuh saat malam atau gift Galaxy;
 * - membeku saat dt <= 0 dan membersihkan seluruh geometri/material saat dispose().
 */
export function createSkyProps(scene3d: T.Scene) {
  const root = new T.Group()
  root.name = 'sky-props-root'

  const cloudsGroup = new T.Group()
  cloudsGroup.name = 'sky-props-clouds'
  const puffGeo = new T.IcosahedronGeometry(0.85, 1)
  const cloudMat = new T.MeshLambertMaterial({color: 0xffffff, flatShading: true})

  const clouds = CLOUD_SPECS.map((spec) => {
    const cluster = new T.Group()
    const puffs: [number, number, number, number, number, number][] = [
      [-0.75, 0, 0, 0.85, 0.56, 0.72],
      [0, 0.22, 0.08, 1.15, 0.74, 0.86],
      [0.82, -0.02, -0.04, 0.82, 0.52, 0.68],
      [0.25, -0.14, 0.22, 0.72, 0.45, 0.62]
    ]
    for (const [x, y, z, sx, sy, sz] of puffs) {
      const m = new T.Mesh(puffGeo, cloudMat)
      m.position.set(x, y, z)
      m.scale.set(sx, sy, sz)
      cluster.add(m)
    }
    cluster.position.set(spec.baseX, spec.y, spec.z)
    cluster.scale.setScalar(spec.scale)
    cloudsGroup.add(cluster)
    return {cluster, spec}
  })

  const starGeo = new T.OctahedronGeometry(0.11, 0)
  const starMat = new T.MeshBasicMaterial({color: 0xf7fbff})
  const stars = new T.InstancedMesh(starGeo, starMat, STAR_COUNT)
  stars.name = 'sky-props-stars'
  stars.frustumCulled = false
  stars.visible = false

  const starCoords = Array.from({length: STAR_COUNT}, (_, i) => ({
    x: (((i * 7.13) % 24) - 12),
    y: 5.4 + ((i * 3.97) % 10.6),
    z: -10.5 - ((i * 2.83) % 10.5),
    phase: i * 1.17
  }))

  root.add(cloudsGroup, stars)
  scene3d.add(root)

  const mat4 = new T.Matrix4()
  const pos = new T.Vector3()
  const quat = new T.Quaternion()
  const scl = new T.Vector3()
  let clock = 0

  function step(dt: number, scene: Scene, giftKey: string | null | undefined, _time: number) {
    const isNight = scene === 'malam' || giftKey === 'galaxy'
    const isStorm = scene === 'hujan' || scene === 'petir'

    cloudsGroup.visible = !isNight
    stars.visible = isNight
    cloudMat.color.setHex(isStorm ? 0xcad6e3 : 0xffffff)

    if (dt > 0) clock += dt

    if (cloudsGroup.visible) {
      for (const {cluster, spec} of clouds) {
        const span = 20
        const wrapped = ((((spec.baseX + clock * spec.speed) + span / 2) % span) + span) % span - span / 2
        cluster.position.x = wrapped
        cluster.position.y = spec.y + Math.sin(clock * 0.65 + spec.baseX) * 0.14
      }
    }

    if (stars.visible) {
      const boost = giftKey === 'galaxy' ? 1.35 : 1.0
      for (let i = 0; i < STAR_COUNT; i++) {
        const st = starCoords[i]
        const twinkle = (0.55 + 0.45 * Math.sin(clock * 3.1 + st.phase)) * boost
        pos.set(st.x, st.y, st.z)
        scl.setScalar(twinkle)
        stars.setMatrixAt(i, mat4.compose(pos, quat, scl))
      }
      stars.instanceMatrix.needsUpdate = true
    }
  }

  function dispose() {
    scene3d.remove(root)
    puffGeo.dispose()
    cloudMat.dispose()
    starGeo.dispose()
    starMat.dispose()
  }

  return {root, cloudsGroup, stars, step, dispose}
}
