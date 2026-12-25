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

export function createWeather(scene3d: T.Scene, stage: HTMLElement, sun: T.DirectionalLight, hemi: T.HemisphereLight) {
  const dropGeo = new T.BoxGeometry(.03, .55, .03)
  const dropMat = new T.MeshBasicMaterial({color:0xd8ecff, transparent:true, opacity:.52})
  const drops = new T.InstancedMesh(dropGeo, dropMat, 48)
  drops.frustumCulled = false
  drops.visible = false
  scene3d.add(drops)

  const mat = new T.Matrix4()
  const targetSun = new T.Color(specs.warung.sunColor)
  let current: Scene | '' = ''
  let flash = 0
  let nextBolt = 3.5

  return {
    drops,
    step(dt: number, scene: Scene, time: number, onThunder?: () => void) {
      const spec = weatherTarget(scene)
      if (current !== scene) {
        current = scene
        stage.style.background = `linear-gradient(${spec.skyTop},${spec.skyBottom} 18%,#98bf53 35%)`
      }
      const rate = dt > 0 ? Math.min(1, dt * 2.5) : 1
      targetSun.setHex(spec.sunColor)
      sun.color.lerp(targetSun, rate)

      if (spec.thunder && dt > 0) {
        nextBolt -= dt
        if (nextBolt <= 0) {
          flash = 2.2
          nextBolt = 4.5 + (time % 3.5)
          onThunder?.()
        }
      } else if (!spec.thunder) {
        flash = 0
      }
      flash = Math.max(0, flash - dt * 5.5)

      sun.intensity += (spec.sunIntensity + flash - sun.intensity) * rate
      hemi.intensity += (spec.hemiIntensity + flash * 0.4 - hemi.intensity) * rate

      const activeDrops = Math.round(drops.count * spec.rain)
      drops.visible = activeDrops > 0
      if (drops.visible) {
        for (let i = 0; i < drops.count; i++) {
          if (i >= activeDrops) {
            drops.setMatrixAt(i, mat.makeScale(0, 0, 0))
            continue
          }
          const x = ((i * 5.17) % 10) - 5
          const y = 14 - ((time * 16 + i * 2.91) % 15)
          const z = ((i * 3.73) % 12) - 5
          drops.setMatrixAt(i, mat.makeTranslation(x, y, z))
        }
        drops.instanceMatrix.needsUpdate = true
      }
    }
  }
}
