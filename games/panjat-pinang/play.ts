import {createPanjatSessionControl} from './session-control.ts'
import type {GamePlugin} from '../../packages/game-sdk/index.ts'
import type {
  PanjatChatCueKind,
  PanjatClimber,
  PanjatRunState,
  PanjatState
} from '../../packages/client/panjat-pinang.ts'
import {createPanjatSocialState} from './play-social.ts'
import {PANJAT_PINANG_V3_CONFIG} from './config.ts'
import {isPanjatSignatureBypass, panjatGiftMenu, resolvePanjatGift, type PanjatGiftEntry} from './gifts.ts'
import {parsePanjatChatCommand, parsePanjatCrowdEmote, parsePanjatGimmick, parsePanjatMenuNumber, parsePanjatWeatherVote} from './phrases.ts'
import {createPanjatLikeTracker} from './hype-speech.ts'
import {createPanjatLikeFuel} from './like-fuel.ts'
import {createNpcDemoPacing} from './npc-pacing.ts'
import {createBoostFeed} from './boost-feed.ts'
import {buildSessionConfig, isPanjatLiveRules, mergePanjatLiveRules, panjatDefaults, type PanjatPreset} from './preset.ts'
import {resolvePacingPhase} from './pacing.ts'
import {createClimberQueue, createGiftBuffer} from './queue.ts'
import {createPanjatHypeTank, type PanjatCameraCue, type PanjatHypeBurst} from './hype-tank.ts'
import {
  CLIFFHANGER_NAIK_NEEDED,
  CLIFFHANGER_RESCUE_JUMP_M,
  MAX_HEIGHT_M,
  START_HEIGHT_M,
  clampHeight,
  clampOil,
  computeGiftPhysics,
  effectiveOilSlipPerSec,
  fatigueExtraSlipPerSec,
  pickPrize17an
} from './physics.ts'

type BufferedGift = {
  eventId: string
  mapped: PanjatGiftEntry
  senderId: string
  senderName: string
  giftName: string
  count: number
  cameraMode?: PanjatCameraCue
  forceCliffhangerSec?: number
  heightNudge?: number
}

/**
 * Domain Panjat Pinang 3D V2 (v0.2.0-beta):
 * - Antrian 1 koin Rose, VIP Salip 20 koin Parfum + shield 3 dtk, fallback NAIK.
 * - Fisika tiang 15m, Kadar Oli 0–100%, Cliffhanger 1 tangan, 5 Hadiah 17-an.
 * - CALLING / COUNTDOWN sebelum memanjat, hasil dan HANDOVER, serta BREAK + Gift Buffer.
 */
