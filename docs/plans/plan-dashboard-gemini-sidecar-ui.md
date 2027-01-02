# Plan Kerja Khusus Dashboard LivePlay: Menu Setup AI, Profil Chrome Login & Status Cookie Gemini

> **Status:** MENUNGGU PERSETUJUAN (*Review Gate*)<br>
> **ID Terkait:** `PP08-08` ([SRS 08 Panjat Pinang](../srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md)), `P27` / `S30-03` ([SRS 12 Pengaturan Aplikasi](../srs/12-aplikasi-windows-pengaturan-tema-dan-https.md))<br>
> **Referensi ATM:** `D:\INTISARI_SHORTMOVIE` (`gemini_cookie_dashboard.py`, `test_multichrome_cookie_status_ui.mjs`, `profileCookieStatus.js`) & [plan-local-gemini-sidecar.md](plan-local-gemini-sidecar.md)

---

## 1. Konteks, Analisa Kebutuhan & Rekam Jejak Sebelumnya

### Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline*)
1. Backend **Tanya Jawab MC (`PP08-08`)** sudah berjalan di `dev @ 5118822` (`mc-qa-core.ts`, `mc-qa-orchestrator.ts`, `mc-qa-routes.ts`, `<McQaPanel />`) dan lulus **748/748** unit test.
2. Plan infrastruktur backend sidecar Python + Playwright harvester sudah diarsipkan di [plan-local-gemini-sidecar.md](plan-local-gemini-sidecar.md) (`dev @ c5625eb`).
3. **Celah Pengalaman Operator (UX) Saat Ini:**
   - Saat ini operator harus membuka terminal manual (`npm run sidecar:login` / `npm run sidecar:sync`) untuk login akun Google di Chrome dan menyegarkan cookie.
   - Belum ada menu terpusat di Dashboard untuk melihat status kesehatan tiap profil Chrome, membedakan cookie expired biasa vs butuh login manual, atau menekan satu tombol **"Buka Chrome Login"** langsung dari Dashboard.

### Hasil Analisa Logika UI dari `D:\INTISARI_SHORTMOVIE` (ATM)
Dari audit `gemini_cookie_dashboard.py` (117 baris) dan `test_multichrome_cookie_status_ui.mjs` (66 baris), terdapat **4 pola UX penting** yang wajib diadopsi agar operator tidak bingung:
1. **Pemisahan Status 4-Mode (*Anti-False-Alarm*):**
   - `syncing`: sedang auto-sync → badge **"Cookies: Menyinkronkan…"** (*jangan* minta login Chrome).
   - `cookie_expired_sync_only`: file `.txt` expired/invalid **tanpa** kode `LOGIN_REQUIRED`/`BOT_CHALLENGE` → badge **"Cookies: Expired"** + arahan **"Klik Sync"** (*jangan* langsung menyuruh login ulang!).
   - `login_required`: terkonfirmasi `LOGIN_REQUIRED` atau `BOT_CHALLENGE` → tampilkan peringatan spesifik (*"Perlu login ulang di Chrome"* / *"Perlu verifikasi manual"*) + tombol utama **"Buka Chrome Login"**.
   - `active`: badge **"Cookies: Aktif"** (tanpa peringatan).
2. **Smart Cooldown Polling (`getCookieHealthCooldownMs`):**
   - Saat `active`: interval cek kesehatan **300 detik** (5 menit) agar hemat CPU.
   - Saat `invalid` / `unavailable` / `missing` / `checking`: interval **25 detik** agar Dashboard cepat hijau setelah operator selesai login/sync.
3. **In-Memory Cache Snapshot (TTL 300 dtk + Invalidate Pasca-Sync):**
   - Mencegah tombol refresh/polling berulang membanjiri sesi `GeminiClient`.
4. **Penempatan Menu Global di LivePlay:**
   - Manajemen Profil Chrome & AI bersifat **lintas-game** (dipakai Panjat Pinang sekarang, siap dipakai Warung Bakso/game lain nanti).
   - Maka tempat paling tepat adalah **Kartu "AI & Profil Chrome Gemini"** di **Tab Global Pengaturan Aplikasi** (`apps/dashboard/app-settings.tsx`), sementara `<McQaPanel />` di Panjat Pinang cukup menampilkan ringkasan status + tombol pintas **"Kelola Profil Chrome & AI →"** yang langsung berpindah ke Pengaturan Aplikasi!

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

Seluruh fitur baru dipecah ke komponen kecil (`< 240` baris) agar `apps/dashboard/index.tsx` (904 baris) dan `apps/server/index.ts` (994 baris) tetap aman di bawah batas mutlak 1.000 baris:

