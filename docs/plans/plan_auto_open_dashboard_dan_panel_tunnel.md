# Plan Detail: Auto-Open Dashboard (App Mode), Panel Tunnel Link & Sinkronisasi Tab Dashboard

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya
- **Baseline Terkini**: Branch `antigravity` (tersinkron dengan `main` `20d7909` + perbaikan fail-soft cleanup `tts-edge.ts` di `468f850`). Seluruh 171 unit test lulus.
- **Hasil Analisis Mendalam Kondisi Aktual Dashboard**:
  1. **Auto-Open Dashboard (`--app` Window Mode)**: `npm run start:tunnel` di `package.json` belum menyertakan `open`, dan `openInBrowser()` di `apps/server/cli-args.ts` membuka tab browser biasa (address bar terlihat, berisiko menampakkan `#token=` saat *share screen*) alih-alih jendela aplikasi mandiri (`--app=<url>`).
  2. **Tunnel Link Belum Tersinkron ke Dashboard**: URL publik `https://*.trycloudflare.com/game` saat ini hanya dicetak di terminal (`apps/server/cli.ts`), belum dikirim via `/api/operator`, dan belum ada endpoint `POST /api/tunnel` untuk kontrol dari Dashboard.
  3. **Kartu `Kendali koki` (`HostPanel`) di Tab `Utama` Sudah Redundan**:
     - Koki di `Warung Bakso Nusantara` sudah berjalan **otomatis** (auto-cook saat ada pesanan, auto-clean setiap `autoCleanSec` detik, plus perintah chat `BERSIH`).
     - Kartu `Kendali koki` di [host-panel.tsx](file:///d:/liveplay-engine/apps/dashboard/host-panel.tsx) memakan ruang teratas tab `Utama` untuk fungsi manual yang tidak lagi diperlukan.
  4. **Kartu `Monitor tampilan` (`DisplayPanel`) di Tab `Utama` Masih Berorientasi OBS**:
     - [display-panel.tsx](file:///d:/liveplay-engine/apps/dashboard/display-panel.tsx) masih menampilkan teks *"gunakan URL game di OBS"* dan *"Periksa hasil siaran langsung di OBS atau LIVE Studio"* dalam satu kartu besar di tab `Utama`.
     - Secara teknis, pelaporan `/api/display` **tetap dibutuhkan di balik layar** untuk fitur anti-gema (*single-owner TTS* dan *auto-mute* pratinjau saat tab/layar LIVE Studio aktif). Namun tampilannya tidak perlu lagi menjadi kartu besar di tab `Utama` — cukup diringkas menjadi **indikator status ringkas** + dipadukan ke kartu **Tautan Siaran & Cloudflare Tunnel** di tab `Sumber & pengaturan`.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (<1.000) | Estimasi Dampak | Status Kepatuhan |
|---|---:|---:|---:|---|
| [apps/server/cli-args.ts](file:///d:/liveplay-engine/apps/server/cli-args.ts) | 115 | 885 | +35 baris (~150) | Aman |
| [apps/server/cli.ts](file:///d:/liveplay-engine/apps/server/cli.ts) | 124 | 876 | +25 baris (~149) | Aman |
| [apps/server/index.ts](file:///d:/liveplay-engine/apps/server/index.ts) | 337 | 663 | +30 baris (~367) | Aman |
| [apps/dashboard/config.ts](file:///d:/liveplay-engine/apps/dashboard/config.ts) | 56 | 944 | +8 baris (~64) | Aman |
| [apps/dashboard/settings.tsx](file:///d:/liveplay-engine/apps/dashboard/settings.tsx) | 213 | 787 | +60 baris (~273) | Aman |
| [apps/dashboard/index.tsx](file:///d:/liveplay-engine/apps/dashboard/index.tsx) | 352 | 648 | -10 / +25 (~367) | Aman |
| [apps/dashboard/theme.css](file:///d:/liveplay-engine/apps/dashboard/theme.css) | 118 | 882 | +18 baris (~136) | Aman |
| [package.json](file:///d:/liveplay-engine/package.json) | 40 | 960 | +2 baris (~42) | Aman |
| [tests/cli-args.test.ts](file:///d:/liveplay-engine/tests/cli-args.test.ts) | ~65 | ~935 | +25 baris (~90) | Aman |
| [tests/server.test.ts](file:///d:/liveplay-engine/tests/server.test.ts) | ~290 | ~710 | +35 baris (~325) | Aman |
| [tests/dashboard.test.ts](file:///d:/liveplay-engine/tests/dashboard.test.ts) | ~200 | ~800 | Penyesuaian test panel | Aman |

---

## 3. Arsitektur & Sinkronisasi Seluruh Tab Dashboard

### A. Auto-Open Dashboard sebagai "Apps" (`--app` Window Mode)
1. **Perilaku CLI**:
   - Tambahkan flag `--no-open` / `no-open` di `parseCliArgs` agar lingkungan non-interaktif/CI tetap bisa menonaktifkan buka otomatis.
   - Ubah `start:tunnel` di `package.json` menjadi `node apps/server/cli.ts --tunnel open`.
2. **Deteksi Jendela App (`openDashboardApp`)**:
   - Di Windows, `openDashboardApp(url)` mencari `msedge.exe` atau `chrome.exe` pada lokasi standar (`Program Files`, `Program Files (x86)`, `LOCALAPPDATA`) lalu menjalankannya dengan `--app=<url>` (jendela aplikasi mandiri tanpa address bar agar `#token=` aman).
   - Jika tidak ditemukan atau di OS lain, otomatis *fallback* ke `openInBrowser(url)`.

### B. Sinkronisasi Data Tunnel & Status Siaran (Server -> Dashboard)
1. `cli.ts` meneruskan state tunnel (`status: 'off' | 'connecting' | 'ready' | 'error'`, `url?`, `error?`) dan fungsi `toggleTunnel` ke `buildServer`.
2. `POST /api/operator` mengembalikan field `tunnel` (ikut ter-update otomatis setiap 3 detik di `useOperator`).
3. Route baru `POST /api/tunnel` (terproteksi `Bearer <token>` & host loopback, `action: 'start' | 'stop'`) memungkinkan operator menyalakan/mematikan tunnel langsung dari Dashboard.

### C. Tata Letak Sinkron di Semua Tab Dashboard

| Bagian / Tab | Perubahan yang Dilakukan | Tujuan Sinkronisasi |
|---|---|---|
| **Header & Bar Status** | Tampilkan badge ringkas status **Tunnel** (`Tunnel aktif` / `Lokal`) & **Layar LIVE Studio** (`Terhubung` / `Belum`) di bar atas. | Operator langsung melihat status koneksi tanpa kartu besar `Monitor tampilan`. |
| **Tab 1: `Utama`** | - **Hapus kartu `Kendali koki`** (koki sudah otomatis).<br>- **Hapus kartu `Monitor tampilan`** (hapus teks OBS).<br>- Saat mode `simulator`: tampilkan **Interaksi penonton** + **Pelanggan aktif & Skor tertinggi**.<br>- Saat mode `tikfinity`: tampilkan status koneksi **TikFinity** & info **Tautan LIVE Studio** ringkas + **Pelanggan aktif & Skor tertinggi**. | Tab `Utama` bersih, fokus 100% pada jalannya siaran & interaksi penonton. |
| **Tab 2: `Aturan Live`** | Pertahankan seluruh aturan live tanpa reset (`Bersih otomatis`, `TTS`, `Mesin suara TTS`, `Teguran`, `NPC`, `Jeda`, `Tinggi mangkuk`, `Auto-bersih`). | Tetap konsisten dan langsung sinkron dengan state sesi. |
| **Tab 3: `Suasana`** | Pertahankan kontrol suasana (`Otomatis`/`Pagi`/`Malam`/`Hujan`/`Mati` & volume). | Tidak berubah, tetap sinkron dengan audio renderer. |
| **Tab 4: `Sumber & pengaturan`** | Tambahkan kartu baru **`Tautan Siaran (LIVE Studio) & Tunnel`**:<br>1. Status Cloudflare Tunnel (`Aktif` / `Menyambungkan…` / `Mati` / `Error`).<br>2. Kotak URL Publik Tunnel (`https://...trycloudflare.com/game`) + tombol **`Salin Tunnel`**.<br>3. Kotak URL Lokal (`http://127.0.0.1:3210/game`) + tombol **`Salin Lokal`**.<br>4. Tombol **`Nyalakan Tunnel`** / **`Matikan Tunnel`** (`POST /api/tunnel`).<br>5. Status koneksi layar eksternal LIVE Studio (pengganti teks OBS). | Pusat tunggal untuk semua pengaturan sumber & tautan siaran TikTok LIVE Studio. |
| **Panel Pratinjau Kanan (`<aside>`)** | Tombol **`Salin URL`** otomatis memprioritaskan URL Tunnel jika `tunnel.status === 'ready'` (dengan label **`Salin Tunnel`**), atau URL lokal jika tunnel mati (**`Salin Lokal`**), tetap berdampingan dengan `Buka game`, `Suara`, dan `Rekam (AI)`. | Salin tautan sekali klik tanpa harus pindah tab. |

```mermaid
flowchart LR
  CLI["cli.ts (openDashboardApp + toggleTunnel)"] -->|app window| DASH["Dashboard App Window"]
  CLI -->|tunnel state & control| SRV["apps/server/index.ts"]
  SRV -->|POST /api/operator + tunnel| DASH
  DASH -->|POST /api/tunnel| SRV
  DASH -->|Tab Utama| T1["Interaksi Penonton + Pelanggan & Skor (Tanpa Kendali Koki & Monitor OBS)"]
  DASH -->|Tab Sumber & pengaturan| T4["Tautan LIVE Studio & Tunnel + Pengaturan Dasar"]
  DASH -->|Pratinjau Kanan| ASIDE["Salin Tunnel/Lokal + Buka Game + Suara + Rekam AI"]
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi & Kontrak (SRS)
- [ ] Perbarui `docs/SRS.md` untuk mendokumentasikan:
  - Kontrak `tunnel` pada `POST /api/operator` dan route `POST /api/tunnel`.
  - Argumen `--no-open` dan perilaku `openDashboardApp` (`--app` window mode).
  - Penyederhanaan tab `Utama` Dashboard (penghapusan kartu `Kendali koki` & `Monitor tampilan` OBS, pemindahan ringkasan tautan LIVE Studio ke tab `Sumber & pengaturan` & badge header).
- [ ] Commit pembaruan `docs/SRS.md` (`docs(srs): ...`) sebelum menyentuh kode aplikasi.

### Fase 2: TDD Pre-Flight (Tes Gagal Lebih Dulu)
- [ ] Tambahkan unit test di `tests/cli-args.test.ts` untuk `--no-open` dan validasi URL loopback pada `openDashboardApp`.
- [ ] Tambahkan unit test di `tests/server.test.ts` untuk `tunnel` pada `POST /api/operator` serta autentikasi/validasi `POST /api/tunnel`.
- [ ] Perbarui/tambahkan ekspektasi di `tests/dashboard.test.ts` terkait penghapusan kartu `Kendali koki` & `Monitor tampilan` dari tab `Utama` serta komponen panel tunnel.
- [ ] Jalankan tes target dan amati kegagalan TDD.

### Fase 3: Implementasi Kode
- [ ] Perbarui `apps/server/cli-args.ts`, `apps/server/cli.ts`, dan `package.json` (`--no-open`, `openDashboardApp`, `start:tunnel` menyertakan `open`, dan meneruskan `tunnel` ke `buildServer`).
- [ ] Perbarui `apps/server/index.ts` (field `tunnel` di `POST /api/operator` dan route `POST /api/tunnel`).
- [ ] Perbarui `apps/dashboard/config.ts`, `apps/dashboard/settings.tsx`, `apps/dashboard/index.tsx`, dan `apps/dashboard/theme.css`:
  - Hapus render `HostPanel` (`Kendali koki`) dan `DisplayPanel` (`Monitor tampilan`) dari tab `Utama`.
  - Tambahkan badge status ringkas di header & kartu `Tautan Siaran (LIVE Studio) & Tunnel` di tab `Sumber & pengaturan`.
  - Sinkronkan tombol `Salin Tunnel` / `Salin Lokal` di panel pratinjau kanan.
  - Catatan kebersihan kode: cek apakah `host-panel.tsx` dan `display-panel.tsx` masih diperlukan atau bisa dihapus/dipertahankan tanpa impor mati; pastikan tidak ada kode mati atau impor tak terpakai.

### Fase 4: Validasi & Pengujian
- [ ] Jalankan `npm run check`, `npm test`, dan `npm run build` hingga seluruhnya lulus 100%.
- [ ] Verifikasi tampilan & fungsi dengan menjalankan server lokal / `npm run start:tunnel`.

### Fase 5: Finalisasi & Dokumentasi
- [ ] Perbarui `docs/STATUS.md` dan `AGENTS.md` (argumen `--no-open` & ringkasan perubahan Dashboard).
- [ ] Review `git diff`, commit seluruh perubahan ke branch `antigravity`, push ke `origin/antigravity`, dan verifikasi hash `HEAD` dengan `git ls-remote origin antigravity`.
