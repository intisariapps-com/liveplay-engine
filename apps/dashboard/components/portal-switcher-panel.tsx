import {useCallback, useEffect, useMemo, useState} from 'react'
import type {PortalConfig, PortalMode} from '../../../packages/game-sdk/index.ts'

type PortalStatusResponse = {
  phase: 'idle' | 'countdown' | 'transitioning' | 'locked'
  remainingMs: number
  activeGameId: string
  config: PortalConfig
  bar: {currentCoins: number; targetCoins: number; targetGameId?: string}
}

type GameOption = {gameId: string; title: string}

const PORTAL_GIFT_OPTIONS = [
  {key: '', label: '— Tidak pakai gift langsung —'},
  {key: 'api-unggun', label: '🔥 Api Unggun (388 koin · Disarankan)'},
  {key: 'sunset-bali', label: '🌅 Sunset Bali (799 koin · Disarankan)'},
  {key: 'airdrop-box', label: '📦 Airdrop Box (999 koin · Disarankan)'},
  {key: 'champion', label: '🏆 Champion (1500 koin · Disarankan)'},
  {key: 'moneygun', label: '💵 Money Gun (500 koin)'},
  {key: 'galaxy', label: '🌌 Galaxy (1000 koin)'},
  {key: 'cabai', label: '🌶️ Cabai (1 koin · Signature Bypass)'},
  {key: 'donat', label: '🍩 Donat (30 koin · Signature Bypass)'},
  {key: 'kacamata', label: '🕶️ Kacamata (199 koin · Signature Bypass)'},
  {key: 'corgi', label: '🐶 Corgi (299 koin · Signature Bypass)'}
] as const

const SIGNATURE_BYPASS_KEYS = new Set(['cabai', 'donat', 'kacamata', 'corgi'])

