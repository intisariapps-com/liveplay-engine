import test from 'node:test'
import assert from 'node:assert/strict'
import {
  calmVolume,
  clipGain,
  dingGain,
  DUCK_FACTOR,
  playback,
  THUNDER_MAX_GAIN,
  thunderGain
} from '../apps/renderer-warung-bakso/ambience.ts'
import type {Scene} from '../games/warung-bakso/ambience.ts'

class FakeAudio {
  src: string
  loop = false
  volume = 0
  paused = true
  playCount = 0
  pauseCount = 0
  constructor(src: string) {
    this.src = src
  }
  async play() {
    this.playCount++
    this.paused = false
  }
  pause() {
    this.pauseCount++
    this.paused = true
  }
}

function createFakeEnv(options: {isPreview?: boolean; speaking?: boolean} = {}) {
  const createdAudios: FakeAudio[] = []
  const appended: unknown[] = []
  const button = {
    id: '',
    hidden: true,
    textContent: '',
    onclick: null as (() => void) | null
  }
  const stage = {
    dataset: {} as Record<string, string>,
    append(el: unknown) {
      appended.push(el)
    }
  } as unknown as HTMLElement

  const thunderGains: number[] = []
  const thunderFrequencies: number[] = []
  let nowMs = 0
  let nextId = 1
  const rafCallbacks = new Map<number, (now: number) => void>()

  const fakeCtx = {
    state: 'running',
    sampleRate: 8000,
    destination: {},
    resume: async () => {},
    createBuffer(_ch: number, len: number, _sr: number) {
      const buf = new Float32Array(len)
      return {getChannelData: () => buf}
    },
    createBufferSource() {
      return {
        buffer: null as unknown,
        connect(node: unknown) {
          return node
        },
        start() {}
      }
    },
    createBiquadFilter() {
      const filter = {
        type: 'lowpass',
        frequency: {value: 0},
        connect(node: unknown) {
          return node
        }
      }
      thunderFrequencies.push(0)
      Object.defineProperty(filter.frequency, 'value', {
        set(v: number) {
          thunderFrequencies[thunderFrequencies.length - 1] = v
        },
        get() {
          return thunderFrequencies[thunderFrequencies.length - 1]
        }
      })
      return filter
    },
    createGain() {
      const gainNode = {
        gain: {value: 0},
        connect(node: unknown) {
          return node
        }
      }
      thunderGains.push(0)
      Object.defineProperty(gainNode.gain, 'value', {
        set(v: number) {
          thunderGains[thunderGains.length - 1] = v
        },
        get() {
          return thunderGains[thunderGains.length - 1]
        }
      })
      return gainNode
    }
  }

  let speaking = !!options.speaking
  let pagehideHandler: (() => void) | undefined

  const deps = {
    isPreview: !!options.isPreview,
    createAudio: (src: string) => {
      const audio = new FakeAudio(src)
      createdAudios.push(audio)
      return audio as unknown as HTMLAudioElement
    },
    createButton: () => button as unknown as HTMLButtonElement,
    createAudioContext: () => fakeCtx as unknown as AudioContext,
    raf: (cb: (now: number) => void) => {
      const id = nextId++
      rafCallbacks.set(id, cb)
      return id
    },
    cancelRaf: (id: number) => {
      rafCallbacks.delete(id)
    },
    now: () => nowMs,
    isSpeaking: () => speaking,
    onPageHide: (fn: () => void) => {
      pagehideHandler = fn
    }
  }

  function flushFrames(stepMs = 400, steps = 4) {
    for (let i = 0; i < steps; i++) {
      nowMs += stepMs
      const pending = [...rafCallbacks.entries()]
      rafCallbacks.clear()
      for (const [, cb] of pending) cb(nowMs)
    }
  }

  return {
    stage,
    button,
    createdAudios,
    appended,
    thunderGains,
    thunderFrequencies,
    deps,
    flushFrames,
    setSpeaking(v: boolean) {
      speaking = v
    },
    triggerPageHide() {
      pagehideHandler?.()
    }
  }
}

