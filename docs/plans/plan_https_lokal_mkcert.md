# Rencana Kerja: HTTPS Lokal 1× Setup (`mkcert`), `wss://`, dan Alias `/game.html`

> [!IMPORTANT]
> Dokumen ini menunggu persetujuan (*review/feedback*) Anda sebelum ada modifikasi kode aplikasi. Setelah disetujui, eksekusi mengikuti urutan Fase 1 → Fase 5 di bawah.

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya

### Latar Belakang Masalah
1. Sebelumnya pada branch `feat/wb-dialog-v6`, patch `[TUNNEL-UI-FIX]` (`c60e0fa`) sudah memperbaiki UI Subdomain Tetap (Named Tunnel), auto-prefix `https://`, sanitasi token, dan override mode `quick`.
2. Saat siaran/pengujian lokal dengan `node apps/server/cli.ts open`:
   - `https://liveplay.intisariapps.com/game` (serta `/game.js` & `/game.css`) aktif dan mengembalikan HTTP `200`.
   - Namun ditemukan **2 proses `cloudflared` berjalan bersamaan** (Windows Service `Cloudflared agent` PID `14580` dan child process CLI PID `1764`), sehingga sempat memicu `Tunnel berhenti (kode 4294967295)`.
   - Saat tunnel mati, jalur ke subdomain ikut terputus sehingga server tidak bisa mengirim perintah `reload` dan gambar di Browser Source terlihat diam/stuck pada frame terakhir.
3. Untuk kebutuhan overlay lokal di TikTok LIVE Studio yang **kebal terhadap putusnya tunnel/internet**, pengguna menanyakan dukungan:
   - Alias URL `/game.html` di samping `/game`.
   - Dukungan `https://127.0.0.1:3210/game.html` dengan **1× setup per PC** menggunakan `mkcert`.

### Temuan Teknis Saat Ini (Hasil Inspeksi Langsung)
- `apps/server/index.ts` masih memakai HTTP polos: `Fastify({bodyLimit:8192})` (baris `107`), tanpa opsi `https`.
- Cek `origin` di `apps/server/index.ts` (baris `299` dan `329`) masih meng-hardcode `'http://' + host` untuk akses lokal dan `/api/auth/sync`.
- Route `/game` terdaftar di `overlayPaths` (baris `279`) dan `app.get('/game', ...)` (baris `404`), sedangkan `/game.html` belum didaftarkan.
- **Kabar baik untuk WebSocket**: baik `packages/client/index.ts` maupun `packages/client/panjat-pinang.ts` (baris `137`) sudah membentuk URL WS dengan `location.href.replace(/^http/, 'ws')`, sehingga `https://` otomatis menjadi `wss://` tanpa mengubah kode client.
- `mkcert` belum terdeteksi di `PATH` mesin ini (cek `Get-Command mkcert`).
- **Catatan batasan sistem**: `mkcert -install` tetap memerlukan **1× persetujuan Admin Windows (UAC)** saat pertama kali memasang Root CA. Aplikasi tidak akan mencoba melewati UAC.
- **Catatan batasan CEF TikTok LIVE Studio**: Chrome/Edge di Windows otomatis memercayai Windows Trusted Root Certification Authorities. Untuk TikTok LIVE Studio tetap perlu **1× UAT manual** guna memastikan build CEF-nya tidak memakai CA bundle terpisah.

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

| Berkas Target | Baris Saat Ini (`Measure-Object` / total) | Sisa Kuota (< 1.000) | Estimasi Dampak | Strategi Kepatuhan |
|---|---:|---:|---:|---|
| `apps/server/index.ts` | 940 baris *(955 baris raw)* | **60 baris** *(45 raw)* | +12 / −4 baris | **>= 850 baris**: wajib ekstraksi logika TLS/cert/origin ke modul baru `apps/server/local-https.ts`. |
| `apps/server/local-https.ts` *(baru)* | 0 baris | 1.000 baris | +75 baris | Helper deteksi cert lokal, validasi pasangan key/cert, & helper cek `origin` lokal (`http://` / `https://`). |
| `scripts/setup-local-https.mjs` *(baru)* | 0 baris | 1.000 baris | +85 baris | Skrip CLI 1× setup: cek `mkcert`, jalankan `mkcert -install` (UAC user), buat cert `127.0.0.1` + `localhost` di `certs/`. |
| `apps/server/cli.ts` | 204 baris | 796 baris | +12 / −4 baris | Gunakan skema URL dinamis (`http://` atau `https://`) saat cetak URL & argumen `open` browser. |
| `apps/dashboard/settings.tsx` | 413 baris | 587 baris | +10 / −2 baris | Opsional ringan: tampilkan status HTTPS lokal & petunjuk 1× perintah `npm run setup:https`. |
| `packages/client/index.ts` | 94 baris | 906 baris | 0 baris | Sudah otomatis `wss://` dari `location.href.replace(/^http/, 'ws')`. |
| `packages/client/panjat-pinang.ts` | 160 baris | 840 baris | 0 baris | Sudah otomatis `wss://`. |
| `package.json` | 51 baris | 949 baris | +1 baris | Tambah script `"setup:https": "node scripts/setup-local-https.mjs"`. |
| `.gitignore` | 9 baris | 991 baris | +1 baris | Abaikan folder `certs/` agar private key lokal tidak pernah ter-commit ke Git. |
| `tests/local-https.test.ts` *(baru)* | 0 baris | 1.000 baris | +80 baris | Unit test terisolasi (tanpa UAC/jaringan): load cert, fallback HTTP, cek origin `http`/`https`, alias `/game.html`. |

