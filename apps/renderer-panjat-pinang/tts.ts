import type {PanjatSnapshot} from '../../packages/client/panjat-pinang.ts'
import {
  formatPanjatCliffhanger,
  formatPanjatFailSplash,
  formatPanjatGiftCallout,
  formatPanjatIdleCall,
  panjatIdleDelayMs,
  formatPanjatSultanCoup,
  formatPanjatWinSummit,
  normalizePanjatSpeech
} from '../../games/panjat-pinang/phrases.ts'

export type PanjatTtsClip = {
  panjatScope?: string
  engine?: 'browser' | 'neural-edge' | 'azure-tts'
  id: string
  url: string
  role: 'chef' | 'customer'
  category?: string
  text?: string
  ownerDisplayId?: string
  qaQuestion?: string
  qaUsername?: string
  qaIndex?: number
  qaTotal?: number
}

type AudioClipLike = {
  src: string
  volume: number
  paused: boolean
  onplaying?: (() => void) | null
  onended?: (() => void) | null
  onerror?: (() => void) | null
  play(): Promise<void>
  pause(): void
}

type SpeechSynthLike = {
  paused?: boolean
  getVoices(): {lang: string; name?: string}[]
  speak(u: SpeechSynthesisUtterance): void
  cancel(): void
  resume?(): void
}

export type PanjatQaCard = {
  username: string
  question: string
  answer: string
  index: number
  total: number
  speaking: boolean
}

const MAX_QUEUE = 2
const FALLBACK_END_MS = 12000
const QA_FALLBACK_END_MS = 25000

/**
 * Pemutar TTS Klien Panjat Pinang 3D (v3.1.0):
 * - Mendukung Neural Edge MP3 48kHz via /tts/:id.mp3 dengan ownerDisplayId (anti-comb-filtering multi-layar).
 * - Fallback otomatis ke Browser SpeechSynthesis bila operator memilih engine 'browser'.
 * - Antrean ketat <= 2 klip agar komentar selalu real-time & real-time ducking via onSpeakingChange.
 */
