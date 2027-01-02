import * as T from 'three'
import {createPanggungStage, getPanggungCameraPose} from './stage.ts'
import './preview.css'

const mount = document.getElementById('root')
if (!mount) throw new Error('Root pratinjau Panggung Tanya tidak ditemukan')

const scene = new T.Scene()
scene.background = new T.Color(0x10162c)
const camera = new T.PerspectiveCamera(42, 9 / 16, 0.1, 100)
const renderer = new T.WebGLRenderer({antialias: true})
renderer.outputColorSpace = T.SRGBColorSpace
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.25
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
mount.prepend(renderer.domElement)

scene.add(new T.HemisphereLight(0xe2e9ff, 0x282443, 2.0))
const stage = createPanggungStage(scene)
const question = mount.querySelector<HTMLElement>('.question')
const look = new T.Vector3(0, 1.65, 0)
const screenAt = new T.Vector3()
camera.position.set(0, 2.7, 9.5)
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
  stage.dispose()
  renderer.dispose()
}, {once: true})
