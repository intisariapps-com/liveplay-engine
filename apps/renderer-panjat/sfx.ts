export type PanjatSfxKind =
  | 'climb'
  | 'chalk'
  | 'oil'
  | 'fall_whistle'
  | 'splash'
  | 'fireworks'
  | 'corgi_bonk'
  | 'thunder'
  | 'win'

export const PANJAT_SFX_KINDS: readonly PanjatSfxKind[] = [
  'climb', 'chalk', 'oil', 'fall_whistle', 'splash', 'fireworks', 'corgi_bonk', 'thunder', 'win'
]

type ToneSpec = {
  freq: number
  endFreq?: number
  dur: number
  type: OscillatorType
  gain: number
  delay: number
}

const MAX_GAIN = 0.16
const COOLDOWN_MS = 200

const TONES: Record<PanjatSfxKind, readonly ToneSpec[]> = {
  climb: [{freq: 380, endFreq: 520, dur: 0.1, type: 'triangle', gain: 0.09, delay: 0}],
  chalk: [
    {freq: 620, endFreq: 880, dur: 0.14, type: 'sine', gain: 0.1, delay: 0},
    {freq: 880, endFreq: 1120, dur: 0.16, type: 'triangle', gain: 0.09, delay: 0.08}
  ],
  oil: [{freq: 260, endFreq: 130, dur: 0.22, type: 'sawtooth', gain: 0.11, delay: 0}],
  fall_whistle: [{freq: 920, endFreq: 180, dur: 0.65, type: 'sine', gain: 0.13, delay: 0}],
  splash: [
    {freq: 145, endFreq: 55, dur: 0.34, type: 'sawtooth', gain: 0.15, delay: 0},
    {freq: 95, endFreq: 42, dur: 0.38, type: 'triangle', gain: 0.14, delay: 0.06}
  ],
  fireworks: [
    {freq: 523.25, dur: 0.12, type: 'triangle', gain: 0.11, delay: 0},
    {freq: 659.25, dur: 0.14, type: 'triangle', gain: 0.12, delay: 0.09},
    {freq: 783.99, dur: 0.18, type: 'sine', gain: 0.13, delay: 0.18},
    {freq: 1046.5, dur: 0.28, type: 'sine', gain: 0.13, delay: 0.28}
  ],
  corgi_bonk: [
    {freq: 520, dur: 0.08, type: 'square', gain: 0.1, delay: 0},
    {freq: 160, endFreq: 80, dur: 0.2, type: 'triangle', gain: 0.14, delay: 0.09}
  ],
  thunder: [
    {freq: 135, endFreq: 68, dur: 0.24, type: 'sawtooth', gain: 0.14, delay: 0},
    {freq: 92, endFreq: 48, dur: 0.3, type: 'triangle', gain: 0.13, delay: 0.1}
  ],
  win: [
    {freq: 523.25, dur: 0.12, type: 'sine', gain: 0.12, delay: 0},
    {freq: 659.25, dur: 0.12, type: 'sine', gain: 0.12, delay: 0.1},
    {freq: 783.99, dur: 0.14, type: 'sine', gain: 0.13, delay: 0.2},
    {freq: 1046.5, dur: 0.32, type: 'triangle', gain: 0.14, delay: 0.3}
  ]
}

/** Web Audio SFX prosedural Panjat Pinang V2 (gain tenang <= 0.16, respek previewMuted). */
export function createPanjatSfx(options: {
  preview?: boolean
  now?: () => number
  createContext?: () => AudioContext | null
} = {}) {
  const now = options.now ?? (() => Date.now())
  const makeCtx = options.createContext ?? (() => {
    const Ctor = (globalThis as {AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext}).AudioContext
      ?? (globalThis as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext
    return Ctor ? new Ctor() : null
  })

  let ctx: AudioContext | null = null
  let previewMuted = Boolean(options.preview)
  let lastPlayedAt = -COOLDOWN_MS

  function ensureCtx(): AudioContext | null {
    if (!ctx) {
      try { ctx = makeCtx() } catch { return null }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => {})
    return ctx
  }

  function play(kind: PanjatSfxKind, active: boolean): boolean {
    if (!active || previewMuted) return false
    const tNow = now()
    if (tNow - lastPlayedAt < COOLDOWN_MS) return false
    const audio = ensureCtx()
    if (!audio) return false

    lastPlayedAt = tNow
    const base = audio.currentTime
    for (const note of TONES[kind]) {
      const osc = audio.createOscillator()
      const gain = audio.createGain()
      const peak = Math.min(MAX_GAIN, note.gain)
      const start = base + note.delay
      const end = start + note.dur
      osc.type = note.type
      osc.frequency.setValueAtTime(note.freq, start)
      if (note.endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, note.endFreq), end)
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
    dispose() {
      if (ctx && typeof ctx.close === 'function') void ctx.close().catch(() => {})
      ctx = null
    }
  }
}
