import {useEffect, useRef, useState} from 'react'
import {createGiftSequenceRunner, type GiftCatalogItem, type GiftSequenceProgress} from './gift-sequence.ts'

const INTERVAL_OPTIONS = [
  [3000, 'Jeda 3 dtk'],
  [4500, 'Jeda 4,5 dtk'],
  [6000, 'Jeda 6 dtk']
] as const

export function GiftSequencePanel({
  catalog,
  disabled,
  canRunSequence,
  onSendGift
}: {
  catalog: readonly GiftCatalogItem[]
  disabled: boolean
  canRunSequence: boolean
  onSendGift: (key: string) => Promise<void> | void
}) {
  const [intervalMs, setIntervalMs] = useState<number>(4500)
  const [progress, setProgress] = useState<GiftSequenceProgress>({
    running: false,
    currentIndex: 0,
    total: catalog.length,
    currentLabel: ''
  })
  const runnerRef = useRef<ReturnType<typeof createGiftSequenceRunner<GiftCatalogItem>> | null>(null)
  const onSendRef = useRef(onSendGift)
  onSendRef.current = onSendGift

  // Hentikan urutan otomatis jika sesi jeda, tutup, reset, atau komponen di-unmount
  useEffect(() => {
    if (!canRunSequence && runnerRef.current?.isRunning()) {
      runnerRef.current.stop()
    }
  }, [canRunSequence])

  useEffect(() => () => {
    runnerRef.current?.stop()
  }, [])

  function startSequence() {
    if (!canRunSequence || runnerRef.current?.isRunning()) return
    const runner = createGiftSequenceRunner({
      items: catalog,
      intervalMs,
      onSend: item => onSendRef.current(item.key),
      onProgress: setProgress
    })
    runnerRef.current = runner
    void runner.start()
  }

  function stopSequence() {
    runnerRef.current?.stop()
  }

  const pct = progress.running && progress.total > 0
    ? Math.round((progress.currentIndex / progress.total) * 100)
    : 0

  return (
    <div className="gift-catalog">
      <div className="gift-seq-head">
        <div>
          <h3>Daftar Gift Terstruktur ({catalog.length} Trigger)</h3>
          <p>Uji satuan atau kirim berurutan (1→{catalog.length}). Nama &amp; harga koin LIVE belum diverifikasi (angka di bawah adalah estimasi simulasi).</p>
        </div>
        <div className="gift-seq-controls">
          <select
            aria-label="Jeda kirim gift berurutan"
            value={intervalMs}
            disabled={progress.running || !canRunSequence}
            onChange={e => setIntervalMs(Number(e.target.value))}
          >
            {INTERVAL_OPTIONS.map(([ms, lbl]) => <option key={ms} value={ms}>{lbl}</option>)}
          </select>
          {progress.running ? (
            <button type="button" className="gift-seq-stop" onClick={stopSequence}>
              ⏹ Hentikan ({progress.currentIndex}/{progress.total})
            </button>
          ) : (
            <button
              type="button"
              className="gift-seq-play"
              disabled={!canRunSequence || !catalog.length}
              onClick={startSequence}
            >
              ▶ Kirim Berurutan (1→{catalog.length})
            </button>
          )}
        </div>
      </div>

      {progress.running && (
        <div className="gift-seq-progress" role="status">
          <div className="gift-seq-meta">
            <span>Mengirim #{String(progress.currentIndex).padStart(2, '0')} · <strong>{progress.currentLabel}</strong></span>
            <span>{progress.currentIndex} / {progress.total} ({pct}%)</span>
          </div>
          <div className="gift-seq-track"><div className="gift-seq-fill" style={{width: `${pct}%`}}/></div>
        </div>
      )}

      <div className="gift-grid">
        {catalog.map((g, idx) => {
          const isCurrent = progress.running && progress.currentIndex === idx + 1
          return (
            <button
              key={g.key}
              type="button"
              className={isCurrent ? 'gift-item active-seq' : 'gift-item'}
              disabled={disabled}
              onClick={() => void onSendGift(g.key)}
            >
              <span className="gi-top">
                <small className="gi-num">#{String(idx + 1).padStart(2, '0')}</small>
                <span className="gi-name">{g.icon} {g.label}</span>
              </span>
              <span className="gi-sub">{g.triggerName} → {g.fxShort} · ~{g.estimateCoins} koin</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
