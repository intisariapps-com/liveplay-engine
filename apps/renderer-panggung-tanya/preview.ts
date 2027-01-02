import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {createPanggungStage, getPanggungCameraPose} from './stage.ts'
import {createNaraHost, setNaraPose, disposeNaraHost, type NaraPose} from './host.ts'
import './preview.css'

const mount = document.getElementById('root')
if (!mount) throw new Error('Root pratinjau Panggung Tanya tidak ditemukan')

const scene = new T.Scene()
scene.background = new T.Color(0x14212b)
scene.fog = new T.FogExp2(0x14212b, 0.042)
const camera = new T.PerspectiveCamera(42, 9 / 16, 0.1, 100)
const renderer = new T.WebGLRenderer({antialias: true})
renderer.outputColorSpace = T.SRGBColorSpace
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
mount.prepend(renderer.domElement)

// Pencahayaan golden hour studio 3-titik: hangat, berdimensi, tidak pucat.
const environmentScene = new RoomEnvironment()
const pmrem = new T.PMREMGenerator(renderer)
const environment = pmrem.fromScene(environmentScene, .05)
scene.environment = environment.texture
scene.environmentIntensity = .24
pmrem.dispose()
environmentScene.dispose()
scene.add(new T.HemisphereLight(0xffe5c4, 0x1a2633, 0.62))

const stage = createPanggungStage(scene)
const host = createNaraHost()
stage.hostAnchor.add(host.root)

// Sorot matahari sore (golden hour key light) dari arah jendela kiri atas.
const keySun = new T.DirectionalLight(0xffe3b3, 2.45)
keySun.position.set(-3.2, 5.6, 5.2)
keySun.castShadow = true
keySun.shadow.mapSize.set(2048, 2048)
keySun.shadow.camera.left = -4.5; keySun.shadow.camera.right = 4.5
keySun.shadow.camera.top = 4.5; keySun.shadow.camera.bottom = -4.5
keySun.shadow.normalBias = .035
keySun.shadow.bias = -.0002
keySun.shadow.radius = 4
scene.add(keySun)

// Rim light keemasan hangat dari belakang-atas agar siluet rambut & bahu Bu Guru tegas.
const rimLight = new T.DirectionalLight(0xffb85c, 2.05)
rimLight.position.set(1.6, 4.3, -3.5)
scene.add(rimLight)

const question = mount.querySelector<HTMLElement>('.question')
const look = new T.Vector3(0.05, 1.55, -0.15)
const targetPos = new T.Vector3()
const targetLook = new T.Vector3()
const screenAt = new T.Vector3()
camera.position.set(0.05, 1.95, 7.6)
camera.lookAt(look)

const DEMO_SEQUENCE: ReadonlyArray<{pose: NaraPose; duration: number; speech: boolean}> = [
  {pose: 'speak', duration: 4.8, speech: true},
  {pose: 'listen', duration: 3.2, speech: false},
  {pose: 'think', duration: 2.8, speech: false},
  {pose: 'celebrate', duration: 2.8, speech: false},
  {pose: 'idle', duration: 3.0, speech: false}
]
const DEMO_TOTAL = DEMO_SEQUENCE.reduce((sum, item) => sum + item.duration, 0)

function pickDemoBeat(elapsed: number) {
  let cursor = elapsed % DEMO_TOTAL
  for (const beat of DEMO_SEQUENCE) {
    if (cursor < beat.duration) {
      const level = beat.speech
        ? 0.35 + Math.abs(Math.sin(elapsed * 5.2)) * 0.42 + Math.abs(Math.sin(elapsed * 11.3)) * 0.23
        : 0
      return {pose: beat.pose, speechLevel: level}
    }
    cursor -= beat.duration
  }
  return {pose: 'idle' as NaraPose, speechLevel: 0}
}

const clock = new T.Clock()
let frame = 0
let lastElapsed = 0
function resize() {
  const width = Math.max(1, mount!.clientWidth)
  const height = Math.max(1, mount!.clientHeight)
  renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
}
const observer = new ResizeObserver(resize)
observer.observe(mount)
resize()

function animate() {
  const elapsed = clock.getElapsedTime()
  const dt = Math.min(0.1, Math.max(0.001, elapsed - lastElapsed))
  lastElapsed = elapsed
  stage.update(elapsed)
  const beat = pickDemoBeat(elapsed)
  setNaraPose(host, beat.pose, elapsed, beat.speechLevel)
  const shot = getPanggungCameraPose(elapsed)
  const camAlpha = 1 - Math.exp(-2.6 * dt)
  targetPos.set(
    shot.position[0] + Math.sin(elapsed * 0.62) * 0.04,
    shot.position[1] + Math.sin(elapsed * 0.95) * 0.022,
    shot.position[2]
  )
  targetLook.set(
    shot.lookAt[0] + Math.sin(elapsed * 0.5) * 0.015,
    shot.lookAt[1] + Math.cos(elapsed * 0.7) * 0.01,
    shot.lookAt[2]
  )
  camera.position.lerp(targetPos, camAlpha)
  look.lerp(targetLook, camAlpha)
  camera.lookAt(look)
  if (question) {
    stage.screen.getWorldPosition(screenAt).project(camera)
    question.style.left = `${(screenAt.x * 0.5 + 0.5) * 100}%`
    question.style.top = `${(-screenAt.y * 0.5 + 0.5) * 100}%`
  }
  renderer.render(scene, camera)
  frame = requestAnimationFrame(animate)
}
animate()

window.addEventListener('pagehide', () => {
  cancelAnimationFrame(frame)
  observer.disconnect()
  disposeNaraHost(host)
  stage.dispose()
  environment.dispose()
  keySun.shadow.dispose()
  renderer.dispose()
}, {once: true})
