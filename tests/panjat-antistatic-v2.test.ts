import assert from 'node:assert/strict'
import test from 'node:test'
import {DatabaseSync} from 'node:sqlite'
import * as T from 'three'
import {panjatPinang} from '../games/panjat-pinang/play.ts'
import {panjatDefaults} from '../games/panjat-pinang/preset.ts'
import {createPanjatLikeFuel} from '../games/panjat-pinang/like-fuel.ts'
import {createPanjatSessionControl} from '../games/panjat-pinang/session-control.ts'
import {createPanjatDialogueStore} from '../games/panjat-pinang/dialogue-store.ts'
import {createNpcDemoPacing} from '../games/panjat-pinang/npc-pacing.ts'
import {createBoostFeed} from '../games/panjat-pinang/boost-feed.ts'
import {createPanjatCameraRig, PANJAT_CAM_FOV} from '../apps/renderer-panjat-pinang/camera.ts'
import {createVoiceRuleEngine} from '../apps/server/voice-rule-engine.ts'
import {createMcQaOrchestrator} from '../apps/server/mc-qa-orchestrator.ts'
import {createPanjatServerTts} from '../apps/server/tts-panjat.ts'
import {isFypSafeText} from '../packages/game-sdk/anti-static.ts'

test('PP-ANTISTATIC-V2 P1: NPC demo pacing memvariasikan target tinggi >= 7m (anti-loop 27 dtk) & kamera merotasi 4 sudut termasuk summitHero', () => {
  const pacing = createNpcDemoPacing()
  const targets = new Set<number>()
  let prevTarget = -1
  for (let i = 0; i < 6; i++) {
    const profile = pacing.nextProfile()
    assert.notEqual(profile.targetHeightM, prevTarget, 'profil NPC berturut-turut tidak boleh identik')
    prevTarget = profile.targetHeightM
    targets.add(profile.targetHeightM)
  }
  assert.ok(targets.size >= 3, `harus ada >= 3 variasi target ketinggian NPC, aktual=${targets.size}`)
  assert.ok([...targets].some(h => h >= 7), 'NPC demo harus sesekali naik >= 7m agar tidak terkunci di pangkal tiang')

  // Verifikasi kamera 4 sudut (termasuk summitHero dengan FOV > PANJAT_CAM_FOV pada slot ke-4, 36..47 dtk)
  const cam = new T.PerspectiveCamera(PANJAT_CAM_FOV, 9 / 16, 0.1, 120)
  const rig = createPanjatCameraRig(cam)
  for (let i = 0; i < 400; i++) rig.step(0.1, 1.5, 'CLIMBING', null, false, undefined, true)
  assert.ok(cam.fov > PANJAT_CAM_FOV + 2, `slot ke-4 autoDirectorMode harus menyertakan summitHero (fov=${cam.fov.toFixed(2)})`)
})

test('PP-ANTISTATIC-V2 P2: NIGHT_CONTEXT memakai multi-variasi anti-repeat & cooldown per-user 15 menit', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const engine = createVoiceRuleEngine(db)
    // 02:00 WIB = 19:00 UTC
    const nightMs = Date.UTC(2027, 0, 3, 19, 0, 0)
    const r1 = engine.evaluate({gameId: 'panjat-pinang', userId: 'u1', username: 'Rifdhan', nowMs: nightMs})
    const r2 = engine.evaluate({gameId: 'panjat-pinang', userId: 'u2', username: 'Siti', nowMs: nightMs + 5_000})
    assert.equal(r1?.ruleCode, 'NIGHT_CONTEXT')
    assert.equal(r2?.ruleCode, 'NIGHT_CONTEXT')
    assert.notEqual(
      r1!.text.replace('Rifdhan', '{u}'),
      r2!.text.replace('Siti', '{u}'),
      'NIGHT_CONTEXT tidak boleh mengulang 1 kalimat identik antar penonton'
    )
    // Akun sama dalam 5 menit (< 15 menit) harus ditahan
    const r1Repeat = engine.evaluate({gameId: 'panjat-pinang', userId: 'u1', username: 'Rifdhan', nowMs: nightMs + 300_000})
    assert.equal(r1Repeat, null, 'NIGHT_CONTEXT harus menahan akun yang sama dalam jendela 15 menit')
  } finally {
    db.close()
  }
})

