# Plan Detail: Auto-Open Dashboard (App Mode) & Panel Tunnel Link di Dashboard

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya
- **Baseline Terkini**: Repositori berada di branch `antigravity` (tersinkron dengan `main` `20d7909` + perbaikan fail-soft cleanup `tts-edge.ts` di `468f850`). Seluruh 171 unit test lulus.
- **Masalah / Kebutuhan Saat Ini**:
  1. Saat menjalankan `npm run start:tunnel` (maupun `npm start`), Dashboard pribadi (`http://127.0.0.1:3210/dashboard#token=...`) belum terbuka otomatis karena `openDashboard` di `apps/server/cli-args.ts` default-nya `false` dan skrip `start:tunnel` di `package.json` belum menyertakan `open`. Selain itu, `openInBrowser()` saat ini membuka tab browser biasa (address bar terlihat, berisiko menampakkan `#token=` saat *screen share*), belum mencoba mode *App Window* (`--app=<url>`).
  2. URL publik **Cloudflare Tunnel** (`https://*.trycloudflare.com/game`) saat ini hanya dicetak di terminal (`apps/server/cli.ts`) dan belum dikirim ke `/api/operator`, sehingga operator tidak bisa melihat status tunnel, menyalin URL tunnel, atau menyalakan/mematikan tunnel dari UI Dashboard.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (<1.000) | Estimasi Dampak | Status Kepatuhan |
