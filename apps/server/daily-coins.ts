import type {DatabaseSync} from 'node:sqlite'

export type CoinSource = 'tikfinity' | 'simulator'

export type DailyCoinRecordInput = {
  gameId: string
  source: CoinSource
  eventId: string
  coins: number
  verified: boolean
  count: number
  giftName: string
  now?: Date
}

export type DailyCoinsSummary = {
  date: string
  source: CoinSource
  totalCoins: number
  verifiedCoins: number
  giftCount: number
  giftEvents: number
  topGift?: {name: string; coins: number}
  byGame: {gameId: string; totalCoins: number; giftCount: number}[]
}

export function localDateKey(now = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Pencatat permanen Jumlah Koin Hari Ini (S26 · Daily Coin Ledger) di SQLite lokal (`settings.db`).
 * - 100% anonim (tanpa user_id / username penonton).
 * - Terisolasi mutlak antara `tikfinity` (LIVE nyata) dan `simulator`.
 * - Tahan Reset, Switch Game, ganti ronde Siklus LIVE, dan restart server.
 */
export function createDailyCoinStore(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS daily_coin_ledger (
      date_local TEXT NOT NULL,
      source TEXT NOT NULL,
      game_id TEXT NOT NULL,
      total_coins INTEGER NOT NULL DEFAULT 0,
      verified_coins INTEGER NOT NULL DEFAULT 0,
      gift_count INTEGER NOT NULL DEFAULT 0,
      gift_events INTEGER NOT NULL DEFAULT 0,
      top_gift_name TEXT,
      top_gift_coins INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (date_local, source, game_id)
    );
    CREATE TABLE IF NOT EXISTS daily_coin_events (
      date_local TEXT NOT NULL,
      source TEXT NOT NULL,
      game_id TEXT NOT NULL,
      event_id TEXT NOT NULL,
      recorded_at INTEGER NOT NULL,
      PRIMARY KEY (date_local, source, game_id, event_id)
    );
  `)

  const insertEvent = db.prepare(`
    INSERT OR IGNORE INTO daily_coin_events (date_local, source, game_id, event_id, recorded_at)
    VALUES (?, ?, ?, ?, ?)
  `)
  const upsertLedger = db.prepare(`
    INSERT INTO daily_coin_ledger (
      date_local, source, game_id, total_coins, verified_coins,
      gift_count, gift_events, top_gift_name, top_gift_coins, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    ON CONFLICT(date_local, source, game_id) DO UPDATE SET
      total_coins = total_coins + excluded.total_coins,
      verified_coins = verified_coins + excluded.verified_coins,
      gift_count = gift_count + excluded.gift_count,
      gift_events = gift_events + 1,
      top_gift_name = CASE WHEN excluded.top_gift_coins > top_gift_coins THEN excluded.top_gift_name ELSE top_gift_name END,
      top_gift_coins = CASE WHEN excluded.top_gift_coins > top_gift_coins THEN excluded.top_gift_coins ELSE top_gift_coins END,
      updated_at = excluded.updated_at
  `)
  const pruneEvents = db.prepare(`DELETE FROM daily_coin_events WHERE recorded_at < ?`)
  const selectDay = db.prepare(`
    SELECT game_id, total_coins, verified_coins, gift_count, gift_events, top_gift_name, top_gift_coins
    FROM daily_coin_ledger
    WHERE date_local = ? AND source = ?
    ORDER BY total_coins DESC, game_id ASC
  `)

  let lastPruneMs = 0

  function record(input: DailyCoinRecordInput): boolean {
    const coins = Number.isFinite(input.coins) ? Math.max(0, Math.floor(input.coins)) : 0
    const count = Number.isFinite(input.count) ? Math.max(1, Math.floor(input.count)) : 1
    if (coins <= 0 || !Number.isSafeInteger(coins) || coins > 1_000_000_000_000 || !input.eventId.trim()) return false
    const now = input.now ?? new Date()
    const nowMs = now.getTime()
    const dateLocal = localDateKey(now)
    const giftName = (input.giftName || 'Hadiah').trim().slice(0, 48)

    db.exec('BEGIN')
    try {
      const inserted = insertEvent.run(dateLocal, input.source, input.gameId, input.eventId, nowMs)
      if (Number(inserted.changes ?? 0) === 0) {
        db.exec('COMMIT')
        return false
      }
      upsertLedger.run(
        dateLocal,
        input.source,
        input.gameId,
        coins,
        input.verified ? coins : 0,
        count,
        giftName,
        coins,
        nowMs
      )
      db.exec('COMMIT')
    } catch (err) {
      db.exec('ROLLBACK')
      throw err
    }
    if (nowMs - lastPruneMs > 6 * 3600_000) {
      lastPruneMs = nowMs
      pruneEvents.run(nowMs - 30 * 86_400_000)
    }
    return true
  }

  function todaySummary(source: CoinSource, now = new Date()): DailyCoinsSummary {
    const date = localDateKey(now)
    const rows = selectDay.all(date, source) as {
      game_id: string
      total_coins: number
      verified_coins: number
      gift_count: number
      gift_events: number
      top_gift_name: string | null
      top_gift_coins: number
    }[]

    let totalCoins = 0
    let verifiedCoins = 0
    let giftCount = 0
    let giftEvents = 0
    let topGift: {name: string; coins: number} | undefined
    const byGame: {gameId: string; totalCoins: number; giftCount: number}[] = []

    for (const r of rows) {
      totalCoins += Number(r.total_coins)
      verifiedCoins += Number(r.verified_coins)
      giftCount += Number(r.gift_count)
      giftEvents += Number(r.gift_events)
      if (r.top_gift_name && Number(r.top_gift_coins) > (topGift?.coins ?? 0)) {
        topGift = {name: String(r.top_gift_name), coins: Number(r.top_gift_coins)}
      }
      byGame.push({
        gameId: String(r.game_id),
        totalCoins: Number(r.total_coins),
        giftCount: Number(r.gift_count)
      })
    }

    return {
      date,
      source,
      totalCoins,
      verifiedCoins,
      giftCount,
      giftEvents,
      ...(topGift ? {topGift} : {}),
      byGame
    }
  }

  return {record, todaySummary}
}
