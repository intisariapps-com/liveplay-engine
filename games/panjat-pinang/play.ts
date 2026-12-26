import type {GamePlugin} from '../../packages/game-sdk/index.ts'
import type {PanjatClimber, PanjatRunState, PanjatState} from '../../packages/client/panjat-pinang.ts'
import {panjatGiftMenu, resolvePanjatGift, type PanjatGiftEntry} from './gifts.ts'
import {buildSessionConfig, isPanjatLiveRules, panjatDefaults, type PanjatPreset} from './preset.ts'
import {resolvePacingPhase} from './pacing.ts'
import {createClimberQueue, createGiftBuffer} from './queue.ts'
import {
  CLIFFHANGER_NAIK_NEEDED,
  CLIFFHANGER_RESCUE_JUMP_M,
  MAX_HEIGHT_M,
  START_HEIGHT_M,
  clampHeight,
  clampOil,
  computeGiftPhysics,
  oilSlipRatePerSec,
  pickPrize17an
} from './physics.ts'

type BufferedGift = {
  eventId: string
  mapped: PanjatGiftEntry
  senderId: string
  senderName: string
  giftName: string
  count: number
}

/**
 * Domain Panjat Pinang 3D V2 (v0.2.0-beta):
 * - Antrian 1 koin Rose, VIP Salip 20 koin Parfum + shield 3 dtk, fallback NAIK.
 * - Fisika tiang 15m, Kadar Oli 0–100%, Cliffhanger 1 tangan, 5 Hadiah 17-an.
 * - 4-State Closing Machine (CLIMBING / FAIL_SPLASH 4s / WIN_SUMMIT 5s / HANDOVER 2s) + Gift Buffer.
 */
