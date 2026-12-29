# SRS 02 · Transport, CLI, Akses Loopback (`S17`), Tunnel & HTTPS Lokal (`S20`)

> Bagian dari [Indeks Master SRS](../SRS.md) · Lihat juga [SRS-SYSTEM-BLUEPRINT.md](../SRS-SYSTEM-BLUEPRINT.md)

## Monitor Terminal, Otomasi CLI & Akses Operator (`Beta 4` + Multi-Game CLI)
Server mencetak `gameId`/judul game, sumber, status sesi, koneksi Desktop, serta ringkasan per 15 detik tanpa nama, isi chat atau ID (maksimal 12 baris rincian per interval). URL pribadi tidak dicetak jika `stdin`/`stdout` dialihkan. Saat HTTPS lokal aktif, terminal mencetak URL overlay `/game.html`.

- **Argumen CLI (`apps/server/cli-args.ts`)**: menerima `[gameId]` atau `--game=<id>`, `startGame` / `--autostart` (mulai sesi otomatis), `open` / `--open` / `--no-open` (buka URL dashboard pribadi pada TTY interaktif), `copy` / `--copy` (salin URL tunnel `/game` ke clipboard Windows), `--tunnel`, `--http`, serta `tikfinity` / `--mode=tikfinity` (opsional eksplisit).
- **Perintah terminal interaktif**: `mulai`, `jeda`, `lanjut`, `reset`, `link`, `buka`, `status`, `eval`, `rotasi-token`, `bersih`, `tunnel`, `bantuan`, `Ctrl+C`.
- **Rekaman evaluasi visual AI (`npm run record:eval [gameId]`)**: `scripts/record-eval.mjs` merekam tampilan `9:16` (WebGL 3D + DOM HUD) pada sesi simulator lokal ke `recordings/<gameId>/latest-eval.webm` (diabaikan Git).

## `S17` · URL Dasbor Tetap, Persistent Local Token & Auto-Sync Loopback
Menghilangkan kebutuhan menyalin ulang URL `#token=...` setiap kali server dimulai ulang sambil tetap mempertahankan otorisasi `Bearer` dan isolasi Cloudflare Tunnel (`S04`):
- **Persistent Local Token (`apps/server/operator-token.ts`)**: CLI membuat token acak 240-bit sekali saja dan menyimpannya pada profil pengguna lokal (`%LOCALAPPDATA%\.liveplay\operator.token`, izin `0o600`, di luar Git). Restart memakai token sama kecuali dirotasi via `--rotate-token` atau perintah `rotasi-token`.
- **Auto-Sync Loopback Same-Origin (`POST /api/auth/sync`)**: Aktif pada runtime CLI (`autoLocalAuth: true`; `buildServer()` bawaan `false`, matikan via `--strict-token`). Hanya mengembalikan `{token}` bila 5 guard terpenuhi: `autoLocalAuth === true`, `Host` loopback, tanpa `x-forwarded-proto` (`403` dari tunnel), `Origin` sesuai skema & host lokal, dan `Sec-Fetch-Site: same-origin`.
- **URL Tetap & Pemulihan Tab Lama**: Dasbor dapat dibuka langsung lewat `https://127.0.0.1:3210/dashboard` (atau `http://...`). Saat menerima `401`, klien otomatis memanggil `POST /api/auth/sync` tanpa mengunci tab.

## Dukungan Cloudflare Tunnel (`--tunnel`) & 3 Mode Tautan Tersimpan (`linkMode`)
Opsi `--tunnel` (`npm run start:tunnel` atau perintah `tunnel`) menjalankan `cloudflared`. Melalui header `x-forwarded-proto: https`, server hanya mengizinkan path baca-saja `/game`, `/game.html`, `/game*.js`, `/game*.css`, `/warung.mp3`, `/angin.mp3`, `/hujan.mp3`, `/tts/:id.mp3`, `/ws`, serta `POST /api/display` (origin HTTPS sama); `/dashboard` dan seluruh API kontrol tetap `403 Forbidden`.

- **Verifikasi Kesiapan Quick/Named Tunnel (`apps/server/tunnel.ts`)**: status `ready` hanya diberikan setelah GET URL publik `/game` mengembalikan HTTP 200 dan HTML root LivePlay (batas tunggu propagasi DNS 12 menit).
- **3 Mode Tautan Tersimpan (`apps/server/tunnel-config.ts`)**: menyimpan `mode: 'local-https' | 'quick' | 'named'` terenkripsi AES-256-GCM (`tunnel.secrets.enc`) dan diekspos sebagai `linkMode` di `POST /api/operator`:
  1. `local-https`: URL `https://127.0.0.1:3210/game.html` tanpa Tunnel; sinkron otomatis ke Jadwal Siklus LIVE (`source: 'local-https'`).
  2. `quick`: URL acak `trycloudflare.com`; sinkron otomatis ke Jadwal Siklus LIVE (`source: 'tunnel'`).
  3. `named`: Subdomain tetap + token Cloudflare terenkripsi; sinkron otomatis ke Jadwal Siklus LIVE (`source: 'tunnel'`).

## `S20` · HTTPS Lokal 1× Setup (`mkcert`) & Alias `/game.html`
- **Tujuan:** Menyediakan opsi URL lokal tepercaya (`https://127.0.0.1:3210/game.html`) dengan `wss://` otomatis agar Browser Source lokal di TikTok LIVE Studio tidak bergantung pada internet atau Cloudflare Tunnel.
- **Konfigurasi (`apps/server/local-https.ts`):** `LIVEPLAY_LOCAL_HTTPS` mendukung `auto` (aktif otomatis bila `certs/localhost.pem` & `certs/localhost-key.pem` valid) dan `0`/`false` (paksa HTTP, atau flag `--http`). Bila sertifikat belum ada/invalid, server wajib fallback aman ke HTTP.
- **Alias & Cache:** `/game` dan `/game.html` dilayani setara dengan `Cache-Control: no-store` agar perpindahan cepat antar game tidak terkena cache HTML lama.
- **Keamanan & UAC:** Folder `certs/` wajib diabaikan `.gitignore`. `npm run setup:https` (`scripts/setup-local-https.mjs`) memerlukan 1× persetujuan UAC Admin Windows; kompatibilitas trust store CEF LIVE Studio tetap menunggu UAT perangkat pemilik.
