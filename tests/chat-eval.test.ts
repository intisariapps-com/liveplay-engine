import assert from 'node:assert/strict'
import {existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {createChatEvaluator, sanitizeCommentText} from '../apps/server/chat-eval.ts'

test('sanitizeCommentText menyamarkan mention, merapikan spasi, dan memotong panjang teks', () => {
  assert.equal(
    sanitizeCommentText('  Halo   @Budi_99   minta   bakso urat dong  '),
    'Halo @penonton minta bakso urat dong'
  )
  const longText = 'a '.repeat(150)
  assert.ok(sanitizeCommentText(longText).length <= 200)
})

test('createChatEvaluator mengagregasi top kata kunci anonim tanpa menulis disk saat log nonaktif', () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-chateval-off-'))
  try {
    const evaluator = createChatEvaluator({gameId: 'warung-bakso', logsDir: dir, enabled: false})
    evaluator.record({mode: 'tikfinity', outcome: 'other', text: 'bakso urat dong @Rina'})
    evaluator.record({mode: 'tikfinity', outcome: 'other', text: 'bakso urat satu'})
    evaluator.record({mode: 'tikfinity', outcome: 'accepted', text: 'bakso pedas'})

    const insights = evaluator.insights()
    assert.equal(insights.logging, false)
    assert.equal(insights.totals.other, 2)
    assert.equal(insights.totals.accepted, 1)
    assert.equal(insights.topOtherTerms[0].term, 'bakso')
    assert.equal(insights.topOtherTerms[0].count, 2)
    assert.equal(insights.topOtherTerms[1].term, 'urat')
    assert.equal(insights.topOtherTerms[1].count, 2)
    assert.equal(existsSync(join(dir, 'chat-eval-warung-bakso.jsonl')), false)
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})

test('createChatEvaluator menulis JSONL anonim saat opt-in aktif tanpa username atau userId', () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-chateval-on-'))
  try {
    const evaluator = createChatEvaluator({gameId: 'warung-bakso', logsDir: dir, enabled: true})
    evaluator.record({mode: 'tikfinity', outcome: 'other', text: 'es teh manis @Viewer123'})
    const file = join(dir, 'chat-eval-warung-bakso.jsonl')
    assert.equal(existsSync(file), true)
    const lines = readFileSync(file, 'utf8').trim().split(/\r?\n/)
    assert.equal(lines.length, 1)
    const row = JSON.parse(lines[0]) as Record<string, unknown>
    assert.equal(row.gameId, 'warung-bakso')
    assert.equal(row.mode, 'tikfinity')
    assert.equal(row.outcome, 'other')
    assert.equal(row.text, 'es teh manis @penonton')
    assert.equal('username' in row, false)
    assert.equal('userId' in row, false)
    assert.equal('user' in row, false)
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})
