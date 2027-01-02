import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {readDashboardTheme, saveDashboardTheme} from '../apps/dashboard/dashboard-theme.ts'

test('Dashboard theme restores only a valid local preference and falls back to light', () => {
  const read = (value: string | null) => readDashboardTheme({getItem: () => value})
  assert.equal(read('dark'), 'dark')
  assert.equal(read('light'), 'light')
  assert.equal(read('unknown'), 'light')
  assert.equal(read(null), 'light')
  assert.equal(readDashboardTheme({getItem: () => { throw new Error('storage blocked') }}), 'light')
})

test('Dashboard theme saves preference without throwing when browser storage is unavailable', () => {
  const values = new Map<string, string>()
  const storage = {setItem: (key: string, value: string) => values.set(key, value)}
  assert.equal(saveDashboardTheme('dark', storage), true)
  assert.equal(values.get('liveplay:dashboard-theme'), 'dark')
  assert.equal(saveDashboardTheme('light', {setItem: () => { throw new Error('storage blocked') }}), false)
})

test('Dashboard provides a global settings tab and theme is scoped away from game/preview', () => {
  const index = readFileSync('apps/dashboard/index.tsx', 'utf8')
  const settings = readFileSync('apps/dashboard/app-settings.tsx', 'utf8')
  const css = readFileSync('apps/dashboard/theme.css', 'utf8')
  const bankIo = readFileSync('apps/dashboard/components/sanjung-bank-io.tsx', 'utf8')
  assert.match(settings, /Pengaturan Aplikasi/)
  assert.match(settings, /Siapkan HTTPS Lokal/)
  assert.match(settings, /HTTPS Lokal Aktif/)
  assert.match(settings, /Tutup LivePlay, lalu buka kembali/)
  assert.match(index, /<AppSettingsPanel active=\{tab === 'settings'\}/)
  assert.match(css, /:root\[data-liveplay-theme="dark"\]/)
  assert.match(css, /:root\[data-liveplay-theme="dark"\] body/)
  assert.doesNotMatch(css, /:root\[data-liveplay-theme="dark"\][^{]*\.preview-stage iframe/)
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.sidebar-nav/)
  assert.match(css, /\.sb-badge\.warn\{background:#fef3c7;color:#92400e\}/, 'unknown Studio status needs a visible warning badge instead of OFF')
  assert.match(bankIo, /className="sanjung-category-picker"/)
  assert.match(bankIo, /className="sanjung-import-controls"/)
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.sanjung-import-controls/)
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.coin-banner-top strong/)
})

test('dark theme keeps simulation, S.A.N.J.U.N.G., and TTS controls readable without opacity dimming', () => {
  const css = readFileSync('apps/dashboard/theme.css', 'utf8')
  assert.match(css, /--dashboard-control-bg:#fff/, 'light controls retain the current white surface')
  assert.match(css, /:root\[data-liveplay-theme="dark"\][^}]*--dashboard-control-bg:#202f29/, 'dark theme needs its own control surface token')
  assert.match(css, /--dashboard-focus:#145b4d/, 'light theme needs a focus ring that contrasts with pale surfaces')
  assert.match(css, /:root\[data-liveplay-theme="dark"\][^}]*--dashboard-focus:#8ed8b0/, 'dark theme needs a focus ring that contrasts with dark surfaces')
  assert.match(css, /:focus-visible\{outline:2px solid var\(--dashboard-focus\)/, 'keyboard focus must use the theme semantic focus color')
  assert.match(css, /:where\(\.app-shell main article,\.app-shell main \.sidebar-nav\) button\{[^}]*background:var\(--dashboard-control-bg\)[^}]*color:var\(--dashboard-control-text\)/, 'Dashboard buttons need semantic tokens without touching the preview')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.sanjung-panel button:not\(\.send\)\{[^}]*background:var\(--dashboard-control-bg\)[^}]*color:var\(--dashboard-control-text\)/, 'custom style action in S.A.N.J.U.N.G. needs the dark control tokens')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.tts-picker-sub[^}]*color:var\(--dashboard-text\)/, 'TTS helper text needs the shared readable dark primary text color')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.tts-role-desc[^}]*color:var\(--dashboard-text\)/, 'TTS role descriptions need the shared readable dark primary text color')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.tts-modal-actions button:not\(\.send\):not\(\.danger-btn\)\{[^}]*background:var\(--dashboard-control-bg\)[^}]*color:var\(--dashboard-control-text\)/, 'unclassified TTS modal actions need readable semantic dark controls')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.tts-modal-actions button:disabled\{[^}]*background:var\(--dashboard-disabled-bg\)[^}]*color:var\(--dashboard-disabled-text\)/, 'disabled TTS actions need a readable distinct state')
  assert.match(css, /button:disabled\{[^}]*opacity:1/, 'disabled buttons must not dim their text through opacity')
  assert.match(css, /:where\(\.app-shell main article,\.app-shell main \.sidebar-nav\) button:disabled\{[^}]*background:var\(--dashboard-disabled-bg\)[^}]*color:var\(--dashboard-disabled-text\)/, 'disabled Dashboard buttons need their own readable state')
})

