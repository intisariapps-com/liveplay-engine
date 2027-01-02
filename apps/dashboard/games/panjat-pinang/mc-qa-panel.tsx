import {useEffect, useState} from 'react'
import {DashboardConfirmDialog} from '../../components/dashboard-confirm-dialog.tsx'

type McQaStatus = {
  state: string
  bufferCount: number
  readyClipCount: number
  circuitState: string
  lastSkipReason?: string
  lastError?: string
  sidecarHealth?: {ok: boolean; checkedAt: string; activeAccounts?: number; error?: string}
  cacheStats?: {entries: number; totalHits: number}
  lastDryRun?: {
    cycleId: string
    at: string
    replies: {id: string; username: string; questionClean: string; replyText: string; confidence: number}[]
  }
  config: {
    enabled: boolean
    dryRunMode: boolean
    idleBanterEnabled?: boolean
    cacheEnabled?: boolean
    selectionMode?: 'balanced' | 'questions_only' | 'engagement'
    blockedTopics?: string[]
    sidecarUrl: string
    cycleIntervalSec: number
    maxRepliesPerCycle: number
    knowledgeSource: string
    personaPrompt: string
  }
}

export function McQaPanel({disabled, request, ttsEnabled, ttsEngine, breakEnabled, breakMode}: {
  disabled: boolean
  request: (path: string, body: unknown) => Promise<Response>
  ttsEnabled?: boolean
  ttsEngine?: string
  breakEnabled?: boolean
  breakMode?: string
}) {
  const [status, setStatus] = useState<McQaStatus | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [confirmClearCache, setConfirmClearCache] = useState(false)

  async function refresh() {
    try {
      const res = await request('panjat/mc-qa', {})
      if (res.ok) setStatus(await res.json() as McQaStatus)
    } catch {}
  }

  useEffect(() => {
    void refresh()
  }, [])

  async function checkHealth() {
    setBusy(true)
    try {
      const res = await request('panjat/mc-qa/health', {})
      const data = await res.json() as {health?: {ok: boolean; activeAccounts?: number; error?: string}}
      setNote(data.health?.ok
        ? `Sidecar aktif (${data.health.activeAccounts ?? 0} akun siap).`
        : `Sidecar tidak terjangkau: ${data.health?.error ?? 'periksa http://127.0.0.1:4981'}`)
      await refresh()
    } catch { setNote('Gagal memeriksa sidecar lokal.') }
    finally { setBusy(false) }
  }

  async function triggerNow() {
    setBusy(true)
    try {
      const res = await request('panjat/mc-qa/trigger', {})
      if (res.ok) {
        const next = await res.json() as McQaStatus & {triggered?: boolean}
        setStatus(next)
        setNote(next.triggered ? 'Siklus kurasi selesai dijalankan.' : `Dilewati (${next.lastSkipReason ?? 'tidak ada kandidat'}).`)
      }
    } catch { setNote('Gagal memicu kurasi.') }
    finally { setBusy(false) }
  }

  async function clearCache() {
    setBusy(true)
    setConfirmClearCache(false)
    try {
      const res = await request('panjat/mc-qa/cache/clear', {})
      if (res.ok) {
        setStatus(await res.json() as McQaStatus)
        setNote('Database cadangan jawaban berhasil dikosongkan.')
      }
    } catch { setNote('Gagal mengosongkan cache.') }
    finally { setBusy(false) }
  }

  const cfg = status?.config
  const cycleMin = cfg ? Math.max(2, Math.min(10, Math.round(cfg.cycleIntervalSec / 60))) : 3
  const warnings: string[] = []
  if (cfg?.enabled && cfg.dryRunMode) warnings.push('Mode Dry-Run masih ON — hasil kurasi hanya tampil sebagai preview, belum diputar ke TTS/LIVE.')
  if (cfg?.enabled && ttsEnabled === false) warnings.push('Suara Ucapan (TTS) masih OFF — aktifkan di tab Audio & Cuaca agar jawaban MC terdengar.')
  if (cfg?.enabled && (!breakEnabled || breakMode !== 'mc-qa')) warnings.push('Sesi Istirahat belum disetel ke Aktif + Mode "Tanya Jawab MC (AI Sidecar)".')
  return <section className="settings panel">
    <h3>Tanya Jawab MC (AI Local Sidecar)</h3>
    <p role="status">
      Status: <strong>{status?.state ?? 'IDLE'}</strong> · Buffer: {status?.bufferCount ?? 0} · Klip siap: {status?.readyClipCount ?? 0} · Circuit: {status?.circuitState ?? 'CLOSED'}
      {status?.cacheStats ? ` · Cache: ${status.cacheStats.entries} jawaban (hemat AI ${status.cacheStats.totalHits}x)` : ''}
      {ttsEngine ? ` · TTS: ${ttsEngine}` : ''}
    </p>
    {warnings.length > 0 && <div role="alert">{warnings.map((w, i) => <p key={i}>⚠️ {w}</p>)}</div>}
    {status?.lastError && <p role="alert">Error terakhir: {status.lastError}</p>}
    <div className="row">
      <button type="button" disabled={disabled || busy} onClick={() => void checkHealth()}>Cek Sidecar</button>
      <button type="button" disabled={disabled || busy} onClick={() => void triggerNow()}>Kurasi Sekarang</button>
      <button type="button" disabled={disabled || busy || (status?.cacheStats?.entries ?? 0) === 0} onClick={() => setConfirmClearCache(true)}>Kosongkan Cache</button>
    </div>
    {cfg && <form key={JSON.stringify(cfg)} onSubmit={async e => {
      e.preventDefault()
      const fd = new FormData(e.currentTarget)
      const minutes = Math.max(2, Math.min(10, Math.round(Number(fd.get('cycleIntervalMin') ?? 3))))
      const blockedTopics = String(fd.get('blockedTopics') ?? '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
      setBusy(true)
      try {
        const res = await request('panjat/mc-qa/config', {
          enabled: fd.get('enabled') === 'on',
          dryRunMode: fd.get('dryRunMode') === 'on',
          idleBanterEnabled: fd.get('idleBanterEnabled') === 'on',
          cacheEnabled: fd.get('cacheEnabled') === 'on',
          selectionMode: String(fd.get('selectionMode') ?? 'balanced'),
          blockedTopics,
          sidecarUrl: String(fd.get('sidecarUrl') ?? 'http://127.0.0.1:4981').trim(),
          cycleIntervalSec: minutes * 60,
          maxRepliesPerCycle: Number(fd.get('maxRepliesPerCycle') ?? 3),
          knowledgeSource: String(fd.get('knowledgeSource') ?? ''),
          personaPrompt: String(fd.get('personaPrompt') ?? '')
        })
        if (res.ok) {
          setStatus(await res.json() as McQaStatus)
          setNote('Pengaturan Tanya Jawab MC tersimpan (berlaku live).')
        } else {
          const err = await res.json().catch(() => ({})) as {message?: string}
          setNote(err.message ?? 'Pengaturan tidak valid.')
        }
      } catch { setNote('Gagal menyimpan pengaturan.') }
      finally { setBusy(false) }
    }}>
      <fieldset disabled={disabled || busy}>
        <label><input name="enabled" type="checkbox" defaultChecked={cfg.enabled}/> Aktifkan pengumpulan &amp; kurasi berkala</label>
        <label><input name="dryRunMode" type="checkbox" defaultChecked={cfg.dryRunMode}/> Mode Dry-Run (preview di Dashboard tanpa TTS)</label>
        <label><input name="idleBanterEnabled" type="checkbox" defaultChecked={cfg.idleBanterEnabled !== false}/> AI Hiburan Saat Sepi (pantun / obrolan saat 0 komentar)</label>
        <label><input name="cacheEnabled" type="checkbox" defaultChecked={cfg.cacheEnabled !== false}/> Pakai Database Cadangan Jawaban (hemat kuota Gemini &amp; tahan offline)</label>
        <label>Mode Respon AI
          <select name="selectionMode" defaultValue={cfg.selectionMode ?? 'balanced'}>
            <option value="balanced">Santai &amp; Hiburan (Default LIVE · Knowledge Source + obrolan santai)</option>
            <option value="questions_only">Ketat Sumber Jawaban Saja (FAQ / Info)</option>
            <option value="engagement">Fokus Pancing Obrolan Seru</option>
          </select>
        </label>
        <label>URL Local Sidecar (loopback)
          <input name="sidecarUrl" type="text" defaultValue={cfg.sidecarUrl} required/>
        </label>
        <label>Waktu pengumpulan komentar (menit, 2–10)
          <input name="cycleIntervalMin" type="number" min={2} max={10} defaultValue={cycleMin} required/>
        </label>
        <label>Maksimal pertanyaan dijawab per siklus (1–5)
          <input name="maxRepliesPerCycle" type="number" min={1} max={5} defaultValue={cfg.maxRepliesPerCycle} required/>
        </label>
        <label>Topik terlarang (pisah dengan koma)
          <input name="blockedTopics" type="text" defaultValue={(cfg.blockedTopics ?? ['SARA', 'politik', 'promosi']).join(', ')}/>
        </label>
        <label>Sumber jawaban yang disetujui (Knowledge Source)
          <textarea name="knowledgeSource" rows={3} defaultValue={cfg.knowledgeSource}/>
        </label>
        <label>Gaya bahasa MC
          <textarea name="personaPrompt" rows={2} defaultValue={cfg.personaPrompt}/>
        </label>
        <button type="submit">Simpan Tanya Jawab MC</button>
      </fieldset>
    </form>}
    {confirmClearCache && <DashboardConfirmDialog
      title="Kosongkan Database Cadangan Jawaban?"
      description="Seluruh jawaban tersimpan di cache SQLite untuk Panjat Pinang akan dihapus. Pertanyaan berikutnya akan dikirim ulang ke Gemini Sidecar."
      confirmLabel="Ya, Kosongkan Cache"
      destructive
      onConfirm={() => void clearCache()}
      onCancel={() => setConfirmClearCache(false)}
    />}
    {status?.lastDryRun && status.lastDryRun.replies.length > 0 && <div>
      <h4>Preview Dry-Run Terakhir</h4>
      <ul>{status.lastDryRun.replies.map(r => <li key={r.id}>
        <strong>{r.username ? `@${r.username}:` : `${r.questionClean}:`}</strong> {r.username ? `${r.questionClean} → ` : ''}<em>{r.replyText}</em> ({Math.round(r.confidence * 100)}%)
      </li>)}</ul>
    </div>}
    {note && <output role="status">{note}</output>}
  </section>
}
