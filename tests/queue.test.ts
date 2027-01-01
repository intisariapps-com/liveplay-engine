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

  // Majukan hingga 12 pemain duduk di 2 meja panjang & pemain ke-13 menunggu di RECEIVING
  for (let s = 0; s < 36; s++) game.tick!(500)
  const snap = game.snapshot()
  const seated = snap.customers.filter(c => c.seat !== null)
  assert.equal(seated.length, 12)
  assert.equal(new Set(seated.map(c => c.seat)).size, 12)
  assert.equal(snap.customers.filter(c => c.phase === 'RECEIVING'||c.phase==='ORDERING').length, 1)
  const waiting=snap.customers.find(c=>c.phase==='RECEIVING'||c.phase==='ORDERING')
  assert.notEqual(snap.servingShot?.customerId,waiting?.id,'pelanggan yang masih tertahan di counter belum boleh mendapat shot sajian')
})

test('D3/D6 A03: jam makan 8d teguran (saat ada antrean), perintah keluar, dan 15d keluar otomatis', () => {
  const session = createSession({
    gameId: 'warung-bakso',
    create: () => restaurant({...defaults, maxBowls: 0, autoCleanSec: 0, queueS08: true, eatDurationSec:30})
  })
  session.start()
  const sid = session.snapshot().sessionId

  // 13 pelanggan sekaligus agar 12 duduk dan u13 mengantre di RECEIVING
  for (let i = 1; i <= 13; i++) {
    assert.equal(session.dispatch(comment(`c${i}`, `u${i}`, i === 1 ? 'Budi' : `P${i}`, 'bakso', i), sid), 'accepted')
  }

  // Perintah keluar sebelum duduk diabaikan tanpa menghapus pesanan
  assert.equal(session.dispatch(comment('c-early', 'u1', 'Budi', 'keluar', 6), sid), 'ignored')

  // Majukan sampai Budi masuk EATING (500ms tick agar rushMult melayani semua 12 kursi tepat waktu)
  for (let i = 0; i < 16 && session.snapshot().state!.customers.find(c => c.id === 'u1')?.phase !== 'EATING'; i++) session.tick(500)
  assert.equal(session.snapshot().state!.customers.find(c => c.id === 'u1')?.phase, 'EATING')

  // Tepat sebelum 8 detik makan: belum ada reminder
  for (let i = 0; i < 15; i++) session.tick(500)
  assert.equal(session.snapshot().state!.reminder ?? null, null)

  // Setelah >= 8 detik makan & semua 12 kursi terisi: muncul 1 teguran karena masih ada u13 mengantre
  for (let i = 0; i < 40 && !session.snapshot().state!.reminder; i++) session.tick(500)
  assert.ok(session.snapshot().state!.reminder?.text.includes('Budi'))

  // Komentar non-keluar & keluar dari pemain lain diabaikan
  assert.equal(session.dispatch(comment('c-no1', 'u1', 'Budi', 'jangan keluar', 7), sid), 'ignored')
  assert.equal(session.dispatch(comment('c-no2', 'u13', 'P13', 'keluar', 8), sid), 'ignored')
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
  solo.tick(1000)
  solo.tick(1000)
  assert.equal(solo.snapshot().state!.customers.find(c => c.id === 'u9')?.phase, 'LEAVING', 'pelanggan tetap terlihat hingga animasi mencapai tepi')
  solo.tick(1000)
  assert.equal(solo.snapshot().state!.customers.find(c => c.id === 'u9'), undefined)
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

  // 3. Dua belas kursi penuh penonton nyata + hanya 1 pengantre (u13): hanya u1 yang ditegur, u2..u12 TIDAK ikut ditegur semuanya
  const full12 = restaurant({...defaults, maxBowls: 0, autoCleanSec: 0, queueS08: true, eatDurationSec:30})
  for (let i = 1; i <= 13; i++) {
    assert.equal(full12.onEvent(comment(`f${i}`, `u${i}`, `Pemain${i}`, 'bakso', i)), 'accepted')
  }
  const warnedIds = new Set<string>()
  for (let s = 1; s <= 60; s++) {
    full12.tick!(500)
    const rem = full12.snapshot().reminder
    if (rem) warnedIds.add(rem.id)
  }
  assert.deepEqual([...warnedIds], ['reminder-1'])

  // 4. Jika saat u1 sedang ditegur, pemain meja sebelah (u2) keluar lebih dulu sehingga ada kursi kosong -> banner teguran langsung hilang
  const quickFree = restaurant({...defaults, maxBowls: 0, autoCleanSec: 0, queueS08: true, eatDurationSec:30})
  for (let i = 1; i <= 13; i++) {
    assert.equal(quickFree.onEvent(comment(`q${i}`, `u${i}`, `User${i}`, 'bakso', i)), 'accepted')
  }
  for (let s = 1; s <= 60 && !quickFree.snapshot().reminder; s++) quickFree.tick!(500)
  assert.equal(quickFree.snapshot().reminder?.customerId, 'u1')
  assert.equal(quickFree.onEvent(comment('q-out', 'u2', 'User2', 'keluar', 10)), 'accepted')
  quickFree.tick!(100)
  assert.equal(quickFree.snapshot().reminder ?? null, null)
})
