import assert from 'node:assert/strict'
import test from 'node:test'
import {createMicroChallenges} from '../games/warung-bakso/challenges.ts'
import {createRandomEvents} from '../games/warung-bakso/random-events.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

test('WB-CHALLENGE: challenge-joget dimulai saat quiet dan selesai dengan payoff saat 2 ketikan diterima', () => {
  const ch = createMicroChallenges(65_000)
  const ctx = {roomBand: 'quiet' as const, dirtyBowls: 0, freeSeats: 2, realCount: 1, weatherAgeMs: 0, quietDurationMs: 10_000}
  const start = ch.tick(20_000, ctx, false)
  assert.equal(start.changed, true)
  assert.equal(ch.snapshot()?.kind, 'challenge-joget')
  assert.equal(ch.snapshot()?.status, 'active')
  assert.equal(start.speechIntent, 'joget_open')

  const p1 = ch.react({kind: 'EMOTE', emote: 'joget', username: 'Rani'})
  assert.equal(p1.changed, true)
  assert.equal(ch.snapshot()?.progress, 1)
  assert.match(p1.speech ?? '', /Rani/)
  assert.equal(p1.speechIntent, 'joget_progress')
  assert.deepEqual(p1.speechVars, {name:'Rani',left:1})

  const p2 = ch.react({kind: 'EMOTE', emote: 'lompat', username: 'Budi'})
  assert.equal(p2.changed, true)
  assert.equal(p2.wonKind, 'challenge-joget')
  assert.equal(ch.snapshot()?.status, 'won')
  assert.match(p2.speech ?? '', /Rani dan Budi/)
  assert.equal(p2.speechIntent, 'joget_won')
  assert.deepEqual(p2.speechVars, {lastGuest:'Rani dan Budi'})
})

test('WB-CHALLENGE: challenge-clean diprioritaskan saat mangkuk kotor >= 2 dan expire lucu bila timeout', () => {
  const ch = createMicroChallenges(65_000)
  const ctx = {roomBand: 'normal' as const, dirtyBowls: 3, freeSeats: 1, realCount: 1, weatherAgeMs: 0, quietDurationMs: 0}
  ch.tick(20_000, ctx, false)
  assert.equal(ch.snapshot()?.kind, 'challenge-clean')
  const exp = ch.tick(30_000, ctx, false)
  assert.equal(exp.changed, true)
  assert.equal(ch.snapshot()?.status, 'expired')
  assert.equal(exp.speechIntent,'clean_expired')
})

test('WB-CHALLENGE: preset drama acak tidak lagi memuat Corgi Lapar', () => {
  assert.equal(defaults.dramaIntervalSec, 70)
  assert.equal(defaults.dramaEnabled, true)
  const selectable: string[] = []
  for (let i = 0; i < 10; i++) {
    const ev = createRandomEvents(70_000, () => i / 10)
    ev.tick(70_000, false, 0)
    const kind = ev.snapshot()?.kind
    assert.ok(kind)
    selectable.push(kind)
  }
  assert.equal(selectable.includes('hungry-corgi'), false)
})

test('WB-V6-FIX: challenge-joget menerima output parseEmote (dance/jump) secara langsung', () => {
  const ch = createMicroChallenges(65_000)
  const ctx = {roomBand: 'quiet' as const, dirtyBowls: 0, freeSeats: 2, realCount: 1, weatherAgeMs: 0, quietDurationMs: 10_000}
  ch.tick(20_000, ctx, false)
  assert.equal(ch.snapshot()?.kind, 'challenge-joget')
  const r1 = ch.react({kind: 'EMOTE', emote: 'dance', username: 'Budi'})
  assert.equal(r1.changed, true)
  assert.equal(ch.snapshot()?.progress, 1)
  const r2 = ch.react({kind: 'EMOTE', emote: 'jump', username: 'Sari'})
  assert.equal(r2.wonKind, 'challenge-joget')
  assert.equal(ch.snapshot()?.status, 'won')
})

test('WB-CHALLENGE-SPILLED: challenge-clean tidak muncul jika spilledCount=0 walau dirtyBowls=14, hanya muncul saat spilledCount>=1', () => {
  const ch1 = createMicroChallenges(65_000)
  ch1.tick(20_000, {roomBand: 'normal', dirtyBowls: 14, spilledCount: 0, freeSeats: 12, realCount: 1, weatherAgeMs: 0, quietDurationMs: 0}, false)
  assert.notEqual(ch1.snapshot()?.kind, 'challenge-clean', 'Belum ada meja penuh maxBowls -> tidak boleh spam challenge-clean')

  const ch2 = createMicroChallenges(65_000)
  ch2.tick(20_000, {roomBand: 'normal', dirtyBowls: 15, spilledCount: 1, freeSeats: 11, realCount: 1, weatherAgeMs: 0, quietDurationMs: 0}, false)
  assert.equal(ch2.snapshot()?.kind, 'challenge-clean', 'Ada meja penuh maxBowls (spilledCount>=1) -> wajib ajukan challenge-clean')
})

