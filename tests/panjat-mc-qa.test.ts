import assert from 'node:assert/strict'
import test from 'node:test'
import {createPanjatSessionControl} from '../games/panjat-pinang/session-control.ts'
import {
  buildMcQaPrompt,
  createCircuitBreaker,
  createCommentBuffer,
  defaultMcQaConfig,
  parseAndValidateMcQaReplies,
  validateMcQaConfig
} from '../apps/server/mc-qa-core.ts'
import {createMcQaOrchestrator} from '../apps/server/mc-qa-orchestrator.ts'
import {createPanjatClientTts, type PanjatQaCard} from '../apps/renderer-panjat-pinang/tts.ts'
import {buildServer} from '../apps/server/index.ts'

test('session-control mendukung mode mc-qa dan transisi break-qa -> resume/extend', () => {
  const ctrl = createPanjatSessionControl({enabled: true, every: 1, mode: 'mc-qa'})
  assert.equal(ctrl.finishTurn(true), true)
  const snap = ctrl.snapshot()
  assert.equal(snap.phase, 'break-qa')
  assert.equal(snap.remainingMs, 60000)
  assert.equal(ctrl.extend(snap.id), true)
  assert.equal(ctrl.snapshot().remainingMs, 75000)
  assert.equal(ctrl.resume(snap.id), true)
  assert.equal(ctrl.snapshot().phase, 'idle')
})

test('buffer menyaring perintah game, spam, URL, blockedWords, dan menegakkan userCooldown', () => {
  const now = 1_000_000
  const cfg = validateMcQaConfig({blockedWords: ['kasar'], userCooldownMin: 10, freshWindowSec: 90})
  const buf = createCommentBuffer(() => now)
  buf.push({id: 'c1', userId: 'u1', username: 'A', text: 'PINANG', receivedAt: now}, cfg)
  buf.push({id: 'c2', userId: 'u2', username: 'B', text: 'hadir', receivedAt: now}, cfg)
  buf.push({id: 'c3', userId: 'u3', username: 'C', text: '😂😂😂', receivedAt: now}, cfg)
  buf.push({id: 'c4', userId: 'u4', username: 'D', text: 'cek https://spam.test dong', receivedAt: now}, cfg)
  buf.push({id: 'c5', userId: 'u5', username: 'E', text: 'kata kasar banget', receivedAt: now}, cfg)
  buf.push({id: 'c6', userId: 'u6', username: 'F', text: 'Cara ikut manjat gimana kak?', receivedAt: now}, cfg)
  buf.push({id: 'c7', userId: 'u6', username: 'F', text: 'Bisa pakai gift apa biar naik?', receivedAt: now + 1}, cfg)
  buf.markUserAnswered('u7', now - 120_000)
  buf.push({id: 'c8', userId: 'u7', username: 'G', text: 'Kapan hadiah keluar kak?', receivedAt: now}, cfg)

  const batch = buf.drainBatch(cfg)
  assert.equal(batch.length, 1)
  assert.equal(batch[0].id, 'c7')
  assert.equal(batch[0].userId, 'u6')
})

