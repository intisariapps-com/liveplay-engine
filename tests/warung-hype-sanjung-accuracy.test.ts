import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

function likeEvent(id: string, userId: string, username: string, count: number, ts = 1000) {
  return {id, source: 'simulator' as const, timestamp: ts, type: 'LIKE' as const, user: {id: userId, username}, data: {count}}
}

test('WB-LIKE-ACCURACY: totalLikes kumulatif utuh tanpa menambah Poin Bakso', () => {
  const db = new DatabaseSync(':memory:')
  const store = createDialogueStore(db)
  const game = restaurant({...defaults, v5Dialogue: true, npcCount: 0, giftPoints: true}, undefined, undefined, 'simulator', store)

  // Like tetap tercatat untuk Hype, bukan untuk papan Poin Bakso.
  game.onEvent(likeEvent('l1', 'u1', 'Raka', 15, 1000))
  assert.equal(game.snapshot().totalLikes, 15)
  assert.equal(game.snapshot().scores.find(s => s.id === 'u1')?.points ?? 0, 0)

  game.onEvent(likeEvent('l2', 'u1', 'Raka', 20, 2000))
  assert.equal(game.snapshot().totalLikes, 35)
  assert.equal(game.snapshot().scores.find(s => s.id === 'u1')?.points ?? 0, 0)

  game.onEvent(likeEvent('l3', 'u1', 'Raka', 15, 3000))
  assert.equal(game.snapshot().totalLikes, 50)
  assert.equal(game.snapshot().scores.find(s => s.id === 'u1')?.points ?? 0, 0)

  // Lintas 500 like (pesta like) -> totalLikes TIDAK boleh di-modulo reset ke 0!
  game.onEvent(likeEvent('l4', 'u2', 'Dina', 525, 4000))
  const snap = game.snapshot()
  assert.equal(snap.totalLikes, 575, 'totalLikes sesi wajib kumulatif utuh tanpa modulo reset 500')
  assert.equal(snap.scores.find(s => s.id === 'u2')?.points ?? 0, 0)

  // Like berikutnya juga tidak menambah skor leaderboard.
  game.onEvent(likeEvent('l5', 'u2', 'Dina', 25, 5000))
  assert.equal(game.snapshot().totalLikes, 600)
  assert.equal(game.snapshot().scores.find(s => s.id === 'u2')?.points ?? 0, 0)
})

test('WB-SANJUNG-HYPE: memicu dialog CROWN_COUP saat #1 Sultan Bakso direbut', () => {
  const db = new DatabaseSync(':memory:')
  const store = createDialogueStore(db)
  const game = restaurant({...defaults, v5Dialogue: true, npcCount: 0, giftPoints: true}, undefined, undefined, 'simulator', store)

  // Raka jadi #1 lewat satu koin gift (+2 poin).
  game.onEvent({id: 'g1', source: 'simulator', timestamp: 1000, type: 'GIFT', user: {id: 'u1', username: 'Raka'}, data: {giftId: 'rose', giftName: 'Rose', count: 1, coins: 1, streakId: 'g1', final: true}})
  game.tick?.(5000)

  // Dina menyalip Raka lewat dua koin gift (+4 poin) -> wajib memicu dialog CROWN_COUP!
  game.onEvent({id: 'g2', source: 'simulator', timestamp: 6000, type: 'GIFT', user: {id: 'u2', username: 'Dina'}, data: {giftId: 'rose', giftName: 'Rose', count: 2, coins: 1, streakId: 'g2', final: true}})
  const snap = game.snapshot()
  assert.equal(snap.hype?.crownCoup?.username, 'Dina')
  assert.equal(snap.dialogue?.category, 'CROWN_COUP', 'Perebutan takhta #1 wajib memicu dialog SANJUNG kategori CROWN_COUP')
  assert.match(snap.dialogue?.text ?? '', /Dina/i)
})

test('WB-SANJUNG-HYPE: memicu dialog SNIPING saat energi Hype masuk zona >=85%', () => {
  const db = new DatabaseSync(':memory:')
  const store = createDialogueStore(db)
  const game = restaurant({...defaults, v5Dialogue: true, npcCount: 0}, undefined, undefined, 'simulator', store)

  // Wave 1 Lv.1 threshold = 100. 2x Follow = 80⚡ (80%, belum sniping).
  game.onEvent({id: 'f1', source: 'simulator', timestamp: 1000, type: 'FOLLOW', user: {id: 'u1', username: 'Raka'}, data: {}})
  game.tick?.(5000)
  game.onEvent({id: 'f2', source: 'simulator', timestamp: 6000, type: 'FOLLOW', user: {id: 'u2', username: 'Budi'}, data: {}})
  game.tick?.(5000)

  // Chat BAKSO (+6⚡) -> total 86⚡ (86% >= 85%) -> masuk zona SNIPING!
  game.onEvent({id: 'c1', source: 'simulator', timestamp: 11000, type: 'COMMENT', user: {id: 'u3', username: 'Siti'}, data: {message: 'bakso'}})
  const snap = game.snapshot()
  assert.equal(snap.hype?.sniping, true)
  assert.equal(snap.dialogue?.category, 'SNIPING', 'Masuk zona sniping >=85% wajib memicu dialog SANJUNG kategori SNIPING')
})

test('WB-SANJUNG-HYPE: memicu dialog HYPE_BURST saat ledakan level dari Like & FEVER 2x saat aktif', () => {
  const db = new DatabaseSync(':memory:')
  const store = createDialogueStore(db)
  const game = restaurant({...defaults, v5Dialogue: true, npcCount: 0}, undefined, undefined, 'simulator', store)

  // 200 like -> 4x reward (+100⚡) -> meledakkan Lv.1 Chaos Ringan!
  game.onEvent(likeEvent('l-burst', 'u1', 'Raka', 200, 1000))
  const sBurst = game.snapshot()
  assert.ok(sBurst.hype?.unlockedLevels.includes(1), '200 like wajib membuka Lv.1')
  assert.equal(sBurst.dialogue?.category, 'EGO_SPARK', 'Ledakan Hype dari Like wajib disuarakan oleh SANJUNG (EGO_SPARK)')
  assert.match(sBurst.dialogue?.text ?? '', /Raka|Lv\.1|meledak|heboh/i)

  // Reset waktu & kirim Galaxy (1000 koin -> fever +100% -> FEVER 2x aktif!)
  game.tick?.(10000)
  game.onEvent({id: 'g-fev', source: 'simulator', timestamp: 12000, type: 'GIFT', user: {id: 'u2', username: 'SultanBudi'}, data: {giftId: '5269', giftName: 'Galaxy', count: 1, coins: 1000, streakId: 's-fev', final: true}})
  const sFev = game.snapshot()
  assert.equal(sFev.fever?.active, true, 'Galaxy wajib mengaktifkan FEVER 2x')
})