test('PP-ANTISTATIC-V2 P3: SQLite MC_ENTERTAIN_IDLE & MC_INTRO_RULES FYP-Safe + fallback offline MC-QA saat sidecar fetch failed', async () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createPanjatDialogueStore(db)
    const entertain = store.list('MC_ENTERTAIN_IDLE')
    const intro = store.list('MC_INTRO_RULES')
    assert.ok(entertain.length >= 8, `MC_ENTERTAIN_IDLE minimal 8 seed, aktual=${entertain.length}`)
    assert.ok(intro.length >= 6, `MC_INTRO_RULES minimal 6 seed, aktual=${intro.length}`)
    for (const row of [...entertain, ...intro]) {
      assert.equal(isFypSafeText(row.template), true, `Seed tidak FYP-Safe: ${row.id}`)
    }

    let fallbackCalled = 0
    const orch = createMcQaOrchestrator({
      gameId: 'panjat-pinang',
      initialConfig: {enabled: true, dryRunMode: false, idleBanterEnabled: true},
      fetchFn: async () => { throw new Error('fetch failed') },
      synthesizeClip: async () => null,
      onIdleFallback: async () => { fallbackCalled++; return true }
    })
    orch.setSession('sess-offline')
    await orch.runCycleNow()
    assert.equal(fallbackCalled, 1, 'saat sidecar fetch failed & idleBanterEnabled=true, fallback hiburan lokal harus terpanggil')
  } finally {
    db.close()
  }
})

test('PP-ANTISTATIC-V2 P4: Self-Tap Boost lebih kuat dari Supporter Tap & BoostFeed menampung 4 pil simultan dengan coalescing', () => {
  const fuel = createPanjatLikeFuel()
  const supBoost = fuel.consume(5, 1000, false)
  const selfBoost = fuel.consume(5, 1000, true)
  assert.ok(selfBoost > supBoost, `Self-Tap Boost (${selfBoost}) harus lebih besar dari Supporter Tap (${supBoost})`)
  assert.ok(selfBoost >= 0.14, 'Self-Tap Boost per 5 tap minimal +0.14m')

  const feed = createBoostFeed()
  feed.push({userId: 'u1', username: 'Budi', kind: 'self-tap', count: 5, boostM: 0.15}, 1000)
  feed.push({userId: 'u2', username: 'Siti', kind: 'naik', count: 1, boostM: 0.65}, 1100)
  feed.push({userId: 'u3', username: 'Raka', kind: 'tap', count: 5, boostM: 0.08}, 1200)
  feed.push({userId: 'u4', username: 'Dina', kind: 'licin', count: 1}, 1300)
  feed.push({userId: 'u1', username: 'Budi', kind: 'self-tap', count: 10, boostM: 0.30}, 1400)
  const items = feed.snapshot(1500)
  assert.equal(items.length, 4, 'BoostFeed menampilkan hingga 4 pendorong simultan')
  const budi = items.find(i => i.userId === 'u1')
  assert.equal(budi?.count, 15, 'tap berulang dari akun sama harus digabung (coalesce)')
  assert.equal(feed.snapshot(6000).length, 0, 'item kedaluwarsa otomatis bersih setelah TTL')
})

test('PP-ANTISTATIC-V2 P5: validasi CALLING menerima tap layar (LIKE) dari peserta dipanggil & MC_INTRO_RULES terputar di 15 detik awal', async () => {
  const ctrl = createPanjatSessionControl()
  assert.equal(ctrl.call('u1', 'Budi'), true)
  assert.equal(ctrl.confirmByLike('u2'), false, 'LIKE dari akun lain tidak boleh mengonfirmasi kehadiran')
  assert.equal(ctrl.confirmByLike('u1'), true, 'LIKE dari peserta yang dipanggil harus langsung mengonfirmasi kehadiran')
  assert.equal(ctrl.snapshot().phase, 'countdown')

  // Integrasi di panjatPinang()
  const game = panjatPinang({...panjatDefaults, autoDemo: false})
  game.onEvent({id: 'c1', source: 'simulator', timestamp: 1000, user: {id: 'u1', username: 'Budi'}, type: 'COMMENT', data: {message: 'PINANG'}})
  assert.equal(game.snapshot().runState, 'CALLING')
  game.onEvent({id: 'l-other', source: 'simulator', timestamp: 1100, user: {id: 'u2', username: 'Siti'}, type: 'LIKE', data: {count: 5}})
  assert.equal(game.snapshot().runState, 'CALLING')
  game.onEvent({id: 'l-self', source: 'simulator', timestamp: 1200, user: {id: 'u1', username: 'Budi'}, type: 'LIKE', data: {count: 3}})
  assert.equal(game.snapshot().runState, 'COUNTDOWN', 'tap layar dari peserta dipanggil langsung masuk COUNTDOWN')

  // MC_INTRO_RULES otomatis terputar 1x di 15 detik pertama
  const db = new DatabaseSync(':memory:')
  try {
    const store = createPanjatDialogueStore(db)
    const clips: Array<{category?: string; text: string}> = []
    const tts = createPanjatServerTts(
      {id: 'mock', async synthesize() { return Buffer.from('x') }},
      {
        dialogueStore: store,
        onClip: (c) => clips.push({category: c.category, text: c.text ?? ''})
      }
    )
    const snap = {
      gameId: 'panjat-pinang',
      sessionId: 'sess-intro-1',
      status: 'running' as const,
      state: {
        ...game.snapshot(),
        runState: 'CLIMBING' as const,
        sessionControl: {...game.snapshot().sessionControl, phase: 'idle' as const},
        audio: {tts: true, ttsEngine: 'neural-edge' as const},
        interaction: {mcEnabled: true, mcStyle: 'heboh' as const},
        liveSession: {phase: 'open' as const, elapsedSec: 3, remainingSec: 897}
      }
    }
    await tts.inspect(snap as never, 10_000)
    await tts.inspect(snap as never, 12_000)
    const introClips = clips.filter(c => c.category === 'MC_INTRO_RULES')
    assert.equal(introClips.length, 1, 'MC_INTRO_RULES harus diputar tepat 1x pada 15 detik pertama sesi baru')
  } finally {
    db.close()
  }
})

