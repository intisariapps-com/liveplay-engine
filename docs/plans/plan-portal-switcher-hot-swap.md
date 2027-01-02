# Rencana Kerja: Live Game Hot-Swap (`Portal Switcher` — Tahap 1 Mode A + Kesiapan Hub Host Tahap 2)

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline* & RCA)

### Latar Belakang & Tujuan
Saat ini perpindahan game di `liveplay-engine` hanya memiliki jalur `performGameSwitch()` (`apps/server/index.ts`) yang:
1. Mematikan koneksi TikFinity (`bridge.stop()` → `bridge.start()`) sehingga berisiko menjatuhkan event `GIFT`/`FOLLOW` saat siaran LIVE berlangsung.
2. Memarkir game baru pada status `ready` (harus ditekan *Mulai* manual) dan menolak pergantian saat `liveCycle.isActive()` (`409 cycle_active`).
3. Langsung me-reload `/game` tanpa hitung mundur TTS P0, tanpa tirai transisi portal, dan tanpa pemanggilan `dispose()` eksplisit pada scene WebGL Game A sebelum unload.

Plan ini merancang **Portal Switcher Tahap 1 (Mode A: Pindah Permanen)** yang langsung siap dipakai oleh **Hub Host (Tahap 2)** melalui satu state machine terpusat, koneksi TikFinity *zero-drop*, *Transition Event Buffer*, pewarisan sisa waktu `liveCycle` + `viewerWatchdog`, serta overlay portal 9:16 FYP-Safe.

### Status Aktual Prasyarat di `dev @ a1aaed3`
Seluruh prasyarat kebersihan server pada `dev @ a1aaed3` **SUDAH SELESAI & TERVERIFIKASI** di commit `9dbf5de` (`781/781` unit test lulus):
- `prevLastSeen` dibaca sebelum `viewerBridge.recordEvent()` di `apps/server/index.ts` sehingga aturan `COMEBACK` sudah aktif.
- Double-counting `evalStore.recordSpeech()` untuk MC Panjat Pinang sudah dihapus.
- Sinkronisasi `sessionDurationSec > 0` → `buildSessionConfig()` di `games/panjat-pinang/play.ts` sudah aktif.

---

## 2. User Review Required & Keputusan Desain

1. **Strategi Mount Renderer `/game` (Clean Reload + Tirai Portal + Eksplisit `dispose()`):**
   Saat `portal.phase === 'transitioning'`, renderer Game A menutup layar dengan tirai portal sinematik (2–3 dtk), memanggil `dispose()` penuh pada scene/geometri/tekstur WebGL & audio Game A, lalu melakukan reload terkoordinasi ke bundle Game B yang membuka tirai halus saat snapshot pertama masuk.
2. **Sapaan Pembuka Portal (`SummonContext`) FYP-Safe (`S28`):**
   Pengumuman TTS P0 saat `COUNTDOWN` dan sapaan `SummonContext` saat Game B mulai memakai kalimat natural FYP-Safe, serta hook opsional `GamePlugin.onSummon?(ctx: SummonContext)`.
3. **Cakupan UI Dashboard pada Tahap 1:**
   Tahap 1 berfokus pada Server Engine + Kontrak WS + API `/api/portal/*` + Overlay `/game` + Uji Simulator/API (konfirmasi apakah cukup di level Server + `/game` + API terlebih dahulu, atau sekaligus menambah kartu kontrol cepat di Dashboard).

---

## 3. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (< 1.000) | Estimasi Dampak | Estimasi Akhir | Status |
|---|---:|---:|---:|---:|---|
| **[NEW]** `apps/server/portal-switch.ts` | 0 | 1.000 | +240 | ~240 | Aman (Modul Baru) |
| **[NEW]** `apps/server/portal-routes.ts` | 0 | 1.000 | +95 | ~95 | Aman (Modul Baru) |
| **[NEW]** `packages/game-sdk/portal-overlay.ts` | 0 | 1.000 | +130 | ~130 | Aman (Modul Baru) |
| `apps/server/index.ts` | **993** | **7** | **-8** | **~985** | Aman (< 1.000) |
| `apps/server/live-cycle.ts` | 516 | 484 | +38 | ~554 | Aman |
| `apps/server/viewer-watchdog.ts` | 368 | 632 | +14 | ~382 | Aman |
| `packages/game-sdk/index.ts` | 117 | 883 | +28 | ~145 | Aman |
| `packages/client/index.ts` | 107 | 893 | +10 | ~117 | Aman |
| `apps/renderer-warung-bakso/index.ts` | 587 | 413 | +16 | ~603 | Aman |
| `apps/renderer-panjat-pinang/index.ts` | 423 | 577 | +16 | ~439 | Aman |
| `packaging/stage.ts` | 31 | 969 | +3 | ~34 | Aman |
| **[NEW]** `tests/portal-switch.test.ts` | 0 | 1.000 | +220 | ~220 | Aman (Modul Baru) |

