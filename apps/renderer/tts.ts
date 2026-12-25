import {formatThanks, type ThanksBanner} from '../../games/warung-bakso/phrases.ts'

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
  let lastSpoken = ''
  let wasEnabled = false

  function stopSpeech() {
    if (!isPreview && synth) {
      try {
        synth.cancel()
      } catch {
        // Abaikan error speechSynthesis di browser yang membatasi cancel
      }
    }
    lastSpoken = ''
  }

  function update(active: boolean, enabled: boolean, thanks?: ThanksBanner) {
    if (isPreview || !synth) return
    if (!active || !enabled) {
      if (wasEnabled) stopSpeech()
      wasEnabled = false
      return
    }
    wasEnabled = true
    if (!thanks) {
      lastSpoken = ''
      return
    }
    const text = formatThanks(thanks)
    if (text === lastSpoken) return
    lastSpoken = text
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

  function dispose() {
    stopSpeech()
  }

  return {update, dispose}
}