test('PP-LIVE-TUNING: 6 parameter naik/turun Like & Komentar divalidasi & langsung berlaku live tanpa reset', async () => {
  const {isPanjatLiveRules, mergePanjatLiveRules} = await import('../games/panjat-pinang/preset.ts')
  assert.equal(
    isPanjatLiveRules({
      chatUpHeightM: 1.5,
      chatDownHeightM: 0.9,
      chatDownOilPct: 10,
      likeBatchSize: 1,
      likeSupporterBoostM: 0.25,
      likeSelfBoostM: 0.4
    }),
    true,
    'semua 6 parameter tuning dalam rentang valid harus diterima'
  )
  assert.equal(isPanjatLiveRules({chatUpHeightM: 5.0}), false, 'chatUpHeightM di atas 3.00 harus ditolak')
  assert.equal(isPanjatLiveRules({likeBatchSize: 0}), false, 'likeBatchSize < 1 harus ditolak')
  assert.equal(isPanjatLiveRules({chatDownOilPct: 25}), false, 'chatDownOilPct > 20 harus ditolak')

  const merged = mergePanjatLiveRules(panjatDefaults, {chatUpHeightM: 1.5, likeBatchSize: 1, likeSelfBoostM: 0.4})
  assert.equal(merged.chatUpHeightM, 1.5)
  assert.equal(merged.likeBatchSize, 1)
  assert.equal(merged.likeSelfBoostM, 0.4)

  // Efek live di engine play.ts tanpa reset sesi
  const game = panjatPinang({...panjatDefaults, autoDemo: false})
  game.onEvent({id: 'p1', source: 'simulator', timestamp: 1000, user: {id: 'u1', username: 'Budi'}, type: 'COMMENT', data: {message: 'PINANG'}})
  game.onEvent({id: 'p2', source: 'simulator', timestamp: 1100, user: {id: 'u1', username: 'Budi'}, type: 'LIKE', data: {count: 1}})
  game.tick?.(3100)
  assert.equal(game.snapshot().runState, 'CLIMBING')

  // Ubah live tanpa reset: 1 tap self = +0.40m, NAIK = +1.50m, LICIN = -0.90m (+10% oli)
  assert.equal(game.configure?.({chatUpHeightM: 1.5, chatDownHeightM: 0.9, chatDownOilPct: 10, likeBatchSize: 1, likeSelfBoostM: 0.4}), true)
  const h0 = game.snapshot().heightM
  game.onEvent({id: 't1', source: 'simulator', timestamp: 4500, user: {id: 'u1', username: 'Budi'}, type: 'LIKE', data: {count: 1}})
  const h1 = game.snapshot().heightM
  assert.ok(Math.abs((h1 - h0) - 0.4) < 0.02, `1 tap self harus menaikkan +0.40m (${h0} -> ${h1})`)

  game.onEvent({id: 'n1', source: 'simulator', timestamp: 4600, user: {id: 'u2', username: 'Siti'}, type: 'COMMENT', data: {message: 'NAIK'}})
  const h2 = game.snapshot().heightM
  assert.ok(Math.abs((h2 - h1) - 1.5) < 0.02, `komentar NAIK harus menaikkan +1.50m (${h1} -> ${h2})`)

  const oilBefore = game.snapshot().oilLevel
  game.onEvent({id: 'l1', source: 'simulator', timestamp: 4700, user: {id: 'u3', username: 'Raka'}, type: 'COMMENT', data: {message: 'LICIN'}})
  const h3 = game.snapshot().heightM
  assert.ok(Math.abs((h2 - h3) - 0.9) < 0.02, `komentar LICIN harus menurunkan -0.90m (${h2} -> ${h3})`)
  assert.equal(game.snapshot().oilLevel, oilBefore + 10, 'komentar LICIN harus menambah oli +10%')
})
