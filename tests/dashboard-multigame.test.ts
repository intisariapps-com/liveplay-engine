import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {V3_GIFTS} from '../games/warung-bakso/gifts.ts'
import {resolveGameWorkspaceKind, buildGameMenuEntries} from '../apps/dashboard/games/registry-meta.ts'
import {createGiftSequenceRunner, type GiftSequenceProgress} from '../apps/dashboard/components/gift-sequence.ts'
import {pickRandomGift} from '../apps/dashboard/simulator.ts'

test('Dashboard multi-game registry memetakan warung-bakso ke workspace khusus dan game lain ke slot kosong', () => {
  assert.equal(resolveGameWorkspaceKind('warung-bakso'), 'warung-bakso')
  assert.equal(resolveGameWorkspaceKind('game-baru'), 'empty')
  assert.equal(resolveGameWorkspaceKind('slot-kosong'), 'empty')

  const entries = buildGameMenuEntries([{gameId: 'warung-bakso', title: 'Warung Bakso Nusantara'}])
  assert.equal(entries.length, 2)
  assert.equal(entries[0].gameId, 'warung-bakso')
  assert.equal(entries[0].kind, 'warung-bakso')
  assert.equal(entries[1].kind, 'empty')
})

test('createGiftSequenceRunner mengirim seluruh 13 gift secara berurutan tanpa duplikasi dan berhenti aman saat stop()', async () => {
  const sent: string[] = []
  const updates: GiftSequenceProgress[] = []

  const runner = createGiftSequenceRunner({
    items: V3_GIFTS.map(g => ({key: g.key, label: g.label})),
    intervalMs: 5,
    onSend: async item => {
      sent.push(item.key)
    },
    onProgress: state => {
      updates.push({...state})
    }
  })

  await runner.start()
  assert.equal(sent.length, 13, 'harus mengirim seluruh 13 gift secara berurutan')
  assert.deepEqual(sent, V3_GIFTS.map(g => g.key), 'urutan harus persis sama dengan katalog V3_GIFTS')
  assert.equal(runner.isRunning(), false)
  assert.equal(updates.at(-1)?.running, false)

  // Penghentian di tengah jalan (stop) harus segera membatalkan sisa antrean
  const partial: string[] = []
  const runner2 = createGiftSequenceRunner({
    items: V3_GIFTS.map(g => ({key: g.key, label: g.label})),
    intervalMs: 40,
    onSend: async item => {
      partial.push(item.key)
      if (partial.length === 2) runner2.stop()
    },
    onProgress: () => {}
  })
  await runner2.start()
  assert.equal(partial.length, 2, 'stop() harus menghentikan urutan setelah item ke-2')
  assert.equal(runner2.isRunning(), false)
})


test('pickRandomGift mengembalikan salah satu dari 13 V3_GIFTS dan menghindari duplikasi beruntun', () => {
  const validKeys = new Set<string>(V3_GIFTS.map(g => g.key))
  let prev = 'rose'
  for (let i = 0; i < 30; i++) {
    const next = pickRandomGift(prev)
    assert.ok(validKeys.has(next), `gift acak harus valid: ${next}`)
    assert.notEqual(next, prev, 'pickRandomGift harus menghindari duplikasi beruntun dengan excludeKey')
    prev = next
  }
})

test('Layout Dashboard diperluas ke kiri dengan Sidebar Menu (.sidebar-nav) 3 kolom', () => {
  const css = readFileSync('apps/dashboard/theme.css', 'utf8')
  assert.match(css, /\.sidebar-nav\{/, 'CSS wajib memiliki gaya .sidebar-nav di sisi kiri')
  assert.match(css, /min\(13[0-9]{2}px|min\(14[0-9]{2}px/, 'lebar container utama harus diperluas >= 1300px untuk layout 3 kolom')
})