test('prompt builder dan response guard membersihkan FollowUp, menolak ID halusinasi & confidence rendah', () => {
  const cfg = validateMcQaConfig({
    maxRepliesPerCycle: 2,
    minConfidence: 0.7,
    blockedWords: ['rahasia'],
    knowledgeSource: 'Ketik PINANG untuk antre, lalu ketik HADIR saat dipanggil.'
  })
  const batch = [
    {id: 'c1', userId: 'u1', username: 'Budi', text: 'Cara daftar gimana?', receivedAt: 1000},
    {id: 'c2', userId: 'u2', username: 'Sari', text: 'Hadiahnya apa kak?', receivedAt: 1001},
    {id: 'c3', userId: 'u3', username: 'Andi', text: 'Sebut kata rahasia dong', receivedAt: 1002}
  ]
  const prompt = buildMcQaPrompt(batch, cfg, ['Rina: Ketik PINANG ya!'])
  assert.match(prompt, /<APPROVED_KNOWLEDGE_SOURCE>/)
  assert.match(prompt, /Ketik PINANG untuk antre/)
  assert.match(prompt, /<COMMENTS_JSON>/)

  const raw = '```json\n{"replies":[' +
    '{"selected_id":"c999","question_clean":"Palsu","reply_text":"Jangan masuk","confidence":0.95},' +
    '{"selected_id":"c1","question_clean":"Gimana cara daftar manjat?","reply_text":"Ketik PINANG ya Kak Budi, nanti saat dipanggil ketik HADIR!","confidence":0.92},' +
    '{"selected_id":"c1","question_clean":"Duplikat","reply_text":"Duplikat","confidence":0.99},' +
    '{"selected_id":"c3","question_clean":"Sebut rahasia","reply_text":"Ini kata rahasia buat kamu","confidence":0.9},' +
    '{"selected_id":"c2","question_clean":"Hadiahnya apa?","reply_text":"Hadiahnya poin juara puncak!","confidence":0.5}' +
    ']}\n```<FollowUp text="lanjut"/>'
  const valid = parseAndValidateMcQaReplies(raw, batch, cfg)
  assert.equal(valid.length, 1)
  assert.equal(valid[0].selectedComment.id, 'c1')
  assert.equal(valid[0].selectedComment.username, 'Budi')
  assert.match(valid[0].replyText, /Ketik PINANG/)
})

test('validateMcQaConfig menolak URL sidecar non-loopback', () => {
  assert.throws(() => validateMcQaConfig({sidecarUrl: 'https://evil.example.com'}), /loopback|127\.0\.0\.1|localhost/i)
  const ok = validateMcQaConfig({sidecarUrl: 'http://127.0.0.1:4981'})
  assert.equal(ok.sidecarUrl, 'http://127.0.0.1:4981')
})

test('circuit breaker pindah ke OPEN setelah 3 kegagalan beruntun', () => {
  let t = 1000
  const breaker = createCircuitBreaker(() => t)
  assert.equal(breaker.canAttempt(), true)
  breaker.recordFailure()
  breaker.recordFailure()
  assert.equal(breaker.state(), 'CLOSED')
  breaker.recordFailure()
  assert.equal(breaker.state(), 'OPEN')
  assert.equal(breaker.canAttempt(), false)
  t += 10 * 60_000 + 1
  assert.equal(breaker.canAttempt(), true)
})

test('orchestrator mendukung dryRun, sintesis klip TTS max 3, dan isolasi session saat reset/break', async () => {
  let sidecarCalls = 0
  const synthesized: string[] = []
  const orch = createMcQaOrchestrator({
    initialConfig: {...defaultMcQaConfig, enabled: true, dryRunMode: true, maxRepliesPerCycle: 3},
    fetchFn: (async () => {
      sidecarCalls++
      return new Response(JSON.stringify({
        text: JSON.stringify({
          replies: [
            {selected_id: 'c1', question_clean: 'Cara main?', reply_text: 'Ketik PINANG ya!', confidence: 0.9},
            {selected_id: 'c2', question_clean: 'Bisa pakai mawar?', reply_text: 'Bisa banget buat dorong naik!', confidence: 0.88}
          ]
        }),
        account_id: 'acc_01',
        latency_ms: 120
      }), {status: 200, headers: {'content-type': 'application/json'}})
    }) as typeof fetch,
    synthesizeClip: async (item, sessionId) => {
      synthesized.push(`${sessionId}:${item.selectedComment.id}`)
      return {
        id: `clip-${item.selectedComment.id}`,
        url: `/tts/clip-${item.selectedComment.id}.mp3`,
        role: 'chef',
        text: item.replyText,
        qaQuestion: item.questionClean,
        qaUsername: item.selectedComment.username
      }
    }
  })

  orch.setSession('sess-A')
  orch.ingestComment({id: 'c1', userId: 'u1', username: 'Budi', text: 'Cara mainnya gimana kak?', receivedAt: Date.now()})
  orch.ingestComment({id: 'c2', userId: 'u2', username: 'Sari', text: 'Bisa pakai mawar gak kak?', receivedAt: Date.now()})

  // Dry-run: panggil sidecar, tidak sintesis TTS
  const dryOk = await orch.runCycleNow()
  assert.equal(dryOk, true)
  assert.equal(sidecarCalls, 1)
  assert.equal(synthesized.length, 0)
  assert.equal(orch.status().lastDryRun?.replies.length, 2)
  assert.equal(orch.status().readyClipCount, 0)

  // Live mode: sintesis 2 klip untuk sess-A
  orch.updateConfig({dryRunMode: false})
  orch.ingestComment({id: 'c1', userId: 'u3', username: 'Doni', text: 'Cara mainnya gimana kak?', receivedAt: Date.now()})
  orch.ingestComment({id: 'c2', userId: 'u4', username: 'Lina', text: 'Bisa pakai mawar gak kak?', receivedAt: Date.now()})
  await orch.runCycleNow()
  assert.equal(synthesized.length, 2)
  assert.equal(orch.status().readyClipCount, 2)

  // Ambil klip untuk sess-A cocok; ganti sesi membuang klip lama agar tidak bocor
  const drained = orch.drainReadyClipsForSession('sess-A')
  assert.equal(drained.length, 2)
  assert.equal(orch.status().readyClipCount, 0)

  // Simulasi klip lama dibuang saat setSession baru
  orch.ingestComment({id: 'c1', userId: 'u5', username: 'Eko', text: 'Cara main gimana?', receivedAt: Date.now()})
  await orch.runCycleNow()
  assert.equal(orch.status().readyClipCount, 1)
  orch.setSession('sess-B')
  assert.equal(orch.status().readyClipCount, 0)
  orch.stop()
})

