import * as T from 'three'
import {createDisplayReporter} from '../renderer/display.ts'
import {reportIntervalMs} from '../../packages/game-sdk/index.ts'
import {subscribePanjat, type PanjatSnapshot} from '../../packages/client/panjat-pinang.ts'
import {createPanjatArena} from './arena.ts'
import {createPinangPole} from './pole.ts'
import {createClimberActor} from './climber.ts'
import {createPanjatCameraRig, PANJAT_CAM_FOV} from './camera.ts'
import './style.css'

const stage = document.getElementById('root')!
stage.innerHTML = ''

const scene = new T.Scene()
const view = new T.PerspectiveCamera(PANJAT_CAM_FOV, 9 / 16, 0.1, 120)
const cameraRig = createPanjatCameraRig(view)
const renderer = new T.WebGLRenderer({alpha: true, antialias: true})
stage.prepend(renderer.domElement)

const sun = new T.DirectionalLight(0xfff5e0, 1.9)
sun.position.set(-7, 14, 6)
const hemi = new T.HemisphereLight(0xe0f2fe, 0x86efac, 1.65)
scene.add(sun, hemi)

const arena = createPanjatArena(scene, stage, sun, hemi)
const pole = createPinangPole(scene)
const climber = createClimberActor(scene)

let quality = 1.5
function resize() {
  const w = Math.max(1, stage.clientWidth)
  const h = Math.max(1, stage.clientHeight)
  const scale = Math.min(1080 / w, devicePixelRatio * quality)
  renderer.setSize(Math.max(1, w * scale), Math.max(1, h * scale), false)
  view.aspect = w / h
  view.updateProjectionMatrix()
}
const observer = new ResizeObserver(resize)
observer.observe(stage)

let latest: PanjatSnapshot | undefined
let sessionId = ''
let online = false
let prevRunState = ''
const display = createDisplayReporter(window.top !== window.self, fetch, window.name)

function onSnapshot(s: PanjatSnapshot) {
  latest = s
  const st = s.state
  if (sessionId !== s.sessionId) {
    sessionId = s.sessionId
    cameraRig.reset()
    prevRunState = ''
  }
  if (!st) return
  const nextScale = st.quality === 'low' ? 0.8 : st.quality === 'high' ? 2 : 1.5
  if (nextScale !== quality) {
    quality = nextScale
    resize()
  }
  arena.setTimeOfDay(st.phase.timeOfDay)
  pole.setOilLevel(st.oilLevel)
  if (st.runState === 'FAIL_SPLASH' && prevRunState !== 'FAIL_SPLASH') {
    arena.triggerSplash()
    cameraRig.triggerShake(0.65)
  }
  if (st.activeGift?.key === 'corgi' || st.activeGift?.key === 'petir' || st.activeGift?.key === 'topi') {
    pole.triggerShake(0.22)
    cameraRig.triggerShake(0.35)
  }
  prevRunState = st.runState
}

const stop = subscribePanjat(onSnapshot, active => {
  online = active
})

const reportTimer = window.setInterval(() => {
  void display.report(sessionId, online, document.hidden)
}, reportIntervalMs)

let previous = 0
let time = 0
function frame(now: number) {
  const dt = Math.min(0.15, (now - previous) / 1000)
  if (dt < 0.031) return
  previous = now
  const running = latest?.status === 'running' && online
  const adv = running ? dt : 0
  time += adv
  const st = latest?.state
  const heightM = st?.heightM ?? 1.5
  const runState = st?.runState ?? 'CLIMBING'
  const giftKey = st?.activeGift?.key ?? null
  const lowQ = quality < 1

  cameraRig.step(adv || 0.016, heightM, runState, giftKey, lowQ)
  arena.step(time, adv, runState === 'WIN_SUMMIT', giftKey === 'topi' || st?.phase.id === 'chaos')
  pole.step(time, adv, runState === 'WIN_SUMMIT' ? st?.lastOutcome?.prize : undefined)
  climber.step(time, adv || 0.016, heightM, runState, st?.stateRemainingSec ?? 0, Boolean(st?.cliffhanger.active), st?.climber ?? null)

  renderer.render(scene, view)
  if (!renderer.getContext().isContextLost()) display.rendered()
}
renderer.setAnimationLoop(frame)

window.addEventListener('pagehide', e => {
  if (e.persisted) return
  window.clearInterval(reportTimer)
  stop()
  renderer.setAnimationLoop(null)
  observer.disconnect()
  arena.dispose()
  pole.dispose()
  climber.dispose()
  renderer.dispose()
})
