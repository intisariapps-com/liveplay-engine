import * as T from 'three'
import {createDisplayReporter} from '../renderer/display.ts'
import {reportIntervalMs} from '../../packages/game-sdk/index.ts'
import {subscribePanjat, type PanjatSnapshot} from '../../packages/client/panjat-pinang.ts'
import {createPanjatArena} from './arena.ts'
import {createPinangPole} from './pole.ts'
import {createClimberActor} from './climber.ts'
import {createPanjatCameraRig, PANJAT_CAM_FOV} from './camera.ts'
import {createParticlePool, createCorgiActor, createNameplateSprite} from './effects.ts'
import {createPanjatSfx} from './sfx.ts'
import {createPanjatHud} from './hud.ts'
import {createPanjatClosingOverlay} from './closing.ts'
import {createPanjatComedyProps} from './comedy-props.ts'
import './style.css'

const stage = document.getElementById('root')!
stage.innerHTML = ''
const isPreview = window.top !== window.self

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
const comedy = createPanjatComedyProps(scene, climber.root)
const pool = createParticlePool(scene)
const corgi = createCorgiActor(scene)
const nameplate = createNameplateSprite(scene)
const sfx = createPanjatSfx({preview: isPreview})
const hud = createPanjatHud(stage)
const closingOverlay = createPanjatClosingOverlay(stage)

if (isPreview) {
  window.addEventListener('message', e => {
    if (e.source !== window.parent || e.origin !== location.origin) return
    if (e.data?.type === 'liveplay:preview-audio' && typeof e.data.enabled === 'boolean') {
      sfx.setPreviewMuted(!e.data.enabled)
    }
  })
}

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
let prevGiftEventId = ''
let prevHeight = 1.5
let reloadingGame = false
const display = createDisplayReporter(isPreview, fetch, window.name)

function onSnapshot(s: PanjatSnapshot) {
  if (s.gameId && s.gameId !== 'panjat-pinang') {
    if (!reloadingGame) {
      reloadingGame = true
      window.location.reload()
    }
    return
  }
  latest = s
  const st = s.state
  const running = s.status === 'running' && online
  if (sessionId !== s.sessionId) {
    sessionId = s.sessionId
    cameraRig.reset()
    prevRunState = ''
    prevGiftEventId = ''
    prevHeight = st?.heightM ?? 1.5
  }
  if (!st) return
  const nextScale = st.quality === 'low' ? 0.8 : st.quality === 'high' ? 2 : 1.5
  if (nextScale !== quality) {
    quality = nextScale
    resize()
  }

  arena.setTimeOfDay(st.phase.timeOfDay)
  pole.setOilLevel(st.oilLevel)
  nameplate.update(st.climber?.username, Boolean(st.climber?.vip))

  // Transisi state penutup sesi -> SFX & burst partikel pooled!
  if (st.runState === 'FAIL_SPLASH' && prevRunState !== 'FAIL_SPLASH') {
    arena.triggerSplash()
    comedy.triggerMudSplash()
    cameraRig.triggerShake(0.65)
    pool.spawnBurst(new T.Vector3(0, 0.3, 0.9), 30, 0x5c361c, 6.5, 11, 1.3, 0.16)
    sfx.play('fall_whistle', running)
    window.setTimeout(() => sfx.play('splash', running), 700)
  } else if (st.runState === 'WIN_SUMMIT' && prevRunState !== 'WIN_SUMMIT') {
    pool.spawnBurst(new T.Vector3(0, 15.2, 0), 34, 0xfacc15, 7.2, 6, 1.6, 0.15)
    pool.spawnBurst(new T.Vector3(0, 15.6, 0), 26, 0xef4444, 6.8, 6, 1.5, 0.14)
    sfx.play('win', running)
  }

  // Trigger gift baru -> burst partikel pooled + Corgi 3D + SFX
  if (st.activeGift && st.activeGift.eventId !== prevGiftEventId) {
    prevGiftEventId = st.activeGift.eventId
    const key = st.activeGift.key
    comedy.triggerGift(key)
    const origin = new T.Vector3(0, Math.max(1.5, st.heightM + 0.6), 0.5)
    if (key === 'corgi') {
      corgi.trigger()
      pole.triggerShake(0.32)
      cameraRig.triggerShake(0.45)
      sfx.play('corgi_bonk', running)
    } else if (key === 'donat' || key === 'cabai' || key === 'eskrim') {
      pool.spawnBurst(origin, 22, key === 'eskrim' ? 0xbae6fd : key === 'cabai' ? 0xef4444 : 0x3f2305, 5, 9, 1.1, 0.14)
      sfx.play('oil', running)
    } else if (key === 'petir' || key === 'topi') {
      pole.triggerShake(0.24)
      cameraRig.triggerShake(0.38)
      pool.spawnBurst(origin, 20, 0xfef08a, 6, 8, 0.9, 0.13)
      sfx.play('thunder', running)
    } else if (key === 'jarihati' || key === 'rose' || key === 'coffee') {
      pool.spawnBurst(origin, 20, key === 'jarihati' ? 0xffffff : 0xfacc15, 4.5, 5, 1.0, 0.12)
      sfx.play('chalk', running)
    } else if (key === 'galaxy' || key === 'moneygun' || key === 'confetti') {
      pool.spawnBurst(origin, 32, 0xfacc15, 7, 6, 1.4, 0.15)
      pool.spawnBurst(origin, 24, 0x38bdf8, 6.5, 6, 1.3, 0.14)
      sfx.play('fireworks', running)
    }
  } else if (st.runState === 'CLIMBING' && st.heightM > prevHeight + 0.2) {
    sfx.play('climb', running)
  }

  prevHeight = st.heightM
  prevRunState = st.runState
  hud.update(s, online, Math.floor(time))
  closingOverlay.update(s)
}

