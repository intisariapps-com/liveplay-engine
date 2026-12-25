import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {resolveBoardMessage} from '../apps/renderer/board.ts'
import {formatMenuStatus, formatQueueRows, formatRankRows, pickCallHint, pickIdleTip, resolveSpotlight} from '../apps/renderer/hud.ts'
import type {Snapshot} from '../packages/client/index.ts'

function snap(
  status: Snapshot['status'],
  customers: NonNullable<Snapshot['state']>['customers'] = [],
  extra: Partial<NonNullable<Snapshot['state']>> = {}
): Snapshot {
  return {
    version: 1,
    gameId: 'warung-bakso',
    sessionId: 's1',
    seq: 1,
    status,
    state: {
      customers,
      scores: [],
      effects: {steam: 0, lamp: 0, rain: 0},
      ...extra
    }
  }
}

test('S13 formatMenuStatus membedakan running, paused, ready dan putus koneksi', () => {
  assert.equal(formatMenuStatus(snap('running'), true), 'Bakso · ketik BAKSO')
  assert.equal(formatMenuStatus(snap('paused'), true), 'Sesi dijeda')
  assert.equal(formatMenuStatus(snap('ready'), true), 'Menunggu mulai')
  assert.equal(formatMenuStatus(snap('running'), false), 'Koneksi terputus')
})

test('S13 formatQueueRows & formatRankRows mengisi 2 papan berdampingan secara aman', () => {
  assert.deepEqual(formatQueueRows(snap('running', []), true), ['Belum ada antrean.', 'Pesan langsung masuk!'])
  assert.deepEqual(formatRankRows(snap('running', [])), [])

  const ten = Array.from({length: 10}, (_, i) => ({
    source: 'simulator', id: String(i), username: `UserPanjang${i}`, phase: 'WAITING', seat: null
  }))
  const rows = formatQueueRows(snap('running', ten), true)
  assert.equal(rows[0].startsWith('1. UserPanjang0'), true)
  assert.equal(rows.at(-1), '+7 menunggu')

  const ranks = formatRankRows(snap('running', [], {
    scores: [
      {id: 'u1', username: 'Siti', points: 12},
      {id: 'u2', username: 'Budi', points: 5}
    ]
  }))
  assert.deepEqual(ranks, [
    {name: '1. Siti', score: '12 porsi'},
    {name: '2. Budi', score: '5 porsi'}
  ])
})

test('S13/S12/S08 resolveBoardMessage menjaga identitas WARUNG BAKSO sambil mengubah tone warna tema', () => {
  assert.deepEqual(resolveBoardMessage(snap('running'), false), {
    tone: 'normal', title: 'WARUNG BAKSO', sub: 'N U S A N T A R A'
  })
  const bThanks = resolveBoardMessage(snap('running', [], {
    thanks: {kind: 'GIFT', username: 'Bima', giftName: 'Rose', count: 3}
  }), false)
  assert.equal(bThanks.tone, 'thanks')
  assert.equal(bThanks.title, 'WARUNG BAKSO')
  const bWarn = resolveBoardMessage(snap('running', [], {
    reminder: {id: 'u1', username: 'Hanad719', text: 'Hanad719, yuk selesaikan'}
  }), false)
  assert.equal(bWarn.tone, 'warn')
  assert.equal(bWarn.title, 'WARUNG BAKSO')
  const bSpilled = resolveBoardMessage(snap('running', [], {
    tables: [{bowls: 3, spilled: true}, {bowls: 0, spilled: false}, {bowls: 0, spilled: false}, {bowls: 0, spilled: false}]
  }), false)
  assert.equal(bSpilled.tone, 'spilled')
  assert.equal(bSpilled.title, 'WARUNG BAKSO')
})

test('S13 resolveSpotlight menampilkan kartu besar untuk thanks, teguran, dan meja penuh serta null saat normal', () => {
  assert.equal(resolveSpotlight(snap('running'), false), null)
  const gift = resolveSpotlight(snap('running', [], {
    thanks: {kind: 'GIFT', username: 'Bima', giftName: 'Rose', count: 3}
  }), false)
  assert.ok(gift && gift.tone === 'thanks' && gift.title.includes('Bima') && gift.sub.includes('3x Rose'))
  const warn = resolveSpotlight(snap('running', [], {
    reminder: {id: 'u1', username: 'Hanad719', text: 'Hanad719, yuk selesaikan'}
  }), false)
  assert.ok(warn && warn.tone === 'warn' && warn.sub.includes('Hanad719'))
  const spilled = resolveSpotlight(snap('running', [], {
    tables: [{bowls: 3, spilled: true}, {bowls: 0, spilled: false}, {bowls: 0, spilled: false}, {bowls: 0, spilled: false}]
  }), false)
  assert.ok(spilled && spilled.tone === 'spilled')
})

test('S13 Opsi A & B: rotasi petunjuk #call dan tips langit atas saat idle', () => {
  assert.match(pickCallHint(0, false), /BAKSO/)
  assert.match(pickCallHint(6, false), /PEDAS|JUMBO/i)
  assert.match(pickCallHint(12, true), /KELUAR/i)
  const tip0 = pickIdleTip(1)
  assert.ok(tip0 && tip0.tone === 'tip')
  // Detik 6..15 dalam siklus 16 detik -> langit kosong (null)
  assert.equal(pickIdleTip(8), null)
  // Event nyata selalu mengalahkan tips idle
  const giftSpot = resolveSpotlight(snap('running', [], {
    thanks: {kind: 'GIFT', username: 'Bima', giftName: 'Rose', count: 1}
  }), false, 1)
  assert.equal(giftSpot?.tone, 'thanks')
})

test('S13 koordinat CSS 2 papan, Spotlight 2D atas & #call berada di zona aman 9:16', () => {
  const css = readFileSync('apps/renderer/style.css', 'utf8')
  assert.match(css, /\.spotlight\{[^}]*top:5\.5%/)
  assert.match(css, /\.boards\{[^}]*bottom:24\.4%/)
  assert.match(css, /#call\{[^}]*bottom:18\.8%/)
  assert.equal(css.includes('#menu-badge'), false)
})
