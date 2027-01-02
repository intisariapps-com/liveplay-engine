import {
  formatCustomerPraise,
  formatInspect,
  formatReminder,
  formatSpilled,
  formatThanks,
  type ThanksBanner
} from '../../games/warung-bakso/phrases.ts'

import type {PlaybackReport} from '../../packages/game-sdk/index.ts'

export type SpeechVoiceLike = {lang: string; name?: string}
export type SpeechUtteranceLike = {
  text: string
  lang: string
  volume: number
  rate: number
  pitch?: number
  voice: SpeechVoiceLike | null
  onstart?: (() => void) | null
  onend?: (() => void) | null
  onerror?: (() => void) | null
}
export type SpeechSynthLike = {
  speaking?: boolean
  paused?: boolean
  getVoices(): SpeechVoiceLike[]
  speak(utterance: SpeechUtteranceLike): void
  cancel(): void
  resume?(): void
}

export type ReminderLike = {id: string; username: string; text: string}
export type ChefSpeechInput = {key: string; text: string; kind: 'prepare'|'serve'|'idle'}
export type TtsClipInput = {id: string; url: string; role: 'chef' | 'customer'; text?: string; utteranceId?:string; reminderKey?:string; ownerDisplayId?: string; engine?:'browser'|'neural-edge'|'azure-tts'}
export type AudioClipLike = {
  src: string
  volume: number
  paused: boolean
  onplaying?: (() => void) | null
  onended?: (() => void) | null
  onerror?: (() => void) | null
  play(): Promise<void>
  pause(): void
}
export type AudioClipFactory = (src: string) => AudioClipLike

const MAX_QUEUE = 2
const FALLBACK_END_MS = 12000
const SERVE_COOLDOWN_MS = 4500
const IDLE_COOLDOWN_MS = 14000

type SpeechRole = 'chef' | 'customer'
type QueueItem = {text: string; role: SpeechRole; utteranceId?:string}
type ClipItem = TtsClipInput
export type SpeechCaption = {text:string;role:SpeechRole}

