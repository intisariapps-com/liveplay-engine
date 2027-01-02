import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {createEvalStore} from '../apps/server/eval-store.ts'
import {createChatEvaluator} from '../apps/server/chat-eval.ts'

test('EVAL-STORE: memisahkan totalLikesRoom (monotonik resmi TikTok) vs totalLikesSession', () => {
  const db = new DatabaseSync(':memory:')
  const store = createEvalStore(db)
  const t0 = 1_700_000_000_000

  store.recordRoomLikes('sess-1', 'warung-bakso', 'tikfinity', 10_500, t0)
  // Nilai lebih kecil dari paket telat tidak boleh menurunkan totalLikesRoom
  store.recordRoomLikes('sess-1', 'warung-bakso', 'tikfinity', 10_200, t0 + 1000)
  store.recordRoomLikes('sess-1', 'warung-bakso', 'tikfinity', 10_703, t0 + 2000)

  store.recordInteraction('sess-1', 'warung-bakso', 'tikfinity', 'u1', 'LIKE', 150, t0 + 1000)
  store.recordInteraction('sess-1', 'warung-bakso', 'tikfinity', 'u2', 'LIKE', 250, t0 + 2000)

  const summary = store.latestSession('warung-bakso', 'tikfinity')
  assert.ok(summary)
  assert.equal(summary.sessionId, 'sess-1')
  assert.equal(summary.totalLikesRoom, 10_703, 'totalLikesRoom wajib mempertahankan angka resmi tertinggi')
  assert.equal(summary.totalLikesSession, 400, 'totalLikesSession wajib menghitung jumlah like event sesi')
})

test('EVAL-STORE: menghitung jendela dampak +20 detik pasca ucapan TTS & mengabaikan event >20 detik', () => {
  const db = new DatabaseSync(':memory:')
  const store = createEvalStore(db)
  const t0 = 1_700_000_000_000

  store.recordSpeech('sess-2', 'warung-bakso', 'tikfinity', 'CROWN_COUP', t0)
  // Dalam jendela +20 detik -> masuk hitungan
  store.recordInteraction('sess-2', 'warung-bakso', 'tikfinity', 'u1', 'LIKE', 120, t0 + 5_000)
  store.recordChat('sess-2', 'warung-bakso', 'tikfinity', 'u2', 'accepted', t0 + 10_000)
  store.recordInteraction('sess-2', 'warung-bakso', 'tikfinity', 'u3', 'FOLLOW', 1, t0 + 15_000)
  // Di luar jendela (>20 detik) -> TIDAK boleh ikut dihitung ke ucapan t0
  store.recordInteraction('sess-2', 'warung-bakso', 'tikfinity', 'u4', 'LIKE', 500, t0 + 25_000)

  const impacts = store.speechImpactByCategory('sess-2')
  const coup = impacts.find(r => r.category === 'CROWN_COUP')
  assert.ok(coup, 'Kategori CROWN_COUP wajib tercatat di eval_speech_impact')
  assert.equal(coup.clips, 1)
  assert.equal(coup.avgLikes20s, 120, 'Hanya 120 like dalam +20 dtk yang dihitung, bukan 500 like di detik ke-25')
  assert.equal(coup.avgChats20s, 1)
  assert.equal(coup.follows20s, 1)
})

test('EVAL-STORE: menghitung rerata durasi aktif penonton secara anonim per sesi', () => {
  const db = new DatabaseSync(':memory:')
  const store = createEvalStore(db)
  const t0 = 1_700_000_000_000

  // u1 aktif selama 40 detik (t0 -> t0+40s), u2 aktif selama 20 detik (t0 -> t0+20s) -> rerata 30 detik
  store.recordInteraction('sess-3', 'warung-bakso', 'tikfinity', 'u1', 'JOIN', 1, t0)
  store.recordInteraction('sess-3', 'warung-bakso', 'tikfinity', 'u1', 'LIKE', 50, t0 + 40_000)
  store.recordInteraction('sess-3', 'warung-bakso', 'tikfinity', 'u2', 'JOIN', 1, t0)
  store.recordChat('sess-3', 'warung-bakso', 'tikfinity', 'u2', 'accepted', t0 + 20_000)

  const summary = store.latestSession('warung-bakso', 'tikfinity')
  assert.ok(summary)
  assert.equal(Math.round(summary.avgActiveSec), 30, 'Rerata durasi aktif u1(40d) & u2(20d) wajib 30 detik')
})

test('EVAL-STORE: mempertahankan ringkasan evaluasi melewati 30 hari',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const store=createEvalStore(db)
    const t0=1_700_000_000_000
    store.recordInteraction('old','warung-bakso','simulator','u1','LIKE',1,t0)
    store.recordInteraction('new','warung-bakso','simulator','u2','LIKE',1,t0+31*24*60*60*1000)
    assert.equal(Number(db.prepare('select count(*) n from eval_session_summary').get()?.n),2)
    assert.equal(Number(db.prepare('select count(*) n from eval_speech_impact').get()?.n),0)
  } finally {db.close()}
})

test('CHAT-EVAL: menyertakan sessionId di chat-eval-*.jsonl dan speech-eval-*.jsonl', () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-sess-eval-'))
  try {
    const ev = createChatEvaluator({gameId: 'warung-bakso', logsDir: dir, enabled: true})
    ev.record({sessionId: 's-alpha', mode: 'tikfinity', outcome: 'accepted', text: 'bakso'})
    ev.recordSpeech({sessionId: 's-alpha', stage: 'clip_ready', mode: 'tikfinity', role: 'chef', text: 'Halo', category: 'JOIN'})

    const chatLine = JSON.parse(readFileSync(join(dir, 'chat-eval-warung-bakso.jsonl'), 'utf8').trim())
    const speechLine = JSON.parse(readFileSync(join(dir, 'speech-eval-warung-bakso.jsonl'), 'utf8').trim())
    assert.equal(chatLine.sessionId, 's-alpha')
    assert.equal(speechLine.sessionId, 's-alpha')
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})
