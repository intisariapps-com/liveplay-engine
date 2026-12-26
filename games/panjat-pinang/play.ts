import type {GamePlugin} from '../../packages/game-sdk/index.ts'
import type {PanjatState} from '../../packages/client/panjat-pinang.ts'
import {panjatGiftMenu, resolvePanjatGift} from './gifts.ts'
import {buildSessionConfig, isPanjatLiveRules, panjatDefaults, type PanjatPreset} from './preset.ts'

/**
 * Skeleton domain Panjat Pinang 3D (v0.0.0-beta).
 * Fase 1–3 akan mengisi queue.ts, physics.ts, dan pacing.ts tanpa mengubah kontrak snapshot.
 */
export function panjatPinang(
  preset: PanjatPreset = panjatDefaults,
  explain?: (reason: 'blocked' | 'other' | 'cooldown') => void
): GamePlugin<PanjatState> {
  let activePreset = {...preset}
  let sessionCfg = buildSessionConfig(activePreset.durationMinutes)
  const blocked = activePreset.blocked.toLowerCase().split(',').map(w => w.trim()).filter(Boolean)

  let elapsedMs = 0
  let heightM = 1.5
  let oilLevel = sessionCfg.phases[0].baseOilPct
  let totalCoins = 0
  let verifiedCoins = 0
  let giftCount = 0
  let giftEvents = 0
  let topGift: {name: string; coins: number} | undefined
  let activeGift: PanjatState['activeGift']

  return {
    onEvent(e) {
      const text = (e.user.username + ' ' + (e.type === 'COMMENT' ? e.data.message : e.type === 'GIFT' ? e.data.giftName ?? '' : '')).toLowerCase()
      if (blocked.some(w => text.includes(w))) {
        explain?.('blocked')
        return 'ignored'
      }
      if (e.type === 'COMMENT') {
        const msg = e.data.message.trim().toLowerCase()
        if (msg === 'naik' || /\bnaik\b/.test(msg)) {
          heightM = Math.min(15, Number((heightM + 0.25).toFixed(2)))
          return 'accepted'
        }
        if (msg === 'licin' || /\blicin\b/.test(msg)) {
          oilLevel = Math.min(100, oilLevel + 3)
          heightM = Math.max(0, Number((heightM - 0.22).toFixed(2)))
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
        const name = e.data.giftName?.trim() || mapped.label
        if (!topGift || eventCoins > topGift.coins) topGift = {name, coins: eventCoins}
        activeGift = {eventId: e.id, key: mapped.key, side: mapped.side, username: e.user.username, giftName: name, count: e.data.count}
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
        ...(value.cooldown !== undefined ? {cooldown: value.cooldown} : {})
      }
      sessionCfg = buildSessionConfig(activePreset.durationMinutes)
      return true
    },
    tick(ms) {
      const prevSec = Math.floor(elapsedMs / 1000)
      elapsedMs += ms
      return Math.floor(elapsedMs / 1000) !== prevSec
    },
    snapshot() {
      const firstPhase = sessionCfg.phases[0]
      return {
        versionTag: 'v0.0.0-beta',
        quality: activePreset.quality,
        runState: 'CLIMBING',
        stateRemainingSec: 0,
        heightM,
        maxHeightM: 15,
        oilLevel,
        cliffhanger: {active: false, remainingSec: 0, rescuesNeeded: 0},
        climber: null,
        queue: [],
        giftBufferCount: 0,
        phase: {
          id: firstPhase.id,
          label: firstPhase.label,
          timeOfDay: firstPhase.timeOfDay,
          scoreMultiplier: firstPhase.scoreMultiplier,
          wave: 1,
          elapsedSec: Math.floor(elapsedMs / 1000),
          totalSec: sessionCfg.totalDurationMinutes * 60
        },
        ...(activeGift ? {activeGift} : {}),
        hallOfFame: [],
        giftMenu: panjatGiftMenu(activePreset.giftId),
        coinStats: {totalCoins, verifiedCoins, giftCount, giftEvents, ...(topGift ? {topGift} : {})}
      }
    }
  }
}