|---|---:|---:|---:|---|
| [apps/server/cli-args.ts](file:///d:/liveplay-engine/apps/server/cli-args.ts) | 115 | 885 | +35 baris (~150) | Aman |
| [apps/server/cli.ts](file:///d:/liveplay-engine/apps/server/cli.ts) | 124 | 876 | +25 baris (~149) | Aman |
| [apps/server/index.ts](file:///d:/liveplay-engine/apps/server/index.ts) | 337 | 663 | +30 baris (~367) | Aman |
| [apps/dashboard/config.ts](file:///d:/liveplay-engine/apps/dashboard/config.ts) | 56 | 944 | +8 baris (~64) | Aman |
| [apps/dashboard/settings.tsx](file:///d:/liveplay-engine/apps/dashboard/settings.tsx) | 213 | 787 | +55 baris (~268) | Aman |
| [apps/dashboard/index.tsx](file:///d:/liveplay-engine/apps/dashboard/index.tsx) | 352 | 648 | +25 baris (~377) | Aman |
| [package.json](file:///d:/liveplay-engine/package.json) | 40 | 960 | +2 baris (~42) | Aman |
| [tests/cli-args.test.ts](file:///d:/liveplay-engine/tests/cli-args.test.ts) | ~65 | ~935 | +25 baris (~90) | Aman |
| [tests/server.test.ts](file:///d:/liveplay-engine/tests/server.test.ts) | ~290 | ~710 | +35 baris (~325) | Aman |

---

## 3. Arsitektur & Desain Ideal

### A. Auto-Open Dashboard sebagai "Apps" (`--app` Window Mode)
1. **Perilaku Default yang Aman**:
   - Tambahkan flag `--no-open` / `no-open` di `parseCliArgs` agar lingkungan non-interaktif/headless tetap bisa mematikan auto-open.
   - Pada `package.json`, ubah `start:tunnel` menjadi `node apps/server/cli.ts --tunnel open` (atau jadikan `openDashboard` otomatis aktif saat `interactive` TTY kecuali `--no-open` diberikan—opsi lebih aman: aktifkan di `start:tunnel` dan `start:live`, serta dukung `--no-open`).
2. **Deteksi App Window (Windows / Edge / Chrome)**:
   - Tambahkan fungsi `openDashboardApp(url)` di `apps/server/cli-args.ts`:
     - Memvalidasi URL loopback (`http://127.0.0.1:<port>/...` atau `http://localhost:<port>/...`).
     - Di Windows, mencari binary `msedge.exe` atau `chrome.exe` pada lokasi instalasi standar (`Program Files`, `Program Files (x86)`, `LOCALAPPDATA`).
     - Jika ditemukan, jalankan `spawn(browserBin, ['--app=' + url], { detached: true, stdio: 'ignore' })` sehingga Dashboard terbuka sebagai **jendela aplikasi mandiri** tanpa address bar (menjaga kerahasiaan `#token=` dan terasa seperti aplikasi desktop).
     - Jika tidak ditemukan (atau OS lain), otomatis *fallback* ke `openInBrowser(url)` (browser default OS).

### B. Penempatan & Alur Data Tunnel Link di Dashboard
1. **Alur Data Server -> Dashboard**:
   - `cli.ts` menyimpan `tunnelState: { status: 'off' | 'connecting' | 'ready' | 'error'; url?: string; error?: string }` serta fungsi `toggleTunnel` dan meneruskannya ke `buildServer({ ..., tunnel })`.
   - `POST /api/operator` di `apps/server/index.ts` menyertakan objek `tunnel` pada respons JSON (dipolling setiap 3 detik oleh `useOperator` di `apps/dashboard/settings.tsx`).
   - Tambahkan endpoint terautentikasi `POST /api/tunnel` (butuh `Bearer <token>` & host loopback, sama seperti `/api/config` dan `/api/host`) dengan payload `{ action: 'start' | 'stop' }` agar operator bisa menyalakan atau mematikan tunnel langsung dari Dashboard.
2. **Desain UI Ideal di Tab & Pratinjau**:
   - **Lokasi Utama — Tab `Sumber & pengaturan`**:
     - Tambahkan kartu **`Tautan siaran & Cloudflare Tunnel`** di tab **`Sumber & pengaturan`** (paling ideal karena seluruh pengaturan sumber TikFinity dan konektivitas siaran berada di tab ini).
     - Komponen kartu:
       1. **Indikator Status**: `Aktif` (hijau), `Menyambungkan…` (kuning), `Mati` (netral), atau pesan `Error` bila `cloudflared` gagal/belum terpasang.
       2. **URL Tunnel Publik (LIVE Studio / OBS Remote)**: kotak teks *read-only* berisi `https://xxxx.trycloudflare.com/game` + tombol **`Salin Tunnel`** dengan umpan balik `Tersalin`.
       3. **URL Game Lokal (OBS Lokal)**: `http://127.0.0.1:3210/game` + tombol **`Salin Lokal`**.
       4. **Tombol Aksi**: **`Nyalakan Tunnel`** / **`Matikan Tunnel`** (memanggil `POST /api/tunnel`).
   - **Akses Cepat di Panel Pratinjau (`<aside>`)**:
     - Ketika `operator?.tunnel?.status === 'ready'` dan `operator.tunnel.url` tersedia, tampilkan tombol/aksi cepat **`Salin Tunnel`** (atau status ringkas `Tunnel aktif`) tepat di area pratinjau kanan agar operator tidak perlu pindah tab saat sedang mengoperasikan tab `Utama`.

```mermaid
flowchart LR
  CLI["cli.ts (toggleTunnel + openDashboardApp)"] -->|status & control| SRV["apps/server/index.ts"]
  CLI -->|--app=dashboard#token=...| APP["Jendela App Edge/Chrome"]
  SRV -->|POST /api/operator + tunnel| DASH["Dashboard (settings.tsx & index.tsx)"]
  DASH -->|POST /api/tunnel start/stop| SRV
  DASH -->|Tab Sumber & pengaturan| CARD["Kartu Tautan Siaran & Tunnel"]
  DASH -->|Panel Pratinjau Kanan| QUICK["Tombol Cepat Salin Tunnel"]
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi & Kontrak (SRS)
- [ ] Perbarui `docs/SRS.md` untuk mendokumentasikan kontrak `tunnel` pada `POST /api/operator`, endpoint `POST /api/tunnel`, serta perilaku `--open` / `--no-open` dan mode jendela `--app`.
- [ ] Commit pembaruan `docs/SRS.md` (`docs(srs): ...`) sebelum menyentuh kode aplikasi.

### Fase 2: TDD Pre-Flight (Tes Gagal Lebih Dulu)
- [ ] Tambahkan unit test di `tests/cli-args.test.ts` untuk flag `--no-open` serta validasi `openDashboardApp` (hanya menerima URL loopback yang valid).
- [ ] Tambahkan unit test di `tests/server.test.ts` untuk memastikan `POST /api/operator` mengembalikan status `tunnel` dan `POST /api/tunnel` (`start`/`stop`) terproteksi token Bearer serta menolak akses dari tunnel publik.
- [ ] Jalankan `node --test tests/cli-args.test.ts tests/server.test.ts` dan amati kegagalan TDD.

### Fase 3: Implementasi Kode
- [ ] Perbarui `apps/server/cli-args.ts`: dukung `--no-open` dan tambahkan helper `openDashboardApp(url)` (deteksi `msedge.exe`/`chrome.exe` dengan `--app=`, fallback ke `openInBrowser`).
- [ ] Perbarui `apps/server/cli.ts` & `package.json`: teruskan state & kontrol tunnel ke `buildServer`, panggil `openDashboardApp` saat startup, dan aktifkan `open` di `npm run start:tunnel`.
- [ ] Perbarui `apps/server/index.ts`: sertakan field `tunnel` di `POST /api/operator` dan tambahkan route `POST /api/tunnel`.
- [ ] Perbarui `apps/dashboard/config.ts`, `apps/dashboard/settings.tsx`, dan `apps/dashboard/index.tsx`: tambahkan tipe `TunnelState`, kartu `Tautan siaran & Cloudflare Tunnel` di tab `Sumber & pengaturan`, serta tombol salin cepat saat tunnel aktif di panel pratinjau kanan.

### Fase 4: Validasi & Pengujian
- [ ] Jalankan `npm run check`, `npm test`, dan `npm run build` hingga seluruhnya lulus 100%.
- [ ] Uji manual `npm run start:tunnel` di Windows untuk memverifikasi Dashboard terbuka otomatis sebagai jendela app dan URL `trycloudflare.com/game` tampil serta bisa disalin & dikontrol dari Dashboard.

### Fase 5: Finalisasi & Dokumentasi
- [ ] Perbarui `docs/STATUS.md` dan `AGENTS.md` (jika ada perubahan argumen CLI `--no-open`).
- [ ] Review `git diff`, commit seluruh perubahan ke branch `antigravity`, push ke `origin/antigravity`, dan verifikasi hash `HEAD` dengan `git ls-remote origin antigravity`.
