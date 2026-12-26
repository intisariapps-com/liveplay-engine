import * as T from 'three'
import type {Scene} from '../../games/warung-bakso/ambience.ts'

export type WeatherSpec = {
  skyTop: string
  skyBottom: string
  sunColor: number
  sunIntensity: number
  hemiIntensity: number
  nightLamp: boolean
  rain: number
  thunder: boolean
}

export type WeatherMotion = {
  rainIntensity: number
  rainSpeed: number
  ripplePhase: number
  lampGlow: number
  fireflyCount: number
}

const specs: Record<Scene, WeatherSpec> = {
  pagi:   {skyTop:'#8be4ff', skyBottom:'#fff7cb', sunColor:0xfff2dc, sunIntensity:1.7,  hemiIntensity:1.8,  nightLamp:false, rain:0,   thunder:false},
  warung: {skyTop:'#7edbfb', skyBottom:'#fef3ae', sunColor:0xffeedb, sunIntensity:1.86, hemiIntensity:1.94, nightLamp:false, rain:0,   thunder:false},
  angin:  {skyTop:'#a5d8e8', skyBottom:'#ffdca8', sunColor:0xffd9b0, sunIntensity:1.55, hemiIntensity:1.6,  nightLamp:false, rain:0,   thunder:false},
  malam:  {skyTop:'#13203d', skyBottom:'#243b61', sunColor:0x9cb8ff, sunIntensity:0.62, hemiIntensity:0.72, nightLamp:true,  rain:0,   thunder:false},
  hujan:  {skyTop:'#566d82', skyBottom:'#899dad', sunColor:0xd6e6f5, sunIntensity:0.95, hemiIntensity:1.05, nightLamp:true,  rain:0.6, thunder:false},
  petir:  {skyTop:'#2c3a4f', skyBottom:'#4e6078', sunColor:0xc3d6f0, sunIntensity:0.78, hemiIntensity:0.85, nightLamp:true,  rain:1,   thunder:true}
}

export function weatherTarget(scene: Scene): WeatherSpec {
  return specs[scene]
}

const FIREFLY_MAX = 14
const RIPPLE_MAX = 12

export function weatherMotion(scene: Scene, time: number): WeatherMotion {
  const spec = weatherTarget(scene)
  const isRain = spec.rain > 0
  const rainIntensity = isRain
    ? Math.max(0.15, Math.min(1, spec.rain * (0.85 + 0.15 * Math.sin(time * 0.45))))
    : 0
  const rainSpeed = isRain ? 15 + 3 * Math.sin(time * 0.37) : 0
  const ripplePhase = isRain ? (((time * 0.85) % 1) + 1) % 1 : 0
  const lampGlow = spec.nightLamp
    ? 1 + 0.08 * Math.sin(time * 1.3) + 0.04 * Math.sin(time * 2.7)
    : 0
  const fireflyCount = scene === 'malam' ? FIREFLY_MAX : 0
  return {rainIntensity, rainSpeed, ripplePhase, lampGlow, fireflyCount}
}