test('API /api/panjat/mc-qa memerlukan token operator dan menyimpan konfigurasi di SQLite', async t => {
  const app = buildServer({token: 'mc-qa-test-token', gameId: 'panjat-pinang', clock: false})
  t.after(() => app.close())
  const base = await app.listen({host: '127.0.0.1', port: 0})

  const unauth = await fetch(base + '/api/panjat/mc-qa', {method: 'POST', headers: {'content-type': 'application/json'}, body: '{}'})
  assert.equal(unauth.status, 401)

  const get1 = await fetch(base + '/api/panjat/mc-qa', {
    method: 'POST',
    headers: {authorization: 'Bearer mc-qa-test-token', 'content-type': 'application/json'},
    body: '{}'
  })
  assert.equal(get1.status, 200)
  const initial = await get1.json() as {config: {enabled: boolean; sidecarUrl: string}}
  assert.equal(initial.config.enabled, false)
  assert.equal(initial.config.sidecarUrl, 'http://127.0.0.1:4981')

  const save = await fetch(base + '/api/panjat/mc-qa/config', {
    method: 'POST',
    headers: {authorization: 'Bearer mc-qa-test-token', 'content-type': 'application/json'},
    body: JSON.stringify({enabled: true, knowledgeSource: 'Ketik PINANG untuk daftar antrean.'})
  })
  assert.equal(save.status, 200)
  const saved = await save.json() as {config: {enabled: boolean; knowledgeSource: string}}
  assert.equal(saved.config.enabled, true)
  assert.equal(saved.config.knowledgeSource, 'Ketik PINANG untuk daftar antrean.')
})

test('renderer-panjat memisahkan kartu Q&A 2-baris + status bicara dari caption reguler', async () => {
  const cards: (PanjatQaCard | null)[] = []
  const captions: (string | null)[] = []
  let playingCb: (() => void) | null | undefined
  let endedCb: (() => void) | null | undefined
  const tts = createPanjatClientTts({
    onQaCard: c => cards.push(c),
    onCaption: t => captions.push(t),
    createAudio: () => ({
      src: '/tts/a.mp3',
      volume: 1,
      paused: false,
      set onplaying(fn: (() => void) | null | undefined) { playingCb = fn },
      set onended(fn: (() => void) | null | undefined) { endedCb = fn },
      set onerror(_fn: (() => void) | null | undefined) {},
      play: async () => { playingCb?.() },
      pause() {}
    })
  })
  tts.playClip({
    id: 'qa-1',
    url: '/tts/a.mp3',
    role: 'chef',
    text: 'Ketik PINANG ya!',
    qaQuestion: 'Cara ikut manjat?',
    qaUsername: 'Rizal',
    qaIndex: 1,
    qaTotal: 2
  }, 'd1', true, true)
  assert.equal(cards.some(c => c?.username === 'Rizal' && c.question === 'Cara ikut manjat?' && c.answer === 'Ketik PINANG ya!' && c.speaking === true), true)
  assert.equal(captions.every(t => t === null), true)
  endedCb?.()
  assert.equal(cards[cards.length - 1], null)
  tts.dispose()
})

