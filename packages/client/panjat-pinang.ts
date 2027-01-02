import {shouldReloadOverlayForGame, type PortalSnapshot, type SessionSnapshot} from '../game-sdk/index.ts'
import type {PanjatHypeSnapshot} from '../../games/panjat-pinang/hype-tank.ts'

export type PanjatRunState = 'CLIMBING' | 'FAIL_SPLASH' | 'WIN_SUMMIT' | 'HANDOVER' | 'CALLING' | 'COUNTDOWN' | 'BREAK'
export type PanjatTimeOfDay = 'day' | 'sunset' | 'night'
export type PanjatWeatherKind = PanjatTimeOfDay | 'storm'
export type PanjatQueueVoiceCueKind =
  | 'soft-gift-2nd'
  | 'soft-gift-3rd'
  | 'duplicate-nudge'
  | 'rose-thanks'

export type PanjatQueueVoiceCue = {
  eventId: string
  kind: PanjatQueueVoiceCueKind
  username: string
  attempt: number
  coins?: number
}

export type PanjatVipBubble = {
  id: string
  userId: string
  username: string
  text: string
  remainingSec: number
}

export type PanjatTurnUrgency = 'normal' | 'warning' | 'sudden-death'
export type PanjatGiftBoardStyle = 'book-17an' | 'ticker-compact' | 'minimal-fyp'
export type PanjatJoinCue = {
  seq: number
  kind: 'new' | 'returning'
  username: string
}

export type PanjatInteractionConfig = {
  mcEnabled: boolean
  turnWarningTts: boolean
  mcStyle: 'heboh' | 'santai' | 'kompor'
  idleCallSec: number
  queueCueCooldownSec: number
  joinEnabled?: boolean
  joinCooldownSec?: number
}

export type PanjatCrowdEmoteKind = 'dance' | 'jump' | 'cheer' | 'laugh'
export type PanjatChatCueKind = 'pinang' | 'naik' | 'licin' | 'kapur' | 'keluar' | 'weather' | 'emote'
export type PanjatMacroPhaseId = 'warmup' | 'rivalry' | 'chaos' | 'final_push'

export type PanjatClimber = {
  id: string
  username: string
  vip: boolean
  chalkBonusPct: number
  shieldSec: number
  colorIdx: number
}

export type PanjatGiftMenuItem = {
  key: string
  icon: string
  gift: string
  action: string
  side: 'helper' | 'troll'
  coins: number
}

