import {useEffect, useState} from 'react'
import {readDashboardTheme, saveDashboardTheme, type DashboardTheme} from './dashboard-theme.ts'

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

export function AppSettingsPanel({active}: {active: boolean}) {
  const [theme, setTheme] = useState<DashboardTheme>(loadTheme)

  useEffect(() => {
    document.documentElement.dataset.liveplayTheme = theme
    document.documentElement.style.colorScheme = theme
  }, [theme])

  function chooseTheme(next: DashboardTheme) {
    setTheme(next)
    try { saveDashboardTheme(next, window.localStorage) } catch { /* The current page can still use the selected theme. */ }
  }

  return <section className="app-settings-page" hidden={!active} aria-labelledby="app-settings-title">
    <div className="app-settings-heading">
      <div><span className="app-settings-eyebrow">PREFERENSI DASHBOARD</span><h1 id="app-settings-title">Pengaturan Aplikasi</h1></div>
      <p>Pengaturan tampilan untuk operator. Pilihan ini tidak mengubah game atau tampilan siaran.</p>
    </div>

    <section className="app-settings-card" aria-labelledby="dashboard-theme-title">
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
    </section>

    <section className="app-settings-card app-settings-https" aria-labelledby="local-https-title">
      <div className="app-settings-card-heading">
        <div><h2 id="local-https-title">HTTPS Lokal</h2><p>Status pemasangan sertifikat akan ditambahkan pada tahap berikutnya.</p></div>
        <span className="https-status-pending">Belum tersedia</span>
      </div>
      <p className="app-settings-note">Untuk saat ini, pengaturan tautan lokal ada di tab <strong>Koneksi &amp; Link</strong>. Tab ini belum menjalankan pemasangan sistem atau meminta akses administrator.</p>
    </section>
  </section>
}