export function panjatPinang(
  preset: PanjatPreset = panjatDefaults,
  explain?: (reason: 'blocked' | 'other' | 'cooldown') => void,
  sourceMode: 'simulator' | 'tikfinity' = 'simulator',
  viewerStore?: {find: (gameId: string, source: 'simulator' | 'tikfinity', userId: string) => {orders: number; visits: number; gifts: number; totalCoins: number} | null | undefined; touchSessionQuota?: (gameId: string, source: 'simulator' | 'tikfinity', sessionKey: string, userId: string, deltaFree?: number) => unknown}
): GamePlugin<PanjatState> & {hostAction(action: string): boolean} {
  let activePreset = {...preset}
  let sessionCfg = buildSessionConfig(activePreset.durationMinutes)
  const blocked = activePreset.blocked.toLowerCase().split(',').map(w => w.trim()).filter(Boolean)

  const queue = createClimberQueue()
  const control = createPanjatSessionControl(activePreset.sessionBreak)
  const seenEvents = new Set<string>()
  let pendingClimber: PanjatClimber | null = null
  let pendingInitial = false
  let completedTurn = false
  let lastMissed: string | undefined
  let lastMissedFinal = false
  let readingComments: {id: number; username: string; text: string}[] = []
  let reading: {id: number; username: string; text: string} | undefined
  let commentSeq = 0
  const readCommentIds = new Set<number>()
  const giftBuffer = createGiftBuffer<BufferedGift>()
  const hofMap = new Map<string, {username: string; wins: number; bestPrize: string}>()
  const sultanMap = new Map<string, {username: string; score: number}>()
  const hype = createPanjatHypeTank()
  hype.setOverflowMode(activePreset.hypeOverflowCap ?? 'cap-1-wave')
  const likeTracker = createPanjatLikeTracker(50)
  const likeFuel = createPanjatLikeFuel({batchSize: activePreset.likeBatchSize, supporterBoostM: activePreset.likeSupporterBoostM, selfBoostM: activePreset.likeSelfBoostM})
  const npcPacing = createNpcDemoPacing()
  const boostFeed = createBoostFeed()
  let likeFuelPulse: PanjatState['likeFuelPulse']
  let likeFuelPulseSeq = 0

  const C = PANJAT_PINANG_V3_CONFIG
  const CLOSING_WINDOW_MS = 30000
  let sessionDurationMs = Math.max(0, (activePreset.sessionDurationSec ?? 0) * 1000)
  let elapsedMs = 0
  let turnElapsedMs = 0
  let currentChampId = ''
  let currentChampName = ''
  let currentSultanId = ''
  let currentSultanName = ''
  let crownCoup: {username: string; prevLeader?: string; eventId: string} | undefined
  let crownCoupMs = 0
  let hypeSeq = 0

  function addSultanScore(userId: string, username: string, basePts: number) {
    if (basePts <= 0) return
    const mult = goldenRoundMs > 0 ? 2 : 1
    const prev = sultanMap.get(userId)
    sultanMap.set(userId, {username, score: (prev?.score ?? 0) + basePts * mult})
    const top = [...sultanMap.entries()].sort((a, b) => b[1].score - a[1].score)[0]
    if (top && top[0] !== currentSultanId) {
      if (currentSultanId) {
        crownCoup = {username: top[1].username, prevLeader: currentSultanName, eventId: `pp-sultan-${++hypeSeq}`}
        crownCoupMs = 4500
      }
      currentSultanId = top[0]
      currentSultanName = top[1].username
    }
  }

  function liveSessionState(): PanjatState['liveSession'] {
    const durationSec = Math.round(sessionDurationMs / 1000)
    const elapsedSec = Math.floor(elapsedMs / 1000)
    if (sessionDurationMs <= 0) {
      return {durationSec: 0, elapsedSec, remainingSec: 0, phase: 'open'}
    }
    const remainingMs = Math.max(0, sessionDurationMs - elapsedMs)
    const remainingSec = Math.ceil(remainingMs / 1000)
    const phase = remainingMs <= 0 ? 'closed' : remainingMs <= CLOSING_WINDOW_MS ? 'closing' : 'open'
    return {durationSec, elapsedSec, remainingSec, phase}
  }
  let runState: PanjatRunState = 'CLIMBING'
  let stateRemainingMs = 0
  let heightM = START_HEIGHT_M
  let oilLevel = sessionCfg.phases[0].baseOilPct
  let climber: PanjatClimber | null = null
  let shieldMs = 0
  let boostMs = 0
  let goldenRoundMs = 0
  let cliffhangerActive = false
  let cliffhangerMs = 0
  let cliffhangerNaikCount = 0
  let lastTrollBy: string | undefined
  let winCounter = 0

  let totalCoins = 0
  let verifiedCoins = 0
  let giftCount = 0
  let giftEvents = 0
  let topGift: {name: string; coins: number} | undefined
  let activeGift: PanjatState['activeGift']
  let activeGiftMs = 0
  let lastChatCue: PanjatState['lastChatCue']
  let lastChatCueMs = 0
  let chatCueSeq = 0
  let lastOutcome: PanjatState['lastOutcome']
  let kapurCooldownMs = 0
  const social = createPanjatSocialState(viewerStore, sourceMode)
  const getViewerStat = (userId: string) => social.getViewerStat(userId)
  const emitQueueVoiceCue = (kind: Parameters<typeof social.emitQueueVoiceCue>[0], userId: string, username: string, attempt: number, coins?: number) =>
    social.emitQueueVoiceCue(kind, userId, username, attempt, elapsedMs, coins)

  function isDemoClimber(c: PanjatClimber | null): boolean {
    return Boolean(c && c.id.startsWith('demo-'))
  }

  function canTakePoleNow(): boolean {
    return runState === 'CLIMBING' && (!climber || isDemoClimber(climber))
  }

  function emitChatCue(kind: PanjatChatCueKind, username: string, detail: string) {
    lastChatCue = {id: `pp-chat-${++chatCueSeq}`, kind, username, detail}
    lastChatCueMs = 2200
  }

  function currentPacing() {
    return resolvePacingPhase(sessionCfg, Math.floor(elapsedMs / 1000))
  }

  function currentPhaseSpec() {
    return currentPacing().spec
  }

  function assignNextClimber(initial = false) {
    if (control.snapshot().phase !== 'idle') return
    const next = queue.reserveNext(activePreset.autoDemo)
    if (next && !isDemoClimber(next)) {
      lastMissed = undefined
      pendingClimber = next
      pendingInitial = initial
      climber = null
      shieldMs = 0
      cliffhangerActive = false
      cliffhangerMs = 0
      turnElapsedMs = 0
      control.call(next.id, next.username)
      runState = 'CALLING'
      return
    }
    startClimber(next, initial)
  }

  function startClimber(next: PanjatClimber | null, initial = false) {
    queue.releaseReservation(false)
    pendingClimber = null
    runState = 'CLIMBING'
    climber = next
    if (next) {
      if (isDemoClimber(next)) npcPacing.nextProfile()
      shieldMs = next.shieldSec * 1000
      if (next.chalkBonusPct > 0) {
        oilLevel = clampOil(oilLevel - Math.round(next.chalkBonusPct * 0.4))
      }
      heightM = initial ? START_HEIGHT_M : Math.min(4, START_HEIGHT_M + next.chalkBonusPct * 0.02)
    } else {
      shieldMs = 0
      heightM = START_HEIGHT_M
    }
    boostMs = 0
    turnElapsedMs = 0
    cliffhangerActive = false
    cliffhangerMs = 0
    cliffhangerNaikCount = 0
    lastTrollBy = undefined
  }

  function enterFailSplash(by?: string) {
    completedTurn = Boolean(climber && !isDemoClimber(climber))
    runState = 'FAIL_SPLASH'
    stateRemainingMs = Math.round(sessionCfg.closingDurationsSec.failSplash * 1000)
    heightM = 0
    cliffhangerActive = false
    cliffhangerMs = 0
    lastOutcome = {kind: 'fail', climber: climber?.username ?? 'Pemanjat', ...(by ? {by} : {})}
    if (climber && !climber.id.startsWith('demo-')) {
      const st = getViewerStat(climber.id)
      st.attempts += 1
      st.fails += 1
    }
  }

  function enterWinSummit() {
    completedTurn = Boolean(climber && !isDemoClimber(climber))
    runState = 'WIN_SUMMIT'
    stateRemainingMs = Math.round(sessionCfg.closingDurationsSec.winSummit * 1000)
    heightM = MAX_HEIGHT_M
    cliffhangerActive = false
    cliffhangerMs = 0
    const prize = pickPrize17an(winCounter++)
    const winnerName = climber?.username ?? 'Pemanjat'
    lastOutcome = {kind: 'win', climber: winnerName, prize: prize.label}
    if (climber && !climber.id.startsWith('demo-')) {
      getViewerStat(climber.id).attempts += 1
    }
    const key = climber?.id ?? winnerName.toLowerCase()
    const prev = hofMap.get(key)
    const mult = currentPhaseSpec().scoreMultiplier * (goldenRoundMs > 0 ? 2 : 1)
    hofMap.set(key, {username: winnerName, wins: (prev?.wins ?? 0) + mult, bestPrize: prize.label})
    const top = [...hofMap.entries()].sort((a, b) => b[1].wins - a[1].wins)[0]
    if (top && top[0] !== currentChampId) {
      if (currentChampId) {
        crownCoup = {username: top[1].username, prevLeader: currentChampName, eventId: `pp-coup-${++hypeSeq}`}
        crownCoupMs = 4500
      }
      currentChampId = top[0]
      currentChampName = top[1].username
    }
  }

  function enterHandover() {
    runState = 'HANDOVER'
    stateRemainingMs = Math.round(sessionCfg.closingDurationsSec.handover * 1000)
    // Oli turun 40% dari kadar sebelumnya agar adil untuk pemanjat baru (GDD §5.3)
    oilLevel = clampOil(Math.max(currentPhaseSpec().baseOilPct, Math.round(oilLevel * 0.6)))
  }

  function rescueCliffhanger() {
    cliffhangerActive = false
    cliffhangerMs = 0
    cliffhangerNaikCount = 0
    heightM = clampHeight(heightM + CLIFFHANGER_RESCUE_JUMP_M)
    if (heightM >= MAX_HEIGHT_M) enterWinSummit()
  }

  function executeCombatGift(item: BufferedGift, forceSummit = false) {
    if (runState !== 'CLIMBING' || !climber) { giftBuffer.push(item); return }
    activeGift = {
      eventId: item.eventId,
      key: item.mapped.key,
      side: item.mapped.side,
      username: item.senderName,
      giftName: item.giftName,
      count: item.count,
      ...(item.cameraMode ? {cameraMode: item.cameraMode} : {})
    }
    activeGiftMs = 3500

    if (item.heightNudge !== undefined) {
      heightM = clampHeight(heightM + item.heightNudge)
      if (heightM >= MAX_HEIGHT_M) enterWinSummit()
      return
    }

    if (forceSummit) {
      cliffhangerActive = false
      cliffhangerMs = 0
      cliffhangerNaikCount = 0
      shieldMs = Math.max(shieldMs, 6000)
      heightM = MAX_HEIGHT_M
      enterWinSummit()
      return
    }

    if (item.forceCliffhangerSec && item.forceCliffhangerSec > 0 && shieldMs <= 0 && !cliffhangerActive) {
      cliffhangerActive = true
      cliffhangerMs = Math.round(item.forceCliffhangerSec * 1000)
      cliffhangerNaikCount = 0
      oilLevel = clampOil(oilLevel + 15)
      return
    }

    // Saat sedang cliffhanger: Helper menyelamatkan, Troll menjatuhkan langsung!
    if (cliffhangerActive) {
      if (item.mapped.side === 'helper') {
        rescueCliffhanger()
        return
      }
      if (item.mapped.key !== 'kacamata' && item.mapped.key !== 'confetti' && shieldMs <= 0) {
        enterFailSplash(item.senderName)
        return
      }
    }

    const delta = computeGiftPhysics(item.mapped.key, item.count, heightM, shieldMs > 0)
    if (item.mapped.side === 'troll' && !delta.blockedByShield && delta.heightDelta < 0) {
      lastTrollBy = item.senderName
    }
    if (delta.oilDelta !== 0) oilLevel = clampOil(oilLevel + delta.oilDelta)
    if (delta.shieldSec > 0) shieldMs = Math.max(shieldMs, delta.shieldSec * 1000)
    if (delta.boostSec > 0) boostMs = Math.max(boostMs, delta.boostSec * 1000)
    if (delta.goldenRoundSec > 0) goldenRoundMs = Math.max(goldenRoundMs, delta.goldenRoundSec * 1000)

    if (delta.instantSummit) {
      enterWinSummit()
      return
    }
    if (delta.heightDelta !== 0) {
      heightM = clampHeight(heightM + delta.heightDelta)
    }
    if (heightM >= MAX_HEIGHT_M) {
      enterWinSummit()
      return
    }
    if (heightM <= 0) {
      enterFailSplash(lastTrollBy ?? item.senderName)
      return
    }
    if (delta.triggerCliffhanger && !cliffhangerActive) {
      cliffhangerActive = true
      cliffhangerMs = Math.round(currentPhaseSpec().cliffhangerSec * 1000)
      cliffhangerNaikCount = 0
    }
  }

  function applyHypeBursts(bursts: PanjatHypeBurst[], deferNonFinale = false) {
    if (bursts.length === 0) return
    if (bursts.some(b => b.isFinale)) goldenRoundMs = Math.max(goldenRoundMs, C.feverDurationSec * 1000)
    // Eksekusi puncak tertinggi dari lonjakan ini agar Lv.2/Lv.3 Troll tidak membatalkan Lv.5 Finale
    const top = bursts[bursts.length - 1]
    const mapped = resolvePanjatGift(top.giftKey)
    const item: BufferedGift = {
      eventId: `pp-hype-${top.wave}-${top.level}-${++hypeSeq}`,
      mapped,
      senderId: top.finisher.toLowerCase(),
      senderName: top.finisher,
      giftName: `Lv.${top.level} · ${top.label}`,
      count: 1,
      cameraMode: top.cameraMode,
      ...(top.level === 3 ? {forceCliffhangerSec: 2} : {})
    }
    if (runState === 'CLIMBING' && (!deferNonFinale || top.isFinale)) {
      if (!climber) assignNextClimber(true)
      executeCombatGift(item, false)
    } else {
      giftBuffer.push(item)
    }
  }

  return {
    hostAction(action) {
      const command = /^pp-(resume|extend|read)-(\d+)(?:-(\d+))?$/.exec(action)
      if (command) {
        if (liveSessionState().phase === 'closed') return false
        const id = Number(command[2])
        if (command[1] === 'extend') return control.extend(id)
        if (command[1] === 'resume') {
          if (!control.resume(id)) return false
          reading = undefined
          readingComments = []
          runState = 'CLIMBING'
          assignNextClimber()
          return true
        }
        if (control.snapshot().id !== id || control.snapshot().phase !== 'break-reading') return false
        const selected = readingComments.find(c => c.id === Number(command[3]))
        if (!selected || readCommentIds.has(selected.id)) return false
        readCommentIds.add(selected.id)
        reading = selected
        return true
      }
      if (action === 'pp-trigger-ready-qa') {
        if (liveSessionState().phase === 'closed') return false
        if (runState === 'CALLING' || runState === 'COUNTDOWN' || runState === 'BREAK') return false
        if (climber && !isDemoClimber(climber) && runState === 'CLIMBING') return false
        if (!control.triggerReadyQaBreak()) return false
        climber = null
        completedTurn = false
        reading = undefined
        readingComments = []
        readCommentIds.clear()
        runState = 'BREAK'
        return true
      }
      if (action !== 'close-soon') return false
      const live = liveSessionState()
      if (live.phase === 'closed') return false
      sessionDurationMs = elapsedMs + CLOSING_WINDOW_MS
      return true
    },
    onEvent(e) {
      if (liveSessionState().phase === 'closed') return 'ignored'
      const text = (e.user.username + ' ' + (e.type === 'COMMENT' ? e.data.message : e.type === 'GIFT' ? e.data.giftName ?? '' : '')).toLowerCase()
      if (blocked.some(w => text.includes(w))) {
        explain?.('blocked')
        return 'ignored'
      }
      const eventKey = e.source + ':' + e.id
      if (seenEvents.has(eventKey)) return 'ignored'
      seenEvents.add(eventKey)
      if (seenEvents.size > 4096) seenEvents.delete(seenEvents.values().next().value!)
      if (e.type === 'JOIN') {
        const joinEnabled = activePreset.interaction?.joinEnabled ?? true
        const joinCooldownSec = activePreset.interaction?.joinCooldownSec ?? 10
        const p0Busy = Boolean(activeGift || runState === 'WIN_SUMMIT' || control.snapshot().phase.startsWith('break-'))
        let isReturning = false
        try {
          isReturning = (viewerStore?.find('panjat-pinang', sourceMode, e.user.id)?.visits ?? 0) > 0
        } catch {}
        const cue = social.tryGreetJoin(e.user.id, e.user.username, elapsedMs, joinEnabled, joinCooldownSec, isReturning, p0Busy)
        return cue ? 'accepted' : 'ignored'
      }
      if (e.type === 'LIKE') {
        if (control.confirmByLike(e.user.id)) { runState = 'COUNTDOWN'; return 'accepted' }
        const breakLike = control.likes(e.data.count)
        const liked = likeTracker.add(e.user.id, e.data.count)
        if (liked.awardedPoints > 0 && (activePreset.giftPoints ?? true)) {
          addSultanScore(e.user.id, e.user.username, liked.awardedPoints)
        }
        if (breakLike || activePreset.giftMode === 'v1-legacy') return 'accepted'
        if (runState === 'CLIMBING' && climber) {
          const isSelf = e.user.id === climber.id
          const microM = likeFuel.consume(e.data.count, e.timestamp, isSelf)
          if (microM > 0) {
            heightM = clampHeight(heightM + microM)
            if (!isSelf && oilLevel > 0) oilLevel = clampOil(oilLevel - 0.35)
            likeFuelPulse = {id: `lf-${++likeFuelPulseSeq}`, username: e.user.username, boostM: microM}
            boostFeed.push({userId: e.user.id, username: e.user.username, kind: isSelf ? 'self-tap' : 'tap', count: e.data.count, boostM: microM}, elapsedMs)
            if (heightM >= MAX_HEIGHT_M) enterWinSummit()
          }
        }
        const bursts = hype.addLikes(e.user.username, e.data.count, runState === 'CLIMBING')
        const rewards = hype.consumeLikeRewards()
        // Lap Kapur Bersama: target adaptif tercapai -> oli -8% & dorong +0.5m (BUKAN untuk daftar antrian!)
        if (rewards > 0 && runState === 'CLIMBING' && climber) {
          const lm = C.freeInteractions.likeMilestone
          oilLevel = clampOil(oilLevel - lm.oilReducePct * rewards)
          heightM = clampHeight(heightM + lm.pushHeightM * rewards)
          if (heightM >= MAX_HEIGHT_M) enterWinSummit()
        }
        applyHypeBursts(bursts)
        return 'accepted'
      }
      if (e.type === 'FOLLOW') {
        if (activePreset.giftMode === 'v1-legacy') return 'ignored'
        const fCfg = C.freeInteractions.follow
        addSultanScore(e.user.id, e.user.username, fCfg.score)
        if (runState === 'CLIMBING' && climber && climber.id === e.user.id) {
          climber.chalkBonusPct = Math.min(50, climber.chalkBonusPct + fCfg.staminaBonusPct)
        } else {
          queue.enqueue({id: e.user.id, username: e.user.username}, {source: 'fast-track', staminaBonusPct: fCfg.staminaBonusPct})
          if (canTakePoleNow()) assignNextClimber(true)
        }
        applyHypeBursts(hype.addFollow(e.user.username, runState === 'CLIMBING'))
        return 'accepted'
      }
      if (e.type === 'SHARE') {
        if (activePreset.giftMode === 'v1-legacy') return 'ignored'
        const sCfg = C.freeInteractions.share
        addSultanScore(e.user.id, e.user.username, sCfg.score)
        if (runState === 'CLIMBING' && climber && climber.id === e.user.id) {
          shieldMs = Math.max(shieldMs, sCfg.shieldSec * 1000)
        } else {
          queue.enqueue({id: e.user.id, username: e.user.username}, {source: 'fast-track', shieldSec: sCfg.shieldSec})
          if (canTakePoleNow()) assignNextClimber(true)
        }
        applyHypeBursts(hype.addShare(e.user.username, runState === 'CLIMBING'))
        return 'accepted'
      }
      if (e.type === 'COMMENT') {
        if (control.confirm(e.user.id, e.data.message)) { runState = 'COUNTDOWN'; return 'accepted' }
        if (parsePanjatChatCommand(e.data.message) === 'keluar' && pendingClimber?.id === e.user.id) {
          control.cancelCall()
          queue.releaseReservation(false)
          pendingClimber = null
          lastMissed = undefined
          enterHandover()
          return 'accepted'
        }
        social.recordVipBubble(activePreset.vipBubblesEnabled !== false, queue.list(), e.user.id, e.user.username, e.data.message)
        const menuNum = parsePanjatMenuNumber(e.data.message)
        if (parsePanjatGimmick(e.data.message) === 'protes') {
          emitChatCue('emote', e.user.username, likeTracker.nextProtesDetail())
          return 'accepted'
        }
        const normalizedMsg = menuNum ?? e.data.message
        const cmd = parsePanjatChatCommand(normalizedMsg)
        let acceptedComment = false
        if (!cmd && !menuNum && !parsePanjatGimmick(normalizedMsg) && !parsePanjatWeatherVote(normalizedMsg)) {
          acceptedComment = control.comment(e.user.id, e.data.message)
          if (control.snapshot().phase === 'break-reading' && e.data.message.trim().toUpperCase() !== 'HADIR') {
            readingComments = [...readingComments, {id: ++commentSeq, username: e.user.username, text: e.data.message}].slice(-20)
            acceptedComment = true
          }
        }
        const isV3 = activePreset.giftMode !== 'v1-legacy'
        // PINANG pada V3/V1 memanggil peserta nyata melalui HADIR, termasuk pengganti demo.
        if (cmd === 'pinang') {
          if (isV3) addSultanScore(e.user.id, e.user.username, C.freeInteractions.chatRegisterKeyword.score)
          let tookPole = false
          if (runState !== 'CLIMBING' || !climber || climber.id !== e.user.id) {
            const outcome = queue.enqueue({id: e.user.id, username: e.user.username}, {source: 'pinang'})
            if (canTakePoleNow()) {
              assignNextClimber(true)
              tookPole = climber?.id === e.user.id
            }
            if (isV3) {
              const stat = getViewerStat(e.user.id)
              if (outcome.status === 'chalk-boost' && stat.paidCoins === 0) {
                emitQueueVoiceCue('duplicate-nudge', e.user.id, e.user.username, stat.attempts + 1)
              } else if ((outcome.status === 'queued' || outcome.status === 'pooled') && stat.paidCoins === 0) {
                if (stat.attempts === 1) {
                  emitQueueVoiceCue('soft-gift-2nd', e.user.id, e.user.username, 2)
                } else if (stat.attempts >= 2) {
                  emitQueueVoiceCue('soft-gift-3rd', e.user.id, e.user.username, stat.attempts + 1)
                }
              }
            }
          }
          emitChatCue('pinang', e.user.username, tookPole ? 'langsung naik tiang!' : 'masuk antrean manjat!')
          if (isV3) applyHypeBursts(hype.addPinang(e.user.username, runState === 'CLIMBING'))
          return 'accepted'
        }
        if (cmd === 'naik') {
          if (!isV3) {
            queue.registerFreeFallback({id: e.user.id, username: e.user.username})
            if (canTakePoleNow()) assignNextClimber(true)
          } else if (!climber && runState === 'CLIMBING') {
            // Jika tiang benar-benar kosong (autoDemo=false), pengetik NAIK langsung naik agar tidak sia-sia
            queue.enqueue({id: e.user.id, username: e.user.username}, {source: 'pinang'})
            assignNextClimber(true)
          }
          const boost = boostMs > 0 ? 1.5 : 1
          const stepM = activePreset.chatUpHeightM ?? (isV3 ? C.freeInteractions.chatDuelKeywords.upHeightM : 0.55)
          if (runState === 'CLIMBING' && climber) {
            if (cliffhangerActive) {
              cliffhangerNaikCount += 1
              if (cliffhangerNaikCount >= CLIFFHANGER_NAIK_NEEDED) rescueCliffhanger()
            } else {
              heightM = clampHeight(heightM + stepM * boost)
              if (heightM >= MAX_HEIGHT_M) enterWinSummit()
            }
          }
          emitChatCue('naik', e.user.username, `dorong NAIK +${(stepM * boost).toFixed(2)}m!`)
          boostFeed.push({userId: e.user.id, username: e.user.username, kind: 'naik', count: 1, boostM: Number((stepM * boost).toFixed(2))}, elapsedMs)
          if (isV3) {
            applyHypeBursts(hype.addNaik(e.user.username, runState === 'CLIMBING'))
          }
          return 'accepted'
        }
        if (cmd === 'licin') {
          const oilAdd = activePreset.chatDownOilPct ?? (isV3 ? C.freeInteractions.chatDuelKeywords.downOilPct : 5)
          if (runState === 'CLIMBING' && climber && shieldMs <= 0) {
            lastTrollBy = e.user.username
            oilLevel = clampOil(oilLevel + oilAdd)
            heightM = clampHeight(heightM - (activePreset.chatDownHeightM ?? (isV3 ? C.freeInteractions.chatDuelKeywords.downHeightM : 0.4)))
            if (heightM <= 0) enterFailSplash(e.user.username)
          }
          emitChatCue('licin', e.user.username, `siram oli LICIN (+${oilAdd}%)!`)
          boostFeed.push({userId: e.user.id, username: e.user.username, kind: 'licin', count: 1}, elapsedMs)
          if (isV3) {
            applyHypeBursts(hype.addLicin(e.user.username, runState === 'CLIMBING'))
          }
          return 'accepted'
        }
        if (cmd === 'kapur') {
          if (kapurCooldownMs > 0) return 'ignored'
          kapurCooldownMs = 2000
          oilLevel = clampOil(oilLevel - 4)
          emitChatCue('kapur', e.user.username, 'gosok KAPUR (-4% oli)!')
          boostFeed.push({userId: e.user.id, username: e.user.username, kind: 'kapur', count: 1}, elapsedMs)
          return 'accepted'
        }
        if (cmd === 'keluar') {
          if (runState === 'CLIMBING' && climber && climber.id === e.user.id) {
            completedTurn = !isDemoClimber(climber)
            enterHandover()
            emitChatCue('keluar', e.user.username, 'turun dari tiang, giliran berikutnya!')
            return 'accepted'
          }
          if (queue.removeUser(e.user.id)) {
            emitChatCue('keluar', e.user.username, 'keluar dari antrean')
            return 'accepted'
          }
          return 'ignored'
        }
        const wVote = parsePanjatWeatherVote(normalizedMsg)
        if (wVote) {
          return social.voteWeather(e.user.id, e.user.username, wVote, emitChatCue) ? 'accepted' : 'ignored'
        }
        const cEmote = parsePanjatCrowdEmote(normalizedMsg)
        if (cEmote) {
          return social.triggerEmote(e.user.username, cEmote, emitChatCue) ? 'accepted' : (acceptedComment ? 'accepted' : 'ignored')
        }
        if (acceptedComment) return 'accepted'
        explain?.('other')
        return 'ignored'
      }
      if (e.type === 'GIFT') {
        if (activePreset.giftId && activePreset.giftId !== e.data.giftId) return 'ignored'
        const mapped = resolvePanjatGift(e.data.giftId, e.data.giftName, e.data.coins)
        const unitCoins = typeof e.data.coins === 'number' ? e.data.coins : mapped.coins
        const eventCoins = unitCoins * e.data.count
        totalCoins += eventCoins
        if (e.source === 'tikfinity' && typeof e.data.coins === 'number') verifiedCoins += eventCoins
        giftCount += e.data.count
        giftEvents += 1
        const giftName = e.data.giftName?.trim() || mapped.label
        if (!topGift || eventCoins > topGift.coins) topGift = {name: giftName, coins: eventCoins}
        const isV3 = activePreset.giftMode !== 'v1-legacy'
        const item: BufferedGift = {eventId: e.id, mapped, senderId: e.user.id, senderName: e.user.username, giftName, count: e.data.count}

        // Mode V1 Klasik (14 Gift & tiket Rose/Parfum lama)
        if (!isV3) {
          if (mapped.queueTicket) {
            const isVip = mapped.queueTicket === 'vip'
            if (runState === 'CLIMBING' && climber && climber.id === e.user.id) {
              if (runState === 'CLIMBING') executeCombatGift(item)
              else giftBuffer.push(item)
            } else {
              queue.enqueue({id: e.user.id, username: e.user.username}, {vip: isVip})
              if (canTakePoleNow()) assignNextClimber(true)
            }
            return 'accepted'
          }
          if (runState === 'CLIMBING') {
            if (!climber) assignNextClimber(true)
            executeCombatGift(item)
          } else {
            giftBuffer.push(item)
          }
          return 'accepted'
        }

        // Mode V3 Universal Akumulatif: Poin Sultan + Tiket Antrian Universal sesuai Tier Koin
        const giftStat = getViewerStat(e.user.id)
        giftStat.paidCoins += eventCoins
        if (activePreset.giftPoints ?? true) addSultanScore(e.user.id, e.user.username, eventCoins * C.universalCoinToScore)
        const isVipTier = eventCoins >= C.queue.vipMinCoins
        if (runState === 'CLIMBING' && climber && climber.id === e.user.id) {
          if (isVipTier) shieldMs = Math.max(shieldMs, C.queue.vipShieldSec * 1000)
          else climber.chalkBonusPct = Math.min(50, climber.chalkBonusPct + 10)
        } else {
          queue.enqueue(
            {id: e.user.id, username: e.user.username},
            isVipTier
              ? {source: 'vip', coins: eventCoins, shieldSec: C.queue.vipShieldSec}
              : {source: 'gift', coins: eventCoins}
          )
          if (canTakePoleNow()) assignNextClimber(true)
        }

        const bursts = hype.addGift(e.user.username, eventCoins, runState === 'CLIMBING')
        const isSig = isPanjatSignatureBypass(mapped.key)
        if (isSig) {
          if (runState === 'CLIMBING') {
            if (!climber) assignNextClimber(true)
            executeCombatGift(item)
          } else {
            giftBuffer.push(item)
          }
          if (bursts.length > 0) applyHypeBursts(bursts, true)
          return 'accepted'
        }

        // Tier 1 non-bypass: bantu dorong pemanjat +(koin * 0.25m) saat tidak memicu burst lebih besar
        if (!isVipTier && !isSig && bursts.length === 0 && eventCoins >= 1) {
          emitQueueVoiceCue('rose-thanks', e.user.id, e.user.username, Math.max(1, giftStat.attempts + 1), eventCoins)
        }
        if (!isVipTier && !isSig && bursts.length === 0 && ['CALLING', 'COUNTDOWN', 'BREAK'].includes(runState)) {
          giftBuffer.push({...item, heightNudge: Math.min(C.queue.tier1MaxPushM, eventCoins * C.queue.tier1PushPerCoinM)})
          return 'accepted'
        }
        if (!isVipTier && runState === 'CLIMBING' && climber && bursts.length === 0) {
          const nudge = Math.min(C.queue.tier1MaxPushM, eventCoins * C.queue.tier1PushPerCoinM)
          heightM = clampHeight(heightM + nudge)
          activeGift = {eventId: e.id, key: mapped.key, side: mapped.side, username: e.user.username, giftName, count: e.data.count}
          activeGiftMs = 2800
          if (heightM >= MAX_HEIGHT_M) enterWinSummit()
          return 'accepted'
        }

        if (bursts.length > 0) {
          applyHypeBursts(bursts)
        } else if (runState === 'CLIMBING') {
          if (!climber) assignNextClimber(true)
          executeCombatGift(item)
        } else {
          giftBuffer.push(item)
        }
        return 'accepted'
      }
      return 'ignored'
    },
    configure(value) {
      if (!isPanjatLiveRules(value)) return false
      activePreset = mergePanjatLiveRules(activePreset, value)
      likeFuel.configure({batchSize: activePreset.likeBatchSize, supporterBoostM: activePreset.likeSupporterBoostM, selfBoostM: activePreset.likeSelfBoostM})
      if (value.sessionDurationSec !== undefined) {
        sessionDurationMs = Math.max(0, value.sessionDurationSec * 1000)
      }
      if (value.hypeOverflowCap !== undefined) hype.setOverflowMode(value.hypeOverflowCap)
      control.configure(activePreset.sessionBreak ?? {})
      const effectiveDurMin = sessionDurationMs > 0 ? Math.max(4, Math.round(sessionDurationMs / 60_000)) : activePreset.durationMinutes
      sessionCfg = buildSessionConfig(effectiveDurMin)
      return true
    },
    tick(ms) {
      if (ms <= 0) return false
      const prevLive = liveSessionState()
      const prevSec = Math.floor(elapsedMs / 1000)
      elapsedMs += ms
      if (sessionDurationMs > 0 && elapsedMs > sessionDurationMs) elapsedMs = sessionDurationMs
      const nextLive = liveSessionState()
      let changed = Math.floor(elapsedMs / 1000) !== prevSec || prevLive.phase !== nextLive.phase || prevLive.remainingSec !== nextLive.remainingSec
      if (nextLive.phase === 'closed') { control.close(); pendingClimber = null; queue.releaseReservation(false); reading = undefined; readingComments = []; return changed }

      if (activeGiftMs > 0) {
        activeGiftMs = Math.max(0, activeGiftMs - ms)
        if (activeGiftMs === 0) {
          activeGift = undefined
          changed = true
        }
      }
      if (lastChatCueMs > 0) {
        lastChatCueMs = Math.max(0, lastChatCueMs - ms)
        if (lastChatCueMs === 0) {
          lastChatCue = undefined
          changed = true
        }
      }
      if (kapurCooldownMs > 0) kapurCooldownMs = Math.max(0, kapurCooldownMs - ms)
      if (social.tick(ms, queue.list())) changed = true
      if (goldenRoundMs > 0) {
        goldenRoundMs = Math.max(0, goldenRoundMs - ms)
      }
      if (crownCoupMs > 0) {
        crownCoupMs = Math.max(0, crownCoupMs - ms)
        if (crownCoupMs === 0) { crownCoup = undefined; changed = true }
      }
      if (runState === 'CALLING' || runState === 'COUNTDOWN' || runState === 'BREAK') {
        const transition = control.tick(ms)
        if (transition === 'start-turn') startClimber(queue.reservedClimber() ?? pendingClimber, pendingInitial)
        if (transition === 'call-timeout') {
          lastMissed = pendingClimber?.username
          pendingClimber = null
          lastMissedFinal = queue.releaseReservation(true) === 'missed'
          enterHandover()
        }
        if (transition === 'resume-queue') {
          reading = undefined
          readingComments = []
          runState = 'CLIMBING'
          assignNextClimber()
        }
        return true
      }

      if (activePreset.giftMode !== 'v1-legacy') {
        const prevH = hype.snapshot()
        const hBursts = hype.tick(ms, runState === 'CLIMBING')
        if (hBursts.length) { applyHypeBursts(hBursts); changed = true }
        const nextH = hype.snapshot()
        if (nextH.wave !== prevH.wave || nextH.energy !== prevH.energy ||
            nextH.overflowBank !== prevH.overflowBank || nextH.finaleLockSec !== prevH.finaleLockSec ||
            nextH.likeTarget !== prevH.likeTarget) {
          changed = true
        }
      }

      if (runState === 'FAIL_SPLASH' || runState === 'WIN_SUMMIT') {
        stateRemainingMs = Math.max(0, stateRemainingMs - ms)
        changed = true
        if (stateRemainingMs === 0) enterHandover()
        return changed
      }

      if (runState === 'HANDOVER') {
        stateRemainingMs = Math.max(0, stateRemainingMs - ms)
        changed = true
        if (stateRemainingMs === 0) {
          climber = null
          if (control.finishTurn(completedTurn)) {
            completedTurn = false
            reading = undefined
            readingComments = []
            readCommentIds.clear()
            runState = 'BREAK'
          } else {
            completedTurn = false
            runState = 'CLIMBING'
            assignNextClimber(false)
          }
        }
        return changed
      }

      // runState === 'CLIMBING'
      if (!climber) {
        assignNextClimber(true)
        if (climber) changed = true
        if (runState !== 'CLIMBING') return true
      }

      if (shieldMs > 0) shieldMs = Math.max(0, shieldMs - ms)
      if (boostMs > 0) boostMs = Math.max(0, boostMs - ms)

      // Drain GiftBuffer berjeda 650ms
      const buffered = giftBuffer.tick(ms, runState === 'CLIMBING')
      if (buffered) {
        executeCombatGift(buffered)
        changed = true
        if (runState !== 'CLIMBING') return changed
      }

      if (cliffhangerActive) {
        cliffhangerMs = Math.max(0, cliffhangerMs - ms)
        changed = true
        if (cliffhangerMs === 0) {
          enterFailSplash(lastTrollBy)
        }
        return changed
      }

      // Anti-Macet Fatigue & Turn Limit Timer V3 (default 60 dtk, bisa diatur live 30-120 dtk)
      const isV3 = activePreset.giftMode !== 'v1-legacy'
      const turnCapSec = activePreset.turnLimitSec ?? C.queue.turnHardCapSec
      if (climber && isV3) {
        const prevRem = Math.max(0, Math.ceil(turnCapSec - turnElapsedMs / 1000))
        turnElapsedMs += ms
        const nextRem = Math.max(0, Math.ceil(turnCapSec - turnElapsedMs / 1000))
        if (nextRem !== prevRem) changed = true
        if (turnElapsedMs >= turnCapSec * 1000) {
          enterFailSplash('Waktu Habis')
          return true
        }
      }

      // Profil panjat aktif bot demo anti-loop 27 detik (PP-ANTISTATIC-V2)
      if (climber && isDemoClimber(climber)) {
        const npcDelta = npcPacing.stepClimb(ms, heightM)
        if (npcDelta > 0) { heightM = clampHeight(heightM + npcDelta); changed = true }
      }
      // Melorot alami sesuai Kadar Oli * oilScale + stamina awal + Fatigue Timer V3
      if (climber && shieldMs <= 0 && (!isDemoClimber(climber) || !npcPacing.isHoldingOrClimbing())) {
        const staminaFactor = isV3 ? Math.max(0.5, 1 - climber.chalkBonusPct / 100) : 1
        const oilScale = activePreset.oilScale ?? 1
        const fatigueStart = Math.round(turnCapSec * 0.75)
        const fatigueSlip = isV3
          ? fatigueExtraSlipPerSec(turnElapsedMs / 1000, fatigueStart, turnCapSec)
          : 0
        const slip = (effectiveOilSlipPerSec(oilLevel, turnElapsedMs / 1000) * oilScale * staminaFactor + fatigueSlip) * (ms / 1000)
        const nextH = clampHeight(heightM - slip)
        if (nextH !== heightM) {
          heightM = nextH
          changed = true
          if (heightM <= 0) enterFailSplash(lastTrollBy)
        }
      }
      return changed
    },
    snapshot() {
      const pacing = currentPacing()
      const phase = pacing.spec
      const liveSession = liveSessionState()
      const socialSnap = social.snapshot(activePreset.vipBubblesEnabled ?? true)
      const overrideTod = socialSnap.weatherOverride && socialSnap.weatherOverride.kind !== 'storm' ? socialSnap.weatherOverride.kind : undefined
      const timeOfDay = liveSession.phase === 'closing' || liveSession.phase === 'closed' ? 'night' : (overrideTod ?? phase.timeOfDay)
      return {
        versionTag: 'v3.0.0',
        quality: activePreset.quality,
        runState,
        sessionControl: (() => {
          const {called, ...state} = control.snapshot()
          return {...state, ...(called ? {username: called.username} : {}), comments: readingComments.map(c => ({...c})), reading: reading ? {...reading} : undefined, lastMissed, lastMissedFinal}
        })(),
        stateRemainingSec: Number(((['CALLING', 'COUNTDOWN', 'BREAK'].includes(runState) ? control.snapshot().remainingMs : stateRemainingMs) / 1000).toFixed(1)),
        heightM,
        maxHeightM: MAX_HEIGHT_M,
        oilLevel,
        cliffhanger: {
          active: cliffhangerActive,
          remainingSec: Number((cliffhangerMs / 1000).toFixed(1)),
          rescuesNeeded: Math.max(0, CLIFFHANGER_NAIK_NEEDED - cliffhangerNaikCount)
        },
        climber: climber ? {...climber, shieldSec: Math.ceil(shieldMs / 1000)} : null,
        queue: queue.list(),
        queueMeta: queue.meta(),
        turnElapsedSec: Math.floor(turnElapsedMs / 1000),
        turnMaxSec: activePreset.turnLimitSec ?? C.queue.turnHardCapSec,
        turnRemainingSec: Math.max(0, Math.ceil((activePreset.turnLimitSec ?? C.queue.turnHardCapSec) - turnElapsedMs / 1000)),
        turnUrgency: (() => {
          const cap = activePreset.turnLimitSec ?? C.queue.turnHardCapSec
          const rem = Math.max(0, Math.ceil(cap - turnElapsedMs / 1000))
          return rem <= C.queue.turnSuddenDeathSec ? 'sudden-death' as const : rem <= C.queue.turnWarningSec ? 'warning' as const : 'normal' as const
        })(),
        vipBubblesEnabled: activePreset.vipBubblesEnabled ?? true,
        autoCam: activePreset.autoCam ?? true,
        interaction: {
          mcEnabled: activePreset.interaction?.mcEnabled ?? true,
          turnWarningTts: activePreset.interaction?.turnWarningTts ?? true,
          mcStyle: activePreset.interaction?.mcStyle ?? 'heboh',
          idleCallSec: activePreset.interaction?.idleCallSec ?? 12,
          queueCueCooldownSec: activePreset.interaction?.queueCueCooldownSec ?? 8,
          joinEnabled: activePreset.interaction?.joinEnabled ?? true,
          joinCooldownSec: activePreset.interaction?.joinCooldownSec ?? 10
        },
        vipBubbles: socialSnap.vipBubbles,
        giftBufferCount: giftBuffer.size(),
        phase: {
          id: phase.id,
          label: phase.label,
          timeOfDay,
          scoreMultiplier: phase.scoreMultiplier * (goldenRoundMs > 0 ? 2 : 1),
          wave: pacing.wave,
          elapsedSec: pacing.elapsedSec,
          totalSec: pacing.totalSec
        },
        ...(activeGift ? {activeGift} : {}),
        ...(lastChatCue ? {lastChatCue} : {}),
        ...(socialSnap.weatherVote ? {weatherVote: socialSnap.weatherVote} : {}),
        ...(socialSnap.weatherOverride ? {weatherOverride: {kind: socialSnap.weatherOverride.kind, remainingSec: Math.ceil(socialSnap.weatherOverride.remainingMs / 1000)}} : {}),
        ...(socialSnap.crowdEmote ? {crowdEmote: socialSnap.crowdEmote} : {}),
        ...(socialSnap.queueVoiceCue ? {queueVoiceCue: socialSnap.queueVoiceCue} : {}),
        ...(socialSnap.lastJoinCue ? {lastJoinCue: socialSnap.lastJoinCue} : {}),
        ...(lastOutcome ? {lastOutcome} : {}),
        hallOfFame: [...hofMap.values()].sort((a, b) => b.wins - a.wins).slice(0, 10),
        sultanBoard: [...sultanMap.values()].sort((a, b) => b.score - a.score).slice(0, 3),
        totalWins: winCounter,
        totalLikes: likeTracker.total(),
        giftMode: activePreset.giftMode ?? 'v2-hype',
        giftBoardStyle: activePreset.giftBoardStyle ?? 'book-17an',
        ...(likeFuelPulse ? {likeFuelPulse} : {}),
        ...(boostFeed.snapshot(elapsedMs).length ? {boostFeed: boostFeed.snapshot(elapsedMs)} : {}),
        hype: {...hype.snapshot(), ...(crownCoup ? {crownCoup} : {})},
        giftMenu: panjatGiftMenu(activePreset.giftId),
        liveSession,
        coinStats: {totalCoins, verifiedCoins, giftCount, giftEvents, ...(topGift ? {topGift} : {})},
        audio: {
          tts: activePreset.tts ?? true,
          ttsEngine: activePreset.ttsEngine ?? 'neural-edge',
          sfxVolume: activePreset.sfxVolume ?? 80,
          ambienceMode: activePreset.ambienceMode ?? 'auto',
          ambienceVolume: activePreset.ambienceVolume ?? 45
        }
      }
    }
  }
}
