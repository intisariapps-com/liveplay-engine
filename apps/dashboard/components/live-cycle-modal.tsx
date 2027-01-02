import type {CycleSource} from './live-studio-panel.tsx'

export type CycleScheduleMode = 'fixed-clock' | 'rest-interval'
export type CycleExecutionMode = 'live-studio' | 'simulator'

export type SavedCycleConfig = {
  plan: readonly {startAt?: string; liveMinutes: number; minimumRestMinutes: number; gameId?: string}[]
  source: CycleSource
  scheduleMode: CycleScheduleMode
  startImmediately: boolean
  executionMode: CycleExecutionMode
  operatingWindow?: CycleOperatingWindowDraft
  lowViewerPolicy?: {
    enabled: boolean
    stages: [CycleLowViewerStageDraft, CycleLowViewerStageDraft, CycleLowViewerStageDraft]
    onEndAction: 'next-after-rest' | 'stop-cycle'
    lowViewerRestMinutes?: number
  }
  savedAt?: string
}

export function hydrateSavedCycle(saved: SavedCycleConfig) {
  const base = defaultCyclePlan()
  const p = saved.lowViewerPolicy
  return {
    draft: saved.plan.map((r, i) => ({startAt: r.startAt ?? base[i]?.startAt ?? base[0].startAt, liveMinutes: r.liveMinutes, minimumRestMinutes: r.minimumRestMinutes, ...(r.gameId ? {gameId: r.gameId} : {})})),
    source: saved.source,
    mode: saved.scheduleMode,
    executionMode: saved.executionMode,
    startImmediately: saved.startImmediately,
    operatingWindow: saved.operatingWindow ?? defaultOperatingWindowDraft(),
    lowViewer: p
      ? {enabled: p.enabled, stages: p.stages, onEndAction: p.onEndAction, useCustomRest: Boolean(p.lowViewerRestMinutes), lowViewerRestMinutes: p.lowViewerRestMinutes ?? 15}
      : defaultLowViewerPolicyDraft()
  }
}

export function buildLiveCyclePayload(args: {
  confirm?: boolean
  cycleDraft: CycleRoundDraft[]
  cycleSource: CycleSource
  cycleMode: CycleScheduleMode
  cycleExecutionMode: CycleExecutionMode
  cycleStartImmediately: boolean
  cycleOperatingWindow: CycleOperatingWindowDraft
  cycleLowViewer: CycleLowViewerPolicyDraft
}) {
  const {confirm, cycleDraft, cycleSource, cycleMode, cycleExecutionMode, cycleStartImmediately, cycleOperatingWindow, cycleLowViewer} = args
  return {
    ...(confirm ? {confirm: true} : {}),
    plan: cycleMode === 'rest-interval'
      ? cycleDraft.map((r, i) => ({
          liveMinutes: r.liveMinutes,
          minimumRestMinutes: r.minimumRestMinutes,
          ...(r.gameId ? {gameId: r.gameId} : {}),
          ...(i === 0 && !cycleStartImmediately ? {startAt: r.startAt} : {})
        }))
      : cycleDraft,
    source: cycleSource,
    scheduleMode: cycleMode,
    executionMode: cycleExecutionMode,
    ...(cycleMode === 'rest-interval' ? {startImmediately: cycleStartImmediately} : {}),
    ...(cycleMode === 'rest-interval' && cycleOperatingWindow.enabled ? {operatingWindow: cycleOperatingWindow} : {}),
    ...(cycleLowViewer.enabled ? {
      lowViewerPolicy: {
        enabled: true,
        stages: cycleLowViewer.stages,
        onEndAction: cycleLowViewer.onEndAction,
        ...(cycleMode === 'rest-interval' && cycleLowViewer.onEndAction === 'next-after-rest' && cycleLowViewer.useCustomRest
          ? {lowViewerRestMinutes: cycleLowViewer.lowViewerRestMinutes}
          : {})
      }
    } : {})
  }
}

export type CycleOperatingWindowDraft = {
  enabled: boolean
  openTime: string
  closeTime: string
  outsideAction: 'stop' | 'wait-open'
}

