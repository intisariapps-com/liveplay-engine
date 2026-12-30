import assert from 'node:assert/strict'
import test from 'node:test'
import {parseMenuSlotNumber} from '../packages/game-sdk/index.ts'
import {parseMenuNumber} from '../games/warung-bakso/phrases.ts'
import {parsePanjatMenuNumber} from '../games/panjat-pinang/phrases.ts'

test('P0.1 parseMenuSlotNumber menerima angka 1-6 dan frasa alami serta menolak teks acak', () => {
  assert.equal(parseMenuSlotNumber('1'), 1)
  assert.equal(parseMenuSlotNumber('1.'), 1)
  assert.equal(parseMenuSlotNumber('2)'), 2)
  assert.equal(parseMenuSlotNumber('𝟐'), 2)
  assert.equal(parseMenuSlotNumber('no 1'), 1)
  assert.equal(parseMenuSlotNumber('no. 2'), 2)
  assert.equal(parseMenuSlotNumber('nomor 3'), 3)
  assert.equal(parseMenuSlotNumber('pesan 4'), 4)
  assert.equal(parseMenuSlotNumber('pilih 5 dong'), 5)
  assert.equal(parseMenuSlotNumber('menu 6 bang'), 6)
  assert.equal(parseMenuSlotNumber('#3'), 3)
  assert.equal(parseMenuSlotNumber('mau 2 ya'), 2)

  assert.equal(parseMenuSlotNumber('0'), undefined)
  assert.equal(parseMenuSlotNumber('7'), undefined)
  assert.equal(parseMenuSlotNumber('10'), undefined)
  assert.equal(parseMenuSlotNumber('es teh 1'), undefined)
  assert.equal(parseMenuSlotNumber('halo 123'), undefined)
  assert.equal(parseMenuSlotNumber('bakso 2'), undefined)
})

test('P0.1 warung-bakso & panjat-pinang seragam memakai parseMenuSlotNumber untuk frasa alami', () => {
  assert.deepEqual(parseMenuNumber('1.'), {kind: 'order', variant: undefined})
  assert.deepEqual(parseMenuNumber('pesan 2 bang'), {kind: 'order', variant: 'spicy'})
  assert.deepEqual(parseMenuNumber('no 3'), {kind: 'order', variant: 'jumbo'})
  assert.deepEqual(parseMenuNumber('nomor 5'), {kind: 'clean'})
  assert.deepEqual(parseMenuNumber('pilih 6 dong'), {kind: 'emote', emote: 'dance'})

  assert.equal(parsePanjatMenuNumber('1.'), 'pinang')
  assert.equal(parsePanjatMenuNumber('no 2 bang'), 'naik')
  assert.equal(parsePanjatMenuNumber('nomor 3'), 'licin')
  assert.equal(parsePanjatMenuNumber('pilih 4'), 'kapur')
  assert.equal(parsePanjatMenuNumber('menu 5 dong'), 'joget')
  assert.equal(parsePanjatMenuNumber('𝟔'), 'hujan')
  assert.equal(parsePanjatMenuNumber('7'), undefined)
})
