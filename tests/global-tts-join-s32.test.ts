import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {createSession} from '../packages/core/index.ts'
import {createVoiceRuleEngine} from '../apps/server/voice-rule-engine.ts'
import {defaults as wbDefaults, isPreset as wbValidPreset} from '../games/warung-bakso/preset.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'
import {panjatDefaults, isPanjatPreset} from '../games/panjat-pinang/preset.ts'
import {panjatPinang} from '../games/panjat-pinang/play.ts'
import {createPanjatDialogueStore} from '../games/panjat-pinang/dialogue-store.ts'
import {createPanjatServerTts} from '../apps/server/tts-panjat.ts'
import {createPanjatClientTts} from '../apps/renderer-panjat-pinang/tts.ts'
import {isFypSafeText} from '../packages/game-sdk/anti-static.ts'

test('S32-03: voice-rule-engine tidak lagi menyiarkan template hardcode WELCOME_BACK yang duplikat dengan bank SQLite', () => {
  const db = new DatabaseSync(':memory:')
  const engine = createVoiceRuleEngine(db)
  const hitWb = engine.evaluate({gameId: 'warung-bakso', userId: 'u1', username: 'Budi', visits: 5, nowMs: Date.UTC(2027, 0, 2, 10, 0, 0)})
  const hitPp = engine.evaluate({gameId: 'panjat-pinang', userId: 'u2', username: 'Sari', visits: 5, nowMs: Date.UTC(2027, 0, 2, 10, 0, 0)})
  assert.equal(hitWb, null, 'WELCOME_BACK hardcode tidak boleh lagi keluar untuk Warung Bakso')
  assert.equal(hitPp, null, 'WELCOME_BACK hardcode tidak boleh lagi keluar untuk Panjat Pinang')
  // Aturan non-sapaan lain (mis. COMEBACK absen >= 3 hari) tetap berjalan
  const comeback = engine.evaluate({gameId: 'warung-bakso', userId: 'u1', username: 'Budi', visits: 5, daysSinceLastVisit: 4, nowMs: Date.UTC(2027, 0, 2, 10, 0, 0)})
  assert.equal(comeback?.ruleCode, 'COMEBACK')
  db.close()
})

test('S32-02: Warung Bakso default joinEnabled=true, joinCooldownSec=10 (rentang 3..60) dan play.ts menghormati cooldown 3 detik', () => {
  assert.equal(wbDefaults.joinEnabled, true)
  assert.equal(wbDefaults.joinCooldownSec, 10)
  assert.equal(wbValidPreset({...wbDefaults, joinCooldownSec: 3}), true)
  assert.equal(wbValidPreset({...wbDefaults, joinCooldownSec: 60}), true)
  assert.equal(wbValidPreset({...wbDefaults, joinCooldownSec: 2}), false)
  assert.equal(wbValidPreset({...wbDefaults, joinCooldownSec: 61}), false)

  const db = new DatabaseSync(':memory:')
  const store = createDialogueStore(db)
  const s = createSession({
    gameId: 'warung-bakso',
    create: () => restaurant({...wbDefaults, v5Dialogue: true, joinEnabled: true, joinCooldownSec: 3}, undefined, undefined, 'simulator', store)
  })
  s.start()
  const sid = s.snapshot().sessionId
  const r1 = s.dispatch({id: 'j1', type: 'JOIN', source: 'simulator', timestamp: 1000, user: {id: 'u1', username: 'Budi'}, data: {}}, sid)
  assert.equal(r1, 'accepted')
  // 2 detik kemudian -> masih cooldown 3 detik -> ignored
  for (let i = 0; i < 2; i++) s.tick(1000)
  const r2 = s.dispatch({id: 'j2', type: 'JOIN', source: 'simulator', timestamp: 3000, user: {id: 'u2', username: 'Sari'}, data: {}}, sid)
  assert.equal(r2, 'ignored')
  // 2 detik lagi (total 4 detik >= 3 detik) -> harus accepted (bukan terkunci di 20 detik!)
  for (let i = 0; i < 2; i++) s.tick(1000)
  const r3 = s.dispatch({id: 'j3', type: 'JOIN', source: 'simulator', timestamp: 5000, user: {id: 'u3', username: 'Rizky'}, data: {}}, sid)
  assert.equal(r3, 'accepted')
  db.close()
})

