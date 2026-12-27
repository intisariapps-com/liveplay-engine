import assert from 'node:assert/strict'
import test from 'node:test'
import {createClimberQueue} from '../games/panjat-pinang/queue.ts'
import {PANJAT_PINANG_V3_CONFIG} from '../games/panjat-pinang/config.ts'

test('Panjat V3 Fase 2: Bounded Queue maks 8 slot (2 VIP + 6 Reguler) & prioritas Gift Tier 1 > Follow/Share > PINANG', () => {
  const q = createClimberQueue()
  assert.equal(PANJAT_PINANG_V3_CONFIG.queue.maxActiveSlots, 8)
  assert.equal(PANJAT_PINANG_V3_CONFIG.queue.maxWaitingPool, 25)

  // 2 pendaftar PINANG biasa
  assert.equal(q.enqueue({id: 'p1', username: 'Pinang1'}, {source: 'pinang'}).status, 'queued')
  assert.equal(q.enqueue({id: 'p2', username: 'Pinang2'}, {source: 'pinang'}).status, 'queued')

  // Follow & Share (Fast-Track Reguler) mendahului PINANG + bawa bonus stamina / shield
  const fol = q.enqueue({id: 'f1', username: 'Follow1'}, {source: 'fast-track', staminaBonusPct: 15})
  assert.equal(fol.status, 'queued')
  assert.equal(fol.climber?.chalkBonusPct, 15)

  const shr = q.enqueue({id: 's1', username: 'Share1'}, {source: 'fast-track', shieldSec: 2})
  assert.equal(shr.status, 'queued')
  assert.equal(shr.climber?.shieldSec, 2)

  // Gift Tier 1 (1-9 koin) mendahului Follow/Share & PINANG
  const t1 = q.enqueue({id: 'g1', username: 'Tier1A'}, {source: 'gift', coins: 5})
  assert.equal(t1.status, 'queued')

  // Gift Tier 2-4 (>=10 koin) VIP Salip ke #1 (shield 4 dtk)
  const v1 = q.enqueue({id: 'v1', username: 'VipParfum'}, {source: 'vip', coins: 20})
  assert.equal(v1.status, 'vip-queued')
  assert.equal(v1.climber?.shieldSec, 4)

  // VIP koin lebih tinggi langsung salip di depan VIP sebelumnya
  const v2 = q.enqueue({id: 'v2', username: 'VipSultan'}, {source: 'vip', coins: 500})
  assert.equal(v2.status, 'vip-queued')

  assert.deepEqual(
    q.list().map(c => c.username),
    ['VipSultan', 'VipParfum', 'Tier1A', 'Follow1', 'Share1', 'Pinang1', 'Pinang2']
  )
  assert.equal(q.meta().activeCount, 7)
  assert.equal(q.meta().poolCount, 0)
})

test('Panjat V3 Fase 2: Aturan Penuh 8/8 — Waiting Pool, VIP geser gratis ke Pool & anti-gusur peserta berbayar', () => {
  const q = createClimberQueue()

  // Isi 8 slot penuh: 4 peserta berbayar (Tier 1) + 4 peserta gratis (PINANG)
  for (let i = 1; i <= 4; i++) {
    assert.equal(q.enqueue({id: `g${i}`, username: `Bayar${i}`}, {source: 'gift', coins: 1}).status, 'queued')
  }
  for (let i = 1; i <= 4; i++) {
    assert.equal(q.enqueue({id: `p${i}`, username: `Gratis${i}`}, {source: 'pinang'}).status, 'queued')
  }
  assert.equal(q.meta().activeCount, 8)
  assert.equal(q.meta().poolCount, 0)

  // Pendaftar PINANG baru saat 8/8 -> masuk Waiting Pool
  const p5 = q.enqueue({id: 'p5', username: 'Gratis5'}, {source: 'pinang'})
  assert.equal(p5.status, 'pooled')
  assert.equal(q.meta().poolCount, 1)

  // Follow saat 8/8 -> masuk puncak Waiting Pool (di atas Gratis5)
  const f1 = q.enqueue({id: 'f1', username: 'FollowPool'}, {source: 'fast-track', staminaBonusPct: 15})
  assert.equal(f1.status, 'pooled')

  // Gift Tier 1 saat 8/8 -> masuk Prioritas #1 Waiting Pool (di atas FollowPool)
  const g5 = q.enqueue({id: 'g5', username: 'Tier1Pool'}, {source: 'gift', coins: 5})
  assert.equal(g5.status, 'pooled')
  assert.deepEqual(q.poolList().map(c => c.username), ['Tier1Pool', 'FollowPool', 'Gratis5'])

  // VIP (>=10 koin) saat 8/8 -> Salip ke Slot #1, geser Gratis4 (gratis terbawah) ke Waiting Pool!
  const vip1 = q.enqueue({id: 'v1', username: 'Sultan1'}, {source: 'vip', coins: 30})
  assert.equal(vip1.status, 'vip-queued')
  assert.equal(q.meta().activeCount, 8)
  assert.equal(q.list()[0].username, 'Sultan1')
  assert.ok(!q.list().some(c => c.username === 'Gratis4'), 'Gratis4 tergeser dari antrian aktif ke Pool')
  assert.ok(q.poolList().some(c => c.username === 'Gratis4'), 'Gratis4 aman di Waiting Pool')

  // Dobel di dalam antrian aktif -> tidak menggandakan slot, malah menambah stamina/kapur
  const dup = q.enqueue({id: 'g1', username: 'Bayar1'}, {source: 'gift', coins: 5})
  assert.equal(dup.status, 'chalk-boost')
  assert.equal(q.meta().activeCount, 8)

  // popNext() otomatis mempromosikan puncak Waiting Pool (Tier1Pool) ke antrian aktif!
  assert.equal(q.popNext(false)?.username, 'Sultan1')
  assert.equal(q.meta().activeCount, 8)
  assert.ok(q.list().some(c => c.username === 'Tier1Pool'))

  // Uji anti-gusur peserta berbayar: buat antrian baru penuh 8/8 SEMUA berbayar koin
  const qPaid = createClimberQueue()
  for (let i = 1; i <= 8; i++) {
    qPaid.enqueue({id: `paid${i}`, username: `Paid${i}`}, {source: 'gift', coins: 2})
  }
  const vipFull = qPaid.enqueue({id: 'vx', username: 'VipAntre'}, {source: 'vip', coins: 100})
  assert.equal(vipFull.status, 'pooled', 'peserta berbayar koin tidak boleh tergusur; VIP antre di puncak Pool')
  assert.equal(qPaid.meta().activeCount, 8)
  assert.equal(qPaid.poolList()[0].username, 'VipAntre')
  // Begitu 1 slot selesai, VipAntre langsung naik ke Slot #1!
  qPaid.popNext(false)
  assert.equal(qPaid.list()[0].username, 'VipAntre')
})
