import {panjatVillageScene} from './village-cycle.ts'
import * as T from 'three'
import {createDisplayReporter} from '../renderer-warung-bakso/display.ts'
import {mountSafeZoneGuideIfRequested, reportIntervalMs} from '../../packages/game-sdk/index.ts'
import {subscribePanjat, type PanjatSnapshot} from '../../packages/client/panjat-pinang.ts'
import {createPanjatArena} from './arena.ts'
import {createPinangPole} from './pole.ts'
import {createClimberActor} from './climber.ts'
import {createPanjatCameraRig, panjatBreakShot, PANJAT_CAM_FOV} from './camera.ts'
import {createParticlePool, createCorgiActor, createNameplateSprite} from './effects.ts'
import {createPanjatSfx} from './sfx.ts'
import {createPanjatAmbience} from './ambience.ts'
import {createPanjatClientTts} from './tts.ts'
import {createPanjatHud} from './hud.ts'
import {createPanjatVipCrowdHud} from './vip-crowd-hud.ts'
import {createPanjatClosingOverlay} from './closing.ts'
import {createPortalOverlay} from '../../packages/game-sdk/portal-overlay.ts'
import {createPanjatComedyProps} from './comedy-props.ts'
import './style.css'

const stage = document.getElementById('root')!
stage.innerHTML = ''
mountSafeZoneGuideIfRequested(stage)
const isPreview = window.top !== window.self

const scene = new T.Scene()
const view = new T.PerspectiveCamera(PANJAT_CAM_FOV, 9 / 16, 0.1, 120)
const cameraRig = createPanjatCameraRig(view)
const renderer = new T.WebGLRenderer({alpha: true, antialias: true})
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.08
renderer.outputColorSpace = T.SRGBColorSpace
stage.prepend(renderer.domElement)

const sun = new T.DirectionalLight(0xfff5e0, 1.9)
sun.position.set(-7, 14, 6)
const rimLight = new T.DirectionalLight(0xbae6fd, 0.72)
rimLight.position.set(6, 10, -8)
const hemi = new T.HemisphereLight(0xe0f2fe, 0x86efac, 1.65)
scene.add(sun, rimLight, hemi)

const arena = createPanjatArena(scene, stage, sun, hemi)
const pole = createPinangPole(scene)
const climber = createClimberActor(scene)
const comedy = createPanjatComedyProps(scene, climber.root, climber.body, climber.headGroup)
const pool = createParticlePool(scene)
const corgi = createCorgiActor(scene)
const nameplate = createNameplateSprite(scene)
const sfx = createPanjatSfx({preview: isPreview})
const soundBtn = document.createElement('button')
soundBtn.id = 'enable-sound'
soundBtn.type = 'button'
soundBtn.textContent = '🔊 Aktifkan Suara'
soundBtn.hidden = true
const ttsCaption = document.createElement('div')
ttsCaption.className = 'pp-tts-caption'
ttsCaption.hidden = true
const qaCard = document.createElement('div')
qaCard.className = 'pp-qa-card'
qaCard.hidden = true
const qaHead = document.createElement('div')
qaHead.className = 'pp-qa-q-head'
const qaQuestionEl = document.createElement('div')
qaQuestionEl.className = 'pp-qa-q-text'
const qaAnswerRow = document.createElement('div')
qaAnswerRow.className = 'pp-qa-a-row'
const qaEq = document.createElement('span')
qaEq.className = 'pp-qa-eq'
qaEq.setAttribute('aria-hidden', 'true')
qaEq.innerHTML = '<i></i><i></i><i></i><i></i>'
const qaMcBadge = document.createElement('span')
qaMcBadge.className = 'pp-qa-mc-badge'
qaMcBadge.append('🎙️ MC ', qaEq)
const qaAnswerEl = document.createElement('div')
qaAnswerEl.className = 'pp-qa-a-text'
qaAnswerRow.append(qaMcBadge, qaAnswerEl)
qaCard.append(qaHead, qaQuestionEl, qaAnswerRow)
stage.append(ttsCaption, qaCard, soundBtn)

const ambience = createPanjatAmbience({
  preview: isPreview,
  onAutoplayBlocked(blocked) {
    soundBtn.hidden = isPreview || !blocked
  }
})
const clientTts = createPanjatClientTts({
  isPreview,
  onSpeakingChange(speaking) {
    ambience.setDucking(speaking)
    sfx.setDucking(speaking)
  },
  onCaption(text) {
    ttsCaption.hidden = !text
    ttsCaption.textContent = text ? `🎙️ ${text}` : ''
  },
  onQaCard(card) {
    qaCard.hidden = !card
    qaCard.classList.toggle('is-speaking', Boolean(card?.speaking))
    if (!card) return
    qaHead.textContent = card.username
      ? `💬 @${card.username} · Pertanyaan ${card.index}/${card.total}`
      : card.question
    qaQuestionEl.textContent = card.username ? card.question : ''
    qaQuestionEl.hidden = !card.username
    qaAnswerEl.textContent = card.answer
  }
})
soundBtn.addEventListener('click', () => {
  soundBtn.hidden = true
  sfx.unlock()
  ambience.unlock()
})