test('S32-01/S32-02: Panjat Pinang default joinCooldownSec=10 (rentang 3..60) dan anti-hangus cooldown saat P0 (gift) aktif', () => {
  assert.equal(panjatDefaults.interaction?.joinEnabled, true)
  assert.equal(panjatDefaults.interaction?.joinCooldownSec, 10)
  assert.equal(isPanjatPreset({...panjatDefaults, interaction: {...panjatDefaults.interaction, joinCooldownSec: 3}}), true)
  assert.equal(isPanjatPreset({...panjatDefaults, interaction: {...panjatDefaults.interaction, joinCooldownSec: 60}}), true)
  assert.equal(isPanjatPreset({...panjatDefaults, interaction: {...panjatDefaults.interaction, joinCooldownSec: 2}}), false)

  const s = createSession({
    gameId: 'panjat-pinang',
    create: () => panjatPinang({...panjatDefaults, interaction: {...panjatDefaults.interaction, joinEnabled: true, joinCooldownSec: 10}})
  })
  s.start()
  const sid = s.snapshot().sessionId
  // Daftarkan pemanjat asli sampai CLIMBING
  s.dispatch({id: 'c1', type: 'COMMENT', source: 'simulator', timestamp: 500, user: {id: 'p1', username: 'Andi'}, data: {message: 'PINANG'}}, sid)
  s.dispatch({id: 'c2', type: 'COMMENT', source: 'simulator', timestamp: 600, user: {id: 'p1', username: 'Andi'}, data: {message: 'HADIR'}}, sid)
  for (let i = 0; i < 4; i++) s.tick(1000)
  // Trigger P0 Gift aktif (Corgi signature gift) saat pemanjat asli sedang CLIMBING
  s.dispatch({id: 'g1', type: 'GIFT', source: 'simulator', timestamp: 5000, user: {id: 'g', username: 'Sultan'}, data: {giftId: '6267', giftName: 'Corgi', count: 1, streakId: 'g1', final: true}}, sid)
  assert.ok(s.snapshot().state?.activeGift, 'Corgi harus mengaktifkan P0 activeGift')
  // JOIN masuk saat P0 Gift aktif -> ditunda/ignored TANPA menghanguskan cooldown
  const duringGift = s.dispatch({id: 'j-gift', type: 'JOIN', source: 'simulator', timestamp: 5500, user: {id: 'u1', username: 'Budi'}, data: {}}, sid)
  assert.equal(duringGift, 'ignored')
  // Setelah gift selesai (6 detik, masih di bawah cooldown 10 detik) -> JOIN berikutnya harus LANGSUNG accepted (cooldown tidak hangus!)
  for (let i = 0; i < 6; i++) s.tick(1000)
  const afterGift = s.dispatch({id: 'j-after', type: 'JOIN', source: 'simulator', timestamp: 11500, user: {id: 'u2', username: 'Sari'}, data: {}}, sid)
  assert.equal(afterGift, 'accepted')
})