/** Membersihkan token mentah (1x, Lv.3, underscore, kapital penuh) agar tidak dieja janggal oleh mesin TTS. */
export function normalizeSpeechText(text: string): string {
  return text
    .replace(/_/g, ' ')
    .replace(/\blv\.?\s*\d+\b/gi, '')
    .replace(/[·•|]+/g, ' ')
    .replace(/\b1x\b/gi, '')
    .replace(/\b(\d+)x\b/gi, '$1')
    .replace(/\b[A-Z]{2,}\b/g, word => word.toLowerCase())
    .replace(/\s+([,.!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

function makeUtterance(text: string): SpeechUtteranceLike {
  if (typeof globalThis.SpeechSynthesisUtterance === 'function') {
    return new globalThis.SpeechSynthesisUtterance(text) as unknown as SpeechUtteranceLike
  }
  return {text, lang: 'id-ID', volume: 0.9, rate: 1.0, pitch: 1.0, voice: null, onend: null, onerror: null}
}

export function createTts(
  isPreview: boolean,
  customSynth?: SpeechSynthLike,
  onSpeakingChange?: (speaking: boolean) => void,
  customAudioFactory?: AudioClipFactory,
  onCaption?: (caption:SpeechCaption|null)=>void,
  onPlayback?: (report:PlaybackReport)=>void
) {
  const synth: SpeechSynthLike | undefined = customSynth ?? (
    typeof window !== 'undefined' && 'speechSynthesis' in window
      ? (window.speechSynthesis as unknown as SpeechSynthLike)
      : undefined
  )
  const makeAudio: AudioClipFactory | undefined = customAudioFactory ?? (
    typeof Audio === 'function' ? (src => new Audio(src) as unknown as AudioClipLike) : undefined
  )
  let previewMuted = isPreview
  let paced=false
  let gapTimer:ReturnType<typeof setTimeout>|undefined

  function clearGap(){
    clearTimeout(gapTimer)
    gapTimer=undefined
  }

  function afterSpeech(){
    if(!paced){flush();flushClip();return}
    clearGap()
    gapTimer=setTimeout(()=>{
      gapTimer=undefined
      flush()
      flushClip()
    },3000)
    if(typeof gapTimer==='object' && 'unref' in gapTimer) gapTimer.unref()
  }
  let lastThanksKey = ''
  let lastReminderKey = ''
  let lastClosingKey = ''
  let lastPraiseKey = ''
  let lastChefKey = ''
  let lastClipId = ''
  let lastDialogueId = -1
  let lastPraiseAt = -Infinity
  let lastServeAt = -Infinity
  let lastIdleAt = -Infinity
  let wasSpilled = false
  let wasInspecting = false
  let wasEnabled = false
  let speakingState = false
  let variant = 0
  let inspectVariant = 0
  let praiseVariant = 0
  let current: SpeechUtteranceLike | null = null
  let currentAudio: AudioClipLike | null = null
  let currentIsReminder = false
  let fallbackTimer: ReturnType<typeof setTimeout> | undefined
  let clipTimer: ReturnType<typeof setTimeout> | undefined
  const queue: QueueItem[] = []
  const clipQueue: ClipItem[] = []

  function setSpeaking(next: boolean) {
    if (speakingState === next) return
    speakingState = next
    onSpeakingChange?.(next)
  }

  function clearFallback() {
    if (fallbackTimer !== undefined) {
      clearTimeout(fallbackTimer)
      fallbackTimer = undefined
    }
  }

  function playback(utteranceId:string|undefined,stage:'playback_started'|'playback_finished'){
    if(utteranceId && !isPreview) onPlayback?.({utteranceId,stage})
  }
  function playbackFailed(utteranceId:string|undefined,reason:'play_rejected'|'media_error'|'start_timeout'|'speech_error'){
    if(utteranceId && !isPreview) onPlayback?.({utteranceId,stage:'playback_failed',reason})
  }

  function flush() {
    if (!synth || current || gapTimer!==undefined || queue.length === 0) return
    const next = queue.shift()!
    try {
      const utter = makeUtterance(normalizeSpeechText(next.text))
      utter.lang = 'id-ID'
      utter.volume = 0.9
      const idVoices = synth.getVoices().filter(v => v.lang.toLowerCase().startsWith('id'))
      if (next.role === 'customer') {
        utter.pitch = 1.18
        utter.rate = 1.08
        if (idVoices.length >= 2) utter.voice = idVoices[1]
        else if (idVoices.length >= 1) utter.voice = idVoices[0]
      } else {
        utter.pitch = 0.96
        utter.rate = 1.05
        if (idVoices.length >= 1) utter.voice = idVoices[0]
      }
      current = utter
      const finish = () => {
        if (current !== utter) return
        clearFallback()
        current = null
        currentIsReminder = false
        onCaption?.(null)
        afterSpeech()
        if (!current) setSpeaking(false)
      }
      let started=false
      utter.onstart = () => {
        if(current!==utter || started) return
        started=true
        onCaption?.({text:utter.text,role:next.role})
        playback(next.utteranceId,'playback_started')
      }
      utter.onend = () => {
        if(current===utter && started) playback(next.utteranceId,'playback_finished')
        finish()
      }
      utter.onerror = () => {playbackFailed(next.utteranceId,'speech_error');finish()}
      clearFallback()
      fallbackTimer = setTimeout(()=>{if(!started) playbackFailed(next.utteranceId,'start_timeout');finish()}, FALLBACK_END_MS)
      // Jangan menahan proses Node.js test saat timer aktif
      if (typeof fallbackTimer === 'object' && 'unref' in fallbackTimer) fallbackTimer.unref()
      if (synth.paused && typeof synth.resume === 'function') {
        synth.resume()
      }
      setSpeaking(true)
      synth.speak(utter)
    } catch {
      playbackFailed(next.utteranceId,'speech_error')
      current = null
      clearFallback()
      setSpeaking(false)
    }
  }

  function enqueue(text: string, role: SpeechRole = 'chef', utteranceId?:string) {
    if (!synth || !text) return
    queue.push({text, role, utteranceId})
    if (queue.length > MAX_QUEUE) queue.splice(0, queue.length - MAX_QUEUE)
    flush()
  }

  function clearClipTimer() {
    if (clipTimer !== undefined) {
      clearTimeout(clipTimer)
      clipTimer = undefined
    }
  }

  function flushClip() {
    if (!makeAudio || currentAudio || gapTimer!==undefined || clipQueue.length === 0) return
    const next = clipQueue.shift()!
    try {
      const audio = makeAudio(next.url)
      audio.volume = 0.95
      currentAudio = audio
      const finish = () => {
        if (currentAudio !== audio) return
        clearClipTimer()
        currentAudio = null
        currentIsReminder = false
        onCaption?.(null)
        afterSpeech()
        if (!currentAudio && !current) setSpeaking(false)
      }
      let started=false
      audio.onplaying = () => {
        if(currentAudio!==audio || started) return
        started=true
        if(next.text) onCaption?.({text:next.text,role:next.role})
        playback(next.utteranceId,'playback_started')
      }
      audio.onended = () => {
        if(currentAudio===audio && started) playback(next.utteranceId,'playback_finished')
        finish()
      }
      audio.onerror = () => {playbackFailed(next.utteranceId,'media_error');finish()}
      clearClipTimer()
      clipTimer = setTimeout(()=>{if(!started) playbackFailed(next.utteranceId,'start_timeout');finish()}, FALLBACK_END_MS)
      if (typeof clipTimer === 'object' && 'unref' in clipTimer) clipTimer.unref()
      setSpeaking(true)
      void Promise.resolve(audio.play()).catch(()=>{playbackFailed(next.utteranceId,'play_rejected');finish()})
    } catch {
      playbackFailed(next.utteranceId,'media_error')
      currentAudio = null
      clearClipTimer()
      if (!current) setSpeaking(false)
    }
  }

  function stopSpeech(resetTracking=true) {
    clearGap()
    onCaption?.(null)
    const shouldCancel = !previewMuted || wasEnabled || current !== null || currentAudio !== null
    queue.length = 0
    clipQueue.length = 0
    current = null
    currentIsReminder = false
    if (currentAudio) {
      try {
        currentAudio.pause()
      } catch {
        // Abaikan error pause pada elemen audio
      }
      currentAudio = null
    }
    clearFallback()
    clearClipTimer()
    setSpeaking(false)
    if (shouldCancel && synth) {
      try {
        synth.cancel()
      } catch {
        // Abaikan error speechSynthesis di browser yang membatasi cancel
      }
    }
    if(!resetTracking) return
    lastThanksKey = ''
    lastReminderKey = ''
    lastClosingKey = ''
    lastPraiseKey = ''
    lastChefKey = ''
    lastClipId = ''
    lastDialogueId = -1
    wasSpilled = false
    wasInspecting = false
  }

  function setPreviewMuted(muted: boolean) {
    if (previewMuted === muted) return
    if (muted) {
      stopSpeech()
      wasEnabled = false
    }
    previewMuted = muted
  }

  function update(
    active: boolean,
    enabled: boolean,
    thanks?: ThanksBanner,
    reminder?: ReminderLike,
    spilled = false,
    inspecting = false,
    dialogue?: {id:number;text:string;reply?:string;eventId?:string},
    sessionId?:string,
    closingSpeech?: {stage:'last-call'|'farewell';text:string}
  ) {
    if (previewMuted || !synth) return
    if (!active || !enabled) {
      if (wasEnabled) stopSpeech()
      wasEnabled = false
      return
    }
    wasEnabled = true

    const thanksKey = thanks ? `${thanks.eventId ?? ''}|${thanks.kind}|${thanks.username}|${thanks.giftName ?? ''}|${thanks.count ?? 0}` : ''
    const reminderKey = reminder ? `${reminder.id}|${reminder.text}` : ''

    const closingKey = closingSpeech ? `${closingSpeech.stage}|${closingSpeech.text}` : ''
    if (closingSpeech) {
      if (closingKey !== lastClosingKey) {
        lastClosingKey = closingKey
        if (closingSpeech.stage === 'farewell') stopSpeech(false)
        enqueue(closingSpeech.text, 'chef')
        return
      }
    } else {
      lastClosingKey = ''
    }
    const dialogueReplacesThanks=Boolean(thanks && dialogue?.eventId && dialogue.eventId===thanks.eventId)
    if(reminder){
      if(reminderKey!==lastReminderKey){
        if(currentIsReminder && (current!==null || currentAudio!==null)) return
        stopSpeech(false)
        lastReminderKey=reminderKey
        currentIsReminder=true
        enqueue(paced?reminder.text:formatReminder(reminder.username,variant++))
      }
      return
    }
    lastReminderKey=''
    if (thanks && thanksKey !== lastThanksKey) {
      lastThanksKey = thanksKey
      if(!dialogueReplacesThanks && (!paced || thanks.kind==='GIFT')) enqueue(formatThanks(thanks, variant++))
    } else if (!thanks) {
      lastThanksKey = ''
    }

    if (!paced && spilled && !wasSpilled) {
      enqueue(formatSpilled(variant++))
    }
    wasSpilled = spilled

    if (!paced && inspecting && !wasInspecting) {
      enqueue(formatInspect(inspectVariant++))
    }
    wasInspecting = inspecting
    if(dialogue && dialogue.id!==lastDialogueId && (!thanks || dialogueReplacesThanks || (paced && thanks.kind!=='GIFT'))){
      lastDialogueId=dialogue.id
      enqueue(dialogue.text,'chef',sessionId?sessionId+'-'+dialogue.id:undefined)
      if(dialogue.reply) enqueue(dialogue.reply,'customer')
    }
  }

  function chefSay(active: boolean, enabled: boolean, speech: ChefSpeechInput, nowMs = Date.now()): boolean {
    if (previewMuted || !synth) return false
    if (!active || !enabled) {
      if (wasEnabled) stopSpeech()
      wasEnabled = false
      return false
    }
    if (!speech || !speech.key || !speech.text) return false
    if (speech.key === lastChefKey) return false
    if(speech.kind==='prepare'){
      wasEnabled=true;lastChefKey=speech.key;enqueue(speech.text,'chef');return true
    }
    if (speech.kind === 'serve') {
      if (queue.length > 0) return false
      if (nowMs - lastServeAt < SERVE_COOLDOWN_MS) return false
      wasEnabled = true
      lastChefKey = speech.key
      lastServeAt = nowMs
      enqueue(speech.text, 'chef')
      return true
    }
    if (current !== null || queue.length !== 0) return false
    if (nowMs - lastIdleAt < IDLE_COOLDOWN_MS) return false
    wasEnabled = true
    lastChefKey = speech.key
    lastIdleAt = nowMs
    enqueue(speech.text, 'chef')
    return true
  }

  function praise(active: boolean, enabled: boolean, key: string, nowMs = Date.now()): boolean {
    if (previewMuted || !synth) return false
    if (!active || !enabled) {
      if (wasEnabled) stopSpeech()
      wasEnabled = false
      return false
    }
    if (!key) return false
    if (current !== null || queue.length !== 0) return false
    if (key === lastPraiseKey) return false
    if (nowMs - lastPraiseAt < 20000) return false
    wasEnabled = true
    lastPraiseKey = key
    lastPraiseAt = nowMs
    enqueue(formatCustomerPraise(praiseVariant++), 'customer')
    return true
  }

  function playClip(active: boolean, enabled: boolean, clip?: TtsClipInput, localDisplayId?: string, activeReminderKey?:string) {
    if (previewMuted || (!makeAudio && clip?.engine!=='browser')) return
    if (!active || !enabled) {
      if (wasEnabled || currentAudio || clipQueue.length > 0) stopSpeech()
      wasEnabled = false
      return
    }
    if (current !== null || queue.length > 0) {
      queue.length = 0
      current = null
      clearFallback()
      if (synth) {
        try {
          synth.cancel()
        } catch {
          // Abaikan pembatasan cancel
        }
      }
    }
    wasEnabled = true
    if (!clip || !clip.id || clip.id === lastClipId) return
    if (!isPreview && clip.ownerDisplayId && localDisplayId && clip.ownerDisplayId !== localDisplayId) {
      return
    }
    if(clip.reminderKey && clip.reminderKey!==activeReminderKey) return
    if(activeReminderKey && !clip.reminderKey) return
    if(clip.reminderKey) stopSpeech(false)
    lastClipId = clip.id
    if(clip.engine==='browser'){
      if(clip.text) enqueue(clip.text,clip.role,clip.utteranceId)
      return
    }
    if(!clip.url) return
    clipQueue.push(clip)
    if (clipQueue.length > MAX_QUEUE) clipQueue.splice(0, clipQueue.length - MAX_QUEUE)
    flushClip()
  }

  function dispose() {
    stopSpeech()
  }

  return {update, chefSay, dispose, praise, setPreviewMuted, playClip,setPaced(enabled:boolean){paced=enabled}}
}
