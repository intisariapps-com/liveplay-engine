# Lampiran SRS · Kesiapan Cloud VM (Google VM / VPS) & TODO Deployment

Dokumen ini mencatat analisis kondisi aktual kode `liveplay-engine` (`antigravity` @ `ad9eaa2`) untuk dijalankan di server jarak jauh (**Google Cloud VM / VPS Linux**) serta daftar TODO/ceklis pendukung untuk tahapan berikutnya.

---

## 1. Analisis Kesiapan Kode Aktual

| Komponen | Status | Kondisi Aktual di Kode |
|---|---|---|
| **Core Server & SQLite** | Siap | Node.js ≥24, Fastify, WebSocket, dan SQLite bawaan (`node:sqlite`) berjalan lintas platform di Linux tanpa GPU/GUI (rendering 3D berjalan di browser klien / LIVE Studio). |
| **Overlay `/game` via Cloudflare Tunnel** | Siap | `apps/server/tunnel.ts` mendukung `cloudflared` Linux (`PATH` / `CLOUDFLARED_PATH`) serta Named Tunnel (`CLOUDFLARED_TOKEN` & `LIVEPLAY_TUNNEL_URL`). |
| **Neural TTS (`edge_tts` + `ffmpeg`)** | Siap | `apps/server/tts-edge.ts` berjalan di Linux bila `python` (`edge-tts`) dan `ffmpeg` terpasang. |
| **Kontrol Lewat Terminal** | Sebagian Besar Siap | `apps/server/cli.ts` mendukung `mulai`, `jeda`, `lanjut`, `reset`, `status`, `tunnel`, `eval`, `eval on/off`, `link`, serta argumen awal `startGame`, `tikfinity`, `evalChat`, `gameId`. Belum ada perintah CLI untuk mengubah `tts`, `npcCount`, `maxBowls`, `autoCleanSec`, dan `ambience` (masih lewat Dashboard / `settings.db`). |
| **Sumber Komentar TikFinity** | Terbatas Loopback | `packages/connectors/tikfinity/index.ts` terkunci ke `ws://127.0.0.1:21213/`. Jika TikFinity Desktop berjalan di PC Windows rumah sedangkan server di Cloud VM, dibutuhkan *SSH reverse tunnel* (`-R 21213:127.0.0.1:21213`) atau konektor TikTok langsung di server VM. |
| **Akses Dashboard Privat** | Terkunci Loopback | `apps/server/cli.ts` dan `apps/server/index.ts` mengunci `/dashboard` serta API kontrol ke `127.0.0.1` (`403` untuk host publik). Akses jarak jauh aman dilakukan via *SSH local port-forwarding* (`-L 3210:127.0.0.1:3210`). |

---

## 2. TODO / Ceklis Pengembangan Lanjutan (Cloud VM Ready)

### Fase A · Pengendalian Penuh via Terminal (Headless CLI)
- [ ] Tambahkan perintah terminal di `apps/server/cli.ts` untuk aturan live tanpa membuka Dashboard:
  - [ ] `tts on` / `tts off` dan `tts neural` / `tts browser`
  - [ ] `npc <jumlah>` (`0–15`)
  - [ ] `suasana <auto|pagi|malam|hujan|off> [volume]`
- [ ] Tambahkan unit test di `tests/cli-args.test.ts` / `tests/server.test.ts` untuk kontrol CLI aturan live.

### Fase B · Konektor TikTok Mandiri di Cloud VM (Opsional Tanpa TikFinity Desktop)
- [ ] Evaluasi integrasi `tiktok-live-connector` (atau konfigurasi `LIVEPLAY_TIKFINITY_URL` yang aman untuk reverse tunnel/VPN) di `packages/connectors/` dengan tetap menjaga isolasi format vendor dari `packages/core/`.
- [ ] Tambahkan konfigurasi `.env` / argumen `--tiktok-user=<username>` (tanpa pernah menyimpan kredensial ke Git).

### Fase C · Deployment & Operasional di Google Cloud VM / VPS
- [ ] Siapkan VM Linux (Node.js 24+, `pnpm`, Python 3 + `edge-tts`, `ffmpeg`, `cloudflared`).
- [ ] Konfigurasi Named Tunnel (`CLOUDFLARED_TOKEN` & `LIVEPLAY_TUNNEL_URL`) agar URL `/game` di TikTok LIVE Studio tetap permanen saat server restart.
- [ ] Jalankan di `tmux`/`screen` dengan `npm start -- --tunnel startGame tikfinity evalChat` dan verifikasi kontrol via SSH (`ssh -L 3210:127.0.0.1:3210` bila perlu membuka Dashboard).
- [ ] Uji stabilitas sesi jangka panjang (`U09` 60 menit) dengan overlay LIVE Studio terhubung ke URL tunnel VM.