export function createWeather(scene3d: T.Scene, stage: HTMLElement, sun: T.DirectionalLight, hemi: T.HemisphereLight) {
  const dropGeo = new T.BoxGeometry(.03, .55, .03)
  const dropMat = new T.MeshBasicMaterial({color:0xd8ecff, transparent:true, opacity:.52})
  const drops = new T.InstancedMesh(dropGeo, dropMat, 48)
  drops.frustumCulled = false
  drops.visible = false

  const rippleGeo = new T.CylinderGeometry(.22, .22, .012, 14)
  const rippleMat = new T.MeshBasicMaterial({color:0xcbe3f7, transparent:true, opacity:.34})
  const ripples = new T.InstancedMesh(rippleGeo, rippleMat, RIPPLE_MAX)
  ripples.frustumCulled = false
  ripples.visible = false

  const fireflyGeo = new T.BoxGeometry(.06, .06, .06)
  const fireflyMat = new T.MeshBasicMaterial({color:0xffe494, transparent:true, opacity:.82})
  const fireflies = new T.InstancedMesh(fireflyGeo, fireflyMat, FIREFLY_MAX)
  fireflies.frustumCulled = false
  fireflies.visible = false

  scene3d.add(drops, ripples, fireflies)

  const mat = new T.Matrix4()
  const pos = new T.Vector3()
  const quat = new T.Quaternion()
  const scale = new T.Vector3()
  const targetSun = new T.Color(specs.warung.sunColor)
  let current: Scene | '' = ''
  let flash = 0
  let nextBolt = 3.5
  let frozenTime = 0
  let hasStepped = false

  return {
    drops,
    ripples,
    fireflies,
    step(dt: number, scene: Scene, time: number, onThunder?: () => void): WeatherMotion {
      const spec = weatherTarget(scene)
      const sceneChanged = current !== scene
      if (sceneChanged) {
        current = scene
        stage.style.background = `linear-gradient(${spec.skyTop},${spec.skyBottom} 26%,#98bf53 43%)`
      }
      if (dt <= 0 && hasStepped && !sceneChanged) {
        return weatherMotion(scene, frozenTime)
      }
      if (dt > 0) {
        frozenTime = time
        hasStepped = true
      }

      const activeTime = frozenTime
      const motion = weatherMotion(scene, activeTime)
      const rate = dt > 0 ? Math.min(1, dt * 2.5) : 1
      targetSun.setHex(spec.sunColor)
      sun.color.lerp(targetSun, rate)

      if (spec.thunder && dt > 0) {
        nextBolt -= dt
        if (nextBolt <= 0) {
          flash = 2.2
          nextBolt = 4.5 + (activeTime % 3.5)
          onThunder?.()
        }
      } else if (!spec.thunder) {
        flash = 0
      }
      flash = Math.max(0, flash - dt * 5.5)

      const glowFactor = motion.lampGlow > 0 ? 1 + (motion.lampGlow - 1) * 0.75 : 1
      sun.intensity += (spec.sunIntensity * glowFactor + flash - sun.intensity) * rate
      hemi.intensity += (spec.hemiIntensity * glowFactor + flash * 0.4 - hemi.intensity) * rate

      const activeDrops = Math.round(drops.count * motion.rainIntensity)
      drops.visible = activeDrops > 0
      if (drops.visible) {
        for (let i = 0; i < drops.count; i++) {
          if (i >= activeDrops) {
            drops.setMatrixAt(i, mat.makeScale(0, 0, 0))
            continue
          }
          const x = ((i * 5.17) % 10) - 5
          const y = 16.5 - ((activeTime * motion.rainSpeed + i * 2.91) % 17.5)
          const z = ((i * 3.73) % 12) - 5
          drops.setMatrixAt(i, mat.makeTranslation(x, y, z))
        }
        drops.instanceMatrix.needsUpdate = true
      }

      const activeRipples = spec.rain > 0 ? Math.max(4, Math.round(ripples.count * motion.rainIntensity)) : 0
      ripples.visible = activeRipples > 0
      if (ripples.visible) {
        for (let i = 0; i < ripples.count; i++) {
          if (i >= activeRipples) {
            ripples.setMatrixAt(i, mat.makeScale(0, 0, 0))
            continue
          }
          const phase = (((activeTime * 0.85 + i * 0.27) % 1) + 1) % 1
          const rx = ((i * 3.17) % 8.4) - 4.2
          const rz = ((i * 2.63) % 8.4) - 4.0
          const rScale = 0.2 + phase * 1.15
          pos.set(rx, 0.025, rz)
          scale.set(rScale, 1 - phase * 0.5, rScale)
          ripples.setMatrixAt(i, mat.compose(pos, quat, scale))
        }
        ripples.instanceMatrix.needsUpdate = true
      }

      const activeFireflies = motion.fireflyCount
      fireflies.visible = activeFireflies > 0
      if (fireflies.visible) {
        for (let i = 0; i < fireflies.count; i++) {
          if (i >= activeFireflies) {
            fireflies.setMatrixAt(i, mat.makeScale(0, 0, 0))
            continue
          }
          const side = i % 2 === 0 ? -1 : 1
          const baseX = side * (2.9 + (i % 4) * 0.55)
          const baseZ = ((i * 1.91) % 6.2) - 3.6
          const fx = baseX + 0.35 * Math.sin(activeTime * 0.7 + i * 1.3)
          const fy = 1.6 + (i % 5) * 0.45 + 0.25 * Math.sin(activeTime * 1.1 + i * 0.9)
          const fz = baseZ + 0.3 * Math.cos(activeTime * 0.55 + i * 1.7)
          const pulse = 0.65 + 0.35 * Math.sin(activeTime * 2.1 + i * 1.4)
          pos.set(fx, fy, fz)
          scale.set(pulse, pulse, pulse)
          fireflies.setMatrixAt(i, mat.compose(pos, quat, scale))
        }
        fireflies.instanceMatrix.needsUpdate = true
      }

      return motion
    },
    dispose() {
      scene3d.remove(drops, ripples, fireflies)
      dropGeo.dispose()
      dropMat.dispose()
      rippleGeo.dispose()
      rippleMat.dispose()
      fireflyGeo.dispose()
      fireflyMat.dispose()
    }
  }
}