export type PanjatState = {
  versionTag: string
  quality: string
  runState: PanjatRunState
  sessionControl?: {
    id: number
    phase: 'idle' | 'calling' | 'countdown' | 'break-tap' | 'break-comments' | 'break-reading' | 'break-qa' | 'break-result' | 'closed'
    remainingMs: number
    target: number
    progress: number
    completed: number
    breakNumber: number
    outcome?: 'target-met' | 'timeout'
    username?: string
    comments: {id: number; username: string; text: string}[]
    reading?: {id: number; username: string; text: string}
    lastMissed?: string
    lastMissedFinal?: boolean
  }
  stateRemainingSec: number
  heightM: number
  maxHeightM: number
  oilLevel: number
  cliffhanger: {active: boolean; remainingSec: number; rescuesNeeded: number}
  climber: PanjatClimber | null
  queue: PanjatClimber[]
  queueMeta?: {
    activeCount: number
    maxSlots: number
    vipCount: number
    regularCount: number
    poolCount: number
    maxPool: number
    estWaitMin: number
  }
  turnElapsedSec?: number
  turnRemainingSec?: number
  turnMaxSec?: number
  turnUrgency?: PanjatTurnUrgency
  vipBubbles?: PanjatVipBubble[]
  vipBubblesEnabled?: boolean
  autoCam?: boolean
  interaction?: PanjatInteractionConfig
  giftBufferCount: number
  phase: {
    id: PanjatMacroPhaseId
    label: string
    timeOfDay: PanjatTimeOfDay
    scoreMultiplier: number
    wave: number
    elapsedSec: number
    totalSec: number
  }
  activeGift?: {
    eventId: string
    key: string
    side: 'helper' | 'troll'
    username: string
    giftName: string
    count: number
    cameraMode?: 'climberFollow' | 'widePole' | 'closeupHero' | 'orbit360' | 'summitHero'
  }
  lastChatCue?: {
    id: string
    kind: PanjatChatCueKind
    username: string
    detail: string
  }
  weatherVote?: {
    kind: PanjatWeatherKind
    count: number
    target: number
  }
  weatherOverride?: {
    kind: PanjatWeatherKind
    remainingSec: number
  }
  crowdEmote?: {
    id: string
    kind: PanjatCrowdEmoteKind
    username: string
  }
  queueVoiceCue?: PanjatQueueVoiceCue
  lastJoinCue?: PanjatJoinCue
  lastOutcome?: {kind: 'fail' | 'win'; climber: string; by?: string; prize?: string}
  hallOfFame: {username: string; wins: number; bestPrize: string}[]
  sultanBoard?: {username: string; score: number}[]
  totalWins: number
  totalLikes?: number
  giftMode?: 'v2-hype' | 'v1-legacy'
  giftBoardStyle?: PanjatGiftBoardStyle
  likeFuelPulse?: {id: string; username: string; boostM: number}
  boostFeed?: Array<{id: string; userId: string; username: string; kind: 'self-tap' | 'tap' | 'naik' | 'kapur' | 'licin'; count: number; boostM?: number}>
  hype?: PanjatHypeSnapshot & {crownCoup?: {username: string; prevLeader?: string; eventId: string}}
  giftMenu: PanjatGiftMenuItem[]
  liveSession: {durationSec: number; elapsedSec: number; remainingSec: number; phase: 'open' | 'closing' | 'closed'}
  coinStats: {totalCoins: number; verifiedCoins: number; giftCount: number; giftEvents: number; topGift?: {name: string; coins: number}}
  audio?: {
    tts: boolean
    ttsEngine: 'neural-edge' | 'azure-tts' | 'browser'
    sfxVolume: number
    ambienceMode: 'auto' | 'calm' | 'storm' | 'off'
    ambienceVolume: number
  }
}

export type PanjatSnapshot = SessionSnapshot<PanjatState> & {
  cameraMode?: 'default' | 'iso' | 'closeup' | 'orbit'
  portal?: PortalSnapshot
  ttsClip?: {panjatScope?: string; engine?: 'browser' | 'neural-edge' | 'azure-tts'; id: string; url: string; role: 'chef' | 'customer'; text?: string; ownerDisplayId?: string}
}

export function subscribePanjat(
  onSnapshot: (s: PanjatSnapshot) => void,
  onConnected: (online: boolean) => void,
  onBeforeReload?: () => void
) {
  let socket: WebSocket
  let retry: number | undefined
  let stopped = false
  let delay = 300
  let lastSession = ''
  let lastSeq = -1
  let lastCameraMode: PanjatSnapshot['cameraMode']
  let lastPortalKey = ''
  function connect() {
    socket = new WebSocket(new URL('/ws', location.href.replace(/^http/, 'ws')))
    socket.onmessage = ({data}) => {
      if (stopped) return
      const next: PanjatSnapshot = JSON.parse(data)
      if (next.version !== 1) return
      if (typeof location !== 'undefined' && shouldReloadOverlayForGame(location.pathname, next.gameId, 'panjat-pinang', location.search)) {
        stopped = true
        socket.close()
        try { onBeforeReload?.() } catch { /* abaikan error dispose */ }
        location.reload()
        return
      }
      const portalKey = next.portal ? `${next.portal.phase}:${next.portal.remainingMs}` : ''
      if (lastSession === next.sessionId && (next.seq < lastSeq || (next.seq === lastSeq && !next.ttsClip && next.cameraMode === lastCameraMode && portalKey === lastPortalKey))) return
      if (!lastSession) onConnected(true)
      lastSession = next.sessionId
      lastSeq = next.seq
      lastCameraMode = next.cameraMode
      lastPortalKey = portalKey
      delay = 300
      onSnapshot(next)
    }
    socket.onclose = () => {
      if (stopped) return
      onConnected(false)
      retry = window.setTimeout(connect, delay)
      delay = Math.min(5000, delay * 2)
    }
  }
  connect()
  return () => {
    stopped = true
    window.clearTimeout(retry)
    socket.close()
  }
}
