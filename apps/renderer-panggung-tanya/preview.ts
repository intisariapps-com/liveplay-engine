import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {createPanggungStage, getPanggungCameraPose} from './stage.ts'
import {createNaraHost, setNaraPose, disposeNaraHost} from './host.ts'
import './preview.css'

const mount = document.getElementById('root')
if (!mount) throw new Error('Root pratinjau Panggung Tanya tidak ditemukan')

const scene = new T.Scene()
scene.background = new T.Color(0xb9d6d2)
const camera = new T.PerspectiveCamera(42, 9 / 16, 0.1, 100)
const renderer = new T.WebGLRenderer({antialias: true})
renderer.outputColorSpace = T.SRGBColorSpace
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = .95
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
mount.prepend(renderer.domElement)

const environmentScene = new RoomEnvironment()
const pmrem = new T.PMREMGenerator(renderer)
const environment = pmrem.fromScene(environmentScene, .04)
scene.environment = environment.texture
scene.environmentIntensity = .5
pmrem.dispose()
environmentScene.dispose()
scene.add(new T.HemisphereLight(0xfff5e4, 0x708378, 1.25))
const stage = createPanggungStage(scene)
const host = createNaraHost()
stage.hostAnchor.add(host.root)
const sun = new T.DirectionalLight(0xffefd1, 2.4)
sun.position.set(-3, 7, 6)
sun.castShadow = true
sun.shadow.mapSize.set(2048,2048)
sun.shadow.camera.left=-5;sun.shadow.camera.right=5
sun.shadow.camera.top=5;sun.shadow.camera.bottom=-5
sun.shadow.normalBias=.04
sun.shadow.bias=-.0002
sun.shadow.radius=4
scene.add(sun)
const question = mount.querySelector<HTMLElement>('.question')
const look = new T.Vector3(0, 1.65, 0)
const screenAt = new T.Vector3()
camera.position.set(0.2, 2.65, 8.0)
camera.lookAt(look)

const clock = new T.Clock()
let frame = 0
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
  stage.update(elapsed)
  setNaraPose(host, Math.floor(elapsed / 6) % 2 ? 'listen' : 'idle', elapsed)
  const shot = getPanggungCameraPose(elapsed)
  camera.position.lerp(new T.Vector3(...shot.position), 0.025)
  look.lerp(new T.Vector3(...shot.lookAt), 0.025)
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
  sun.shadow.dispose()
  renderer.dispose()
}, {once: true})