export type CycleLowViewerStageDraft = {
  afterMinutes: number
  minViewers: number
  enabled: boolean
}

export type CycleLowViewerPolicyDraft = {
  enabled: boolean
  stages: [CycleLowViewerStageDraft, CycleLowViewerStageDraft, CycleLowViewerStageDraft]
  onEndAction: 'next-after-rest' | 'stop-cycle'
  useCustomRest: boolean
  lowViewerRestMinutes: number
}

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

export function defaultOperatingWindowDraft(): CycleOperatingWindowDraft {
  return {enabled: false, openTime: '08:00', closeTime: '23:00', outsideAction: 'stop'}
}

export function defaultLowViewerPolicyDraft(): CycleLowViewerPolicyDraft {
  return {
    enabled: false,
    stages: [
      {afterMinutes: 10, minViewers: 5, enabled: true},
      {afterMinutes: 20, minViewers: 8, enabled: true},
      {afterMinutes: 30, minViewers: 10, enabled: true}
    ],
    onEndAction: 'next-after-rest',
    useCustomRest: false,
    lowViewerRestMinutes: 15
  }
}

const REST_PRESETS: readonly [number, string][] = [
  [15, '15 mnt'],
  [30, '30 mnt'],
  [60, '1 jam'],
  [120, '2 jam'],
  [180, '3 jam']
]

function splitHM(totalMinutes: number): {h: number; m: number} {
  const safe = Math.max(1, Math.min(1440, Math.floor(totalMinutes || 1)))
  return {h: Math.floor(safe / 60), m: safe % 60}
}

function joinHM(h: number, m: number): number {
  const hours = Math.max(0, Math.min(24, Math.floor(h || 0)))
  const mins = Math.max(0, Math.min(59, Math.floor(m || 0)))
  return Math.max(1, Math.min(1440, hours * 60 + mins))
}