const stop = subscribePanjat(onSnapshot, active => {
  online = active
  if (latest) hud.update(latest, online, Math.floor(time))
})

const reportTimer = window.setInterval(() => {
  void display.report(sessionId, online, document.hidden)
}, reportIntervalMs)

let previous = 0
let time = 0
let lastHudSec = -1
function frame(now: number) {
  const dt = Math.min(0.15, (now - previous) / 1000)
  if (dt < 0.031) return
  previous = now
  const running = latest?.status === 'running' && online
  const adv = running ? dt : 0
  time += adv
  const sec = Math.floor(time)
  if (sec !== lastHudSec && latest) {
    lastHudSec = sec
    hud.update(latest, online, sec)
  }

  const st = latest?.state
  const heightM = st?.heightM ?? 1.5
  const runState = st?.runState ?? 'CLIMBING'
  const giftKey = st?.activeGift?.key ?? null
  const lowQ = quality < 1

  cameraRig.step(adv || 0.016, heightM, runState, giftKey, lowQ, st?.activeGift?.cameraMode)
  arena.step(time, adv, runState === 'WIN_SUMMIT', giftKey === 'topi' || st?.phase.id === 'chaos', runState === 'FAIL_SPLASH')
  pole.step(time, adv, runState === 'WIN_SUMMIT' ? st?.lastOutcome?.prize : undefined)
  comedy.step(time, adv || 0.016)
  climber.setComedyTint(comedy.currentTint())
  climber.step(time, adv || 0.016, heightM, runState, st?.stateRemainingSec ?? 0, Boolean(st?.cliffhanger.active), st?.climber ?? null)
  pool.step(adv)
  corgi.step(adv)
  nameplate.step(time, climber.root.position)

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
  comedy.dispose()
  climber.dispose()
  pool.dispose()
  corgi.dispose()
  nameplate.dispose()
  sfx.dispose()
  hud.dispose()
  closingOverlay.dispose()
  renderer.dispose()
})
