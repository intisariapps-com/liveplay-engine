import assert from 'node:assert/strict'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {
  formatPanjatCliffhanger,
  formatPanjatCrowdReaction,
  formatPanjatFailSplash,
  formatPanjatGiftCallout,
  formatPanjatIdleCall,
  formatPanjatSultanCoup,
  formatPanjatWinSummit,
  normalizePanjatSpeech,
  sanitizePanjatSpeakerName
} from '../games/panjat-pinang/phrases.ts'
import {createPanjatSfx, PANJAT_SFX_KINDS} from '../apps/renderer-panjat-pinang/sfx.ts'
import {createPanjatAmbience, panjatAmbienceGain} from '../apps/renderer-panjat-pinang/ambience.ts'
import {createPanjatServerTts} from '../apps/server/tts-panjat.ts'
import {createPanjatClientTts} from '../apps/renderer-panjat-pinang/tts.ts'
import {buildServer} from '../apps/server/index.ts'
import type {PanjatSnapshot} from '../packages/client/panjat-pinang.ts'
import type {TtsClip, TtsProvider, TtsRole} from '../apps/server/tts.ts'

test('Panjat v3.1 Fase 2: phrases.ts menormalisasi teks, sanitasi username, & memvariasikan komentar MC/Warga', () => {
  assert.equal(sanitizePanjatSpeakerName('  @Sultan___Raka99999999!! '), 'Sultan_Raka999')
  assert.equal(normalizePanjatSpeech('Ketik NAIK atau PINANG buat VIP FEVER!'), 'Ketik naik atau pinang buat vip fever!')

  const f1 = formatPanjatFailSplash('Dimas', 'SultanDonat', 0)
  const f2 = formatPanjatFailSplash('Dimas', 'SultanDonat', 1)
  assert.notEqual(f1, f2)
  assert.match(f1, /Dimas/)

  const w1 = formatPanjatWinSummit('Rina', 'Sepeda 17-an', 0)
  assert.match(w1, /Rina/)
  assert.match(w1, /Sepeda/)

  assert.match(formatPanjatCliffhanger('Budi', 0), /Budi/)
  assert.match(formatPanjatSultanCoup('SultanRaka', 'Budi', 0), /SultanRaka/)
  assert.match(formatPanjatGiftCallout('PedasMan', 'Cabai', 'cabai', 0), /PedasMan/)
  assert.ok(formatPanjatIdleCall(0).length > 10)
  assert.ok(formatPanjatCrowdReaction('fail', 0).length > 5)
  assert.ok(formatPanjatCrowdReaction('win', 0).length > 5)
})

test('Panjat v3.1 Fase 2: 16 SFX multi-kanal tidak saling memblokir, memakai noise+compressor & mematuhi ducking', () => {
  assert.ok(PANJAT_SFX_KINDS.length >= 16)
  for (const required of [
    'fall_whistle', 'splash', 'duck_squeak', 'crowd_laugh', 'crowd_cheer',
    'fireworks', 'win', 'wind_gust', 'thunder', 'spicy_sizzle', 'ice_freeze',
    'cliff_heartbeat', 'crown_coup', 'corgi_bonk', 'chalk', 'climb'
  ] as const) {
    assert.ok(PANJAT_SFX_KINDS.includes(required), `SFX ${required} harus terdaftar`)
  }

  let oscCount = 0
  let noiseCount = 0
  let filterCount = 0
  let compressorCreated = false
  let lastMasterGain = 0
  const fakeCtx = {
    currentTime: 0,
    sampleRate: 24000,
    state: 'running',
    destination: {},
    resume: () => Promise.resolve(),
    close: () => Promise.resolve(),
    createDynamicsCompressor: () => {
      compressorCreated = true
      return {
        threshold: {value: 0}, knee: {value: 0}, ratio: {value: 0}, attack: {value: 0}, release: {value: 0},
        connect() {}
      }
    },
    createBuffer: (_ch: number, len: number) => ({getChannelData: () => new Float32Array(len)}),
    createBufferSource: () => {
      noiseCount++
      return {buffer: null, connect() {}, start() {}, stop() {}}
    },
    createBiquadFilter: () => {
      filterCount++
      return {
        type: 'bandpass',
        frequency: {value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}},
        Q: {value: 1},
        connect() {}
      }
    },
    createOscillator: () => {
      oscCount++
      return {
        type: 'sine',
        frequency: {setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}},
        connect() {}, start() {}, stop() {}
      }
    },
    createGain: () => ({
      gain: {
        value: 1,
        setValueAtTime(v: number) { lastMasterGain = v },
        linearRampToValueAtTime(v: number) { lastMasterGain = v },
        exponentialRampToValueAtTime() {},
        setTargetAtTime(v: number) { lastMasterGain = v }
      },
      connect() {}
    })
  } as unknown as AudioContext

  let t = 1000
  const sfx = createPanjatSfx({preview: false, now: () => t, createContext: () => fakeCtx})

  // Kanal berbeda (comedy vs crowd vs weather) BOLEH menyala pada timestamp sama tanpa saling memblokir!
  assert.equal(sfx.play('splash', true), true)
  assert.equal(sfx.play('crowd_laugh', true), true)
  assert.equal(sfx.play('wind_gust', true), true)
  assert.equal(sfx.play('thunder', true), false, 'kanal weather sama harus kena cooldown anti-spam')
  assert.equal(compressorCreated, true, 'Master DynamicsCompressorNode harus terpasang')
  assert.ok(noiseCount >= 3, 'splash, crowd_laugh, dan wind_gust harus memakai shared noise buffer')
  assert.ok(filterCount >= 3)
  assert.ok(oscCount > 0)

  // Ducking + Volume 0
  sfx.setDucking(true)
  assert.ok(lastMasterGain <= 0.5)
  sfx.setVolume(0)
  t += 1000
  assert.equal(sfx.play('crowd_cheer', true), false, 'volume 0 harus hening')
  sfx.setVolume(80)
  assert.equal(sfx.play('crowd_cheer', true), true)
  sfx.dispose()
})