const hud = createPanjatHud(stage)
const vipCrowdHud = createPanjatVipCrowdHud(stage)
const closingOverlay = createPanjatClosingOverlay(stage)

let manualCamMode: 'default' | 'iso' | 'closeup' | 'orbit' = 'default'

if (isPreview) {
  window.addEventListener('message', e => {
    if (e.source !== window.parent || e.origin !== location.origin) return
    if (e.data?.type === 'liveplay:camera-mode' && (e.data.mode === 'default' || e.data.mode === 'iso' || e.data.mode === 'closeup' || e.data.mode === 'orbit')) {
      manualCamMode = e.data.mode
      return
    }
    if (e.data?.type === 'liveplay:preview-audio' && typeof e.data.enabled === 'boolean') {
      const muted = !e.data.enabled
      sfx.setPreviewMuted(muted)
      ambience.setPreviewMuted(muted)
      clientTts.setPreviewMuted(muted)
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
let prevChatCueId = ''
let prevLikeFuelId = ''
let prevCoupEventId = ''
let prevHeight = 1.5
let lastHeartbeatAt = 0
let reloadingGame = false
let pendingSplashAudio = false
const display = createDisplayReporter(isPreview, fetch, window.name)

function handleSplashImpact() {
  const running = pendingSplashAudio && latest?.status === 'running' && online
  pendingSplashAudio = false
  arena.triggerSplash()
  comedy.triggerMudSplash()
  cameraRig.triggerShake(0.65)
  pool.spawnBurst(new T.Vector3(0, 0.3, 1.25), 32, 0x5c361c, 6.5, 11, 1.3, 0.16)
  sfx.play('splash', running)
  sfx.play('duck_squeak', running)
  window.setTimeout(() => sfx.play('crowd_laugh', running), 350)
}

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
    villageSeconds = s.state?.liveSession?.elapsedSec ?? 0
    cameraRig.reset()
    clientTts.reset()
    prevRunState = ''
    prevGiftEventId = ''
    prevChatCueId = ''
    prevCoupEventId = ''
    prevHeight = st?.heightM ?? 1.5
    pendingSplashAudio = false
  }
  if (!st) return
  const nextScale = st.quality === 'low' ? 0.8 : st.quality === 'high' ? 2 : 1.5
  if (nextScale !== quality) {
    quality = nextScale
    resize()
  }

  const sessionSeconds = st.liveSession?.elapsedSec ?? st.phase.elapsedSec
  if (Math.abs(villageSeconds - sessionSeconds) >= 1) villageSeconds = sessionSeconds
  const closing = st.liveSession?.phase !== undefined && st.liveSession.phase !== 'open'
  const villageScene = panjatVillageScene(sessionSeconds, st.weatherOverride?.kind, closing)
  arena.setTimeOfDay(villageScene.sky)
  pole.setOilLevel(st.oilLevel)
  nameplate.update(st.climber?.username, Boolean(st.climber?.vip))

  // Sinkronkan Bus Audio (Volume SFX, Suasana Cuaca & Dual-Engine TTS)
  const audioCfg = st.audio
  if (audioCfg) {
    sfx.setVolume(audioCfg.sfxVolume)
    const stormy = st.activeGift?.key === 'topi' || villageScene.rain || villageScene.sky === 'night'
    const rainy = villageScene.rain || st.activeGift?.key === 'eskrim'
    ambience.update({active: running, mode: audioCfg.ambienceMode, volume: audioCfg.ambienceVolume, stormy, rainy})
    clientTts.syncScope(s, running)
    if (s.ttsClip && (s.ttsClip.engine === 'browser' || audioCfg.ttsEngine !== 'browser')) {
      clientTts.playClip(s.ttsClip, display.displayId, audioCfg.tts, running)
    }
    clientTts.syncBrowser(s, running)
  }

  // Transisi state penutup sesi -> Jatuh dulu (fall_whistle), BYUR! dipicu tepat saat menyentuh kolam di handleSplashImpact!
  if (st.runState === 'FAIL_SPLASH' && prevRunState !== 'FAIL_SPLASH') {
    pendingSplashAudio = running
    sfx.play('fall_whistle', running)
  } else if (st.runState === 'WIN_SUMMIT' && prevRunState !== 'WIN_SUMMIT') {
    pool.spawnBurst(new T.Vector3(0, 15.2, 0), 34, 0xfacc15, 7.2, 6, 1.6, 0.15)
    pool.spawnBurst(new T.Vector3(0, 15.6, 0), 26, 0xef4444, 6.8, 6, 1.5, 0.14)
    sfx.play('win', running)
    sfx.play('crowd_cheer', running)
    window.setTimeout(() => sfx.play('fireworks', running), 380)
  }

  // Kudeta Takhta Sultan -> Fanfare + Sorak
  if (st.hype?.crownCoup && st.hype.crownCoup.eventId !== prevCoupEventId) {
    prevCoupEventId = st.hype.crownCoup.eventId
    sfx.play('crown_coup', running)
    sfx.play('crowd_cheer', running)
  }

  // Trigger gift baru -> burst partikel pooled + properti komedi 3D + Corgi 3D + SFX spesifik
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
      sfx.play('crowd_laugh', running)
    } else if (key === 'cabai') {
      pool.spawnBurst(origin, 22, 0xef4444, 5, 9, 1.1, 0.14)
      sfx.play('spicy_sizzle', running)
    } else if (key === 'eskrim') {
      pool.spawnBurst(origin, 22, 0xbae6fd, 5, 9, 1.1, 0.14)
      sfx.play('ice_freeze', running)
    } else if (key === 'donat') {
      pool.spawnBurst(origin, 22, 0x3f2305, 5, 9, 1.1, 0.14)
      sfx.play('oil', running)
    } else if (key === 'topi') {
      pole.triggerShake(0.28)
      cameraRig.triggerShake(0.36)
      pool.spawnBurst(origin, 22, 0xe0f2fe, 6.5, 8, 1.0, 0.13)
      sfx.play('wind_gust', running)
    } else if (key === 'petir') {
      pole.triggerShake(0.24)
      cameraRig.triggerShake(0.38)
      pool.spawnBurst(origin, 20, 0xfef08a, 6, 8, 0.9, 0.13)
      sfx.play('thunder', running)
    } else if (key === 'parfum') {
      pool.spawnBurst(origin, 22, 0xf472b6, 5.2, 4.5, 1.2, 0.13)
      pool.spawnBurst(origin, 14, 0xfef08a, 4.4, 4, 1.1, 0.11)
      sfx.play('chalk', running)
      sfx.play('crowd_cheer', running)
    } else if (key === 'kacamata') {
      pool.spawnBurst(origin, 18, 0x38bdf8, 5.5, 4, 1.0, 0.12)
      sfx.play('climb', running)
    } else if (key === 'jarihati' || key === 'rose' || key === 'coffee') {
      pool.spawnBurst(origin, 20, key === 'jarihati' ? 0xffffff : 0xfacc15, 4.5, 5, 1.0, 0.12)
      sfx.play('chalk', running)
    } else if (key === 'galaxy' || key === 'moneygun' || key === 'confetti') {
      pool.spawnBurst(origin, 32, 0xfacc15, 7, 6, 1.4, 0.15)
      pool.spawnBurst(origin, 24, 0x38bdf8, 6.5, 6, 1.3, 0.14)
      sfx.play('fireworks', running)
      sfx.play('crowd_cheer', running)
    }
  } else if (st.lastChatCue && st.lastChatCue.id !== prevChatCueId) {
    prevChatCueId = st.lastChatCue.id
    const cueOrigin = new T.Vector3(0, Math.max(1.2, st.heightM + 0.35), 0.5)
    if (st.lastChatCue.kind === 'naik') {
      pool.spawnBurst(cueOrigin, 10, 0xfef08a, 3.6, 5, 0.75, 0.1)
      sfx.play('climb', running)
    } else if (st.lastChatCue.kind === 'pinang' || st.lastChatCue.kind === 'kapur') {
      pool.spawnBurst(cueOrigin, 12, 0xffffff, 3.4, 5, 0.8, 0.1)
      sfx.play('chalk', running)
    } else if (st.lastChatCue.kind === 'licin') {
      pool.spawnBurst(cueOrigin, 10, 0x3f2305, 3.6, 8, 0.8, 0.1)
      sfx.play('oil', running)
    } else if (st.lastChatCue.kind === 'weather') {
      pool.spawnBurst(new T.Vector3(0, Math.max(4, st.heightM + 1.2), 0.4), 14, st.weatherOverride?.kind === 'storm' ? 0xbae6fd : 0xfde68a, 4.2, 6, 0.9, 0.1)
      if (st.weatherOverride?.kind === 'storm') sfx.play('wind_gust', running)
    } else if (st.lastChatCue.kind === 'emote') {
      pool.spawnBurst(new T.Vector3(0, 1.5, 1.2), 14, 0xfacc15, 4.8, 6, 0.9, 0.11)
      sfx.play(st.crowdEmote?.kind === 'laugh' ? 'crowd_laugh' : 'crowd_cheer', running)
    }
  } else if (st.runState === 'CLIMBING' && st.heightM > prevHeight + 0.08) {
    sfx.play('climb', running)
  }

  // Detak jantung lembut saat Cliffhanger 1 tangan
  if (running && st.cliffhanger.active && Date.now() - lastHeartbeatAt >= 900) {
    lastHeartbeatAt = Date.now()
    sfx.play('cliff_heartbeat', running)
  }

  if (st.likeFuelPulse && st.likeFuelPulse.id !== prevLikeFuelId) {
    prevLikeFuelId = st.likeFuelPulse.id
    pool.spawnBurst(new T.Vector3(0, Math.max(1.2, st.heightM + 0.25), 0.45), 6, 0xfef9c3, 2.8, 4.5, 0.55, 0.085)
  }

  prevHeight = st.heightM
  prevRunState = st.runState
  if (s.cameraMode) manualCamMode = s.cameraMode
  hud.update(s, online, Math.floor(time))
  closingOverlay.update(s)
  portalOverlay.update(s.portal)
}

