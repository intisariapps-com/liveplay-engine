import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {formatMenuStatus, formatQueueStatus} from '../apps/renderer/hud.ts'
import type {Snapshot} from '../packages/client/index.ts'

function snap(status: Snapshot['status'], customers: Snapshot['state'] extends undefined ? never : NonNullable<Snapshot['state']>['customers'] = []): Snapshot {
  return {
    version: 1,
    gameId: 'warung-bakso',
    sessionId: 's1',
    seq: 1,
    status,
    state: {
      customers,
      scores: [],
      effects: {steam: 0, lamp: 0, rain: 0}
    }
  }
}

test('S13 formatMenuStatus membedakan running, paused, ready dan putus koneksi', () => {
  assert.equal(formatMenuStatus(snap('running'), true), 'Bakso · ketik BAKSO')
  assert.equal(formatMenuStatus(snap('paused'), true), 'Sesi dijeda')
  assert.equal(formatMenuStatus(snap('ready'), true), 'Menunggu mulai')
  assert.equal(formatMenuStatus(snap('running'), false), 'Koneksi terputus')
})

test('S13 formatQueueStatus menangani 0, 1, 10, 30 pelanggan, nama panjang dan NPC', () => {
  assert.equal(formatQueueStatus(snap('running', []), true), 'Belum ada antrean')
  assert.equal(formatQueueStatus(snap('paused', [
    {source: 'simulator', id: '1', username: 'Ayu', phase: 'WAITING', seat: null}
  ]), true), 'Antrean dijeda (1)')

  // 1 pelanggan menunggu dengan nama panjang
  const longName = 'NamaPenontonYangSangatPanjangSekali'
  const one = formatQueueStatus(snap('running', [
    {source: 'simulator', id: '1', username: longName, phase: 'WAITING', seat: null}
  ]), true)
  assert.ok(one.startsWith('Berikutnya: '))
  assert.ok(one.length <= 36)

  // NPC diberi label tamu
  const npc = formatQueueStatus(snap('running', [
    {source: 'npc', id: 'npc-1', username: 'Tamu Warung', phase: 'SPAWN', seat: null}
  ]), true)
  assert.equal(npc, 'Berikutnya: Tamu (NPC)')

  // 10 dan 30 pelanggan menunggu -> ada +N menunggu
  const ten = Array.from({length: 10}, (_, i) => ({
    source: 'simulator', id: String(i), username: `User${i}`, phase: 'WAITING', seat: null
  }))
  assert.equal(formatQueueStatus(snap('running', ten), true), 'Berikutnya: User0 (+9 menunggu)')

  const thirty = Array.from({length: 30}, (_, i) => ({
    source: 'simulator', id: String(i), username: `P${i}`, phase: i < 4 ? 'EATING' : 'WALK_TO_QUEUE', seat: i < 4 ? i : null
  }))
  assert.equal(formatQueueStatus(snap('running', thirty), true), 'Berikutnya: P4 (+25 menunggu)')
})

test('S13/S08 koordinat CSS HUD berada di zona aman 9:16 tanpa menutupi papan nama, koki, dan chat TikTok', () => {
  const css = readFileSync('apps/renderer/style.css', 'utf8')
  assert.equal(css.includes('#menu-badge'), false)
  assert.match(css, /\.eat-reminder\{[^}]*top:34%/)
  assert.match(css, /#queue-status\{[^}]*bottom:24\.8%/)
  assert.match(css, /\.thanks-banner\{[^}]*bottom:30%/)
  assert.match(css, /#call\{[^}]*bottom:19%/)
})