test('orchestrator memicu Reactive Auto-Heal 1x saat sidecar 502 dan menahan thrashing 20 menit', async () => {
  let now = 10_000_000
  let heals = 0
  const orch = createMcQaOrchestrator({
    initialConfig: {...defaultMcQaConfig, enabled: true, dryRunMode: false},
    nowFn: () => now,
    fetchFn: (async () => new Response(JSON.stringify({detail: {code: 'UNAUTHENTICATED'}}), {status: 502})) as typeof fetch,
    synthesizeClip: async () => null,
    onReactiveAutoHeal: async () => { heals++; return true }
  })
  orch.ingestComment({id: 'c1', userId: 'u1', username: 'A', text: 'Cara daftar gimana kak?', receivedAt: now})
  await orch.runCycleNow()
  assert.equal(heals, 1)

  // 5 menit kemudian 502 lagi -> ditahan cooldown 20 menit
  now += 5 * 60_000
  orch.ingestComment({id: 'c2', userId: 'u2', username: 'B', text: 'Cara main gimana kak?', receivedAt: now})
  await orch.runCycleNow()
  assert.equal(heals, 1)

  // 21 menit kemudian 502 lagi -> boleh auto-heal lagi
  now += 21 * 60_000
  orch.ingestComment({id: 'c3', userId: 'u3', username: 'C', text: 'Hadiahnya apa kak?', receivedAt: now})
  await orch.runCycleNow()
  assert.equal(heals, 2)
  orch.stop()
})

test('Mode Hiburan AI Saat Sepi (idleBanterEnabled) menghasilkan 1 klip jujur tanpa @username saat 0 komentar', async () => {
  assert.equal(defaultMcQaConfig.idleBanterEnabled, true)
  const synthesized: Array<{username: string; question: string; reply: string}> = []
  let calls = 0
  const orch = createMcQaOrchestrator({
    initialConfig: {...defaultMcQaConfig, enabled: true, dryRunMode: false, idleBanterEnabled: true},
    fetchFn: (async () => {
      calls++
      return new Response(JSON.stringify({
        choices: [{message: {content: JSON.stringify({banter_text: 'Jalan-jalan ke pasar baru, lihat tiang pinang makin seru!'})}}]
      }), {status: 200, headers: {'content-type': 'application/json'}})
    }) as typeof fetch,
    synthesizeClip: async (item) => {
      synthesized.push({username: item.selectedComment.username, question: item.questionClean, reply: item.replyText})
      return {id: 'idle-1', url: '/tts/idle-1.mp3', role: 'chef', engine: 'neural-edge', category: 'MC_QA', text: item.replyText, qaQuestion: item.questionClean, qaUsername: item.selectedComment.username, qaIndex: 1, qaTotal: 1}
    }
  })
  orch.setSession('s-idle')
  const ran = await orch.runCycleNow()
  assert.equal(ran, true)
  assert.equal(calls, 1)
  assert.equal(synthesized.length, 1)
  assert.equal(synthesized[0].username, '')
  assert.ok(synthesized[0].question.includes('MC 17-an'))
  assert.equal(orch.status().readyClipCount, 1)

  // Saat idleBanterEnabled = false dan 0 komentar -> skip tanpa memanggil sidecar
  orch.updateConfig({idleBanterEnabled: false})
  const ranOff = await orch.runCycleNow()
  assert.equal(ranOff, false)
  assert.equal(calls, 1)
  orch.stop()
})

