# SRS 15 — Live Game Hot-Swap (`Portal Switcher` · `S33`)

Dokumen ini menetapkan desain dan kontrak permanen untuk **Live Game Hot-Swap (`Portal Switcher` — Tahap 1 Mode A: Pindah Permanen + Kesiapan Hub Host Tahap 2)** pada `liveplay-engine`.

## S33-01 — State Machine Terpusat (`apps/server/portal-switch.ts`)

Satu pengatur terpusat mengelola seluruh pemicu perpindahan game saat LIVE (`gift-direct`, `gift-bar`, `hub-poll`, `operator`):

| State | Durasi Default | Perilaku Server & Audio | Perilaku Event Masuk |
| :--- | :--- | :--- | :--- |
| `IDLE` | — | Siap menerima pemicu portal baru | Semua event masuk ke game aktif |
| `COUNTDOWN` | `8` dtk (`5–15`) | Pengumuman TTS `P0` + tampilkan banner hitung mundur di `/game` | Event tetap jalan untuk menyelesaikan giliran aktif; pemicu portal baru ditolak (`portal_busy`) |
| `TRANSITIONING` | `2.5` dtk (`1–5`) | Tutup tirai portal di `/game`, jalankan `performLiveHotSwap()`, muat Game B + `start()` | `GIFT` & `FOLLOW` ditampung di *Transition Event Buffer* (maks `50` event / `5` dtk) lalu di-*replay* ke Game B |
| `LOCKED` | `300` dtk (`60–900`) | Kunci panggung baru agar tidak bolak-balik | Seluruh Gift diproses normal di Game B (tidak hangus, tidak memicu switch ke-2) |

### Kontrak Tipe (`packages/game-sdk/index.ts`)
- `PortalSwitchReason = 'gift-direct' | 'gift-bar' | 'hub-poll' | 'operator'`
- `PortalPhase = 'idle' | 'countdown' | 'transitioning' | 'locked'`
- `PortalSwitchRequest`: `{ targetGameId, reason, summonedBy?, summonerUserId?, giftKey?, giftName?, coins?, overflowCoins? }`
- `SummonContext`: `{ fromGameId, reason, summonedBy?, giftName?, coins?, overflowCoins?, switchedAt }` — diteruskan ke `GamePlugin.onSummon?(ctx)` setelah `start()`.
- `PortalSnapshot`: `{ phase: 'countdown'|'transitioning'|'locked', targetGameId?, targetTitle?, remainingMs, summonedBy?, giftName?, bar? }`.

## S33-02 — TikFinity Zero-Drop & Transition Event Buffer

- Berbeda dari `performGameSwitch()` (ganti game offline yang memanggil `bridge.stop()` dan memarkir game di status `ready`), `performLiveHotSwap()`:
  1. **Tidak memanggil `bridge.stop()` atau `bridge.start()`** sehingga koneksi WebSocket TikFinity tetap menyala tanpa jeda.
  2. Menampung event `GIFT` dan `FOLLOW` yang masuk saat state `TRANSITIONING` ke dalam *Transition Event Buffer* (batas aman 50 event atau usia 5 detik), lalu memutar ulang (*replay*) tepat sekali ke Game B setelah Game B berstatus `running`.
  3. Memuat database penuh Game B (`preset`, `dialogueStore` / `panjatDialogueStore`, `voiceRuleEngine.ensureGameSeeded(targetGameId)`, `viewer_profiles`, `daily_coin_ledger` harian tanpa reset, dan profil suara TTS milik Game B).
  4. Langsung menjalankan `game.start()` dan `onSummon(ctx)` serta mengembalikan rollback aman ke Game A bila inisialisasi Game B gagal.

## S33-03 — Trigger Gift Server & Konfigurasi SQLite (`global/portal-v1`)

Evaluasi `portalSwitch.onGift(resolved, count, activeGameId, user)` berjalan di server tepat setelah `resolveTikTokGift()` dan `dailyCoins.record()`:
- **Konfigurasi tersimpan (`presets` kunci `global/portal-v1`):** `portalEnabled` (default `false`), `portalMode` (`'direct'|'bar'|'hybrid'`, default `'hybrid'`), `portalCountdownSec` (`5–15`, default `8`), `portalLockSec` (`60–900`, default `300`), `portalBarTargetCoins` (`50–5000`, default `300`), `portalGiftMap` (`Record<gameId, catalogKey>`), `portalPlaylist` (`string[]`).
- **Endpoint operator (`apps/server/portal-routes.ts`):** `GET /api/portal/status`, `POST /api/portal/trigger`, `POST /api/portal/cancel`, `POST /api/portal/config`.
- **Aturan Anti-Tabrakan:** Bila `onGift()` memicu `COUNTDOWN`, efek visual Gift lama di Game A boleh dilewati; bila tidak memicu switch (termasuk saat `LOCKED`), event diproses normal 100% di game aktif.

## S33-04 — Sinkronisasi `liveCycle`, `viewerWatchdog` & Kesiapan Hub Host