test('Panjat v3.1 Fase 2: ambience.ts memanfaatkan /angin.mp3 & /hujan.mp3 dengan ducking 35% dan previewMuted', () => {
  assert.equal(panjatAmbienceGain(0, false), 0)
  assert.ok(panjatAmbienceGain(80, true) < panjatAmbienceGain(80, false) * 0.4)

  const created: {src: string; volume: number; loop: boolean; paused: boolean; plays: number; pauses: number}[] = []
  const amb = createPanjatAmbience({
    preview: true,
    createAudio: src => {
      const a = {
        src, volume: 0, loop: false, paused: true, plays: 0, pauses: 0,
        play() { a.paused = false; a.plays++; return Promise.resolve() },
        pause() { a.paused = true; a.pauses++ }
      }
      created.push(a)
      return a as unknown as HTMLAudioElement
    }
  })

  // Preview muted -> tidak memutar audio
  amb.update({active: true, mode: 'auto', volume: 70, stormy: true, rainy: false})
  assert.equal(created.length, 0)

  // Unmute -> mode auto + stormy memutar /angin.mp3
  amb.setPreviewMuted(false)
  amb.update({active: true, mode: 'auto', volume: 70, stormy: true, rainy: false})
  assert.equal(created.length, 1)
  assert.equal(created[0].src, '/angin.mp3')
  assert.equal(created[0].paused, false)
  const normalVol = created[0].volume
  amb.setDucking(true)
  assert.ok(created[0].volume < normalVol * 0.45, 'ducking harus menurunkan volume ambience ke ~35%')

  // Mode off -> berhenti bersih
  amb.update({active: true, mode: 'off', volume: 70, stormy: true, rainy: false})
  assert.equal(created[0].paused, true)
  amb.dispose()
})