export function createPanjatClientTts(options: {
  isPreview?: boolean
  onSpeakingChange?: (speaking: boolean) => void
  onCaption?: (text: string | null) => void
  onQaCard?: (card: PanjatQaCard | null) => void
  createAudio?: (src: string) => AudioClipLike
  customSynth?: SpeechSynthLike
} = {}) {
  const makeAudio = options.createAudio ?? (
    typeof Audio === 'function' ? (src => new Audio(src) as unknown as AudioClipLike) : undefined
  )
  const synth: SpeechSynthLike | undefined = options.customSynth ?? (
    typeof window !== 'undefined' && 'speechSynthesis' in window
      ? (window.speechSynthesis as unknown as SpeechSynthLike)
      : undefined
  )

  let previewMuted = Boolean(options.isPreview)
  let speaking = false
  let lastClipId = ''
  let currentAudio: AudioClipLike | null = null
  let currentClipCategory = ''
  let currentUtter: SpeechSynthesisUtterance | null = null
  let clipTimer: ReturnType<typeof setTimeout> | undefined
  let utterTimer: ReturnType<typeof setTimeout> | undefined
  const clipQueue: PanjatTtsClip[] = []
  const speechQueue: {text: string; role: 'chef' | 'customer'; qa?: Omit<PanjatQaCard, 'speaking'>}[] = []

  // Pelacakan snapshot untuk mode Browser SpeechSynthesis
  let prevSession = ''
  let scope = ''
  let prevRunState = ''
  let prevCoupId = ''
  let prevGiftId = ''
  let wasCliff = false
  let lastIdleAt = 0
  let variant = 0

  function setSpeaking(next: boolean) {
    if (speaking === next) return
    speaking = next
    options.onSpeakingChange?.(next)
  }

  function clearTimers() {
    if (clipTimer) { clearTimeout(clipTimer); clipTimer = undefined }
    if (utterTimer) { clearTimeout(utterTimer); utterTimer = undefined }
  }

  function flushClips() {
    if (!makeAudio || currentAudio || clipQueue.length === 0) return
    const next = clipQueue.shift()!
    try {
      const el = makeAudio(next.url)
      el.volume = 0.92
      currentAudio = el
      currentClipCategory = next.category ?? ''
      const finish = () => {
        if (currentAudio !== el) return
        if (clipTimer) { clearTimeout(clipTimer); clipTimer = undefined }
        currentAudio = null
        currentClipCategory = ''
        options.onCaption?.(null)
        options.onQaCard?.(null)
        flushClips()
        if (!currentAudio && !currentUtter) setSpeaking(false)
      }
      el.onplaying = () => {
        if (currentAudio === el) {
          setSpeaking(true)
          if (next.qaQuestion) {
            options.onCaption?.(null)
            options.onQaCard?.({
              username: next.qaUsername ?? '',
              question: next.qaQuestion,
              answer: next.text || '',
              index: next.qaIndex ?? 1,
              total: next.qaTotal ?? 1,
              speaking: true
            })
          } else if (next.text) {
            options.onQaCard?.(null)
            options.onCaption?.(next.text)
          }
        }
      }
      el.onended = finish
      el.onerror = finish
      clipTimer = setTimeout(finish, next.qaQuestion ? QA_FALLBACK_END_MS : FALLBACK_END_MS)
      if (typeof clipTimer === 'object' && 'unref' in clipTimer) clipTimer.unref()
      const p = el.play()
      if (p && typeof p.catch === 'function') p.catch(finish)
    } catch {
      currentAudio = null
      if (!currentUtter) setSpeaking(false)
    }
  }

  function flushSpeech() {
    if (currentUtter || speechQueue.length === 0) return
    const next = speechQueue.shift()!
    const estMs = next.qa ? Math.max(4500, Math.min(14000, next.text.length * 75)) : FALLBACK_END_MS
    if (!synth || typeof globalThis.SpeechSynthesisUtterance !== 'function') {
      if (next.qa) {
        setSpeaking(true)
        options.onCaption?.(null)
        options.onQaCard?.({...next.qa, speaking: true})
        utterTimer = setTimeout(() => {
          utterTimer = undefined
          options.onQaCard?.(null)
          flushSpeech()
          if (!currentAudio && !currentUtter && !utterTimer) setSpeaking(false)
        }, estMs)
        if (typeof utterTimer === 'object' && 'unref' in utterTimer) utterTimer.unref()
      }
      return
    }
    try {
      const utter = new SpeechSynthesisUtterance(normalizePanjatSpeech(next.text))
      utter.lang = 'id-ID'
      utter.volume = 0.9
      utter.pitch = next.role === 'customer' ? 1.18 : 0.98
      utter.rate = next.role === 'customer' ? 1.08 : 1.04
      const idVoices = synth.getVoices().filter(v => v.lang.toLowerCase().startsWith('id'))
      if (idVoices.length > 0) utter.voice = (next.role === 'customer' && idVoices[1] ? idVoices[1] : idVoices[0]) as SpeechSynthesisVoice
      currentUtter = utter
      const finish = () => {
        if (currentUtter !== utter) return
        if (utterTimer) { clearTimeout(utterTimer); utterTimer = undefined }
        currentUtter = null
        options.onCaption?.(null)
        options.onQaCard?.(null)
        flushSpeech()
        if (!currentAudio && !currentUtter) setSpeaking(false)
      }
      if (next.qa) {
        setSpeaking(true)
        options.onCaption?.(null)
        options.onQaCard?.({...next.qa, speaking: true})
      }
      utter.onstart = () => {
        if (currentUtter === utter) {
          setSpeaking(true)
          if (next.qa) {
            options.onCaption?.(null)
            options.onQaCard?.({...next.qa, speaking: true})
          } else {
            options.onQaCard?.(null)
            options.onCaption?.(utter.text)
          }
        }
      }
      utter.onend = finish
      utter.onerror = finish
      utterTimer = setTimeout(finish, next.qa ? estMs : FALLBACK_END_MS)
      if (typeof utterTimer === 'object' && 'unref' in utterTimer) utterTimer.unref()
      if (synth.paused && typeof synth.resume === 'function') synth.resume()
      synth.speak(utter)
    } catch {
      currentUtter = null
      if (!currentAudio) setSpeaking(false)
    }
  }

  function enqueueBrowser(text: string, role: 'chef' | 'customer' = 'chef', qa?: Omit<PanjatQaCard, 'speaking'>) {
    if (!text) return
    if (!synth && !qa) return
    speechQueue.push({text, role, qa})
    const cap = qa ? 5 : MAX_QUEUE
    if (speechQueue.length > cap) speechQueue.splice(0, speechQueue.length - cap)
    flushSpeech()
  }

  function stopAll() {
    clearTimers()
    clipQueue.length = 0
    speechQueue.length = 0
    if (currentAudio) {
      const a = currentAudio
      currentAudio = null
      currentClipCategory = ''
      try { a.pause() } catch {}
    }
    if (currentUtter) {
      currentUtter = null
      try { synth?.cancel() } catch {}
    }
    options.onCaption?.(null)
    options.onQaCard?.(null)
    setSpeaking(false)
  }

  return {
    syncScope(snapshot: PanjatSnapshot, active: boolean) {
      const c = snapshot.state?.sessionControl
      const next = c ? `${snapshot.sessionId}:${c.id}:${c.phase}:${c.reading?.id ?? 0}` : ''
      const hardStop = !active || snapshot.state?.liveSession?.phase === 'closed' || !snapshot.state?.audio?.tts || snapshot.state?.interaction?.mcEnabled === false
      const isJoinClip = currentClipCategory === 'JOIN_NEW' || currentClipCategory === 'JOIN_RETURNING'
      const sameSession = Boolean(scope && next && scope.split(':')[0] === next.split(':')[0])
      const regularTransition = sameSession && c?.phase !== undefined && (c.phase === 'idle' || c.phase === 'calling' || c.phase === 'countdown')
      if (hardStop || (scope !== next && !(isJoinClip && regularTransition))) stopAll()
      scope = next
    },
    playClip(clip: PanjatTtsClip | undefined, myDisplayId: string, enabled: boolean, active: boolean) {
      if (!clip || !enabled || !active || previewMuted) return
      if (clip.panjatScope && clip.panjatScope !== scope) return
      if (clip.ownerDisplayId && clip.ownerDisplayId !== myDisplayId) return
      if (clip.id === lastClipId) return
      lastClipId = clip.id
      if (clip.engine === 'browser') {
        if (clip.text) {
          const qa = clip.qaQuestion
            ? {
                username: clip.qaUsername ?? '',
                question: clip.qaQuestion,
                answer: clip.text,
                index: clip.qaIndex ?? 1,
                total: clip.qaTotal ?? 1
              }
            : undefined
          enqueueBrowser(clip.text, clip.role, qa)
        }
        return
      }
      clipQueue.push(clip)
      const cap = clip.qaQuestion ? 5 : MAX_QUEUE
      if (clipQueue.length > cap) clipQueue.splice(0, clipQueue.length - cap)
      flushClips()
    },
    syncBrowser(snapshot: PanjatSnapshot, active: boolean, nowMs = Date.now()) {
      const st = snapshot.state
      if (!active || previewMuted || !st?.audio?.tts || st.audio.ttsEngine !== 'browser') {
        if (!active || !st?.audio?.tts) stopAll()
        return
      }
      if (snapshot.sessionId !== prevSession) {
        prevSession = snapshot.sessionId
        prevRunState = ''
        prevCoupId = ''
        prevGiftId = ''
        wasCliff = false
        lastIdleAt = nowMs
      }
      if (st.sessionControl && st.sessionControl.phase !== 'idle') return
      if (st.runState === 'FAIL_SPLASH' && prevRunState !== 'FAIL_SPLASH') {
        enqueueBrowser(formatPanjatFailSplash(st.lastOutcome?.climber ?? 'Pemanjat', st.lastOutcome?.by, variant++), 'chef')
        lastIdleAt = nowMs
      } else if (st.runState === 'WIN_SUMMIT' && prevRunState !== 'WIN_SUMMIT') {
        enqueueBrowser(formatPanjatWinSummit(st.lastOutcome?.climber ?? 'Pemanjat', st.lastOutcome?.prize, variant++), 'chef')
        lastIdleAt = nowMs
      }
      prevRunState = st.runState

      const coup = st.hype?.crownCoup
      if (coup && coup.eventId !== prevCoupId) {
        prevCoupId = coup.eventId
        enqueueBrowser(formatPanjatSultanCoup(coup.username, coup.prevLeader, variant++), 'chef')
        lastIdleAt = nowMs
      }
      const cliff = Boolean(st.cliffhanger?.active)
      if (cliff && !wasCliff) {
        enqueueBrowser(formatPanjatCliffhanger(st.climber?.username ?? 'Pemanjat', variant++), 'chef')
        lastIdleAt = nowMs
      }
      wasCliff = cliff

      const gift = st.activeGift
      if (gift && gift.eventId !== prevGiftId) {
        prevGiftId = gift.eventId
        if (gift.eventId.startsWith('pp-hype-') || ['corgi', 'donat', 'cabai', 'topi', 'petir', 'galaxy'].includes(gift.key)) {
          enqueueBrowser(formatPanjatGiftCallout(gift.username, gift.giftName, gift.key, variant++), 'chef')
          lastIdleAt = nowMs
        }
      }
      const hasRealClimber = Boolean(st.climber && !st.climber.id.startsWith('demo-'))
      const idleMs = panjatIdleDelayMs(st.interaction?.idleCallSec ?? 18, hasRealClimber)
      if (st.interaction?.mcEnabled !== false && st.runState === 'CLIMBING' && !currentUtter &&
          speechQueue.length === 0 && !gift && nowMs - lastIdleAt >= idleMs) {
        lastIdleAt = nowMs
        enqueueBrowser(formatPanjatIdleCall(variant++), 'chef')
      }
    },
    setPreviewMuted(muted: boolean) {
      previewMuted = muted
      if (muted) stopAll()
    },
    reset: stopAll,
    dispose: stopAll
  }
}