- `liveCycle.notifyHotSwap(newGameId, newSessionId)` hanya diizinkan saat `phase === 'live'` (ditolak pada `closing`/`ending`), memperbarui `managedSessionIds`, `activeSessionId`, dan `state.gameId`, serta mengembalikan sisa waktu `remainingMs` ronde LIVE untuk diwariskan ke Game B (`sessionDurationSec: Math.ceil(remainingMs / 1000)`).
- `viewerWatchdog.rebindSession(newSessionId)` mengganti `sessionId` aktif tanpa mereset timer pemantauan penonton sepi.
- Kesiapan Tahap 2 (*Hub Host*): `LiveCycleRound` menyediakan field opsional `returnToHubGameId?: string` dan `games/registry.ts` menyediakan properti opsional `role?: 'game' | 'hub'`.

## S33-05 — Overlay `/game` 9:16, Tirai Bawaan Game Selaras Hitung Mundur & Kebersihan WebGL (`packages/game-sdk/portal-overlay.ts`)

- Payload WebSocket menyertakan field opsional `portal?: PortalSnapshot`.
- `createPortalOverlay(root, hooks)` dipakai bersama oleh seluruh renderer game dan **menggerakkan tirai ikonik bawaan masing-masing game** (bukan tirai terpisah yang bertabrakan tema):
  - **Warung Bakso:** menggunakan **Rolling Shutter** bawaan ([closing.ts](file:///d:/liveplay-engine/liveplay-engine/apps/renderer-warung-bakso/closing.ts)) — turun progresif (`--shutter: 0 → 1`) pada 3 detik terakhir, rapat 100% saat `transitioning`, dan naik membuka (`1 → 0`) saat Warung Bakso baru dimasuki lewat portal.
  - **Panjat Pinang:** menggunakan **Tirai Merah-Putih 17-an** bawaan ([closing.ts](file:///d:/liveplay-engine/liveplay-engine/apps/renderer-panjat-pinang/closing.ts)) — turun progresif (`--shutter: 0 → 1`) pada 3 detik terakhir, rapat 100% saat `transitioning`, dan memicu **Tirai Pembuka Merah-Putih (`triggerOpening()`)** saat Panjat Pinang baru dimasuki lewat portal.
  - **Game baru tanpa tirai khusus:** memakai tirai 2-belah fallback otomatis dari `portal-overlay.ts`.
- Tahap visual: (1) Countdown awal (`> 3` dtk) menampilkan banner FYP-Safe atas dengan ticker lokal 100 ms & progress bar; (2) Final countdown (`3 → 2 → 1`) menggerakkan tirai bawaan game `0 → 1` disertai cincin angka besar `3–2–1` dan pil teks berkontras tinggi; (3) Transitioning menahan tirai 100% menutupi `dispose()` WebGL + reload; (4) Opening di Game B membuka tirai bawaan secara halus via `sessionStorage` handoff.
- Saat `gameId` berganti pada layar `/game`, klien memanggil callback `onBeforeReload()` yang menjalankan `dispose()` penuh pada seluruh scene/geometri/tekstur WebGL dan audio Game A sebelum melakukan reload ke bundle Game B.

## S33-06 — Antarmuka Operator Dashboard (`<PortalSwitcherPanel />` & Pintasan Sidebar)

- Tab **2. Siaran LIVE** menampilkan sub-tab horizontal standar `S30-06` (`Siaran & Jadwal LIVE` | `Portal Switcher`) tanpa menambah tombol sidebar baru.
- `<PortalSwitcherPanel />` menyediakan status live (`IDLE`/`COUNTDOWN`/`TRANSITIONING`/`LOCKED`), progres Bar Koin, tombol **Tes Pindah Portal Sekarang** & **Batalkan Countdown**, pintasan **Buka `/game.html`**, serta form 7 field konfigurasi SQLite (`global/portal-v1`) dengan peringatan otomatis apabila operator memilih gift *Signature Bypass* (`cabai`, `donat`, `kacamata`, `corgi`).
- Banner konfirmasi ganti game saat sesi `Berjalan` di sidebar kiri menyediakan tombol **Pindah Mulus (Portal)** (`POST /api/portal/trigger`) di samping **Ganti & Reset (Siap)** (`POST /api/game/switch`).

## Verifikasi Wajib

- `tests/portal-switch.test.ts` (siklus state machine, hot-swap zero-drop, Transition Event Buffer + `daily_coin_ledger`, `LOCKED` anti-switch, `onGift` `direct`/`bar`/`hybrid`, `liveCycle.notifyHotSwap` + `viewerWatchdog.rebindSession`, guardrails/rollback, serta `onBeforeReload` WebGL `dispose()`).
- `tests/packaging.test.ts` memastikan seluruh berkas runtime baru terdaftar di `packaging/stage.ts`.
- `npm run check`, `npm run build`, `NODE_OPTIONS=--use-system-ca npm test`, dan `npm run audit:interactions -- --json`.