test('WB-CHALLENGE-INTERVAL: jeda minimum dihitung dari awal tantangan sebelumnya dan dapat diubah langsung', () => {
  const ch = createMicroChallenges(180_000)
  const ctx = {roomBand: 'quiet' as const, dirtyBowls: 0, freeSeats: 2, realCount: 1, weatherAgeMs: 0, quietDurationMs: 10_000}
  ch.tick(20_000, ctx, false)
  assert.equal(ch.snapshot()?.kind, 'challenge-joget')
  ch.setMinIntervalMs(120_000)
  ch.react({kind: 'EMOTE', emote: 'joget', username: 'A'})
  ch.react({kind: 'EMOTE', emote: 'joget', username: 'B'})
  ch.tick(35_000, ctx, false) // tantangan + banner hasil selesai setelah 35 detik
  ch.tick(84_999, ctx, false)
  assert.equal(ch.snapshot(), undefined, 'belum boleh ada pembukaan baru sebelum 120 detik sejak pembukaan pertama')
  ch.tick(1, ctx, false)
  assert.equal(ch.snapshot()?.kind, 'challenge-pedas', 'tantangan berikutnya boleh mulai tepat pada batas minimum')
})

test('WB-CHALLENGE-INTERVAL: cancel menghapus tantangan tanpa hasil palsu dan jadwal mulai ulang penuh', () => {
  const ch = createMicroChallenges(120_000)
  const ctx = {roomBand: 'quiet' as const, dirtyBowls: 0, freeSeats: 2, realCount: 1, weatherAgeMs: 0, quietDurationMs: 10_000}
  const opened = ch.tick(20_000, ctx, false)
  assert.equal(opened.changed, true)
  ch.cancel()
  assert.equal(ch.snapshot(), undefined)
  ch.tick(119_999, ctx, false)
  assert.equal(ch.snapshot(), undefined, 'setelah diaktifkan kembali harus menunggu interval penuh')
  ch.tick(1, ctx, false)
  assert.ok(ch.snapshot(), 'challenge baru boleh dibuka sesudah jeda penuh')
})

test('WB-CLEAN-TTS: challenge-clean mengembalikan expiredKind saat timeout agar koki turun membersihkan meja', () => {
  const ch = createMicroChallenges(65_000)
  const ctx = {roomBand: 'normal' as const, dirtyBowls: 2, freeSeats: 2, realCount: 1, weatherAgeMs: 0, quietDurationMs: 0}
  ch.tick(20_000, ctx, false)
  assert.equal(ch.snapshot()?.kind, 'challenge-clean')
  const exp = ch.tick(30_000, ctx, false)
  assert.equal(exp.expiredKind, 'challenge-clean')
  assert.match(exp.speech ?? '', /turun tangan|lap meja|beresin mangkuknya|bereskan kilat/i)
})

test('WB-CHALLENGE-PEDAS: membuka hanya saat ada kursi dan menang oleh dua order pedas/jumbo diterima', () => {
  const ch = createMicroChallenges(65_000)
  const ctx = {roomBand: 'normal' as const, dirtyBowls: 0, freeSeats: 1, realCount: 0, weatherAgeMs: 0, quietDurationMs: 0}
  ch.tick(20_000, ctx, false)
  assert.equal(ch.snapshot()?.kind, 'challenge-pedas')
  assert.equal(ch.react({kind: 'ORDER', variant: 'normal', username: 'Ayu'}).changed, false)
  assert.equal(ch.react({kind: 'ORDER', variant: 'spicy', username: 'Ayu'}).speechIntent, 'pedas_progress')
  assert.equal(ch.react({kind: 'ORDER', variant: 'jumbo', username: 'Budi'}).wonKind, 'challenge-pedas')
})

