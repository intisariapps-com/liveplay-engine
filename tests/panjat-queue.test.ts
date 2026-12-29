import assert from 'node:assert/strict'
import test from 'node:test'
import {createClimberQueue, createGiftBuffer} from '../games/panjat-pinang/queue.ts'

test('v0.1.0-beta ClimberQueue: Rose 1k reguler anti-dobel jadi +10% kapur, VIP Parfum 20k salip ke #1 + shield 3 dtk', () => {
  const q = createClimberQueue()

  // 2 peserta reguler masuk berurutan
  const r1 = q.enqueue({id: 'u1', username: 'Sari'}, {vip: false})
  assert.equal(r1.status, 'queued')
  const r2 = q.enqueue({id: 'u2', username: 'Rian'}, {vip: false})
  assert.equal(r2.status, 'queued')
  assert.deepEqual(q.list().map(c => c.username), ['Sari', 'Rian'])

  // Sari kirim Rose lagi saat sudah antre -> tidak didobel, jadi +10% kapur
  const dup = q.enqueue({id: 'u1', username: 'Sari'}, {vip: false})
  assert.equal(dup.status, 'chalk-boost')
  assert.equal(q.list().length, 2)
  assert.equal(q.list()[0].chalkBonusPct, 10)

  // Dina kirim Parfum VIP 20k -> langsung salip ke Antrian #1 dengan shield 3 dtk
  const vip = q.enqueue({id: 'u3', username: 'Dina'}, {vip: true})
  assert.equal(vip.status, 'vip-queued')
  assert.deepEqual(q.list().map(c => c.username), ['Dina', 'Sari', 'Rian'])
  assert.equal(q.list()[0].vip, true)
  assert.equal(q.list()[0].shieldSec, 3)

  // Rian upgrade ke VIP -> naik tepat di belakang Dina (di depan Sari reguler)
  const up = q.enqueue({id: 'u2', username: 'Rian'}, {vip: true})
  assert.equal(up.status, 'vip-promoted')
  assert.deepEqual(q.list().map(c => c.username), ['Dina', 'Rian', 'Sari'])

  assert.equal(q.popNext(false)?.username, 'Dina')
  assert.equal(q.popNext(false)?.username, 'Rian')
  assert.equal(q.popNext(false)?.username, 'Sari')
  assert.equal(q.popNext(false), null)
})

test('v0.1.0-beta ClimberQueue: fallback komentar NAIK & opsional autoDemo saat antrian gift kosong', () => {
  const q = createClimberQueue()
  q.registerFreeFallback({id: 'f1', username: 'BudiGratis'})
  q.registerFreeFallback({id: 'f2', username: 'LinaGratis'})
  // Tidak menduplikasi user yang sama
  q.registerFreeFallback({id: 'f1', username: 'BudiGratis'})

  assert.equal(q.popNext(false)?.username, 'BudiGratis')
  assert.equal(q.popNext(false)?.username, 'LinaGratis')
  assert.equal(q.popNext(false), null)

  // Jika autoDemo aktif, sediakan peserta demo lokal dengan nama natural Indonesia (PP-NATURAL-BOT)
  const demo = q.popNext(true)
  assert.ok(demo && demo.id.startsWith('demo-') && demo.username.length > 0 && !/^Warga17an/i.test(demo.username))
})

test('v0.1.0-beta GiftBuffer: menampung gift saat penutup dan mengeluarkan berjeda 0.65 dtk saat CLIMBING', () => {
  const buf = createGiftBuffer<{eventId: string; key: string}>()
  buf.push({eventId: 'e1', key: 'donat'})
  buf.push({eventId: 'e2', key: 'corgi'})
  assert.equal(buf.size(), 2)

  // Saat belum CLIMBING, tidak mengeluarkan apa pun
  assert.equal(buf.tick(1000, false), null)
  assert.equal(buf.size(), 2)

  // Saat masuk CLIMBING, item pertama langsung keluar (cooldown 0 -> 650ms)
  assert.deepEqual(buf.tick(100, true), {eventId: 'e1', key: 'donat'})
  assert.equal(buf.size(), 1)

  // Sebelum 650ms, item ke-2 masih ditahan
  assert.equal(buf.tick(400, true), null)
  // Setelah >= 650ms total, item ke-2 keluar
  assert.deepEqual(buf.tick(300, true), {eventId: 'e2', key: 'corgi'})
  assert.equal(buf.size(), 0)

  buf.push({eventId: 'e3', key: 'petir'})
  buf.clear()
  assert.equal(buf.size(), 0)
})