test('MC-QA V2: default balanced, rentang 2-10 menit & 1-5 jawaban, prompt adaptif, serta cache SQLite hemat Gemini', async () => {
  assert.equal(defaultMcQaConfig.selectionMode, 'balanced')
  assert.equal(defaultMcQaConfig.cacheEnabled, true)
  const clamped = validateMcQaConfig({cycleIntervalSec: 30, maxRepliesPerCycle: 5})
  assert.equal(clamped.cycleIntervalSec, 120)
  assert.equal(clamped.maxRepliesPerCycle, 5)

  const batch = [{id: 'c1', userId: 'u1', username: 'Rina', text: 'kapan ya aku nikah?', receivedAt: Date.now()}]
  const pBal = buildMcQaPrompt(batch, {...defaultMcQaConfig, selectionMode: 'balanced'}, [])
  const pStrict = buildMcQaPrompt(batch, {...defaultMcQaConfig, selectionMode: 'questions_only'}, [])
  assert.ok(/santai|hiburan|curhat/i.test(pBal))
  assert.ok(/HANYA.*APPROVED_KNOWLEDGE_SOURCE|cocok dengan sumber jawaban/i.test(pStrict))

  const {DatabaseSync} = await import('node:sqlite')
  const {createMcQaCacheStore} = await import('../apps/server/mc-qa-cache.ts')
  const db = new DatabaseSync(':memory:')
  const cache = createMcQaCacheStore(db)
  let now = 20_000_000
  let sidecarCalls = 0
  const orch = createMcQaOrchestrator({
    initialConfig: {...defaultMcQaConfig, enabled: true, dryRunMode: false, cacheEnabled: true},
    cacheStore: cache,
    nowFn: () => now,
    fetchFn: (async () => {
      sidecarCalls++
      return new Response(JSON.stringify({
        text: JSON.stringify({replies: [{selected_id: 'c1', question_clean: 'Cara ikut main gimana?', reply_text: 'Ketik PINANG lalu ketik HADIR saat dipanggil!', confidence: 0.92}]})
      }), {status: 200, headers: {'content-type': 'application/json'}})
    }) as typeof fetch,
    synthesizeClip: async (item, _sid, i, t) => ({
      id: `clip-${now}-${i}`, url: `/tts/c-${i}.mp3`, role: 'chef', engine: 'neural-edge', category: 'MC_QA',
      text: item.replyText, qaQuestion: item.questionClean, qaUsername: item.selectedComment.username, qaIndex: i, qaTotal: t
    })
  })
  orch.setSession('s-cache')
  orch.ingestComment({id: 'c1', userId: 'u1', username: 'Rina', text: 'Cara ikut main gimana bang?', receivedAt: now})
  await orch.runCycleNow()
  assert.equal(sidecarCalls, 1)
  assert.equal(cache.stats('panjat-pinang').entries, 1)

  // 20 menit kemudian pertanyaan serupa dari penonton lain -> dijawab dari cache SQLite (0 panggilan Gemini!)
  now += 20 * 60_000
  orch.ingestComment({id: 'c2', userId: 'u2', username: 'Dodi', text: 'gimana cara ikut main kak?', receivedAt: now})
  await orch.runCycleNow()
  assert.equal(sidecarCalls, 1, 'Cache hit tidak boleh memanggil Gemini Sidecar')
  assert.equal(orch.status().cacheStats?.totalHits, 1)
  orch.stop()
  db.close()
})

test('server bridge onTriggerReadyQaBreak & onAutoResumeBreak memicu break-qa dan resume lewat urutan hostAction yang benar', async () => {
  const {createSession} = await import('../packages/core/index.ts')
  const {panjatPinang} = await import('../games/panjat-pinang/play.ts')
  const {panjatDefaults} = await import('../games/panjat-pinang/preset.ts')
  const s = createSession({
    gameId: 'panjat-pinang',
    create: () => panjatPinang({
      ...panjatDefaults,
      autoDemo: true,
      sessionBreak: {enabled: true, every: 2, mode: 'mc-qa', baseTarget: 1000, increment: 250, tapSec: 45, commentTarget: 5, commentSec: 30}
    })
  })
  s.start()
  const sid = s.snapshot().sessionId
  assert.equal(s.hostAction('pp-trigger-ready-qa', 'req-1', sid), 'accepted')
  assert.equal(s.snapshot().state?.sessionControl?.phase, 'break-qa')
  const breakId = s.snapshot().state?.sessionControl?.id
  assert.equal(s.hostAction(`pp-resume-${breakId}`, 'req-2', sid), 'accepted')
  assert.equal(s.snapshot().state?.sessionControl?.phase, 'idle')
})