test('dark theme aligns primary buttons, MC-QA textareas/KPIs, and Daftar 6 Gift Berurutan contrast', () => {
  const css = readFileSync('apps/dashboard/theme.css', 'utf8')
  const mcqa = readFileSync('apps/dashboard/games/panjat-pinang/mc-qa-panel.tsx', 'utf8')
  // Token tombol primer Mode Terang & Gelap
  assert.match(css, /--dashboard-primary-bg:/, 'primary action button needs semantic background token')
  assert.match(css, /:root\[data-liveplay-theme="dark"\][^}]*--dashboard-primary-bg:/, 'dark theme needs distinct primary button surface token')
  // Textarea MC-QA full-width & font:inherit
  assert.match(css, /\.settings textarea\{[^}]*width:100%/, 'settings textarea must span full width')
  assert.match(css, /\.mcqa-kpi-grid/, 'MC-QA panel needs structured KPI pills grid')
  assert.match(mcqa, /className="mcqa-kpi-grid"/, 'McQaPanel must render KPI status pills')
  assert.match(mcqa, /className="field-full"/, 'McQaPanel textareas must span full grid width')
  assert.match(mcqa, /className="send"/, 'McQaPanel submit/primary button must use semantic primary class')
  // Penyelarasan kontras Daftar 6 Gift Berurutan di Mode Gelap (tidak pakai coklat gelap / putih terang)
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.gift-seq-title h3/, 'gift list title needs dark theme text color')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.gift-note-line/, 'gift note line needs dark theme muted color')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.gift-row-coins/, 'gift coin badge needs readable dark theme color')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.gi-sub/, 'gift animation subtitle needs dark theme muted color')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.gift-sequence-list button\.gift-item\.is-tested/, 'tested gift row must use dark surface instead of bright light-green')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.gift-sequence-list button\.gift-item:enabled:hover/, 'gift row hover must use dark hover instead of bright yellow')
})

test('S30-06: reusable .panel-subtabs standard and full dark mode alignment for Live, Connection, and App Settings', () => {
  const css = readFileSync('apps/dashboard/theme.css', 'utf8')
  const ppWorkspace = readFileSync('apps/dashboard/games/panjat-pinang/workspace.tsx', 'utf8')
  const appSettings = readFileSync('apps/dashboard/app-settings.tsx', 'utf8')
  const sanjungPanel = readFileSync('apps/dashboard/games/warung-bakso/sanjung-panel.tsx', 'utf8')
  const settingsPanel = readFileSync('apps/dashboard/settings.tsx', 'utf8')

  // Reusable sub-tab bar (gaya Database Penonton)
  assert.match(css, /\.panel-subtabs\{/, 'theme.css must define reusable .panel-subtabs')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.panel-subtabs button\[aria-selected="true"\]/, 'dark mode active sub-tab style required')
  // Panel multi-bagian menggunakan .panel-subtabs + role="tablist"
  for (const [name, src] of [
    ['panjat-pinang/workspace', ppWorkspace],
    ['app-settings', appSettings],
    ['sanjung-panel', sanjungPanel],
    ['settings', settingsPanel]
  ] as const) {
    assert.match(src, /className="panel-subtabs"/, `${name} must use .panel-subtabs`)
    assert.match(src, /role="tablist"/, `${name} must expose accessible tablist role`)
  }
  // Panjat Pinang 3. Gameplay menyatukan Aturan Gameplay, Sesi Istirahat, dan Tanya Jawab MC (AI)
  assert.match(ppWorkspace, /Aturan Gameplay/, 'Panjat Pinang Gameplay tab must expose Aturan Gameplay sub-tab')
  assert.match(ppWorkspace, /Sesi Istirahat/, 'Panjat Pinang Gameplay tab must expose Sesi Istirahat sub-tab')
  assert.match(ppWorkspace, /Tanya Jawab MC \(AI\)/, 'Panjat Pinang Gameplay tab must expose Tanya Jawab MC (AI) sub-tab')
  // Penyelarasan penuh Mode Gelap: seluruh label form & teks operasional memakai var(--dashboard-text) (#e0ebe5)
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.live-cycle-heading>div/, 'Siaran LIVE heading needs dark text')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.cycle-summary strong/, 'Siaran LIVE cycle summary needs dark text')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.coin-daily-head/, 'Siaran LIVE daily coin header needs dark text')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.tunnel-meta,\r?\n:root\[data-liveplay-theme="dark"\] \.tunnel-row span\{color:var\(--dashboard-text\)\}/, 'Koneksi tunnel metadata and labels must use primary --dashboard-text in dark mode')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.tts-check-row\{color:var\(--dashboard-text\)\}/, 'Audio & Cuaca TTS labels must use primary --dashboard-text in dark mode')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.app-settings-note\{color:var\(--dashboard-text\)\}/, 'Pengaturan Aplikasi descriptions must use primary --dashboard-text in dark mode')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.database-heading p,[\s\S]*\.database-toolbar label,[\s\S]*\.database-scope-note[\s\S]*color:var\(--dashboard-text\)/, 'Database Penonton labels and notes must use primary --dashboard-text in dark mode')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.database-view-tabs\{border-bottom-color:var\(--dashboard-border\)\}/, 'Database Penonton tab divider must use dark border')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.tikfinity-health small/, 'Koneksi TikFinity hint needs readable dark text')
  assert.match(css, /:root\[data-liveplay-theme="dark"\] \.gemini-profile-row/, 'Pengaturan Aplikasi Gemini profile row needs dark border & surface')
})
