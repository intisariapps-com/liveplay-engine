import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'
import {createViewerStore} from '../games/warung-bakso/viewer-store.ts'
import {shouldTriggerRepeatOrderGiftCta} from '../games/warung-bakso/payment-policy.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import {panjatPinang} from '../games/panjat-pinang/play.ts'
import {panjatDefaults} from '../games/panjat-pinang/preset.ts'
import {buildServer} from '../apps/server/index.ts'

test('S27-REPEAT-ORDER-POLICY: beli ke-1/ke-2 & sultan = 0 CTA gift; beli ke-3+ (gifts=0) picu CTA gift dengan cooldown 90d', () => {
  const now = 200_000
  // Beli ke-1 -> false
  assert.equal(shouldTriggerRepeatOrderGiftCta({totalOrders: 1, gifts: 0, totalCoins: 0, lastCtaAt: 0, nowMs: now, canGiftCta: true}), false)
  // Beli ke-2 -> false
  assert.equal(shouldTriggerRepeatOrderGiftCta({totalOrders: 2, gifts: 0, totalCoins: 0, lastCtaAt: 0, nowMs: now, canGiftCta: true}), false)
  // Beli ke-3+, gifts=0, canGiftCta=true, di luar cooldown 90d -> true
  assert.equal(shouldTriggerRepeatOrderGiftCta({totalOrders: 3, gifts: 0, totalCoins: 0, lastCtaAt: 0, nowMs: now, canGiftCta: true}), true)
  // Masih dalam cooldown 90d -> false
  assert.equal(shouldTriggerRepeatOrderGiftCta({totalOrders: 4, gifts: 0, totalCoins: 0, lastCtaAt: now - 30_000, nowMs: now, canGiftCta: true}), false)
  // Sultan (gifts >= 1 atau totalCoins >= 10) -> 0 CTA gift personal
  assert.equal(shouldTriggerRepeatOrderGiftCta({totalOrders: 5, gifts: 1, totalCoins: 1, lastCtaAt: 0, nowMs: now, canGiftCta: true}), false)
  assert.equal(shouldTriggerRepeatOrderGiftCta({totalOrders: 5, gifts: 0, totalCoins: 10, lastCtaAt: 0, nowMs: now, canGiftCta: true}), false)
})

test('S27-WARUNG-HYDRATE: Warung Bakso menghidrasi orders SQLite lintas sesi & picu SOFT_CTA personal saat beli ke-3+', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const dStore = createDialogueStore(db)
    const vStore = createViewerStore(db)
    // Simulasikan penonton sudah pesan 2x di sesi kemarin di SQLite (gifts=0)
    vStore.record('warung-bakso', {id: 'old-1', source: 'simulator', timestamp: 100, type: 'COMMENT', user: {id: 'u-loyal', username: 'BudiSetia'}, data: {message: 'bakso'}}, 'sess-old-1', 'accepted', true)
    vStore.record('warung-bakso', {id: 'old-2', source: 'simulator', timestamp: 200, type: 'COMMENT', user: {id: 'u-loyal', username: 'BudiSetia'}, data: {message: 'bakso'}}, 'sess-old-2', 'accepted', true)
    assert.equal(vStore.find('warung-bakso', 'simulator', 'u-loyal')?.orders, 2)

    const game = restaurant({...defaults, v5Dialogue: true}, undefined, undefined, 'simulator', dStore, vStore)
    // Minimal 1 ucapan hiburan terkonfirmasi display agar director.canGiftCta(clock) aktif (aturan anti-hard-sell)
    game.onEvent({id: 'follow-1', source: 'simulator', timestamp: 250, type: 'FOLLOW', user: {id: 'u-other', username: 'Ani'}, data: {}})
    const firstDlg = game.snapshot().dialogue
    assert.ok(firstDlg?.id, 'Ucapan hiburan awal wajib muncul')
    assert.equal(game.acknowledgeDialogue?.(firstDlg.id), true)
    // Pesanan ke-3 (pertama di sesi baru setelah restart!) -> setelah disajikan (RECEIVING), wajib picu SOFT_CTA gift personal & update last_cta_at
    game.onEvent({id: 'new-ord-3', source: 'simulator', timestamp: 300, type: 'COMMENT', user: {id: 'u-loyal', username: 'BudiSetia'}, data: {message: 'bakso urat'}})
    let triggeredSoftCta = false
    for (let i = 0; i < 40; i++) {
      game.tick?.(500)
      const dlg = game.snapshot().dialogue
      if (dlg?.category === 'VIP_ACCESS_EXPLAIN' && dlg.ctaIntent === 'gift') {
        triggeredSoftCta = true
        break
      }
    }
    assert.equal(triggeredSoftCta, true, 'Pesanan ke-3 lintas sesi dari SQLite wajib memicu dialog VIP opsional')
    const afterProfile = vStore.find('warung-bakso', 'simulator', 'u-loyal')
    assert.ok((afterProfile?.lastCtaAt ?? 0) > 0, 'last_cta_at di SQLite wajib diperbarui setelah SOFT_CTA personal')
  } finally {
    db.close()
  }
})

