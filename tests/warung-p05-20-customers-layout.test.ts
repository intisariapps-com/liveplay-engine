import assert from 'node:assert/strict'
import test from 'node:test'
import {DatabaseSync} from 'node:sqlite'
import {restaurant, SEAT_COUNT} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import {createViewerStore} from '../games/warung-bakso/viewer-store.ts'
import {leaveTarget, longTableCenters, position, projectSeat, seatFacing, tables} from '../apps/renderer-warung-bakso/layout.ts'
import {formatQueueCardRows} from '../apps/renderer-warung-bakso/hud.ts'

test('P0.5 12 kursi kanan-kiri pada 2 meja panjang berada di luar daun meja dan memiliki hadap kursi valid', () => {
  assert.equal(SEAT_COUNT, 12)
  assert.equal(tables.length, 12)
  assert.equal(longTableCenters.length, 2)
  const uniqueSeats = new Set<string>()
  for (let i = 0; i < 12; i++) {
    const [sx, sz] = projectSeat(i)
    const tableCenterX = tables[i][0] < 0 ? longTableCenters[0][0] : longTableCenters[1][0]
    assert.ok(Math.abs(sx - tableCenterX) >= 0.75, `kursi ${i} (${sx},${sz}) harus di luar daun meja centerX=${tableCenterX}`)
    uniqueSeats.add(`${sx.toFixed(2)},${sz.toFixed(2)}`)
    const rot = seatFacing(i)
    assert.ok(Number.isFinite(rot) && Math.abs(rot) > 0.2, `seatFacing(${i}) harus menghadap ke meja`)
  }
  assert.equal(uniqueSeats.size, 12)
})

test('P0.5 20 pelanggan aktif: 12 duduk serentak + 8 antre memanjang kiri->kanan tanpa tumpang tindih & jalur keluar terpisah', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const viewerStore = createViewerStore(db)
    for (let k = 1; k <= 4; k++) {
      viewerStore.record('warung-bakso', {
        id: `hist-${k}`, source: 'simulator', timestamp: k,
        user: {id: 'u1', username: 'PelangganSetia'},
        type: 'COMMENT', data: {message: 'bakso'}
      }, 's0', 'accepted', true)
    }
    const game = restaurant({...defaults, maxBowls: 0, autoCleanSec: 0, queueS08: true, eatDurationSec: 240}, undefined, undefined, 'simulator', undefined, viewerStore)
    for (let i = 1; i <= 20; i++) {
      assert.equal(game.onEvent({
        id: `c20-${i}`, source: 'simulator', timestamp: i,
        user: {id: `u${i}`, username: i === 1 ? 'PelangganSetia' : `Tamu${i}`},
        type: 'COMMENT', data: {message: 'bakso'}
      }), 'accepted')
    }
    for (let t = 0; t < 340; t++) game.tick?.(500)
    const snap = game.snapshot()
    const seated = snap.customers.filter(c => c.seat !== null)
    const waiting = snap.customers.filter(c => c.seat === null)
    assert.equal(seated.length, 12, '12 pelanggan duduk di kanan-kiri 2 meja panjang')
    assert.equal(waiting.length, 8, '8 pelanggan sisanya antre rapi')
    const u1 = snap.customers.find(c => c.id === 'u1')
    assert.ok((u1?.lifetimeOrders ?? 0) >= 4, 'riwayat beli SQLite harus terhidrasi ke snapshot customer')

    // Cek 8 titik antrean unik & memanjang dari kanan ke kiri (x menurun saat index naik)
    const qPoints = Array.from({length: 8}, (_, idx) => position('WAITING', null, idx))
    assert.equal(new Set(qPoints.map(p => `${p[0].toFixed(2)},${p[1].toFixed(2)}`)).size, 8)
    assert.ok(qPoints[7][0] < qPoints[0][0], 'antrean harus memanjang keluar ke arah kiri')

    // Cek jalur keluar 12 kursi tidak menumpuk di 1 titik
    const exits = new Set(Array.from({length: 12}, (_, i) => leaveTarget(i).map(v => v.toFixed(1)).join(',')))
    assert.ok(exits.size >= 8, 'jalur keluar antar kursi harus terpisah anti-tumpuk')

    // Cek format daftar antrean kiri berbasis SQLite
    const rows = formatQueueCardRows(snap.customers)
    assert.ok(rows.length >= 1 && rows.length <= 5)
    assert.match(rows[0].badge, /Baru|\d+×/i)
  } finally {
    db.close()
  }
})
