import assert from 'node:assert/strict'
import test from 'node:test'
import {DatabaseSync} from 'node:sqlite'
import {
  createMcQaCacheStore,
  jaccardSimilarity,
  tokenizeQuestion
} from '../apps/server/mc-qa-cache.ts'

test('tokenizeQuestion & jaccardSimilarity mencocokkan pertanyaan serupa dan menolak yang berbeda jauh', () => {
  const a = tokenizeQuestion('Bang, cara ikut main gimana ya?')
  const b = tokenizeQuestion('gimana cara main ikut manjat?')
  const c = tokenizeQuestion('cuaca hari ini hujan atau panas?')
  assert.ok(jaccardSimilarity(a, b) >= 0.65, `seharusnya >= 0.65, aktual ${jaccardSimilarity(a, b)}`)
  assert.ok(jaccardSimilarity(a, c) < 0.25, `seharusnya < 0.25, aktual ${jaccardSimilarity(a, c)}`)
})

test('mc_qa_cache menyimpan jawaban bebas @username, patuh LRU 15 menit, isolasi game_id, dan mendukung clear', () => {
  const db = new DatabaseSync(':memory:')
  const store = createMcQaCacheStore(db)
  const t0 = 10_000_000

  store.saveEntry({
    gameId: 'panjat-pinang',
    questionClean: 'Cara ikut main gimana?',
    replyText: 'Halo @Budi, ketik PINANG di komentar lalu ketik HADIR saat dipanggil ya!',
    mode: 'balanced',
    nowMs: t0
  })

  // Setelah save, @Budi sudah dibersihkan agar aman untuk penonton lain
  const hit1 = store.findMatch('panjat-pinang', 'gimana cara ikut main kak?', t0 + 1000, 15 * 60_000)
  assert.ok(hit1, 'seharusnya cache hit pada pertanyaan serupa')
  assert.equal(hit1.replyText.includes('@Budi'), false)

  // Dalam masa cooldown LRU 15 menit -> tidak diulang beruntun
  const hitBlocked = store.findMatch('panjat-pinang', 'cara ikut main gimana bang?', t0 + 5 * 60_000, 15 * 60_000)
  assert.equal(hitBlocked, null)

  // Setelah 16 menit -> boleh dipakai lagi
  const hit2 = store.findMatch('panjat-pinang', 'cara ikut main gimana bang?', t0 + 16 * 60_000, 15 * 60_000)
  assert.ok(hit2)
  assert.equal(store.stats('panjat-pinang').entries, 1)
  assert.equal(store.stats('panjat-pinang').totalHits, 2)

  // Isolasi game_id lain
  assert.equal(store.findMatch('warung-bakso', 'cara ikut main gimana?', t0 + 35 * 60_000, 15 * 60_000), null)

  // Clear hanya menghapus game terkait
  store.clear('panjat-pinang')
  assert.equal(store.stats('panjat-pinang').entries, 0)
  db.close()
})
