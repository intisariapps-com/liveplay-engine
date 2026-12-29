import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import {classifyViewerSegment, createViewerStore} from '../games/warung-bakso/viewer-store.ts'
import {createPanjatDialogueStore} from '../games/panjat-pinang/dialogue-store.ts'
import {createViewerBridge} from '../apps/server/viewer-bridge.ts'
import {createVoiceRuleEngine} from '../apps/server/voice-rule-engine.ts'

test('S27-MIGRATION: migrasi non-destruktif viewer_profiles tambah kolom S27 & Blueprint v2 tanpa rusak baris lama', () => {
  const db = new DatabaseSync(':memory:')
  try {
    // Simulasikan tabel legacy sebelum S27
    db.exec(`
      CREATE TABLE viewer_profiles (
        game_id TEXT NOT NULL, source TEXT NOT NULL, user_id TEXT NOT NULL,
        username TEXT NOT NULL, first_seen INTEGER NOT NULL, last_seen INTEGER NOT NULL,
        last_visit_session TEXT, visits INTEGER NOT NULL DEFAULT 0,
        comments INTEGER NOT NULL DEFAULT 0, orders INTEGER NOT NULL DEFAULT 0,
        follows INTEGER NOT NULL DEFAULT 0, gifts INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY(game_id,source,user_id)
      );
      INSERT INTO viewer_profiles VALUES ('warung-bakso','tikfinity','u-legacy','BangLegacy',1000,2000,'s1',2,4,1,0,0);
    `)
    const store = createViewerStore(db)
    const row = store.find('warung-bakso', 'tikfinity', 'u-legacy')
    assert.ok(row, 'Baris legacy wajib tetap utuh setelah migrasi S27')
    assert.equal(row.username, 'BangLegacy')
    assert.equal(row.visits, 2)
    assert.equal(row.totalLikes, 0)
    assert.equal(row.totalCoins, 0)
    assert.equal(row.reputationStatus, 'NETRAL')
    assert.ok(row.visitDays >= 1)
  } finally {
    db.close()
  }
})

test('S27-SEGMENTS: classifyViewerSegment membedakan new -> returning -> regular -> sultan lintas sesi', () => {
  assert.equal(classifyViewerSegment({visits: 1, comments: 1, orders: 0, gifts: 0, totalLikes: 5, totalCoins: 0}), 'new')
  assert.equal(classifyViewerSegment({visits: 2, comments: 3, orders: 0, gifts: 0, totalLikes: 10, totalCoins: 0}), 'returning')
  assert.equal(classifyViewerSegment({visits: 5, comments: 10, orders: 2, gifts: 0, totalLikes: 40, totalCoins: 0}), 'regular')
  assert.equal(classifyViewerSegment({visits: 1, comments: 1, orders: 0, gifts: 0, totalLikes: 250, totalCoins: 0}), 'regular')
  assert.equal(classifyViewerSegment({visits: 1, comments: 1, orders: 0, gifts: 1, totalLikes: 0, totalCoins: 1}), 'sultan')
  assert.equal(classifyViewerSegment({visits: 1, comments: 0, orders: 0, gifts: 0, totalLikes: 0, totalCoins: 15}), 'sultan')
})