| Berkas Target | Status | Baris Saat Ini | Kuota Sisa | Estimasi Dampak | Catatan Modularisasi |
| :--- | :--- | ---: | ---: | ---: | :--- |
| `apps/dashboard/gemini-cookie-status.ts` | Baru | 0 | 1.000 | ~70 baris | Pure logic ATM `resolveProfileCookieUiStatus()` + `getCookieHealthCooldownMs()` |
| `apps/dashboard/gemini-setup-card.tsx` | Baru | 0 | 1.000 | ~220 baris | Kartu global di Pengaturan Aplikasi: status sidecar, daftar profil, tombol Login/Sync/Tambah/Hapus |
| `apps/server/gemini-setup-routes.ts` | Baru | 0 | 1.000 | ~170 baris | Rute POST bertoken & anti-tunnel (`/api/gemini-setup/*`), registry profil aman, `execFile` tanpa shell |
| `apps/dashboard/app-settings.tsx` | Modifikasi | 107 | 893 | +18 baris | Render `<GeminiSetupCard />` di bawah kartu HTTPS Lokal |
| `apps/dashboard/games/panjat-pinang/mc-qa-panel.tsx` | Modifikasi | 136 | 864 | +12 baris | Tambah tombol pintas "Kelola Profil Chrome & AI →" ke Pengaturan Aplikasi |
| `apps/dashboard/index.tsx` | Modifikasi | 904 | 96 | +4 baris | Teruskan `request` ke `AppSettingsPanel` & handler `onOpenAppSettings` |
| `apps/server/index.ts` | Modifikasi | 994 | 6 | +2 baris | Daftarkan `registerGeminiSetupRoutes()` + guard anti-tunnel `/api/gemini-setup/` |
| `apps/dashboard/theme.css` | Modifikasi | 510 | 490 | +25 baris | Gaya kartu & badge status 4-mode yang lolos WCAG di tema Terang & Gelap |
| `tests/gemini-dashboard-ui.test.ts` | Baru | 0 | 1.000 | ~130 baris | Unit test 4-mode status, cooldown 300s/25s, validasi `profileId`, & auth/anti-tunnel API |

---

## 3. Arsitektur & Diagram Alur Interaksi Dashboard

```mermaid
flowchart TD
    A["Tab Global: Pengaturan Aplikasi (AppSettingsPanel)"] --> B["Kartu AI & Profil Chrome (GeminiSetupCard)"]
    M["Panjat Pinang: McQaPanel"] -->|"Klik Kelola Profil Chrome & AI"| A

    B -->|"POST /api/gemini-setup/status"| S["apps/server/gemini-setup-routes.ts"]
    B -->|"POST /api/gemini-setup/profile/add"| S
    B -->|"POST /api/gemini-setup/profile/login (profileId)"| S
    B -->|"POST /api/gemini-setup/sync"| S
    B -->|"POST /api/gemini-setup/profile/delete"| S

    S -->|"Cek token + anti-tunnel + regex profileId"| V{"Validasi Keamanan"}
    V -->|"Valid"| R["%LOCALAPPDATA%\.liveplay\gemini-sidecar\profiles.json"]
    V -->|"Login --headed / Sync"| H["execFile(node, sync-gemini-cookies.mjs, args tetap)"]
    H -->|"Tulis atomik .txt + POST /v1/cookies/reload"| SC["Local Gemini Sidecar (127.0.0.1:4981)"]
    SC -->|"GET /v1/health"| S
    S -->|"Status profil & sidecar"| B
    B -->|"resolveProfileCookieUiStatus()"| U["Badge 4-Mode (Aktif / Menyinkronkan / Expired / Perlu Login)"]
```

