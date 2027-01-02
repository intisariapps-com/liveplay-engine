import type {
  PanjatChatCueKind,
  PanjatClimber,
  PanjatCrowdEmoteKind,
  PanjatJoinCue,
  PanjatQueueVoiceCue,
  PanjatQueueVoiceCueKind,
  PanjatState,
  PanjatWeatherKind
} from '../../packages/client/panjat-pinang.ts'

export type PanjatViewerStoreLike = {
  find: (gameId: string, source: 'simulator' | 'tikfinity', userId: string) =>
    {orders: number; visits: number; gifts: number; totalCoins: number} | null | undefined
}

const WEATHER_LABELS: Record<PanjatWeatherKind, string> = {
  day: 'PAGI',
  sunset: 'SORE',
  night: 'MALAM',
  storm: 'HUJAN BADAI'
}

const EMOTE_DETAILS: Record<PanjatCrowdEmoteKind, string> = {
  dance: 'bikin warga desa JOGET!',
  jump: 'bikin arena LOMPAT heboh!',
  cheer: 'teriak SEMANGAT!',
  laugh: 'ketawa bareng warga!'
}

/**
 * Mengelola state sosial non-fisika Panjat Pinang (VIP chat bubbles, vote cuaca,
 * crowd emote, dan sapaan penonton masuk JOIN_NEW / JOIN_RETURNING).
 */
