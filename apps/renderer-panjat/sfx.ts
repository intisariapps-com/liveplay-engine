import {
  createNoiseBank,
  PANJAT_SFX_CHANNEL,
  triggerPanjatSynth,
  type NoiseBank,
  type PanjatSfxKind,
  type SfxChannel
} from './sfx-synth.ts'

export type {PanjatSfxKind, SfxChannel}

export const PANJAT_SFX_KINDS: readonly PanjatSfxKind[] = [
  'climb', 'chalk', 'oil', 'fall_whistle', 'splash', 'duck_squeak',
  'crowd_laugh', 'crowd_cheer', 'fireworks', 'corgi_bonk', 'wind_gust',
  'thunder', 'spicy_sizzle', 'ice_freeze', 'cliff_heartbeat', 'crown_coup', 'win'
]

const CHANNEL_COOLDOWN_MS: Record<SfxChannel, number> = {
  movement: 200,
  comedy: 240,
  weather: 650,
  crowd: 700,
  fanfare: 260
}

const DUCK_FACTOR = 0.45

/**
 * Web Audio SFX Multi-Kanal Panjat Pinang 3D (v3.1.0):
 * - 5 kanal cooldown independen (movement, comedy, weather, crowd, fanfare) agar efek berlapis tidak saling blokir.
 * - Master GainNode + DynamicsCompressorNode (Limiter anti-clipping di OBS/LIVE Studio).
 * - Mendukung setVolume(0..100), setDucking(speaking), previewMuted, dan unlock autoplay.
 */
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
  let masterGain: GainNode | null = null
  let outputNode: AudioNode | null = null
  let noiseBank: NoiseBank = {white: null, pink: null}
  let previewMuted = Boolean(options.preview)
  let volumePct = 80
  let ducked = false
  const channelLastPlayed: Partial<Record<SfxChannel, number>> = {}

  function applyMasterGain() {
    if (!masterGain || !ctx) return
    const target = Math.max(0, Math.min(1, volumePct / 100)) * (ducked ? DUCK_FACTOR : 1)
    if (typeof masterGain.gain.setTargetAtTime === 'function') {
      masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.04)
    } else if (typeof masterGain.gain.setValueAtTime === 'function') {
      masterGain.gain.setValueAtTime(target, ctx.currentTime)
    } else {
      masterGain.gain.value = target
    }
  }

  function ensureCtx(): AudioContext | null {
    if (!ctx) {
      try { ctx = makeCtx() } catch { return null }
      if (ctx) {
        masterGain = ctx.createGain()
        if (typeof ctx.createDynamicsCompressor === 'function') {
          const comp = ctx.createDynamicsCompressor()
          comp.threshold.value = -14
          comp.knee.value = 12
          comp.ratio.value = 6
          comp.attack.value = 0.005
          comp.release.value = 0.15
          masterGain.connect(comp)
          comp.connect(ctx.destination)
        } else {
          masterGain.connect(ctx.destination)
        }
        outputNode = masterGain
        noiseBank = createNoiseBank(ctx)
        applyMasterGain()
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => {})
    return ctx
  }

  function play(kind: PanjatSfxKind, active: boolean): boolean {
    if (!active || previewMuted || volumePct <= 0) return false
    const channel = PANJAT_SFX_CHANNEL[kind]
    const tNow = now()
    const prev = channelLastPlayed[channel] ?? -Infinity
    if (tNow - prev < CHANNEL_COOLDOWN_MS[channel]) return false
    const audio = ensureCtx()
    if (!audio || !outputNode) return false

    channelLastPlayed[channel] = tNow
    triggerPanjatSynth(audio, outputNode, noiseBank, kind)
    return true
  }

  return {
    play,
    unlock() {
      ensureCtx()
    },
    isSuspended() {
      return Boolean(ctx && ctx.state === 'suspended')
    },
    setPreviewMuted(muted: boolean) {
      previewMuted = muted
    },
    setVolume(pct: number) {
      volumePct = Math.max(0, Math.min(100, Math.round(pct)))
      applyMasterGain()
    },
    setDucking(active: boolean) {
      if (ducked === active) return
      ducked = active
      applyMasterGain()
    },
    dispose() {
      if (ctx && typeof ctx.close === 'function') void ctx.close().catch(() => {})
      ctx = null
      masterGain = null
      outputNode = null
      noiseBank = {white: null, pink: null}
    }
  }
}
