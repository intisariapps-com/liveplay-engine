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

  // 5 pelanggan sekaligus agar 4 duduk dan u5 mengantre di RECEIVING
  for (let i = 1; i <= 5; i++) {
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

  // Tepat 8 detik makan: muncul 1 teguran karena masih ada yang mengantre
  session.tick(100)
  assert.ok(session.snapshot().state!.reminder?.text.includes('Budi'))

  // Komentar non-keluar & keluar dari pemain lain diabaikan
  assert.equal(session.dispatch(comment('c-no1', 'u1', 'Budi', 'jangan keluar', 7), sid), 'ignored')
  assert.equal(session.dispatch(comment('c-no2', 'u5', 'P5', 'keluar', 8), sid), 'ignored')
  assert.equal(session.snapshot().state!.customers.find(c => c.id === 'u1')?.phase, 'EATING')

  // Pause membekukan jam makan
  session.pause()
  assert.equal(session.tick(5000), false)
  assert.equal(session.snapshot().state!.customers.find(c => c.id === 'u1')?.phase, 'EATING')
  session.resume()

  // Budi mengetik "  KELUAR " -> langsung LEAVING, kursi bebas, skor 1, reminder dibatalkan
  assert.equal(session.dispatch(comment('c-out', 'u1', 'Budi', '  KELUAR ', 9), sid), 'accepted')
  const afterOut = session.snapshot().state!
  assert.equal(afterOut.customers.find(c => c.id === 'u1')?.phase, 'LEAVING')
  assert.equal(afterOut.customers.find(c => c.id === 'u1')?.seat, null)
  assert.equal(afterOut.reminder ?? null, null)
  assert.equal(afterOut.scores.find(s => s.id === 'u1')?.points, 1)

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