### Kontrak API Backend Dashboard (`apps/server/gemini-setup-routes.ts`)
Semua rute **POST-only**, wajib header `Authorization: Bearer <token>`, menolak `x-forwarded-proto`/`cf-connecting-ip`, dan `profileId` wajib cocok `^[a-z0-9_-]{2,24}$`:
- `POST /api/gemini-setup/status` → daftar profil dari `profiles.json` + status `inFlight` + hasil `GET http://127.0.0.1:4981/v1/health` (timeout 3 detik) + status file cookie per profil (ada/kosong, tanpa membocorkan isi cookie!).
- `POST /api/gemini-setup/profile/add` → menambah profil baru (`profileId`, `label`) ke `profiles.json` di `%LOCALAPPDATA%\.liveplay\gemini-sidecar\`.
- `POST /api/gemini-setup/profile/login` → menjalankan `execFile(process.execPath, [syncScript, '--single', profileId, '--headed', '--reload-sidecar'])` (single-flight lock agar tidak membuka 2 Chrome untuk profil sama sekaligus).
- `POST /api/gemini-setup/sync` → menjalankan `execFile(process.execPath, [syncScript, '--reload-sidecar'])` sekuensial headless (`concurrency = 1`).
- `POST /api/gemini-setup/profile/delete` → menghapus profil dari registry + menghapus file `.txt` terkait (dengan konfirmasi `<DashboardConfirmDialog />` di UI).

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: SRS & Dokumentasi Kontrak
- [ ] Perbarui `docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md` (`S30-03` Tab Pengaturan Aplikasi) untuk menambahkan kartu global **AI & Profil Chrome Gemini** (status 4-mode, kontrol login `--headed`, sync headless, dan batas keamanan loopback/anti-tunnel).
- [ ] Auto-commit pembaruan SRS (`docs(srs): tambah spesifikasi kartu setup AI & profil Chrome di Pengaturan Aplikasi`).

### Fase 2: TDD Pre-Flight (Test-First)
- [ ] Buat `tests/gemini-dashboard-ui.test.ts`:
  - [ ] Uji `resolveProfileCookieUiStatus()` untuk semua 4 mode (`syncing`, `cookie_expired_sync_only`, `login_required`/`BOT_CHALLENGE`, `active`) — memastikan cookie expired tanpa `LOGIN_REQUIRED` tidak menyuruh login ulang Chrome.
  - [ ] Uji `getCookieHealthCooldownMs()` menghasilkan `300_000 ms` untuk `active` dan `25_000 ms` untuk status non-aktif.
  - [ ] Uji rute `/api/gemini-setup/*` menolak request tanpa token (`401`), menolak header forwarded tunnel (`403`), menolak `profileId` tidak aman (`../evil`, spasi, karakter shell → `400`), dan mendukung add/list/delete profil pada direktori temp terisolasi dengan runner mock (tanpa membuka Chrome nyata).
- [ ] Jalankan tes TDD dan pastikan gagal (merah) sebelum implementasi.

### Fase 3: Implementasi UI Dashboard & Rute Backend
- [ ] Implementasikan `apps/dashboard/gemini-cookie-status.ts` (pure logic 4-mode & cooldown).
- [ ] Implementasikan `apps/server/gemini-setup-routes.ts` (registry profil di `%LOCALAPPDATA%\.liveplay\gemini-sidecar\profiles.json`, single-flight lock, `execFile` aman tanpa `shell: true`, redaksi penuh isi cookie).
- [ ] Hubungkan `registerGeminiSetupRoutes()` dan guard anti-tunnel `/api/gemini-setup/` di `apps/server/index.ts` (maks +2 baris, tetap `< 1.000` baris).
- [ ] Implementasikan `apps/dashboard/gemini-setup-card.tsx` (status sidecar, daftar profil dengan badge 4-mode, form tambah profil, tombol **Buka Chrome Login**, **Sync Semua (Headless)**, **Cek Ulang**, dan **Hapus** memakai `<DashboardConfirmDialog />`).
- [ ] Pasang `<GeminiSetupCard />` di `apps/dashboard/app-settings.tsx`, tambahkan tombol pintas di `apps/dashboard/games/panjat-pinang/mc-qa-panel.tsx`, dan teruskan prop dari `apps/dashboard/index.tsx`.
- [ ] Tambahkan gaya token CSS di `apps/dashboard/theme.css` (mematuhi kontras WCAG tema Terang/Gelap & *Anti-Stretched Input*).

### Fase 4: Validasi & Pengujian
- [ ] Jalankan `node --test tests/gemini-dashboard-ui.test.ts tests/dashboard-theme.test.ts tests/dashboard-multigame.test.ts` (lulus 100%).
- [ ] Jalankan `npm run check`, `npm run build`, `NODE_OPTIONS=--use-system-ca npm test`, dan `npm run e2e` (verifikasi tab Pengaturan Aplikasi di tema Terang & Gelap).
- [ ] Verifikasi metrik baris `apps/server/index.ts` (`< 1.000`) dan `apps/dashboard/index.tsx` (`< 1.000`), serta `git diff --check`.

### Fase 5: Final Commit, Push & UAT Pemilik
- [ ] Perbarui `docs/STATUS.md` dan `docs/TODO.md` dengan bukti tes otomatis & batasan UAT nyata.
- [ ] Commit ke `dev`, push ke `origin/dev`, dan cocokkan `git rev-parse HEAD` vs `git ls-remote origin refs/heads/dev`.
- [ ] Serahkan langkah UAT singkat: buka Dashboard → **Pengaturan Aplikasi** → tambah `prof_01` → klik **Buka Chrome Login** → login Google & tutup Chrome → pastikan badge berubah menjadi **Cookies: Aktif**.

---

> **Catatan Urutan Eksekusi:** Plan ini bekerja berpasangan dengan [plan-local-gemini-sidecar.md](plan-local-gemini-sidecar.md). Idealnya kita mengeksekusi **Plan Sidecar (Backend Python + Harvester)** terlebih dahulu, lalu langsung lanjut ke **Plan Dashboard UI** ini agar tombol **Buka Chrome Login** dan **Sync Semua** langsung terhubung ke skrip nyata. Silakan tinjau dan klik **Proceed** jika setuju!
