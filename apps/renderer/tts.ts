import {formatReminder, formatSpilled, formatThanks, type ThanksBanner} from '../../games/warung-bakso/phrases.ts'

export type SpeechVoiceLike = {lang: string; name?: string}
export type SpeechUtteranceLike = {
  text: string
  lang: string
  volume: number
  rate: number
  voice: SpeechVoiceLike | null
}
export type SpeechSynthLike = {
  speaking?: boolean
  getVoices(): SpeechVoiceLike[]
  speak(utterance: SpeechUtteranceLike): void
  cancel(): void
}

export type ReminderLike = {id: string; username: string; text: string}

function makeUtterance(text: string): SpeechUtteranceLike {
  if (typeof globalThis.SpeechSynthesisUtterance === 'function') {
    return new globalThis.SpeechSynthesisUtterance(text) as unknown as SpeechUtteranceLike
  }
  return {text, lang: 'id-ID', volume: 0.9, rate: 1.0, voice: null}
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

  function speakText(text: string) {
    if (!synth || !text) return
    try {
      synth.cancel()
      const utter = makeUtterance(text)
      utter.lang = 'id-ID'
      utter.volume = 0.9
      utter.rate = 1.05
      const idVoice = synth.getVoices().find(v => v.lang.toLowerCase().startsWith('id'))
      if (idVoice) utter.voice = idVoice
      synth.speak(utter)
    } catch {
      // Abaikan jika browser memblokir TTS sebelum interaksi pengguna
    }
  }

  function stopSpeech() {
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
      speakText(formatThanks(thanks, variant++))
    } else if (!thanks) {
      lastThanksKey = ''
    }

    if (reminder && reminderKey !== lastReminderKey) {
      lastReminderKey = reminderKey
      speakText(formatReminder(reminder.username, variant++))
    } else if (!reminder) {
      lastReminderKey = ''
    }

    if (spilled && !wasSpilled) {
      speakText(formatSpilled(variant++))
    }
    wasSpilled = spilled
  }

  function dispose() {
    stopSpeech()
  }

  return {update, dispose}
}