export function createPanjatSocialState(viewerStore?: PanjatViewerStoreLike, sourceMode: 'simulator' | 'tikfinity' = 'simulator') {
  const weatherVotes = new Map<string, PanjatWeatherKind>()
  let weatherVoteBanner: PanjatState['weatherVote']
  let weatherVoteBannerMs = 0
  let weatherOverride: {kind: PanjatWeatherKind; remainingMs: number} | undefined
  let weatherCooldownMs = 0

  let crowdEmote: PanjatState['crowdEmote']
  let crowdEmoteMs = 0
  let crowdEmoteCooldownMs = 0
  let emoteSeq = 0

  let vipBubbles: {id: string; userId: string; username: string; text: string; remainingMs: number}[] = []
  let vipBubbleSeq = 0

  let lastJoinCue: PanjatJoinCue | undefined
  let lastJoinCueMs = 0
  let joinSeq = 0
  let lastJoinAtMs = -Infinity
  const greetedUsers = new Set<string>()

  const SOFT_PROMPT_USER_COOLDOWN_MS = 45000
  const viewerSession = new Map<string, {attempts: number; fails: number; paidCoins: number; lastSoftPromptMs: number}>()
  let queueVoiceCue: PanjatQueueVoiceCue | undefined
  let queueVoiceCueMs = 0
  let queueCueSeq = 0

  function getViewerStat(userId: string) {
    let stat = viewerSession.get(userId)
    if (!stat) {
      let attempts = 0, paidCoins = 0
      try {
        const prof = viewerStore?.find('panjat-pinang', sourceMode, userId)
        if (prof) {
          attempts = Math.max(prof.orders, prof.visits > 0 ? prof.visits : 0)
          paidCoins = prof.totalCoins + (prof.gifts > 0 ? 1 : 0)
        }
      } catch {}
      stat = {attempts, fails: 0, paidCoins, lastSoftPromptMs: -Infinity}
      viewerSession.set(userId, stat)
    }
    return stat
  }

  return {
    getViewerStat,
    emitQueueVoiceCue(kind: PanjatQueueVoiceCueKind, userId: string, username: string, attempt: number, elapsedMs: number, coins?: number) {
      const stat = getViewerStat(userId)
      if (kind !== 'rose-thanks') {
        if (elapsedMs - stat.lastSoftPromptMs < SOFT_PROMPT_USER_COOLDOWN_MS) return
        stat.lastSoftPromptMs = elapsedMs
      }
      queueVoiceCue = {
        eventId: `pp-qcue-${++queueCueSeq}`,
        kind,
        username,
        attempt,
        ...(coins !== undefined ? {coins} : {})
      }
      queueVoiceCueMs = 4000
    },
    recordVipBubble(enabled: boolean, queueList: readonly PanjatClimber[], userId: string, username: string, rawMsg: string) {
      if (!enabled) return
      const clean = rawMsg.replace(/\s+/g, ' ').trim()
      if (!clean || !queueList.some(q => q.id === userId && q.vip)) return
      const text = clean.length > 42 ? `${clean.slice(0, 41)}…` : clean
      vipBubbles = [
        ...vipBubbles.filter(b => b.userId !== userId),
        {id: `vb-${++vipBubbleSeq}`, userId, username, text, remainingMs: 4500}
      ].slice(-4)
    },
    voteWeather(
      userId: string,
      username: string,
      vote: PanjatWeatherKind,
      emitChatCue: (kind: PanjatChatCueKind, username: string, detail: string) => void
    ): boolean {
      if (weatherCooldownMs > 0) return false
      weatherVotes.set(userId, vote)
      let tally = 0
      for (const v of weatherVotes.values()) if (v === vote) tally++
      if (tally >= 3) {
        weatherOverride = {kind: vote, remainingMs: 30000}
        weatherCooldownMs = 45000
        weatherVotes.clear()
        weatherVoteBanner = undefined
        weatherVoteBannerMs = 0
        emitChatCue('weather', username, `ubah suasana jadi ${WEATHER_LABELS[vote]}!`)
      } else {
        weatherVoteBanner = {kind: vote, count: tally, target: 3}
        weatherVoteBannerMs = 6000
        emitChatCue('weather', username, `vote ${WEATHER_LABELS[vote]} (${tally}/3)!`)
      }
      return true
    },
    triggerEmote(
      username: string,
      emote: PanjatCrowdEmoteKind,
      emitChatCue: (kind: PanjatChatCueKind, username: string, detail: string) => void
    ): boolean {
      if (crowdEmoteCooldownMs > 0) return false
      crowdEmoteCooldownMs = 2000
      crowdEmote = {id: `pp-emote-${++emoteSeq}`, kind: emote, username}
      crowdEmoteMs = 2500
      emitChatCue('emote', username, EMOTE_DETAILS[emote])
      return true
    },
    tryGreetJoin(
      userId: string,
      username: string,
      elapsedMs: number,
      enabled: boolean,
      cooldownSec: number,
      isReturningViewer: boolean,
      p0Busy = false
    ): PanjatJoinCue | null {
      if (!enabled || p0Busy) return null
      const cooldownMs = Math.max(3, Math.min(60, cooldownSec)) * 1000
      if (elapsedMs - lastJoinAtMs < cooldownMs) return null
      const kind: 'new' | 'returning' = !greetedUsers.has(userId) && isReturningViewer ? 'returning' : 'new'
      greetedUsers.add(userId)
      if (greetedUsers.size > 512) greetedUsers.delete(greetedUsers.values().next().value!)
      lastJoinAtMs = elapsedMs
      lastJoinCue = {seq: ++joinSeq, kind, username}
      lastJoinCueMs = 4000
      return lastJoinCue
    },
    tick(ms: number, queueList: readonly PanjatClimber[]): boolean {
      let changed = false
      if (weatherCooldownMs > 0) weatherCooldownMs = Math.max(0, weatherCooldownMs - ms)
      if (crowdEmoteCooldownMs > 0) crowdEmoteCooldownMs = Math.max(0, crowdEmoteCooldownMs - ms)
      if (weatherVoteBannerMs > 0) {
        weatherVoteBannerMs = Math.max(0, weatherVoteBannerMs - ms)
        if (weatherVoteBannerMs === 0) {
          weatherVoteBanner = undefined
          changed = true
        }
      }
      if (weatherOverride) {
        const prevSec = Math.ceil(weatherOverride.remainingMs / 1000)
        weatherOverride.remainingMs = Math.max(0, weatherOverride.remainingMs - ms)
        if (weatherOverride.remainingMs === 0) {
          weatherOverride = undefined
          changed = true
        } else if (Math.ceil(weatherOverride.remainingMs / 1000) !== prevSec) {
          changed = true
        }
      }
      if (crowdEmoteMs > 0) {
        crowdEmoteMs = Math.max(0, crowdEmoteMs - ms)
        if (crowdEmoteMs === 0) {
          crowdEmote = undefined
          changed = true
        }
      }
      if (lastJoinCueMs > 0) {
        lastJoinCueMs = Math.max(0, lastJoinCueMs - ms)
        if (lastJoinCueMs === 0) {
          lastJoinCue = undefined
          changed = true
        }
      }
      if (queueVoiceCueMs > 0) {
        queueVoiceCueMs = Math.max(0, queueVoiceCueMs - ms)
        if (queueVoiceCueMs === 0) {
          queueVoiceCue = undefined
          changed = true
        }
      }
      if (vipBubbles.length) {
        const prevLen = vipBubbles.length
        const vipIds = new Set(queueList.filter(q => q.vip).map(q => q.id))
        vipBubbles = vipBubbles
          .map(b => ({...b, remainingMs: Math.max(0, b.remainingMs - ms)}))
          .filter(b => b.remainingMs > 0 && vipIds.has(b.userId))
        if (vipBubbles.length !== prevLen) changed = true
      }
      return changed
    },
    snapshot(vipBubblesEnabled: boolean) {
      return {
        vipBubbles: vipBubblesEnabled
          ? vipBubbles.map(b => ({
              id: b.id,
              userId: b.userId,
              username: b.username,
              text: b.text,
              remainingSec: Number((b.remainingMs / 1000).toFixed(1))
            }))
          : [],
        weatherVote: weatherVoteBanner,
        weatherOverride,
        crowdEmote,
        queueVoiceCue,
        lastJoinCue
      }
    }
  }
}
