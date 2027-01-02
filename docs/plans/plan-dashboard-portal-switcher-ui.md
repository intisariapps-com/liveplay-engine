# Rencana Kerja: Kartu UI Portal Switcher di Dashboard (`S33-UI`)

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline*)

Mesin server **Portal Switcher (`S33`)** beserta overlay `/game`, API `/api/portal/{status,trigger,cancel,config}`, dan `789/789` unit test telah selesai dan tersinkron di `dev @ bcf38a3`. Plan ini menambahkan **Kartu UI `<PortalSwitcherPanel />`** di bawah tab **2. Siaran LIVE** memakai standar **Sub-Tab Horizontal Zero-Scroll (`S30-06`)** dan **Mode Gelap penuh**.

---

## 2. Desain UI (`<PortalSwitcherPanel />`)

1. **Penempatan di Tab `2. Siaran LIVE` & Banner Sidebar:**
   - Menggunakan `.panel-subtabs` di tab `2. Siaran LIVE` dengan 2 sub-tab: `📡 Siaran & Jadwal LIVE` dan `🌀 Portal Switcher`.
   - Menambahkan tombol **`🌀 Pindah Mulus (Portal)`** (`POST /api/portal/trigger`) pada banner konfirmasi ganti game sidebar saat sesi `Berjalan` di samping `Ganti & Reset (Siap)` (`POST /api/game/switch`) dan `Batal`.
2. **Kontrol & Uji Simulator:**
   - Status live (`IDLE`/`COUNTDOWN`/`TRANSITIONING`/`LOCKED`), sisa timer, progres Bar Koin, tombol **Batalkan Countdown**, tombol cepat **"🌀 Tes Pindah Portal Sekarang"**, dan pintasan **"Buka /game.html ↗"**.
   - Form 7 field konfigurasi SQLite (`portalEnabled`, `portalMode`, `portalCountdownSec`, `portalLockSec`, `portalBarTargetCoins`, `portalGiftMap` + peringatan otomatis bila memilih Signature Bypass `cabai`/`donat`/`kacamata`/`corgi`, dan `portalPlaylist`).

---

## 3. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota | Estimasi Dampak | Estimasi Akhir | Status |
|---|---:|---:|---:|---:|---|
| **[NEW]** `apps/dashboard/components/portal-switcher-panel.tsx` | 0 | 1.000 | +235 | ~235 | Aman |
| `apps/dashboard/index.tsx` | **901** | **9** (`< 910`) | **+6** | **~907** | Aman (< 910) |
| `apps/dashboard/theme.css` | 622 | 378 | +38 | ~660 | Aman |
| `tests/dashboard-multigame.test.ts` | 316 | 684 | +20 | ~336 | Aman |

---

## 4. TODO / Checklist Detail Bertingkat

- [ ] **Fase 1:** Perbarui `docs/srs/15-portal-switcher-hot-swap.md` & `docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md`, lalu commit.
- [ ] **Fase 2:** Tambah tes `S33-UI` di `tests/dashboard-multigame.test.ts` (Red phase TDD).
- [ ] **Fase 3:** Implementasikan `portal-switcher-panel.tsx`, wiring sub-tab di `apps/dashboard/index.tsx` (`< 910` baris), dan gaya Mode Terang/Gelap di `apps/dashboard/theme.css`.
- [ ] **Fase 4:** Jalankan `npm run check`, `npm run build`, `NODE_OPTIONS=--use-system-ca npm test`, dan verifikasi screenshot Playwright Mode Gelap.
- [ ] **Fase 5:** Perbarui `docs/STATUS.md`, `walkthrough.md`, commit & push ke `origin/dev`.