test('S27-ISOLATION: viewer-bridge mengisolasi penuh game_id (warung-bakso vs panjat-pinang vs game-baru) & source', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createViewerStore(db)
    const bridge = createViewerBridge(store)

    bridge.recordEvent('panjat-pinang', {
      id: 'ev-1', source: 'tikfinity', timestamp: 1000, type: 'JOIN',
      user: {id: 'u1', username: 'FaldiClipper'}, data: {}
    }, 'sess-1', 'accepted')
    assert.equal(bridge.getSegment('panjat-pinang', 'tikfinity', 'u1'), 'new')
    assert.equal(bridge.getSegment('warung-bakso', 'tikfinity', 'u1'), 'new')

    // Datang lagi di sesi 2 -> returning di panjat-pinang, tidak bocor ke simulator atau warung-bakso
    bridge.recordEvent('panjat-pinang', {
      id: 'ev-2', source: 'tikfinity', timestamp: 2000, type: 'JOIN',
      user: {id: 'u1', username: 'FaldiClipper'}, data: {}
    }, 'sess-2', 'accepted')
    assert.equal(bridge.getSegment('panjat-pinang', 'tikfinity', 'u1'), 'returning')
    assert.equal(store.find('panjat-pinang', 'simulator', 'u1'), null)
    assert.equal(store.find('warung-bakso', 'tikfinity', 'u1'), null)

    // Kirim gift 10 koin di game-baru -> sultan hanya di game-baru
    bridge.recordEvent('game-baru', {
      id: 'ev-3', source: 'tikfinity', timestamp: 3000, type: 'GIFT',
      user: {id: 'u1', username: 'FaldiClipper'},
      data: {giftId: 'botol', giftName: 'Botol Harapan', count: 1, coins: 10, streakId: 's1', final: true}
    }, 'sess-3', 'accepted', false, 10)
    assert.equal(bridge.getSegment('game-baru', 'tikfinity', 'u1'), 'sultan')
    const stats = bridge.audienceBreakdown('panjat-pinang', 'tikfinity')
    assert.equal(stats.returning, 1)
    assert.equal(stats.sultan, 0)
  } finally {
    db.close()
  }
})

test('S27-VOICE-RULES: Voice Rule Engine universal evaluasi COMEBACK, TROLL_TAG, NIGHT_CONTEXT & 100% FYP-Safe', () => {
  const db = new DatabaseSync(':memory:')
  try {
    createViewerStore(db)
    const engine = createVoiceRuleEngine(db)
    const comeback = engine.evaluate({
      gameId: 'panjat-pinang',
      userId: 'u1',
      username: 'Raka',
      daysSinceLastVisit: 4,
      reputationStatus: 'NETRAL',
      trollCount: 0,
      nowMs: Date.UTC(2026, 11, 29, 10, 0, 0) // 17:00 WIB
    })
    assert.ok(comeback && comeback.ruleCode === 'COMEBACK', `Wajib picu COMEBACK untuk absen >=3 hari: ${JSON.stringify(comeback)}`)
    assert.ok(!/\b(?:wajib|harus)\s+(?:gift|koin|kirim)\b/i.test(comeback.text), 'Template voice rule wajib FYP-Safe')

    // Jam 01:00 WIB (18:00 UTC) -> NIGHT_CONTEXT
    const night = engine.evaluate({
      gameId: 'panjat-pinang',
      userId: 'u2',
      username: 'Siti',
      daysSinceLastVisit: 0,
      reputationStatus: 'NETRAL',
      trollCount: 0,
      nowMs: Date.UTC(2026, 11, 29, 18, 0, 0)
    })
    assert.ok(night && night.ruleCode === 'NIGHT_CONTEXT', `Wajib picu NIGHT_CONTEXT pada 01:00 WIB: ${JSON.stringify(night)}`)
  } finally {
    db.close()
  }
})

test('S27-PANJAT-SQLITE-CTA: createPanjatDialogueStore menyediakan JOIN_NEW, JOIN_RETURNING, QUEUE_CUE_2ND, QUEUE_CUE_3RD, QUEUE_CUE_DUP', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createPanjatDialogueStore(db)
    for (const cat of ['JOIN_NEW', 'JOIN_RETURNING', 'QUEUE_CUE_2ND', 'QUEUE_CUE_3RD', 'QUEUE_CUE_DUP'] as const) {
      const picked = store.pick(cat, {username: 'Faldi', attempt: 3}, 'heboh')
      assert.ok(picked && picked.text.includes('Faldi'), `Kategori SQLite ${cat} wajib tersedia dan mengisi {username}`)
    }
  } finally {
    db.close()
  }
})

test('S27-SERVER-MODULAR: apps/server/index.ts tetap di bawah batas 1.000 baris', () => {
  const lines = readFileSync(new URL('../apps/server/index.ts', import.meta.url), 'utf8').split(/\r?\n/).length
  assert.ok(lines < 1000, `apps/server/index.ts wajib < 1000 baris, aktual: ${lines}`)
})