test('S27-PANJAT-HYDRATE: Panjat Pinang menghidrasi riwayat antrean dari SQLite lintas restart (langsung soft-gift-2nd)', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const vStore = createViewerStore(db)
    vStore.record('panjat-pinang', {id: 'pp-old-1', source: 'simulator', timestamp: 100, type: 'COMMENT', user: {id: 'u-pp', username: 'Faldi17'}, data: {message: 'PINANG'}}, 'sess-old', 'accepted', true)
    const game = panjatPinang({...panjatDefaults, giftMode: 'v2-hype', autoDemo: true}, undefined, 'simulator', vStore)
    game.onEvent({id: 'pp-new-1', source: 'simulator', timestamp: 200, type: 'COMMENT', user: {id: 'u-pp', username: 'Faldi17'}, data: {message: 'PINANG'}})
    const cue = game.snapshot().queueVoiceCue
    assert.ok(cue && (cue.kind === 'soft-gift-2nd' || cue.kind === 'soft-gift-3rd'), `Hidrasi SQLite wajib langsung kenali antre ke-2+, aktual: ${JSON.stringify(cue)}`)
  } finally {
    db.close()
  }
})

test('S27-RENDERER-SYNC: apps/renderer-warung-bakso/index.ts menyalin p.dashAnim & menampilkan formatReputationBadgeLabel pada v.label', () => {
  const src = readFileSync(new URL('../apps/renderer-warung-bakso/index.ts', import.meta.url), 'utf8')
  assert.ok(src.includes('formatReputationBadgeLabel'), 'apps/renderer-warung-bakso/index.ts wajib mengimpor & memakai formatReputationBadgeLabel')
  assert.ok(src.includes('dashAnim =') || src.includes('dashAnim='), 'apps/renderer-warung-bakso/index.ts wajib menyalin p.dashAnim ke objek visitor v')
})

test('S27-SERVER-QUOTA-RESET & VOICE-RULES: POST /api/viewer/quota/reset berjalan & batas baris terjaga', async () => {
  const serverLines = readFileSync(new URL('../apps/server/index.ts', import.meta.url), 'utf8').split(/\r?\n/).length
  const playLines = readFileSync(new URL('../games/warung-bakso/play.ts', import.meta.url), 'utf8').split(/\r?\n/).length
  assert.ok(serverLines < 1000, `apps/server/index.ts wajib < 1000 baris, aktual: ${serverLines}`)
  assert.ok(playLines < 1000, `games/warung-bakso/play.ts wajib < 1.000 baris sesuai Anti-Static Gate, aktual: ${playLines}`)

  const app = buildServer({token: 'quota-test', database: ':memory:', clock: false, localHttps: false})
  try {
    const base = await app.listen({host: '127.0.0.1', port: 0})
    const res = await fetch(base + '/api/viewer/quota/reset', {
      method: 'POST',
      headers: {authorization: 'Bearer quota-test', 'content-type': 'application/json'},
      body: JSON.stringify({})
    })
    assert.equal(res.status, 200)
    const body = await res.json() as {result?: string}
    assert.equal(body.result, 'accepted')
  } finally {
    await app.close()
  }
})