const portalOverlay = createPortalOverlay(document.body, {setCurtain: (ratio, meta) => closingOverlay.setPortalCurtain(ratio, meta)})
const disposePanjatScene = () => {
  clearInterval(reportTimer); ambience.dispose(); clientTts.dispose(); sfx.dispose();
  arena.dispose(); pole.dispose(); comedy.dispose(); climber.dispose(); pool.dispose(); corgi.dispose(); nameplate.dispose();
  hud.dispose(); vipCrowdHud.dispose(); closingOverlay.dispose(); portalOverlay.dispose(); renderer.dispose()
}

const stop = subscribePanjat(onSnapshot, active => {
  online = active
  if (latest) hud.update(latest, online, Math.floor(time))
}, disposePanjatScene)

const reportTimer = window.setInterval(() => {
  void display.report(sessionId, online, document.hidden)
}, reportIntervalMs)

let previous = 0
let time = 0
let villageSeconds = 0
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
  const elapsed = st?.liveSession?.elapsedSec ?? st?.phase.elapsedSec ?? 0
  villageSeconds = Math.min(elapsed + 1, villageSeconds + adv)
  const heightM = st?.heightM ?? 1.5
  const runState = st?.runState ?? 'CLIMBING'
  const giftKey = st?.activeGift?.key ?? null
  const lowQ = quality < 1

  const resolvedCamMode = manualCamMode === 'iso'
    ? 'widePole'
    : manualCamMode === 'closeup'
      ? 'closeupHero'
      : manualCamMode === 'orbit'
        ? 'orbit360'
        : st?.activeGift?.cameraMode
  const autoCam = st?.autoCam ?? true
  const restShot = runState === 'BREAK' && autoCam && manualCamMode === 'default' && !giftKey
    ? panjatBreakShot(elapsed)
    : undefined
  cameraRig.step(adv || 0.016, heightM, runState, giftKey, lowQ, resolvedCamMode, autoCam, restShot)
  const emoteKind = st?.crowdEmote?.kind ?? null
  const arenaStorm = giftKey === 'topi' || giftKey === 'eskrim' ||
    panjatVillageScene(elapsed, st?.weatherOverride?.kind, st?.liveSession?.phase === 'closing' || st?.liveSession?.phase === 'closed').rain
  const vipQueue = st?.queue.filter(q => q.vip) ?? []
  const talkingVipIds = new Set((st?.vipBubbles ?? []).map(b => b.userId))
  arena.syncVipSlots(vipQueue, talkingVipIds)
  arena.step(time, adv, runState === 'WIN_SUMMIT' || emoteKind === 'cheer' || emoteKind === 'dance' || emoteKind === 'jump', arenaStorm, runState === 'FAIL_SPLASH' || emoteKind === 'laugh', emoteKind, villageSeconds, st?.liveSession?.phase === 'open')
  pole.step(time, adv, runState === 'WIN_SUMMIT' ? st?.lastOutcome?.prize : undefined)
  comedy.step(time, adv || 0.016)
  climber.setComedyTint(comedy.currentTint())
  climber.step(time, adv || 0.016, heightM, runState, st?.stateRemainingSec ?? 0, Boolean(st?.cliffhanger.active), st?.climber ?? null, emoteKind, handleSplashImpact)
  pool.step(adv)
  corgi.step(adv)
  nameplate.step(time, climber.root.position, runState === 'WIN_SUMMIT' ? 0.38 : 0)

  renderer.render(scene, view)
  vipCrowdHud.step(arena.getVipAnchors(), view, st?.vipBubbles)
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
  ambience.dispose()
  clientTts.dispose()
  soundBtn.remove()
  ttsCaption.remove()
  qaCard.remove()
  hud.dispose()
  vipCrowdHud.dispose()
  closingOverlay.dispose()
  renderer.dispose()
})
