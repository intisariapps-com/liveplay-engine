import assert from 'node:assert/strict'
import test from 'node:test'
import {shopTextBounds} from '../apps/renderer-warung-bakso/shop-text-bounds.ts'
import {resolveSpotlight, pickCallHint} from '../apps/renderer-warung-bakso/hud.ts'
import type {Snapshot} from '../packages/client/index.ts'
import {formatServeSpeech} from '../games/warung-bakso/phrases.ts'

test('P13: batas teks mengikuti proyeksi kanopi default dengan tambahan tepat 16px', () => {
  for (const width of [270, 591, 1080]) {
    const bounds = shopTextBounds(width, width * 16 / 9)
    assert.ok(bounds.shopWidth > 0 && bounds.shopWidth < width)
    assert.equal(bounds.maxWidth, Math.min(bounds.shopWidth + 16, width - 24))
    assert.ok(bounds.left >= 12 && bounds.right <= width - 12)
    assert.ok(Math.abs(bounds.right - bounds.left - bounds.maxWidth) < .001)
  }
})

test('P13: banner Like dan CTA ringkas tanpa kehilangan instruksi', () => {
  const snapshot = {version: 1, gameId: 'warung-bakso', sessionId: 'p13', seq: 1, status: 'running', state: {likeParty: true}} as Snapshot
  const card = resolveSpotlight(snapshot)
  assert.equal(card?.title, 'Pesta Like!')
  assert.equal(card?.sub, '500 suka terkumpul')
  assert.match(pickCallHint(5, false), /BAYAR|KELUAR/)
  assert.ok(pickCallHint(5, false).length <= 52)
})

test('P13: naskah sajian tunggal untuk subtitle dan ucapan koki', () => {
  assert.equal(formatServeSpeech('NamaPelangganSangatPanjang', 'spicy', 0), 'Bakso pedas buat NamaPelanggan…, monggo!')
  assert.equal(formatServeSpeech('Budi', 'jumbo', 3), 'Siap Budi, langganan balik lagi!')
})
