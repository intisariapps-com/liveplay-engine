/**
 * Panel permanen Kontrol TikTok LIVE & Siklus LIVE (berlaku untuk seluruh gameId).
 */
import {useEffect, useState} from 'react'
import {TIKTOK_STUDIO_STANDARD} from '../../../packages/game-sdk/index.ts'
import type {CycleExecutionMode, SavedCycleConfig} from './live-cycle-modal.tsx'
export type CycleSource = 'tunnel' | 'local-https'

export type CycleStatus = {
  phase: string
  round: number
  total: number
  source?: CycleSource
  scheduleMode?: 'fixed-clock' | 'rest-interval'
  executionMode?: CycleExecutionMode
  startAt?: string
  liveMinutes?: number
  minimumRestMinutes?: number
  remainingMs?: number
  stopAfterRound: boolean
  lowViewerPolicy?: {enabled: boolean}
  watchdog?: {
    enabled: boolean
    state: string
    currentViewers: number | null
    elapsedMinutes: number
    firedStages: number[]
    detail: string
  }
  detail: string
}

export type StudioStatus = {
  available: boolean
  label: 'offline' | 'paused' | 'live' | 'unknown'
  detail?: string
}

function formatDuration(sec: number) {
  const s = Math.max(0, Math.floor(sec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`
}

export function LiveStudioPanel({
  studioStatus,
  studioConfirm,
  setStudioConfirm,
  studioBusy,
  unavailable,
  simulator = false,
  status,
  sessionPhase,
  cycleStatus,
  savedCycleConfig,
  cycleActive,
  cycleBusy,
  onControlLiveStudio,
  onRefreshStudioStatus,
  onOpenCyclePlanner,
  onArmSavedCycle,
  onOpenCycleStopConfirm,
  onSimulateViewers,
  killNote
}: {
  studioStatus?: StudioStatus
  studioConfirm: 'start' | 'end' | null
  setStudioConfirm: (v: 'start' | 'end' | null) => void
  studioBusy: boolean
  unavailable: boolean
  simulator?: boolean
  status: string
  sessionPhase?: string
  cycleStatus?: CycleStatus
  savedCycleConfig?: SavedCycleConfig | null
  cycleActive: boolean
  cycleBusy: boolean
  onControlLiveStudio: (action: 'start' | 'end') => Promise<void>
  onRefreshStudioStatus: () => Promise<void>
  onOpenCyclePlanner: () => void
  onArmSavedCycle?: () => Promise<void>
  onOpenCycleStopConfirm: () => void
  onSimulateViewers?: (count: number) => Promise<void>
  killNote?: string
}) {
  const [simViewers, setSimViewers] = useState<number>(3)
  const [simHeartbeat, setSimHeartbeat] = useState<boolean>(false)

  useEffect(() => {
    if (!simulator || !simHeartbeat || !onSimulateViewers) return
    const id = window.setInterval(() => {
      void onSimulateViewers(simViewers)
    }, 30_000)
    return () => window.clearInterval(id)
  }, [simulator, simHeartbeat, simViewers, onSimulateViewers])
  return (
    <section className="live-cycle-card" aria-label="Kontrol siaran TikTok LIVE">
      <div className="live-cycle-heading">
        <div>
          <strong>Kontrol TikTok LIVE</strong>
          <small>LIVE Studio tetap terbuka saat siaran diakhiri</small>
        </div>
        <span className={`live-status-pill ${studioStatus?.label ?? 'unknown'}`} role="status">
          {studioStatus?.label === 'live' ? 'LIVE terdeteksi' : studioStatus?.label === 'offline' ? 'Offline' : studioStatus?.label === 'paused' ? 'Paused' : 'Status tidak diketahui'}
        </span>
      </div>
      <p>{studioStatus?.detail ?? 'Membaca status Stream Deck lokal…'}</p>
      <div className="live-cycle-actions">
        {studioStatus?.label === 'offline' && (
          <button
            type="button"
            className="live-start-btn"
            disabled={unavailable || studioBusy || cycleActive || status !== 'running' || sessionPhase === 'closing' || sessionPhase === 'closed'}
            onClick={() => setStudioConfirm('start')}
          >
            Mulai LIVE
          </button>
        )}
        {studioStatus?.label === 'live' && (
          <button
            type="button"
            className="live-end-btn"
            disabled={unavailable || studioBusy || (cycleActive && cycleStatus?.phase !== 'waiting_offline')}
            onClick={() => setStudioConfirm('end')}
          >
            Akhiri LIVE saja
          </button>
        )}
        <button type="button" className="live-refresh-btn" disabled={studioBusy} onClick={() => void onRefreshStudioStatus()}>
          Perbarui status
        </button>
        {studioStatus?.label === 'offline' && status !== 'running' && <span role="note">Mulai sesi game terlebih dahulu.</span>}
        {studioStatus?.label === 'offline' && (sessionPhase === 'closing' || sessionPhase === 'closed') && (
          <span role="note">Tunggu sesi game yang menutup selesai sebelum memulai LIVE.</span>
        )}
        {studioStatus?.label === 'paused' && <span role="note">Pulihkan status dari LIVE Studio; tombol toggle otomatis dinonaktifkan.</span>}
      </div>

      {studioConfirm && (
        <div className="live-action-confirm" role="alertdialog" aria-modal="false" aria-label="Konfirmasi tindakan LIVE">
          <span>
            {studioConfirm === 'start'
              ? 'Pastikan Browser Source aktif menampilkan game /game dan audio sudah benar sebelum siaran dimulai.'
              : 'Siaran akan diakhiri setelah status LIVE terverifikasi. Aplikasi Studio dan tunnel dibiarkan terbuka.'}
          </span>
          <div>
            <button
              type="button"
              className={studioConfirm === 'end' ? 'live-end-btn' : 'live-start-btn'}
              disabled={unavailable || studioBusy}
              onClick={() => void onControlLiveStudio(studioConfirm)}
            >
              {studioBusy ? 'Memeriksa…' : studioConfirm === 'start' ? 'Konfirmasi mulai' : 'Konfirmasi akhiri'}
            </button>
            <button type="button" disabled={studioBusy} onClick={() => setStudioConfirm(null)}>Batal</button>
          </div>
        </div>
      )}

      <div className="cycle-control">
        <div className="cycle-summary">
          <strong>
            Siklus LIVE:{' '}
            {!cycleStatus || cycleStatus.phase === 'idle'
              ? 'OFF'
              : cycleStatus.phase === 'scheduled'
                ? 'TERJADWAL'
                : cycleStatus.phase === 'waiting_offline'
                  ? 'MENUNGGU OFFLINE'
                : cycleStatus.phase === 'live' || cycleStatus.phase === 'closing' || cycleStatus.phase === 'ending'
                  ? 'AKTIF'
                  : cycleStatus.phase === 'preparing_game'
                    ? 'MENYIAPKAN'
                    : cycleStatus.phase === 'completed'
                      ? 'SELESAI'
                      : cycleStatus.phase === 'stopped'
                        ? 'DIHENTIKAN'
                        : 'PERLU CEK'}
          </strong>
          {cycleActive && (
            <span>
              {cycleStatus?.executionMode === 'simulator' ? '🧪 Simulator · ' : ''}
              Sesi {cycleStatus?.round}/{cycleStatus?.total} · {cycleStatus?.scheduleMode === 'rest-interval' ? 'Mode Jeda' : 'Jam Tetap'} · {cycleStatus?.source === 'local-https' ? 'HTTPS lokal' : 'Tunnel'}
              {cycleStatus?.startAt ? ` · slot ${cycleStatus.startAt}` : ''}
              {cycleStatus?.remainingMs !== undefined ? ` · ${formatDuration(Math.ceil(cycleStatus.remainingMs / 1000))} menuju slot` : ''}
            </span>
          )}
        </div>
        <p>{cycleStatus?.detail ?? 'Loop tidak aktif. Atur jadwal sesi terbatas dengan jeda waktu atau jam mulai lokal.'}</p>
        {!cycleActive && savedCycleConfig && (
          <p className="cycle-wd-status">
            <strong>💾 Jadwal Tersimpan:</strong>{' '}
            {savedCycleConfig.executionMode === 'simulator' ? '🧪 Mode Simulator' : '📡 LIVE Studio'} · {savedCycleConfig.plan.length} sesi ·{' '}
            {savedCycleConfig.lowViewerPolicy?.enabled
              ? `Auto End Sepi ON (${savedCycleConfig.lowViewerPolicy.stages.map(s => s.afterMinutes).join('/')} mnt)`
              : 'Auto End Sepi OFF'}
          </p>
        )}
        {cycleActive && cycleStatus?.watchdog?.enabled && (
          <p className="cycle-wd-status">
            <strong>Auto End Sepi:</strong>{' '}
            {cycleStatus.watchdog.currentViewers !== null ? `${cycleStatus.watchdog.currentViewers} penonton · ` : ''}
            {cycleStatus.watchdog.detail}
          </p>
        )}
        {cycleActive ? (
          <button type="button" className="cycle-stop-btn" disabled={cycleBusy} onClick={onOpenCycleStopConfirm}>
            {cycleStatus?.phase === 'waiting_offline' ? 'Batalkan antrean' : 'Hentikan loop'}
          </button>
        ) : (
          <div className="live-cycle-actions">
            <button
              type="button"
              className="cycle-plan-btn"
              disabled={cycleBusy}
              onClick={onOpenCyclePlanner}
            >
              Atur jadwal loop…
            </button>
            {savedCycleConfig && onArmSavedCycle && (
              <button
                type="button"
                className="live-start-btn"
              disabled={cycleBusy || (savedCycleConfig.executionMode !== 'simulator' && studioStatus?.label !== 'offline' && studioStatus?.label !== 'live')}
                onClick={() => void onArmSavedCycle()}
              >
                {savedCycleConfig.executionMode === 'live-studio' && studioStatus?.label === 'live' ? '▶ Antrekan setelah LIVE berakhir' : '▶ Jalankan jadwal tersimpan'}
              </button>
            )}
          </div>
        )}
        {simulator && onSimulateViewers && (
          <div className="cycle-wd-status" style={{marginTop: '8px'}}>
            <strong>🧪 Simulasi Penonton Watchdog (Mode Simulator):</strong>{' '}
            <div className="chip-strip" style={{marginTop: '6px'}}>
              {[0, 3, 7, 15].map(n => (
                <button
                  key={n}
                  type="button"
                  className="mini-chip"
                  disabled={unavailable}
                  onClick={() => { setSimViewers(n); void onSimulateViewers(n) }}
                >
                  👥 {n} penonton
                </button>
              ))}
              <label className="sim-toggle" style={{marginLeft: '6px'}}>
                <input type="checkbox" checked={simHeartbeat} onChange={e => setSimHeartbeat(e.target.checked)}/>
                <span>Heartbeat 30d ({simViewers} org)</span>
              </label>
            </div>
          </div>
        )}
      </div>

      <div className="kill-note" style={{background: '#f4f8f6', color: '#134a43', border: '1px solid #cce0d9'}}>
        <strong>Standar Pasang LIVE Studio ({TIKTOK_STUDIO_STANDARD.canvasWidth}×{TIKTOK_STUDIO_STANDARD.canvasHeight} · {TIKTOK_STUDIO_STANDARD.aspectRatio} · Non-Admin):</strong>{' '}
        Pasang Browser Source penuh <code>{TIKTOK_STUDIO_STANDARD.canvasWidth}×{TIKTOK_STUDIO_STANDARD.canvasHeight}</code> (X:{TIKTOK_STUDIO_STANDARD.browserSourceX}, Y:{TIKTOK_STUDIO_STANDARD.browserSourceY}, tanpa crop/zoom). Tambahkan <code>?{TIKTOK_STUDIO_STANDARD.safeZoneQueryParam}</code> saat cek batas aman layar HP (atas {TIKTOK_STUDIO_STANDARD.phoneSafeZone.topReservedPct}%, samping {TIKTOK_STUDIO_STANDARD.phoneSafeZone.sideMarginPct}%, chat kiri-bawah kosong).
      </div>

      {killNote && <div className="kill-note">{killNote}</div>}
    </section>
  )
}