async function flushMicrotasks() {
  await Promise.resolve()
  await Promise.resolve()
}

test('clipGain meratakan level relatif per klip/suasana dan calmVolume menghormati batas tenang', () => {
  const scenes: Scene[] = ['pagi', 'warung', 'angin', 'malam', 'hujan', 'petir']
  for (const scene of scenes) {
    const gain = clipGain(scene)
    assert.ok(gain > 0 && gain < 1, `clipGain(${scene}) harus di rentang (0, 1), dapat ${gain}`)
  }
  // Klip hujan (-1.4 dBFS) lebih diredam dibanding angin (-7.3 dBFS)
  assert.ok(clipGain('hujan') < clipGain('angin'))
  assert.ok(clipGain('warung') < clipGain('angin'))
  assert.ok(clipGain('malam') <= clipGain('angin'))

  // Volume 0 selalu 0
  assert.equal(calmVolume('warung', 0), 0)
  assert.equal(calmVolume('hujan', -10), 0)

  // Volume bawaan 30% tetap terukur lembut
  const warung30 = calmVolume('warung', 30)
  const hujan30 = calmVolume('hujan', 30)
  assert.ok(warung30 > 0.05 && warung30 < 0.3)
  assert.ok(hujan30 > 0.05 && hujan30 < 0.3)

  // Ducking menurunkan volume lebih lanjut secara proporsional
  const ducked = calmVolume('warung', 30, true)
  assert.ok(ducked > 0 && ducked < warung30)
  assert.ok(Math.abs(ducked - warung30 * DUCK_FACTOR) < 1e-6)
})

test('thunderGain membatasi lonjakan puncak guntur agar tidak mengejutkan', () => {
  assert.equal(thunderGain(0), 0)
  assert.equal(thunderGain(-0.2), 0)

  const atDefault = thunderGain(0.3)
  assert.ok(atDefault > 0 && atDefault < 0.15, `thunderGain(0.3) harus lembut, dapat ${atDefault}`)

  const atMax = thunderGain(1)
  assert.ok(atMax <= THUNDER_MAX_GAIN && THUNDER_MAX_GAIN <= 0.3, `thunderGain(1) harus dibatasi <= ${THUNDER_MAX_GAIN}`)

  const ducked = thunderGain(0.3, true)
  assert.ok(ducked > 0 && ducked < atDefault)
})

test('pratinjau dashboard tetap senyap tanpa elemen audio atau tombol', () => {
  const env = createFakeEnv({isPreview: true})
  const sound = playback(env.stage, env.deps)
  assert.equal(env.stage.dataset.playing, 'preview')
  assert.equal(env.appended.length, 0)

  sound({mode: 'auto', scene: 'hujan', volume: 50})
  sound.thunder()
  assert.equal(env.createdAudios.length, 0)
  assert.equal(env.thunderGains.length, 0)
})

test('mode off dan volume nol benar-benar hening', async () => {
  const env = createFakeEnv()
  const sound = playback(env.stage, env.deps)

  sound({mode: 'auto', scene: 'warung', volume: 30})
  await flushMicrotasks()
  env.flushFrames()
  assert.equal(env.stage.dataset.playing, 'warung')
  assert.equal(env.createdAudios[0].paused, false)
  assert.ok(env.createdAudios[0].volume > 0)

  // Volume nol
  sound({mode: 'auto', scene: 'warung', volume: 0})
  assert.equal(env.stage.dataset.playing, 'off')
  assert.equal(env.createdAudios[0].paused, true)
  assert.equal(env.createdAudios[0].volume, 0)

  // Nyalakan lagi lalu mode off
  sound({mode: 'hujan', scene: 'hujan', volume: 40})
  await flushMicrotasks()
  env.flushFrames()
  assert.equal(env.stage.dataset.playing, 'hujan')

  sound({mode: 'off', scene: 'hujan', volume: 40})
  assert.equal(env.stage.dataset.playing, 'off')
  assert.ok(env.createdAudios.every(a => a.paused && a.volume === 0))
})