export function panjatPinang(
  preset: PanjatPreset = panjatDefaults,
  explain?: (reason: 'blocked' | 'other' | 'cooldown') => void
): GamePlugin<PanjatState> & {hostAction(action: 'close-soon'): boolean} {
  let activePreset = {...preset}
  let sessionCfg = buildSessionConfig(activePreset.durationMinutes)
  const blocked = activePreset.blocked.toLowerCase().split(',').map(w => w.trim()).filter(Boolean)

  const queue = createClimberQueue()
  const giftBuffer = createGiftBuffer<BufferedGift>()
  const hofMap = new Map<string, {username: string; wins: number; bestPrize: string}>()

  const CLOSING_WINDOW_MS = 30000
  let sessionDurationMs = Math.max(0, (activePreset.sessionDurationSec ?? 0) * 1000)
  let elapsedMs = 0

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
  let lastOutcome: PanjatState['lastOutcome']

  function currentPacing() {
    return resolvePacingPhase(sessionCfg, Math.floor(elapsedMs / 1000))
  }

  function currentPhaseSpec() {
    return currentPacing().spec
  }

  function assignNextClimber(initial = false) {
    const next = queue.popNext(activePreset.autoDemo)
    climber = next
    if (next) {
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
    cliffhangerActive = false
    cliffhangerMs = 0
    cliffhangerNaikCount = 0
    lastTrollBy = undefined
  }

  function enterFailSplash(by?: string) {
    runState = 'FAIL_SPLASH'
    stateRemainingMs = Math.round(sessionCfg.closingDurationsSec.failSplash * 1000)
    heightM = 0
    cliffhangerActive = false
    cliffhangerMs = 0
    lastOutcome = {kind: 'fail', climber: climber?.username ?? 'Pemanjat', ...(by ? {by} : {})}
  }

  function enterWinSummit() {
    runState = 'WIN_SUMMIT'
    stateRemainingMs = Math.round(sessionCfg.closingDurationsSec.winSummit * 1000)
    heightM = MAX_HEIGHT_M
    cliffhangerActive = false
    cliffhangerMs = 0
    const prize = pickPrize17an(winCounter++)
    const winnerName = climber?.username ?? 'Pemanjat'
    lastOutcome = {kind: 'win', climber: winnerName, prize: prize.label}
    const key = climber?.id ?? winnerName.toLowerCase()
    const prev = hofMap.get(key)
    const mult = currentPhaseSpec().scoreMultiplier * (goldenRoundMs > 0 ? 2 : 1)
    hofMap.set(key, {username: winnerName, wins: (prev?.wins ?? 0) + mult, bestPrize: prize.label})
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

  function executeCombatGift(item: BufferedGift) {
    activeGift = {
      eventId: item.eventId,
      key: item.mapped.key,
      side: item.mapped.side,
      username: item.senderName,
      giftName: item.giftName,
      count: item.count
    }
    activeGiftMs = 3500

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

  return {
    hostAction(action) {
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
      if (e.type === 'COMMENT') {
        const msg = e.data.message.trim().toLowerCase()
        if (msg === 'naik' || /\bnaik\b/.test(msg)) {
          queue.registerFreeFallback({id: e.user.id, username: e.user.username})
          if (!climber && runState === 'CLIMBING') assignNextClimber(true)
          if (runState === 'CLIMBING') {
            if (cliffhangerActive) {
              cliffhangerNaikCount += 1
              if (cliffhangerNaikCount >= CLIFFHANGER_NAIK_NEEDED) rescueCliffhanger()
            } else {
              const boost = boostMs > 0 ? 1.5 : 1
              heightM = clampHeight(heightM + 0.25 * boost)
              if (heightM >= MAX_HEIGHT_M) enterWinSummit()
            }
          }
          return 'accepted'
        }
        if (msg === 'licin' || /\blicin\b/.test(msg)) {
          if (runState === 'CLIMBING' && shieldMs <= 0) {
            lastTrollBy = e.user.username
            oilLevel = clampOil(oilLevel + 3)
            heightM = clampHeight(heightM - 0.22)
            if (heightM <= 0) enterFailSplash(e.user.username)
          }
          return 'accepted'
        }
        explain?.('other')
        return 'ignored'
      }
      if (e.type === 'GIFT') {
        if (activePreset.giftId && activePreset.giftId !== e.data.giftId) return 'ignored'
        const mapped = resolvePanjatGift(e.data.giftId, e.data.giftName)
        const unitCoins = typeof e.data.coins === 'number' ? e.data.coins : mapped.coins
        const eventCoins = unitCoins * e.data.count
        totalCoins += eventCoins
        if (e.source === 'tikfinity' && typeof e.data.coins === 'number') verifiedCoins += eventCoins
        giftCount += e.data.count
        giftEvents += 1
        const giftName = e.data.giftName?.trim() || mapped.label
        if (!topGift || eventCoins > topGift.coins) topGift = {name: giftName, coins: eventCoins}

        // Tiket Antrian (Rose 1k / Parfum VIP 20k)
        if (mapped.queueTicket) {
          const isVip = mapped.queueTicket === 'vip'
          if (climber && climber.id === e.user.id) {
            // Pengirim adalah pemanjat aktif -> jadi dorongan langsung!
            const item: BufferedGift = {eventId: e.id, mapped, senderId: e.user.id, senderName: e.user.username, giftName, count: e.data.count}
            if (runState === 'CLIMBING') executeCombatGift(item)
            else giftBuffer.push(item)
          } else {
            queue.enqueue({id: e.user.id, username: e.user.username}, {vip: isVip})
            if (!climber && runState === 'CLIMBING') assignNextClimber(true)
          }
          return 'accepted'
        }

        // Gift Helper/Troll lainnya -> langsung eksekusi di CLIMBING atau masuk GiftBuffer saat penutup
        const item: BufferedGift = {eventId: e.id, mapped, senderId: e.user.id, senderName: e.user.username, giftName, count: e.data.count}
        if (runState === 'CLIMBING') {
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
      activePreset = {
        ...activePreset,
        ...(value.durationMinutes !== undefined ? {durationMinutes: value.durationMinutes} : {}),
        ...(value.autoDemo !== undefined ? {autoDemo: value.autoDemo} : {}),
        ...(value.cooldown !== undefined ? {cooldown: value.cooldown} : {}),
        ...(value.sessionDurationSec !== undefined ? {sessionDurationSec: value.sessionDurationSec} : {}),
        ...(value.autoKillLiveStudio !== undefined ? {autoKillLiveStudio: value.autoKillLiveStudio} : {})
      }
      if (value.sessionDurationSec !== undefined) {
        sessionDurationMs = Math.max(0, value.sessionDurationSec * 1000)
      }
      sessionCfg = buildSessionConfig(activePreset.durationMinutes)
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
      if (nextLive.phase === 'closed') return changed

      if (activeGiftMs > 0) {
        activeGiftMs = Math.max(0, activeGiftMs - ms)
        if (activeGiftMs === 0) {
          activeGift = undefined
          changed = true
        }
      }
      if (goldenRoundMs > 0) {
        goldenRoundMs = Math.max(0, goldenRoundMs - ms)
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
          runState = 'CLIMBING'
          assignNextClimber(false)
        }
        return changed
      }

      // runState === 'CLIMBING'
      if (!climber) {
        assignNextClimber(true)
        if (climber) changed = true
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

      // Melorot alami sesuai Kadar Oli (berhenti jika shield aktif atau belum ada pemanjat)
      if (climber && shieldMs <= 0) {
        const slip = oilSlipRatePerSec(oilLevel) * (ms / 1000)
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
      const timeOfDay = liveSession.phase === 'closing' || liveSession.phase === 'closed' ? 'night' : phase.timeOfDay
      return {
        versionTag: 'v1.0.0',
        quality: activePreset.quality,
        runState,
        stateRemainingSec: Number((stateRemainingMs / 1000).toFixed(1)),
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
        ...(lastOutcome ? {lastOutcome} : {}),
        hallOfFame: [...hofMap.values()].sort((a, b) => b.wins - a.wins).slice(0, 10),
        totalWins: winCounter,
        giftMenu: panjatGiftMenu(activePreset.giftId),
        liveSession,
        coinStats: {totalCoins, verifiedCoins, giftCount, giftEvents, ...(topGift ? {topGift} : {})}
      }
    }
  }
}
