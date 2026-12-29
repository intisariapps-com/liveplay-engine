import type {Operator} from '../config.ts'

type CoinStats = {
  totalCoins: number
  giftCount: number
  giftEvents: number
  topGift?: {name: string; coins: number}
}

export function CoinBanner({
  operator,
  coinStats,
  dailyCoins,
  displayTodayCoins
}: {
  operator?: Operator
  coinStats?: CoinStats
  dailyCoins?: Operator['dailyCoins']
  displayTodayCoins: number
}) {
  const isLive = operator?.mode === 'tikfinity'
  return (
    <section className="coin-banner-top" aria-label="Akumulasi koin sesi dan hari ini">
      <div className="coin-strip">
        <div className="coin-pill">
          <span>🪙 {isLive ? 'Sesi LIVE' : 'Sesi Simulasi'}:</span>
          <strong>{(coinStats?.totalCoins ?? 0).toLocaleString('id-ID')} koin</strong>
        </div>
        <div className="coin-pill">
          <span>🎁 Gift Sesi:</span>
          <strong>{coinStats?.giftCount ?? 0} item ({coinStats?.giftEvents ?? 0}×)</strong>
        </div>
        <div className="coin-pill">
          <span>🏆 Top Sesi:</span>
          <strong>{coinStats?.topGift ? `${coinStats.topGift.name} (${coinStats.topGift.coins.toLocaleString('id-ID')})` : '—'}</strong>
        </div>
      </div>
      <div className="coin-daily-card">
        <div className="coin-daily-head">
          <strong>📅 Total Hari Ini ({dailyCoins?.date ?? 'Hari ini'} · {isLive ? 'LIVE Nyata' : 'Simulasi'} · SQLite)</strong>
          <strong>{displayTodayCoins.toLocaleString('id-ID')} koin · {dailyCoins?.giftCount ?? 0} gift</strong>
        </div>
        <div className="coin-daily-games">
          <span>🏆 Top Hari Ini: {dailyCoins?.topGift ? `${dailyCoins.topGift.name} (${dailyCoins.topGift.coins.toLocaleString('id-ID')} koin)` : '—'}</span>
          {(dailyCoins?.byGame ?? []).map(g => (
            <span key={g.gameId}>{g.gameId}: {g.totalCoins.toLocaleString('id-ID')} koin ({g.giftCount} gift)</span>
          ))}
        </div>
      </div>
    </section>
  )
}
