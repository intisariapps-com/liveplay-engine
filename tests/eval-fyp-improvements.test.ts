import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {normalizeSpeechText} from '../apps/renderer-warung-bakso/tts.ts'
import {createChatEvaluator} from '../apps/server/chat-eval.ts'
import {createMicroChallenges} from '../games/warung-bakso/challenges.ts'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'
import {isBaksoOrder, parseChatGimmick, parseLeaveCommand} from '../games/warung-bakso/phrases.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

test('P2-TTS: normalizeSpeechText menghapus tanda tengah · dan Lv.X tanpa spasi ganda', () => {
  const cleaned = normalizeSpeechText('Terima kasih Raka atas · Lv.1 · Chaos Ringan!')
  assert.doesNotMatch(cleaned, /·/, 'Tanda bullet tengah · tidak boleh tersisa di teks TTS')
  assert.doesNotMatch(cleaned, /\blv\.?\s*\d/i, 'Token Lv.1 tidak boleh tersisa')
  assert.doesNotMatch(cleaned, /\s{2,}/, 'Tidak boleh ada spasi ganda')
})

test('P3-PARSER: parseChatGimmick mengenali mie_ayam, tanya_menu, ngutang; typo kluar & niat pesan diterima', () => {
  assert.equal(parseChatGimmick('mie ayam'), 'mie_ayam')
  assert.equal(parseChatGimmick('ada mie ayam mas'), 'mie_ayam')
  assert.equal(parseChatGimmick('menunya ada apa aja?'), 'tanya_menu')
  assert.equal(parseChatGimmick('ada apa menu nya'), 'tanya_menu')
  assert.equal(parseChatGimmick('ngutang bang'), 'ngutang')
  assert.equal(parseChatGimmick('bakso pedas'), undefined)

  assert.equal(parseLeaveCommand('kluar'), true, 'Typo kluar wajib diterima sebagai perintah keluar')
  assert.equal(isBaksoOrder('aku mau'), true, 'Frasa niat pesan "aku mau" wajib diterima')
  assert.equal(isBaksoOrder('beli 1'), true, 'Frasa niat pesan "beli 1" wajib diterima')
  assert.equal(isBaksoOrder('bang mau pesen'), true, 'Frasa niat pesan "bang mau pesen" wajib diterima')
})

test('P2-CHALLENGE: tantangan mangkuk kotor memiliki variasi kalimat rotatif (tidak 1 string hardcode)', () => {
  const ch = createMicroChallenges(1000)
  const seenOpen = new Set<string>()
  const seenExpire = new Set<string>()
  for (let i = 0; i < 6; i++) {
    const o = ch.tick(25_000, {roomBand: 'normal', dirtyBowls: 3, freeSeats: 2, realCount: 1, weatherAgeMs: 0, quietDurationMs: 0}, false)
    if (o.speech) seenOpen.add(o.speech)
    const e = ch.tick(35_000, {roomBand: 'normal', dirtyBowls: 3, freeSeats: 2, realCount: 1, weatherAgeMs: 0, quietDurationMs: 0}, false)
    if (e.speech) seenExpire.add(e.speech)
    ch.tick(5_000, {roomBand: 'normal', dirtyBowls: 3, freeSeats: 2, realCount: 1, weatherAgeMs: 0, quietDurationMs: 0}, false)
  }
  assert.ok(seenOpen.size >= 3, `Minimal 3 variasi open challenge-clean, aktual: ${seenOpen.size}`)
  assert.ok(seenExpire.size >= 3, `Minimal 3 variasi expire challenge-clean, aktual: ${seenExpire.size}`)
})

test('P3-GIMMICK-SANJUNG: chat "mie ayam" & "tanya menu" memicu CHAT_GIMMICK dari SQLite SANJUNG', () => {
  const db = new DatabaseSync(':memory:')
  const store = createDialogueStore(db)
  const game = restaurant({...defaults, v5Dialogue: true, npcCount: 0}, undefined, undefined, 'simulator', store)

  game.onEvent({id: 'm1', source: 'simulator', timestamp: 1000, type: 'COMMENT', user: {id: 'u1', username: 'Raka'}, data: {message: 'mie ayam'}})
  assert.equal(game.snapshot().dialogue?.category, 'CHAT_GIMMICK', 'mie ayam wajib memicu CHAT_GIMMICK')

  game.tick?.(9000)
  game.onEvent({id: 'm2', source: 'simulator', timestamp: 10000, type: 'COMMENT', user: {id: 'u2', username: 'Siti'}, data: {message: 'menunya ada apa aja?'}})
  assert.equal(game.snapshot().dialogue?.category, 'CHAT_GIMMICK', 'tanya menu wajib memicu CHAT_GIMMICK')
})

test('P5-ANIM-EVAL: chatEval.recordAnim menulis logs/anim-eval-<gameId>.jsonl dengan sessionId, animId, cameraMode', () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-anim-eval-'))
  try {
    const evalr = createChatEvaluator({gameId: 'warung-bakso', logsDir: dir, enabled: true})
    evalr.recordAnim({sessionId: 'sess-99', mode: 'tikfinity', animId: 'gift:corgi', cameraMode: 'orbit'})
    const raw = readFileSync(join(dir, 'anim-eval-warung-bakso.jsonl'), 'utf8').trim()
    const parsed = JSON.parse(raw)
    assert.equal(parsed.sessionId, 'sess-99')
    assert.equal(parsed.animId, 'gift:corgi')
    assert.equal(parsed.cameraMode, 'orbit')
    assert.equal(parsed.mode, 'tikfinity')
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})