---

## 4. Arsitektur & Diagram Alur

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> COUNTDOWN: requestSwitch(req)<br/>validasi registry + target != active + !closing
    COUNTDOWN --> IDLE: cancel() oleh operator
    COUNTDOWN --> TRANSITIONING: countdown habis (8-10 dtk)<br/>TTS P0 selesai + tirai portal turun
    TRANSITIONING --> LOCKED: performLiveHotSwap() sukses<br/>Game B running + replay buffer GIFT/FOLLOW
    TRANSITIONING --> IDLE: rollback aman jika init Game B gagal
    LOCKED --> IDLE: lock timer habis (default 300 dtk)<br/>Gift selama LOCKED diproses normal di Game B
```

### Peta Radius Dampak 6 Lapisan (`CHANGE-IMPACT-GATE`)
1. **Kontrak/Tipe**: `packages/game-sdk/index.ts` (`PortalSnapshot` termasuk `bar?`), `games/registry.ts` (`role?: 'hub'` untuk Hub Host Tahap 2), `packages/client/index.ts`, `packages/client/panjat-pinang.ts`.
2. **Server & Persistensi**: `apps/server/portal-switch.ts` (termasuk `onGift()` mode `direct`/`bar`/`hybrid` + 7 field config SQLite `portalEnabled`, `portalMode`, `portalCountdownSec`, `portalLockSec`, `portalBarTargetCoins`, `portalGiftMap`, `portalPlaylist`), `apps/server/portal-routes.ts`, `apps/server/index.ts`, `apps/server/live-cycle.ts`, `apps/server/viewer-watchdog.ts`, `packaging/stage.ts`.
3. **Klien/Transport**: `acceptSnapshot()` + callback `onBeforeReload` sebelum reload.
4. **Renderer `/game`**: `packages/game-sdk/portal-overlay.ts`, `apps/renderer-warung-bakso/index.ts`, `apps/renderer-panjat-pinang/index.ts`.
5. **Paritas Multi-Game**: Hot-swap dua arah `warung-bakso ↔ panjat-pinang`.
6. **Tes & Dokumen**: `tests/portal-switch.test.ts`, `tests/packaging.test.ts`, `docs/srs/15-portal-switcher-hot-swap.md`, `docs/SRS.md`, `docs/STATUS.md`.

---

## 5. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi SRS & Auto-Commit
- [ ] Buat `docs/srs/15-portal-switcher-hot-swap.md` (`S33`) dan daftarkan di `docs/SRS.md`.
- [ ] Commit & push pembaruan SRS (`docs(srs): tambah spesifikasi S33 Portal Switcher Live Game Hot-Swap`).

### Fase 2: TDD Pre-Flight (Tulis Tes Terlebih Dahulu)
- [ ] Buat `tests/portal-switch.test.ts` (6 skenario: hot-swap zero-drop, replay buffer `GIFT`/`FOLLOW` ke Game B & `daily_coin_ledger`, `LOCKED` anti-switch, pewarisan `remainingMs` `liveCycle` & `viewerWatchdog`, guardrails/rollback, serta switch 3x + `dispose()` WebGL).
- [ ] Jalankan `node --test tests/portal-switch.test.ts` dan amati kegagalan (Red phase TDD).

### Fase 3: Implementasi Kode
- [ ] Tambah kontrak tipe portal & `onSummon` di `packages/game-sdk/index.ts` dan buat `packages/game-sdk/portal-overlay.ts`.
- [ ] Tambah `notifyHotSwap()` & `returnToHubGameId?` di `apps/server/live-cycle.ts` dan `rebindSession()` di `apps/server/viewer-watchdog.ts`.
- [ ] Implementasikan `apps/server/portal-switch.ts` & `apps/server/portal-routes.ts`.
- [ ] Wiring tipis di `apps/server/index.ts` (`< 1.000` baris) dan daftarkan berkas baru di `packaging/stage.ts`.
- [ ] Integrasikan `portal` snapshot + `portalOverlay` + `onBeforeReload` `dispose()` di `packages/client/{index,panjat-pinang}.ts` dan kedua renderer.

### Fase 4: Validasi & Pengujian Menyeluruh
- [ ] Verifikasi metrik baris seluruh berkas target (`apps/server/index.ts < 1.000`).
- [ ] Jalankan `npm run check`, `npm run build`, `NODE_OPTIONS=--use-system-ca npm test` (termasuk `tests/portal-switch.test.ts` & `tests/packaging.test.ts`), dan `npm run audit:interactions -- --json`.

### Fase 5: Serah Terima, Commit & Push
- [ ] Perbarui `docs/STATUS.md` dan artefak `walkthrough.md`.
- [ ] Commit ke branch aktif `dev`, push ke `origin/dev`, dan verifikasi `git rev-parse HEAD === git ls-remote origin refs/heads/dev`.