> [!WARNING]
> **Keamanan & Kompatibilitas**: Folder `certs/` **wajib** ditambahkan ke `.gitignore` sebelum `setup:https` dijalankan. Jika `certs/localhost-key.pem` atau `certs/localhost.pem` tidak ditemukan, server **tetap fallback aman ke HTTP** seperti sekarang (zero breaking change).

---

## 3. Arsitektur & Diagram Alur

```mermaid
flowchart TD
    A["1× Setup: npm run setup:https"] --> B{"mkcert ada di PATH?"}
    B -- "Tidak" --> C["Tampilkan panduan install:\nwinget install FiloSottile.mkcert"]
    B -- "Ya" --> D["Jalankan mkcert -install\n(1× Prompt Admin/UAC Windows)"]
    D --> E["Generate certs/localhost.pem\n& certs/localhost-key.pem\n(127.0.0.1, localhost)"]

    F["Start Server:\nnode apps/server/cli.ts"] --> G["local-https.ts:\nCek certs/localhost*.pem"]
    G -- "Tidak ada / tidak valid" --> H["Mode HTTP (Default)\nhttp://127.0.0.1:3210"]
    G -- "Ada & valid" --> I["Mode HTTPS Lokal\nhttps://127.0.0.1:3210"]

    I --> J["Fastify + WSS Otomatis\n(/game, /game.html, /ws)"]
    I --> K["Guard Origin Terima\nhttps://host & http://host"]
    H --> L["Guard Origin HTTP\n+ Cloudflare Tunnel Tetap Jalan"]
```

### Pilihan Desain Penting (Transparansi Dampak)
1. **Default tetap aman (HTTP fallback)**: Tanpa menjalankan `npm run setup:https`, perilaku LivePlay **100% tidak berubah**.
2. **Satu port (`3210`)**: Saat sertifikat lokal tersedia, server melayani `https://127.0.0.1:3210` (termasuk `/dashboard`, `/game`, `/game.html`, `/ws` → `wss://`).
3. **Alias `/game.html`**: Ditambahkan ke `overlayPaths` dan `app.get('/game.html', ...)` di **kedua mode** (HTTP maupun HTTPS, lokal maupun tunnel).
4. **Dampak Cloudflare Tunnel (jika tetap dipakai bersamaan dengan HTTPS lokal)**: Jika server berjalan di `https://127.0.0.1:3210`, origin `cloudflared` harus diarahkan ke `https://127.0.0.1:3210` (dengan `noTLSVerify`) atau pengguna cukup memakai flag `--http` / env `LIVEPLAY_LOCAL_HTTPS=0` saat ingin memakai tunnel. Detail ini dicatat jelas pada Fase 1 (SRS) & CLI.

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi & Spesifikasi (SRS)
- [ ] Perbarui `docs/SRS.md` untuk mencatat:
  - [ ] Kontrak env/config `LIVEPLAY_LOCAL_HTTPS` (`auto` default jika cert ada, `0`/`false` untuk paksa HTTP).
  - [ ] Alias route `/game.html` setara `/game` di `overlayPaths`.
  - [ ] Aturan keamanan: `certs/` tidak pernah masuk Git; UAC `mkcert -install` dijalankan langsung oleh pengguna.
- [ ] Commit perubahan dokumentasi (`docs(srs): perbarui spesifikasi https lokal mkcert dan alias game.html`).

### Fase 2: TDD Pre-Flight (Tes Dahulu)
- [ ] Buat `tests/local-https.test.ts` (sepenuhnya terisolasi memakai `mkdtempSync` & sertifikat uji sementara / mock):
  - [ ] Test deteksi cert: tidak ada file → kembalikan `null` (fallback HTTP).
  - [ ] Test deteksi cert: file kosong / pasangan tidak lengkap → kembalikan `null` + alasan jelas.
  - [ ] Test `LIVEPLAY_LOCAL_HTTPS=0` memaksa HTTP walau file cert ada.
  - [ ] Test helper `isAllowedLocalOrigin(origin, host, isHttps)`: menerima `https://<host>` saat HTTPS aktif, menolak origin asing (`https://evil.example`).
  - [ ] Test HTTP `GET /game.html` mengembalikan `200` dengan konten `<div id="root"></div>`.
