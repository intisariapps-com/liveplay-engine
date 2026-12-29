import type {RefObject} from 'react'
import type {Operator} from '../config.ts'

function Icon({path}: {path: string}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>
}

export function PreviewAside({
  isEmptySlot,
  activeServerGameId,
  operator,
  previewVisible,
  togglePreviewVisible,
  previewName,
  iframeRef,
  previewSound,
  togglePreviewSound,
  camMode,
  selectCamMode,
  shareUrl,
  copyLabel,
  setCopiedFlash,
  recRemaining,
  recPreparing,
  simulator,
  toggleRecording,
  recInfo,
  onBackToActive
}: {
  isEmptySlot: boolean
  activeServerGameId: string
  operator?: Operator
  previewVisible: boolean
  togglePreviewVisible: () => void
  previewName: string
  iframeRef: RefObject<HTMLIFrameElement | null>
  previewSound: boolean
  togglePreviewSound: () => void
  camMode: 'default' | 'iso' | 'closeup' | 'orbit'
  selectCamMode: (m: 'default' | 'iso' | 'closeup' | 'orbit') => void
  shareUrl: string
  copyLabel: string
  setCopiedFlash: (v: boolean) => void
  recRemaining: number | null
  recPreparing: boolean
  simulator: boolean
  toggleRecording: () => Promise<void>
  recInfo: {text: string; downloadUrl?: string} | null
  onBackToActive: () => void
}) {
  return (
    <aside>
      <div className="row preview-top">
        <h2>Pratinjau 9:16</h2>
        <button type="button" className="preview-toggle" aria-pressed={!previewVisible} onClick={togglePreviewVisible}>
          {previewVisible ? 'Sembunyikan' : 'Tampilkan'}
        </button>
      </div>

      <div className="preview-stage">
        {isEmptySlot ? (
          <div className="preview-off">
            <p>Slot game baru belum memiliki layar pratinjau 9:16.</p>
            <button type="button" onClick={onBackToActive}>Kembali ke game aktif</button>
          </div>
        ) : previewVisible ? (
          <iframe
            key={`preview-${activeServerGameId}`}
            ref={iframeRef}
            name={previewName}
            title={operator?.gameTitle ?? 'LivePlay 3D'}
            src={`/game?g=${encodeURIComponent(activeServerGameId)}&preview=1`}
            onLoad={() => {
              if (previewSound) {
                iframeRef.current?.contentWindow?.postMessage({type: 'liveplay:preview-audio', enabled: true}, location.origin)
              }
              if (camMode !== 'default') {
                iframeRef.current?.contentWindow?.postMessage({type: 'liveplay:camera-mode', mode: camMode}, location.origin)
              }
            }}
          />
        ) : (
          <div className="preview-off">
            <p>Pratinjau 3D disembunyikan (hemat CPU/GPU).</p>
            <button type="button" onClick={togglePreviewVisible}>Tampilkan pratinjau</button>
          </div>
        )}
      </div>

      {!isEmptySlot && (
        <div className="aside-controls">
          <div className="tools">
            <button type="button" onClick={async () => {
              try { await navigator.clipboard.writeText(shareUrl); setCopiedFlash(true) }
              catch { setCopiedFlash(false) }
            }}><Icon path="M9 9h12v12H9z M15 6V3H3v12h3"/>{copyLabel}</button>
            <a href={shareUrl} target="_blank" rel="noopener">Buka game<Icon path="M6 18 19 5M8 5h11v11"/></a>
            <button type="button" className={previewSound ? 'tool-on' : ''} disabled={!previewVisible} aria-pressed={previewSound} onClick={togglePreviewSound}>
              <Icon path={previewSound ? 'M11 5 6 9H2v6h4l5 4V5zM16 9a5 5 0 0 1 0 6M19 6a9 9 0 0 1 0 12' : 'M11 5 6 9H2v6h4l5 4V5zM22 9l-6 6M16 9l6 6'}/>
              {previewSound ? 'Suara: Aktif' : 'Suara: Mati'}
            </button>
            <button type="button" className={recRemaining !== null ? 'tool-rec' : ''} disabled={!previewVisible || recPreparing || (!simulator && recRemaining === null)}
              title={simulator ? 'Rekam kotak 9:16 untuk evaluasi AI' : 'Rekam evaluasi hanya tersedia pada mode Simulator'}
              onClick={() => void toggleRecording()}>
              <Icon path={recRemaining !== null ? 'M6 6h12v12H6z' : 'M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z'}/>
              {recPreparing ? 'Menyiapkan…' : recRemaining !== null ? `Stop (${recRemaining}d)` : 'Rekam (AI)'}
            </button>
          </div>
          {previewVisible && (
            <div className="cam-bar" aria-label="Sudut kamera pratinjau">
              {([['default', 'Auto'], ['iso', 'Wide 3D'], ['closeup', 'Hero'], ['orbit', 'Orbit']] as const).map(([m, lbl]) => (
                <button key={m} type="button" className={camMode === m ? 'tool-on' : ''} aria-pressed={camMode === m} onClick={() => selectCamMode(m)}>{lbl}</button>
              ))}
            </div>
          )}
          {recInfo && (
            <p className="aside-note">
              {recInfo.text}
              {recInfo.downloadUrl && <> · <a href={recInfo.downloadUrl} download={`eval-${operator?.gameId ?? 'warung-bakso'}.webm`}>Unduh .webm</a></>}
            </p>
          )}
        </div>
      )}
    </aside>
  )
}