test('jeda/putus menghentikan pemutaran dan reconnect tidak membuat sumber audio ganda', async () => {
  const env = createFakeEnv()
  const sound = playback(env.stage, env.deps)

  sound({mode: 'auto', scene: 'hujan', volume: 40})
  await flushMicrotasks()
  env.flushFrames()
  assert.equal(env.createdAudios.length, 1)
  const hujanAudio = env.createdAudios[0]
  assert.equal(hujanAudio.paused, false)

  // Jeda / putus koneksi
  sound(undefined)
  assert.equal(env.stage.dataset.playing, 'off')
  assert.equal(hujanAudio.paused, true)
  assert.equal(hujanAudio.volume, 0)

  // Reconnect dengan scene sama -> tidak membuat elemen Audio baru
  sound({mode: 'auto', scene: 'hujan', volume: 40})
  await flushMicrotasks()
  env.flushFrames()
  assert.equal(env.createdAudios.length, 1)
  assert.equal(hujanAudio.paused, false)
  assert.ok(Math.abs(hujanAudio.volume - calmVolume('hujan', 40)) < 1e-6)
})

test('ducking merendahkan suara suasana saat TTS aktif dan memulihkan setelah selesai', async () => {
  const env = createFakeEnv()
  const sound = playback(env.stage, env.deps)

  sound({mode: 'auto', scene: 'warung', volume: 40})
  await flushMicrotasks()
  env.flushFrames()
  const normalVol = env.createdAudios[0].volume
  assert.ok(Math.abs(normalVol - calmVolume('warung', 40)) < 1e-6)

  sound.setDucking(true)
  env.flushFrames()
  const duckedVol = env.createdAudios[0].volume
  assert.ok(duckedVol < normalVol)
  assert.ok(Math.abs(duckedVol - calmVolume('warung', 40, true)) < 1e-6)

  sound.setDucking(false)
  env.flushFrames()
  assert.ok(Math.abs(env.createdAudios[0].volume - normalVol) < 1e-6)
})

test('playback.thunder menggunakan gain terbatas dan merendah saat TTS aktif', async () => {
  const env = createFakeEnv()
  const sound = playback(env.stage, env.deps)

  // Saat off tidak bunyi
  sound.thunder()
  assert.equal(env.thunderGains.length, 0)

  sound({mode: 'petir', scene: 'petir', volume: 30})
  await flushMicrotasks()
  env.flushFrames()

  sound.thunder()
  assert.equal(env.thunderGains.length, 1)
  assert.ok(env.thunderGains[0] > 0 && env.thunderGains[0] <= THUNDER_MAX_GAIN)
  assert.ok(env.thunderFrequencies[0] <= 130)

  env.setSpeaking(true)
  sound.thunder()
  assert.equal(env.thunderGains.length, 2)
  assert.ok(env.thunderGains[1] < env.thunderGains[0])
})

test('S15.7 dingGain membatasi puncak denting saji <= 0.14 dan merendah saat ducking', () => {
  assert.equal(dingGain(0), 0)
  assert.equal(dingGain(-15), 0)
  assert.equal(dingGain(Number.NaN), 0)

  const at30 = dingGain(30)
  assert.ok(at30 > 0 && at30 <= 0.14, `dingGain(30) harus tenang <= 0.14, dapat ${at30}`)

  const at100 = dingGain(100)
  assert.ok(at100 > at30 && at100 <= 0.14, `dingGain(100) harus <= 0.14, dapat ${at100}`)
  assert.equal(dingGain(150), at100)

  const ducked = dingGain(50, true)
  const normal = dingGain(50, false)
  assert.ok(ducked > 0 && ducked < normal)
})

