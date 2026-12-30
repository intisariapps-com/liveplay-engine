import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {restaurant, SEAT_COUNT} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import {tables} from '../apps/renderer/layout.ts'
import {createTableFurniture, createTableStacks} from '../apps/renderer/tables.ts'

test('P0.3 Warung Bakso mendukung 6 kursi (2 meja panjang x 3) secara serentak tanpa tabrakan', () => {
  assert.equal(SEAT_COUNT, 6)
  assert.equal(tables.length, 6)
  const game = restaurant({...defaults, maxBowls: 0, autoCleanSec: 0, queueS08: true})
  for (let i = 1; i <= 7; i++) {
    assert.equal(game.onEvent({
      id: `p03-${i}`, source: 'simulator', timestamp: i,
      user: {id: `u${i}`, username: `Tamu${i}`},
      type: 'COMMENT', data: {message: 'bakso'}
    }), 'accepted')
  }
  for (let t = 0; t < 25; t++) game.tick?.(1000)
  const snap = game.snapshot()
  assert.equal(snap.tables.length, 6)
  const seated = snap.customers.filter(c => c.seat !== null)
  assert.equal(seated.length, 6, '6 pelanggan harus duduk serentak di 2 meja panjang')
  assert.equal(new Set(seated.map(c => c.seat)).size, 6, 'setiap pelanggan punya slot kursi unik 0..5')
})

test('P0.3 createTableFurniture merender 2 meja panjang 3D dan createTableStacks merender 6 tumpukan mangkuk', () => {
  const scene1 = new T.Scene()
  createTableFurniture(scene1)
  assert.equal(scene1.children.length, 2, 'harus ada 2 unit meja panjang 3D (kiri & kanan)')
  const scene2 = new T.Scene()
  createTableStacks(scene2, {} as HTMLElement)
  assert.equal(scene2.children.length, 6, 'harus ada 6 slot tumpukan mangkuk independen')
})
