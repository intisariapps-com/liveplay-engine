export type PanjatAmbienceMode = 'auto' | 'calm' | 'storm' | 'off'

export type PanjatAmbienceInput = {
  active: boolean
  mode: PanjatAmbienceMode
  volume: number
  stormy: boolean
  rainy: boolean
}

const DUCK_FACTOR = 0.35
const BASE_CEILING = 0.42

export function panjatAmbienceGain(volumePercent: number, ducked: boolean): number {
  if (!Number.isFinite(volumePercent) || volumePercent <= 0) return 0
  const norm = Math.min(100, Math.max(0, volumePercent)) / 100
  return Number((norm * BASE_CEILING * (ducked ? DUCK_FACTOR : 1)).toFixed(4))
}

/**
 * Pengelola Suasana Cuaca & Latar Panjat Pinang 3D (v3.1.0):
 * - Memanfaatkan ulang aset broadcast 48kHz /angin.mp3 & /hujan.mp3 (zero bloat repo).
 * - Mode auto/calm/storm/off, ducking otomatis 35% saat TTS berbicara, respek previewMuted,
 *   serta callback onAutoplayBlocked untuk memunculkan tombol ramah #enable-sound.
 */
export function createPanjatAmbience(options: {
  preview?: boolean
  createAudio?: (src: string) => HTMLAudioElement
  onAutoplayBlocked?: (blocked: boolean) => void
} = {}) {
  const makeAudio = options.createAudio ?? (src => new Audio(src))
  let previewMuted = Boolean(options.preview)
  let ducked = false
  let currentSrc = ''
  let currentEl: HTMLAudioElement | null = null
  let lastInput: PanjatAmbienceInput = {active: false, mode: 'off', volume: 0, stormy: false, rainy: false}

  function pickClip(input: PanjatAmbienceInput): string | null {
    if (!input.active || previewMuted || input.mode === 'off' || input.volume <= 0) return null
    if (input.mode === 'storm') return input.rainy ? '/hujan.mp3' : '/angin.mp3'
    if (input.mode === 'calm') return '/angin.mp3'
    // mode === 'auto': angin saat badai/topan/malam, hujan saat chaos/sabun
    if (input.rainy) return '/hujan.mp3'
    if (input.stormy) return '/angin.mp3'
    return '/angin.mp3'
  }

  function applyVolume(input: PanjatAmbienceInput) {
    if (!currentEl) return
    const calmScale = input.mode === 'calm' || (input.mode === 'auto' && !input.stormy && !input.rainy) ? 0.55 : 1
    currentEl.volume = Math.min(1, panjatAmbienceGain(input.volume * calmScale, ducked))
  }

  function stopCurrent() {
    if (!currentEl) return
    try { currentEl.pause() } catch {}
    currentEl = null
    currentSrc = ''
  }

  function sync(input: PanjatAmbienceInput) {
    lastInput = input
    const nextSrc = pickClip(input)
    if (!nextSrc) {
      stopCurrent()
      return
    }
    if (currentSrc !== nextSrc || !currentEl) {
      stopCurrent()
      const el = makeAudio(nextSrc)
      el.loop = true
      currentEl = el
      currentSrc = nextSrc
      applyVolume(input)
      const p = el.play()
      if (p && typeof p.then === 'function') {
        p.then(() => options.onAutoplayBlocked?.(false)).catch(() => options.onAutoplayBlocked?.(true))
      }
      return
    }
    applyVolume(input)
    if (currentEl.paused) {
      const p = currentEl.play()
      if (p && typeof p.then === 'function') {
        p.then(() => options.onAutoplayBlocked?.(false)).catch(() => options.onAutoplayBlocked?.(true))
      }
    }
  }

  return {
    update: sync,
    unlock() {
      sync(lastInput)
    },
    setPreviewMuted(muted: boolean) {
      previewMuted = muted
      sync(lastInput)
    },
    setDucking(active: boolean) {
      if (ducked === active) return
      ducked = active
      applyVolume(lastInput)
    },
    dispose() {
      stopCurrent()
    }
  }
}