test('S32-03: Panjat Pinang GIFT_CALLOUT terdaftar di SQLite (>= 12 variasi FYP-Safe) dan dipakai oleh tts-panjat.ts', async () => {
  const db = new DatabaseSync(':memory:')
  const store = createPanjatDialogueStore(db)
  const rows = store.list('GIFT_CALLOUT')
  assert.ok(rows.length >= 12, `GIFT_CALLOUT minimal 12 seed, ditemukan ${rows.length}`)
  for (const r of rows) {
    assert.ok(isFypSafeText(r.template), `Template GIFT_CALLOUT tidak FYP-Safe: ${r.template}`)
  }
  const clips: Array<{category?: string; text?: string; utteranceId?: string}> = []
  const tts = createPanjatServerTts(
    {id: 'mock', synthesize: async () => Buffer.from('mp3-mock')},
    {dialogueStore: store, onClip: c => clips.push(c)}
  )
  const s = createSession({gameId: 'panjat-pinang', create: () => panjatPinang({...panjatDefaults, tts: true})})
  s.start()
  const sid = s.snapshot().sessionId
  // Daftarkan pemanjat asli sampai CLIMBING
  s.dispatch({id: 'c1', type: 'COMMENT', source: 'simulator', timestamp: 500, user: {id: 'p1', username: 'Andi'}, data: {message: 'PINANG'}}, sid)
  s.dispatch({id: 'c2', type: 'COMMENT', source: 'simulator', timestamp: 600, user: {id: 'p1', username: 'Andi'}, data: {message: 'HADIR'}}, sid)
  for (let i = 0; i < 4; i++) s.tick(1000)
  // Naikkan pemanjat ke ~7m agar saat Corgi datang tidak langsung jatuh FAIL_SPLASH
  for (let i = 0; i < 8; i++) {
    s.dispatch({id: `up-${i}`, type: 'COMMENT', source: 'simulator', timestamp: 4100 + i * 50, user: {id: 'p1', username: 'Andi'}, data: {message: 'NAIK'}}, sid)
  }
  await tts.inspect(s.snapshot() as never, 1000)
  // Daftarkan SultanBudi sebagai pemimpin dulu agar gift Corgi langsung memicu GIFT_CALLOUT (bukan coup)
  s.dispatch({id: 'g-init', type: 'GIFT', source: 'simulator', timestamp: 5000, user: {id: 'u1', username: 'SultanBudi'}, data: {giftId: '5655', giftName: 'Rose', count: 1, streakId: 'g-init', final: true}}, sid)
  await tts.inspect(s.snapshot() as never, 2000)
  s.dispatch({id: 'g-corgi', type: 'GIFT', source: 'simulator', timestamp: 6000, user: {id: 'u1', username: 'SultanBudi'}, data: {giftId: '6267', giftName: 'Corgi', count: 1, streakId: 'g-corgi', final: true}}, sid)
  await tts.inspect(s.snapshot() as never, 10_000)
  const giftClip = clips.find(c => c.category === 'GIFT_CALLOUT')
  assert.ok(giftClip, 'tts-panjat.ts harus mengeluarkan klip GIFT_CALLOUT')
  assert.ok(giftClip.utteranceId && giftClip.utteranceId.includes('pp-gift-'), `GIFT_CALLOUT wajib berasal dari bank SQLite (utteranceId=${giftClip.utteranceId})`)
  tts.dispose()
  db.close()
})

test('AUDIT-D7BFB5A #1 & #2: Warung Bakso default v5Dialogue=false tetap menerima JOIN & configure({joinCooldownSec}) berlaku live', () => {
  const db = new DatabaseSync(':memory:')
  const store = createDialogueStore(db)
  const game = restaurant({...wbDefaults}, undefined, undefined, 'simulator', store)
  const s = createSession({gameId: 'warung-bakso', create: () => game})
  s.start()
  const sid = s.snapshot().sessionId
  // Default wbDefaults punya v5Dialogue=false & joinEnabled=true -> JOIN wajib tetap accepted & memicu dialog SQLite!
  assert.equal(wbDefaults.v5Dialogue, false)
  const r1 = s.dispatch({id: 'wb-j1', type: 'JOIN', source: 'simulator', timestamp: 1000, user: {id: 'u1', username: 'Budi'}, data: {}}, sid)
  assert.equal(r1, 'accepted', 'JOIN harus aktif di preset default Warung Bakso tanpa terkunci v5Dialogue=false')
  assert.ok(s.snapshot().state?.dialogue?.category === 'JOIN' || s.snapshot().state?.dialogue?.category === 'JOIN_RETURN', 'Dialog SQLite JOIN wajib muncul')
  // Ubah joinCooldownSec secara live dari 10 -> 3 detik via configure()
  assert.equal(game.configure?.({joinCooldownSec: 3}), true)
  for (let i = 0; i < 4; i++) s.tick(1000)
  const r2 = s.dispatch({id: 'wb-j2', type: 'JOIN', source: 'simulator', timestamp: 5000, user: {id: 'u2', username: 'Sari'}, data: {}}, sid)
  assert.equal(r2, 'accepted', 'Perubahan live joinCooldownSec=3 di Warung Bakso wajib berlaku (bukan tertahan 10 detik)')
  db.close()
})

