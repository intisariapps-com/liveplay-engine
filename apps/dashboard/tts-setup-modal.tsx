import {useEffect, useState} from 'react'
import type {TtsAudioStatusDto} from './config.ts'

export type AudioApiCall = (path: string, body: unknown) => Promise<{
  ok: boolean
  message?: string
  ttsAudio?: TtsAudioStatusDto
  test?: {ok: boolean; voicesCount: number; sampleBytes: number; latencyMs: number; error?: string}
  clips?: {id: string; url: string; role: string; label: string; text: string}[]
}>

export function TtsSetupModal({
  open,
  ttsAudio,
  onClose,
  onApi
}: {
  open: boolean
  ttsAudio?: TtsAudioStatusDto
  onClose: () => void
  onApi: AudioApiCall
}) {
  const [endpointMode, setEndpointMode] = useState<'regional' | 'custom'>(ttsAudio?.azure.endpointMode ?? 'regional')
  const [region, setRegion] = useState(ttsAudio?.azure.region || 'southeastasia')
  const [customEndpoint, setCustomEndpoint] = useState(ttsAudio?.azure.customEndpoint ?? '')
  const [apiKey, setApiKey] = useState('')
  const [softCap, setSoftCap] = useState(String(ttsAudio?.usage.monthlySoftCap ?? 450000))
  const [autoFallback, setAutoFallback] = useState(ttsAudio?.usage.autoFallback ?? true)
  const [busy, setBusy] = useState(false)
  const [statusNote, setStatusNote] = useState('')

  useEffect(() => {
    if (!open || !ttsAudio) return
    setEndpointMode(ttsAudio.azure.endpointMode)
    setRegion(ttsAudio.azure.region || 'southeastasia')
    setCustomEndpoint(ttsAudio.azure.customEndpoint ?? '')
    setSoftCap(String(ttsAudio.usage.monthlySoftCap))
    setAutoFallback(ttsAudio.usage.autoFallback)
    setApiKey('')
    setStatusNote('')
  }, [open, ttsAudio?.azure.region, ttsAudio?.azure.endpointMode, ttsAudio?.azure.customEndpoint])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open || !ttsAudio) return null

  const {azure, azureHealth, usage, regions} = ttsAudio
  const pct = usage.hardTierLimit > 0
    ? Math.min(100, Math.round((usage.charsUsedMonth / usage.hardTierLimit) * 100))
    : 0
  const healthTone = azureHealth.state === 'ready' ? 'ready'
    : azureHealth.state === 'unconfigured' ? ''
      : 'error'

  async function saveAndOptionalTest(runTest: boolean) {
    setBusy(true)
    setStatusNote(runTest ? 'Menyimpan & menguji koneksi Azure…' : 'Menyimpan konfigurasi Azure…')
    try {
      const capNum = Math.max(0, Math.round(Number(softCap) || 0))
      const payload: Record<string, unknown> = {
        endpointMode,
        region,
        monthlySoftCap: capNum,
        autoFallback
      }
      if (endpointMode === 'custom') payload.customEndpoint = customEndpoint.trim()
      if (apiKey.trim()) payload.apiKey = apiKey.trim()

      const saved = await onApi('audio/azure/config', payload)
      if (!saved.ok) {
        setStatusNote(saved.message || 'Gagal menyimpan konfigurasi Azure.')
        return
      }
      setApiKey('')
      if (!runTest) {
        setStatusNote('Konfigurasi Azure tersimpan terenkripsi secara lokal.')
        return
      }
      const res = await onApi('audio/azure/test', {})
      if (res.test?.ok) {
        setStatusNote(`✓ Terhubung! ${res.test.voicesCount} suara Indonesia & Multilingual dimuat (${res.test.latencyMs} ms).`)
      } else {
        setStatusNote(res.test?.error || res.message || 'Tes koneksi Azure gagal.')
      }
    } finally {
      setBusy(false)
    }
  }

  async function refreshCatalog() {
    setBusy(true)
    setStatusNote('Memuat ulang daftar suara Azure…')
    try {
      const res = await onApi('audio/azure/voices', {})
      setStatusNote(res.ok ? `✓ Daftar suara diperbarui (${res.ttsAudio?.voices.length ?? 0} suara).` : (res.message || 'Gagal memuat suara.'))
    } finally {
      setBusy(false)
    }
  }

  async function deleteKey() {
    setBusy(true)
    setStatusNote('Menghapus API Key lokal…')
    try {
      const res = await onApi('audio/azure/delete-key', {})
      setApiKey('')
      setStatusNote(res.ok ? 'API Key lokal dihapus. Engine otomatis aman di Neural Edge.' : 'Gagal menghapus API Key.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="tts-modal-backdrop" role="presentation" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="tts-modal panel" role="dialog" aria-modal="true" aria-labelledby="azure-modal-title">
        <div className="row">
          <h2 id="azure-modal-title">🔑 Setup API Key Azure AI Speech (Lokal)</h2>
          <button type="button" className="mini-chip" onClick={onClose}>✕ Tutup</button>
        </div>
        <p className="tts-modal-sub">
          Kunci disimpan terenkripsi lokal (<code>settings.secrets.enc</code>), berlaku global untuk semua game, dan tidak pernah dikirim ke overlay <code>/game</code> atau Git.
        </p>

        <div className="tts-health-bar">
          <span className={`tunnel-badge ${healthTone}`}>{azure.configured ? `Key aktif (${azure.maskedKey})` : 'Belum ada Key'}</span>
          <span className="tts-health-msg">{azureHealth.message}</span>
        </div>

        <form className="tts-modal-form" onSubmit={e => { e.preventDefault(); void saveAndOptionalTest(true) }}>
          <div className="tts-modal-grid">
            <label>
              Mode Endpoint Azure
              <select value={endpointMode} onChange={e => setEndpointMode(e.target.value === 'custom' ? 'custom' : 'regional')}>
                <option value="regional">Region Standar (Disarankan)</option>
                <option value="custom">Custom Endpoint (AI Foundry / Multi-Service)</option>
              </select>
            </label>

            {endpointMode === 'regional' ? (
              <label>
                Region Azure Speech
                <select value={region} onChange={e => setRegion(e.target.value)}>
                  {regions.map(r => (
                    <option key={r} value={r}>{r === 'southeastasia' ? 'southeastasia (Singapura · Bawaan)' : r}</option>
                  ))}
                </select>
              </label>
            ) : (
              <label>
                URL Custom Endpoint (HTTPS)
                <input
                  type="url"
                  value={customEndpoint}
                  onChange={e => setCustomEndpoint(e.target.value)}
                  placeholder="https://nama-resource.cognitiveservices.azure.com"
                  required
                />
              </label>
            )}

            <label className="tts-span-2">
              API Key Azure (Key 1 / Key 2 · Write-Only)
              <input
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder={azure.configured ? `Tersimpan ${azure.maskedKey} — kosongkan jika tidak mengganti` : 'Tempel API Key Azure Speech Anda di sini'}
              />
            </label>

            <label>
              Batas Aman F0 (karakter / bulan)
              <input
                type="number"
                min={0}
                max={10000000}
                step={10000}
                value={softCap}
                onChange={e => setSoftCap(e.target.value)}
              />
            </label>

            <label className="tts-check-box">
              <span>Auto-Fallback ke Neural Edge</span>
              <div className="tts-check-row">
                <input type="checkbox" checked={autoFallback} onChange={e => setAutoFallback(e.target.checked)} />
                <span>Pindah mulus ke Edge jika kuota F0 / koneksi bermasalah</span>
              </div>
            </label>
          </div>

          <div className="quota-card">
            <div className="row">
              <strong>Kuota Azure F0 ({usage.monthKey})</strong>
              <span>{usage.charsUsedMonth.toLocaleString('id-ID')} / {usage.hardTierLimit.toLocaleString('id-ID')} kar ({pct}%) · Hari ini: {usage.charsUsedToday.toLocaleString('id-ID')}</span>
            </div>
            <div className="quota-bar"><i style={{width: `${pct}%`}}/></div>
          </div>

          <div className="tts-modal-actions">
            <button type="submit" className="send" disabled={busy}>⚡ Simpan &amp; Tes Koneksi</button>
            <button type="button" disabled={busy} onClick={() => void saveAndOptionalTest(false)}>Simpan Saja</button>
            <button type="button" disabled={busy || !azure.configured} onClick={() => void refreshCatalog()}>🔄 Muat Suara</button>
            {azure.source === 'dashboard' && (
              <button type="button" className="danger-btn" disabled={busy} onClick={() => void deleteKey()}>🗑️ Hapus Key</button>
            )}
          </div>
          {statusNote && <p role="status" className="tts-status-note">{statusNote}</p>}
        </form>
      </div>
    </div>
  )
}
