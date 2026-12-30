import {useEffect, useRef, useState} from 'react'
import {
  advanceGiftCursor,
  createGiftSequenceRunner,
  type GiftCatalogItem,
  type GiftSequenceProgress
} from './gift-sequence.ts'

const INTERVAL_OPTIONS = [
  [3000, '3 dtk'],
  [4500, '4,5 dtk'],
  [6000, '6 dtk']
] as const

export function GiftSequencePanel({
  catalog,
  nextIndex,
  testedKeys,
  disabled,
  canRunSequence,
  pendingQueueCount = 0,
  onSendGiftAt,
  onSendNextSequential,
  onStopSequence,
  onResetTested
}: {
  catalog: readonly GiftCatalogItem[]
  nextIndex: number
  testedKeys: ReadonlySet<string>
  disabled: boolean
  canRunSequence: boolean
  pendingQueueCount?: number
  onSendGiftAt: (index: number) => Promise<void> | void
  onSendNextSequential: () => Promise<void> | void
  onStopSequence?: () => Promise<void> | void
  onResetTested: () => void
}) {
  const [intervalMs, setIntervalMs] = useState<number>(4500)
  const [progress, setProgress] = useState<GiftSequenceProgress>({
    running: false,
    currentIndex: 0,
    total: catalog.length,
    currentLabel: ''
  })
  const runnerRef = useRef<ReturnType<typeof createGiftSequenceRunner<GiftCatalogItem>> | null>(null)
  const onSendAtRef = useRef(onSendGiftAt)
  onSendAtRef.current = onSendGiftAt

  useEffect(() => {
    if (!canRunSequence && runnerRef.current?.isRunning()) {
      runnerRef.current.stop()
      runnerRef.current = null
      setProgress({running: false, currentIndex: 0, total: catalog.length, currentLabel: ''})
    }
  }, [canRunSequence, catalog.length])

  useEffect(() => () => {
    runnerRef.current?.stop()
    runnerRef.current = null
  }, [])

  function startSequence() {
    if (!canRunSequence || runnerRef.current?.isRunning()) return
    const runner = createGiftSequenceRunner({
      items: catalog,
      intervalMs,
      onSend: (_item, idx) => onSendAtRef.current(idx),
      onProgress: state => {
        if (runnerRef.current !== runner) return
        setProgress(state)
        if (!state.running) runnerRef.current = null
      }
    })
    runnerRef.current = runner
    void runner.start()
  }

  function stopSequence() {
    const activeRunner = runnerRef.current
    runnerRef.current = null
    activeRunner?.stop()
    setProgress({running: false, currentIndex: 0, total: catalog.length, currentLabel: ''})
    void onStopSequence?.()
  }

  const pct = progress.running && progress.total > 0
    ? Math.round((progress.currentIndex / progress.total) * 100)
    : 0
  const nextItem = catalog[nextIndex] ?? catalog[0]

  return (
    <div className="gift-catalog">
      <div className="gift-seq-head">
        <div className="gift-seq-title">
          <h3>Daftar {catalog.length} Gift Berurutan</h3>
          <span className="gift-tested-pill" title="Jumlah animasi gift yang sudah dikirim pada sesi ini">
            Dicoba: {testedKeys.size}/{catalog.length} ✓
          </span>
          {testedKeys.size > 0 && (
            <button type="button" className="gift-reset-check" onClick={onResetTested}>Ulang #01</button>
          )}
        </div>
        <div className="gift-seq-controls">
          <span className="gift-next-tag" title="Urutan gift berikutnya">
            ⏭ #{String(nextIndex + 1).padStart(2, '0')} {nextItem?.label}
          </span>
          <button
            type="button"
            className="gift-next-btn"
            disabled={!canRunSequence || progress.running || !nextItem}
            title={`Kirim Hadiah berikutnya (#${String(nextIndex + 1).padStart(2, '0')} ${nextItem?.label ?? ''}) secara berurutan`}
            onClick={() => void onSendNextSequential()}
          >
            Hadiah
          </button>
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
              ⏹ Stop ({progress.currentIndex}/{progress.total})
            </button>
          ) : (
            <>
              <button
                type="button"
                className="gift-seq-play"
                disabled={!canRunSequence || !catalog.length}
                onClick={startSequence}
              >
                ▶ Auto 1→{catalog.length}
              </button>
              {pendingQueueCount > 0 && onStopSequence && (
                <button
                  type="button"
                  className="gift-seq-stop"
                  title="Hentikan gift yang masih aktif dan kosongkan antrean di layar"
                  onClick={stopSequence}
                >
                  ⏹ Stop Gift ({pendingQueueCount})
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <p className="gift-note-line">
        Katalog 6-Tier Psikologi Saweran resmi (<code>1–44.999</code> koin). Klik ⏭ untuk kirim urut #01→#{catalog.length} atau ketik <code>#1</code>–<code>#{catalog.length}</code>.
      </p>

      {progress.running && (
        <div className="gift-seq-progress" role="status">
          <div className="gift-seq-meta">
            <span>Auto #{String(progress.currentIndex).padStart(2, '0')} · <strong>{progress.currentLabel}</strong></span>
            <span>{progress.currentIndex}/{progress.total} ({pct}%)</span>
          </div>
          <div className="gift-seq-track"><div className="gift-seq-fill" style={{width: `${pct}%`}}/></div>
        </div>
      )}

      <div className="gift-grid">
        {catalog.map((g, idx) => {
          const isSeqActive = progress.running && progress.currentIndex === idx + 1
          const isNext = !progress.running && nextIndex === idx
          const isTested = testedKeys.has(g.key)
          const cls = isSeqActive
            ? 'gift-item active-seq'
            : isNext
              ? 'gift-item is-next'
              : isTested
                ? 'gift-item is-tested'
                : 'gift-item'
          return (
            <button
              key={g.key}
              type="button"
              className={cls}
              disabled={disabled}
              title={`#${String(idx + 1).padStart(2, '0')} ${g.label} (${g.triggerName} → Animasi yang dipakai: ${g.fxShort}, ${g.estimateCoins} koin)`}
              onClick={() => void onSendGiftAt(idx)}
            >
              <span className="gi-top">
                <small className="gi-num">#{String(idx + 1).padStart(2, '0')}</small>
                <span className="gi-name">{g.icon} {g.label}</span>
                {isTested && <span className="gi-done" aria-label="Sudah dicoba">✓</span>}
              </span>
              <span className="gi-sub">Animasi yang dipakai: {g.fxShort} · {g.estimateCoins.toLocaleString('id-ID')} koin</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export {advanceGiftCursor}
