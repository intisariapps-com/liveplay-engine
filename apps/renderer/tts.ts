import {formatReminder, formatSpilled, formatThanks, type ThanksBanner} from '../../games/warung-bakso/phrases.ts'

export type SpeechVoiceLike = {lang: string; name?: string}
export type SpeechUtteranceLike = {
  text: string
  lang: string
  volume: number
  rate: number
  voice: SpeechVoiceLike | null
  onend?: (() => void) | null
  onerror?: (() => void) | null
}
export type SpeechSynthLike = {
  speaking?: boolean
  getVoices(): SpeechVoiceLike[]
  speak(utterance: SpeechUtteranceLike): void
  cancel(): void
}

export type ReminderLike = {id: string; username: string; text: string}

const MAX_QUEUE = 2
const FALLBACK_END_MS = 12000

function makeUtterance(text: string): SpeechUtteranceLike {
  if (typeof globalThis.SpeechSynthesisUtterance === 'function') {
    return new globalThis.SpeechSynthesisUtterance(text) as unknown as SpeechUtteranceLike
  }
  return {text, lang: 'id-ID', volume: 0.9, rate: 1.0, voice: null, onend: null, onerror: null}
}

export function createTts(isPreview: boolean, customSynth?: SpeechSynthLike) {
  const synth: SpeechSynthLike | undefined = customSynth ?? (
    typeof window !== 'undefined' && 'speechSynthesis' in window
      ? (window.speechSynthesis as unknown as SpeechSynthLike)
      : undefined
  )
  let lastThanksKey = ''
  let lastReminderKey = ''
  let wasSpilled = false
  let wasEnabled = false
  let variant = 0
  let current: SpeechUtteranceLike | null = null
  let fallbackTimer: ReturnType<typeof setTimeout> | undefined
  const queue: string[] = []

  function clearFallback() {
    if (fallbackTimer !== undefined) {
      clearTimeout(fallbackTimer)
      fallbackTimer = undefined
    }
  }

  function flush() {
    if (!synth || current || queue.length === 0) return
    const next = queue.shift()!
    try {
      const utter = makeUtterance(next)
      utter.lang = 'id-ID'
      utter.volume = 0.9
      utter.rate = 1.05
      const idVoice = synth.getVoices().find(v => v.lang.toLowerCase().startsWith('id'))
      if (idVoice) utter.voice = idVoice
      current = utter
      const finish = () => {
        if (current !== utter) return
        clearFallback()
        current = null
        flush()
      }
      utter.onend = finish
      utter.onerror = finish
      clearFallback()
      fallbackTimer = setTimeout(finish, FALLBACK_END_MS)
      // Jangan menahan proses Node.js test saat timer aktif
      if (typeof fallbackTimer === 'object' && 'unref' in fallbackTimer) fallbackTimer.unref()
      synth.speak(utter)
    } catch {
      current = null
      clearFallback()
    }
  }

  function enqueue(text: string) {
    if (!synth || !text) return
    queue.push(text)
    if (queue.length > MAX_QUEUE) queue.splice(0, queue.length - MAX_QUEUE)
    flush()
  }

  function stopSpeech() {
    queue.length = 0
    current = null
    clearFallback()
    if (!isPreview && synth) {
      try {
        synth.cancel()
      } catch {
        // Abaikan error speechSynthesis di browser yang membatasi cancel
      }
    }
    lastThanksKey = ''
    lastReminderKey = ''
    wasSpilled = false
  }

  function update(active: boolean, enabled: boolean, thanks?: ThanksBanner, reminder?: ReminderLike, spilled = false) {
    if (isPreview || !synth) return
    if (!active || !enabled) {
      if (wasEnabled) stopSpeech()
      wasEnabled = false
      return
    }
    wasEnabled = true

    const thanksKey = thanks ? `${thanks.kind}|${thanks.username}|${thanks.giftName ?? ''}|${thanks.count ?? 0}` : ''
    const reminderKey = reminder ? `${reminder.id}|${reminder.text}` : ''

    if (thanks && thanksKey !== lastThanksKey) {
      lastThanksKey = thanksKey
      enqueue(formatThanks(thanks, variant++))
    } else if (!thanks) {
      lastThanksKey = ''
    }

    if (reminder && reminderKey !== lastReminderKey) {
      lastReminderKey = reminderKey
      enqueue(formatReminder(reminder.username, variant++))
    } else if (!reminder) {
      lastReminderKey = ''
    }

    if (spilled && !wasSpilled) {
      enqueue(formatSpilled(variant++))
    }
    wasSpilled = spilled
  }

  function dispose() {
    stopSpeech()
  }

  return {update, dispose}
}