test('AUDIT-D7BFB5A #3: Klip JOIN Panjat Pinang tahan transisi idle->calling dan label UI panjat-sanjung-panel memakai 3–60', () => {
  const panelSrc = readFileSync('apps/dashboard/components/panjat-sanjung-panel.tsx', 'utf8')
  assert.match(panelSrc, /3–60/, 'Label jeda sapaan masuk Panjat Pinang harus tertulis 3–60')
  assert.doesNotMatch(panelSrc, /5–120/, 'Label lama 5–120 tidak boleh tersisa di panjat-sanjung-panel.tsx')

  let pausedCount = 0
  const tts = createPanjatClientTts({
    isPreview: false,
    createAudio: () => ({
      src: '/tts/join.mp3',
      volume: 1,
      paused: false,
      play: async () => {},
      pause: () => { pausedCount++ }
    })
  })
  const baseSnap = (phase: string, status = 'running') => ({
    sessionId: 's1',
    status,
    state: {
      audio: {tts: true, ttsEngine: 'neural-edge'},
      interaction: {mcEnabled: true},
      liveSession: {phase: 'active'},
      sessionControl: {id: 1, phase}
    }
  })
  tts.syncScope(baseSnap('idle') as never, true)
  tts.playClip({id: 'c-join', url: '/tts/join.mp3', role: 'chef', category: 'JOIN_NEW', text: 'Selamat datang Budi!', panjatScope: 's1:1:idle:0'}, 'd1', true, true)
  // Transisi reguler idle -> calling tidak boleh memotong klip JOIN_NEW
  tts.syncScope(baseSnap('calling') as never, true)
  assert.equal(pausedCount, 0, 'Klip JOIN_NEW tidak boleh dipotong oleh transisi idle -> calling')
  // Tetapi masuk break-qa (P0) wajib menghentikan klip lama
  tts.syncScope(baseSnap('break-qa') as never, true)
  assert.equal(pausedCount, 1, 'Transisi ke break-qa wajib membatalkan klip lama')
})

test('AUDIT-D7BFB5A #4 & #5: Server membaca prevLastSeen sebelum recordEvent (COMEBACK hidup) & tidak double-count recordSpeech Panjat Pinang', () => {
  const srvSrc = readFileSync('apps/server/index.ts', 'utf8')
  const prevIdx = srvSrc.indexOf('prevLastSeen')
  const recIdx = srvSrc.indexOf('viewerBridge.recordEvent(')
  assert.ok(prevIdx > 0 && prevIdx < recIdx, 'prevLastSeen wajib dibaca SEBELUM viewerBridge.recordEvent() menimpa last_seen')
  const speechMatches = srvSrc.match(/evalStore\.recordSpeech\(/g) ?? []
  assert.equal(speechMatches.length, 1, `evalStore.recordSpeech() hanya boleh dipanggil 1 kali di emitTtsClip, ditemukan ${speechMatches.length}`)
})

test('AUDIT-D7BFB5A #6: Panjat Pinang configure({sessionDurationSec}) menyelaraskan kurva fase sessionCfg dengan durasi ronde', () => {
  const game = panjatPinang({...panjatDefaults, durationMinutes: 60})
  const s = createSession({gameId: 'panjat-pinang', create: () => game})
  s.start()
  // liveCycle mengatur ronde 30 menit (1800 dtk)
  assert.equal(game.configure?.({sessionDurationSec: 1800}), true)
  assert.equal(s.snapshot().state?.phase.totalSec, 1800, 'Total durasi kurva fase Panjat Pinang harus sinkron dengan sessionDurationSec=1800')
})

test('S32-JOIN-NO-VOICERULE: Event JOIN tidak disela VoiceRule (mis. NIGHT_CONTEXT) agar memakai bank SQLite variatif', () => {
  const srvSrc = readFileSync('apps/server/index.ts', 'utf8')
  assert.match(srvSrc, /if\s*\(\s*uid\s*&&\s*result\s*===\s*'accepted'\s*&&\s*evType\s*!==\s*'JOIN'\s*\)/, 'voiceRuleEngine.evaluate wajib melewati evType === JOIN')
})
