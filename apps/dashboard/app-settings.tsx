import {useEffect, useState} from 'react'
import {readDashboardTheme, saveDashboardTheme, type DashboardTheme} from './dashboard-theme.ts'
import type {Operator} from './config.ts'
import {GeminiSetupCard} from './gemini-setup-card.tsx'

export function AppSettingsTab({active, onSelect}: {active: boolean; onSelect: () => void}) {
  return <div className="sb-section" role="tablist" aria-label="Pengaturan aplikasi">
    <div className="sb-title">Aplikasi</div>
    <div className="sb-list">
      <button type="button" role="tab" aria-selected={active} className={active ? 'sb-item active' : 'sb-item'} onClick={onSelect}>
        <span className="sb-ico">🎨</span><span className="sb-text">Pengaturan Aplikasi</span>
      </button>
    </div>
  </div>
}

function loadTheme(): DashboardTheme {
  try { return readDashboardTheme(window.localStorage) } catch { return 'light' }
}

export function AppSettingsPanel({active, localHttps, onSetupLocalHttps, request}: {
  active: boolean
  localHttps?: Operator['localHttps']
  onSetupLocalHttps: () => Promise<{ok: boolean; state?: string; message?: string}>
  request: (path: string, body: unknown) => Promise<Response>
}) {
  const [theme, setTheme] = useState<DashboardTheme>(loadTheme)
  const [subTab, setSubTab] = useState<'theme' | 'https' | 'ai'>('theme')
  const [httpsBusy, setHttpsBusy] = useState(false)
  const [httpsMessage, setHttpsMessage] = useState('')

  useEffect(() => {
    document.documentElement.dataset.liveplayTheme = theme
    document.documentElement.style.colorScheme = theme
  }, [theme])

  function chooseTheme(next: DashboardTheme) {
    setTheme(next)
    try { saveDashboardTheme(next, window.localStorage) } catch { /* The current page can still use the selected theme. */ }
  }

  const httpsState=localHttps?.state ?? 'checking'
  const httpsLabels:Record<string,string>={
    active:'HTTPS Lokal Aktif',
    'needs-restart':'Siap — perlu mulai ulang',
    'setup-running':'Sedang disiapkan',
    unavailable:'Helper tidak tersedia',
    checking:'Memeriksa status',
    failed:'Setup gagal',
    'not-installed':'Belum disiapkan',
    disabled:'Dinonaktifkan'
  }
  const httpsCanSetup=Boolean(localHttps?.helperAvailable) && !httpsBusy && httpsState!=='active' && httpsState!=='needs-restart' && httpsState!=='disabled' && httpsState!=='setup-running'
  async function prepareHttps() {
    setHttpsBusy(true)
    setHttpsMessage('Menyiapkan CA lokal dan sertifikat untuk akun Windows ini…')
    try {
      const result=await onSetupLocalHttps()
      setHttpsMessage(result.message ?? (result.ok?'HTTPS disiapkan.':'Setup HTTPS gagal.'))
    } catch {
      setHttpsMessage('Setup HTTPS gagal. Pastikan LivePlay masih berjalan lalu coba lagi.')
    } finally {
      setHttpsBusy(false)
    }
  }

  return <section className="app-settings-page" hidden={!active} aria-labelledby="app-settings-title">
    <div className="app-settings-heading">
      <div><span className="app-settings-eyebrow">PREFERENSI DASHBOARD</span><h1 id="app-settings-title">Pengaturan Aplikasi</h1></div>
      <p>Pengaturan tampilan, keamanan lokal, dan AI Sidecar untuk operator.</p>
    </div>

    <div className="panel-subtabs" role="tablist" aria-label="Sub-bagian Pengaturan Aplikasi">
      <button type="button" role="tab" aria-selected={subTab === 'theme'} onClick={() => setSubTab('theme')}>Tema &amp; Tampilan</button>
      <button type="button" role="tab" aria-selected={subTab === 'https'} onClick={() => setSubTab('https')}>HTTPS Lokal</button>
      <button type="button" role="tab" aria-selected={subTab === 'ai'} onClick={() => setSubTab('ai')}>AI &amp; Profil Chrome</button>
    </div>

    {subTab === 'theme' && <section className="app-settings-card" aria-labelledby="dashboard-theme-title">
      <div className="app-settings-card-heading">
        <div><h2 id="dashboard-theme-title">Tema Dashboard</h2><p>Pilih tampilan yang nyaman. Perubahan langsung diterapkan dan disimpan di browser ini.</p></div>
        <span className="app-settings-current" aria-live="polite">Aktif: {theme === 'dark' ? 'Gelap' : 'Terang'}</span>
      </div>
      <div className="app-theme-options" role="radiogroup" aria-label="Tema Dashboard">
        <label className={'app-theme-option ' + (theme === 'light' ? 'selected' : '')}>
          <input type="radio" name="dashboard-theme" value="light" checked={theme === 'light'} onChange={() => chooseTheme('light')}/>
          <span className="theme-swatch theme-swatch-light"><span/><span/><span/></span>
          <span><strong>Terang</strong><small>Tampilan standar LivePlay</small></span>
        </label>
        <label className={'app-theme-option ' + (theme === 'dark' ? 'selected' : '')}>
          <input type="radio" name="dashboard-theme" value="dark" checked={theme === 'dark'} onChange={() => chooseTheme('dark')}/>
          <span className="theme-swatch theme-swatch-dark"><span/><span/><span/></span>
          <span><strong>Gelap</strong><small>Kontras rendah cahaya</small></span>
        </label>
      </div>
      <p className="app-settings-note">Hanya Dashboard operator yang berubah. Pratinjau 9:16 dan halaman game tetap memakai tampilan game.</p>
    </section>}

    {subTab === 'https' && <section className="app-settings-card app-settings-https" aria-labelledby="local-https-title">
      <div className="app-settings-card-heading">
        <div><h2 id="local-https-title">HTTPS Lokal</h2><p>Siapkan sertifikat tepercaya untuk Dashboard dan LIVE Studio pada akun Windows ini.</p></div>
        <span className={'https-status-pending https-status-' + httpsState} aria-live="polite">{httpsBusy?'Sedang disiapkan':httpsLabels[httpsState] ?? 'Memeriksa status'}</span>
      </div>
      <p className="app-settings-note">Transport server saat ini: <strong>{localHttps?.transport?.toUpperCase() ?? 'Memeriksa…'}</strong>. Sertifikat disimpan di data lokal akun dan tidak dibawa di Setup.</p>
      {httpsMessage && <p className="app-settings-note" role={httpsState==='failed'?'alert':'status'}>{httpsMessage}</p>}
      {httpsState==='needs-restart' && <p className="app-settings-note">Tutup LivePlay, lalu buka kembali agar server memuat HTTPS. Setup tidak memutus sesi yang sedang berjalan.</p>}
      {httpsState==='active' && <p className="app-settings-note">Server sekarang membuka HTTPS/WSS lokal. Periksa Browser Source LIVE Studio setelah setup pertama.</p>}
      <div className="app-settings-actions">
        <button type="button" className="send" disabled={!httpsCanSetup} onClick={() => void prepareHttps()}>
          {httpsBusy?'Menyiapkan…':httpsState==='failed'?'Coba siapkan lagi':'Siapkan HTTPS Lokal'}
        </button>
        {!localHttps?.helperAvailable && <small>Helper tidak ada pada paket ini. Mode Dev di repo tetap dapat memakai <code>npm run setup:https</code>.</small>}
      </div>
    </section>}

    {subTab === 'ai' && <GeminiSetupCard active={active && subTab === 'ai'} request={request}/>}
  </section>
}