- [ ] Jalankan `node --test tests/local-https.test.ts` dan amati kegagalan awal (red phase).

### Fase 3: Implementasi Modular (Kepatuhan < 1.000 Baris)
- [ ] Tambahkan `certs/` ke `.gitignore`.
- [ ] Buat `apps/server/local-https.ts`:
  - [ ] `resolveLocalHttps(baseDir, env)` → `{enabled, key, cert, certPath, keyPath, reason?}`
  - [ ] `isAllowedLocalOrigin(origin, host, isHttps)`
- [ ] Modifikasi minimal `apps/server/index.ts` (tetap di bawah 1.000 baris):
  - [ ] Aktifkan opsi `https: {key, cert}` pada `Fastify(...)` bila `resolveLocalHttps(...)` aktif.
  - [ ] Perbarui cek `origin` lokal dan `/api/auth/sync` memakai helper `isAllowedLocalOrigin`.
  - [ ] Tambahkan `'/game.html'` ke `overlayPaths` dan daftarkan `app.get('/game.html', ...)`.
- [ ] Perbarui `apps/server/cli.ts`:
  - [ ] Cetak skema URL (`http://` atau `https://`) sesuai status server aktif.
  - [ ] Dukung flag `--http` (opsional) untuk memaksa HTTP saat memakai Cloudflare Tunnel.
- [ ] Buat `scripts/setup-local-https.mjs` dan daftarkan `"setup:https"` di `package.json`:
  - [ ] Cek keberadaan `mkcert` (jika belum ada, tampilkan instruksi `winget install FiloSottile.mkcert` dan keluar rapi).
  - [ ] Jalankan `mkcert -install` (1× UAC Windows oleh pengguna).
  - [ ] Buat `certs/localhost.pem` & `certs/localhost-key.pem` untuk `127.0.0.1` dan `localhost`.
  - [ ] Tampilkan ringkasan URL `https://127.0.0.1:3210/game.html` & langkah uji di TikTok LIVE Studio.
- [ ] *(Opsional ringan)* Perbarui `apps/dashboard/settings.tsx` untuk menampilkan tautan `/game.html` & status HTTPS lokal (`Aktif` / `Belum di-setup`).

### Fase 4: Validasi & Pengujian
- [ ] Jalankan `node --test tests/local-https.test.ts` (target: 100% lulus).
- [ ] Jalankan `node --test tests/tunnel-config.test.ts` (memastikan tidak ada regresi tunnel).
- [ ] Jalankan `npm run build` (target: `EXIT:0`).
- [ ] Jalankan `npm run check` (pastikan 0 error baru pada seluruh berkas yang disentuh; catat error pre-existing terpisah).
- [ ] Verifikasi metrik baris seluruh berkas yang disentuh tetap `< 1.000` baris.
- [ ] Daftar UAT manual untuk pemilik (pasca-implementasi):
  1. Install `mkcert` (jika belum) lalu jalankan `npm run setup:https` (1× setujui UAC).
  2. Jalankan `node apps/server/cli.ts open` → pastikan dashboard & `https://127.0.0.1:3210/game.html` terbuka tanpa peringatan SSL di browser.
  3. Pasang `https://127.0.0.1:3210/game.html` sebagai Browser Source di **TikTok LIVE Studio** → verifikasi tampil, bergerak, dan `Layar eksternal LIVE Studio: Terhubung`.
  4. Matikan tunnel Cloudflare (atau cabut koneksi) → verifikasi game di LIVE Studio tetap berjalan normal tanpa stuck.

### Fase 5: Finalisasi & Sinkronisasi Git
- [ ] Perbarui `docs/STATUS.md` dengan hasil tes, berkas utama, dan status UAT.
- [ ] Tinjau `git diff` & `git status` (pastikan `certs/` tidak ikut staged).
- [ ] Commit & push ke branch kerja aktif `origin/feat/wb-dialog-v6`, lalu verifikasi `git rev-parse HEAD` == `git ls-remote origin refs/heads/feat/wb-dialog-v6`.

---

## 5. Pertanyaan / Keputusan Sebelum Eksekusi
1. **Alias `/game.html`**: Apakah cukup **menambahkan** `/game.html` sebagai alias (sehingga `/game` yang lama tetap jalan), atau perlu redirect dari `/game` ke `/game.html`? *(Rekomendasi: alias saja agar tidak mematahkan tautan/skrip lama.)*
2. **UI Dashboard**: Apakah petunjuk `npm run setup:https` cukup di CLI/dokumentasi dulu, atau langsung sekalian ditampilkan di `TunnelPanel` (`apps/dashboard/settings.tsx`)?