export function LiveCycleModals({
  cycleModalOpen,
  cycleStopConfirm,
  cycleWaitingOffline,
  cycleBusy,
  cycleSource,
  setCycleSource,
  cycleMode,
  setCycleMode,
  cycleExecutionMode,
  studioStatusLabel,
  setCycleExecutionMode,
  cycleStartImmediately,
  setCycleStartImmediately,
  cycleOperatingWindow,
  setCycleOperatingWindow,
  cycleLowViewer,
  setCycleLowViewer,
  cycleDraft,
  setCycleDraft,
  localHttpsEnabled,
  games,
  onResizePlan,
  onSave,
  onArm,
  onStop,
  onCloseModal,
  onCloseStopConfirm
}: {
  cycleModalOpen: boolean
  cycleStopConfirm: boolean
  cycleWaitingOffline: boolean
  cycleBusy: boolean
  cycleSource: CycleSource
  setCycleSource: (v: CycleSource) => void
  cycleMode: CycleScheduleMode
  setCycleMode: (v: CycleScheduleMode) => void
  cycleExecutionMode: CycleExecutionMode
  studioStatusLabel: 'offline' | 'paused' | 'live' | 'unknown'
  setCycleExecutionMode: (v: CycleExecutionMode) => void
  cycleStartImmediately: boolean
  setCycleStartImmediately: (v: boolean) => void
  cycleOperatingWindow: CycleOperatingWindowDraft
  setCycleOperatingWindow: (updater: (cur: CycleOperatingWindowDraft) => CycleOperatingWindowDraft) => void
  cycleLowViewer: CycleLowViewerPolicyDraft
  setCycleLowViewer: (updater: (cur: CycleLowViewerPolicyDraft) => CycleLowViewerPolicyDraft) => void
  cycleDraft: CycleRoundDraft[]
  setCycleDraft: (updater: (current: CycleRoundDraft[]) => CycleRoundDraft[]) => void
  localHttpsEnabled: boolean
  games?: {gameId: string; title: string}[]
  onResizePlan: (count: number) => void
  onSave: () => Promise<void>
  onArm: () => Promise<void>
  onStop: () => Promise<void>
  onCloseModal: () => void
  onCloseStopConfirm: () => void
}) {
  const minSessions = cycleMode === 'rest-interval' ? 1 : 2
  const customRestHM = splitHM(cycleLowViewer.lowViewerRestMinutes)

  function applyWatchdogPreset(mins: [number, number, number]) {
    setCycleLowViewer(cur => ({
      ...cur,
      stages: [
        {...cur.stages[0], afterMinutes: mins[0], enabled: true},
        {...cur.stages[1], afterMinutes: mins[1], enabled: true},
        {...cur.stages[2], afterMinutes: mins[2], enabled: true}
      ]
    }))
  }

  return (
    <>
      {cycleStopConfirm && (
        <div className="cycle-modal-backdrop">
          <section className="cycle-modal cycle-stop-modal" role="alertdialog" aria-modal="true" aria-label={cycleWaitingOffline ? 'Konfirmasi batalkan antrean' : 'Konfirmasi hentikan loop'}>
            <h3>{cycleWaitingOffline ? 'Batalkan antrean LIVE?' : 'Hentikan siklus LIVE?'}</h3>
            <p>
              {cycleWaitingOffline
                ? 'Antrean dibatalkan. Siaran LIVE yang sedang berjalan dan game saat ini tetap dibiarkan.'
                : 'Jika sedang menunggu slot, jadwal dibatalkan dan LIVE tetap offline. Jika LIVE sedang berjalan, game menyelesaikan closing lalu LIVE diakhiri; sesi berikutnya tidak dimulai.'}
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

            <div className="cycle-top-grid">
              <label className="cycle-count-label">
                Sumber tampilan
                <select
                  aria-label="Sumber tampilan"
                  value={cycleSource}
                  onChange={event => setCycleSource(event.target.value === 'local-https' ? 'local-https' : 'tunnel')}
                >
                  <option value="local-https" disabled={!localHttpsEnabled}>
                    HTTPS Lokal (127.0.0.1){localHttpsEnabled ? '' : ' — siapkan di Pengaturan Aplikasi'}
                  </option>
                  <option value="tunnel">Cloudflare Tunnel</option>
                </select>
              </label>
              <label className="cycle-count-label">
                Jumlah sesi LIVE
                <select
                  aria-label="Jumlah sesi LIVE"
                  value={Math.max(minSessions, cycleDraft.length)}
                  onChange={event => onResizePlan(Number(event.target.value))}
                >
                  {Array.from({length: 13 - minSessions}, (_, index) => index + minSessions).map(count => (
                    <option key={count} value={count}>{count} sesi</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="cycle-section">
              <div className="cycle-section-title">Mode Jadwal</div>
              <div className="cycle-mode-row" role="radiogroup" aria-label="Mode jadwal siklus LIVE">
                <label className={'cycle-mode-pill' + (cycleMode === 'rest-interval' ? ' active' : '')}>
                  <input
                    type="radio"
                    name="cycle-schedule-mode"
                    checked={cycleMode === 'rest-interval'}
                    onChange={() => setCycleMode('rest-interval')}
                  />
                  <span><strong>Jeda Waktu</strong> <small>(otomatis setelah jeda jam/menit)</small></span>
                </label>
                <label className={'cycle-mode-pill' + (cycleMode === 'fixed-clock' ? ' active' : '')}>
                  <input
                    type="radio"
                    name="cycle-schedule-mode"
                    checked={cycleMode === 'fixed-clock'}
                    onChange={() => {
                      setCycleMode('fixed-clock')
                      if (cycleDraft.length < 2) onResizePlan(2)
                    }}
                  />
                  <span><strong>Waktu Tertentu</strong> <small>(jam kalender tiap sesi)</small></span>
                </label>
              </div>

              {cycleMode === 'rest-interval' && (
                <div className="cycle-sub-options">
                  <label className="cycle-check-inline">
                    <input
                      type="checkbox"
                      checked={cycleStartImmediately}
                      onChange={e => setCycleStartImmediately(e.target.checked)}
                    />
                    <span>Mulai sesi 1 langsung saat jadwal diaktifkan (hitung mundur aman 5 detik)</span>
                  </label>
                  <label className="cycle-check-inline">
                    <input
                      type="checkbox"
                      checked={cycleOperatingWindow.enabled}
                      onChange={e => setCycleOperatingWindow(cur => ({...cur, enabled: e.target.checked}))}
                    />
                    <span>Batasi jam buka–tutup operasional (opsional)</span>
                  </label>
                  {cycleOperatingWindow.enabled && (
                    <div className="cycle-op-window">
                      <label>
                        Jam buka
                        <input
                          type="time"
                          aria-label="Jam buka operasional"
                          value={cycleOperatingWindow.openTime}
                          onChange={e => setCycleOperatingWindow(cur => ({...cur, openTime: e.target.value}))}
                        />
                      </label>
                      <label>
                        Jam tutup
                        <input
                          type="time"
                          aria-label="Jam tutup operasional"
                          value={cycleOperatingWindow.closeTime}
                          onChange={e => setCycleOperatingWindow(cur => ({...cur, closeTime: e.target.value}))}
                        />
                      </label>
                      <label>
                        Jika lewat jam tutup
                        <select
                          aria-label="Aksi saat di luar jam operasional"
                          value={cycleOperatingWindow.outsideAction}
                          onChange={e => setCycleOperatingWindow(cur => ({...cur, outsideAction: e.target.value === 'wait-open' ? 'wait-open' : 'stop'}))}
                        >
                          <option value="stop">Berhenti aman</option>
                          <option value="wait-open">Tunggu jam buka berikutnya</option>
                        </select>
                      </label>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="cycle-round-list">
              {cycleDraft.map((round, index) => {
                const restHM = splitHM(round.minimumRestMinutes)
                const isLast = index === cycleDraft.length - 1
                return (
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

                    {(cycleMode === 'fixed-clock' || (index === 0 && !cycleStartImmediately)) && (
                      <label>
                        {cycleMode === 'rest-interval' ? 'Jam mulai sesi 1' : 'Jam mulai'}
                        <input
                          aria-label={`Jam mulai sesi ${index + 1}`}
                          type="datetime-local"
                          value={round.startAt}
                          onChange={event =>
                            setCycleDraft(current => current.map((item, i) => (i === index ? {...item, startAt: event.target.value} : item)))
                          }
                        />
                      </label>
                    )}
                    {cycleMode === 'rest-interval' && index === 0 && cycleStartImmediately && (
                      <small>Sesi 1 mulai otomatis 5 detik setelah klik Arm jadwal.</small>
                    )}
                    {cycleMode === 'rest-interval' && index > 0 && (
                      <small>Mulai otomatis setelah jeda sesi {index} selesai.</small>
                    )}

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

                    <div className="cycle-rest-block">
                      <span className="cycle-rest-label">
                        {cycleMode === 'rest-interval' ? 'Jeda istirahat setelah sesi' : 'Jeda minimum setelah sesi'}
                      </span>
                      <div className="cycle-rest-inputs">
                        <label>
                          Jam
                          <input
                            aria-label={`Jeda jam sesi ${index + 1}`}
                            type="number"
                            min="0"
                            max="24"
                            step="1"
                            disabled={isLast}
                            value={restHM.h}
                            onChange={e => {
                              const nextMin = joinHM(Number(e.target.value), restHM.m)
                              setCycleDraft(current => current.map((item, i) => (i === index ? {...item, minimumRestMinutes: nextMin} : item)))
                            }}
                          />
                        </label>
                        <label>
                          Menit
                          <input
                            aria-label={`Jeda menit sesi ${index + 1}`}
                            type="number"
                            min="0"
                            max="59"
                            step="1"
                            disabled={isLast}
                            value={restHM.m}
                            onChange={e => {
                              const nextMin = joinHM(restHM.h, Number(e.target.value))
                              setCycleDraft(current => current.map((item, i) => (i === index ? {...item, minimumRestMinutes: nextMin} : item)))
                            }}
                          />
                        </label>
                      </div>
                      {!isLast && (
                        <div className="cycle-preset-row">
                          {REST_PRESETS.map(([mins, lbl]) => (
                            <button
                              key={mins}
                              type="button"
                              className={'cycle-preset-btn' + (round.minimumRestMinutes === mins ? ' active' : '')}
                              onClick={() => setCycleDraft(current => current.map((item, i) => (i === index ? {...item, minimumRestMinutes: mins} : item)))}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    {isLast && <small>Sesi terakhir mengakhiri loop; jeda setelahnya tidak dipakai.</small>}
                  </fieldset>
                )
              })}
            </div>

            <div className="cycle-section cycle-wd-section">
              <label className="cycle-check-inline cycle-wd-toggle">
                <input
                  type="checkbox"
                  checked={cycleLowViewer.enabled}
                  onChange={e => setCycleLowViewer(cur => ({...cur, enabled: e.target.checked}))}
                />
                <span>
                  <strong>Auto End LIVE saat Sepi (Opsional)</strong>
                  <small> — pantau penonton berkala + TTS ajakan share/tap-tap sebelum menutup LIVE</small>
                </span>
              </label>

              {cycleLowViewer.enabled && (
                <div className="cycle-wd-body">
                  <div className="cycle-preset-row">
                    <span>Preset menit cek:</span>
                    <button type="button" className="cycle-preset-btn" onClick={() => applyWatchdogPreset([1, 2, 3])}>🧪 1 / 2 / 3 mnt</button>
                    <button type="button" className="cycle-preset-btn" onClick={() => applyWatchdogPreset([5, 10, 15])}>5 / 10 / 15 mnt</button>
                    <button type="button" className="cycle-preset-btn" onClick={() => applyWatchdogPreset([10, 20, 30])}>10 / 20 / 30 mnt</button>
                    <button type="button" className="cycle-preset-btn" onClick={() => applyWatchdogPreset([15, 30, 45])}>15 / 30 / 45 mnt</button>
                  </div>

                  {([0, 1, 2] as const).map(idx => {
                    const st = cycleLowViewer.stages[idx]
                    const stageTitles = [
                      'Cek 1 · TTS Ajakan Share & Tap',
                      'Cek 2 · TTS Dorongan Akhir',
                      'Cek 3 · TTS Pamit + End LIVE'
                    ]
                    return (
                      <div className="cycle-wd-stage" key={idx}>
                        <label className="cycle-check-inline">
                          <input
                            type="checkbox"
                            checked={idx === 2 ? true : st.enabled}
                            disabled={idx === 2}
                            onChange={e => setCycleLowViewer(cur => {
                              const nextStages = [...cur.stages] as CycleLowViewerPolicyDraft['stages']
                              nextStages[idx] = {...nextStages[idx], enabled: e.target.checked}
                              return {...cur, stages: nextStages}
                            })}
                          />
                          <strong>{stageTitles[idx]}</strong>
                        </label>
                        <div className="cycle-wd-inputs">
                          <label>
                            Menit ke-
                            <input
                              type="number"
                              min="1"
                              max="720"
                              step="1"
                              aria-label={`Menit cek ${idx + 1}`}
                              disabled={idx < 2 && !st.enabled}
                              value={st.afterMinutes}
                              onChange={e => setCycleLowViewer(cur => {
                                const nextStages = [...cur.stages] as CycleLowViewerPolicyDraft['stages']
                                nextStages[idx] = {...nextStages[idx], afterMinutes: Number(e.target.value)}
                                return {...cur, stages: nextStages}
                              })}
                            />
                          </label>
                          <label>
                            Jika penonton &lt;
                            <input
                              type="number"
                              min="1"
                              max="100000"
                              step="1"
                              aria-label={`Minimal penonton cek ${idx + 1}`}
                              disabled={idx < 2 && !st.enabled}
                              value={st.minViewers}
                              onChange={e => setCycleLowViewer(cur => {
                                const nextStages = [...cur.stages] as CycleLowViewerPolicyDraft['stages']
                                nextStages[idx] = {...nextStages[idx], minViewers: Number(e.target.value)}
                                return {...cur, stages: nextStages}
                              })}
                            />
                          </label>
                        </div>
                      </div>
                    )
                  })}

                  <div className="cycle-wd-after">
                    <label>
                      Setelah Auto End karena sepi:
                      <select
                        aria-label="Aksi setelah Auto End saat sepi"
                        value={cycleLowViewer.onEndAction}
                        onChange={e => setCycleLowViewer(cur => ({
                          ...cur,
                          onEndAction: e.target.value === 'stop-cycle' ? 'stop-cycle' : 'next-after-rest'
                        }))}
                      >
                        <option value="next-after-rest">Istirahat sesuai jeda lalu lanjut sesi berikutnya</option>
                        <option value="stop-cycle">Hentikan seluruh siklus LIVE</option>
                      </select>
                    </label>
                    {cycleMode === 'rest-interval' && cycleLowViewer.onEndAction === 'next-after-rest' && (
                      <div className="cycle-sub-options">
                        <label className="cycle-check-inline">
                          <input
                            type="checkbox"
                            checked={cycleLowViewer.useCustomRest}
                            onChange={e => setCycleLowViewer(cur => ({...cur, useCustomRest: e.target.checked}))}
                          />
                          <span>Pakai jeda khusus saat tutup karena sepi</span>
                        </label>
                        {cycleLowViewer.useCustomRest && (
                          <div className="cycle-rest-inputs">
                            <label>
                              Jam
                              <input
                                type="number"
                                min="0"
                                max="24"
                                step="1"
                                value={customRestHM.h}
                                onChange={e => setCycleLowViewer(cur => ({...cur, lowViewerRestMinutes: joinHM(Number(e.target.value), customRestHM.m)}))}
                              />
                            </label>
                            <label>
                              Menit
                              <input
                                type="number"
                                min="0"
                                max="59"
                                step="1"
                                value={customRestHM.m}
                                onChange={e => setCycleLowViewer(cur => ({...cur, lowViewerRestMinutes: joinHM(customRestHM.h, Number(e.target.value))}))}
                              />
                            </label>
                          </div>
                        )}
                      </div>
                    )}
                    <small>Pengaman aktif: tidak akan mematikan LIVE jika data penonton TikFinity belum masuk atau terputus (&gt; 2 menit), dan otomatis batal jika penonton naik kembali.</small>
                  </div>
                </div>
              )}
            </div>

            <div className="cycle-section">
              <label>
                Target Eksekusi Siklus
                <select
                  aria-label="Target eksekusi siklus"
                  value={cycleExecutionMode}
                  onChange={e => setCycleExecutionMode(e.target.value === 'simulator' ? 'simulator' : 'live-studio')}
                >
                  <option value="live-studio">📡 Mode LIVE Nyata (TikTok LIVE Studio)</option>
                  <option value="simulator">🧪 Mode Simulator (Uji Lokal Tanpa LIVE Studio)</option>
                </select>
              </label>
            </div>

            <p className="cycle-safety-copy">
              {cycleExecutionMode === 'simulator'
                ? 'Mode Simulator menjalankan siklus sesi, pergantian game, & Auto End saat Sepi secara lokal tanpa menyentuh TikTok LIVE Studio. Kirim angka penonton dari panel Simulasi Penonton di Tab 5.'
                : cycleSource === 'local-https'
                  ? 'Mode HTTPS lokal tidak membutuhkan tunnel. Pastikan Browser Source TikTok LIVE Studio memakai https://127.0.0.1:3210/game.html.'
                  : 'Game menjalankan closing 30 detik sebelum LIVE diakhiri resmi via Stream Deck. Kalau status LIVE tidak pasti atau tunnel berubah, loop berhenti aman.'}
            </p>
            <div className="cycle-modal-actions">
              <button type="button" disabled={cycleBusy} onClick={onCloseModal}>Batal</button>
              <button type="button" disabled={cycleBusy} onClick={() => void onSave()}>
                💾 Simpan jadwal
              </button>
              <button type="button" className="cycle-plan-btn" disabled={cycleBusy || (cycleExecutionMode === 'live-studio' && studioStatusLabel !== 'offline' && studioStatusLabel !== 'live')} onClick={() => void onArm()}>
                {cycleBusy ? 'Memeriksa…' : cycleExecutionMode === 'simulator' ? '▶ Simpan & Uji Simulator' : studioStatusLabel === 'live' ? '▶ Simpan & Antrekan setelah LIVE' : '▶ Simpan & Jalankan jadwal'}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