test('S15.7 playback.ding menghormati pratinjau, state suara, cooldown 2500ms, ducking, dan mendukung oscillator', async () => {
  // Pratinjau iframe selalu menolak ding
  const previewEnv = createFakeEnv({isPreview: true})
  const previewSound = playback(previewEnv.stage, previewEnv.deps)
  assert.equal(previewSound.ding(1000), false)
  assert.equal(previewEnv.thunderGains.length, 0)

  // Saat off tidak berbunyi
  const env = createFakeEnv()
  const sound = playback(env.stage, env.deps)
  assert.equal(sound.ding(1000), false)
  assert.equal(env.thunderGains.length, 0)

  // Aktifkan suasana warung (memakai fallback buffer di fakeCtx bawaan)
  sound({mode: 'auto', scene: 'warung', volume: 40})
  await flushMicrotasks()
  env.flushFrames()

  assert.equal(sound.ding(1000), true)
  assert.equal(env.thunderGains.length, 1)
  assert.ok(env.thunderGains[0] > 0 && env.thunderGains[0] <= 0.14)

  // Burst dalam cooldown < 2500ms ditolak
  assert.equal(sound.ding(2500), false)
  assert.equal(sound.ding(3499), false)
  assert.equal(env.thunderGains.length, 1)

  // Setelah >= 2500ms saat TTS berbicara -> gain diredam (ducked)
  env.setSpeaking(true)
  assert.equal(sound.ding(3500), true)
  assert.equal(env.thunderGains.length, 2)
  assert.ok(env.thunderGains[1] > 0 && env.thunderGains[1] < env.thunderGains[0])

  // Bila tombol izin suara muncul (!button.hidden), ding ditolak
  env.button.hidden = false
  assert.equal(sound.ding(7000), false)
  assert.equal(env.thunderGains.length, 2)

  // Jalur Web Audio dengan createOscillator (880 Hz -> 1320 Hz, durasi 0.18 dtk)
  const oscCalls: {freqs: number[]; started: number; stopped: number; peak: number}[] = []
  const oscEnv = createFakeEnv()
  oscEnv.deps.createAudioContext = () => {
    let lastPeak = 0
    return {
      state: 'running',
      currentTime: 2,
      sampleRate: 44100,
      destination: {},
      resume: async () => {},
      createGain() {
        const g = {
          gain: {
            value: 0,
            setValueAtTime(v: number) {
              lastPeak = v
            },
            exponentialRampToValueAtTime() {}
          },
          connect(node: unknown) {
            return node
          }
        }
        Object.defineProperty(g.gain, 'value', {
          set(v: number) {
            lastPeak = v
          },
          get() {
            return lastPeak
          }
        })
        return g
      },
      createOscillator() {
        const record = {freqs: [] as number[], started: -1, stopped: -1, peak: 0}
        oscCalls.push(record)
        let currentFreq = 0
        const freqParam = {
          setValueAtTime(v: number) {
            record.freqs.push(v)
          },
          exponentialRampToValueAtTime(v: number) {
            record.freqs.push(v)
          }
        }
        Object.defineProperty(freqParam, 'value', {
          set(v: number) {
            currentFreq = v
            record.freqs.push(v)
          },
          get() {
            return currentFreq
          }
        })
        return {
          type: 'sine',
          frequency: freqParam,
          connect(node: unknown) {
            return node
          },
          start(t = 0) {
            record.started = t
            record.peak = lastPeak
          },
          stop(t = 0) {
            record.stopped = t
          }
        }
      }
    } as unknown as AudioContext
  }
  const oscSound = playback(oscEnv.stage, oscEnv.deps)
  oscSound({mode: 'auto', scene: 'warung', volume: 50})
  await flushMicrotasks()
  oscEnv.flushFrames()

  assert.equal(oscSound.ding(5000), true)
  assert.equal(oscCalls.length, 1)
  assert.ok(oscCalls[0].freqs.includes(880))
  assert.ok(oscCalls[0].freqs.includes(1320))
  assert.ok(Math.abs((oscCalls[0].stopped - oscCalls[0].started) - 0.18) < 1e-6)
  assert.ok(oscCalls[0].peak > 0 && oscCalls[0].peak <= 0.14)
})
