export type PanjatSfxKind =
  | 'climb'
  | 'chalk'
  | 'oil'
  | 'fall_whistle'
  | 'splash'
  | 'duck_squeak'
  | 'crowd_laugh'
  | 'crowd_cheer'
  | 'fireworks'
  | 'corgi_bonk'
  | 'wind_gust'
  | 'thunder'
  | 'spicy_sizzle'
  | 'ice_freeze'
  | 'cliff_heartbeat'
  | 'crown_coup'
  | 'win'

export type SfxChannel = 'movement' | 'comedy' | 'weather' | 'crowd' | 'fanfare'

export const PANJAT_SFX_CHANNEL: Record<PanjatSfxKind, SfxChannel> = {
  climb: 'movement',
  chalk: 'movement',
  oil: 'comedy',
  fall_whistle: 'movement',
  splash: 'comedy',
  duck_squeak: 'fanfare',
  crowd_laugh: 'crowd',
  crowd_cheer: 'crowd',
  fireworks: 'fanfare',
  corgi_bonk: 'comedy',
  wind_gust: 'weather',
  thunder: 'weather',
  spicy_sizzle: 'comedy',
  ice_freeze: 'comedy',
  cliff_heartbeat: 'movement',
  crown_coup: 'fanfare',
  win: 'fanfare'
}

export type NoiseBank = {
  white: AudioBuffer | null
  pink: AudioBuffer | null
}

/** Alokasi buffer White & Pink Noise 2 detik sekali saja (0 GC spike per event). */
export function createNoiseBank(audio: AudioContext): NoiseBank {
  if (typeof audio.createBuffer !== 'function') return {white: null, pink: null}
  const sr = Math.max(8000, audio.sampleRate || 24000)
  const len = Math.floor(sr * 2)
  const white = audio.createBuffer(1, len, sr)
  const pink = audio.createBuffer(1, len, sr)
  const wData = white.getChannelData(0)
  const pData = pink.getChannelData(0)
  let b0 = 0, b1 = 0, b2 = 0
  for (let i = 0; i < len; i++) {
    const r = Math.random() * 2 - 1
    wData[i] = r
    b0 = 0.997 * b0 + r * 0.029
    b1 = 0.985 * b1 + r * 0.032
    b2 = 0.95 * b2 + r * 0.048
    pData[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + r * 0.18) * 1.4))
  }
  return {white, pink}
}

function playOsc(
  audio: AudioContext,
  dest: AudioNode,
  opts: {
    type: OscillatorType
    freq: number
    endFreq?: number
    delay?: number
    dur: number
    gain: number
  }
) {
  const osc = audio.createOscillator()
  const g = audio.createGain()
  const start = audio.currentTime + (opts.delay ?? 0)
  const end = start + opts.dur
  osc.type = opts.type
  osc.frequency.setValueAtTime(Math.max(20, opts.freq), start)
  if (opts.endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), end)
  g.gain.setValueAtTime(0.0001, start)
  g.gain.linearRampToValueAtTime(opts.gain, start + Math.min(0.025, opts.dur * 0.25))
  g.gain.exponentialRampToValueAtTime(0.0001, end)
  osc.connect(g)
  g.connect(dest)
  osc.start(start)
  osc.stop(end + 0.02)
}

function playFilteredNoise(
  audio: AudioContext,
  dest: AudioNode,
  buf: AudioBuffer | null,
  opts: {
    filterType: BiquadFilterType
    freq: number
    endFreq?: number
    q?: number
    delay?: number
    attack?: number
    dur: number
    gain: number
  }
) {
  if (!buf || typeof audio.createBufferSource !== 'function' || typeof audio.createBiquadFilter !== 'function') {
    return
  }
  const src = audio.createBufferSource()
  src.buffer = buf
  const filter = audio.createBiquadFilter()
  filter.type = opts.filterType
  const start = audio.currentTime + (opts.delay ?? 0)
  const end = start + opts.dur
  filter.frequency.setValueAtTime(Math.max(30, opts.freq), start)
  if (opts.endFreq) filter.frequency.exponentialRampToValueAtTime(Math.max(30, opts.endFreq), end)
  filter.Q.value = opts.q ?? 1.4

  const g = audio.createGain()
  const atk = Math.min(opts.attack ?? 0.02, opts.dur * 0.35)
  g.gain.setValueAtTime(0.0001, start)
  g.gain.linearRampToValueAtTime(opts.gain, start + atk)
  g.gain.exponentialRampToValueAtTime(0.0001, end)

  src.connect(filter)
  filter.connect(g)
  g.connect(dest)
  src.start(start)
  src.stop(end + 0.03)
}