export function PortalSwitcherPanel({
  activeGameId,
  games,
  gameUrl,
  disabled,
  getToken,
  request
}: {
  activeGameId: string
  games: readonly GameOption[]
  gameUrl: string
  disabled: boolean
  getToken: () => string
  request: (path: string, body: unknown) => Promise<Response>
}) {
  const [status, setStatus] = useState<PortalStatusResponse | null>(null)
  const [draft, setDraft] = useState<PortalConfig | null>(null)
  const [targetGameId, setTargetGameId] = useState('')
  const [summonedBy, setSummonedBy] = useState('SultanTest')
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState('')

  const otherGames = useMemo(() => games.filter(g => g.gameId !== activeGameId), [games, activeGameId])

  useEffect(() => {
    if (!otherGames.some(g => g.gameId === targetGameId)) {
      setTargetGameId(otherGames[0]?.gameId ?? '')
    }
  }, [otherGames, targetGameId])

  const loadStatus = useCallback(async (hydrateDraft = false) => {
    try {
      const res = await fetch('/api/portal/status', {
        headers: {Authorization: 'Bearer ' + getToken()},
        signal: AbortSignal.timeout(4000)
      })
      if (!res.ok) return
      const data = await res.json() as PortalStatusResponse
      setStatus(data)
      if (hydrateDraft || !draft) setDraft(data.config)
    } catch { /* abaikan error sementara */ }
  }, [getToken, draft])

  useEffect(() => { void loadStatus(true) }, [activeGameId])

  useEffect(() => {
    const intervalMs = status && status.phase !== 'idle' ? 1000 : 4000
    const timer = window.setInterval(() => { void loadStatus(false) }, intervalMs)
    return () => window.clearInterval(timer)
  }, [loadStatus, status?.phase])

  async function saveConfig() {
    if (!draft) return
    setBusy(true); setFeedback('')
    try {
      const res = await request('portal/config', draft)
      const data = await res.json() as PortalStatusResponse & {message?: string}
      if (!res.ok) { setFeedback(data.message || 'Gagal menyimpan konfigurasi portal.'); return }
      setStatus(data)
      setDraft(data.config)
      setFeedback('Pengaturan Portal Switcher tersimpan ke SQLite.')
    } catch {
      setFeedback('Gagal menghubungi server.')
    } finally { setBusy(false) }
  }

  async function triggerNow() {
    if (!targetGameId) return
    setBusy(true); setFeedback('')
    try {
      const res = await request('portal/trigger', {
        targetGameId,
        reason: 'operator',
        summonedBy: summonedBy.trim() || 'Operator'
      })
      const data = await res.json() as PortalStatusResponse & {message?: string}
      if (!res.ok) { setFeedback(data.message || 'Gagal memicu portal.'); return }
      setStatus(data)
      setFeedback(`Countdown portal ke ${targetGameId} dimulai! Buka /game.html untuk melihat transisi tirai.`)
    } catch {
      setFeedback('Gagal memicu portal.')
    } finally { setBusy(false) }
  }

  async function cancelCountdown() {
    setBusy(true); setFeedback('')
    try {
      const res = await request('portal/cancel', {})
      const data = await res.json() as PortalStatusResponse
      if (res.ok) { setStatus(data); setFeedback('Countdown portal dibatalkan.') }
    } finally { setBusy(false) }
  }

  const bypassWarnings = useMemo(() => {
    if (!draft) return []
    return Object.entries(draft.portalGiftMap).filter(([, key]) => SIGNATURE_BYPASS_KEYS.has(key))
  }, [draft])

  const phaseLabel = status?.phase === 'countdown'
    ? `COUNTDOWN (${Math.ceil((status.remainingMs ?? 0) / 1000)}d)`
    : status?.phase === 'transitioning'
      ? 'TRANSITIONING (Tirai Portal)'
      : status?.phase === 'locked'
        ? `LOCKED (${Math.ceil((status.remainingMs ?? 0) / 1000)}d)`
        : 'IDLE (Siap)'

  const barPct = status?.bar?.targetCoins
    ? Math.min(100, Math.round((status.bar.currentCoins / status.bar.targetCoins) * 100))
    : 0

  return (
    <div className="portal-panel">
      <div className="portal-card">
        <div className="portal-head">
          <div>
            <h3>🌀 Portal Switcher (Live Game Hot-Swap)</h3>
            <p className="portal-sub">Pindah game di tengah LIVE/Simulator tanpa memutus TikFinity &amp; langsung status Berjalan.</p>
          </div>
          <span className={'portal-phase-badge is-' + (status?.phase ?? 'idle')}>{phaseLabel}</span>
        </div>

        <div className="portal-bar-box">
          <div className="portal-bar-meta">
            <span>Progres Bar Koin Portal</span>
            <strong>{status?.bar?.currentCoins ?? 0} / {status?.bar?.targetCoins ?? draft?.portalBarTargetCoins ?? 300} koin ({barPct}%)</strong>
          </div>
          <div className="portal-bar-track"><div className="portal-bar-fill" style={{width: `${barPct}%`}}/></div>
        </div>

        <div className="portal-test-row">
          <label>
            <span>Game Tujuan</span>
            <select value={targetGameId} disabled={disabled || busy || !otherGames.length} onChange={e => setTargetGameId(e.target.value)}>
              {otherGames.map(g => <option key={g.gameId} value={g.gameId}>{g.title} ({g.gameId})</option>)}
            </select>
          </label>
          <label>
            <span>Nama Pembuka Portal</span>
            <input type="text" value={summonedBy} maxLength={24} disabled={disabled || busy} onChange={e => setSummonedBy(e.target.value)} placeholder="SultanTest"/>
          </label>
        </div>

        <div className="portal-actions">
          <button type="button" className="send" disabled={disabled || busy || !targetGameId || (status?.phase ?? 'idle') !== 'idle'} onClick={() => void triggerNow()}>
            🌀 Tes Pindah Portal Sekarang
          </button>
          {status?.phase === 'countdown' && (
            <button type="button" disabled={busy} onClick={() => void cancelCountdown()}>Batalkan Countdown</button>
          )}
          <a className="portal-link-btn" href={gameUrl} target="_blank" rel="noopener noreferrer">Buka /game.html ↗</a>
        </div>
        {feedback && <output className="portal-feedback">{feedback}</output>}
      </div>

      {draft && (
        <div className="portal-card">
          <h4>⚙️ Pengaturan Pemicu Gift Portal (Tersimpan SQLite)</h4>
          <label className="sim-toggle">
            <input type="checkbox" checked={draft.portalEnabled} disabled={disabled || busy} onChange={e => setDraft({...draft, portalEnabled: e.target.checked})}/>
            <span>Aktifkan pindah game otomatis lewat Gift (mode Simulator &amp; LIVE)</span>
          </label>

          <div className="portal-grid">
            <label>
              <span>Mode Pemicu</span>
              <select value={draft.portalMode} disabled={disabled || busy} onChange={e => setDraft({...draft, portalMode: e.target.value as PortalMode})}>
                <option value="hybrid">Hybrid (Gift Langsung + Bar Koin)</option>
                <option value="direct">Direct Sultan Gift saja</option>
                <option value="bar">Bar Akumulasi Koin saja</option>
              </select>
            </label>
            <label>
              <span>Countdown (5–15 dtk)</span>
              <input type="number" min={5} max={15} value={draft.portalCountdownSec} disabled={disabled || busy} onChange={e => setDraft({...draft, portalCountdownSec: Number(e.target.value)})}/>
            </label>
            <label>
              <span>Kunci Game Baru (60–900 dtk)</span>
              <input type="number" min={60} max={900} value={draft.portalLockSec} disabled={disabled || busy} onChange={e => setDraft({...draft, portalLockSec: Number(e.target.value)})}/>
            </label>
            <label>
              <span>Target Bar Koin (50–5000)</span>
              <input type="number" min={50} max={5000} value={draft.portalBarTargetCoins} disabled={disabled || busy} onChange={e => setDraft({...draft, portalBarTargetCoins: Number(e.target.value)})}/>
            </label>
          </div>

          <div className="portal-subsection">
            <strong>Pemetaan Gift Portal per Game &amp; Playlist Aktif</strong>
            {games.map(g => {
              const inPlaylist = draft.portalPlaylist.includes(g.gameId)
              const selectedGift = draft.portalGiftMap[g.gameId] ?? ''
              return (
                <div key={g.gameId} className="portal-game-row">
                  <label className="sim-toggle">
                    <input
                      type="checkbox"
                      checked={inPlaylist}
                      disabled={disabled || busy}
                      onChange={e => {
                        const nextList = e.target.checked
                          ? [...new Set([...draft.portalPlaylist, g.gameId])]
                          : draft.portalPlaylist.filter(id => id !== g.gameId)
                        setDraft({...draft, portalPlaylist: nextList})
                      }}
                    />
                    <span>{g.title}</span>
                  </label>
                  <select
                    value={selectedGift}
                    disabled={disabled || busy}
                    onChange={e => {
                      const nextMap = {...draft.portalGiftMap}
                      if (e.target.value) nextMap[g.gameId] = e.target.value
                      else delete nextMap[g.gameId]
                      setDraft({...draft, portalGiftMap: nextMap})
                    }}
                  >
                    {PORTAL_GIFT_OPTIONS.map(opt => <option key={opt.key} value={opt.key}>{opt.label}</option>)}
                  </select>
                </div>
              )
            })}
          </div>

          {bypassWarnings.length > 0 && (
            <p className="portal-warn">
              ⚠️ Peringatan Signature Bypass: <strong>{bypassWarnings.map(([, k]) => k).join(', ')}</strong> dipakai sebagai efek komedi instan. Disarankan memakai <code>api-unggun</code>, <code>sunset-bali</code>, <code>airdrop-box</code>, atau <code>champion</code>.
            </p>
          )}

          <button type="button" className="send" disabled={disabled || busy} onClick={() => void saveConfig()}>
            Simpan Pengaturan Portal
          </button>
        </div>
      )}
    </div>
  )
}
