# Rencana Kerja: Integrasi Cloudflare Tunnel untuk TikTok LIVE Studio (`--tunnel`)

## 1. Konteks & Jawaban: Apakah Link Tunnel Selalu Acak?
- **Baseline proyek (`antigravity` @ `720d415` + eksperimen lokal `apps/server/index.ts`)**:
  - TikTok LIVE Studio (*Tambah tautan*) mewajibkan `https://` berdomain publik dan menolak `http://127.0.0.1:3210/game`.
  - Uji coba langsung dengan `cloudflared` + `apps/server/index.ts` (khusus `/game`, aset, `/ws`, `/api/display`) berhasil menampilkan `/game` di TikTok LIVE Studio tanpa OBS dan tanpa Chrome (`CPU: 1.6%`, `Memori: 1.2%`), sementara `/dashboard` tetap terkunci `403`.
- **Apakah URL tunnel selalu acak?**
  - **Quick Tunnel (tanpa akun Cloudflare — bawaan)**: **Ya, selalu acak** (`https://<kata-acak>.trycloudflare.com/game`) setiap kali `cloudflared` dijalankan ulang. Cocok untuk langsung coba tanpa daftar akun, namun URL di *Tambah tautan* LIVE Studio perlu diperbarui tiap sesi baru.
  - **Named Tunnel (opsional dengan akun Cloudflare gratis + domain sendiri)**: **Tidak acak (URL permanen)**, misal `https://game.domainanda.com/game`, jika `CLOUDFLARED_TOKEN` dan `LIVEPLAY_TUNNEL_URL` diisi via variabel lingkungan (`.env`, tidak pernah di-hardcode).

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| `apps/server/index.ts` | 253 | 747 | +8 baris *(sudah +7 lokal)* | Aman |
| `apps/server/cli.ts` | 56 | 944 | +20 baris | Aman |
| `apps/server/terminal.ts` | 31 | 969 | +5 baris | Aman |
| `apps/server/tunnel.ts` *(baru)* | 0 | 1.000 | +55 baris | Aman |
| `package.json` | 36 | 964 | +1 baris (`start:tunnel`) | Aman |
| `docs/SRS.md` | 123 | 877 | +10 baris | Aman |

> **Catatan modularisasi**: Logika pencarian `cloudflared.exe`, *spawn* proses, parsing URL `trycloudflare.com`, dan *cleanup* saat `Ctrl+C` dipisahkan ke `apps/server/tunnel.ts` agar `cli.ts` tetap ringkas (< 80 baris).

---

## 3. Arsitektur & Diagram Alur

```mermaid
flowchart LR
  CLI["apps/server/cli.ts<br/>(npm run start:tunnel atau ketik 'tunnel')"] --> T["apps/server/tunnel.ts<br/>Cari cloudflared.exe & spawn"]
  T -->|Quick Tunnel| CF["https://acak.trycloudflare.com/game"]
  T -->|Named Tunnel via ENV| NT["https://domain-tetap/game"]
  CF --> S["apps/server/index.ts<br/>(x-forwarded-proto: https)"]
  NT --> S
  S -->|GET /game, /game.js, /game.css, *.mp3, /ws| OK["200 OK (Read-only Overlay)"]
  S -->|GET /dashboard, POST /api/session/*, dll| NO["403 Forbidden (Terkunci Lokal)"]
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Spesifikasi Kontrak (`docs/SRS.md`)
- [ ] Dokumentasikan dukungan opsional `--tunnel` / `npm run start:tunnel` / perintah interaktif `tunnel` di `docs/SRS.md`:
  - [ ] Hanya path *read-only* overlay (`/game`, `/game.js`, `/game.css`, `/warung.mp3`, `/angin.mp3`, `/hujan.mp3`, `/ws`, dan `POST /api/display`) yang diizinkan lewat header `x-forwarded-proto: https`.
  - [ ] `/dashboard` dan seluruh endpoint kontrol (`/api/session/*`, `/api/config`, `/api/live`, `/api/host`, `/api/ambience`, `/api/simulate`, `/api/operator`) wajib tetap `403 Forbidden` jika diakses lewat tunnel.
- [ ] Commit `docs/SRS.md` (`docs(srs): tambah kontrak keamanan dan CLI tunnel LIVE Studio`).

### Fase 2: TDD Pre-Flight (`tests/tunnel.test.ts`)
- [ ] Buat `tests/tunnel.test.ts` yang menguji:
  - [ ] `GET /game`, `/game.js`, `/game.css`, `/warung.mp3` dengan header `host: demo.trycloudflare.com` dan `x-forwarded-proto: https` mengembalikan `200`.
  - [ ] `GET /dashboard`, `POST /api/session/start`, `POST /api/live`, `POST /api/config` dengan header tunnel yang sama ditolak `403 Forbidden`.
  - [ ] `POST /api/display` dengan `origin: https://demo.trycloudflare.com` dan `x-forwarded-proto: https` diterima, sedangkan `origin` asing ditolak `403`.
  - [ ] Parser URL `extractTunnelUrl(line)` menangkap URL `https://...trycloudflare.com` dari output log `cloudflared` secara akurat.
- [ ] Jalankan `node --test tests/tunnel.test.ts` dan pastikan seluruh tes berjalan/teruji.

### Fase 3: Modifikasi Kode (`tunnel.ts`, `cli.ts`, `terminal.ts`, `package.json`)
- [ ] Buat `apps/server/tunnel.ts`:
  - [ ] Pencarian binary `cloudflared` di `PATH` dan `%LOCALAPPDATA%\cloudflared\cloudflared.exe`.
  - [ ] Dukungan Quick Tunnel (`cloudflared tunnel --url http://127.0.0.1:<port>`) dan Named Tunnel opsional (`CLOUDFLARED_TOKEN` + `LIVEPLAY_TUNNEL_URL` dari env).
  - [ ] Callback `onUrl(url)` & `onError(msg)` serta fungsi `stop()` untuk mematikan proses saat `Ctrl+C`.
- [ ] Perbarui `apps/server/cli.ts` & `terminal.ts`:
  - [ ] Dukung flag `--tunnel` saat startup dan perintah interaktif `tunnel` di prompt `LivePlay > `.
  - [ ] Tampilkan URL `https://.../game` yang jelas di terminal saat tunnel aktif, dan hentikan child-process `cloudflared` otomatis pada `stop()`.
- [ ] Tambah `"start:tunnel": "node apps/server/cli.ts --tunnel"` di `package.json`.

### Fase 4: Validasi & Pengujian
- [ ] Jalankan `corepack pnpm check` (`tsc --noEmit`).
- [ ] Jalankan `corepack pnpm test` (seluruh unit test termasuk `tests/tunnel.test.ts` lulus 100%).
- [ ] Jalankan `corepack pnpm build` dan `node scripts/browser.mjs`.
- [ ] Uji manual `npm run start:tunnel` di terminal interaktif: verifikasi URL `https://.../game` tercetak dan `Ctrl+C` menutup server + `cloudflared` bersih.

### Fase 5: Dokumentasi & Final Commit
- [ ] Perbarui `docs/STATUS.md` dengan bukti pengujian `tunnel` dan catatan Quick Tunnel (acak) vs Named Tunnel (permanen).
- [ ] Commit dan push ke `origin/antigravity`, lalu verifikasi `git rev-parse HEAD` == `git ls-remote origin antigravity`.
