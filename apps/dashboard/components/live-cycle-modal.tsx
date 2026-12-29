import type {CycleSource} from './live-studio-panel.tsx'

export type CycleRoundDraft = {
  startAt: string
  liveMinutes: number
  minimumRestMinutes: number
  gameId?: string
}

export function localDateTimeInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function defaultCyclePlan(): CycleRoundDraft[] {
  const first = new Date()
  first.setSeconds(0, 0)
  first.setHours(first.getHours() + 1)
  const second = new Date(first.getTime() + 90 * 60_000)
  return [
    {startAt: localDateTimeInput(first), liveMinutes: 60, minimumRestMinutes: 30},
    {startAt: localDateTimeInput(second), liveMinutes: 60, minimumRestMinutes: 60}
  ]
}

export function LiveCycleModals({
  cycleModalOpen,
  cycleStopConfirm,
  cycleBusy,
  cycleSource,
  setCycleSource,
  cycleDraft,
  setCycleDraft,
  localHttpsEnabled,
  games,
  onResizePlan,
  onArm,
  onStop,
  onCloseModal,
  onCloseStopConfirm
}: {
  cycleModalOpen: boolean
  cycleStopConfirm: boolean
  cycleBusy: boolean
  cycleSource: CycleSource
  setCycleSource: (v: CycleSource) => void
  cycleDraft: CycleRoundDraft[]
  setCycleDraft: (updater: (current: CycleRoundDraft[]) => CycleRoundDraft[]) => void
  localHttpsEnabled: boolean
  games?: {gameId: string; title: string}[]
  onResizePlan: (count: number) => void
  onArm: () => Promise<void>
  onStop: () => Promise<void>
  onCloseModal: () => void
  onCloseStopConfirm: () => void
}) {
  return (
    <>
      {cycleStopConfirm && (
        <div className="cycle-modal-backdrop">
          <section className="cycle-modal cycle-stop-modal" role="alertdialog" aria-modal="true" aria-label="Konfirmasi hentikan loop">
            <h3>Hentikan siklus LIVE?</h3>
            <p>
              Jika sedang menunggu slot, jadwal dibatalkan dan LIVE tetap offline. Jika LIVE sedang berjalan, game menyelesaikan closing lalu LIVE diakhiri; sesi berikutnya tidak dimulai.
            </p>
            <div className="cycle-modal-actions">
              <button type="button" disabled={cycleBusy} onClick={onCloseStopConfirm}>Kembali</button>
              <button type="button" className="cycle-stop-btn" disabled={cycleBusy} onClick={() => void onStop()}>
                {cycleBusy ? 'Memproses…' : 'Konfirmasi hentikan'}
              </button>
            </div>
          </section>
        </div>
      )}

      {cycleModalOpen && (
        <div className="cycle-modal-backdrop">
          <section className="cycle-modal" role="dialog" aria-modal="true" aria-labelledby="cycle-modal-title">
            <div className="cycle-modal-heading">
              <div>
                <h3 id="cycle-modal-title">Jadwalkan sesi LIVE</h3>
                <p>Jam komputer lokal: {Intl.DateTimeFormat().resolvedOptions().timeZone}</p>
              </div>
              <button type="button" aria-label="Tutup jadwal loop" onClick={onCloseModal}>×</button>
            </div>
            <label className="cycle-count-label">
              Sumber tampilan
              <select
                aria-label="Sumber tampilan"
                value={cycleSource}
                onChange={event => setCycleSource(event.target.value === 'local-https' ? 'local-https' : 'tunnel')}
              >
                <option value="local-https" disabled={!localHttpsEnabled}>
                  HTTPS Lokal (127.0.0.1){localHttpsEnabled ? '' : ' — jalankan setup:https'}
                </option>
                <option value="tunnel">Cloudflare Tunnel</option>
              </select>
            </label>
            <label className="cycle-count-label">
              Jumlah sesi LIVE
              <select
                aria-label="Jumlah sesi LIVE"
                value={cycleDraft.length}
                onChange={event => onResizePlan(Number(event.target.value))}
              >
                {Array.from({length: 11}, (_, index) => index + 2).map(count => (
                  <option key={count} value={count}>{count} sesi</option>
                ))}
              </select>
            </label>
            <div className="cycle-round-list">
              {cycleDraft.map((round, index) => (
                <fieldset className="cycle-round" key={index}>
                  <legend>LIVE sesi {index + 1}</legend>
                  {games && games.length > 0 && (
                    <label>
                      Game sesi {index + 1}
                      <select
                        aria-label={`Game sesi ${index + 1}`}
                        value={round.gameId ?? ''}
                        onChange={event => {
                          const val = event.target.value || undefined
                          setCycleDraft(current => current.map((item, i) => (i === index ? {...item, gameId: val} : item)))
                        }}
                      >
                        <option value="">Ikuti game aktif saat ini</option>
                        {games.map(g => (
                          <option key={g.gameId} value={g.gameId}>{g.title} ({g.gameId})</option>
                        ))}
                      </select>
                    </label>
                  )}
                  <label>
                    Jam mulai
                    <input
                      aria-label={`Jam mulai sesi ${index + 1}`}
                      type="datetime-local"
                      value={round.startAt}
                      onChange={event =>
                        setCycleDraft(current => current.map((item, i) => (i === index ? {...item, startAt: event.target.value} : item)))
                      }
                    />
                  </label>
                  <label>
                    Durasi LIVE (menit)
                    <input
                      aria-label={`Durasi LIVE sesi ${index + 1}`}
                      type="number"
                      min="1"
                      max="720"
                      step="1"
                      value={round.liveMinutes}
                      onChange={event =>
                        setCycleDraft(current => current.map((item, i) => (i === index ? {...item, liveMinutes: Number(event.target.value)} : item)))
                      }
                    />
                  </label>
                  <label>
                    Jeda minimum setelah sesi (menit)
                    <input
                      aria-label={`Jeda minimum sesi ${index + 1}`}
                      type="number"
                      min="1"
                      max="720"
                      step="1"
                      value={round.minimumRestMinutes}
                      disabled={index === cycleDraft.length - 1}
                      onChange={event =>
                        setCycleDraft(current => current.map((item, i) => (i === index ? {...item, minimumRestMinutes: Number(event.target.value)} : item)))
                      }
                    />
                  </label>
                  {index === cycleDraft.length - 1 && <small>Sesi terakhir mengakhiri loop; jeda setelahnya tidak dipakai.</small>}
                </fieldset>
              ))}
            </div>
            <p className="cycle-safety-copy">
              {cycleSource === 'local-https'
                ? 'Mode HTTPS lokal tidak membutuhkan tunnel. Pastikan Browser Source TikTok LIVE Studio memakai https://127.0.0.1:3210/game.html.'
                : 'Loop mulai hanya pada slot waktu yang dipilih. Game menjalankan closing sebelum LIVE diakhiri. Kalau slot terlewat, status LIVE tidak pasti, atau tunnel berubah, loop berhenti dan tidak start ulang.'}
            </p>
            <div className="cycle-modal-actions">
              <button type="button" disabled={cycleBusy} onClick={onCloseModal}>Batal</button>
              <button type="button" className="cycle-plan-btn" disabled={cycleBusy} onClick={() => void onArm()}>
                {cycleBusy ? 'Memeriksa…' : 'Arm jadwal terbatas'}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