test('Panjat v3.1 Fase 2: server tts-panjat.ts (P1/P2/P3 + cooldown + fail-soft) & client tts.ts (ownerDisplayId + ducking)', async () => {
  const emitted: TtsClip[] = []
  const spokenTexts: {text: string; role: TtsRole}[] = []
  const mockProvider: TtsProvider = {
    id: 'neural-edge',
    async synthesize(text, role) {
      spokenTexts.push({text, role})
      return Buffer.from(`mp3:${role}:${text}`)
    }
  }

  const srvTts = createPanjatServerTts(mockProvider, {onClip: c => emitted.push(c)})
  const baseSnap = (patch: Partial<NonNullable<PanjatSnapshot['state']>>): PanjatSnapshot => ({
    version: 1, gameId: 'panjat-pinang', sessionId: 's-tts', seq: 1, status: 'running',
    state: {
      versionTag: 'v3.1.0', quality: 'medium', runState: 'CLIMBING', stateRemainingSec: 0,
      heightM: 4, maxHeightM: 15, oilLevel: 20,
      cliffhanger: {active: false, remainingSec: 0, rescuesNeeded: 3},
      climber: {id: 'u1', username: 'Dimas', vip: false, chalkBonusPct: 0, shieldSec: 0, colorIdx: 0},
      queue: [], giftBufferCount: 0,
      phase: {id: 'warmup', label: 'Fase 1', timeOfDay: 'day', scoreMultiplier: 1, wave: 1, elapsedSec: 10, totalSec: 3600},
      hallOfFame: [], totalWins: 0, giftMode: 'v2-hype', giftMenu: [],
      liveSession: {durationSec: 0, elapsedSec: 10, remainingSec: 0, phase: 'open'},
      coinStats: {totalCoins: 0, verifiedCoins: 0, giftCount: 0, giftEvents: 0},
      audio: {tts: true, ttsEngine: 'neural-edge', sfxVolume: 80, ambienceMode: 'auto', ambienceVolume: 45},
      ...patch
    }
  })

  // P1: FAIL_SPLASH memicu komentar MC (Ardi) + sahutan Warga Desa (Gadis)
  await srvTts.inspect(baseSnap({runState: 'FAIL_SPLASH', lastOutcome: {kind: 'fail', climber: 'Dimas', by: 'Troll'}}), 1000)
  assert.equal(emitted.length, 2)
  assert.equal(emitted[0].role, 'chef')
  assert.equal(emitted[1].role, 'customer')
  assert.match(spokenTexts[0].text, /Dimas/)

  // P1: WIN_SUMMIT di t=5000ms memicu MC (Ardi); sahutan warga tertahan cooldown 14 dtk anti-spam!
  await srvTts.inspect(baseSnap({runState: 'WIN_SUMMIT', lastOutcome: {kind: 'win', climber: 'Rina', prize: 'Sepeda 17-an'}}), 5000)
  assert.equal(emitted.length, 3)
  assert.equal(emitted[2].role, 'chef')
  assert.match(spokenTexts[2].text, /Rina/)

  // Client TTS: menghormati ownerDisplayId & memicu onSpeakingChange(true -> false)
  const duckEvents: boolean[] = []
  const playedUrls: string[] = []
  const clientTts = createPanjatClientTts({
    isPreview: false,
    onSpeakingChange: s => duckEvents.push(s),
    createAudio: src => {
      playedUrls.push(src)
      const clip = {
        src, volume: 1, paused: false,
        onplaying: null as (() => void) | null,
        onended: null as (() => void) | null,
        onerror: null as (() => void) | null,
        play() {
          queueMicrotask(() => {
            clip.onplaying?.()
            clip.onended?.()
          })
          return Promise.resolve()
        },
        pause() { clip.paused = true }
      }
      return clip
    }
  })

  // Klip milik display lain harus diabaikan (anti-comb-filtering)
  clientTts.playClip({...emitted[0], ownerDisplayId: 'other-display'}, 'my-display', true, true)
  assert.equal(playedUrls.length, 0)

  // Klip milik display ini diputar & memicu ducking
  clientTts.playClip({...emitted[0], ownerDisplayId: 'my-display'}, 'my-display', true, true)
  await new Promise(r => setTimeout(r, 20))
  assert.equal(playedUrls.length, 1)
  assert.deepEqual(duckEvents, [true, false])
  clientTts.dispose()
  srvTts.dispose()
})

test('Panjat v3.1 Fase 2: POST /api/live menerima konfigurasi audio/TTS Panjat Pinang tanpa reset sesi', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'pp-audio-live-'))
  const token = 'pp-audio-tok'
  const app = buildServer({gameId: 'panjat-pinang', token, database: join(dir, 's.db'), evalChat: false, clock: false})
  const base = await app.listen({host: '127.0.0.1', port: 0})
  const h = {'content-type': 'application/json', Authorization: `Bearer ${token}`}
  try {
    await (await fetch(`${base}/api/session/start`, {method: 'POST', headers: h, body: '{}'})).text()
    const rLive = await fetch(`${base}/api/live`, {
      method: 'POST',
      headers: h,
      body: JSON.stringify({tts: true, ttsEngine: 'browser', sfxVolume: 65, ambienceMode: 'storm', ambienceVolume: 40})
    })
    assert.equal(rLive.status, 200)
    await rLive.text()
    const op = await (await fetch(`${base}/api/operator`, {method: 'POST', headers: h, body: '{}'})).json() as {
      preset: {tts?: boolean; ttsEngine?: string; sfxVolume?: number; ambienceMode?: string; ambienceVolume?: number}
    }
    assert.equal(op.preset.tts, true)
    assert.equal(op.preset.ttsEngine, 'browser')
    assert.equal(op.preset.sfxVolume, 65)
    assert.equal(op.preset.ambienceMode, 'storm')
    assert.equal(op.preset.ambienceVolume, 40)
  } finally {
    await app.close()
    rmSync(dir, {recursive: true, force: true})
  }
})
