import assert from 'node:assert/strict'
import test from 'node:test'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createDailyCoinStore, localDateKey} from '../apps/server/daily-coins.ts'

test('S26 daily-coins mengakumulasi koin lintas game, memisahkan tikfinity vs simulator, dan mencegah duplikat eventId', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createDailyCoinStore(db)
    const day = new Date(2026, 11, 29, 14, 0, 0)

    assert.equal(store.record({
      gameId: 'warung-bakso', source: 'tikfinity', eventId: 'ev-1',
      coins: 299, verified: true, count: 1, giftName: 'Corgi', now: day
    }), true)
    // Duplikat eventId yang sama harus diabaikan
    assert.equal(store.record({
      gameId: 'warung-bakso', source: 'tikfinity', eventId: 'ev-1',
      coins: 299, verified: true, count: 1, giftName: 'Corgi', now: day
    }), false)
    // Game kedua pada hari yang sama ikut terakumulasi ke total harian
    assert.equal(store.record({
      gameId: 'panjat-pinang', source: 'tikfinity', eventId: 'ev-2',
      coins: 1000, verified: true, count: 1, giftName: 'Galaxy', now: day
    }), true)
    // Event simulator terisolasi total dari angka LIVE tikfinity
    assert.equal(store.record({
      gameId: 'warung-bakso', source: 'simulator', eventId: 'sim-1',
      coins: 44999, verified: false, count: 1, giftName: 'TikTok Universe', now: day
    }), true)

    const live = store.todaySummary('tikfinity', day)
    assert.equal(live.date, '2026-12-29')
    assert.equal(live.source, 'tikfinity')
    assert.equal(live.totalCoins, 1299)
    assert.equal(live.verifiedCoins, 1299)
    assert.equal(live.giftCount, 2)
    assert.equal(live.giftEvents, 2)
    assert.deepEqual(live.topGift, {name: 'Galaxy', coins: 1000})
    assert.equal(live.byGame.length, 2)

    const sim = store.todaySummary('simulator', day)
    assert.equal(sim.totalCoins, 44999)
    assert.equal(sim.verifiedCoins, 0)
    assert.deepEqual(sim.topGift, {name: 'TikTok Universe', coins: 44999})
  } finally {
    db.close()
  }
})

test('S26 daily-coins bertahan lintas restart SQLite dan otomatis mulai 0 saat pergantian tanggal lokal', () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-daily-coins-'))
  const file = join(dir, 'settings.db')
  const day1 = new Date(2026, 11, 29, 23, 55, 0)
  const day2 = new Date(2026, 11, 30, 0, 5, 0)
  try {
    const db1 = new DatabaseSync(file)
    try {
      const store1 = createDailyCoinStore(db1)
      store1.record({
        gameId: 'warung-bakso', source: 'tikfinity', eventId: 'e-night',
        coins: 500, verified: true, count: 1, giftName: 'Senjata Uang', now: day1
      })
    } finally {
      db1.close()
    }

    const db2 = new DatabaseSync(file)
    try {
      const store2 = createDailyCoinStore(db2)
      const sameDay = store2.todaySummary('tikfinity', day1)
      assert.equal(sameDay.totalCoins, 500)
      const nextDay = store2.todaySummary('tikfinity', day2)
      assert.equal(nextDay.date, localDateKey(day2))
      assert.equal(nextDay.totalCoins, 0)
      assert.equal(nextDay.giftCount, 0)
    } finally {
      db2.close()
    }
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})

test('daily-coins mempertahankan log event lebih dari 30 hari',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const store=createDailyCoinStore(db)
    const day=new Date(2026,0,1,12)
    store.record({gameId:'warung-bakso',source:'tikfinity',eventId:'old',coins:1,verified:true,count:1,giftName:'Mawar',now:day})
    store.record({gameId:'warung-bakso',source:'tikfinity',eventId:'new',coins:1,verified:true,count:1,giftName:'Mawar',now:new Date(day.getTime()+31*86_400_000)})
    assert.equal(Number(db.prepare('select count(*) n from daily_coin_events').get()?.n),2)
  } finally {db.close()}
})
