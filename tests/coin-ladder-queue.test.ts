import test from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {
  COIN_LADDER_TIERS,
  SULTAN_COIN_RANKS,
  coinLadderTierForKey,
  resolveGift,
  resolveGiftByCoins,
  sultanCoinTitle
} from '../games/warung-bakso/gifts.ts'
import {formatSultanRows} from '../apps/renderer/hud.ts'
import type {Snapshot} from '../packages/client/index.ts'

test('Tangga Koin 7-tier memetakan semua 2.206 gift TikTok berdasarkan koin tanpa drop unknown', () => {
  assert.equal(COIN_LADDER_TIERS.length, 7)
  assert.equal(resolveGiftByCoins(1).key, 'snow')
  assert.equal(resolveGiftByCoins(9).key, 'snow')
  assert.equal(resolveGiftByCoins(10).key, 'tornado')
  assert.equal(resolveGiftByCoins(99).key, 'tornado')
  assert.equal(resolveGiftByCoins(100).key, 'antigrav')
  assert.equal(resolveGiftByCoins(200).key, 'drone')
  assert.equal(resolveGiftByCoins(300).key, 'corgi')
  assert.equal(resolveGiftByCoins(500).key, 'moneygun')
  assert.equal(resolveGiftByCoins(1000).key, 'galaxy')
  assert.equal(resolveGiftByCoins(2999).key, 'galaxy')

  // Gift tak dikenal di katalog lama dengan nilai koin tetap terpetakan
  const unknownMid = resolveGift('999888', 'Mystery Rocket', 250)
  assert.equal(unknownMid.key, 'drone')
  assert.equal(unknownMid.label, 'Mystery Rocket')
  assert.equal(coinLadderTierForKey('rose'), 'snow')
  assert.equal(coinLadderTierForKey('galaxy'), 'galaxy')
})

test('Trigger chaos langsung (startGift instan tanpa antre giftPending) dan Para Sultan 5 pangkat koin', () => {
  assert.equal(SULTAN_COIN_RANKS.length, 5)
  assert.equal(sultanCoinTitle(1), 'Ksatria Kecap')
  assert.equal(sultanCoinTitle(50), 'Panglima Pedas')
  assert.equal(sultanCoinTitle(200), 'Bangsawan Mie')
  assert.equal(sultanCoinTitle(500), 'Sultan Kuah')
  assert.equal(sultanCoinTitle(1000), 'Maharaja Bakso')

  const s = createSession({gameId: 'warung-bakso', create: restaurant})
  s.start()
  const sid = s.snapshot().sessionId

  // Gift 1: gift tak dikenal 10 koin -> langsung Topan tanpa unknown
  assert.equal(s.dispatch({
    id: 'g-1', source: 'tikfinity', timestamp: 1,
    user: {id: 'u1', username: 'Budi'}, type: 'GIFT',
    data: {giftId: '77777', giftName: 'Bintang Misteri', count: 1, coins: 10, streakId: 'g-1', final: true}
  }, sid), 'accepted')

  let st = s.snapshot().state!
  assert.equal(st.giftScene?.key, 'tornado')
  assert.equal(st.giftQueue?.pending, 0)
  assert.equal(st.giftReceipt?.status, 'playing')
  assert.equal(st.sultans?.[0]?.username, 'Budi')
  assert.equal(st.sultans?.[0]?.coins, 10)
  assert.equal(st.sultans?.[0]?.title, 'Ksatria Kecap')

  // Gift 2 masuk saat Gift 1 masih main -> langsung menimpa instan tanpa menunggu giftPending!
  assert.equal(s.dispatch({
    id: 'g-2', source: 'tikfinity', timestamp: 2,
    user: {id: 'u2', username: 'Raka'}, type: 'GIFT',
    data: {giftId: '88888', giftName: 'Mahkota Emas', count: 1, coins: 1000, streakId: 'g-2', final: true}
  }, sid), 'accepted')

  st = s.snapshot().state!
  assert.equal(st.giftScene?.key, 'galaxy')
  assert.equal(st.thanks?.eventId, 'g-2')
  assert.equal(st.giftQueue?.pending, 0)
  assert.equal(st.sultans?.[0]?.username, 'Raka')
  assert.equal(st.sultans?.[0]?.coins, 1000)
  assert.equal(st.sultans?.[0]?.title, 'Maharaja Bakso')

  const rows = formatSultanRows(s.snapshot() as Snapshot)
  assert.equal(rows.length, 2)
  assert.equal(rows[0].title, 'Maharaja Bakso')
  assert.match(rows[0].score, /1\.000🪙/)
})

test('ViewerStore menyimpan kolom coins di viewer_profiles & siklus penuh tabel queue_orders', async t => {
  let DatabaseSync: typeof import('node:sqlite').DatabaseSync
  try {
    ;({DatabaseSync} = await import('node:sqlite'))
  } catch {
    t.skip('node:sqlite tidak tersedia pada runtime Node < 22')
    return
  }
  const {createViewerStore} = await import('../games/warung-bakso/viewer-store.ts')
  const db = new DatabaseSync(':memory:')
  const store = createViewerStore(db)

  store.record('warung-bakso', {
    id: 'gift-db-1', source: 'tikfinity', timestamp: 1000,
    user: {id: 'sultan-1', username: 'BosRaka'},
    type: 'GIFT', data: {giftId: '5269', giftName: 'Galaxy', count: 1, coins: 1000, streakId: 's1', final: true}
  }, 'sess-1', 'accepted')

  const profile = store.find('warung-bakso', 'tikfinity', 'sultan-1')
  assert.equal(profile?.coins, 1000)
  const top = store.topSultans('warung-bakso', 'tikfinity', 5) as {username: string; coins: number}[]
  assert.equal(top[0]?.username, 'BosRaka')
  assert.equal(top[0]?.coins, 1000)

  const orderId = store.recordQueueEnqueue({
    gameId: 'warung-bakso', source: 'simulator', sessionId: 'sess-1',
    userId: 'cust-1', username: 'Sari', variant: 'spicy', queuePos: 1, isNpc: false, enqueuedAt: 10_000
  })
  assert.ok(typeof orderId === 'number' && orderId > 0)
  assert.equal(store.markQueueServed(orderId!, 14_500), true)
  assert.equal(store.markQueueLeft(orderId!, 29_500), true)

  const orders = store.listQueueOrders('warung-bakso', 'sess-1', 10) as {
    username: string; variant: string; queuePos: number; waitMs: number; status: string; isNpc: number
  }[]
  assert.equal(orders.length, 1)
  assert.equal(orders[0].username, 'Sari')
  assert.equal(orders[0].variant, 'spicy')
  assert.equal(orders[0].queuePos, 1)
  assert.equal(orders[0].waitMs, 4500)
  assert.equal(orders[0].status, 'completed')
  assert.equal(orders[0].isNpc, 0)
})
