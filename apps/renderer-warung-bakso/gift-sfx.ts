export type SfxNote = {
  freq: number
  dur: number
  type: OscillatorType
  gain: number
  delay: number
}

const MAX_GAIN = 0.16
const DUCK_FACTOR = 0.45
const COOLDOWN_MS = 400

const PATTERNS: Record<string, readonly SfxNote[]> = {
  rose: [
    {freq: 523.25, dur: 0.14, type: 'sine', gain: 0.1, delay: 0},
    {freq: 659.25, dur: 0.18, type: 'sine', gain: 0.11, delay: 0.09},
    {freq: 783.99, dur: 0.24, type: 'triangle', gain: 0.1, delay: 0.18}
  ],
  coffee: [
    {freq: 392, dur: 0.12, type: 'triangle', gain: 0.1, delay: 0},
    {freq: 523.25, dur: 0.15, type: 'sine', gain: 0.11, delay: 0.08},
    {freq: 659.25, dur: 0.22, type: 'sine', gain: 0.1, delay: 0.17}
  ],
  lightning: [
    {freq: 140, dur: 0.16, type: 'sawtooth', gain: 0.14, delay: 0},
    {freq: 85, dur: 0.28, type: 'triangle', gain: 0.13, delay: 0.1}
  ],
  snow: [
    {freq: 880, dur: 0.16, type: 'sine', gain: 0.08, delay: 0},
    {freq: 1046.5, dur: 0.22, type: 'sine', gain: 0.09, delay: 0.11},
    {freq: 1318.5, dur: 0.26, type: 'sine', gain: 0.07, delay: 0.22}
  ],
  nightparty: [
    {freq: 440, dur: 0.16, type: 'sine', gain: 0.09, delay: 0},
    {freq: 554.37, dur: 0.18, type: 'sine', gain: 0.1, delay: 0.1},
    {freq: 659.25, dur: 0.26, type: 'triangle', gain: 0.1, delay: 0.2}
  ],
  tornado: [
    {freq: 220, dur: 0.18, type: 'sawtooth', gain: 0.11, delay: 0},
    {freq: 310, dur: 0.2, type: 'triangle', gain: 0.12, delay: 0.12},
    {freq: 185, dur: 0.24, type: 'sine', gain: 0.1, delay: 0.24}
  ],
  chili: [
    {freq: 620, dur: 0.1, type: 'square', gain: 0.09, delay: 0},
    {freq: 780, dur: 0.12, type: 'sawtooth', gain: 0.1, delay: 0.08},
    {freq: 980, dur: 0.16, type: 'triangle', gain: 0.09, delay: 0.16}
  ],
  giantbakso: [
    {freq: 150, dur: 0.18, type: 'triangle', gain: 0.14, delay: 0},
    {freq: 95, dur: 0.24, type: 'sine', gain: 0.15, delay: 0.12}
  ],
  antigrav: [
    {freq: 330, dur: 0.16, type: 'sine', gain: 0.09, delay: 0},
    {freq: 493.88, dur: 0.18, type: 'sine', gain: 0.1, delay: 0.1},
    {freq: 739.99, dur: 0.26, type: 'sine', gain: 0.09, delay: 0.2}
  ],
  corgi: [
    {freq: 480, dur: 0.09, type: 'square', gain: 0.09, delay: 0},
    {freq: 640, dur: 0.09, type: 'square', gain: 0.1, delay: 0.11},
    {freq: 560, dur: 0.14, type: 'triangle', gain: 0.09, delay: 0.22}
  ],
  drone: [
    {freq: 349.23, dur: 0.15, type: 'triangle', gain: 0.1, delay: 0},
    {freq: 523.25, dur: 0.2, type: 'sine', gain: 0.11, delay: 0.11},
    {freq: 698.46, dur: 0.24, type: 'sine', gain: 0.1, delay: 0.22}
  ],
  moneygun: [
    {freq: 587.33, dur: 0.11, type: 'triangle', gain: 0.11, delay: 0},
    {freq: 783.99, dur: 0.11, type: 'triangle', gain: 0.12, delay: 0.09},
    {freq: 987.77, dur: 0.14, type: 'sine', gain: 0.13, delay: 0.18},
    {freq: 1174.66, dur: 0.24, type: 'sine', gain: 0.12, delay: 0.27}
  ],
  galaxy: [
    {freq: 261.63, dur: 0.18, type: 'sine', gain: 0.1, delay: 0},
    {freq: 392, dur: 0.2, type: 'triangle', gain: 0.11, delay: 0.1},
    {freq: 523.25, dur: 0.22, type: 'sine', gain: 0.12, delay: 0.2},
    {freq: 783.99, dur: 0.3, type: 'sine', gain: 0.13, delay: 0.3}
  ]
}

const FALLBACK_PATTERN: readonly SfxNote[] = [
  {freq: 523.25, dur: 0.14, type: 'sine', gain: 0.09, delay: 0},
  {freq: 659.25, dur: 0.2, type: 'triangle', gain: 0.1, delay: 0.1}
]

/** Mengembalikan pola nada SFX tenang (gain <= 0.16) untuk key gift. */
export function giftSfxPattern(key: string): readonly SfxNote[] {
  return PATTERNS[key] ?? FALLBACK_PATTERN
}

export function createGiftSfx(options: {
  preview?: boolean
  now?: () => number
  createContext?: () => AudioContext | null
} = {}) {
  const now = options.now ?? (() => Date.now())
  const makeCtx =
    options.createContext ??
    (() => {
      const Ctor = (globalThis as {AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext}).AudioContext
        ?? (globalThis as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext
      return Ctor ? new Ctor() : null
    })

  let ctx: AudioContext | null = null
  let previewMuted = Boolean(options.preview)
  let ducked = false
  let lastEventId = ''
  let lastPlayedAt = -COOLDOWN_MS

  function ensureCtx(): AudioContext | null {
    if (!ctx) {
      try { ctx = makeCtx() } catch { return null }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => {})
    return ctx
  }

  function play(key: string, eventId: string, active: boolean): boolean {
    if (!active || previewMuted || !eventId || eventId === lastEventId) return false
    const tNow = now()
    if (tNow - lastPlayedAt < COOLDOWN_MS) return false
    const audio = ensureCtx()
    if (!audio) return false

    lastEventId = eventId
    lastPlayedAt = tNow
    const notes = giftSfxPattern(key)
    const mult = ducked ? DUCK_FACTOR : 1
    const base = audio.currentTime

    for (const note of notes) {
      const osc = audio.createOscillator()
      const gain = audio.createGain()
      const peak = Math.min(MAX_GAIN, note.gain) * mult
      const start = base + note.delay
      const end = start + note.dur
      osc.type = note.type
      osc.frequency.setValueAtTime(note.freq, start)
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.linearRampToValueAtTime(peak, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, end)
      osc.connect(gain)
      gain.connect(audio.destination)
      osc.start(start)
      osc.stop(end + 0.02)
    }
    return true
  }

  return {
    play,
    setPreviewMuted(muted: boolean) {
      previewMuted = muted
    },
    setDucking(active: boolean) {
      ducked = active
    },
    reset() {
      lastEventId = ''
    },
    dispose() {
      lastEventId = ''
      if (ctx && typeof ctx.close === 'function') {
        void ctx.close().catch(() => {})
      }
      ctx = null
    }
  }
}