test('WB-CHALLENGE-WEATHER: cuaca lama membuka tantangan dan satu vote valid menyelesaikannya', () => {
  const ch = createMicroChallenges(65_000)
  const ctx = {roomBand: 'normal' as const, dirtyBowls: 0, freeSeats: 0, realCount: 0, weatherAgeMs: 120_000, quietDurationMs: 0}
  ch.tick(20_000, ctx, false)
  assert.equal(ch.snapshot()?.kind, 'challenge-weather')
  const result = ch.react({kind: 'WEATHER', username: 'Citra'})
  assert.equal(result.wonKind, 'challenge-weather')
  assert.equal(result.speechIntent, 'weather_won')
})

test('WB-CHALLENGE-TAP-WAKE: sepuluh poin tap/komentar/order menyelesaikan tantangan saat sepi', () => {
  const ch = createMicroChallenges(65_000)
  const ctx = {roomBand: 'quiet' as const, dirtyBowls: 0, freeSeats: 0, realCount: 0, weatherAgeMs: 0, quietDurationMs: 90_000}
  ch.tick(20_000, ctx, false)
  assert.equal(ch.snapshot()?.kind, 'challenge-tap-wake')
  assert.equal(ch.react({kind: 'LIKE', count: 4, username: 'Dewi'}).speechIntent, 'tap-wake_progress')
  assert.equal(ch.react({kind: 'COMMENT', username: 'Eka'}).changed, true)
  assert.equal(ch.react({kind: 'ORDER', username: 'Fajar'}).wonKind, 'challenge-tap-wake')
})

test('WB-CHALLENGE-SULTAN: pergantian pemimpin membuka tantangan dan dua pergantian berikutnya menang', () => {
  const ch = createMicroChallenges(65_000)
  const quiet = {roomBand: 'quiet' as const, dirtyBowls: 0, freeSeats: 0, realCount: 0, weatherAgeMs: 0, quietDurationMs: 0}
  ch.tick(20_000, {...quiet, sultanRivalryReady: false}, false)
  assert.notEqual(ch.snapshot()?.kind, 'challenge-sultan')
  ch.reset()
  ch.tick(20_000, {...quiet, sultanRivalryReady: true}, false)
  assert.equal(ch.snapshot()?.kind, 'challenge-sultan')
  assert.equal(ch.react({kind: 'ORDER', username: 'Ayu'}).changed, false)
  assert.equal(ch.react({kind: 'LEADER_CHANGE', username: 'Budi'}).speechIntent, 'sultan_progress')
  assert.equal(ch.react({kind: 'LEADER_CHANGE', username: 'Ayu'}).wonKind, 'challenge-sultan')
})

test('WB-CHALLENGE-FLASH-MISSION: misi kilat mandiri FYP-Safe terbuka saat normal/quiet dan menang oleh 3 interaksi', () => {
  const ch = createMicroChallenges(65_000)
  const ctx = {roomBand: 'normal' as const, dirtyBowls: 0, freeSeats: 0, realCount: 0, weatherAgeMs: 0, quietDurationMs: 0}
  const open = ch.tick(20_000, ctx, false)
  assert.equal(open.changed, true)
  assert.equal(ch.snapshot()?.kind, 'challenge-flash-mission')
  assert.equal(ch.snapshot()?.goal, 3)
  assert.equal(open.speechIntent, 'flash-mission_open')
  assert.doesNotMatch(open.speech ?? '', /tap dan follow/i, 'teks misi kilat wajib FYP-Safe tanpa engagement-bait eksplisit')
  const p1 = ch.react({kind: 'LIKE', count: 5, username: 'Ayu'})
  assert.equal(p1.changed, true)
  assert.equal(ch.snapshot()?.progress, 1)
  assert.equal(p1.speechIntent, 'flash-mission_progress')
  const p2 = ch.react({kind: 'FOLLOW', username: 'Budi'})
  assert.equal(p2.changed, true)
  assert.equal(ch.snapshot()?.progress, 2)
  const win = ch.react({kind: 'GIFT', username: 'Citra'})
  assert.equal(win.wonKind, 'challenge-flash-mission')
  assert.equal(win.speechIntent, 'flash-mission_won')
  assert.equal(ch.snapshot()?.status, 'won')
})

test('WB-DRAMA-ANTIREPEAT: Drama V5 tidak mengulang jenis yang sama dua kali berturut-turut', () => {
  const events = createRandomEvents(60_000, () => 0.99)
  events.tick(60_000, false, 0)
  const first = events.snapshot()?.kind
  assert.ok(first)
  events.tick(30_000, false, 0)
  events.tick(4_000, false, 0)
  events.tick(60_000, false, 0)
  const second = events.snapshot()?.kind
  assert.ok(second)
  assert.notEqual(second, first, `drama kedua (${second}) tidak boleh sama dengan drama pertama (${first})`)
})