/**
 * Mensintesis 17 efek suara berlapis Panjat Pinang 3D (slapstick jatuh, BYUR! lumpur,
 * bebek karet, ketawa penonton, sorak meriah 17-an, angin topan, petir, kembang api, dll.).
 */
export function triggerPanjatSynth(audio: AudioContext, dest: AudioNode, bank: NoiseBank, kind: PanjatSfxKind) {
  switch (kind) {
    case 'climb':
      playOsc(audio, dest, {type: 'triangle', freq: 380, endFreq: 540, dur: 0.1, gain: 0.085})
      break
    case 'chalk':
      playOsc(audio, dest, {type: 'sine', freq: 620, endFreq: 920, dur: 0.14, gain: 0.1})
      playOsc(audio, dest, {type: 'triangle', freq: 920, endFreq: 1240, delay: 0.07, dur: 0.16, gain: 0.09})
      playFilteredNoise(audio, dest, bank.white, {filterType: 'highpass', freq: 2400, dur: 0.16, gain: 0.05})
      break
    case 'oil':
      playOsc(audio, dest, {type: 'sawtooth', freq: 270, endFreq: 115, dur: 0.24, gain: 0.1})
      playOsc(audio, dest, {type: 'sine', freq: 340, endFreq: 180, delay: 0.09, dur: 0.16, gain: 0.08})
      playFilteredNoise(audio, dest, bank.pink, {filterType: 'bandpass', freq: 620, endFreq: 240, q: 2.2, dur: 0.26, gain: 0.09})
      break
    case 'fall_whistle':
      // Slide whistle kartun turun panjang
      playOsc(audio, dest, {type: 'sine', freq: 1150, endFreq: 210, dur: 0.64, gain: 0.13})
      playOsc(audio, dest, {type: 'triangle', freq: 1180, endFreq: 225, delay: 0.03, dur: 0.56, gain: 0.05})
      break
    case 'splash':
      // BYUR! Cipratan lumpur ber-noise + sub-bass thump + 3 gelembung bloop
      playOsc(audio, dest, {type: 'sawtooth', freq: 135, endFreq: 42, dur: 0.34, gain: 0.14})
      playFilteredNoise(audio, dest, bank.white, {filterType: 'bandpass', freq: 920, endFreq: 190, q: 1.5, dur: 0.45, gain: 0.16})
      playOsc(audio, dest, {type: 'sine', freq: 220, endFreq: 480, delay: 0.18, dur: 0.09, gain: 0.07})
      playOsc(audio, dest, {type: 'sine', freq: 290, endFreq: 560, delay: 0.29, dur: 0.08, gain: 0.06})
      break
    case 'duck_squeak':
      // Bebek karet "SQUEAK!" naik-turun lucu
      playOsc(audio, dest, {type: 'triangle', freq: 1380, endFreq: 2150, dur: 0.07, gain: 0.12})
      playOsc(audio, dest, {type: 'triangle', freq: 2150, endFreq: 1220, delay: 0.065, dur: 0.09, gain: 0.11})
      break
    case 'crowd_laugh':
      // Ketawa kocak multi-suara warga desa ("ha-ha-ha-ha-ha!")
      for (let i = 0; i < 5; i++) {
        const d = i * 0.135
        const f = 540 - i * 38
        playOsc(audio, dest, {type: 'triangle', freq: f, endFreq: f * 0.84, delay: d, dur: 0.095, gain: 0.08})
        playOsc(audio, dest, {type: 'sine', freq: f * 1.28, endFreq: f * 1.05, delay: d + 0.02, dur: 0.085, gain: 0.055})
        playFilteredNoise(audio, dest, bank.pink, {
          filterType: 'bandpass', freq: 920 - i * 45, q: 3.6, delay: d, dur: 0.1, gain: 0.09
        })
      }
      break
    case 'crowd_cheer':
      // Sorak-sorak meriah 17-an + tepuk tangan beruntun
      playFilteredNoise(audio, dest, bank.pink, {
        filterType: 'bandpass', freq: 880, endFreq: 1320, q: 1.8, attack: 0.22, dur: 1.5, gain: 0.13
      })
      playFilteredNoise(audio, dest, bank.white, {
        filterType: 'bandpass', freq: 2200, q: 2.2, attack: 0.18, dur: 1.35, gain: 0.08
      })
      for (let i = 0; i < 6; i++) {
        playFilteredNoise(audio, dest, bank.white, {
          filterType: 'bandpass', freq: 1650 + (i % 3) * 260, q: 3.0, delay: 0.12 + i * 0.16, dur: 0.06, gain: 0.09
        })
      }
      break
    case 'fireworks':
      // Peluit kembang api naik -> DUAR! -> crackle percikan bintang
      playOsc(audio, dest, {type: 'sine', freq: 420, endFreq: 1680, dur: 0.28, gain: 0.09})
      playOsc(audio, dest, {type: 'triangle', freq: 110, endFreq: 38, delay: 0.28, dur: 0.26, gain: 0.14})
      playFilteredNoise(audio, dest, bank.white, {filterType: 'lowpass', freq: 1100, endFreq: 220, delay: 0.28, dur: 0.42, gain: 0.16})
      for (let i = 0; i < 4; i++) {
        playFilteredNoise(audio, dest, bank.white, {
          filterType: 'highpass', freq: 3400, delay: 0.42 + i * 0.09, dur: 0.05, gain: 0.08
        })
      }
      break
    case 'wind_gust':
      // Angin topan menderu (resonant bandpass sweep 1,7 dtk)
      playFilteredNoise(audio, dest, bank.pink, {
        filterType: 'bandpass', freq: 210, endFreq: 960, q: 4.5, attack: 0.25, dur: 0.85, gain: 0.15
      })
      playFilteredNoise(audio, dest, bank.pink, {
        filterType: 'bandpass', freq: 940, endFreq: 240, q: 4.0, delay: 0.72, attack: 0.1, dur: 1.0, gain: 0.14
      })
      playOsc(audio, dest, {type: 'sine', freq: 180, endFreq: 320, dur: 0.75, gain: 0.05})
      break
    case 'thunder':
      // Petir crack tajam + guntur bergema panjang
      playFilteredNoise(audio, dest, bank.white, {filterType: 'highpass', freq: 1800, dur: 0.07, gain: 0.16})
      playOsc(audio, dest, {type: 'sawtooth', freq: 128, endFreq: 44, dur: 0.3, gain: 0.13})
      playFilteredNoise(audio, dest, bank.pink, {
        filterType: 'lowpass', freq: 240, endFreq: 75, delay: 0.05, attack: 0.04, dur: 1.25, gain: 0.17
      })
      break
    case 'spicy_sizzle':
      // Cabai pedas: desis uap "PSSSSSH!" + peluit telinga
      playFilteredNoise(audio, dest, bank.white, {filterType: 'highpass', freq: 2800, dur: 0.48, gain: 0.12})
      playOsc(audio, dest, {type: 'sawtooth', freq: 1450, endFreq: 2250, delay: 0.04, dur: 0.34, gain: 0.08})
      break
    case 'ice_freeze':
      // Es krim beku: kilau kristal tinggi
      playOsc(audio, dest, {type: 'sine', freq: 1760, dur: 0.14, gain: 0.09})
      playOsc(audio, dest, {type: 'sine', freq: 2349, delay: 0.07, dur: 0.16, gain: 0.09})
      playOsc(audio, dest, {type: 'triangle', freq: 3136, delay: 0.14, dur: 0.22, gain: 0.08})
      break
    case 'cliff_heartbeat':
      // Detak jantung tegang "DUG-dug"
      playOsc(audio, dest, {type: 'sine', freq: 72, endFreq: 44, dur: 0.12, gain: 0.14})
      playOsc(audio, dest, {type: 'sine', freq: 64, endFreq: 42, delay: 0.16, dur: 0.1, gain: 0.11})
      break
    case 'corgi_bonk':
      // Gonggongan gemoy + BONK kartun
      playOsc(audio, dest, {type: 'square', freq: 520, endFreq: 680, dur: 0.08, gain: 0.09})
      playOsc(audio, dest, {type: 'triangle', freq: 175, endFreq: 72, delay: 0.09, dur: 0.22, gain: 0.15})
      break
    case 'crown_coup':
      // Fanfare pendek Kudeta Takhta Sultan
      playOsc(audio, dest, {type: 'triangle', freq: 587.33, dur: 0.12, gain: 0.12})
      playOsc(audio, dest, {type: 'triangle', freq: 880, delay: 0.1, dur: 0.14, gain: 0.13})
      playOsc(audio, dest, {type: 'sine', freq: 1174.66, delay: 0.22, dur: 0.28, gain: 0.13})
      break
    case 'win':
      // Fanfare Juara Puncak 17-an
      playOsc(audio, dest, {type: 'triangle', freq: 392, dur: 0.11, gain: 0.12})
      playOsc(audio, dest, {type: 'triangle', freq: 523.25, delay: 0.1, dur: 0.12, gain: 0.13})
      playOsc(audio, dest, {type: 'triangle', freq: 659.25, delay: 0.21, dur: 0.14, gain: 0.13})
      playOsc(audio, dest, {type: 'sine', freq: 783.99, delay: 0.34, dur: 0.16, gain: 0.14})
      playOsc(audio, dest, {type: 'triangle', freq: 1046.5, delay: 0.48, dur: 0.4, gain: 0.14})
      break
  }
}
