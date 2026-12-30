import assert from 'node:assert/strict'
import test from 'node:test'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults, isLiveRules, isPreset} from '../games/warung-bakso/preset.ts'

function comment(id: string, userId: string, username: string, message: string, ts = 1) {
  return {id, source: 'simulator' as const, timestamp: ts, user: {id: userId, username}, type: 'COMMENT' as const, data: {message}}
}

test('D1 preset queueS08 mati bawaan dan valid di preset serta live rules', () => {
  assert.equal(defaults.queueS08, false)
  assert.equal(isPreset({...defaults, queueS08: true}), true)
  assert.equal(isPreset({...defaults, queueS08: 'yes'}), false)
  assert.equal(isLiveRules({cooldown: 0, queueS08: true}), true)
  assert.equal(isLiveRules({cooldown: 0, queueS08: 1}), false)
})

test('D1/D6 A01–A02: 30 pesanan FIFO diterima, ke-31 full, empat bangku terisi tanpa tabrakan', () => {
  const game = restaurant({...defaults, maxBowls: 0, autoCleanSec: 0, queueS08: true})
  for (let i = 1; i <= 30; i++) {
    assert.equal(game.onEvent(comment(`m${i}`, `u${i}`, `P${i}`, 'bakso', i)), 'accepted')
  }
  assert.equal(game.onEvent(comment('m31', 'u31', 'P31', 'bakso', 31)), 'full')
  assert.equal(game.snapshot().customers.length, 30)

  // Majukan hingga 4 pemain duduk & pemain ke-5 menunggu di RECEIVING
  for (let s = 0; s < 17; s++) game.tick!(1000)
  const snap = game.snapshot()
  const eating = snap.customers.filter(c => c.phase === 'EATING')
  assert.equal(eating.length, 4)
  assert.deepEqual(eating.map(c => c.seat).sort(), [0, 1, 2, 3])
  assert.equal(snap.customers.filter(c => c.phase === 'RECEIVING').length, 1)
})

test('D3/D6 A03: jam makan 8d teguran (saat ada antrean), perintah keluar, dan 15d keluar otomatis', () => {
  const session = createSession({
    gameId: 'warung-bakso',
    create: () => restaurant({...defaults, maxBowls: 0, autoCleanSec: 0, queueS08: true})
  })
  session.start()
  const sid = session.snapshot().sessionId

  // 7 pelanggan sekaligus agar 6 duduk dan u7 mengantre di RECEIVING
  for (let i = 1; i <= 7; i++) {
    assert.equal(session.dispatch(comment(`c${i}`, `u${i}`, i === 1 ? 'Budi' : `P${i}`, 'bakso', i), sid), 'accepted')
  }

  // Perintah keluar sebelum duduk diabaikan tanpa menghapus pesanan
  assert.equal(session.dispatch(comment('c-early', 'u1', 'Budi', 'keluar', 6), sid), 'ignored')

  // Majukan sampai Budi masuk EATING (8s)
  for (let i = 0; i < 8; i++) session.tick(1000)
  assert.equal(session.snapshot().state!.customers.find(c => c.id === 'u1')?.phase, 'EATING')

  // Tepat sebelum 8 detik makan (7.9 detik): belum ada reminder
  for (let i = 0; i < 7; i++) session.tick(1000)
  session.tick(900)
  assert.equal(session.snapshot().state!.reminder ?? null, null)

  // Tepat 8 detik makan setelah semua 6 kursi terisi: muncul 1 teguran karena masih ada u7 mengantre
  session.tick(100)
  for (let i = 0; i < 6 && !session.snapshot().state!.reminder; i++) session.tick(1000)
  assert.ok(session.snapshot().state!.reminder?.text.includes('Budi'))

  // Komentar non-keluar & keluar dari pemain lain diabaikan
  assert.equal(session.dispatch(comment('c-no1', 'u1', 'Budi', 'jangan keluar', 7), sid), 'ignored')
  assert.equal(session.dispatch(comment('c-no2', 'u7', 'P7', 'keluar', 8), sid), 'ignored')
  assert.equal(session.snapshot().state!.customers.find(c => c.id === 'u1')?.phase, 'EATING')

  // Pause membekukan jam makan
  session.pause()
  assert.equal(session.tick(5000), false)
  assert.equal(session.snapshot().state!.customers.find(c => c.id === 'u1')?.phase, 'EATING')
  session.resume()

  // Budi mengetik "  KELUAR " tanpa BAYAR -> Modul 8 DINE_AND_DASH (3.5d) lalu LEAVING, kursi bebas, skor 1, reminder dibatalkan
  assert.equal(session.dispatch(comment('c-out', 'u1', 'Budi', '  KELUAR ', 9), sid), 'accepted')
  const afterOut = session.snapshot().state!
  assert.equal(afterOut.customers.find(c => c.id === 'u1')?.phase, 'DINE_AND_DASH')
  assert.equal(afterOut.customers.find(c => c.id === 'u1')?.seat, null)
  assert.equal(afterOut.reminder ?? null, null)
  assert.equal(afterOut.scores.find(s => s.id === 'u1')?.points, 1)
  for (let i = 0; i < 4; i++) session.tick(1000)
  assert.equal(session.snapshot().state!.customers.find(c => c.id === 'u1')?.phase, 'LEAVING')

  // Uji keluar otomatis 15 detik tanpa antrean (tidak memunculkan reminder)
  const solo = createSession({
    gameId: 'warung-bakso',
    create: () => restaurant({...defaults, maxBowls: 0, autoCleanSec: 0, queueS08: true})
  })
  solo.start()
  const soloSid = solo.snapshot().sessionId
  assert.equal(solo.dispatch(comment('s1', 'u9', 'Solo', 'bakso', 1), soloSid), 'accepted')
  for (let i = 0; i < 8; i++) solo.tick(1000)
  assert.equal(solo.snapshot().state!.customers.find(c => c.id === 'u9')?.phase, 'EATING')
  for (let i = 0; i < 14; i++) solo.tick(1000)
  assert.equal(solo.snapshot().state!.reminder ?? null, null)
  assert.equal(solo.snapshot().state!.customers.find(c => c.id === 'u9')?.phase, 'EATING')
  solo.tick(1000)
  assert.equal(solo.snapshot().state!.customers.find(c => c.id === 'u9')?.phase, 'LEAVING')
  assert.equal(solo.snapshot().state!.scores.find(s => s.id === 'u9')?.points, 1)
})

