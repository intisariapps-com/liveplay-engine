import assert from 'node:assert/strict'
import test from 'node:test'
import {resolveBoardMessage, resolveLedText} from '../apps/renderer-warung-bakso/board.ts'
import type {Snapshot} from '../packages/client/index.ts'

function snap(extra: Partial<NonNullable<Snapshot['state']>> = {}): Snapshot {
  return {
    version: 1,
    gameId: 'warung-bakso',
    sessionId: 's1',
    seq: 1,
    status: 'running',
    state: {
      customers: [],
      scores: [],
      effects: {steam: 0, lamp: 0, rain: 0},
      ...extra
    }
  }
}

test('Phase 3 resolveLedText menampilkan status idle, gift aktif, teguran, dan meja penuh secara dinamis', () => {
  const idle = resolveLedText(snap(), false)
  assert.match(idle.text, /WARUNG BAKSO NUSANTARA/)
  assert.ok(idle.accent.startsWith('#'))

  const gift = resolveLedText(
    snap({
      giftScene: {eventId: 'g1', key: 'antigrav', kind: 'party'},
      thanks: {kind: 'GIFT', username: 'Sari', giftName: 'Anti-Gravitasi', count: 1}
    }),
    false
  )
  assert.equal(gift.text, '★ @SARI · ANTI-GRAVITASI ★')

  const thanksGift = resolveLedText(
    snap({
      thanks: {kind: 'GIFT', username: 'Bima', giftName: 'Galaxy', count: 1}
    }),
    false
  )
  assert.equal(thanksGift.text, '★ @BIMA · GALAXY ★')

  const spilled = resolveLedText(
    snap({
      tables: [{bowls: 3, spilled: true}, {bowls: 0, spilled: false}, {bowls: 0, spilled: false}, {bowls: 0, spilled: false}]
    }),
    false
  )
  assert.match(spilled.text, /MEJA PENUH/)

  const warn = resolveLedText(
    snap({
      reminder: {id: 'u1', username: 'Raka', text: 'Raka, yuk selesaikan'}
    }),
    false
  )
  assert.match(warn.text, /RAKA/)

  // Identitas papan utama tetap WARUNG BAKSO NUSANTARA
  assert.deepEqual(resolveBoardMessage(snap(), false), {
    tone: 'normal',
    title: 'WARUNG BAKSO',
    sub: 'NUSANTARA'
  })
})
