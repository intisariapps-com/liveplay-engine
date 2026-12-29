import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import {MAX_GIFT_COUNT, session} from '../packages/core/index.ts'
import {mapTikFinity} from '../packages/connectors/tikfinity/index.ts'
import {createDailyCoinStore} from '../apps/server/daily-coins.ts'

test('AUDIT-F01: count gift dibatasi 1..MAX_GIFT_COUNT di core dan mapper TikFinity', () => {
  assert.equal(MAX_GIFT_COUNT, 10000)
  let calls = 0
  const s = session({
    onEvent: () => { calls++; return 'accepted' },
    snapshot: () => ({})
  })
  const makeGift = (id: string, count: number) => ({
    id, source: 'tikfinity' as const, timestamp: 1000, type: 'GIFT' as const,
    user: {id: 'u1', username: 'Sultan'},
    data: {giftId: '5655', giftName: 'Rose', count, coins: 1, streakId: `st-${id}`, final: true}
  })
  assert.equal(s.dispatch(makeGift('g-ok-min', 1)), 'accepted')
  assert.equal(s.dispatch(makeGift('g-ok-max', MAX_GIFT_COUNT)), 'accepted')
  assert.equal(s.dispatch(makeGift('g-over', MAX_GIFT_COUNT + 1)), 'invalid')
  assert.equal(calls, 2, 'Payload count > MAX_GIFT_COUNT tidak boleh memanggil plugin')

  const okFrame = mapTikFinity({event: 'gift', data: {msgId: 'm1', userId: 'u1', uniqueId: 'A', giftId: 5655, giftType: 1, repeatCount: MAX_GIFT_COUNT, repeatEnd: true, groupId: 'grp1', diamondCount: 1}})
  const overFrame = mapTikFinity({event: 'gift', data: {msgId: 'm2', userId: 'u1', uniqueId: 'A', giftId: 5655, giftType: 1, repeatCount: MAX_GIFT_COUNT + 1, repeatEnd: true, groupId: 'grp2', diamondCount: 1}})
  assert.ok(okFrame, 'Mapper wajib menerima repeatCount === MAX_GIFT_COUNT')
  assert.equal(overFrame, null, 'Mapper wajib menolak repeatCount > MAX_GIFT_COUNT')
})

test('AUDIT-F02: kegagalan handler plugin tidak meracuni deduplikasi sehingga retry berhasil sekali', () => {
  let attempt = 0
  const s = session({
    onEvent: () => {
      attempt++
      if (attempt === 1) throw new Error('transient plugin error')
      return 'accepted'
    },
    snapshot: () => ({})
  })
  const ev = {id: 'ev-retry-1', source: 'simulator' as const, timestamp: 1000, type: 'COMMENT' as const, user: {id: 'u1', username: 'Budi'}, data: {message: 'bakso'}}
  assert.throws(() => s.dispatch(ev), /transient plugin error/)
  assert.equal(s.dispatch(ev), 'accepted', 'Retry dengan ID sama wajib diproses setelah handler gagal')
  assert.equal(s.dispatch(ev), 'duplicate', 'Pengiriman ulang sesudah sukses wajib jadi duplicate')
})

test('AUDIT-F03: pencatatan daily-coins bersifat atomik (rollback insert event bila upsert ledger gagal)', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createDailyCoinStore(db)
    // Fault injection: gagalkan upsert pertama ke daily_coin_ledger
    db.exec(`
      CREATE TRIGGER fail_ledger_once BEFORE INSERT ON daily_coin_ledger
      BEGIN
        SELECT RAISE(ABORT, 'injected ledger failure');
      END;
    `)
    assert.throws(() => {
      store.record({gameId: 'warung-bakso', source: 'tikfinity', eventId: 'ev-atomic-1', coins: 100, verified: true, count: 1, giftName: 'Rose'})
    }, /injected ledger failure/)

    // Setelah trigger dilepas, retry eventId yang sama WAJIB berhasil tepat sekali (tidak terblokir daily_coin_events)
    db.exec('DROP TRIGGER fail_ledger_once;')
    assert.equal(
      store.record({gameId: 'warung-bakso', source: 'tikfinity', eventId: 'ev-atomic-1', coins: 100, verified: true, count: 1, giftName: 'Rose'}),
      true
    )
    assert.equal(
      store.record({gameId: 'warung-bakso', source: 'tikfinity', eventId: 'ev-atomic-1', coins: 100, verified: true, count: 1, giftName: 'Rose'}),
      false
    )
    const summary = store.todaySummary('tikfinity')
    assert.equal(summary.totalCoins, 100)
    assert.equal(summary.giftEvents, 1)
  } finally {
    db.close()
  }
})