test('D3/S08 teguran 8d tidak muncul bila masih ada kursi lain kosong atau hanya NPC, dan tidak menegur semua meja untuk 1 pengantre', () => {
  // 1. Kursi lain masih kosong (Meja 1..3 kosong) meski ada penonton baru sedang mengantre di loket
  const spare = restaurant({...defaults, maxBowls: 0, autoCleanSec: 0, queueS08: true})
  assert.equal(spare.onEvent(comment('a1', 'u1', 'Budi', 'bakso', 1)), 'accepted')
  for (let i = 0; i < 8; i++) spare.tick!(1000)
  assert.equal(spare.snapshot().customers.find(c => c.id === 'u1')?.phase, 'EATING')

  // Menjelang detik ke-8 Budi makan, Rina baru datang memesan (masih ada 3 kursi kosong!)
  for (let i = 0; i < 6; i++) spare.tick!(1000)
  assert.equal(spare.onEvent(comment('a2', 'u2', 'Rina', 'bakso', 2)), 'accepted')
  for (let i = 0; i < 4; i++) spare.tick!(1000) // Budi sudah makan 10 detik (> 8 detik)
  assert.equal(spare.snapshot().reminder ?? null, null)

  // 2. NPC aktif mengisi meja lain & antrean -> penonton nyata tidak ditegur karena kursi lain hanya diisi NPC sementara
  const withNpc = restaurant({...defaults, maxBowls: 0, autoCleanSec: 0, npc: true, npcCount: 4, queueS08: true})
  for (let i = 0; i < 8; i++) withNpc.tick!(1000)
  assert.equal(withNpc.onEvent(comment('n1', 'u1', 'Andi', 'bakso', 1)), 'accepted')
  for (let i = 0; i < 16; i++) {
    withNpc.tick!(1000)
    assert.equal(withNpc.snapshot().reminder ?? null, null)
  }

  // 3. Enam kursi penuh penonton nyata + hanya 1 pengantre (u7): hanya u1 yang ditegur, u2..u6 TIDAK ikut ditegur semuanya
  const full6 = restaurant({...defaults, maxBowls: 0, autoCleanSec: 0, queueS08: true})
  for (let i = 1; i <= 7; i++) {
    assert.equal(full6.onEvent(comment(`f${i}`, `u${i}`, `Pemain${i}`, 'bakso', i)), 'accepted')
  }
  const warnedIds = new Set<string>()
  for (let s = 1; s <= 22; s++) {
    full6.tick!(1000)
    const rem = full6.snapshot().reminder
    if (rem) warnedIds.add(rem.id)
  }
  // Hanya Pemain1 (pemakan terlama) yang ditegur untuk 1 pengantre u7; Pemain2..6 yang juga lewat 8d tidak ikut ditegur
  assert.deepEqual([...warnedIds], ['u1'])

  // 4. Jika saat u1 sedang ditegur, pemain meja sebelah (u2) keluar lebih dulu sehingga ada kursi kosong -> banner teguran langsung hilang
  const quickFree = restaurant({...defaults, maxBowls: 0, autoCleanSec: 0, queueS08: true})
  for (let i = 1; i <= 7; i++) {
    assert.equal(quickFree.onEvent(comment(`q${i}`, `u${i}`, `User${i}`, 'bakso', i)), 'accepted')
  }
  for (let s = 1; s <= 22 && !quickFree.snapshot().reminder; s++) quickFree.tick!(1000)
  assert.equal(quickFree.snapshot().reminder?.id, 'u1')
  assert.equal(quickFree.onEvent(comment('q-out', 'u2', 'User2', 'keluar', 10)), 'accepted')
  quickFree.tick!(100)
  assert.equal(quickFree.snapshot().reminder ?? null, null)
})
