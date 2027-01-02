import {useEffect, useState} from 'react'
import {getCookieHealthCooldownMs, resolveProfileCookieUiStatus} from './gemini-cookie-status.ts'
import {DashboardConfirmDialog} from './components/dashboard-confirm-dialog.tsx'

type GeminiProfileRow = {
  profileId: string
  label: string
  hasCookieFile: boolean
  cookieState: string
  lastCode?: string
  lastSyncedAt?: string
  syncing: boolean
}

type GeminiSetupStatus = {
  sidecarAvailable: boolean
  sidecarScriptAvailable?: boolean
  sidecarManagedRunning?: boolean
  sidecarUrl: string
  sidecar: {ok: boolean; active: number; expired: number; error?: string}
  inFlight: boolean
  profiles: GeminiProfileRow[]
}

export function GeminiSetupCard({active, request}: {
  active: boolean
  request: (path: string, body: unknown) => Promise<Response>
}) {
  const [status, setStatus] = useState<GeminiSetupStatus | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [newId, setNewId] = useState('')
  const [newLabel, setNewLabel] = useState('')
  const [pendingDelete, setPendingDelete] = useState<GeminiProfileRow | null>(null)

  async function refresh() {
    try {
      const res = await request('gemini-setup/status', {})
      if (res.ok) setStatus(await res.json() as GeminiSetupStatus)
    } catch {}
  }

  useEffect(() => {
    if (!active) return
    void refresh()
    const overall = status?.sidecar.ok && (status.sidecar.active > 0) ? 'active' : 'invalid'
    const timer = setInterval(() => void refresh(), getCookieHealthCooldownMs(overall))
    return () => clearInterval(timer)
  }, [active, status?.sidecar.ok, status?.sidecar.active])

  async function addProfile(e: React.FormEvent) {
    e.preventDefault()
    if (!newId.trim()) return
    setBusy(true)
    setNote('')
    try {
      const res = await request('gemini-setup/profile/add', {profileId: newId.trim(), label: newLabel.trim() || newId.trim()})
      if (res.ok) {
        setStatus(await res.json() as GeminiSetupStatus)
        setNewId('')
        setNewLabel('')
        setNote('Profil Chrome ditambahkan. Klik Buka Chrome Login untuk masuk pertama kali.')
      } else {
        const err = await res.json().catch(() => ({})) as {message?: string}
        setNote(err.message ?? 'Gagal menambah profil.')
      }
    } catch { setNote('Gagal menambah profil.') }
    finally { setBusy(false) }
  }

  async function loginProfile(profileId: string) {
    setBusy(true)
    setNote(`Membuka jendela Chrome untuk profil ${profileId}… Silakan login Google lalu tutup jendela Chrome.`)
    try {
      const res = await request('gemini-setup/profile/login', {profileId})
      if (res.ok) {
        setStatus(await res.json() as GeminiSetupStatus)
        setNote(`Selesai menyinkronkan profil ${profileId}.`)
      } else {
        const err = await res.json().catch(() => ({})) as {message?: string}
        setNote(err.message ?? 'Login profil gagal.')
      }
    } catch { setNote('Login profil gagal atau timeout.') }
    finally { setBusy(false) }
  }

  async function syncAll() {
    setBusy(true)
    setNote('Menyegarkan cookie semua profil secara sekuensial (headless)…')
    try {
      const res = await request('gemini-setup/sync', {})
      if (res.ok) {
        setStatus(await res.json() as GeminiSetupStatus)
        setNote('Sync cookie semua profil selesai.')
      } else {
        const err = await res.json().catch(() => ({})) as {message?: string}
        setNote(err.message ?? 'Sync profil gagal.')
      }
    } catch { setNote('Sync profil gagal.') }
    finally { setBusy(false) }
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    const target = pendingDelete
    setPendingDelete(null)
    setBusy(true)
    try {
      const res = await request('gemini-setup/profile/delete', {profileId: target.profileId})
      if (res.ok) {
        setStatus(await res.json() as GeminiSetupStatus)
        setNote(`Profil ${target.profileId} dihapus dari daftar.`)
      }
    } catch { setNote('Gagal menghapus profil.') }
    finally { setBusy(false) }
  }

  async function startSidecar() {
    setBusy(true)
    setNote('Menyalakan Local Gemini Sidecar (127.0.0.1:4981)…')
    try {
      const res = await request('gemini-setup/sidecar/start', {})
      if (res.ok) {
        setStatus(await res.json() as GeminiSetupStatus)
        setNote('Local Gemini Sidecar aktif dan siap digunakan.')
      } else {
        const err = await res.json().catch(() => ({})) as {message?: string}
        setNote(err.message ?? 'Gagal menyalakan sidecar.')
      }
    } catch { setNote('Gagal menyalakan sidecar.') }
    finally { setBusy(false) }
  }

  async function stopSidecar() {
    setBusy(true)
    try {
      const res = await request('gemini-setup/sidecar/stop', {})
      if (res.ok) {
        setStatus(await res.json() as GeminiSetupStatus)
        setNote('Local Gemini Sidecar dihentikan.')
      }
    } catch { setNote('Gagal menghentikan sidecar.') }
    finally { setBusy(false) }
  }

  const sidecarOk = Boolean(status?.sidecar.ok)
  return <section className="app-settings-card" aria-labelledby="gemini-setup-title">
    <div className="app-settings-card-heading">
      <div>
        <h2 id="gemini-setup-title">AI &amp; Profil Chrome Gemini (Local Sidecar)</h2>
        <p>Kelola akun Chrome lokal untuk kurasi Tanya Jawab MC tanpa biaya API. Profil &amp; cookie disimpan privat di data lokal Windows.</p>
      </div>
      <span className={'https-status-pending ' + (sidecarOk ? 'https-status-active' : 'https-status-not-installed')} aria-live="polite">
        {sidecarOk ? `Sidecar Aktif (${status?.sidecar.active ?? 0} akun)` : 'Sidecar Offline'}
      </span>
    </div>

    <div className="app-settings-actions">
      {!sidecarOk && status?.sidecarScriptAvailable && <button type="button" className="send" disabled={busy} onClick={() => void startSidecar()}>Nyalakan Sidecar</button>}
      {status?.sidecarManagedRunning && <button type="button" disabled={busy} onClick={() => void stopSidecar()}>Hentikan Sidecar</button>}
      <button type="button" disabled={busy} onClick={() => void refresh()}>Cek Ulang</button>
      <button type="button" className="send" disabled={busy || !status?.sidecarAvailable || (status?.profiles.length ?? 0) === 0} onClick={() => void syncAll()}>
        Sync Semua (Headless)
      </button>
    </div>

    {status && status.profiles.length > 0 && <ul className="gemini-profile-list">
      {status.profiles.map(p => {
        const ui = resolveProfileCookieUiStatus({
          cookieState: p.cookieState,
          healthCode: p.lastCode ?? null,
          isSyncInFlight: p.syncing
        })
        return <li key={p.profileId} className="gemini-profile-row">
          <div>
            <strong>{p.label}</strong> <code>{p.profileId}</code>{' '}
            <span className={'gemini-cookie-badge gemini-mode-' + ui.mode}>{ui.badgeLabel}</span>
            {ui.warningText && <small className="app-settings-note"> {ui.warningText}</small>}
          </div>
          <div className="row">
            <button type="button" disabled={busy || !status.sidecarAvailable} onClick={() => void loginProfile(p.profileId)}>
              Buka Chrome Login
            </button>
            <button type="button" disabled={busy} onClick={() => setPendingDelete(p)}>Hapus</button>
          </div>
        </li>
      })}
    </ul>}

    <form className="row" onSubmit={e => void addProfile(e)}>
      <input type="text" placeholder="ID profil (mis. prof_01)" value={newId} onChange={e => setNewId(e.target.value)} maxLength={24} disabled={busy}/>
      <input type="text" placeholder="Label akun (opsional)" value={newLabel} onChange={e => setNewLabel(e.target.value)} maxLength={48} disabled={busy}/>
      <button type="submit" disabled={busy || !newId.trim()}>Tambah Profil</button>
    </form>

    {!status?.sidecarAvailable && <p className="app-settings-note">Skrip harvester tidak ditemukan pada paket ini (tersedia pada lingkungan dev lokal).</p>}
    {note && <p className="app-settings-note" role="status">{note}</p>}

    {pendingDelete && <DashboardConfirmDialog
      title="Hapus Profil Chrome?"
      description={`Hapus profil "${pendingDelete.label}" (${pendingDelete.profileId}) dan file cookie lokalnya?`}
      confirmLabel="Hapus Profil"
      destructive
      onCancel={() => setPendingDelete(null)}
      onConfirm={() => void confirmDelete()}
    />}
  </section>
}
