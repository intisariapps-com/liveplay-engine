# LivePlay v0.9.0-beta.7.43 · Status Fitur Teruji (*Verified-Only*)

## Serah Terima 2027-01-03 — Preset & Tuning Live Tinggi Naik/Turun Trigger Like & Komentar Panjat Pinang (`PP-LIVE-TUNING`)

- **Selesai:**
  - **Skema & Validasi Preset Live ([preset.ts](file:///d:/liveplay-engine/liveplay-engine/games/panjat-pinang/preset.ts), `286` baris; [like-fuel.ts](file:///d:/liveplay-engine/liveplay-engine/games/panjat-pinang/like-fuel.ts), `80` baris; [play.ts](file:///d:/liveplay-engine/liveplay-engine/games/panjat-pinang/play.ts), `982` baris `< 1.000`):** menambahkan 6 parameter tuning live tanpa reset pada `PanjatPreset` & `PanjatLiveRules`: `chatUpHeightM` (`0.10–3.00`m, default `0.65`), `chatDownHeightM` (`0.05–2.50`m, default `0.45`), `chatDownOilPct` (`0–20`%, default `5`), `likeBatchSize` (`1–25` tap, default `5`), `likeSupporterBoostM` (`0.02–1.50`m, default `0.08`), dan `likeSelfBoostM` (`0.02–2.00`m, default `0.15`). Perubahan langsung berlaku pada giliran aktif tanpa mereset antrean, skor, koin, atau timer.
  - **UI Dashboard Tab `3. Gameplay` ([apps/dashboard/games/panjat-pinang/workspace.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/games/panjat-pinang/workspace.tsx), `492` baris):** menambahkan ke-6 kontrol input angka serta **3 tombol Preset Cepat** (`⚖️ Standar`, `🚀 Cepat Naik`, `🔥 Ekstrem Oli`) di kartu **Aturan Gameplay (tanpa reset)**.
- **ID terkait:** `PP-LIVE-TUNING` ([SRS 06 PP](file:///d:/liveplay-engine/liveplay-engine/docs/srs/panjat-pinang/06-dashboard-preset-dan-simulator.md) `2953e1c`, [Plan](file:///d:/liveplay-engine/liveplay-engine/docs/plans/plan-panjat-gameplay-trigger-tuning.md)).
- **Pemeriksaan:** `npm run check` (`0` error), `npm run build`, dan `NODE_OPTIONS=--use-system-ca npm test` (**799/799**, `0` gagal, `0` skip, termasuk tes baru `PP-LIVE-TUNING` & `PP-LIVE-TUNING UI`).
- **Langkah berikutnya dan syarat lulus:** Muat ulang Dashboard (`Ctrl+F5`), buka **Panjat Pinang → 3. Gameplay → Aturan Gameplay**, coba klik **`🚀 Cepat Naik`** atau atur **`Jumlah Tap per Dorongan Like = 1`** lalu uji dengan tombol **`❤️ Like +1`** di Simulator; atau panggil `/session-end` untuk menutup sesi kerja.

## Serah Terima 2027-01-03 — Tombol Global Simulator `Like +1` (`Suka ×1`) Lintas Semua Game (`SIM-LIKE-1`)

- **Selesai:**
  - **Helper Global ([apps/dashboard/simulator.ts](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/simulator.ts)):** menambahkan `simulateLike(name, count = 1)` untuk mengirim jumlah tap presisi (`count: 1`), tetap menjaga `simulate('LIKE', name)` = `100` demi kompatibilitas mundur.
  - **Paritas Lintas Game ([warung-bakso/workspace.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/games/warung-bakso/workspace.tsx), [panjat-pinang/workspace.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/games/panjat-pinang/workspace.tsx), [generic-workspace.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/games/generic-workspace.tsx)):** menambahkan tombol **`Suka ×1`** / **`❤️ Like +1`** tepat di sebelah `×100` pada ketiga workspace Simulator, mengikuti centang **`🎲 Auto-ganti penonton`** (`autoRandom`) agar konsisten lintas semua game.
- **ID terkait:** `SIM-LIKE-1` ([SRS 13](file:///d:/liveplay-engine/liveplay-engine/docs/srs/13-perbandingan-dan-paritas-multi-game.md) `8dc2728`).
- **Pemeriksaan:** `npm run check` (`0` error), `npm run build`, dan `node --test tests/dashboard-multigame.test.ts` (**22/22** lulus, termasuk tes baru `SIM-LIKE-1`).
- **Langkah berikutnya dan syarat lulus:** Muat ulang Dashboard (`Ctrl+F5`) lalu coba tombol **`❤️ Like +1`** / **`Suka ×1`** di Simulator Panjat Pinang maupun Warung Bakso; atau panggil `/session-end` untuk menutup sesi kerja.

## Serah Terima 2027-01-03 — Paket 5 Pilar Anti-Static & Interaksi Responsif Panjat Pinang V2 (`PP-ANTISTATIC-V2`)

- **Selesai:**
  - **Pilar 1 — Pecah Loop 27 Detik NPC & Kamera 4 Sudut ([npc-pacing.ts](file:///d:/liveplay-engine/liveplay-engine/games/panjat-pinang/npc-pacing.ts), [play.ts](file:///d:/liveplay-engine/liveplay-engine/games/panjat-pinang/play.ts), [camera.ts](file:///d:/liveplay-engine/liveplay-engine/apps/renderer-panjat-pinang/camera.ts)):** bot demo tidak lagi diam melorot `1.5m → 0m` tiap 27 detik; kini aktif memanjat dengan 4 profil target tinggi anti-repeat (`4.2m / 7.8m / 11.4m / 13.8m`) dan `autoDirectorMode` merotasi 4 sudut depan (`climberFollow`, `widePole`, `closeupHero`, `summitHero`) setiap `12` detik.
  - **Pilar 2 — `VoiceRule NIGHT_CONTEXT` Multi-Variasi & Anti-Spam Per-User ([voice-rule-engine.ts](file:///d:/liveplay-engine/liveplay-engine/apps/server/voice-rule-engine.ts)):** mengganti 1 kalimat hardcode dengan **8 variasi FYP-Safe** rotasi anti-repeat + cooldown per-user minimal **`15` menit** (`900` dtk) agar tidak mengulang kalimat identik ke akun sama tiap 3 menit.
  - **Pilar 3 — Fallback Hiburan Lokal `MC_ENTERTAIN_IDLE` Saat Sidecar Offline ([dialogue-store.ts](file:///d:/liveplay-engine/liveplay-engine/games/panjat-pinang/dialogue-store.ts), [mc-qa-orchestrator.ts](file:///d:/liveplay-engine/liveplay-engine/apps/server/mc-qa-orchestrator.ts), [mc-qa-routes.ts](file:///d:/liveplay-engine/liveplay-engine/apps/server/mc-qa-routes.ts), [tts-panjat.ts](file:///d:/liveplay-engine/liveplay-engine/apps/server/tts-panjat.ts)):** menambahkan 8 seed pantun/trivia 17-an FYP-Safe di SQLite; bila AI Sidecar `127.0.0.1:4981` offline (`fetch failed` / `OPEN`) saat `idleBanterEnabled = true`, orkestrator otomatis memutar hiburan lokal.
  - **Pilar 4 — *Self-Tap Boost*, *Supporter Tap* & Feed Multi-Pendorong 4 Pil Simultan ([like-fuel.ts](file:///d:/liveplay-engine/liveplay-engine/games/panjat-pinang/like-fuel.ts), [boost-feed.ts](file:///d:/liveplay-engine/liveplay-engine/games/panjat-pinang/boost-feed.ts), [hud.ts](file:///d:/liveplay-engine/liveplay-engine/apps/renderer-panjat-pinang/hud.ts), [style.css](file:///d:/liveplay-engine/liveplay-engine/apps/renderer-panjat-pinang/style.css)):** pemilik avatar aktif yang tap layar mendapat **Self-Tap Boost** (`+0.15m/5 tap`, cap `0.75m/dtk`), penonton lain mendapat **Supporter Tap** (`+0.08m/5 tap`, cap `0.48m/dtk` + kikis oli ringan), dan HUD `.pp-boost-feed` menampilkan hingga **4 pil pendorong bersamaan** dengan *coalescing* tap per-akun.
  - **Pilar 5 — Validasi `CALLING` via `HADIR` atau Tap Layar (`LIKE`) & Intro Alur 15 Detik Pertama ([session-control.ts](file:///d:/liveplay-engine/liveplay-engine/games/panjat-pinang/session-control.ts), [dialogue-store.ts](file:///d:/liveplay-engine/liveplay-engine/games/panjat-pinang/dialogue-store.ts), [tts-panjat.ts](file:///d:/liveplay-engine/liveplay-engine/apps/server/tts-panjat.ts)):** `confirmByLike(userId)` langsung mengonfirmasi kehadiran `CALLING → COUNTDOWN` dari tap layar peserta dipanggil, banner & seed `MC_CALL` menyebut *"ketik HADIR atau TAP LAYAR"*, dan kategori SQLite **`MC_INTRO_RULES`** (6 seed FYP-Safe) otomatis diputar 1× di 15 detik pertama sesi baru.
  - **Packaging:** `npc-pacing.ts` dan `boost-feed.ts` didaftarkan ke [packaging/stage.ts](file:///d:/liveplay-engine/liveplay-engine/packaging/stage.ts).
- **ID terkait:** `PP-ANTISTATIC-V2`, `PP08-02`, `PP08-08`, `S28`, `S32` ([SRS 04 PP](file:///d:/liveplay-engine/liveplay-engine/docs/srs/panjat-pinang/04-visual-3d-kamera-hud-dan-zona-aman.md), [SRS 05 PP](file:///d:/liveplay-engine/liveplay-engine/docs/srs/panjat-pinang/05-dialog-mc-sanjung-dan-audio-tts.md), [SRS 08 PP](file:///d:/liveplay-engine/liveplay-engine/docs/srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md), [SRS 14](file:///d:/liveplay-engine/liveplay-engine/docs/srs/14-standar-prioritas-tts-dan-sapaan-lintas-game.md) `49b71eb`).
- **Pemeriksaan:** `npm run check` (`0` error), `npm run build`, `NODE_OPTIONS=--use-system-ca npm test` (**796/796**, `0` gagal, `0` skip, termasuk 5 tes baru di `tests/panjat-antistatic-v2.test.ts` + `tests/packaging.test.ts` + `tests/dialogue-multigame-io.test.ts`), dan `npm run audit:interactions -- panjat-pinang --json` (exit `0`).
- **Keterbatasan:** Verifikasi di atas berasal dari pengujian otomatis/simulator lokal; UAT LIVE TikTok 15+ menit nyata tetap dilakukan oleh pemilik (disarankan juga menyalakan AI Sidecar lokal bila ingin Q&A Gemini WebAPI aktif, namun kini sudah aman dengan fallback lokal `MC_ENTERTAIN_IDLE`).
- **Langkah berikutnya dan syarat lulus:** Muat ulang `/game.html` (`Ctrl+F5`) & restart server `node apps/server/cli.ts open`, lalu uji di Simulator Panjat Pinang: (1) Intro alur 15 detik awal keluar otomatis, (2) ketik `PINANG` lalu konfirmasi `CALLING` cukup dengan **Tap Layar (`LIKE`)**, (3) kirim tap dari pemilik avatar + beberapa penonton lain untuk melihat **4 pil pendorong simultan** `.pp-boost-feed`; atau panggil `/session-end` untuk menutup sesi kerja.

## Serah Terima 2027-01-03 — Perbaikan Kamera Hero Penyajian Makanan Warung Bakso (`WB-SERVE-HERO-PULLOUT`)

- **Selesai:**
  - **Antrean di Belakang Tetap Ada Selama Hero Kamera ([apps/renderer-warung-bakso/index.ts](file:///d:/liveplay-engine/liveplay-engine/apps/renderer-warung-bakso/index.ts), `592` baris; [layout.ts](file:///d:/liveplay-engine/liveplay-engine/apps/renderer-warung-bakso/layout.ts), `80` baris):** menghapus pemindahan paksa `serviceQueuePosition()` (`x = -10..`) yang sebelumnya membuat barisan pengantre kabur keluar frame kiri setiap kali `servingShot` aktif. Seluruh antrean kini tetap berdiri alami di jalur normal (`position()`) dengan batas render 10 avatar dan anti-tumpuk nameplate `resolveLabelStack`.
  - **Kurva Kamera 3 Tahap Hero Close-Up → Pull-Out Mengikuti Avatar → Berlanjut ([apps/renderer-warung-bakso/camera.ts](file:///d:/liveplay-engine/liveplay-engine/apps/renderer-warung-bakso/camera.ts), `323` baris):**
    1. Fase `prepare → pickup → handoff`: langsung memakai framing **Hero Close-Up** di konter (`z = z + 15.2`, `FOV = 46°`) dengan Koki & avatar target tetap di zona aman 9:16 dan antrean terlihat alami di belakang.
    2. Fase `follow` / `return`: kamera **ditarik keluar (*pull-out*) secara halus** (`z = max(basePos.z - 3.4, z + 18.5)`, `FOV = 42°`) sambil menggeser `lookAt` mengikuti pergerakan avatar menuju meja.
    3. Selesai (`servingShot = undefined`): kamera berlanjut mulus ke Auto-Cam normal (`z = 26.2`, `FOV = 40°`) tanpa lompatan dan antrean berikutnya langsung maju.
- **ID terkait:** `WB-SERVE-HANDOFF-CAM`, `WB-SERVE-HERO` ([SRS 04 WB](file:///d:/liveplay-engine/liveplay-engine/docs/srs/warung-bakso/04-visual-3d-kamera-hud-dan-zona-aman.md) `80ec6a4`, [Plan](file:///d:/liveplay-engine/liveplay-engine/docs/plans/plan-warung-bakso-hero-camera-pullout.md)).
- **Pemeriksaan:** `npm run check` (`0` error), `npm run build`, `node --test tests/warung-serving-camera.test.ts tests/renderer.test.ts tests/gift-safe-zone.test.ts tests/anti-static-gate.test.ts` (**33/33** lulus), `NODE_OPTIONS=--use-system-ca npm test` (**791/791**, `0` gagal, `0` skip), serta `npm run audit:interactions -- warung-bakso --json` (exit `0`).
- **Keterbatasan:** Verifikasi di atas adalah pengujian otomatis/simulator lokal; UAT visual di layar LIVE Studio / `/game.html` dilakukan oleh pemilik.
- **Langkah berikutnya dan syarat lulus:** Muat ulang `/game.html` (`Ctrl+F5`) lalu kirim 3–4 pesanan bakso di Simulator untuk mengonfirmasi antrean di belakang tetap terlihat saat Hero Close-Up dan kamera menarik keluar mulus mengikuti avatar menuju meja; atau panggil `/session-end` untuk menutup sesi kerja.

## Serah Terima 2027-01-03 — Integrasi Tirai Bawaan Game (`Rolling Shutter` & `Tirai Merah-Putih`) untuk Portal Switcher (`S33-05`)

- **Selesai:**
  - **Integrasi Tirai Asli Game ([portal-overlay.ts](file:///d:/liveplay-engine/liveplay-engine/packages/game-sdk/portal-overlay.ts), [renderer-warung-bakso/closing.ts](file:///d:/liveplay-engine/liveplay-engine/apps/renderer-warung-bakso/closing.ts), [renderer-panjat-pinang/closing.ts](file:///d:/liveplay-engine/liveplay-engine/apps/renderer-panjat-pinang/closing.ts)):** `createPortalOverlay(root, {setCurtain})` kini langsung menggerakkan **tirai ikonik bawaan masing-masing game** (bukan tirai terpisah):
    - **Warung Bakso:** **Rolling Shutter** asli turun progresif (`--shutter: 0 → 1`) pada 3 detik terakhir `3–2–1`, tertutup rapat saat `transitioning`, dan naik membuka (`1 → 0`) saat Warung Bakso dimasuki lewat portal.
    - **Panjat Pinang:** **Tirai Merah-Putih 17-an** asli turun progresif saat keluar dan memicu **Tirai Pembuka Merah-Putih (`triggerOpening()`)** saat Panjat Pinang dimasuki lewat portal.
    - **Game baru tanpa tirai khusus:** tetap mendapat tirai 2-belah fallback otomatis.
- **ID terkait:** `S33-05` ([SRS 15](file:///d:/liveplay-engine/liveplay-engine/docs/srs/15-portal-switcher-hot-swap.md)).
- **Pemeriksaan:** `npm run check` (`0` error), `npm run build`, `NODE_OPTIONS=--use-system-ca npm test` (**791/791**, `0` gagal, `0` skip), dan verifikasi visual Playwright `9:16` (`s33-05-native-shutter-portal-9x16.png`).
- **Langkah berikutnya dan syarat lulus:** Muat ulang `/game.html` (`Ctrl+F5`) lalu coba **`🌀 Pindah Mulus (Portal)`** Warung Bakso ↔ Panjat Pinang untuk melihat Rolling Shutter & Tirai Merah-Putih bawaan bekerja selaras hitung mundur `3–2–1`; atau panggil `/session-end` untuk menutup sesi kerja.

## Serah Terima 2027-01-03 — Penyelarasan Animasi Tirai 2-Belah Portal & Hitung Mundur `3–2–1` Lintas Game (`S33-05`)

- **Selesai:**
  - **Overlay Portal Lintas Game ([packages/game-sdk/portal-overlay.ts](file:///d:/liveplay-engine/liveplay-engine/packages/game-sdk/portal-overlay.ts), `209` baris):** menyelaraskan animasi **Pindah Mulus (Portal)** untuk Warung Bakso, Panjat Pinang, dan semua game baru:
    1. **Countdown awal (`> 3` dtk):** banner FYP-Safe atas dengan ticker lokal `100ms` (detik berdetak real-time tanpa membebani server) & progress bar menyusut halus.
    2. **Final Countdown (`3 → 2 → 1`):** tirai 2-belah kiri–kanan menutup progresif `0% → 100%` (GPU-accelerated `translateX`) disertai cincin angka besar `3–2–1` dan pil teks judul/pembuka berkontras tinggi.
    3. **Transitioning (`2.5` dtk) & Opening Game B:** tirai tertutup rapat 100% saat `dispose()` WebGL + reload, lalu saat Game B selesai dimuat tirai membuka halus ke kiri–kanan (`sessionStorage` handoff) menyingkap panggung baru tanpa kedipan putih.
- **ID terkait:** `S33-05` ([SRS 15](file:///d:/liveplay-engine/liveplay-engine/docs/srs/15-portal-switcher-hot-swap.md) `7aed1aa`).
- **Pemeriksaan:** `npm run check` (`0` error), `npm run build`, `NODE_OPTIONS=--use-system-ca npm test` (**791/791**, `0` gagal, `0` skip, termasuk tes `S33-05/CURTAIN` di `tests/portal-switch.test.ts`), dan verifikasi visual Playwright `9:16` (`s33-05-curtain-countdown-9x16.png`).
- **Langkah berikutnya dan syarat lulus:** Muat ulang `/game.html` (`Ctrl+F5`) lalu klik **`🌀 Pindah Mulus (Portal)`** untuk melihat tirai 2-belah menutup selaras hitung mundur `3–2–1` dan membuka di game tujuan; atau panggil `/session-end` untuk menutup sesi kerja.

## Serah Terima 2027-01-03 — Kartu UI Portal Switcher Dashboard & Tombol `🌀 Pindah Mulus (Portal)` Sidebar (`S33-UI`)

- **Selesai:**
  - **Sub-Tab `🌀 Portal Switcher` di Tab `2. Siaran LIVE` ([portal-switcher-panel.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/components/portal-switcher-panel.tsx), `266` baris; [index.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/index.tsx), `898` baris `< 910`; [theme.css](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/theme.css), `659` baris):** memakai standar sub-tab horizontal `S30-06` (`📡 Siaran & Jadwal LIVE` | `🌀 Portal Switcher`) tanpa menambah tombol sidebar baru, menampilkan status live (`IDLE`/`COUNTDOWN`/`TRANSITIONING`/`LOCKED`), progres Bar Koin, tombol **🌀 Tes Pindah Portal Sekarang**, **Batalkan Countdown**, pintasan **Buka `/game.html` ↗**, serta form 7 pengaturan SQLite dengan peringatan otomatis bila memilih gift *Signature Bypass* (`cabai`, `donat`, `kacamata`, `corgi`).
  - **Tombol `🌀 Pindah Mulus (Portal)` di Banner Konfirmasi Sidebar ([index.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/index.tsx)):** saat operator memilih game lain di sidebar kiri ketika sesi sedang `Berjalan`, banner kini menyediakan tombol utama **`🌀 Pindah Mulus (Portal)`** (`POST /api/portal/trigger`) di samping **`Ganti & Reset (Siap)`** (`POST /api/game/switch`) dan **`Batal`**.
- **ID terkait:** `S33-06`, `S30-06` ([SRS 15](file:///d:/liveplay-engine/liveplay-engine/docs/srs/15-portal-switcher-hot-swap.md) & [SRS 12](file:///d:/liveplay-engine/liveplay-engine/docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md) `630507d`).
- **Pemeriksaan:** `npm run check` (`0` error), `npm run build`, `NODE_OPTIONS=--use-system-ca npm test` (**790/790**, `0` gagal, `0` skip, termasuk tes baru `S33-UI` di `tests/dashboard-multigame.test.ts`), serta verifikasi visual Playwright Mode Gelap (`s33-ui-dark-portal-switcher.png`).
- **Langkah berikutnya dan syarat lulus:** Restart server `node apps/server/cli.ts open` & muat ulang Dashboard (`Ctrl+F5`), buka `https://127.0.0.1:3210/game.html` di tab baru, lalu uji tombol **`🌀 Pindah Mulus (Portal)`** dari sidebar atau **`🌀 Tes Pindah Portal Sekarang`** di tab `2. Siaran LIVE → Portal Switcher`; atau lanjutkan ke `S34` / tutup sesi dengan `/session-end`.

## Serah Terima 2027-01-03 — Implementasi `S33` Live Game Hot-Swap (`Portal Switcher` Tahap 1 Mode A + Kesiapan Hub Host Tahap 2)

- **Selesai:**
  - **State Machine, Trigger Gift Server & Buffer Zero-Drop ([portal-switch.ts](file:///d:/liveplay-engine/liveplay-engine/apps/server/portal-switch.ts), `339` baris; [portal-routes.ts](file:///d:/liveplay-engine/liveplay-engine/apps/server/portal-routes.ts), `63` baris; [apps/server/index.ts](file:///d:/liveplay-engine/liveplay-engine/apps/server/index.ts), `989` baris `< 1.000`):** mengimplementasikan siklus `IDLE → COUNTDOWN → TRANSITIONING → LOCKED`, *TikFinity Zero-Drop* (tanpa `bridge.stop()`), *Transition Event Buffer* (maks 50 event / 5 dtk untuk `GIFT`/`FOLLOW` + replay otomatis ke Game B), `onGift()` mode `direct`/`bar`/`hybrid` + 7 field config SQLite (`global/portal-v1`), rollback aman, dan endpoint terproteksi `/api/portal/{status,trigger,cancel,config}` (anti-tunnel).
  - **Sinkronisasi `liveCycle`, `viewerWatchdog` & Kesiapan Hub Host ([live-cycle.ts](file:///d:/liveplay-engine/liveplay-engine/apps/server/live-cycle.ts), [viewer-watchdog.ts](file:///d:/liveplay-engine/liveplay-engine/apps/server/viewer-watchdog.ts), [games/registry.ts](file:///d:/liveplay-engine/liveplay-engine/games/registry.ts)):** menambahkan `liveCycle.notifyHotSwap(newGameId, newSessionId)` dengan pewarisan sisa `remainingMs`, `returnToHubGameId?` pada `LiveCycleRound`, `viewerWatchdog.rebindSession()`, dan `role?: 'game' | 'hub'` di registry.
  - **Kontrak SDK, WS, Overlay `/game` & Packaging ([packages/game-sdk/index.ts](file:///d:/liveplay-engine/liveplay-engine/packages/game-sdk/index.ts), [portal-overlay.ts](file:///d:/liveplay-engine/liveplay-engine/packages/game-sdk/portal-overlay.ts), [packages/client/{index,panjat-pinang}.ts](file:///d:/liveplay-engine/liveplay-engine/packages/client/index.ts), kedua renderer, [packaging/stage.ts](file:///d:/liveplay-engine/liveplay-engine/packaging/stage.ts)):** menambahkan `portal?: PortalSnapshot`, `GamePlugin.onSummon?()`, overlay portal 9:16 FYP-Safe (banner countdown + tirai transisi), dan pemanggilan eksplisit WebGL `dispose()` via `onBeforeReload` sebelum reload ke bundle Game B.
- **ID terkait:** `S33` (`S33-01` s.d. `S33-05`), [SRS 15](file:///d:/liveplay-engine/liveplay-engine/docs/srs/15-portal-switcher-hot-swap.md) (`739c65b`).
- **Pemeriksaan:** `npm run check` (`0` error), `npm run build`, `NODE_OPTIONS=--use-system-ca npm test` (**789/789**, `0` gagal, `0` skip, termasuk `tests/portal-switch.test.ts` & `tests/packaging.test.ts`), dan `npm run audit:interactions -- --json` lulus kedua game (`warung-bakso` `diff=99.38%`, `panjat-pinang` `diff=99.38%`, `0` page errors).
- **Keterbatasan:** Hasil di atas adalah verifikasi simulator/otomatis lokal; UAT LIVE Studio / TikFinity nyata dengan perangkat operator masih dicatat terbuka di `docs/TODO.md`.
- **Langkah berikutnya dan syarat lulus:** Lanjutkan ke `S34` (Penyelarasan 1 Master Katalog Gift & perapian sisa) atau tambahkan UI kontrol Portal Switcher di Dashboard, atau panggil `/session-end` untuk menutup sesi kerja hari ini.

## Serah Terima 2027-01-03 — Penyelarasan Backlog Plan `S33` (Blueprint 01) & Pencatatan Backlog Plan `S34` (Blueprint 02)

- **Selesai:**
  - Melengkapi arsip plan & backlog **`S33`** ([plan-portal-switcher-hot-swap.md](file:///d:/liveplay-engine/liveplay-engine/docs/plans/plan-portal-switcher-hot-swap.md), [docs/TODO.md](file:///d:/liveplay-engine/liveplay-engine/docs/TODO.md)) dengan 2 gap baru Blueprint 01: `portalSwitch.onGift()` (mode `direct`/`bar`/`hybrid` + 7 field config SQLite + `PortalSnapshot.bar`) dan `role?: 'hub'` di `games/registry.ts`.
  - Memvalidasi Blueprint 02 terhadap `dev @ 8b0bd03` (5 dari 7 kontradiksi §6 sudah selesai di `9dbf5de` & `AUDIT-F02`/`F03`), lalu menyusun dan mengarsipkan plan baru **`S34`** ([plan-master-gift-catalog-and-cleanup.md](file:///d:/liveplay-engine/liveplay-engine/docs/plans/plan-master-gift-catalog-and-cleanup.md)) beserta entri backlog & syarat lulusnya di [docs/TODO.md](file:///d:/liveplay-engine/liveplay-engine/docs/TODO.md) (belum diimplementasikan).
- **ID terkait:** `S33`, `S34` (backlog TODO; belum ada perubahan kode runtime).
- **Pemeriksaan:** Validasi langsung kode sumber (`games/warung-bakso/preset.ts`, `packages/game-sdk/gift-catalog.ts`) dan `git diff --check`.
- **Langkah berikutnya dan syarat lulus:** Saat pemilik siap mengeksekusi, pilih urutan `S34` (penyatuan Master Katalog Gift + perapian sisa) atau `S33` (Portal Switcher Live Game Hot-Swap) dimulai dari Fase 1 Auto-SRS; atau panggil `/session-end` untuk menutup sesi kerja.

## Serah Terima 2027-01-03 — Tab Global Dashboard "📖 Panduan Fitur" (`S30-06`) + Anti-Repeat Drama V5 & Skip `VoiceRule` pada `JOIN`

- **Selesai:**
  - **Tab Global Dashboard `📖 Panduan Fitur` ([feature-guide-data.ts](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/components/feature-guide-data.ts), `224` baris; [feature-guide-panel.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/components/feature-guide-panel.tsx), `138` baris; [index.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/index.tsx), `901` baris `< 910`; [theme.css](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/theme.css), `622` baris):** menambahkan tab global lintas game (`warung-bakso`, `panjat-pinang`, dan fallback generik) dengan 4 sub-tab horizontal standar `S30-06` (`Perintah Chat`, `Fitur Otomatis` dengan lencana status live `AKTIF`/`MATI`/`OTOMATIS` + tombol pintasan `Atur di ... →`, `Daftar Gift`, dan `Kamus Log`), selaras penuh Mode Terang & Mode Gelap tanpa menyentuh `/game` atau pratinjau 9:16.
  - **Anti-Repeat Drama V5 ([random-events.ts](file:///d:/liveplay-engine/liveplay-engine/games/warung-bakso/random-events.ts), `59` baris):** menambahkan memori `lastKind` agar 3 Drama V5 (`chef-sleepy`, `treat-warung`, `broth-fortune`) tidak pernah berulang dua kali berturut-turut.
  - **Skip `VoiceRule` pada `JOIN` ([apps/server/index.ts](file:///d:/liveplay-engine/liveplay-engine/apps/server/index.ts), `993` baris `< 1.000`):** mengecualikan `evType !== 'JOIN'` saat mengevaluasi `voiceRuleEngine.evaluate()` agar sapaan penonton masuk pada jam 23:00–04:00 WIB selalu memakai variasi bank SQLite `JOIN`/`JOIN_RETURN` (tidak disela *"Halo tim begadang"*).
- **ID terkait:** `S30-06`, `S32`, `WB-DRAMA-ANTIREPEAT` ([SRS 12](file:///d:/liveplay-engine/liveplay-engine/docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md) & [SRS 05 WB](file:///d:/liveplay-engine/liveplay-engine/docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md) `b1b41f1`).
- **Pemeriksaan:** `npm run check` (`0` error), `npm run build`, `NODE_OPTIONS=--use-system-ca npm test` (**784/784**, `0` gagal, `0` skip, termasuk 3 tes baru di `tests/dashboard-multigame.test.ts`, `tests/challenges.test.ts`, dan `tests/global-tts-join-s32.test.ts`), serta verifikasi visual Playwright Mode Gelap (`s30-06-dark-feature-guide.png`).
- **Langkah berikutnya dan syarat lulus:** Muat ulang Dashboard (`Ctrl+F5`) dan buka tab `📖 Panduan Fitur` untuk mencoba pintasan `Atur →` serta cek status live fitur; atau panggil `/session-end` untuk menutup sesi kerja hari ini.

## Serah Terima 2027-01-03 — Panduan Peta Fitur & Kamus Log Terminal (`docs/PANDUAN-FITUR-DAN-LOG.md`)

- **Selesai:**
  - Menyusun panduan bahasa sederhana bagi pemilik/operator di [docs/PANDUAN-FITUR-DAN-LOG.md](file:///d:/liveplay-engine/liveplay-engine/docs/PANDUAN-FITUR-DAN-LOG.md) yang memetakan seluruh perintah chat, kejadian otomatis (Drama, Micro-Challenge, Sapaan `JOIN`, Cuaca, Auto-Clean, AI MC-QA), daftar 6 gift, lokasi tombol Dashboard untuk Warung Bakso & Panjat Pinang, serta Kamus Lengkap Log Terminal (`[VoiceRule]`, `[Animasi]`, `[TTS]`).
- **Pemeriksaan:** Verifikasi langsung terhadap sumber kode aktual (`games/warung-bakso/{phrases,gifts,random-events,challenges}.ts`, `games/panjat-pinang/{phrases,gifts}.ts`, `apps/server/voice-rule-engine.ts`) dan `git diff --check`.
- **Langkah berikutnya dan syarat lulus:** Gunakan panduan ini sebagai rujukan cepat saat mengoperasikan LIVE/Simulator; bila diinginkan, lanjutkan ke Opsi B (panel/tab "📖 Panduan Fitur" langsung di Dashboard + audit penyederhanaan), atau panggil `/session-end` untuk menutup sesi kerja.

## Serah Terima 2027-01-03 — Pencatatan Backlog `S33` Live Game Hot-Swap (`Portal Switcher`)

- **Selesai:**
  - Menyusun dan mengarsipkan rencana teknis **Portal Switcher (Tahap 1 Mode A + Kesiapan Hub Host Tahap 2)** di [plan-portal-switcher-hot-swap.md](file:///d:/liveplay-engine/liveplay-engine/docs/plans/plan-portal-switcher-hot-swap.md) (`443e4d7`) serta menambahkannya sebagai item backlog `S33` beserta syarat lulus di [docs/TODO.md](file:///d:/liveplay-engine/liveplay-engine/docs/TODO.md) (belum diimplementasikan).
- **ID terkait:** `S33` (backlog TODO; belum selesai/belum ada kode runtime).
- **Pemeriksaan:** Review diff dokumentasi & `git diff --check`.
- **Langkah berikutnya dan syarat lulus:** Saat pemilik siap mengeksekusi `S33`, mulai dari Fase 1 (`docs/srs/15-portal-switcher-hot-swap.md` + `docs/SRS.md`) lalu Fase 2–4 TDD hingga `npm run check`, `npm run build`, `npm test` (termasuk `tests/portal-switch.test.ts` & `tests/packaging.test.ts`), dan `audit:interactions` lulus penuh; atau panggil `/session-end` untuk menutup sesi hari ini.

## Serah Terima 2027-01-02 — Migrasi `flash-mission` (Misi Kilat) Warung Bakso dari Drama V5 ke Micro-Challenge (`WB-CHALLENGE-FLASH-MISSION`)

- **Selesai:**
  - **Pensiun dari Drama V5 & Prop 3D ([random-events.ts](file:///d:/liveplay-engine/liveplay-engine/games/warung-bakso/random-events.ts), `57` baris; [random-events-visual.ts](file:///d:/liveplay-engine/liveplay-engine/apps/renderer-warung-bakso/random-events-visual.ts), `49` baris):** menghapus `'flash-mission'` dari katalog Drama V5 (menyisakan 3 drama naratif murni: `chef-sleepy`, `treat-warung`, `broth-fortune`) dan menghapus prop torus statis `mission` (`sanjung-drama-3`).
  - **Micro-Challenge Mandiri & Anti-Starvation Rotasi ([challenges.ts](file:///d:/liveplay-engine/liveplay-engine/games/warung-bakso/challenges.ts), `246` baris):** menambahkan `'challenge-flash-mission'` (`label: 'MISI KILAT'`, `goal: 3`, durasi 30 dtk, kandidat urutan #7 saat `quiet`/`normal`) dengan teks FYP-Safe (`S28`) bebas frasa engagement-bait *"Tap dan follow"*, menerima `LIKE`/`FOLLOW`/`GIFT`/`COMMENT`/`ORDER` (`+1` progres/interaksi), serta menambahkan rotasi `recentKinds` agar seluruh kandidat Micro-Challenge bergilir adil tanpa starvation.
  - **Hook Engine & Payoff Pesta Lampu ([play.ts](file:///d:/liveplay-engine/liveplay-engine/games/warung-bakso/play.ts), `996` baris `< 1.000`):** meneruskan `FOLLOW`, `GIFT`, dan `COMMENT` non-order ke `onChallenge()` serta memicu payoff `effects.lamp` (6 dtk) + `effects.party` (6 dtk) + `effects.cheer` (4 dtk) saat `challenge-flash-mission` menang.
  - **Bank Dialog SQLite & Pensiun Seed Lama ([dialogue-seed.ts](file:///d:/liveplay-engine/liveplay-engine/games/warung-bakso/dialogue-seed.ts), `439` baris; [dialogue-store.ts](file:///d:/liveplay-engine/liveplay-engine/games/warung-bakso/dialogue-store.ts), `217` baris):** memindahkan seed ke `MICRO_CHALLENGE/flash-mission_{open,progress,won,expired}` dan menonaktifkan otomatis baris seed lama `DRAMA_EVENT/flash_mission_*` (`source='seed'`) saat DB dibuka tanpa menyentuh entri custom operator.
- **ID terkait:** `WB-CHALLENGE-FLASH-MISSION`, `S28`, [SRS 05 Warung Bakso](file:///d:/liveplay-engine/liveplay-engine/docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md) (`de5e606`).
- **Pemeriksaan:** `npm run check` (`0` error), `npm run build`, `NODE_OPTIONS=--use-system-ca npm test` (**781/781**, `0` gagal, `0` skip, termasuk tes baru di `tests/challenges.test.ts` & `tests/sanjung-v5.test.ts`), dan `npm run audit:interactions -- warung-bakso` lulus (exit code `0`).
- **Langkah berikutnya dan syarat lulus:** Muat ulang server & Dashboard (`Ctrl+F5`) untuk menguji rotasi `challenge-flash-mission` di Simulator Warung Bakso; sebelum fitur baru berikutnya menyentuh `games/warung-bakso/play.ts` (`996/1.000` baris), dahulukan modularisasi `S31-08`; atau panggil `/session-end` untuk menutup sesi kerja hari ini.

## Serah Terima 2027-01-02 — Perbaikan 6 Kontradiksi Logika Audit `d7bfb5a` (`S32-FIX`)

- **Selesai:**
  - **1 & 2. Warung Bakso `JOIN` Live & Bebas Kunci V5 ([warung-bakso/play.ts](file:///d:/liveplay-engine/liveplay-engine/games/warung-bakso/play.ts), `994` baris `< 1.000`):** menyalin `value.joinCooldownSec` pada `configure()` agar perubahan live dari Dashboard berlaku seketika, serta mengecualikan `JOIN`/`JOIN_RETURN` dari syarat `v5Dialogue` di `say()`, `case 'JOIN'`, dan `snapshot()` agar `joinEnabled: true` langsung aktif pada preset default Warung Bakso tanpa merusak mode V5.
  - **3. Ketahanan Scope Klip `JOIN` Panjat Pinang & Label UI ([renderer-panjat-pinang/tts.ts](file:///d:/liveplay-engine/liveplay-engine/apps/renderer-panjat-pinang/tts.ts), [panjat-sanjung-panel.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/components/panjat-sanjung-panel.tsx)):** `syncScope()` tidak memotong klip `JOIN_NEW`/`JOIN_RETURNING` pada transisi reguler `idle ↔ calling ↔ countdown` dalam sesi yang sama (tetap berhenti pada `pause`, `closed`, atau `break-*`), dan label jeda sapaan masuk diperbarui dari `5–120` → `3–60`.
  - **4 & 5. Server `COMEBACK` `prevLastSeen` & Fix Double-Counting `recordSpeech` ([apps/server/index.ts](file:///d:/liveplay-engine/liveplay-engine/apps/server/index.ts), `993` baris `< 1.000`):** membaca `prevLastSeen` dari `viewerStore` *sebelum* `viewerBridge.recordEvent()` menimpa `last_seen` sehingga aturan `COMEBACK` kembali hidup, serta menghapus panggilan duplikat `evalStore.recordSpeech()` untuk MC Panjat Pinang (net `-3` baris).
  - **6. Sinkronisasi Durasi Ronde Panjat Pinang ([panjat-pinang/play.ts](file:///d:/liveplay-engine/liveplay-engine/games/panjat-pinang/play.ts), `963` baris):** saat `sessionDurationSec > 0` diatur oleh operator/`liveCycle`, `configure()` menyelaraskan `sessionCfg = buildSessionConfig(effectiveDurMin)` agar kurva 4 fase & oli mengikuti durasi ronde aktual ([SRS 08](file:///d:/liveplay-engine/liveplay-engine/docs/srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md) `26f8756`).
- **ID terkait:** `S32`, `PP08`, `AUDIT-D7BFB5A`.
- **Pemeriksaan:** `npm run check` (`0` error), `npm run build`, `NODE_OPTIONS=--use-system-ca npm test` (**779/779**, `0` gagal, `0` skip, termasuk 4 tes regresi baru di `tests/global-tts-join-s32.test.ts`), dan `npm run audit:interactions -- --json` lulus kedua game.
- **Langkah berikutnya dan syarat lulus:** Muat ulang server & Dashboard (`Ctrl+F5`) untuk uji akhir di Simulator/LIVE; atau panggil `/session-end` untuk menutup sesi kerja hari ini.

## Serah Terima 2027-01-02 — Implementasi Standar Global Prioritas TTS, Sapaan Masuk (`JOIN`) & Migrasi `GIFT_CALLOUT` SQLite (`S32`)

- **Selesai:**
  - **Zero Hardcode `WELCOME_BACK` ([voice-rule-engine.ts](file:///d:/liveplay-engine/liveplay-engine/apps/server/voice-rule-engine.ts)):** menghapus aturan hardcode tunggal `WELCOME_BACK` dan menonaktifkan baris lama di SQLite (`UPDATE voice_rules SET enabled=0 WHERE rule_code='WELCOME_BACK'`) agar sapaan penonton kembali 100% bersumber dari bank dialog SQLite S.A.N.J.U.N.G. masing-masing game tanpa duplikasi/tumpang tindih.
  - **Warung Bakso `JOIN` Default ON & Fix Cooldown (`games/warung-bakso/{preset.ts,director.ts,play.ts}`, `sanjung-panel.tsx`):** default `joinEnabled: true`, `joinCooldownSec: 10` dtk (rentang `3–60` dtk), dan meneruskan `(activePreset.joinCooldownSec ?? 10) * 1000` ke `director.canJoin(...)` di `play.ts:645` (tetap `993` baris `< 1.000`).
  - **Panjat Pinang `JOIN` Prioritas `P1` & Anti-Hangus Cooldown (`games/panjat-pinang/{preset.ts,play-social.ts,play.ts}`, `tts-panjat.ts`, `panjat-sanjung-panel.tsx`):** default `joinCooldownSec: 10` dtk (`3–60` dtk), `JOIN` dinaikkan ke prioritas `P1` (mengalahkan `P2` queue cue & `P3` `SOFT_CTA`/narasi rutin), serta tidak menghanguskan cooldown ketika `P0` (`activeGift` / `WIN_SUMMIT` / `break-*`) sedang aktif.
  - **Migrasi `GIFT_CALLOUT` Panjat Pinang → SQLite S.A.N.J.U.N.G. ([dialogue-store.ts](file:///d:/liveplay-engine/liveplay-engine/games/panjat-pinang/dialogue-store.ts), [tts-panjat.ts](file:///d:/liveplay-engine/liveplay-engine/apps/server/tts-panjat.ts)):** mendaftarkan kategori `GIFT_CALLOUT` dengan `12` seed awal FYP-Safe (`{username}`, `{gift}`) lintas 3 gaya MC dan memanggilnya lewat `pickDbOr(...)` sehingga otomatis muncul di Dashboard & Salin Prompt AI.
- **ID terkait:** `S32`, `S32-01`, `S32-02`, `S32-03` ([SRS 14](file:///d:/liveplay-engine/liveplay-engine/docs/srs/14-standar-prioritas-tts-dan-sapaan-lintas-game.md)).
- **Pemeriksaan:** `npm run check` (`0` error), `npm run build`, `NODE_OPTIONS=--use-system-ca npm test` (**775/775**, `0` gagal, `0` skip, termasuk `tests/global-tts-join-s32.test.ts` & `tests/dialogue-multigame-io.test.ts`), dan `npm run audit:interactions -- --json` lulus kedua game.
- **Langkah berikutnya dan syarat lulus:** Muat ulang server & Dashboard (`Ctrl+F5`), uji tombol `👋 Gabung` dan gift di Warung Bakso maupun Panjat Pinang (pastikan `Suara: Aktif` di Pratinjau 9:16); atau panggil `/session-end` untuk menutup sesi kerja hari ini.

## Serah Terima 2027-01-02 — Perbaikan Kamera Auto-Director Panjat Pinang Anti-Pusing (`PP-AUTOCAM-DIRECTOR`)

- **Selesai:**
  - **Kamera Auto-Director 3 Sudut Depan ([camera.ts](file:///d:/liveplay-engine/liveplay-engine/apps/renderer-panjat-pinang/camera.ts), `121` baris):** menghapus `orbit360` dari rotasi otomatis `CLIMBING` dan menggantinya ke siklus 3 sudut depan sinematik setiap 14 detik (`climberFollow → widePole → closeupHero`, selalu mempertahankan `z > 0` agar tidak memutar melewati belakang tiang).
  - **Pelambatan `orbit360` Manual / Gift `kacamata`:** kecepatan putar diturunkan dari `1.25 rad/s` (~5 dtk/putaran) menjadi **`0.55 rad/s`** (~11 dtk/putaran) serta ayunan horizontal `closeupHero` & `widePole` diperhalus.
  - **SRS & Unit Test:** diperbarui di [SRS 04 Panjat Pinang](file:///d:/liveplay-engine/liveplay-engine/docs/srs/panjat-pinang/04-visual-3d-kamera-hud-dan-zona-aman.md) (`3a960ca`) dan [panjat-standard-sync.test.ts](file:///d:/liveplay-engine/liveplay-engine/tests/panjat-standard-sync.test.ts).
- **ID terkait:** `PP-AUTOCAM-DIRECTOR`, `S28`.
- **Pemeriksaan:** `npm run check` (`0` error), `node --test tests/panjat-standard-sync.test.ts tests/panjat-renderer.test.ts` (**31/31**), `npm run build`, dan `npm run audit:interactions -- panjat-pinang --json` (**16/16**, `diff=99.40% fypSafe=true`, `ppPageErrors=0`).
- **Langkah berikutnya dan syarat lulus:** Muat ulang layar game (`Ctrl+F5`) untuk mengecek kenyamanan rotasi kamera Auto Panjat Pinang; atau lanjutkan pembahasan terpisah mengenai jeda & scope TTS `JOIN` lintas semua game.

## Serah Terima 2027-01-02 — Tombol `👋 Gabung` (`JOIN`) Simulator Panjat Pinang & Standar 6 Komponen Wajib Tab Simulator (`S28` / `S31-02`)

- **Selesai:**
  - **Standar Permanen Tab `6. Simulator & Pantau` Lintas Game ([SRS 10](file:///d:/liveplay-engine/liveplay-engine/docs/srs/10-standar-game-baru-anti-static.md#L48-L57)):** menetapkan 6 komponen wajib di luar trigger gameplay unik per game (`.interact-head` + rotasi 36 nama, `.unified-cmd` + `resolveUnifiedCommand`, 4 tombol sosial universal `❤️ Like` / `➕ Follow` / `↗️ Share` / `👋 Gabung`, `<GiftSequencePanel />`, `.live-footer-bar`, serta guard status & tema `S30-06`).
  - **Paritas Tombol `👋 Gabung` (`JOIN`) di Panjat Pinang:** menambahkan tombol cepat `👋 Gabung` (`simulate('JOIN', name.trim())`) di [panjat-pinang/workspace.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/games/panjat-pinang/workspace.tsx) (`458` baris) dan unit test paritas di [dashboard-multigame.test.ts](file:///d:/liveplay-engine/liveplay-engine/tests/dashboard-multigame.test.ts), serta menyinkronkan `S31-02` di [SRS 13](file:///d:/liveplay-engine/liveplay-engine/docs/srs/13-perbandingan-dan-paritas-multi-game.md).
- **ID terkait:** `S28`, `S31-02`.
- **Pemeriksaan:** `npm run check` (`0` error), `npm run build`, `node --test tests/dashboard-multigame.test.ts tests/panjat-join-greeting.test.ts` (**21/21**), dan `NODE_OPTIONS=--use-system-ca npm test` (**771/771**, `0` gagal, `0` skip).
- **Langkah berikutnya dan syarat lulus:** Muat ulang Dashboard (`Ctrl+F5`) dan klik `👋 Gabung` di tab `6. Simulator & Pantau` Panjat Pinang untuk memverifikasi sapaan `JOIN_NEW`/`JOIN_RETURNING`; atau lanjutkan paket auto-start Sidecar & `maxRepliesPerCycle = 2`, atau tutup sesi dengan `/session-end`.

## Serah Terima 2027-01-02 — Penggabungan Tab `Sesi Istirahat` ke `3. Gameplay` & Penyelarasan Penuh Warna Teks Mode Gelap (`S30-06B`)

- **Selesai:**
  - **Paritas Sidebar Penuh & Penggabungan `3. Gameplay` Panjat Pinang:** menghapus tombol sidebar terpisah `4. Sesi Istirahat` di [index.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/index.tsx) (`903` baris, `< 1.000`) sehingga seluruh game memakai daftar sidebar 1:1 tanpa duplikasi nomor `4.`, dan menyatukan pengaturan gameplay Panjat Pinang di [panjat-pinang/workspace.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/games/panjat-pinang/workspace.tsx) + [session-break-panel.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/games/panjat-pinang/session-break-panel.tsx) menjadi 3 sub-tab horizontal `.panel-subtabs`: **`Aturan Gameplay` | `Sesi Istirahat` | `Tanya Jawab MC (AI)`**.
  - **Keseragaman Warna Teks Mode Gelap (`var(--dashboard-text)` `#e0ebe5`):** menyelaraskan seluruh label input/form, deskripsi kartu, dan status operasional pada 5 tab (`Koneksi & Link`, `Siaran LIVE`, `Audio & Cuaca`, `Simulator & Pantau`, `Pengaturan Aplikasi`) di [theme.css](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/theme.css) (`572` baris) agar identik tajamnya dengan teks `Aktifkan sesi istirahat`, sementara `--dashboard-muted` hanya untuk placeholder/disabled/sub-tab nonaktif.
  - **SRS & Skill:** diperbarui di [SRS 12](file:///d:/liveplay-engine/liveplay-engine/docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md) (`S30-06`) dan `.agents/skills/dashboard-theme-audit/SKILL.md`.
- **ID terkait:** `S30-04`, `S30-06`.
- **Pemeriksaan:** `npm run check` (`0` error), `npm run build`, `node --test tests/dashboard-theme.test.ts tests/dashboard-multigame.test.ts` (**24/24**), `NODE_OPTIONS=--use-system-ca npm test` (**770/770**, `0` gagal, `0` skip), serta verifikasi visual Playwright Mode Gelap pada 4 tab (`Koneksi & Link`, `3. Gameplay` + sub-tab `Sesi Istirahat`, `Audio & Cuaca`, `Pengaturan Aplikasi`).
- **Langkah berikutnya dan syarat lulus:** Muat ulang Dashboard (`Ctrl+F5`) untuk peninjauan akhir oleh pemilik; atau panggil `/session-end` untuk menutup sesi kerja hari ini.

## Serah Terima 2027-01-02 — Standar Sub-Tab Horizontal (*Zero-Scroll*) & Penyelarasan Penuh Mode Gelap (`S30-06`)

- **Selesai:**
  - **Standar Sub-Tab Horizontal `.panel-subtabs` (`S30-06`):** menstandarkan pola *Header + Sub-Tab Horizontal In-Place* (seperti `Database Penonton`) pada 6 panel multi-bagian Dashboard agar bebas scroll vertikal panjang:
    1. `Sesi Istirahat` Panjat Pinang ([session-break-panel.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/games/panjat-pinang/session-break-panel.tsx)): `Aturan Istirahat` | `Tanya Jawab MC (AI)`
    2. `Pengaturan Aplikasi` ([app-settings.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/app-settings.tsx)): `Tema & Tampilan` | `HTTPS Lokal` | `AI & Profil Chrome`
    3. `Dialog & Reaksi` Warung Bakso ([sanjung-panel.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/games/warung-bakso/sanjung-panel.tsx)): `Kontrol & Gaya` | `Bank SQLite` | `Keyword Chat Luar`
    4. `Audio & Cuaca` kedua game ([panjat-pinang/workspace.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/games/panjat-pinang/workspace.tsx) & [warung-bakso/workspace.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/games/warung-bakso/workspace.tsx)): `Suara Ucapan (TTS)` | `Suasana Latar & SFX`
    5. `Koneksi / Sumber` ([settings.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/settings.tsx)): `Sumber & Pengaturan` | `Diagnostik TikFinity` (menampilkan jumlah frame WebSocket & event terpetakan)
  - **Penyelarasan Penuh Mode Gelap (`Siaran LIVE`, `Koneksi`, `Pengaturan Aplikasi`):** melengkapi [theme.css](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/theme.css) (`568` baris) dan menghapus inline style warna Light hardcoded di [live-studio-panel.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/components/live-studio-panel.tsx) (`.kill-note.studio-standard-note` + `.sim-toggle`) sehingga seluruh label, checkbox, banner standar pasang LIVE Studio, baris profil Gemini, heading/summary jadwal siklus, dan teks tunnel/TikFinity memiliki kontras tajam di Mode Gelap tanpa memengaruhi `/game` maupun pratinjau `9:16`.
  - **Dokumentasi & Standar Permanen:** menambahkan spesifikasi `S30-06` di [SRS 12](file:///d:/liveplay-engine/liveplay-engine/docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md) serta memperbarui checklist audit di `.agents/skills/dashboard-theme-audit/SKILL.md`.
- **ID terkait:** `S30-04`, `S30-06`.
- **Pemeriksaan:** `npm run check` (0 error), `npm run build`, `node --test tests/dashboard-theme.test.ts tests/dashboard-multigame.test.ts` (**23/23**), `NODE_OPTIONS=--use-system-ca npm test` (**769/769**, 0 gagal, 0 skip), serta verifikasi screenshot Playwright Mode Terang & Mode Gelap pada 4 tab utama (`Pengaturan Aplikasi`, `Sesi Istirahat`, `Koneksi`, `Siaran LIVE`).
- **Langkah berikutnya dan syarat lulus:** Muat ulang Dashboard (`Ctrl+F5`) pada Mode Gelap & Terang untuk peninjauan visual akhir oleh pemilik; atau panggil `/session-end` untuk menutup sesi kerja hari ini.

## Serah Terima 2027-01-02 — Upgrade UI Panel Tanya Jawab MC & Penyelarasan Kontras Mode Gelap (`S30-04-UI`)

- **Selesai:**
  - **Upgrade Panel `Tanya Jawab MC (AI Local Sidecar)` ([mc-qa-panel.tsx](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/games/panjat-pinang/mc-qa-panel.tsx), `221` baris):** menata header + badge status, 5 kartu KPI ringkas (`Buffer Chat`, `Klip Siap`, `Cache SQLite`, `Hemat Gemini`, `Mesin TTS`), toolbar aksi semantik (`▶ Kurasi Sekarang` primer, `Cek Sidecar` sekunder, `Kosongkan Cache` destruktif/disabled), grid 2x2 kartu toggle sejajar vertikal, serta `field-full` untuk `Topik terlarang`, `Knowledge Source`, dan `Gaya bahasa MC`.
  - **Penyelarasan Tema Gelap & `Daftar 6 Gift Berurutan` ([theme.css](file:///d:/liveplay-engine/liveplay-engine/apps/dashboard/theme.css), `535` baris):** menambahkan token tombol primer `--dashboard-primary-bg`/`--dashboard-primary-hover`/`--dashboard-primary-text` (`#146c59` → `#1a826b` di Mode Gelap), gaya `.settings textarea` full-width (`font: inherit`, radius `9px`), serta menyelaraskan seluruh teks, border, hover, dan state `is-tested` pada `Daftar 6 Gift Berurutan` dan label/toggle Dashboard di Mode Gelap tanpa memengaruhi `/game` atau pratinjau `9:16`.
- **ID terkait:** `P27`, `S30-04`.
- **Pemeriksaan:** `npm run check`, `npm run build`, `node --test tests/dashboard-theme.test.ts tests/dashboard-multigame.test.ts` (**22/22**), `NODE_OPTIONS=--use-system-ca npm test` (**768/768**), serta verifikasi visual Playwright Mode Gelap pada panel `Tanya Jawab MC` dan `Daftar 6 Gift Berurutan`.
- **Langkah berikutnya dan syarat lulus:** Muat ulang Dashboard (`Ctrl+F5`) pada Mode Gelap & Terang untuk peninjauan visual akhir oleh pemilik; atau panggil `/session-end` untuk menutup sesi kerja hari ini.

## Serah Terima 2027-01-02 — AI MC-QA V2 (`PP08-08-V2`): Mode Respon AI, Rentang 2–10 Menit / 1–5 Jawaban, Kurasi On-Demand & Database Cadangan SQLite (`mc_qa_cache`)

- **Selesai:**
  - **Database Cadangan Jawaban SQLite (`apps/server/mc-qa-cache.ts`, `173` baris):** tabel `mc_qa_cache` per `game_id` dengan tokenisasi stopword Indonesia, pencocokan *Jaccard similarity* `>= 0,65`, rem anti-ulang LRU `15` menit, sanitasi anti-`@username` spesifik, statistik `entries` & `totalHits`, serta endpoint bertoken `POST /api/panjat/mc-qa/cache/clear`. Didaftarkan di `packaging/stage.ts`.
  - **Mode Respon AI & Rentang Fleksibel (`apps/server/mc-qa-core.ts`, `359` baris):** default `selectionMode = 'balanced'` (*Santai & Hiburan* — acuan `Knowledge Source` untuk aturan/jadwal + boleh menanggapi obrolan santai/curhat lucu secara FYP-Safe), opsi `questions_only` & `engagement`, default `cacheEnabled = true`, rentang `cycleIntervalSec = 120–600` (`2–10` menit), dan `maxRepliesPerCycle = 1–5`.
  - **Integrasi Cache & Kurasi On-Demand (`mc-qa-orchestrator.ts` `410` baris, `mc-qa-routes.ts` `218` baris):** orkestrator mencocokkan batch terhadap `mc_qa_cache` lebih dulu (`0` request Gemini saat *cache hit*, termasuk fallback saat Sidecar offline / `OPEN`) dan menabung hasil valid Gemini ke cache. Saat `break-qa` mulai dengan `readyClipCount === 0` namun `bufferCount > 0` atau `idleBanterEnabled = true`, backend langsung menjalankan kurasi *on-demand* lalu memutar klipnya di sesi istirahat yang sama. `apps/server/index.ts` tetap **`996` baris** (`< 1.000`).
  - **Dashboard (`apps/dashboard/games/panjat-pinang/mc-qa-panel.tsx`, `198` baris):** dropdown **Mode Respon AI**, input **Topik Terlarang**, input **Waktu pengumpulan (2–10 menit)**, input **Maksimal pertanyaan (1–5)**, toggle **Database Cadangan**, status **`Cache: X jawaban (hemat AI Yx)`**, dan tombol **Kosongkan Cache** via `<DashboardConfirmDialog />`.
- **ID terkait:** `PP08-08-V2` ([SRS 08](srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md)).
- **Pemeriksaan:** `npm run check`, `npm run build`, `NODE_OPTIONS=--use-system-ca npm test` (**766/766**, 0 gagal, 0 skip), dan `npm run audit:interactions -- panjat-pinang --json` (**16/16**, `ppPageErrors=0`, `diff=99.43%`, `fypSafe=true`).
- **Langkah berikutnya dan syarat lulus:** Restart `node apps/server/cli.ts open`, uji Simulator Panjat Pinang dengan 2–3 komentar santai/curhat (*"kapan yaa aku nikah"*, *"cara main gimana?"*) + 2 peserta selesai; lulus bila kurasi on-demand langsung menjawab saat `break-qa`, jawaban tersimpan di `Cache: X jawaban`, dan pertanyaan serupa berikutnya dijawab lokal tanpa memanggil Gemini Sidecar.

## Serah Terima 2027-01-02 — Penyeragaman Folder Renderer `apps/renderer-<gameId>/` & Standar Game Baru (`S28`)

- **Selesai:** Menyeragamkan nama folder renderer 3D agar cocok 1:1 dengan `gameId` (`apps/renderer` → `apps/renderer-warung-bakso`, `apps/renderer-panjat` → `apps/renderer-panjat-pinang` via `git mv`), memperbarui `scripts/build.mjs`, 2 workspace Dashboard, 46 berkas unit test, 28 dokumen SRS/blueprint aktif, serta menetapkan konvensi permanen `apps/renderer-<gameId>/` di [SRS 10](srs/10-standar-game-baru-anti-static.md#4-standar-penamaan-folder--berkas-berbasis-gameid) dan [AGENTS.md](../AGENTS.md). Output `dist/game.html` & `dist/game-panjat-pinang.html`, server, dan installer tetap 100% kompatibel tanpa breaking change.
- **ID terkait:** `S28` (`SRS 10`).
- **Pemeriksaan:** `npm run check`, `npm run build`, `NODE_OPTIONS=--use-system-ca npm test` (**763/763**, 0 gagal, 0 skip), dan `npm run audit:interactions -- --json` (kedua game lulus penuh, `wbPageErrors=0`, `ppPageErrors=0`, Anti-Static Gate `diff=99.38% fypSafe=true`).
- **Langkah berikutnya dan syarat lulus:** Lanjutkan UAT LIVE Panjat Pinang atau build kandidat installer (`npm run build:setup` / `npm run build:setupdev`); lulus bila build & smoke test berjalan bersih dengan struktur folder baru.

## Serah Terima 2027-01-02 — 5 Perbaikan Audit LIVE Nyata Panjat Pinang (`PP-PHYSICS-OIL35`, `PP08-02`, `PP08-08`, `S31-01`, `S31-02`)

- **Selesai:**
  - **1. Fisika Oli 4-Zona & Grace Period Awal (`PP-PHYSICS-OIL35`):** `games/panjat-pinang/physics.ts` memperhalus `oilSlipRatePerSec()` (`<=30%: 0,12`, `31–55%: 0,16`, `56–75%: 0,24`, `>75%: 0,38 m/dtk`) dan menambahkan `effectiveOilSlipPerSec()` dengan `TURN_START_GRACE_SEC = 4` detik (`0,04 m/dtk`) agar pemanjat pada fase Sore (`oli 35%`) tidak langsung jatuh dalam 6–7 detik.
  - **2. Konfirmasi Kehadiran `HADIR` Fleksibel (`PP08-02`):** `games/panjat-pinang/session-control.ts` mengekspor `isPanjatPresenceConfirmation()` agar `called.userId` dapat mengonfirmasi dengan balasan natural (`hadir kak`, `hadirrr`, `siap`, `gas`, `gaskeun`, `oke`, `ok`, `1`, dll.) sambil tetap menolak kata pembatalan (`keluar`/`batal`/`skip`) dan akun lain.
  - **3. Modularisasi `play.ts` (`S31-01`) + Mode Sapaan `JOIN` & Bank SQLite (`S31-02`):** mengekstrak `games/panjat-pinang/play-social.ts` (`232` baris) & `mergePanjatLiveRules` di `preset.ts` sehingga `games/panjat-pinang/play.ts` turun dari `1.071` menjadi **`961` baris** (`< 1.000`); memperluas bank SQLite `JOIN_NEW` (`12` kalimat) & `JOIN_RETURNING` (`12` kalimat) lintas 3 gaya MC di `dialogue-store.ts`; mengaktifkan handler `JOIN` dengan default **`joinEnabled: true` (ON)**, `joinCooldownSec: 20`, TTS prioritas rendah di `apps/server/tts-panjat.ts`, dan sakelar **`Sambut penonton masuk (JOIN)`** di `panjat-sanjung-panel.tsx`.
  - **4. Pemicu Otomatis `break-qa` Saat Klip AI Siap (`PP08-08`):** menambahkan `triggerReadyQaBreak()` di `session-control.ts`, `hostAction('pp-trigger-ready-qa')` di `play.ts`, dan bridge di `mc-qa-routes.ts` / `apps/server/index.ts` (tetap **`996` baris** `< 1.000`) sehingga klip Q&A yang siap otomatis diputar saat transisi `HANDOVER` / `autoDemo` tanpa menunggu 3 giliran peserta nyata.
  - **5. Mode Hiburan AI Saat Sepi (`idleBanterEnabled`):** `mc-qa-core.ts`, `mc-qa-orchestrator.ts`, `mc-qa-panel.tsx`, dan `apps/renderer-panjat/index.ts` mendukung monolog hiburan 1-shot saat `0` komentar valid (rotasi 4 tema + anti-ulang 5 topik + guard FYP-Safe `<= 180` karakter + 1 klip TTS + label topik jujur tanpa `@username` palsu).
- **ID terkait:** `PP-PHYSICS-OIL35`, `PP08-02`, `PP08-08`, `S31-01`, `S31-02`.
- **File utama:** `games/panjat-pinang/{physics.ts,session-control.ts,play-social.ts,play.ts,preset.ts,dialogue-store.ts}`, `packages/client/panjat-pinang.ts`, `apps/server/{tts-panjat.ts,mc-qa-core.ts,mc-qa-orchestrator.ts,mc-qa-routes.ts,index.ts}`, `apps/dashboard/{components/panjat-sanjung-panel.tsx,games/panjat-pinang/mc-qa-panel.tsx}`, `apps/renderer-panjat/index.ts`, `packaging/stage.ts`, `tests/{panjat-physics.test.ts,panjat-session-control.test.ts,panjat-join-greeting.test.ts,panjat-mc-qa.test.ts}`.
- **Pemeriksaan:** Tes TDD terarah lulus **45/45**; `npm run check`, `npm run build`, `NODE_OPTIONS=--use-system-ca npm test` lulus **763/763** (0 gagal, 0 skip); dan `npm run audit:interactions -- panjat-pinang --json` lulus **16/16** (`ppPageErrors=0`, `diff=99.39%`, `fypSafe=true`).
- **Batasan:** Verifikasi otomatis memakai mock sidecar/TTS lokal; UAT LIVE TikFinity nyata diperlukan untuk mengonfirmasi ritme jatuh di `oli 35%`, sapaan `JOIN` masuk, konfirmasi `HADIR` fleksibel, dan pemutaran otomatis `break-qa` / Hiburan AI.
- **Langkah berikutnya dan syarat lulus:** Jalankan sesi LIVE singkat Panjat Pinang (atau `npm run build:setup` / `npm run build:setupdev`); lulus bila penonton masuk disambut MC, peserta `oli 35%` bertahan `> 10` detik, `hadir kak`/`siap` diterima, dan klip AI Q&A / Hiburan Sepi otomatis tayang saat jeda.

## Serah Terima 2027-01-02 — Pencatatan SRS 13 Perbandingan & Paritas Multi-Game (`S31`)

- **Selesai:** Menyusun dan mendaftarkan dokumen perbandingan mendalam 8 dimensi antara `warung-bakso` (`v5.0.0-beta.12`) dan `panjat-pinang` (`v3.3.0`), peta celah paritas (`S31-01` s.d. `S31-08`, termasuk mode sapaan `JOIN` Panjat Pinang, ekspansi AI Q&A Warung Bakso, `Other Chat Reply`, kontrol volume SFX/Ambience, dan audit kesehatan kode batas `1.000` baris) ke [SRS 13](srs/13-perbandingan-dan-paritas-multi-game.md), menautkannya di indeks [SRS.md](SRS.md), serta mencatat backlog pelacakan di [TODO.md](TODO.md). Belum ada perubahan kode runtime pada serah terima ini.
- **ID terkait:** `S31` (`S31-01` s.d. `S31-08`).
- **File utama:** `docs/srs/13-perbandingan-dan-paritas-multi-game.md`, `docs/SRS.md`, `docs/TODO.md`, `docs/STATUS.md`.
- **Pemeriksaan:** Review diff dokumentasi, verifikasi tautan Markdown, dan `git diff --check` lulus.
- **Langkah berikutnya dan syarat lulus:** Mulai dari `S31-01` (modularisasi `games/panjat-pinang/play.ts` dari `1.071` menjadi `< 900` baris) lalu lanjut `S31-02` (aktifkan mode sapaan `JOIN_NEW`/`JOIN_RETURNING` + sakelar Dashboard Panjat Pinang); lulus bila tes perilaku & `audit:interactions panjat-pinang` lulus 100% tanpa regresi.

## Serah Terima 2027-01-02 — Kesiapan LIVE Tanya Jawab MC (Kartu Q&A 2-Baris, Equalizer Bicara, Auto-Lanjut, & Auto-Heal)

- **Selesai:**
  - **Tahap 1 (Kartu Q&A 2-baris & animasi bicara MC):** `apps/renderer-panjat/tts.ts`, `index.ts`, dan `style.css` kini memisahkan komentar penonton (`💬 @username · Pertanyaan i/N` + teks pertanyaan) dan jawaban MC (`🎙️ MC` + equalizer 4-bar animasi `.pp-qa-eq` + teks jawaban) ke kartu `.pp-qa-card` zona aman `9:16` yang menyala saat audio mulai (`onplaying`/`onstart`) dan berhenti saat selesai/gagal/batal.
  - **Tahap 2 (Peringatan LIVE, fallback TTS `browser`, & auto-lanjut `break-qa`):** `McQaPanel` menampilkan peringatan jelas bila `Dry-Run = ON`, `TTS = OFF`, atau mode istirahat bukan `mc-qa`; `mc-qa-routes.ts` mendukung pengiriman klip Q&A untuk engine `browser` SpeechSynthesis maupun neural MP3, serta auto-lanjut antrean aman setelah estimasi durasi baca klip selesai (atau 4 detik jika 0 klip) agar `break-qa` tidak diam menunggu sisa 60 detik.
  - **Tahap 3 (Auto-Roll 3 Jam & Reactive Auto-Heal `502`):** `mc-qa-orchestrator.ts` memicu 1x headless sync otomatis saat sidecar membalas `502 UNAUTHENTICATED`/`NO_ACTIVE_SESSIONS` dengan cooldown anti-thrashing `20` menit; `gemini-setup-routes.ts` menjalankan auto-roll cookie tiap `3` jam saat sidecar aktif dan dibersihkan di `onClose`. `apps/server/index.ts` tetap `996` baris (`< 1.000`).
- **ID terkait:** `PP08-08` ([SRS 08](srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md)).
- **Pemeriksaan:** `npm run check`, `npm run build`, `NODE_OPTIONS=--use-system-ca npm test` (**758/758**, 0 gagal, 0 skip), dan `npm run audit:interactions -- panjat-pinang --json` (**16/16**, `ppPageErrors=0`, `diff=99.38%`, `fypSafe=true`) lulus.
- **Batasan:** Pengujian otomatis memakai mock audio/sidecar; UAT visual kartu `.pp-qa-card` di layar 9:16 LIVE Studio dan suara TTS nyata tetap memerlukan uji perangkat pemilik.
- **Langkah berikutnya dan syarat lulus:** Jalankan UAT LIVE Panjat Pinang dengan Sidecar Aktif, Dry-Run OFF, TTS ON, dan Mode Istirahat = `Tanya Jawab MC`; lulus bila kartu Q&A 2-baris tampil jelas tanpa overlap, equalizer bergerak sesuai suara MC, dan antrean otomatis lanjut setelah klip terakhir selesai.

## Serah Terima 2027-01-02 — Lifecycle 1-Klik Local Sidecar & Perbaikan Login Chrome Asli

- **Selesai:**
  - Menambahkan [gemini-sidecar-lifecycle.ts](file:///d:/liveplay-engine/liveplay-engine/apps/server/gemini-sidecar-lifecycle.ts), rute `POST /api/gemini-setup/sidecar/start` & `/stop` di `apps/server/gemini-setup-routes.ts`, hook `onClose` di `apps/server/index.ts` (tetap 996 baris `< 1.000`), serta tombol **Nyalakan Sidecar** / **Hentikan Sidecar** di `apps/dashboard/gemini-setup-card.tsx` — operator cukup 1 klik dari Dashboard tanpa membuka terminal kedua, dan proses Python otomatis berhenti bersih saat LivePlay ditutup.
  - Memperbaiki `extract-gemini-cookies.mjs` untuk meluncurkan **Google Chrome asli** lewat CDP tanpa `--enable-automation` dan membiarkan jendela tetap terbuka sampai ditutup mandiri oleh user; memperbaiki `gemini_session_manager.py` (injeksi full cookies ke `curl_cffi.requests.cookies.Cookies`, `auto_refresh=False`); serta membedakan badge **`Cookies: Tersimpan`** di Dashboard saat Sidecar offline.
- **Bukti Live UAT Gemini Web:** Cookie lokal `profile_prof_01.txt` terinisialisasi dalam **`2.595 ms`** (`active: 1`) dan 1-shot kurasi 5 komentar → 3 pertanyaan valid merespons dalam **`4.343 ms`** (`wallMs: 4.349 ms`).
- **Pemeriksaan:** `9/9` tes terarah (`gemini-dashboard-ui`, `packaging`), `4/4` Pytest sidecar, `npm run check`, dan `npm run build` lulus.
- **Langkah berikutnya dan syarat lulus:** Restart `node apps/server/cli.ts open`, buka Pengaturan Aplikasi, klik **Nyalakan Sidecar** (1 klik) dan pastikan badge berubah menjadi **Sidecar Aktif** + **Cookies: Aktif**, lalu uji **Kurasi Sekarang** di Sesi Istirahat Panjat Pinang.

## Serah Terima 2027-01-02 — Menu Setup AI & Profil Chrome Gemini di Dashboard (`S30-03` / `PP08-08`)

- **Selesai:** Mengimplementasikan kartu global **AI & Profil Chrome Gemini (Local Sidecar)** di tab Pengaturan Aplikasi sesuai [plan-dashboard-gemini-sidecar-ui.md](plans/plan-dashboard-gemini-sidecar-ui.md):
  - `apps/dashboard/gemini-cookie-status.ts`: logika 4-mode anti-false-alarm (`active`, `syncing`, `cookie_expired_sync_only`, `login_required`) dan cooldown polling cerdas (`300 dtk` aktif / `25 dtk` non-aktif).
  - `apps/dashboard/gemini-setup-card.tsx` & `apps/dashboard/app-settings.tsx`: status sidecar, daftar profil Chrome, form tambah profil, tombol **Buka Chrome Login (`--headed`)**, **Sync Semua (Headless)**, **Cek Ulang**, dan konfirmasi hapus via `<DashboardConfirmDialog />`; gaya badge WCAG Terang/Gelap di `apps/dashboard/theme.css`.
  - `apps/server/gemini-setup-routes.ts`: rute POST bertoken operator & anti-tunnel (`/api/gemini-setup/status`, `/profile/add`, `/profile/delete`, `/profile/login`, `/sync`), validasi ketat `profileId` `^[a-z0-9_-]{2,24}$`, single-flight lock, `execFile` tanpa shell, dan tanpa membocorkan isi cookie. `apps/server/index.ts` tetap 996 baris (`< 1.000`).
- **ID terkait:** `PP08-08`, `P27`, `S30-03`.
- **File utama:** `apps/dashboard/gemini-cookie-status.ts`, `apps/dashboard/gemini-setup-card.tsx`, `apps/dashboard/app-settings.tsx`, `apps/dashboard/index.tsx`, `apps/dashboard/theme.css`, `apps/server/gemini-setup-routes.ts`, `apps/server/index.ts`, `packaging/stage.ts`, `tests/gemini-dashboard-ui.test.ts`, `docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md`, `docs/TODO.md`, `docs/STATUS.md`.
- **Pemeriksaan:** Tes TDD gagal sebelum implementasi lalu lulus **29/29** (`gemini-dashboard-ui`, `dashboard-theme`, `dashboard-multigame`, `packaging`); `npm run check`, `npm run build`, dan `NODE_OPTIONS=--use-system-ca npm test` lulus **755/755** (0 gagal, 0 skip).
- **Batasan:** Pengujian otomatis memakai direktori temp tanpa membuka Chrome nyata; UAT login `--headed` dan kurasi live ke Gemini Web dijalankan terpisah pada perangkat pemilik.
- **Langkah berikutnya dan syarat lulus:** Uji live end-to-end dengan cookie Gemini lokal di `%LOCALAPPDATA%\.liveplay\gemini-sidecar\cookies\` untuk memverifikasi health sidecar, kurasi komentar acak, dan latensi respons aktual.

## Serah Terima 2027-01-02 — Implementasi Local Gemini WebAPI Sidecar (`127.0.0.1:4981`) & Cookie Harvester

- **Selesai:** Mengimplementasikan layanan lokal 100% terisolasi di `services/gemini-sidecar/` sesuai [plan-local-gemini-sidecar.md](plans/plan-local-gemini-sidecar.md) (ATM dari `D:\INTISARI_SHORTMOVIE`):
  - `services/gemini-sidecar/cookie_parser.py`, `gemini_session_manager.py`, `local_server.py`, `requirements.txt`, `README.md`: FastAPI loopback-only (`127.0.0.1:4981`) dengan `/v1/health`, `/v1/cookies/reload`, dan `/v1/chat/completions`; 1 `GeminiClient` persisten per akun terdeduplikasi (`sha256`), `asyncio.Lock` per akun, folder watcher 3 detik (debounce 0,75 detik), *atomic reload*, dan *round-robin failover*.
  - `services/gemini-sidecar/cookie-harvester/extract-gemini-cookies.mjs` (+ `.d.mts`) & `sync-gemini-cookies.mjs`: Playwright Chromium persistent context sekuensial (`concurrency = 1`), filter ketat `KEEP_COOKIE_NAMES` (buang `__Host-*`/`COMPASS`/domain asing/expired), cek DOM auth (`hasAccountChip && !hasSignInBtn`), dan penulisan atomik Netscape 7-kolom ke `%LOCALAPPDATA%\.liveplay\gemini-sidecar\cookies\`.
  - `package.json`: skrip `sidecar:start`, `sidecar:sync`, `sidecar:login`; `.gitignore`: abaikan `.venv/`, `__pycache__/`, `.pytest_cache/`, `*.pyc`.
- **ID terkait:** `PP08-08` ([SRS 08](srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md)).
- **File utama:** `services/gemini-sidecar/{cookie_parser.py,gemini_session_manager.py,local_server.py,requirements.txt,README.md}`, `services/gemini-sidecar/cookie-harvester/{extract-gemini-cookies.mjs,extract-gemini-cookies.d.mts,sync-gemini-cookies.mjs}`, `services/gemini-sidecar/tests/test_sidecar.py`, `tests/gemini-cookie-harvester.test.ts`, `package.json`, `.gitignore`, `docs/TODO.md`, `docs/STATUS.md`.
- **Pemeriksaan:** `python -m pytest services/gemini-sidecar/tests/test_sidecar.py -v` lulus **4/4** (`0,31 dtk`, 100% mock); `node --test tests/gemini-cookie-harvester.test.ts tests/packaging.test.ts tests/installer-config.test.ts` lulus **18/18**; `npm run check`, `npm run build`, dan `NODE_OPTIONS=--use-system-ca npm test` lulus **752/752** (0 gagal, 0 skip). Tidak ada file sidecar yang masuk `packaging/stage.ts` atau Setup publik.
- **Batasan:** Pengujian memakai mock penuh (tanpa login Google atau pemanggilan Gemini WebAPI nyata). UAT nyata memerlukan login profil `--headed` dan `pip install -r services/gemini-sidecar/requirements.txt` pada mesin operator.
- **Langkah berikutnya dan syarat lulus:** Pemilik menjalankan `npm run sidecar:login -- --profile prof_01`, lalu `npm run sidecar:start`, lalu klik **Cek Sidecar** & **Kurasi Sekarang** (`Dry-Run`) di Dashboard Panjat Pinang; atau lanjutkan eksekusi [plan-dashboard-gemini-sidecar-ui.md](plans/plan-dashboard-gemini-sidecar-ui.md) agar login & sync bisa dikontrol langsung dari Dashboard.

## Serah Terima 2027-01-02 — Pencatatan backlog lanjutan AI Sidecar & Multi-Game

- **Selesai:** Mengarsipkan dua dokumen plan detail ([plan-local-gemini-sidecar.md](plans/plan-local-gemini-sidecar.md) dan [plan-dashboard-gemini-sidecar-ui.md](plans/plan-dashboard-gemini-sidecar-ui.md)) serta mencatat seluruh item lanjutan (implementasi Sidecar + Harvester, menu Dashboard 4-mode & Chrome Login, Lifecycle 1-klik, Fallback Gemini API Key DPAPI untuk Setup publik, dan Ekspansi Q&A Warung Bakso) beserta syarat lulusnya ke `docs/TODO.md`. Belum ada perubahan kode runtime pada serah terima ini.
- **ID terkait:** `PP08-08`, `P27`, `S30-03`.
- **File utama:** `docs/plans/plan-local-gemini-sidecar.md`, `docs/plans/plan-dashboard-gemini-sidecar-ui.md`, `docs/TODO.md`, `docs/STATUS.md`.
- **Pemeriksaan:** Review diff dokumentasi, verifikasi tautan Markdown, dan `git diff --check` lulus.
- **Langkah berikutnya dan syarat lulus:** Mulai eksekusi `plan-local-gemini-sidecar.md` (Fase 1–5) lalu lanjut ke `plan-dashboard-gemini-sidecar-ui.md`; lulus bila seluruh unit test Python/Node mock lulus 100%, tidak ada cookie/kredensial di repo atau Setup publik, dan gerbang penuh LivePlay tetap hijau.

## Serah Terima 2027-01-02 — Mode Tanya Jawab MC berbantuan AI Panjat Pinang (Local Sidecar `PP08-08`)

- **Selesai:** Mengimplementasikan mode **Tanya Jawab MC** (`sessionBreak.mode = 'mc-qa'`, fase `'break-qa'`) pada Panjat Pinang berbasis blueprint **Local Gemini WebAPI Sidecar** (`http://127.0.0.1:4981/v1/chat/completions`, loopback-only):
  - `apps/server/mc-qa-core.ts`: validasi konfigurasi loopback-only, buffer komentar dengan pre-filter (spam, emoji-only, URL, `blockedWords`, *per-user cooldown*, deduplikasi `userId`, filter perintah game `PINANG`/`HADIR`/`KELUAR`/`NAIK`/`LICIN`/`KAPUR`), prompt builder 1-shot dengan `<APPROVED_KNOWLEDGE_SOURCE>` dan delimiter anti-injection, *Response Guard* 6 langkah (strip `<FollowUp/>`/fence, verifikasi `selected_id` asli, `confidence >= minConfidence`, sanitasi output), serta *Circuit Breaker* (`CLOSED`/`OPEN`/`HALF-OPEN` + kuota per jam).
  - `apps/server/mc-qa-orchestrator.ts` & `apps/server/mc-qa-routes.ts`: orkestrator siklus 3 menit non-blocking, mode `dryRunMode` (default ON), sintesis klip TTS via `apps/server/tts-panjat.ts` (`synthesizeQaClip`), pembatalan klip lama saat ganti sesi/reset/LIVE tutup, dan rute POST bertoken operator + anti-tunnel (`/api/panjat/mc-qa`, `/config`, `/trigger`, `/health`) dengan persistensi SQLite (`panjat-pinang/mc-qa-v1`).
  - `games/panjat-pinang/session-control.ts`, `packages/client/panjat-pinang.ts`, `apps/renderer-panjat/tts.ts`, `apps/renderer-panjat/hud.ts`, `apps/dashboard/games/panjat-pinang/session-break-panel.tsx`, dan `mc-qa-panel.tsx`: dukungan fase `'break-qa'`, antrean 3 klip Q&A terikat `panjatScope`, tampilan pertanyaan + animasi bicara (`onSpeakingChange`), dan panel kontrol Dashboard live tanpa reset.
- **ID terkait:** `PP08-08` ([SRS 08](srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md)).
- **Peta dampak enam lapisan:** (1) `SessionControlConfig['mode']` menambah `'mc-qa'`, `PanjatState.sessionControl.phase` menambah `'break-qa'`, `TtsClip` menambah field opsional `qaQuestion`/`qaUsername`/`qaIndex`/`qaTotal`; (2) `apps/server/index.ts` bertambah 4 baris menjadi 994 baris (`< 1.000`), `packaging/stage.ts` menyertakan 3 modul baru; (3) `panjatScope` memakai format `${sessionId}:${id}:break-qa:0` yang sama dengan `syncScope` renderer; (4) Dashboard Panjat Pinang menambah opsi `'mc-qa'` & `<McQaPanel />`; (5) Warung Bakso tidak terdampak; (6) `tests/panjat-mc-qa.test.ts`, SRS 08, TODO, dan STATUS disinkronkan.
- **Pemeriksaan:** Tes TDD gagal sebelum implementasi lalu lulus **20/20** (`tests/panjat-mc-qa.test.ts`, `packaging.test.ts`, `panjat-session-control.test.ts`, `panjat-session-audio.test.ts`). `npm run check`, `npm run build`, `NODE_OPTIONS=--use-system-ca npm test` (**748/748**, 0 gagal, 0 skip), dan `npm run audit:interactions -- panjat-pinang --json` (**16/16**, `ppPageErrors=0`, `ppEvalAnonOk=true`, Anti-Static `diff=99.39% fypSafe=true`) lulus.
- **Batasan:** Pengujian memakai mock sidecar HTTP & mock TTS lokal; belum dilakukan UAT langsung dengan proses Python Local Gemini Sidecar (`127.0.0.1:4981`) dan audio LIVE nyata di perangkat operator.
- **Langkah berikutnya dan syarat lulus:** Jalankan Local Gemini Sidecar di `http://127.0.0.1:4981`, klik **Cek Sidecar** lalu uji `Dry-Run` dan `Kurasi Sekarang` pada Dashboard Panjat Pinang; lulus bila 1–3 pertanyaan valid terkurasi, klip TTS diputar berurutan saat `BREAK` tanpa tumpang tindih, dan klip lama tidak bocor ke giliran berikutnya.

## Serah Terima 2027-01-02 — Varian installer internal `npm run build:setupdev` & folder rilis ringkas

- **Selesai:** Menambahkan perintah `npm run build:setupdev` (`node packaging/release-folder.mjs --setup --dev`) untuk membangun installer internal `LivePlay-Setup-Dev-vX.X.X.exe` di folder ringkas `releases/SetupDev-vX.X.X_YYYYMMDD-HHmm/` (4 berkas arsip: `.exe`, `SETUP-SHA256.txt`, `RELEASE-MANIFEST.json`, `VERSI.txt`). Varian ini memakai bundle `runtime/server.mjs` dan `bin/` yang sama dengan `npm run build:setup` publik, lalu menambahkan `dev/Start LivePlay.cmd`, `dev/Start LivePlay (Admin).cmd`, serta shortcut Start Menu **LivePlay Dev (Terminal)** (aktif hanya saat `LIVEPLAY_DEV_MODE=1`). `Start LivePlay.cmd` dan `Start LivePlay (Admin).cmd` kini mendukung dijalankan dari `dev/` menuju `..\runtime\server.mjs` maupun dari root build portable. `npm run build:setup` publik tetap bersih 23 berkas tanpa `.cmd` di `releases/Setup-vX.X.X_YYYYMMDD-HHmm/`.
- **ID terkait:** `P27`, `S30-01`.
- **File utama:** `package.json`, `packaging/installer-config.ts`, `packaging/release-meta.ts`, `packaging/release-folder.mjs`, `packaging/windows/LivePlay.iss`, `packaging/Start LivePlay.cmd`, `packaging/Start LivePlay (Admin).cmd`, `tests/installer-config.test.ts`, `tests/release-folder.test.ts`, `docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md`, `docs/STATUS.md`.
- **Pemeriksaan:** Tes TDD gagal 5/16 sebelum implementasi lalu lulus **21/21** sesudahnya. `npm run build:setupdev` lulus penuh (`55 dtk`): `pnpm check`, `pnpm build`, suite unit test penuh (`--use-system-ca`), `esbuild` bundle `runtime/server.mjs`, `LivePlay.Operator.exe --smoke`, `runBundledServerSmoke`, dan compile Inno Setup 6.7.3 (`LivePlay-Setup-Dev-v0.9.0-beta.7.43.exe`, SHA-256 `b45fe415755afa4e3f5884f638a2c1891d23897aee62189cb4386bfdf6ee379e`).
- **Batasan:** Build/smoke otomatis tidak menggantikan UAT clean install di Windows target (verifikasi shortcut **LivePlay Dev (Terminal)** dan `dev/Start LivePlay.cmd` pada mesin terpasang).
- **Langkah berikutnya dan syarat lulus:** UAT instalasi `LivePlay-Setup-v0.9.0-beta.7.43.exe` (publik) dan/atau `LivePlay-Setup-Dev-v0.9.0-beta.7.43.exe` (dev); lulus bila shortcut sesuai varian, Operator WebView2 berjalan normal, dan mode terminal Dev terbuka serta menerima perintah CLI.

## Serah Terima 2027-01-02 — Setup publik ultra-bersih (`server.mjs` bundle + `bin/` probing)

- **Selesai:** Menerapkan bundling server dengan `esbuild` (`packaging/bundle-server.mjs`) menjadi satu berkas minified `runtime/server.mjs` (`1,31 MB`) khusus build Setup publik (`npm run build:setup`), mengekstrak helper resolusi path lintas mode (`apps/server/runtime-paths.ts`) agar `apps/server/cli.ts` dan `apps/server/index.ts` berjalan identik di mode source maupun bundle, menempatkan DLL managed WebView2 di `bin/` melalui `packaging/windows/launcher/App.config` (`<probing privatePath="bin" />`), memindahkan lisensi open-source (`NODE-LICENSE.txt`, `MKCERT-LICENSE.txt`) ke `runtime/licenses/`, serta menghapus `dev/` (`.cmd` + shortcut *LivePlay Dev (Terminal)*), `docs/` internal (`MANUAL_TESTING.md`, `README.txt`, `VERSI.txt`, `RELEASE-MANIFEST.json`), `node_modules/`, dan `.ts` mentah dari `{app}` Setup publik. Build portable internal (`npm run build:release`) tetap menyediakan skrip `.cmd` dan dokumen dev.
- **ID terkait:** `P27`, `S30-01`, `S30-02`.
- **Peta dampak enam lapisan:** (1) tidak ada perubahan SDK, kontrak API, atau skema SQLite; (2) `apps/server/runtime-paths.ts` ditambahkan dan dipakai di `cli.ts`/`index.ts` (`index.ts` menyusut menjadi 990 baris); `packaging/bundle-server.mjs`, `packaging/release-folder.mjs`, `packaging/stage.ts`, `packaging/windows/LivePlay.iss`, `packaging/windows/launcher/App.config`, dan `Program.cs` diperbarui; (3) resolusi `dist/`, `assets/ambience/`, `tools/mkcert.exe`, dan versi tetap konsisten di mode source dan bundle; (4) Dashboard & pratinjau 9:16 tidak berubah; (5) kedua game (`warung-bakso`, `panjat-pinang`) diverifikasi lewat `runBundledServerSmoke` dan unit test; (6) tes TDD `tests/packaging.test.ts` & `tests/installer-config.test.ts`, SRS 12, TODO, dan STATUS disinkronkan.
- **Metrik akhir terukur (dibandingkan baseline `beta.7.41`):**
  - Payload terpasang (`{app}`): `139,31 MB` (`4.277` berkas) → **`95,85 MB` (`23` berkas)** — turun **-43,46 MB (-31,2%)** dan **-4.254 berkas (-99,5%)**.
  - `runtime/server.mjs`: **`1,31 MB`** (menggantikan `apps/`, `games/`, `packages/`, dan `node_modules/`).
  - Setup `.exe`: `34,00 MB` → **`29,05 MB`** (turun **-4,95 MB / -14,6%**). SHA-256: `d97e0efc01ced07389a50a17b4d3c989d53b15e13a6561bbb2a12f3a01557fbe`.
- **File utama:** `apps/server/runtime-paths.ts`, `apps/server/cli.ts`, `apps/server/index.ts`, `packaging/bundle-server.mjs`, `packaging/release-folder.mjs`, `packaging/stage.ts`, `packaging/windows/LivePlay.iss`, `packaging/windows/launcher/App.config`, `packaging/windows/launcher/Program.cs`, `tests/packaging.test.ts`, `tests/installer-config.test.ts`, `docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md`, `docs/TODO.md`, `docs/STATUS.md`.
- **Pemeriksaan:** Tes TDD gagal 3/10 sebelum implementasi lalu lulus **14/14** setelah perubahan. `npm run build:setup` lulus penuh: `pnpm check`, `pnpm build`, `pnpm test` (**740/740**, 0 gagal, 0 skip dengan `--use-system-ca`), `esbuild` bundle `runtime/server.mjs`, build `.NET` Release + `LivePlay.Operator.exe --smoke` (memverifikasi `bin/` probing, `runtime/server.mjs`, WebView2 Dashboard, dan shutdown named pipe), `runBundledServerSmoke` (`/health`, `/api/operator`, audio, web bundles, `/favicon.ico`), serta compile Inno Setup 6.7.3. Bundling adalah pengemasan distribusi, bukan klaim enkripsi kode anti-modifikasi.
- **Batasan:** Build dan smoke otomatis tidak menggantikan UAT clean install/upgrade/uninstall pada perangkat Windows target (akun standar & admin, konflik port 3210, dan trust HTTPS CEF LIVE Studio).
- **Langkah berikutnya dan syarat lulus:** Pemilik menjalankan UAT clean install `LivePlay-Setup-v0.9.0-beta.7.43.exe` di Windows x64; lulus bila `{app}` hanya berisi `LivePlay.Operator.exe`, `.config`, `WebView2Loader.dll`, `bin/`, `runtime/`, dan uninstaller Inno Setup (23 berkas payload), LivePlay membuka Dashboard WebView2 tanpa error, setup HTTPS `mkcert` berhasil, dan `%LOCALAPPDATA%\.liveplay` utuh saat upgrade/uninstall.

## Serah Terima 2027-01-02 — Audit payload & perapian struktur folder instalasi Windows

- **Selesai:** Mengaudit ukuran dan dependensi runtime paket Windows x64, memindahkan paket frontend build-only (`three`, `react`, `react-dom`) dari `dependencies` ke `devDependencies` (karena sudah dibundel di `dist/`), mengelompokkan seluruh file internal engine (`node.exe`, `package.json`, `apps/`, `assets/`, `dist/`, `games/`, `node_modules/`, `packages/`, `scripts/`, dan `tools/` untuk `mkcert`) ke subfolder `runtime/` serta `MANUAL_TESTING.md`/`NODE-LICENSE.txt` ke `docs/`, dan memindahkan `WebView2Bootstrapper.exe` di Inno Setup ke `{tmp}` dengan `deleteafterinstall` agar tidak tertinggal di `{app}`. Launcher `LivePlay.Operator.exe` serta skrip `.cmd` (`Start LivePlay.cmd`, `Start LivePlay (Admin).cmd`, `Cek LivePlay.cmd`) diperbarui untuk menjalankan `runtime\node.exe` dengan fallback aman.
- **ID terkait:** `P27`, `S30-01`, `S30-02`.
- **Peta dampak enam lapisan:** (1) tidak ada perubahan SDK, kontrak API, atau skema SQLite; (2) `package.json`, `pnpm-lock.yaml`, `packaging/release-folder.mjs`, `packaging/windows/LivePlay.iss`, `packaging/windows/launcher/Program.cs`, dan skrip `.cmd` diperbarui; (3) `apps/server/cli.ts` dan `apps/server/index.ts` tetap menyelesaikan `dist/`, `assets/`, `package.json`, dan `tools/mkcert.exe` relatif dari `runtime/` tanpa perubahan kode server; (4) Dashboard dan pratinjau 9:16 tidak berubah; (5) kedua game (`warung-bakso`, `panjat-pinang`) tetap lolos portable smoke dan unit test; (6) tes TDD `tests/packaging.test.ts` & `tests/installer-config.test.ts`, SRS 12, TODO, dan STATUS disinkronkan.
- **Metrik pengurangan terukur:**
  - Payload terpasang (`{app}`): `139,31 MB` (`4.277` berkas) → `111,27 MB` (`2.920` berkas), hemat **28,04 MB (-20,1%)** dan **1.357 berkas (-31,7%)**.
  - `node_modules` produksi: `42,09 MB` (`4.161` berkas) → `15,94 MB` (`2.805` berkas), hemat **26,15 MB (-62,1%)** dan **1.356 berkas (-32,6%)**.
  - Item di root `{app}`: `24` item → `13` item (entrypoint Operator + WebView2 DLL, 3 `.cmd`, `README.txt`, `VERSI.txt`, `RELEASE-MANIFEST.json`, `docs/`, `runtime/`).
  - Setup `.exe`: `34,00 MB` (`beta.7.41`) → `30,79 MB` (`beta.7.43`, hemat **3,21 MB / -9,4%**). SHA-256: `7954b312cc34c39b6e241242337c16876f2c86b1ca39215a4df666c55235f868`.
- **File utama:** `package.json`, `pnpm-lock.yaml`, `packaging/release-folder.mjs`, `packaging/windows/LivePlay.iss`, `packaging/windows/launcher/Program.cs`, `packaging/Start LivePlay.cmd`, `packaging/Start LivePlay (Admin).cmd`, `packaging/Cek LivePlay.cmd`, `tests/packaging.test.ts`, `tests/installer-config.test.ts`, `docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md`, `docs/TODO.md`, `docs/STATUS.md`.
- **Pemeriksaan:** Tes TDD gagal 2/13 sebelum implementasi lalu lulus 13/13 setelah perubahan. `npm run build:setup` lulus penuh: `pnpm check`, `pnpm build`, `pnpm test` (`739/739`, 0 gagal, 0 skip dengan `--use-system-ca`), build `.NET` Release + `LivePlay.Operator.exe --smoke` (WebView2 + `runtime\node.exe` + shutdown named pipe), portable smoke test (`runtime\node.exe`), dan compile Inno Setup 6.7.3. Tidak ada klaim enkripsi kode sebagai perlindungan; bundling server tetap tahap terpisah.
- **Batasan:** Build dan smoke otomatis tidak menggantikan UAT clean install/upgrade/uninstall pada perangkat Windows target (akun standar & admin, shortcut Operator/Dev, konflik port 3210, dan trust HTTPS CEF LIVE Studio).
- **Langkah berikutnya dan syarat lulus:** Pemilik menjalankan UAT clean install Setup `LivePlay-Setup-v0.9.0-beta.7.43.exe` di Windows x64; lulus bila folder `{app}` rapi dengan `runtime/` dan `docs/`, tanpa `WebView2Bootstrapper.exe` tertinggal, shortcut `LivePlay` dan `LivePlay Dev (Terminal)` berjalan normal, setup HTTPS `mkcert` berhasil, dan `%LOCALAPPDATA%\.liveplay` utuh saat upgrade/uninstall.

## Serah Terima 2027-01-02 — Antrean terlihat di luar frame Hero layanan

- **Selesai:** Saat shot penyajian Hero/Auto aktif, koki dan pelanggan target tetap menjadi fokus. Avatar pelanggan lain tidak lagi dihapus dari scene; hingga 10 slot antre dipindahkan sementara ke barisan kiri di luar frustum. Saat layanan berakhir, target gerak renderer mengembalikan mereka ke jalur antre normal. Urutan antre, fase pelanggan dan panel HUD tidak diubah.
- **ID terkait:** `P25`, `WB-SERVE-HANDOFF-CAM`.
- **Peta dampak enam lapisan:** (1) tidak mengubah tipe SDK atau kontrak API; (2) renderer Warung Bakso mengubah posisi dan visibilitas avatar saja; (3) snapshot/WebSocket tetap; (4) pratinjau 9:16/LIVE Studio memakai transform renderer yang sama dan HUD antre tetap; (5) Panjat Pinang tidak terdampak; (6) tes proyeksi kamera serta SRS 04/29, PRD, TODO dan STATUS diselaraskan.
- **Keputusan/dampak:** Barisan samping berada pada koordinat kiri `x=-10-index×1.15`; tes memproyeksikan sepuluh slot pada `prepare`, `pickup`, `handoff`, dan `follow` untuk tiga posisi target dan membuktikan semuanya di luar frame horizontal. Pelanggan tetap berada di scene dan bergerak kembali ketika shot selesai.
- **File utama:** `apps/renderer/index.ts`, `apps/renderer/layout.ts`, `apps/renderer/camera.ts`, `tests/warung-serving-camera.test.ts`, `docs/srs/warung-bakso/04-visual-3d-kamera-hud-dan-zona-aman.md`, `docs/srs/warung-bakso/29-jeda-penyajian-dan-ucapan-pesanan.md`, `docs/PRD.md`, `docs/TODO.md`.
- **Pemeriksaan:** Reproduksi TDD gagal pada aturan lama karena avatar antre non-target disembunyikan; sesudah perubahan tes kamera 11/11 lulus. `pnpm check`, `pnpm build`, `NODE_OPTIONS=--use-system-ca pnpm test` (737/737), `node --test tests/packaging.test.ts` (3/3), `pnpm audit:interactions warung-bakso --json`, `pnpm e2e`, dan `git diff --check` lulus.
- **Batasan:** Geometri diuji dengan kamera Three.js dan browser e2e umum; belum ada pemeriksaan visual manual pemilik saat antrean sungguhan/simulator berjalan.
- **Langkah berikutnya dan syarat lulus:** UAT Dashboard → Pratinjau 9:16 → Hero dengan minimal dua avatar antre dan satu layanan. Lulus bila koki/penerima fokus, avatar antre tetap terlihat saat kamera kembali ke Wide/Auto, tidak menumpuk di shot Hero, dan kartu HUD tetap akurat.

## Serah Terima 2027-01-02 — Hero layanan dan jeda NPC

- **Selesai:** Mode kamera Hero/close-up kini mengambil shot layanan sementara dan mengikuti Koki/pelanggan walau Auto-Cam OFF. Ketika shot Hero aktif, avatar pelanggan lain di fase antre disembunyikan tetapi kartu antrean HUD tetap tampil. Mode Iso/Orbit dan gift cinematic tetap berprioritas; sajian yang tertutup gift tidak dimainkan ulang.
- **Selesai:** `serveIntervalSec` hanya menahan sajian pelanggan reguler nyata. NPC bebas dari jeda reguler, tetap menunggu satu `servingShot` aktif selesai, dan handoff NPC tidak menggeser timestamp jeda pelanggan nyata. VIP tidak berubah.
- **ID terkait:** `P25`, `P26`, `WB-SERVE-HANDOFF-CAM`, `WB-SERVE-INTERVAL-TTS`.
- **Peta dampak 6 lapisan:** (1) tidak ada perubahan SDK/API/persistensi atau payload; (2) game Warung Bakso mengubah eligibility kamera dan interval layanan; (3) snapshot `servingShot`/transport tetap; (4) pratinjau renderer menyaring avatar antre hanya saat Hero layanan benar-benar aktif dan mempertahankan HUD antre; (5) hanya aturan game Warung Bakso berubah, Panjat Pinang tidak terdampak; (6) tes layanan/kamera, SRS 04/29, indeks SRS, PRD, versi, README, TODO dan STATUS disinkronkan.
- **File utama:** `apps/renderer/camera.ts`, `games/warung-bakso/play.ts`, `games/warung-bakso/serving-shot.ts`, `tests/warung-serving-camera.test.ts`, `tests/serve-interval.test.ts`, `tests/registry.test.ts`, SRS Warung Bakso 04/29, `docs/PRD.md`, `docs/SRS.md`, `docs/TODO.md`, `package.json`, dan `games/registry.ts`.
- **Verifikasi:** Tes target TDD gagal sebelum implementasi pada Hero manual dan bypass NPC, lalu lulus sesudah perubahan. `pnpm check`, `pnpm build`, tes penuh dengan `NODE_OPTIONS=--use-system-ca pnpm test` (736/736), tes renderer/interval/registry terarah (43/43), `tests/packaging.test.ts` (3/3), `pnpm e2e`, `pnpm audit:interactions warung-bakso --json` (exit 0), dan `git diff --check` lulus.
- **Batasan:** Simulator/unit test tidak menggantikan UAT visual 9:16 pada perangkat pemilik. Perubahan interval mengizinkan NPC mulai segera saat slot shot kosong; NPC tetap tidak dapat memotong prep/handoff sajian lain.
- **Langkah berikutnya dan syarat lulus:** UAT lokal dengan mode Hero, antrean beberapa karakter, satu NPC aktif, dan jeda reguler `20` detik. Lulus bila hanya target layanan masuk shot, HUD antre tetap terlihat, NPC tidak menunggu 20 detik setelah sajian pelanggan nyata, dan sajian pelanggan nyata berikutnya tetap menunggu berdasarkan timestamp pelanggan nyata terakhir.

## Serah Terima — Integrasi branch Warung/Panjat ke dev

- **Selesai:** `feature/warung-handoff-mangkuk-kamera-layanan-s08` digabungkan ke `dev` terbaru tanpa merge ke `main`. Hasil gabungan membawa prep layanan dan handoff Warung Bakso, perbaikan NPC/dialog, kamera warga saat BREAK Panjat Pinang, serta perubahan launcher/HTTPS/Dashboard dari `dev`.
- **Konflik dan keputusan:** Satu konflik teks di indeks SRS Warung Bakso diselesaikan dengan kontrak engine `0.9.0-beta.7.41` dari `dev` dan plugin Warung Bakso `5.0.0-beta.11` dari branch fitur. Tes named pipe launcher kini skip pada Linux karena fitur pipe hanya tersedia di Windows; validasi nama pipe yang salah tetap berjalan.
- **Pemeriksaan hasil gabungan:** `pnpm check`, `pnpm build`, `pnpm test` (723 lulus, 0 gagal, 3 skip terkait platform), `tests/packaging.test.ts` (3/3), `pnpm e2e`, audit Panjat Pinang (16/16) dan audit Warung Bakso (25/25) lulus tanpa page error. `git diff --check` lulus.
- **Batasan:** Ini bukti simulator/browser Linux; tes pipe Windows dan UAT installer, LIVE Studio, audio, serta tampilan 9:16 pada perangkat pemilik tetap belum dibuktikan. Dengan prep serial 10 detik per sajian, 12 kursi tidak terisi serentak pada durasi makan bawaan singkat.
- **Langkah berikutnya dan syarat lulus:** Jalankan UAT pemilik pada kandidat Windows terintegrasi: installer/HTTPS, Hero prep dan handoff Warung, kamera BREAK Panjat, serta alur gift/pause. Lulus bila tampilan, audio, dan lifecycle di LIVE Studio cocok dengan simulator tanpa antrean macet.

## Serah Terima 2027-01-02 — Implementasi antrean Siklus LIVE S19.8

- **Selesai:** Dashboard mengizinkan edit/simpan jadwal terpisah dari arm; arm saat Studio LIVE membuat antrean `waiting_offline`; status offline perlu dua pembacaan berurutan; status `unknown`/`paused` gagal aman; preflight berjalan sebelum perubahan game dan diperiksa lagi sebelum Start LIVE. Jadwal tersimpan tetap ada sesudah restart, antrean runtime tidak pulih otomatis.
- **ID kebutuhan:** `P18`, `S19.8`.
- **Peta dampak 6 lapisan:** (1) state siklus server/API bertambah `waiting_offline`; tidak ada perubahan SDK atau skema DB; (2) routes menyimpan jadwal dan mengatur tindakan LIVE; (3) WebSocket/status operator tetap jadi sumber Dashboard; (4) tab LIVE Studio, modal konfirmasi, badge sidebar, dan tema membedakan antre/unknown; (5) perilaku umum diterapkan lewat registry untuk kedua game; (6) tes server/state/UI-source, SRS 03, indeks SRS, TODO, README dan versi diselaraskan.
- **Keputusan/dampak:** Antrean tidak mengirim Start/End dan operator dapat End LIVE manual saat menunggu. Pemantauan antrean per 3 detik, 2 pembacaan offline, batas 7 hari. Jika Studio berubah setelah preflight pertama saat game sedang disiapkan, pemeriksaan kedua tetap memblokir Start LIVE, tetapi game mungkin sudah di-reset/switch; operator harus memeriksa game sebelum arm ulang.
- **File utama:** `apps/server/live-cycle.ts`, `apps/server/live-routes.ts`, `apps/dashboard/index.tsx`, `apps/dashboard/components/live-studio-panel.tsx`, `apps/dashboard/components/live-cycle-modal.tsx`, `apps/dashboard/theme.css`, tes `tests/live-cycle*.test.ts`, `tests/live-cycle-simulator-save.test.ts`, `tests/dashboard-multigame.test.ts`, `tests/dashboard-theme.test.ts`, serta SRS/TODO/README/manifest.
- **Pemeriksaan:** Setelah integrasi dengan 4 commit terbaru di `origin/dev`, `pnpm check` lulus; `$env:LIVEPLAY_LOCAL_HTTPS='0'; pnpm test` lulus **734/734**; `pnpm build` lulus; `pnpm e2e` lulus termasuk Dashboard LIVE status, arm/stop jadwal dan smoke alur game; tes terarah Siklus LIVE 23/23 dan tes persistensi/restart 3/3 lulus. Env HTTPS lokal dinonaktifkan hanya untuk tes lokal karena sertifikat dev tidak dipercaya Node test runner pada mesin ini.
- **Batasan:** Belum UAT dengan TikTok LIVE Studio dan Stream Deck nyata; tes memakai controller simulasi. Pengujian UAT wajib sebelum mengandalkan antrean saat siaran produksi.
- **Langkah berikutnya dan syarat lulus:** Pemilik menjalankan UAT manual sesuai TODO S19.8: saat LIVE, edit/simpan tidak memutus siaran; antre lalu End LIVE manual; antrean baru jalan setelah offline terverifikasi; restart saat antrean aktif kembali disarmed tanpa mengubah jadwal tersimpan.

## Serah Terima 2027-01-02 — Tampilan startup Operator beridentitas LivePlay

- **Selesai:** Panel startup kini memakai latar Midnight Navy, kartu gelap, ikon aplikasi, wordmark Live/Play putih-cyan, teks status putih/perak, tombol aksi gelap/cyan, dan progress bar indeterminate. Bar berhenti saat Dashboard siap atau startup gagal; teks tahap tetap menjelaskan pekerjaan nyata.
- **ID terkait:** `P27`, `S30-05`.
- **Peta dampak enam lapisan:** (1) tidak ada perubahan kontrak SDK/API/database; (2) perubahan hanya launcher Windows dan alur build smoke; (3) server tetap memakai lifecycle dan port normal, sementara smoke launcher memilih port sementara; (4) dashboard dan preview tidak diubah; (5) tema serta renderer kedua game tidak terdampak; (6) tes installer, SRS 12, indeks SRS, TODO dan STATUS diperbarui.
- **Keputusan/dampak:** Persentase palsu tidak ditampilkan karena lama tahap startup tidak diketahui. Smoke launcher menggunakan mutex terpisah dan port kosong sementara agar build bisa diuji ketika aplikasi operator/server normal sedang berjalan, tanpa mengganggu proses pengguna.
- **File utama:** `packaging/windows/launcher/Program.cs`, `tests/installer-config.test.ts`, `docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md`, `docs/SRS.md`, `docs/TODO.md`, dan `docs/STATUS.md`.
- **Pemeriksaan:** Tes launcher/installer terarah `8/8`; .NET launcher Release build `0 warning, 0 error`; `npm run build:setup` lulus `pnpm check`, app build, tes penuh `719/719`, smoke WebView2 start/health/Dashboard/shutdown, portable smoke, dan Inno Setup 6.7.3. Setup lokal SHA-256 `77bfe9875676f16d6642b348fc261d5b6baf3d2138566113dde2f53124ba5d7c`.
- **Batasan:** Smoke otomatis membuktikan alur render dan shutdown, bukan penilaian visual pada semua skala DPI. Belum dipasang atau diuji manual oleh pemilik.
- **Langkah berikutnya dan syarat lulus:** UAT Setup Windows pada layar/resolusi pemilik; lulus bila logo/status/aksi terbaca, loading tidak menampilkan persen palsu dan hilang sesudah siap/gagal, serta Dashboard tetap terbuka di jendelanya sendiri.

## Serah Terima 2027-01-02 — Palet logo dan desain loading Operator

- **Selesai:** SRS 12 S30-05 kini menyimpan komposisi lengkap palet LivePlay (HEX/RGB/fungsi), token CSS, gradasi 135°, proporsi 70/20/10 sebagai panduan, dan spesifikasi startup.
- **Temuan aktual:** Layar launcher saat ini memakai latar `#F7F6EF`, teks status/tahap, dan tombol log/tutup. Belum ada loading bar/animasi. Karena durasi tahapan tidak diketahui, desain menetapkan indikator indeterminate halus tanpa persen yang dibuat-buat.
- **Keputusan/dampak:** Palet logo menjadi acuan visual startup; teks kecil tetap harus memenuhi kontras. Startup launcher dan preferensi tema Dashboard dipisah sehingga warna launcher tidak memaksa tema Dashboard.
- **File utama:** `docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md`, `docs/SRS.md`, `docs/TODO.md`, dan `docs/STATUS.md`.
- **Pemeriksaan:** Dokumentasi dan anchor TODO ditinjau; `git diff --check` lulus.
- **Batasan:** Perubahan ini hanya mencatat spesifikasi. Warna layar startup dan indikator loading belum diterapkan.
- **Langkah berikutnya dan syarat lulus:** Implementasikan TODO startup S30-05. Lulus bila loading menunjukkan tahap nyata dengan indikator indeterminate, berhenti saat siap/error, serta lolos pemeriksaan kontras, keyboard dan DPI.

## Serah Terima 2027-01-01 — Dashboard di jendela aplikasi LivePlay

- **Selesai:** Mode Operator kini menampilkan Dashboard langsung dalam jendela native WebView2. Jendela mengelola server Node miliknya; close meminta shutdown melalui named pipe. Launcher mendeteksi server/layanan lain pada port 3210 sebelum memulai dan tidak menghentikan proses asing. Setup memeriksa .NET Framework 4.6.2 dan menyiapkan WebView2 Evergreen Runtime melalui bootstrapper Microsoft bertanda tangan bila belum ada.
- **ID terkait:** `P27`, `S30-01`.
- **Peta dampak enam lapisan:** (1) kontrak game/API/SQLite tidak berubah; (2) packaging membangun launcher x64 dan menyediakan runtime desktop; (3) server tetap dimulai melalui CLI dan channel shutdown lokal; (4) Dashboard berada di WebView2, tanpa browser eksternal untuk launch utama; (5) perilaku launcher global dan tidak mengubah renderer kedua game; (6) tes installer, SRS 12, plan, manual testing, README, PRD, SRS dan Windows docs disinkronkan.
- **Keputusan/dampak:** WebView2 Runtime tidak dibundel penuh. Jika belum terpasang, Setup perlu mengunduhnya dari Microsoft. Tidak ada tray/background service; menutup jendela menghentikan server milik aplikasi.
- **File utama:** `packaging/windows/launcher/Program.cs`, `packaging/windows/launcher/LivePlay.Operator.csproj`, `packaging/windows/launcher/packages.lock.json`, `packaging/release-folder.mjs`, `packaging/windows/LivePlay.iss`, `tests/installer-config.test.ts`, `docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md`, plan aplikasi Windows dan `docs/MANUAL_TESTING.md`.
- **Pemeriksaan:** `npm run build:setup` lulus: `pnpm check`, build, tes `717/717`, smoke launcher WebView2 (server start/health, Dashboard ter-load, shutdown named pipe) dan compile Inno Setup. Bootstrapper diverifikasi Authenticode dengan signer Microsoft Corporation. `git diff --check` lulus. Setup lokal: `releases/LivePlay-v0.9.0-beta.7.41__wb-v5.0.0-beta.8_pp-v3.3.0__20270101-2325/LivePlay-Setup-v0.9.0-beta.7.41.exe`; SHA-256 `13038444f0bab82be7caa8dcbd640205dec57bcb03e52dcf80ac39d5fae391b0`.
- **Batasan:** Build/smoke bukan bukti instalasi. Clean install, PC tanpa WebView2 Runtime, shortcut, konflik port pada instalasi, upgrade/uninstall dan UAT pemilik belum diuji.
- **Langkah berikutnya dan syarat lulus:** Pemilik memasang Setup dan menjalankan U16.1–U16.5 di `docs/MANUAL_TESTING.md`. Lulus bila LivePlay membuka Dashboard pada jendelanya sendiri, close menghentikan child server, konflik port memberi pesan tepat tanpa mematikan proses lain, dan Setup berjalan pada PC yang perlu menyiapkan WebView2 Runtime.

## Serah Terima 2027-01-01 — Diagnostik tahap Setup HTTPS

- **Selesai:** Akar error ditemukan: `icacls` memerlukan prefiks `*` untuk argumen SID. Tanpa itu, perintah gagal dengan Win32 `1332` (“no mapping between account names and security IDs”). Helper kini memakai SID akun aktif dan SYSTEM berprefiks, memverifikasi ulang ACL setelah `icacls`, dan berhenti sebelum `mkcert` jika inheritance/principal/izin tidak sesuai. Kegagalan dipetakan ke kode/tahap stabil untuk pembuatan direktori, ACL, pemasangan CA, penerbitan, validasi, dan penyimpanan. Log Operator hanya menerima tahap/kode; UI memberi pesan perbaikan per tahap, tanpa merekam output proses, path akun, token, atau materi sertifikat.
- **ID terkait:** `P27`, `S30-02`, `S30-03`.
- **Peta dampak enam lapisan:** (1) kontrak API setup menambah stage/code opsional pada hasil gagal; (2) helper Windows memeriksa identitas dan ACL; (3) callback `report` CLI meneruskan kode aman ke log lokal; (4) UI menampilkan pesan per tahap dari respons; (5) tetap berlaku untuk seluruh game karena tab Settings global; (6) tes injeksi, SRS 12, plan dan TODO disinkronkan.
- **File utama:** `apps/server/local-https-setup.ts`, `apps/server/cli.ts`, `tests/local-https-setup.test.ts`, `tests/local-https-settings-route.test.ts`, `docs/TODO.md`, `docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md`, plan dan STATUS.
- **Keputusan/dampak:** Tidak meneruskan stderr/stdout mkcert atau error mentah Windows ke operator karena dapat berisi path/identitas. Kode tahap terbatas pada konstanta internal; pesan UI tetap aman dan dapat ditindaklanjuti. Pemeriksaan ACL harus lulus sebelum CA atau sertifikat disentuh.
- **Pemeriksaan:** Tes helper/route/client terarah lulus `16/16`, termasuk uji `icacls` Windows nyata terhadap direktori sementara yang berhasil setelah SID diberi awalan `*`, tes ACL inherited/extra access, seluruh kelas kegagalan dan redaksi. `pnpm check`, `pnpm test` (`715/715`), `pnpm e2e`, serta `npm run build:setup` lulus; `git diff --check` lulus.
- **Batasan:** Tes Windows memakai fixture ACL serta dependency injection; belum membuktikan `icacls` pada instalasi pemilik. Percobaan sebelumnya tetap tidak memiliki kode tahap dan sebab pastinya tak dapat dipulihkan.
- **Langkah berikutnya dan syarat lulus:** Pemilik memasang kandidat Setup terbaru lalu menekan **Coba siapkan lagi**. Lulus bila HTTPS siap atau log Operator menunjukkan `tahap=... kode=...` spesifik; bila ACL ditolak, folder tidak boleh diteruskan ke mkcert.

## Serah Terima 2027-01-01 — Diagnosis Setup HTTPS dan backlog payload installer

- **Temuan log:** lima log Operator lokal dibaca. Operator hidup normal dan menulis status awal; log tidak menyimpan kegagalan route setup HTTPS. Pada percobaan terakhir, `mkcert-ca` dan `certs` ada tetapi kosong. ACL kedua direktori masih mewarisi akses induk (termasuk grup `CodexSandboxUsers`) alih-alih hanya SID pengguna dan SYSTEM. Ini menempatkan kegagalan sebelum/dalam proteksi ACL, atau pada pemanggilan yang sama; bukti tidak cukup untuk memilih satu sebab. UI memakai pesan fallback generik, sedangkan helper saat ini meredaksi stderr mkcert dan kegagalan Windows tool.
- **ID terkait:** `P27`, `S30-02`.
- **Perubahan dokumentasi:** TODO kini mencatat audit payload/struktur folder terpasang dan diagnostik setup HTTPS per tahap. SRS 12 tidak lagi menyatakan build masih berjalan; hasil build terverifikasi dicatat, sementara sebab error instalasi ditandai belum diketahui.
- **File utama:** `docs/TODO.md`, `docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md`, `docs/STATUS.md`.
- **Pemeriksaan:** Membaca lima log terbaru, daftar dan isi direktori `mkcert-ca`/`certs`, versi helper terpasang (`mkcert v1.4.4`), serta ACL. Perubahan dokumentasi diperiksa dengan `git diff --check`; tidak mengubah sertifikat, trust store, atau konfigurasi akun.
- **Batasan:** Log yang ada tidak menyimpan kegagalan endpoint setup. Karena itu penyebab spesifik belum terbukti; pesan pada UI saja terlalu umum untuk memutuskan apakah `icacls` atau mkcert yang gagal.
- **Langkah berikutnya dan syarat lulus:** Tambahkan diagnostik aman per tahap ke helper dan uji kegagalan terinjeksi untuk ACL, instalasi CA, serta penerbitan sertifikat. Lulus bila log lokal menunjukkan tahap dan tindakan perbaikan tanpa mencatat rahasia; kemudian pemilik dapat menekan setup ulang dan membagikan pesan tahap jika masih gagal.

## Serah Terima 2027-01-01 — Setup HTTPS lokal dari Pengaturan Aplikasi

- **Selesai:** Tab Pengaturan Aplikasi kini memperlihatkan transport/runtime HTTPS dan tombol setup. Route `POST /api/local-https/setup` mensyaratkan token operator, menolak request forwarded, membatasi aksi ke callback helper tetap, serta mencegah operasi paralel pada proses yang sama. Helper memanggil mkcert v1.4.4 untuk SAN `127.0.0.1`, `localhost`, `::1`; membuat CA/cert di `%LOCALAPPDATA%\\.liveplay`; membatasi ACL ke SID akun Windows aktif dan SYSTEM; memvalidasi SAN, expiry, dan kecocokan key. Setup idempotent menghasilkan state `needs-restart`; listener aktif baru dilaporkan setelah proses server berikutnya memuat cert. Helper dan lisensi BSD hanya masuk Setup.
- **ID terkait:** `P27`, `S30-02`, `S30-03`.
- **Peta radius 6 lapisan:** (1) kontrak operator/dashboard menambahkan state `localHttps` dan status UI; (2) server menyimpan cert di user-data, tanpa migrasi SQLite; (3) resolver memprioritaskan cert user-data dan mempertahankan fallback HTTP/dev; (4) Settings memanggil API loopback ber-token dengan timeout setup 120 detik; (5) alur lintas game tetap global tanpa mengubah game renderer; (6) test, SRS 12, indeks SRS, PRD, TODO, plan, Windows/manual docs dan versi diperbarui.
- **Keputusan/dampak:** mkcert v1.4.4 dipin ke SHA-256 `D2660B50A9ED59EADA480750561C96ABC2ED4C9A38C6A24D93E30E0977631398`; Setup gagal jelas bila sumber binary resmi yang sesuai belum tersedia dan tidak mengunduh saat tombol ditekan. Implementasi mkcert Windows menggunakan ROOT store akun pemanggil, jadi tidak ada helper elevasi/UAC otomatis. Akibatnya trust akun Windows lain tidak dijanjikan. Cert lama repo masih fallback dev; tidak dihapus atau dimigrasi.
- **File utama:** `apps/server/local-https-setup.ts`, `apps/server/local-https-routes.ts`, `apps/server/local-https.ts`, `apps/server/index.ts`, `apps/server/cli.ts`, `apps/dashboard/app-settings.tsx`, `apps/dashboard/local-https-client.ts`, `apps/dashboard/settings.tsx`, `apps/dashboard/index.tsx`, `packaging/release-folder.mjs`, `packaging/stage.ts`, `packaging/windows/tools/MKCERT-LICENSE.txt`, tes HTTPS/packaging, SRS 12, dan [plan aplikasi Windows](plans/plan-aplikasi-windows-pengaturan-https-tema.md).
- **Pemeriksaan:** `pnpm check` lulus. `NODE_OPTIONS=--use-system-ca pnpm test` lulus `707/707`; opsi CA dibutuhkan oleh tes fetch HTTPS pada workstation. `pnpm e2e` lulus sweep UI dua tema/kedua game, pengaturan dan interaksi browser. `npm run build:setup` lulus termasuk TypeScript, build, 707 tes, portable smoke, Operator start/readiness/shutdown, dan compile Inno Setup 6.7.3. Isi release terverifikasi memuat mkcert v1.4.4 dengan hash cocok dan tidak membawa cert/private key; `git diff --check` dilakukan sebelum commit.
- **Batasan:** Build/simulator tidak menjalankan tombol setup pada akun Windows target dan bukan UAT. Trust root/browser di akun pengguna, ACL aktual, restart, URL HTTPS/WSS, CEF LIVE Studio, clean install/upgrade/uninstall belum dibuktikan. Tidak mengklaim LIVE/CEF aktif sampai UAT perangkat pemilik selesai.
- **Langkah berikutnya dan syarat lulus:** pemilik jalankan installer kandidat di akun operator yang akan membuka LIVE Studio, klik setup, restart LivePlay, lalu verifikasi status HTTPS, Dashboard, `https://127.0.0.1:3210/game.html`, Browser Source CEF/WSS, dan ACL cert. Lulus bila tak ada error trust, listener benar-benar HTTPS setelah restart, proses normal tidak meminta admin, dan data user tetap ada setelah upgrade.

## Serah Terima 2027-01-01 — Dua launcher Windows dan aset LivePlay

- **Selesai:** Setup source memasang dua entrypoint. **LivePlay** menjalankan WinForms Operator tanpa console; ia memulai Node pada port tetap 3210, menunggu `/health`, membuka Dashboard pada mode normal, mencatat stdout/stderr ke `%LOCALAPPDATA%\.liveplay\logs` (maksimal 2 MB per file, maksimal lima file), dan saat ditutup meminta shutdown lewat named pipe per-run dengan satu perintah tetap. Bila named pipe tidak dapat dibuat, server ikut berhenti; bila child tidak berhenti dalam 10 detik, launcher memakai `taskkill /T /F` dan `Process.Kill()` fallback. **LivePlay Dev (Terminal)** tetap menjalankan CLI prompt. Inno Setup membuat shortcut dan post-install default ke Operator. Icon pack pemilik dipakai pada Setup/Uninstall, shortcut, executable Operator, favicon, dan wizard small image. Artwork wizard besar tetap Inno default karena tidak tersedia aset 164:314.
- **Kebutuhan terkait:** `P27`, `S30-01`.
- **Peta dampak enam lapisan:** (1) kontrak game SDK/types tidak berubah; (2) CLI menambah kanal stop lokal, tanpa perubahan SQLite/schema; (3) transport API tetap sama, health hanya loopback 3210, dan pipe tidak menerima perintah bebas; (4) Dashboard tidak berubah perilaku dan favicon disajikan oleh server; (5) mode launcher tetap memakai registry multi-game/default simulator; (6) SRS/PRD/TODO/README/WINDOWS, tests dan package version disinkronkan.
- **Keputusan/dampak:** launcher dibuat sebagai WinForms .NET Framework kecil menggunakan compiler Windows host, bukan membawa runtime .NET besar kedua. Installer memeriksa .NET Framework 4.5+ pada target. Operator mengunci ke 3210 agar tidak meluncurkan server kedua saat port terpakai. Shutdown bertenggat memiliki `Process.Kill()` fallback; clean install/UAT masih diperlukan.
- **File utama:** `packaging/windows/launcher/Program.cs`, `packaging/windows/LivePlay.iss`, `packaging/windows/assets/ASSET-SOURCES.md`, `packaging/release-folder.mjs`, `packaging/stage.ts`, `apps/server/operator-launcher-control.ts`, `apps/server/cli.ts`, `scripts/build.mjs`, `apps/server/index.ts`, `docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md`, dan [plan aplikasi Windows](plans/plan-aplikasi-windows-pengaturan-https-tema.md).
- **Pemeriksaan:** `NODE_OPTIONS=--use-system-ca npm run build:setup` lulus: `pnpm check`, `pnpm build`, `697/697` unit test, portable smoke (termasuk favicon), compile launcher C# WinExe, launcher smoke `--smoke` (server ready lalu stop melalui pipe), serta compile Inno Setup 6.7.3. `pnpm e2e` lulus sweep tombol/status/tema Dashboard Warung Bakso dan Panjat Pinang. Tes terarah launcher/installer 8/8. `git diff --check` lulus pada pemeriksaan akhir sebelum commit.
- **Artefak lokal:** `releases/LivePlay-v0.9.0-beta.7.39__wb-v5.0.0-beta.8_pp-v3.3.0__20270101-1918/LivePlay-Setup-v0.9.0-beta.7.39.exe`; checksum build `998293ce8c2a34a7cf73de916d8e3ad24220d43676dc26fb486ad6682de37fdf`.
- **Keterbatasan:** installer belum dipasang; shortcut, layar wizard pada DPI, dialog startup gagal/port sibuk, rotasi log, install/update/uninstall, retensi data, serta akun Windows standar/admin belum diuji manual. UAT HTTPS/WSS LIVE Studio belum dilakukan. Log tetap file lokal; tinjau isi jika menjalankan LIVE karena baris aktivitas server dapat memuat nama penonton. Icon source diberikan pemilik tanpa berkas lisensi terpisah; provenance/hash dicatat di `ASSET-SOURCES.md`.
- **Langkah berikutnya dan syarat lulus:** clean-install Setup pada akun standar lalu admin, buka kedua shortcut, pastikan Operator membuka Dashboard tanpa console dan Dev memberi prompt, coba konflik port 3210, tutup Operator dan pastikan Node child berakhir, verifikasi log/rotasi, lalu upgrade/uninstall sambil memastikan `%LOCALAPPDATA%\.liveplay` tetap utuh. Lulus bila installer/shortcut bekerja, tak ada server yatim atau server kedua, log terbatas, dan data pengguna bertahan.

## Serah Terima 2027-01-01 — Pemetaan ulang build Setup dan dua mode launcher Windows

- **Selesai:** Memetakan alur build aktual dan menambahkan TARGET dua mode aplikasi: Dev dengan terminal interaktif dan Operator tanpa terminal. Satu `LivePlay-Setup-vX.X.X.exe` tetap menjadi installer yang memasang kedua entrypoint; ia bukan aplikasi harian.
- **ID terkait:** `P27`, `S30-01`.
- **Temuan aktual:** `build:setup` menjalankan pipeline check/build/test/staging, menyalin `node.exe` serta `Start LivePlay.cmd`, lalu mengompilasi satu Setup via Inno Setup. Shortcut Start Menu/Desktop dan post-install `[Run]` sama-sama memanggil `.cmd`; jadi terminal tampil untuk seluruh cara launch sekarang. CLI membuka Dashboard otomatis hanya pada TTY. Belum ada executable GUI-subsystem, proses manager, atau log file untuk mode tanpa terminal.
- **Keputusan/dampak:** Rencana satu installer/two launcher menghindari dua payload Setup yang duplikat. Mode Dev mempertahankan prompt/log; mode Operator harus punya status/error, membuka Dashboard setelah readiness, stop tertib, serta log aman di `%LOCALAPPDATA%\.liveplay\logs`. Target post-install diarahkan ke mode Operator setelah implementasi.
- **File utama:** [plan aplikasi Windows](plans/plan-aplikasi-windows-pengaturan-https-tema.md#tahap-1a--dua-mode-launcher-aplikasi), [SRS 12](srs/12-aplikasi-windows-pengaturan-tema-dan-https.md), `docs/PRD.md`, `docs/SRS.md`, `docs/TODO.md`, dan `docs/STATUS.md`.
- **Pemeriksaan:** Review `package.json`, `packaging/release-folder.mjs`, `packaging/windows/LivePlay.iss`, `packaging/Start LivePlay.cmd`, `apps/server/cli.ts`, serta tes installer. `git diff --check` dan review tautan dokumen akan dijalankan sebelum commit. Tidak ada runtime/build berubah, jadi build/test tidak dijalankan untuk pemetaan dokumen ini.
- **Batasan:** Arsitektur launcher Windows/IPC, format log/rotasi, status tray/jendela, kepemilikan dan shutdown child process belum dispike atau diimplementasikan. Mode tanpa terminal masih TARGET; hasil compile Setup sebelumnya hanya membuktikan installer dapat dikompilasi.
- **Langkah berikutnya dan syarat lulus:** Spike launcher GUI-subsystem yang menjalankan Node sidecar; lulus bila terminal Dev tetap interaktif, mode Operator tanpa console membuka Dashboard, menampilkan error startup, menghentikan server tanpa proses yatim, dan log bebas token/private key. Setelah keputusan teknik dikunci, implementasikan dua entrypoint dan uji di Windows x64.

## Serah Terima — Suite Warung Bakso setelah prep layanan 10 detik

- **Selesai:** 34 kegagalan suite Warung Bakso diselesaikan di branch `feature/warung-handoff-mangkuk-kamera-layanan-s08`. Fixture layanan, makan, kebersihan, NPC, antrean 12 kursi, interval VIP, dan teguran S08 kini memajukan waktu simulator sesuai prep 10 detik dan handoff. Tes kapasitas kursi memakai durasi makan 240 detik agar 12 pelanggan dapat duduk bersamaan ketika layanan diserialkan.
- **Temuan kode:** Handoff reguler sebelumnya mencari target memakai helper yang sengaja mengecualikan NPC. Akibatnya NPC mengulang `RECEIVING` dan menahan pelanggan nyata. Lookup handoff kini mencakup NPC; NPC berpindah ke kursi tanpa poin atau `servedTotal`. Dialog `DINE_AND_DASH` dan `PAY_HONEST` kini boleh mengganti ajakan rutin yang masih aktif ketika peristiwa pelanggan terjadi.
- **ID terkait:** `WB-SERVE-HANDOFF-CAM`, `WB-SERVE-INTERVAL-TTS`, `S14`, `S08`, `S15`, `WB-SANJUNG-100`.
- **File utama:** `games/warung-bakso/play.ts`, `games/registry.ts`, fixture Warung Bakso di `tests/`, SRS Warung Bakso 05 dan 29, serta indeks game. Plugin naik ke `5.0.0-beta.11`; tidak ada perubahan API, SQLite, atau Panjat Pinang.
- **Pemeriksaan:** `pnpm test` lulus 701/701 dengan 1 skip Windows-only pada Linux. Tes terarah sebelumnya menunjukkan kegagalan NPC dan dialog, lalu lulus setelah perbaikan. `pnpm check`, `pnpm build`, tes packaging 2/2, audit interaksi Warung Bakso 25/25 (`wbPageErrors=0`), dan `git diff --check` lulus.
- **Batasan:** Ini verifikasi simulator Linux. Dengan sajian yang diserialkan dan prep 10 detik per pelanggan, 12 kursi tidak akan terisi bersamaan pada durasi makan bawaan yang pendek; tes kapasitas memakai durasi makan 240 detik untuk mengisolasi kapasitas fisik. UAT perangkat operator/Windows dan hasil gabungan dengan `dev` belum dilakukan. Rekaman visual sebelumnya tidak mencakup perbaikan NPC ini.
- **Langkah berikutnya dan syarat lulus:** Review dan push commit branch ini; integrasi ke `dev` perlu menyelesaikan versi SRS yang sama-sama berubah, kemudian lulus suite, build, dan audit gabungan sebelum UAT.

## Serah Terima — Kamera warga untuk sesi istirahat Panjat Pinang

- **Selesai:** Saat BREAK, Auto-Cam mengarahkan kamera ke warga animasi sisi kiri dan kanan bergantian tiap 12 detik. Sisi dihitung dari waktu sesi server agar tetap pada sisi yang sama saat pause. Mode manual dan kamera gift tetap menang prioritas; setelah override, kamera mengikuti sisi istirahat yang sedang berlaku.
- **ID terkait:** `PP08-07`, `PP-AUTOCAM-DIRECTOR`, `S25-CAM-4MODE`.
- **File utama:** `apps/renderer-panjat/{camera.ts,index.ts}`, `tests/panjat-renderer.test.ts`, SRS 04 dan SRS 08, [rencana SRS 08](plans/plan-panjat-pinang-srs08.md).
- **Keputusan/dampak:** Menggunakan warga bergerak yang sudah ada di arena, bukan menambah aset atau state game. Shot tidak mengubah antrean peserta, timer istirahat, target interaksi, HUD, TTS, atau progres giliran. Komposisi kiri/kanan ditahan selama pause karena berlandaskan `liveSession.elapsedSec`.
- **Pemeriksaan:** Tes target merah dulu pada `tests/panjat-renderer.test.ts`, lalu lulus 10/10; tes kamera/sesi terkait lulus 27/27. `pnpm check`, `pnpm build`, `git diff --check`, dan `node scripts/audit-interactions.mjs panjat-pinang --json` lulus; audit menunjukkan semua 16 kasus benar, tidak ada page error, dan Anti-Static diff 99,37% dengan FYP-Safe true. `pnpm test`: 666 lulus, 35 gagal, 1 skip dari perubahan Warung Bakso yang ada di branch ini, termasuk fixture layanan/seat yang belum mengakomodasi prep 10 detik.
- **Batas bukti:** Tes mengukur target kamera, bukan inspeksi screenshot 9:16 atau UAT LIVE Studio. Seluruh perubahan Warung Bakso yang sudah ada di working tree juga akan ditinjau dan diuji sebelum commit gabungan.
- **Langkah berikutnya dan syarat lulus:** Rekam/periksa BREAK pada 9:16 untuk memastikan warga terlihat dan peserta antre tidak masuk frame kamera utama. Push branch aktif lalu cocokkan SHA lokal dengan origin. Perbaiki 35 fixture suite penuh sebelum mengklaim seluruh branch hijau.

## Serah Terima 2027-01-01 — Hero layanan dan jeda TTS persiapan bakso

- **Implementasi pada branch yang sama:** `feature/warung-handoff-mangkuk-kamera-layanan-s08`. Fase Koki 10 detik ditambahkan sebelum pickup untuk reguler dan sebelum lintasan 4 detik untuk VIP. Handoff masih menjadi satu-satunya titik komit `served`/skor. Hero Auto menjaga Koki dan penerima dalam komposisi 9:16; karakter antre disembunyikan dari render selama Hero, sedangkan HUD antrean bertahan. V5 mengeluarkan `ORDER_ACTIVE`; jalur server/browser TTS memiliki status prep satu kali per shot saat V5 tidak menyediakan ucapan.
- **SRS/plan:** kontrak disinkronkan di SRS Warung Bakso 04, 07, 29 dan plan [handoff mangkuk dan kamera S08](plans/plan_warung-handoff-mangkuk-kamera-layanan-s08.md). Plugin berubah ke `5.0.0-beta.10` karena fase `servingShot` dan `vipDelivery` menjadi bagian snapshot.
- **Pemeriksaan:** `pnpm check` dan `pnpm build` lulus; tes terarah layanan/kamera S08 10/10 dan gabungan layanan/HUD/TTS/renderer/VIP 51/51; `git diff --check` lulus. Rekaman simulator valid 180,00 detik, H.264 720×1280 24 fps, **4,76 MiB**; video tidak memiliki track audio (dialog prep terlihat sebagai subtitle). `pnpm test` menjalankan 701 tes: 666 lulus, 34 gagal, 1 skip Windows-only. Kegagalan didominasi fixture Warung Bakso yang masih mengasumsikan layanan/seat terjadi sebelum fase prep 10 detik, termasuk throughput 12 kursi, auto-clean, FIFO, VIP interval, dan test makan/keluar. E2E/audit penuh belum dijalankan untuk perubahan ini.
- **Artefak:** [rekaman Hero, prep 10 detik, handoff VIP/reguler, dan antrean S08](../recordings/warung-bakso/handoff-mangkuk-kamera-s08-3menit.mp4); [log simulasi](../recordings/warung-bakso/handoff-mangkuk-kamera-s08-3menit.json). Batas alat unduhan awan yang dapat diverifikasi adalah 32 MiB; skrip menargetkan maksimal 30 MiB dan video hasil 4,76 MiB.
- **Dampak:** waktu sampai sajian sukses bertambah 10 detik per mangkuk reguler/VIP. Giliran layanan diserialkan agar shot Hero tidak bertumpuk; calon berikutnya tetap di antrean. TTS mati/error tidak menahan gameplay. Tidak ada migrasi DB atau endpoint baru. Panjat Pinang tidak tersentuh.
- **Batas bukti:** test suite penuh belum hijau; fixture yang terdampak perlu diselaraskan dengan urutan prep/handoff sebelum perubahan dinyatakan terintegrasi. Tes koordinat memastikan batas framing 9:16; belum menjadi UAT visual TikTok LIVE Studio pada perangkat pemilik.

## Serah Terima 2027-01-01 — Handoff mangkuk, kamera layanan, dan S08 Warung Bakso

- **Selesai:** Menerapkan fondasi `WB-SERVE-HANDOFF-CAM` di plugin Warung Bakso Beta 7.39. Sajian reguler memakai fase pickup/handoff/follow; skor dan counter sukses berpindah ke handoff. Delivery VIP memulai shot saat Koki mengambil mangkuk, menandai handoff sekitar `5/11` lintasan 4 detik, lalu menyelesaikan perjalanan pulang. Meal meja hanya tampil setelah pelanggan berstatus `served`. Reminder S08 membawa ID event unik dan identitas sumber/pelanggan/kursi, lalu kamera membingkai target jika prioritas kamera mengizinkan.
- **ID terkait:** `S08`, `S15`, `P19`, `P25`, `WB-VIP-ORDER-AT-SEAT`, `WB-SERVE-CAMERA`, `WB-SERVE-HANDOFF-CAM`.
- **File utama:** `games/warung-bakso/{play.ts,serving-shot.ts,types.ts,vip.ts}`, `apps/renderer/{camera.ts,chef.ts,hud.ts,index.ts}`, `apps/server/tts.ts`, `packages/client/index.ts`, tes layanan/renderer/queue/interval/layout, SRS 04/07/29, `docs/SRS.md`, plan [handoff mangkuk dan kamera S08](plans/plan_warung-handoff-mangkuk-kamera-layanan-s08.md), dan skrip [rekaman simulator 3 menit](../scripts/record-warung-handoff-s08-3min.mjs).
- **Pemeriksaan:** Tes terarah 52/52; `pnpm check`; `pnpm test` 697 lulus, 0 gagal, 1 skip untuk fixture resolusi path Windows pada Linux; `pnpm build`; `tests/packaging.test.ts` 2/2; `pnpm e2e`; audit interaksi Warung Bakso 25/25, `wbPageErrors=0`, FYP-Safe true; `git diff --check`. Rekaman [180 detik](../recordings/warung-bakso/handoff-mangkuk-kamera-s08-3menit.webm) memuat handoff VIP, antrean/sajian reguler, dan reminder S08 dengan metadata event simulasi.
- **Dampak:** Kontrak snapshot game Warung Bakso berubah dan plugin naik dari `5.0.0-beta.8` ke `5.0.0-beta.9`. Tidak ada perubahan schema database atau endpoint baru; Panjat Pinang tidak berubah. Tes layout/pacing diselaraskan dengan durasi fase handoff yang baru.
- **Batasan:** Rekaman memakai event sintetis dan renderer lokal. Belum membuktikan UAT pada perangkat pemilik maupun TikTok LIVE Studio. Tes installer yang bergantung pada resolusi path Windows dilewati di Linux.
- **Langkah berikutnya dan syarat lulus:** Jalankan UAT pemilik pada 9:16 untuk 12 kursi, dua VIP berurutan, antrean penuh, kamera manual/Auto-Cam OFF, gift bersamaan, pause/resume, dan S08. Lulus bila prop tetap melekat hingga marker, meja VIP kosong sebelum handoff, skor/dialog tepat sekali, framing tidak menutup HUD, dan kamera pulih sesuai prioritas.

## Serah Terima 2027-01-01 — Responsif dan fokus keyboard tema Dashboard

- **Selesai:** Memeriksa seluruh tab Warung Bakso dan Panjat Pinang pada lebar 390 px; tidak ditemukan overflow horizontal atau tombol yang keluar viewport. Tes keyboard Tab membuktikan focus-visible 2 px dan kontras ring minimal 3:1 pada tema Terang maupun Gelap. Token warna ring fokus sekarang berbeda per tema.
- **ID terkait:** `P27`, `S30-04`.
- **Keputusan/dampak:** Ring fokus hijau tua dipakai pada permukaan terang dan hijau terang pada gelap. Ini memenuhi kontras non-teks pada konteks uji tanpa mengubah aksi atau preview.
- **File utama:** `apps/dashboard/theme.css`, `scripts/browser.mjs`, `tests/dashboard-theme.test.ts`, [plan audit](plans/plan-audit-ui-ux-tema-dashboard.md), SRS 12, `docs/TODO.md`, dan `docs/STATUS.md`.
- **Pemeriksaan:** `node --test tests/dashboard-theme.test.ts` 4/4; `pnpm e2e` lulus mencakup matriks tombol dua tema, 390 px kedua game, fokus keyboard kedua tema, dan alur aksi simulator; `git diff --check` lulus sebelum commit.
- **Batasan:** Belum diuji ukuran responsive lain atau zoom, semua modal, semua teks/kontrol non-tombol, GenericGameWorkspace, screenshot perbandingan, atau UAT perangkat pemilik.
- **Langkah berikutnya dan syarat lulus:** Audit modal/notifikasi/error dan semua kontrol selain tombol, lalu uji breakpoint/zoom dan screenshot. Lulus bila semua elemen interaktif terbaca/terjangkau di kedua tema tanpa overflow, serta perubahan visual tetap mengisolasi preview.

## Serah Terima 2027-01-01 — Perbaikan awal audit UI/UX tema Dashboard

- **Selesai:** Menambahkan token semantik permukaan tombol dan disabled; membatasi gaya tombol Dashboard agar preview tetap independen; menaikkan metadata ringkasan koin, tombol simulasi, dan deskripsi TTS ke minimal 12 px; memperbaiki warna gelap tombol aksi S.A.N.J.U.N.G. serta aksi modal Setup Azure. Audit E2E sekarang memeriksa rasio tombol solid dan stop warna gradient pada seluruh tab Warung Bakso/Panjat Pinang di dua tema dan tiga dialog terpilih.
- **ID terkait:** `P27`, `S30-04`.
- **Temuan dan keputusan:** Audit E2E menangkap `Simpan Saja` dan `Muat Suara` berkontras rendah pada modal Setup Azure ketika tema Gelap. Selector khusus modal memperbaikinya; disabled punya warna khusus yang tetap terbaca. Seluruh tombol yang terukur lulus 4.5:1 di sweep kedua tema. Perubahan tidak mengubah fungsi aksi maupun iframe game.
- **File utama:** `apps/dashboard/theme.css`, `scripts/browser.mjs`, `tests/dashboard-theme.test.ts`, [plan audit UI/UX tema](plans/plan-audit-ui-ux-tema-dashboard.md), SRS 12, indeks `docs/SRS.md`, `docs/TODO.md`, dan `docs/STATUS.md`.
- **Pemeriksaan:** `node --test tests/dashboard-theme.test.ts` lulus 4/4; `pnpm check` lulus; `pnpm test` lulus 695/695 dengan `LIVEPLAY_LOCAL_HTTPS=0`; `pnpm build` lulus; `pnpm e2e` lulus termasuk tombol per tab dua game, dialog jadwal LIVE/Setup Azure/konfirmasi bank, dan alur interaksi; `git diff --check` lulus sebelum commit.
- **Keterbatasan:** Tes pertama tanpa override HTTP gagal pada beberapa fetch karena sertifikat dev lokal tidak dipercaya Node, lalu lulus penuh saat server tes dipaksa HTTP. Audit seluruh kontrol non-tombol, modal lain, toast/error, keyboard focus, viewport sempit/zoom, GenericGameWorkspace dan screenshot belum dilakukan. Ini bukan UAT perangkat pemilik.
- **Langkah berikutnya dan syarat lulus:** Lanjutkan audit permukaan/viewport yang tersisa sesuai [plan](plans/plan-audit-ui-ux-tema-dashboard.md). Lulus bila inventaris mencakup seluruh state dan modal, kontrol keyboard/kontras lolos di kedua tema, serta screenshot responsive ditinjau tanpa regresi preview/game.

## Serah Terima 2027-01-01 — Audit paket ikon dan rencana branding installer

- **Selesai:** Memeriksa `LivePlay.iss` dan paket `C:\Users\ripal\Downloads\liveplay-icon-pack`; menetapkan peta target ikon Setup/Uninstall, shortcut, favicon, WizardSmallImage, dan WizardImage di plan/SRS/TODO.
- **ID terkait:** `P27`, `S30-01`.
- **Temuan aktual:** `.iss` hanya menetapkan `WizardStyle=modern`; tidak ada `SetupIconFile`, `UninstallDisplayIcon`, `WizardSmallImageFile`, `WizardImageFile`, atau `IconFilename`. Wizard masih memakai artwork bawaan dan shortcut belum menetapkan ikon LivePlay. Paket berisi `liveplay.ico`/`favicon.ico` identik dengan ukuran 16, 24, 32, 48, 64, 128, 256 px dan PNG 16–1024 px; belum ada artwork portrait 164:314.
- **Keputusan/dampak:** ICO menjadi kandidat ikon Setup/Uninstall/shortcut; PNG persegi kandidat favicon dan wizard small image. Banner wizard besar perlu artwork terpisah atau fallback bawaan. Source pack belum disalin ke repo dan atribusi/lisensi belum tercatat.
- **File utama:** [plan aplikasi Windows](plans/plan-aplikasi-windows-pengaturan-https-tema.md), [SRS 12](srs/12-aplikasi-windows-pengaturan-tema-dan-https.md), `docs/TODO.md`, `docs/STATUS.md`; source yang diperiksa `packaging/windows/LivePlay.iss`.
- **Pemeriksaan:** Memeriksa directive Inno Setup, format/dimensi ikon, hash SHA-256 ICO yang identik, serta `git diff --check`. Build tidak dijalankan karena runtime/payload belum berubah.
- **Batasan:** Belum memetakan entry HTML/static asset web dan belum menguji tampilan wizard pada DPI. Metadata provenance/lisensi pack belum tersedia.
- **Langkah berikutnya dan syarat lulus:** Petakan entry favicon/static Dashboard, salin aset yang diperlukan ke folder aset source, perbarui `.iss`/stage/tests, lalu build Setup. Lulus bila Setup/Uninstall, shortcut, favicon, gambar wizard kecil dan fallback/panel besar tampil benar pada DPI standar/tinggi.

## Serah Terima 2027-01-01 — Rencana audit UI/UX CSS dan tema Dashboard

- **Selesai:** Mencatat temuan awal dari sweep browser delapan tab Warung Bakso di tema Terang/Gelap, lalu menyusun tahapan audit/perbaikan untuk tipografi kecil, tombol, kontrol, status, modal, akses keyboard, dan responsive layout. Ditambahkan kebutuhan SRS untuk hierarki teks, peran tombol, batas kontras, cakupan lintas tiga workspace, dan isolasi preview/game.
- **ID terkait:** `P27`, `S30-04`.
- **File utama:** [plan audit UI/UX tema](plans/plan-audit-ui-ux-tema-dashboard.md), [SRS 12](srs/12-aplikasi-windows-pengaturan-tema-dan-https.md), `docs/SRS.md`, `docs/TODO.md`, serta plan aplikasi Windows.
- **Temuan awal:** 235 kemunculan tombol terlihat (bukan tombol unik karena kontrol bersama berulang). Tombol simulasi/generik tertentu memiliki latar putih dan teks terang saat tema Gelap; disabled terlalu redup; teks sekunder ringkasan koin dan Studio Suara Multi-Provider kurang jelas. Semua modal, aksi tombol, tiga workspace, dan viewport sempit belum diaudit.
- **Keputusan/dampak:** Ini serah terima dokumentasi dan spesifikasi saja; tidak mengubah CSS/runtime. Implementasi kelak mempertahankan tema terang, makna aksi dan iframe game, serta memetakan tombol berdasarkan peran alih-alih memberi satu warna ke semua tombol.
- **Pemeriksaan:** Review tautan dokumen dan `git diff --check`. Build/test runtime tidak dijalankan karena belum ada perubahan kode.
- **Batasan:** Temuan berasal dari sweep lokal Warung Bakso dan belum membuktikan seluruh antarmuka lulus; angka tombol adalah kemunculan lintas tab. Belum ada UAT pemilik.
- **Langkah berikutnya dan syarat lulus:** Jalankan Tahap 1 plan untuk menginventarisasi setiap tab, modal, aksi, state, viewport dan game; lulus bila setiap permukaan interaktif memiliki pemetaan komponen/tema/state serta bukti baseline sebelum perubahan CSS.

## Serah Terima 2027-01-01 — Build installer Inno Setup

- **Selesai:** `npm run build:setup` berhasil. Memperbaiki metadata `VersionInfoProductVersion` agar memakai versi numerik Windows dan menghapus `VersionInfoComments` yang tidak didukung Inno Setup 6.
- **ID terkait:** `P27`, `S30-01`.
- **File utama:** `packaging/windows/LivePlay.iss`, `packaging/release-folder.mjs`, `tests/installer-config.test.ts`, plan aplikasi Windows, TODO, dan SRS 12.
- **Keputusan/dampak:** Setup tetap memakai metadata versi yang sama dengan manifest, tetapi field versi resource Windows harus numerik. Inno Setup 6 tidak menerima directive `VersionInfoComments`; metadata Git commit tidak dicantumkan di resource installer.
- **Pemeriksaan:** `npm run build:setup` lulus: `pnpm check`, bundle build, 694/694 tes, portable smoke test, staging, dan kompilasi Inno Setup 6.7.3. File setup dan `SETUP-SHA256.txt` dibuat; SHA-256 hasil hitung ulang cocok. Tes installer terarah 4/4 lulus dan `git diff --check` lulus.
- **Artefak lokal:** `releases/LivePlay-v0.9.0-beta.7.38__wb-v5.0.0-beta.8_pp-v3.3.0__20270101-1705/LivePlay-Setup-v0.9.0-beta.7.38.exe`.
- **Batasan:** Hanya build dan portable smoke test yang terbukti. Installer belum dijalankan; install/update/uninstall, shortcut, retensi data, tampilan DPI, akun admin/standar, HTTPS/UAC, dan UAT CEF masih belum diuji. Aset resmi installer belum ada; wizard default Inno Setup digunakan.
- **Langkah berikutnya dan syarat lulus:** Uji instalasi, peluncuran shortcut, upgrade, uninstall dan retensi `%LOCALAPPDATA%\\.liveplay` pada Windows x64 akun standar/admin; pastikan aplikasi berjalan tanpa Node di PATH dan cek UI wizard pada DPI normal/tinggi. Jangan tandai tahap selesai sampai bukti tiap jalur dicatat.

## Serah Terima 2027-01-01 — Source pipeline installer Inno Setup

- **Selesai:** Menambahkan `packaging/windows/LivePlay.iss`, konfigurasi compiler/versi Windows, dan perintah `npm run build:setup` (`pnpm build:setup` juga bisa). Jalur memakai payload Node 24 x64 yang sudah di-stage, metadata manifest, install per-user, shortcut Start Menu/Desktop, tawaran launch, serta `SETUP-SHA256.txt`. `pnpm build:release` tetap portable dan tidak memerlukan Inno Setup. Data `%LOCALAPPDATA%\.liveplay` tidak disentuh oleh installer/uninstaller.
- **ID terkait:** `P27`, `S30-01`.
- **File utama:** `packaging/windows/LivePlay.iss`, `packaging/installer-config.ts`, `packaging/release-folder.mjs`, `package.json`, `tests/installer-config.test.ts`, `docs/WINDOWS.md`, TODO dan SRS 12.
- **Keputusan/dampak:** Inno assets khusus belum tersedia, jadi Setup memakai aset wizard bawaan (tanpa placeholder). Build awal di sesi berikutnya mengungkap directive metadata Inno yang invalid; perbaikan dan hasil kompilasi terbaru dicatat pada serah terima terbaru di atas.
- **Pemeriksaan:** Pada serah terima ini, tes source dan pemeriksaan awal lulus; kompilasi belum dijalankan saat catatan dibuat. Bukti hasil build terbaru ada pada serah terima paling atas.
- **Langkah berikutnya dan syarat lulus:** Build `.exe` kini lulus. Langkah tersisa adalah instalasi, update, uninstall, retensi data, DPI dan UAT seperti serah terima terbaru.

## Serah Terima 2027-01-01 — Tab Pengaturan Aplikasi dan tema Dashboard

- **Selesai:** Menambahkan tab global **Pengaturan Aplikasi**, pilihan tema Terang/Gelap yang langsung berlaku dan tersimpan di localStorage, serta fallback Terang bila storage gagal. Tab Settings tersedia tanpa bergantung pada game. Iframe preview/game tidak menerima atribut tema Dashboard. Panel HTTPS sengaja hanya menampilkan **Belum tersedia**; helper/setup sertifikat belum dibuat.
- **ID terkait:** `P27`, `S30-03`, `S30-04`.
- **File utama:** `apps/dashboard/index.tsx`, `app-settings.tsx`, `dashboard-theme.ts`, `theme.css`, `components/sanjung-bank-io.tsx`, `scripts/browser.mjs`, `tests/dashboard-theme.test.ts`, `tests/dashboard-multigame.test.ts`, `docs/TODO.md`, SRS 12, dan [plan aplikasi Windows](plans/plan-aplikasi-windows-pengaturan-https-tema.md).
- **Keputusan/dampak:** Tema hanya preferensi operator per browser, default tetap terang, dan tidak memodifikasi preset/game/siaran. Status HTTPS pada panel Settings tidak mengklaim sertifikat maupun listener aktif. Penambahan navigasi tidak mengubah nomor tab game.
- **Pemeriksaan:** `pnpm check` lulus; `pnpm test` dengan `$env:NODE_OPTIONS='--use-system-ca'` lulus (690/690); `pnpm build` lulus; `pnpm e2e` lulus, termasuk klik kedua tema, persistensi reload, isolasi iframe, pemilihan tab simulator, dan alur lama; tes terarah tema/multigame 19/19 lulus; `git diff --check` lulus. Review visual browser lokal mencakup Settings, Gameplay dan Dialog & Reaksi; residu kontras pada ringkasan koin dan bank S.A.N.J.U.N.G. diperbaiki.
- **Batasan:** Audit visual seluruh panel/modal/status/focus dalam dua tema dan UAT pemilik masih terbuka. Hasil ini browser simulator lokal, bukan bukti HTTPS CEF atau TikTok LIVE.
- **Langkah berikutnya dan syarat lulus:** Pemilik validasi tab Pengaturan Aplikasi pada `http://127.0.0.1:3212/dashboard`, ganti tema dan reload, lalu periksa keterbacaan di tab lain. Lulus bila tampilan operator nyaman, preferensi bertahan, dan game 9:16 tidak berubah; setelah UAT, lanjut audit visual penuh sebelum implementasi setup HTTPS.

## Serah Terima 2027-01-01 — Rincian aset dan skrip Inno Setup

- **Selesai:** Membandingkan plan/SRS/TODO P27/S30 dengan `D:\INTISARI_SHORTMOVIE\installer.iss` dan aset aslinya; menambahkan alur compiler LivePlay, mapping payload/metadata/shortcut/launch, serta batas uninstall/user-data.
- **Temuan pembeda:** Referensi memasang PyInstaller dari `dist\intisariShortMovie`, versi hardcoded, Desktop shortcut opsional, VC++ redist optional, dan menghapus seluruh `{app}` saat uninstall. LivePlay harus mengemas staged folder Node portable dan data `%LOCALAPPDATA%\.liveplay` tetap terpisah. File yang disebut sebagai `D:\INTISARI\_SHORTMOVIE\installer.iss` ternyata berada di `D:\INTISARI_SHORTMOVIE\installer.iss`.
- **Bukti aset:** `assets\wizard.bmp` berukuran 164×314 dan `assets\wizard_small.bmp` 55×55; script juga menunjuk `assets\logo.ico`. Ukuran dan nama direkam sebagai pola rujukan, bukan disalin ke produk LivePlay.
- **Batasan:** Aset belum dibuat dan tidak ada skrip installer runtime; ini spesifikasi, bukan kandidat setup.
- **Langkah berikutnya dan syarat lulus:** Bangun spike installer dari staged release dan aset resmi; `build:release` harus menghasilkan Setup berulang, memasang shortcut, menangani install/update/uninstall per-user tanpa menyentuh data, dan visual aset lolos pemeriksaan DPI. Setup tidak menjalankan pemasangan CA secara otomatis.

## Serah Terima 2027-01-01 — Rencana aplikasi Windows, HTTPS lokal, dan tema

- **Selesai:** Memetakan build aktual dan menulis TARGET `P27` / `S30`: installer Windows `.exe`, tab global Pengaturan Aplikasi, setup HTTPS lokal satu kali melalui helper terbatas, status yang membedakan sertifikat siap dari listener aktif, dan tema Dashboard terang/gelap. Rincian tahap serta radius file ada di [plan](plans/plan-aplikasi-windows-pengaturan-https-tema.md), kebutuhan di [SRS 12](srs/12-aplikasi-windows-pengaturan-tema-dan-https.md).
- **Selisih aktual vs target:** Saat ini `build:release` membuat folder rilis, skrip setup mengandalkan `mkcert` di PATH dan menulis cert di root clone, server hanya membaca cert pada startup, helper setup belum dipaketkan, dan Dashboard belum memiliki tema gelap. TODO menandai semua fitur sebagai belum dikerjakan.
- **Keputusan:** Dashboard tidak mendapat akses menjalankan command arbitrer. Target cert/key berada di `%LOCALAPPDATA%\.liveplay\certs`; setup terulang idempotent; UAC diminta saat setup perlu trust, bukan pada peluncuran biasa. Tema default terang, tersimpan per browser, dan tidak memengaruhi `/game` atau preview 3D.
- **Pemeriksaan:** Review silang `release-folder.mjs`, `stage.ts`, `setup-local-https.mjs`, `local-https.ts`, navigasi `index.tsx`, `theme.css`, serta tes HTTPS aktual; `git diff --check` dan tautan dokumen diperiksa. Tidak mengubah runtime.
- **Batasan:** Inno Setup dan bundel Node 24 sudah tercatat di backlog; metode pemaketan mkcert, mekanisme trust untuk akun standar/UAC dengan kredensial admin lain, serta migrasi cert legacy masih harus dibuktikan. Belum ada build installer atau UAT CEF.
- **Langkah berikutnya dan syarat lulus:** Selesaikan Gate Tahap 1 plan dengan spike installer dan bukti trust CA pada akun Windows yang menjalankan LIVE Studio; baru lanjut implementasi helper/API status dan UI.

## Serah Terima 2027-01-01 — Integrasi `dev` ke `feature/panjat-pinang-dev`

- **Selesai:** Menggabungkan `origin/dev` ke branch fitur aktif. Integrasi menggabungkan 7 commit yang hanya ada di `dev` dan mempertahankan 10 commit fitur yang sebelumnya hanya ada di branch Panjat Pinang. Merge otomatis bersih; enam file yang diubah kedua branch menyatu tanpa konflik teks.
- **Cakupan utama dari `dev`:** jeda antar penyajian dan shot kamera Warung Bakso, pengecualian VIP dari jeda reguler, rotasi dialog tanpa pengulangan per sesi, SRS/plan terkait, tes serta perubahan visual Warung. Fitur sesi istirahat Panjat Pinang tetap ada.
- **File area bersama yang ditinjau:** `apps/dashboard/games/warung-bakso/workspace.tsx`, `apps/server/tts.ts`, `games/registry.ts`, `packaging/stage.ts`, `docs/SRS.md`, dan `docs/STATUS.md`.
- **Pemeriksaan:** `pnpm check`, `pnpm test` (687/687), `pnpm build`, `node --test tests/packaging.test.ts` (2/2), `pnpm e2e`, audit interaksi Panjat Pinang (16 kasus termasuk Anti-Static), audit Warung Bakso (25 kasus termasuk Anti-Static), dan `git diff --check` lulus. Tes jaringan dijalankan dengan `NODE_OPTIONS=--use-system-ca` agar Node memakai root CA Windows.
- **Batasan:** Hasil dari simulator dan browser lokal; TikFinity LIVE serta UAT pemilik belum dilakukan. Berkas lokal `Administrator Windows PowerShell.txt` tidak disentuh.
- **Langkah berikutnya dan syarat lulus:** Tinjau hasil integrasi di branch fitur dan lakukan UAT gabungan Warung Bakso/Panjat Pinang. Merge ke `main` tetap menunggu UAT pemilik dan perintah eksplisit.

## Serah Terima 2027-01-01 — Analisis mangkuk VIP dan rencana kamera layanan

- **Selesai:** Memetakan penyebab prop mangkuk VIP yang tidak menempel pada Koki, kemunculan meal meja VIP sebelum order disajikan, shot VIP yang baru dimulai setelah delivery selesai, serta syarat teguran S08. Menulis [plan mangkuk dan kamera layanan](plans/plan_warung-handoff-mangkuk-kamera-layanan-s08.md) dengan alur hero pickup, pengikutan penerima ke 12 kursi, shot teguran, prioritas kamera, daftar berkas, dan syarat uji. **Belum ada perubahan runtime.**
- **ID terkait:** `P19`, `P25`, `S08`, `S15`, `WB-VIP-ORDER-AT-SEAT`, `WB-SERVE-CAMERA`; rancangan `WB-SERVE-HANDOFF-CAM`.
- **File utama:** plan tersebut dan `docs/STATUS.md`. Bukti sumber: `apps/renderer/chef.ts`, `index.ts`, `camera.ts`, `layout.ts`, `games/warung-bakso/play.ts`, `vip.ts`, `types.ts`.
- **Keputusan/dampak:** Rencana memakai komposisi hero sementara di Auto-Cam agar mode Hero manual operator tetap punya arti. Mangkuk dipindah pada marker handoff authoritative, bukan berdasarkan waktu layar; antrean fisik boleh di luar frame tetapi HUD antrean tetap tampil. S08 mempertahankan syarat dan teks yang ada, hanya mendapat fokus kamera sementara. Kontrak ini masih rancangan, sehingga PRD/SRS dan versi runtime belum diubah.
- **Pemeriksaan:** Analisis kode dan tiga gambar pemilik; `git diff --check` serta tautan plan diperiksa. Tidak menjalankan build/tes runtime karena perubahan hanya dokumentasi.
- **Batasan:** Hipotesis prop terlepas didukung koordinat renderer; bukti frame-by-frame dan UAT LIVE Studio belum ada. Rute, durasi blend, dan safe zone tiap kursi masih harus dibuktikan saat implementasi simulator.
- **Langkah berikutnya dan syarat lulus:** Implementasikan tahap 1–2 plan dengan tes merah lebih dulu. Lulus bila mangkuk bergerak bersama tangan Koki sepanjang delivery VIP, meja VIP tidak memuat makanan sebelum handoff, dan satu order menghasilkan tepat satu sajian/skor/dialog tanpa merusak akses 30 detik.

## Serah Terima 2027-01-01 — VIP bebas dari jeda antar penyajian reguler

- **Selesai:** `serveIntervalSec` `0–120` kini hanya mengatur jarak antarsajian reguler/NPC. VIP yang sudah duduk tetap menjalankan delivery 4 detik tanpa menunggu jeda tambahan, dan sajiannya tidak menggeser clock jeda reguler. Label Gameplay menjelaskan cakupan baru; SRS VIP, SRS 29, PRD, indeks, dan plan diselaraskan.
- **ID terkait:** `P19`, `P26`, `WB-VIP-ORDER-AT-SEAT`, `WB-SERVE-INTERVAL-TTS`.
- **File utama:** `games/warung-bakso/play.ts`, `apps/dashboard/settings.tsx`, `tests/serve-interval.test.ts`, `tests/registry.test.ts`, `games/registry.ts`, `package.json`, `docs/PRD.md`, `docs/srs/warung-bakso/07-vip-meja-gift-one-coin.md`, `29-jeda-penyajian-dan-ucapan-pesanan.md`, `docs/plans/plan_warung-jeda-antar-penyajian.md`.
- **Keputusan/dampak:** Akses Mawar 30 detik dapat memuat order VIP berurutan tanpa jeda reguler 20 detik. Cooldown order masuk per penonton memang sudah dilewati untuk VIP aktif; gate follow, antrean maksimum tiga, timer hak duduk, delivery 4 detik, dan prioritas kamera/TTS tetap berlaku. Versi engine `0.9.0-beta.7.38`, plugin Warung Bakso `5.0.0-beta.8`; tidak ada perubahan API, SQLite, atau Panjat Pinang.
- **Pemeriksaan:** Dua tes regresi gagal pada implementasi lama, lalu `tests/serve-interval.test.ts` 6/6 lulus. `pnpm check` lulus, `pnpm test` 670/670 lulus dengan `NODE_OPTIONS=--use-system-ca`, `pnpm build` lulus, `tests/packaging.test.ts` 2/2 lulus, `pnpm e2e` lulus termasuk simpan aturan Gameplay, dan `npm run audit:interactions -- warung-bakso --json` exit 0 (seluruh kasus backend/DOM true, `wbPageErrors=0`, FYP-Safe true). `git diff --check` lulus.
- **Batasan:** UAT pada perangkat LIVE Studio pemilik belum dilakukan. Delivery VIP masih memerlukan 4 detik dan hanya berlangsung selagi hak duduk valid; gift scene, kursi, gate follow, antrean, serta antrean TTS dapat memengaruhi pengalaman visual/audio tanpa menambah jeda penyajian ini. Server/browser yang sudah berjalan perlu memuat build baru.
- **Langkah berikutnya dan syarat lulus:** UAT 9:16 pada perangkat pemilik dengan Mawar 1 koin, `serveIntervalSec=20`, dua order VIP sah, dan satu order reguler. Lulus bila VIP mendapat dua mangkuk selama saldo 30 detik, reguler tetap mengikuti jeda antarsajian reguler saja, dan shot/TTS menunjuk pelanggan yang tepat.

## Serah Terima 2027-01-01 — Menu jeda antar penyajian di Gameplay (riwayat Beta 7.37; cakupan VIP direvisi di atas)

- **Selesai:** Tab 3 Gameplay Warung Bakso memiliki `Jeda antar penyajian (detik)` `0–120`, bawaan `0`, terpisah dari cooldown pesanan per penonton. Satu batas waktu sukses bersama berlaku pada reguler, NPC, dan VIP. Reguler menunggu di `RECEIVING`; VIP delivery tetap tercatat. Nilai live langsung berlaku tanpa reset; pause membekukan clock dan reset membersihkan waktu sajian sebelumnya.
- **ID terkait:** `P26`, `WB-SERVE-INTERVAL-TTS`, `P25`, `S15`.
- **File utama:** `games/warung-bakso/preset.ts`, `serving-shot.ts`, `play.ts`, `vip.ts`, `games/registry.ts`, `apps/dashboard/config.ts`, `settings.tsx`, `games/warung-bakso/workspace.tsx`, `tests/serve-interval.test.ts`, `tests/live-settings.test.ts`, `tests/dashboard-multigame.test.ts`, `scripts/browser.mjs`, [plan](plans/plan_warung-jeda-antar-penyajian.md), dan SRS 29.
- **Keputusan/dampak:** Batas dihitung dari *sajian selesai*, bukan order diterima; sajian pertama langsung boleh selesai. Perubahan nilai di tengah jeda dihitung dari waktu sukses terakhir. Shot kamera tetap 3 detik dan TTS V5 tetap mengikuti Director/bank. Versi engine `0.9.0-beta.7.37`, plugin `5.0.0-beta.7`. Tidak ada perubahan SQLite schema, format TikFinity, atau Panjat Pinang.
- **Pemeriksaan:** Tes target gagal lebih dulu pada kontrol/validasi/jarak sajian; setelah perbaikan `pnpm check` lulus, `pnpm test` 668/668 lulus dengan `NODE_OPTIONS=--use-system-ca` (sertifikat HTTPS lokal Windows), `pnpm build` lulus, `tests/packaging.test.ts` 2/2, `pnpm e2e` termasuk simpan field `12` melalui browser lulus, `npm run audit:interactions -- warung-bakso --json` exit 0 dengan backend/DOM true, `wbPageErrors=0`, frame diff 99,42%, FYP-Safe true. `git diff --check` lulus.
- **Batasan:** Browser/server yang sudah berjalan sebelum build perlu memuat bundle baru; UAT pada perangkat LIVE Studio pemilik belum dilakukan. Jeda ini tidak menjamin tiap sajian mendapat ucapan V5 dan dapat membuat shot kamera sajian berdekatan dilewati. Ucapan kuota follow di SRS 29 masih rancangan.
- **Langkah berikutnya dan syarat lulus:** UAT 9:16 pada perangkat pemilik dengan nilai `0`, `12`, dan perubahan live saat antrean berisi order reguler/VIP. Lulus bila urutan sajian berjarak sekurangnya nilai yang dipilih, semua order tetap tersimpan, kamera kembali normal, dan audio tidak menyebut pembeli yang salah.

## Serah Terima 2027-01-01 — Shot kamera saat sajian Koki berhasil

- **Selesai:** `servingShot` diterbitkan hanya setelah sajian reguler berhasil mendapat kursi atau delivery VIP selesai. Event berisi ID, target, jenis, sisa 3 detik waktu game, dan ID dialog V5 bila benar-benar terpilih. Auto-Cam membuat shot medium Koki-pembeli dengan framing teruji 9:16; manual/Auto-Cam OFF/gift/closing didahulukan, event terhalang dilewati, event berdekatan tidak mengganti shot aktif. Pose Koki reguler tetap aktif selama shot. Fallback TTS HUD/server V5 OFF kini mengacu pada sajian sukses, sehingga `RECEIVING` tertahan tidak berbicara prematur.
- **ID terkait:** `P25`, `WB-SERVE-CAMERA`, `WB-SERVE-INTERVAL-TTS`, `S15`, `S25`.
- **Radius dampak:** Tipe snapshot game dan klien, state Warung Bakso, renderer kamera/Koki/HUD, TTS server, stage paket Windows, versi plugin/engine, tes dan dokumen. Tidak ada endpoint, konfigurasi Dashboard, format TikFinity, SQLite, atau logika Panjat Pinang baru.
- **File utama:** `games/warung-bakso/serving-shot.ts`, `play.ts`, `types.ts`, `packages/client/index.ts`, `apps/renderer/camera.ts`, `index.ts`, `hud.ts`, `apps/server/tts.ts`, `packaging/stage.ts`, `tests/warung-serving-camera.test.ts`, `tests/hud.test.ts`, `tests/server-tts.test.ts`, `docs/plans/plan_warung-shot-penyajian-koki-pembeli.md`, dan SRS 29.
- **Keputusan/dampak:** Shot 3 detik mengikuti clock game dan membeku saat jeda. Gift yang menutup shot membuatnya dilewati, bukan diputar terlambat. V5 tetap mengikuti pemilih bank/Director; kamera tidak menjamin tiap sajian punya TTS. Versi engine menjadi `0.9.0-beta.7.36`, plugin Warung Bakso `5.0.0-beta.6`.
- **Pemeriksaan:** TDD melihat dua tes sasaran gagal sebelum implementasi. `pnpm check` lulus; `pnpm test` 664/664 lulus dengan `NODE_OPTIONS=--use-system-ca` (tanpa opsi itu 19 tes HTTPS gagal verifikasi sertifikat lokal); `pnpm build` lulus; tes visual terarah 22/22; `node --test tests/packaging.test.ts` 2/2; `pnpm e2e` lulus; `npm run audit:interactions -- warung-bakso --json` exit 0 dengan backend/DOM true, `wbPageErrors=0`, frame diff 99,40%, dan FYP-Safe true; `git diff --check` lulus.
- **Batasan:** UAT audio/video pada LIVE Studio/perangkat pemilik belum ada. Shot VIP terjadi setelah delivery selesai, sehingga kamera memperlihatkan Koki dan pembeli tetapi animasi berjalan Koki ke meja sudah terjadi sebelumnya. TTS V5 dapat dilewati jika Director/pool tidak menerima kalimat. Jeda global antar penyajian dan ucapan kuota follow di SRS 29 masih rancangan.
- **Langkah berikutnya dan syarat lulus:** UAT simulator 9:16 dan perangkat LIVE Studio untuk sajian reguler, VIP, gift bersamaan, kamera manual, jeda/lanjut, dan TTS ON/OFF; lulus bila kamera kembali ke mode operator, tidak memotong karakter/teks, dan ucapan yang terdengar menunjuk pelanggan yang baru disajikan. Setelah itu bahas kebutuhan jeda global/ucapan kuota yang masih terbuka di SRS 29.

## Serah Terima 2027-01-01 — Pemetaan kamera pada momen penyajian

- **Selesai:** SRS 29 kini membedakan pose Koki pada counter dari kamera: `RECEIVING` memang membuat Koki menjangkau/menyiapkan mangkuk, tetapi kamera belum mengikuti target penyajian. SRS menambahkan rancangan shot Koki-pembeli, sinkron event ucapan, batas prioritas kamera, kondisi batal, dan keputusan terbuka.
- **ID terkait:** `WB-SERVE-INTERVAL-TTS`, `S15`, `S25`, `WB-SANJUNG-SESSION-ROTATION`.
- **File utama:** `docs/srs/warung-bakso/29-jeda-penyajian-dan-ucapan-pesanan.md`.
- **Keputusan/dampak:** Rancangan shot baru berjalan di mode Auto, menghormati mode manual, serta menunggu/membatalkan diri terhadap gift cinematic/closing; ini belum perubahan runtime. Tetap perlu menentukan keterikatan pada toggle Auto-Cam, durasi shot, dan kebijakan retry.
- **Pemeriksaan:** Cocokkan baseline dengan `apps/renderer/index.ts`, `chef.ts`, `camera.ts`, dan `games/warung-bakso/play.ts`; `git diff --check` lulus. Perubahan dokumentasi saja, tanpa build.
- **Batasan:** Belum ada visual kamera tracking atau UAT; isi tambahan masih proposal.
- **Langkah berikutnya dan syarat lulus:** Pemilik melengkapi pilihan shot/durasi dan aturan ketika bersamaan dengan gift. Lulus implementasi bila shot hanya muncul pada target `RECEIVING` yang sah, caption/TTS terkait event yang sama, override manual/gift tertib, serta pembatalan dan pemulihan kamera teruji.

## Serah Terima 2027-01-01 — SRS jeda penyajian dan ucapan pesanan

- **Selesai:** Menambahkan SRS draft yang memetakan alur order aktual dari penerimaan sampai selesai, cooldown per penonton, prioritas layanan reguler, lane delivery VIP, gate follow `0/2/unlimited`, kategori TTS dan kondisi yang menahan/meniadakan ucapan. Bagian rancangan memisahkan jeda global baru dan ucapan kuota dari perilaku yang sudah berjalan.
- **ID terkait:** `WB-SERVE-INTERVAL-TTS`, `WB-BAKSO-FOLLOW-GATE`, `WB-ORDER-PRIORITY`, `WB-SANJUNG-SESSION-ROTATION`.
- **File utama:** `docs/srs/warung-bakso/29-jeda-penyajian-dan-ucapan-pesanan.md`, indeks `docs/srs/warung-bakso/README.md`, dan `docs/SRS.md`.
- **Keputusan/dampak:** Dokumen menandai rancangan sebagai belum diterapkan. Temuan aktual: cooldown `Jeda pesanan` hanya membatasi order baru per user; belum ada jeda global penyajian. Jalur reguler dan VIP punya jalur terpisah. `BAKSO_FOLLOW_REQUIRED` saat ini bisa menyebut dua order bebas juga pada konfigurasi limit `0`; belum diperbaiki.
- **Pemeriksaan:** Fakta dicocokkan dengan `play.ts`, `order-gate.ts`, `vip.ts`, dan preset; tautan indeks dicek; `git diff --check` lulus. Tidak ada perubahan kode/runtime, jadi build tidak dijalankan.
- **Batasan:** Kebijakan apakah jeda baru mencakup lane VIP, titik hitung interval, ucapan saat kuota tercapai, serta detail tambahan pemilik masih terbuka. Dokumen ini bukan bukti implementasi atau UAT.
- **Langkah berikutnya dan syarat lulus:** Pemilik menambahkan kondisi/aturan yang diinginkan ke rancangan. Sebelum implementasi, sepakati cakupan interval dan pemicu ucapan; lulus implementasi bila acceptance criteria SRS 29 dan tes jalur tepi terkait terpenuhi.

## Serah Terima 2027-01-01 — Rotasi dialog S.A.N.J.U.N.G. tanpa pengulangan per sesi

- **Selesai:** Dialog hasil bank SQLite dan kombinasi fragmen Warung Bakso dicatat melalui fingerprint template dan teks render. Kandidat terpakai tidak dikeluarkan ulang lintas kategori selama sesi; bila pool eligible habis, pemanggilan dilewati. Tone aktif diprioritaskan lalu kandidat tone lain boleh dipakai sesudahnya. Duet yang teks balasannya telah dipakai tetap dapat menyajikan kalimat Koki unik, tanpa mengulang balasan. Kandidat reservasi baru dikonsumsi jika Director menerima ucapan.
- **ID terkait:** `WB-SANJUNG-SESSION-ROTATION`, `S22`, `S23`, `P15`.
- **Radius dampak:** Engine dialog bank, panggilan `say()` Warung Bakso, reset sesi core, mode V5 ON/OFF, seed/variasi/dialogue-store tanpa migrasi schema, evaluasi dialog, SRS Warung Bakso dan target PRD. Registry, game Panjat Pinang, endpoint bank, dan schema SQLite tidak berubah.
- **File utama:** `games/warung-bakso/dialogue-engine.ts`, `games/warung-bakso/play.ts`, `tests/dialogue-engine.test.ts`, `tests/dialogue-100.test.ts`, `tests/sanjung-v5.test.ts`, `tests/cta-regression.test.ts`, `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md`, `08-tap-layar-like-tts.md`, `28-follow-gated-order-dan-prioritas.md`, `docs/PRD.md`, dan plan [Rotasi Dialog S.A.N.J.U.N.G.](plans/plan_sanjung_rotasi-dialog-tanpa-pengulangan.md).
- **Keputusan/dampak:** Ledger hidup di memori dan mulai ulang hanya saat core menetapkan ID sesi baru; V5 OFF/ON tidak membuka ulang kalimat. Tidak ada fallback pengulangan. Filter kategori, sub-intent, room band, panjang, keselamatan teks, dan CTA tetap berlaku; pool sempit dapat habis lebih cepat daripada 100 pilihan. `cooldown_sec` dipertahankan untuk kompatibilitas tetapi bukan izin reuse dalam sesi.
- **Pemeriksaan:** Tes rotasi/CTA/VIP terarah lulus (52/52); `pnpm check` lulus; `pnpm test` lulus (658/658 dengan `$env:NODE_OPTIONS='--use-system-ca'`); `pnpm build` lulus; `pnpm e2e` lulus; `node --test tests/packaging.test.ts` lulus (2/2); `git diff --check` lulus.
- **Batasan:** Bukti otomatis mencakup simulasi seleksi 100 kalimat unik per kategori pada konteks luas. Kategori/sub-intent/room-band yang memiliki kandidat lebih sedikit tetap dapat habis dan dilewati. Belum membuktikan audio terdengar pada perangkat LIVE atau TikFinity pemilik.
- **Langkah berikutnya dan syarat lulus:** Commit/push ke `dev` dan cocokkan SHA lokal dengan `origin/dev`. Sesudahnya UAT simulator 10–15 menit memakai beberapa kategori dan `npm run eval:report -- warung-bakso`; lulus bila teks terpilih pada satu session ID tidak memiliki pengulangan. UAT audio LIVE tetap terpisah dan memerlukan bukti playback perangkat.

## Serah Terima 2027-01-01 — Kartu antrean Panjat Pinang diturunkan

- **Selesai:** Kartu `.pp-queue` diturunkan dari `bottom:13%` ke `bottom:10.5%` agar jaraknya lebih aman dari CTA/TTS di tengah bawah, tanpa mengubah lebar, sisi kanan, atau isi antrean.
- **ID terkait:** `S28`, `PP-SAFE-ZONE`.
- **File utama:** `apps/renderer-panjat/style.css`, `tests/panjat-standard-sync.test.ts`.
- **Pemeriksaan:** Tes safe-zone Panjat Pinang dan `git diff --check` dijalankan; build/audit visual dilakukan sebelum commit.
- **Batasan:** Ini mengatur posisi kartu HUD, bukan posisi karakter antrean 3D. Validasi visual manusia pada Browser Source/LIVE Studio tetap diperlukan pada rasio 9:16.
- **Langkah berikutnya dan syarat lulus:** Pastikan CTA/TTS terbaca tanpa tertutup kartu antrean pada pratinjau 9:16, baik saat daftar pendek maupun penuh.

## Serah Terima 2027-01-01 — Tab Gameplay dan Sesi Istirahat Panjat Pinang

- **Selesai:** Panel `Sesi Istirahat` dipindahkan dari bagian atas tab Gameplay menjadi tab Dashboard mandiri khusus Panjat Pinang. Tab `Gameplay` tetap menampilkan aturan gameplay sebagai panel pertama; tab istirahat mempertahankan kontrol dan penyimpanan `SessionBreakPanel`.
- **ID terkait:** `S26`, `PP-SESSION-BREAK`, `PP-LIVE-RULES-EXTENDED`.
- **File utama:** `apps/dashboard/index.tsx`, `apps/dashboard/games/panjat-pinang/workspace.tsx`, `apps/dashboard/games/generic-workspace.tsx`, `apps/dashboard/games/warung-bakso/workspace.tsx`, `tests/dashboard-multigame.test.ts`.
- **Keputusan/dampak:** Sidebar menampilkan `Sesi Istirahat` hanya saat game Panjat Pinang aktif. Tipe tab lintas workspace menerima nilai `break` supaya Dashboard tetap type-safe; Warung Bakso dan game generic tidak merender panel istirahat. Tidak ada perubahan kontrak server, state game, atau database.
- **Pemeriksaan:** `pnpm check` lulus; tes Dashboard/Panjat lulus; `git diff --check` lulus. Build dan browser smoke test dijalankan sebelum commit.
- **Batasan:** UAT manual pada browser pemilik belum dilakukan; urutan nomor sidebar lama untuk Dialog/Audio/Simulator dipertahankan agar paritas tab lintas game tidak berubah.
- **Langkah berikutnya dan syarat lulus:** Muat ulang Dashboard Panjat Pinang, pilih `3. Gameplay`, lalu `4. Sesi Istirahat`; lulus bila masing-masing panel hanya menampilkan pengaturan yang sesuai dan penyimpanan istirahat tetap berlaku pada pergantian sesi berikutnya.

## Serah Terima 2027-01-01 — Integrasi SRS 08 Panjat Pinang 3.3.0

- Implementasi menghubungkan reservasi tiket, HADIR 15 detik, countdown 3–2–1, panggilan ulang berbayar sekali, dan pergantian melalui HANDOVER. Seluruh entry point peserta nyata menggunakan alur tersebut.
- Panel Sesi Istirahat menyimpan interval 1–10 giliran dan target tap minimal 1.000 dengan kenaikan. Target yang gagal membuka komentar pengganti unik per akun. Hasil ditampilkan 2 detik. Operator dapat memilih komentar untuk dibacakan, memperpanjang atau melanjutkan antrean melalui API host yang memvalidasi sesi dan ID istirahat.
- Snapshot, HUD, model pemanjat, ajakan follow dan kategori SQLite MC_CALL/MC_BREAK/MC_BREAK_COMMENTS/MC_READ_COMMENT diselaraskan. Klip TTS terikat fase dan hasil sintesis kedaluwarsa dibuang. API host dan metadata TTS bersama tetap diuji bersama game lain.
- ID kebutuhan PP08-01–PP08-06. Rincian berkas serta radius dampak tercatat pada [rencana integrasi](plans/plan-panjat-pinang-srs08.md). SRS 01–06, 08 dan indeks master diperbarui.
- Pemeriksaan Linux mencakup pnpm check dan pnpm build, seluruh suite pnpm test 667/667 pada run akhir, browser Dashboard yang sudah ada, browser baru scripts/test-panjat-session.mjs, serta audit-interactions Panjat Pinang 16/16 tanpa error halaman. Tes regresi mencakup pause/reset, penolakan sesi lama, bonus tiket berbayar, serta nilai dorongan gift Tier 1 yang masuk selama countdown. Tes packaging lulus.
- Sesi istirahat bawaan nonaktif untuk preset lama. Konfirmasi HADIR berlaku untuk peserta nyata. Fitur Tanya Jawab MC berbantuan AI mengikuti TODO terpisah.
- UAT perangkat Windows, batching dan latensi event TikFinity LIVE aktual, serta audio provider/perangkat operator masih terbuka. Langkah berikutnya adalah UAT matriks SRS 08. Syarat lulus mencakup respons peserta tepat waktu, satu panggilan ulang tiket berbayar, kelanjutan antrean saat chat sepi, dan audio tidak tertinggal ketika istirahat selesai.

## Serah Terima 2027-01-01 — Fondasi kontrol sesi SRS 08 Panjat Pinang

- **Selesai:** Modul domain `session-control.ts` untuk panggilan HADIR, countdown, jadwal istirahat, target tap meningkat, komentar pengganti, timeout, aksi operator ber-ID dan reset. Ditambahkan 5 tes perilaku dan daftar packaging runtime.
- **ID terkait:** PP08-01–PP08-06, terbatas fondasi transisi. Integrasi game dan antarmuka masih pending.
- **Rencana dan radius dampak:** [Rencana SRS 08](plans/plan-panjat-pinang-srs08.md) memetakan tiket, runtime, preset, Dashboard, transport, renderer, TTS, simulator, packaging dan dokumen. Modul belum dipanggil oleh play.ts dan belum mengubah pengalaman LIVE.
- **Pemeriksaan:** pnpm check dan pnpm build lulus; 10 tes terarah termasuk packaging lulus; seluruh pnpm test setelah build lulus 655/655. Percobaan suite sebelum build gagal karena aset dist belum tersedia, sudah dipulihkan dengan build dan uji ulang. Review diff dan whitespace dilakukan sebelum commit.
- **Batasan:** Pengujian di Linux. Browser, Windows dan UAT LIVE untuk fitur baru menunggu integrasi runtime/UI. Pemilihan komentar TTS dan panggilan ulang tiket berbayar belum diimplementasikan.
- **Berikutnya:** Tahap 2 pada rencana menghubungkan reservasi tiket dan seluruh jalur assignNextClimber dengan kontrol sesi. Syarat lulus berupa tes entry point game, satu panggilan ulang gift/VIP, bonus tetap utuh, dan tidak ada giliran yang melompati HADIR/countdown.

## Serah Terima 2027-01-01 — Backlog Tanya Jawab MC Panjat Pinang

- **Selesai:** Mencatat fitur baru [Tanya Jawab MC berbantuan AI](TODO.md#tanya-jawab-mc-berbantuan-ai--panjat-pinang) sebagai item TODO terpisah. Cakupan meliputi kumpulan pertanyaan 3 menit, hingga tiga pilihan AI, antrean klip TTS, dan animasi bicara selama istirahat.
- **ID terkait:** PP08-01, PP08-03, PP08-05, dan PP08-06 sebagai dependensi.
- **Pemeriksaan:** Review Markdown dan whitespace penambahan. Dokumentasi backlog saja, tanpa tes runtime.
- **Berikutnya:** Integrasikan mode tersebut setelah fase istirahat tersedia. Lulus bila simulator membuktikan urutan klip dan giliran peserta tetap berjalan ketika AI atau TTS gagal.

## Serah Terima 2027-01-01 — Rancangan giliran dan istirahat Panjat Pinang

- **Selesai:** Menulis SRS PP08-01–PP08-06 untuk panggilan HADIR, jeda 3–2–1, panggilan ulang, kontrol istirahat setiap 1–10 giliran, target tap minimal 1.000 yang naik, komentar pengganti, dan ajakan follow.
- **File utama:** [SRS 08](srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md) dan [indeks Panjat Pinang](srs/panjat-pinang/README.md).
- **Pemeriksaan:** Review isi Markdown, pemeriksaan whitespace dokumen baru, dan resolusi enam tautan silang melalui GitHub. Tes runtime dan UAT belum dijalankan karena perubahan ini khusus spesifikasi.
- **Berikutnya:** Implementasikan transisi dan kontrol pada branch kerja Panjat Pinang. Lulus bila matriks penerimaan SRS 08 berhasil pada simulator dan perilaku event LIVE serta latensi panggilan dikonfirmasi lewat UAT.

## Serah Terima 2027-01-01 — SRS prioritas dialog dan TTS Warung Bakso

- **Selesai:** Menambahkan bagian 1.2 pada SRS Warung Bakso yang memetakan gerbang pemilihan dialog, respons komentar biasa, urutan pemeriksaan TTS, antrean VoiceRule terpisah, kapasitas/pembuangan item, dan batas klaim FIFO berdasarkan kode aktual.
- **ID terkait:** `S06`, `S21`, `S22`, `S23`, `S27`.
- **File utama:** `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md`.
- **Keputusan/dampak:** Dokumen menyatakan tidak ada antrean universal untuk semua komentar/dialog. Urutan pemutar TTS tidak menyamakan prioritas: VoiceRule diperiksa sebelum penutupan/reminder, sedangkan balasan komentar non-perintah dapat ditolak dan tidak ditunda.
- **Pemeriksaan:** Cocokkan rincian dengan `play.ts`, `director.ts`, `apps/server/tts.ts`, dan tes `other-chat-runtime`, classifier/keywords, `server-tts`; `git diff --check` lulus. Perubahan dokumentasi saja, tidak memerlukan build.
- **Batasan:** Belum UAT audio LIVE; dokumen ini bukan perubahan perilaku runtime.
- **Langkah berikutnya dan syarat lulus:** Commit/push ke branch aktif `dev`, verifikasi SHA remote. Lulus bila SRS menerangkan gerbang dan antrean aktual tanpa menyebut seluruh komentar sebagai FIFO.

## Serah Terima 2027-01-01 — Pengucapan VoiceRule melalui TTS

- **Selesai:** Menyambungkan hasil `voiceRuleEngine.evaluate()` ke antrean suara; sebelumnya server hanya menulis `[VoiceRule] ...` ke terminal. Neural/Azure disintesis backend dan browser memakai Web Speech API. Antrean dibuang jika sesi berhenti atau TTS OFF; saat OFF terminal sekarang menyebut pengaturan yang perlu diaktifkan. Kegagalan provider TTS dilaporkan dengan alasan tanpa menghentikan game.
- **ID terkait:** `S06`, `S21`, `S27`.
- **Radius dampak:** Event dispatch server, antrean/sintesis TTS, WS clip, pemutar browser, diagnostic terminal, tes TTS, SRS audio. Default `tts=false` tetap; fitur tidak menyalakan audio tanpa pengaturan operator.
- **Keputusan/dampak:** VoiceRule hanya diucapkan ketika toggle **Suara Ucapan (TTS)** aktif. Browser menerima teks, tanpa meminta berkas MP3; klip backend tetap memakai provider yang dipilih. Klip tidak tertinggal setelah TTS mati atau lifecycle dibersihkan.
- **Pemeriksaan:** Tes terarah TTS/server/browser/VoiceRule lulus (28/28); `pnpm check` lulus; `pnpm test` lulus (644/644); `pnpm build` lulus; `pnpm e2e` lulus; `node --test tests/packaging.test.ts` lulus (2/2); `git diff --check` lulus.
- **Batasan:** Pemutar perangkat dan koneksi TikFinity LIVE belum UAT.
- **Langkah berikutnya dan syarat lulus:** UAT simulator dengan TTS ON pada Neural/Browser dan TTS OFF; lulus bila ON mengucapkan sekali, OFF diam sambil memberi petunjuk, dan kegagalan provider tampak di terminal.

## Serah Terima 2027-01-01 — Integrasi `globalttscommentar` ke `dev`

- **Selesai:** Mengintegrasikan 9 commit branch `globalttscommentar` ke `dev`. Hasil diff awal dari merge-base mencakup 44 berkas (`+1.312/−99`); konflik disatukan dengan mempertahankan fitur `dev` yang lebih baru. Fitur masuk mencakup keyword chat non-command SQLite + balasan opt-in (default OFF) dan isi/visual siklus kampung Panjat Pinang 17-an, termasuk 102 seed dialog.
- **ID terkait:** `S22`, `S23`, `S28`, `S29`, `PP-VISUAL`, `PP-AUDIO-TTS`.
- **Radius dampak:** LiveRules/preset dan SQLite keyword Warung Bakso, endpoint dialog, panel S.A.N.J.U.N.G., runtime router/TTS; renderer, ambience, seed dialog, dan SRS Panjat Pinang; packaging, tes, dokumentasi. Pengaturan dialog lain, penghapusan panel impor Dashboard, micro-challenge, Modul 8, menu, dan kuota follow dari `dev` dipertahankan.
- **Keputusan/dampak:** Versi dinaikkan ke `0.9.0-beta.7.34` karena LiveRules/preset menerima sakelar baru. Balasan chat luar command OFF secara default; integrasi tidak mengaktifkan balasan tanpa tindakan operator.
- **Pemeriksaan:** `pnpm check` lulus; `pnpm test` lulus (641/641); `pnpm build` lulus; `pnpm e2e` lulus; `git diff --check` lulus. Dua pemanggilan `npm run audit:interactions -- <game> --json` exit 0 tetapi hanya mengeluarkan peringatan SQLite tanpa laporan JSON; hasil audit interaksi browser tidak diklaim.
- **Batasan:** Simulator lokal tidak membuktikan koneksi TikFinity LIVE atau UAT visual pemilik.
- **Langkah berikutnya dan syarat lulus:** Jalankan gate integrasi Windows lokal; lulus bila `pnpm check`, `pnpm test`, `pnpm build`, `pnpm e2e`, dan audit interaksi Panjat Pinang berhasil, serta seluruh SRS/status cocok dengan kode.

## Serah Terima 2027-01-01 — Opsi jatah order non-follower

- **Selesai:** Aturan Gameplay menyimpan tiga mode `nonFollowerOrderLimit`: `0` order bebas (wajib follow sejak order pertama), `2` (default; order ketiga wajib follow), atau `unlimited`. Syarat order dan prioritas layanan tetap independen; antrean tidak berubah dari VIP → follower → lainnya, FIFO per kelompok.
- **ID terkait:** `P24`, `WB-BAKSO-FOLLOW-GATE`, `WB-ORDER-PRIORITY`.
- **Radius dampak:** Kontrak Preset/LiveRules, POST `/api/live` dan status operator, Dashboard Gameplay, order gate serta jalur order reguler/VIP, tes, SRS P24. Skema SQLite tidak berubah: counter order diterima tetap mencatat ketiga mode.
- **File utama:** `games/warung-bakso/preset.ts`, `order-gate.ts`, `play.ts`, `games/registry.ts`, `apps/dashboard/config.ts`, `apps/dashboard/settings.tsx`, workspace Warung Bakso, tes follow-gated/live-settings/Dashboard, `docs/srs/warung-bakso/28-follow-gated-order-dan-prioritas.md`.
- **Keputusan/dampak:** Nilai default tetap aturan sebelumnya (`2`). Mode tanpa batas tidak menghapus audit counter. Perubahan live tidak reset sesi; prioritas follower tetap bekerja dalam semua mode.
- **Pemeriksaan:** TDD menambahkan tes mode sebelum implementasi dan melihatnya gagal pada gate yang masih hardcode dua. `pnpm check` lulus; tes terarah follow/Dashboard/API lulus (43/43); `pnpm test` lulus (628/628); `pnpm build` lulus; `pnpm e2e` lulus termasuk pemeriksaan tiga opsi pada tab Gameplay; `git diff --check` lulus.
- **Batasan:** Simulator/API saja; belum UAT di sesi TikFinity LIVE perangkat pemilik.
- **Langkah berikutnya dan syarat lulus:** UAT setelah push; opsi `0` menolak order non-follower pertama, `2` menolak mulai order ketiga, `unlimited` menerima order tanpa cek follow, dan FIFO prioritas tetap VIP → follower → lainnya.

## Serah Terima 2027-01-01 — Durasi makan dan gaya pose DINE_AND_DASH

- **Selesai:** Menutup TODO `eatDurationSec` dan perapian kontrol DINE_AND_DASH. Durasi makan dapat diatur 5–60 detik (default efektif 15 detik saat S08 aktif, 5 detik saat mati; NPC tetap 5 detik); reminder S08 tetap di 8/15 durasi dengan minimum 3 detik. Checkbox animasi diganti dropdown `random`, enam pose spesifik, dan `off` yang membuat jalur manual maupun timeout keluar normal tanpa penalti kabur.
- **ID terkait:** `P22`, `WB-MOD8-DASH`, `WB-MOD8-PAY`, `S26`, `S29`.
- **Radius dampak:** Preset/live rules Warung Bakso, POST `/api/live`, state makan dan teguran, pemilihan animasi/persistensi insiden SQLite, Dashboard Gameplay, SRS/PRD. Panjat Pinang dan schema SQLite tidak berubah. `dashAnimsEnabled` lama tetap diterima untuk preset lama; mode baru menjadi sumber keputusan dan menyelaraskan nilai kompatibilitas saat disimpan.
- **File utama:** `games/warung-bakso/dash-animation-config.ts`, `preset.ts`, `payment-policy.ts`, `play.ts`, `games/registry.ts`, `packaging/stage.ts`, `apps/dashboard/config.ts`, `apps/dashboard/settings.tsx`, tes Modul 8/Dashboard/live settings, `docs/srs/warung-bakso/06-payment-dine-dash.md`, `docs/PRD.md`.
- **Keputusan/dampak:** Nilai baru memengaruhi pelanggan yang mulai makan setelah pengaturan disimpan; pelanggan yang sedang makan mempertahankan timer awal. Pilihan pose khusus mengirim key pose yang sama ke snapshot dan incident log. Versi engine naik ke `0.9.0-beta.7.32` karena LiveRules menerima dua field baru.
- **Pemeriksaan:** Tes terarah Modul 8/Dashboard/API lulus (40/40; HTTPS lokal memakai `$env:NODE_OPTIONS='--use-system-ca'`); `pnpm check` lulus; `pnpm test` lulus (626/626); `pnpm build` lulus; tes packaging lulus (2/2); `pnpm e2e` lulus; `git diff --check` lulus.
- **Batasan:** Belum UAT visual/operasional di perangkat LIVE pemilik.
- **Langkah berikutnya dan syarat lulus:** UAT setelah commit/push; lulus bila tiga mode pose berperilaku sesuai, durasi baru berlaku ke pelanggan baru tanpa reset, serta sesi/SQLite lama tetap dapat dimuat.

## Serah Terima 2027-01-01 — Dua gaya alternatif Papan Menu 9:16

- **Selesai:** Audit tiga opsi aktual menemukan `book` benar-benar menampilkan buku/menu gift, sedangkan `ticker-compact` dan `minimal-fyp` sebelumnya hanya menyembunyikan buku tanpa pengganti. Kini ticker merotasi tiga kartu gift dinamis per halaman; minimal menampilkan satu dari enam perintah warung. Keduanya berganti tiap 6 detik waktu sesi.
- **ID terkait:** `S28`, `S29`, SRS visual Warung Bakso.
- **Radius dampak:** Kontrak `menuStyle`/LiveRules tidak berubah; server tetap menyimpan preset dan snapshot memuat `giftMenu` serta `liveSession.elapsedSec`. Renderer Warung Bakso dan pratinjau 9:16 memakai jalur yang sama. Panjat Pinang, DB, endpoint, dan nilai default tidak berubah. Pilihan `book` beserta struktur/styling-nya dipertahankan.
- **File utama:** `apps/dashboard/settings.tsx`, `apps/renderer/menu-book.ts`, `apps/renderer/style.css`, `tests/warung-menu-style-renderer.test.ts`, SRS visual Warung Bakso, README game, dan indeks `docs/SRS.md`.
- **Animasi:** Ticker memakai geser/fade panel dan kartu bertahap; minimal memakai fade/naik. `prefers-reduced-motion` mematikan gerak. Rotasi berbasis `elapsedSec` sehingga berhenti saat sesi dijeda. Ticker menampilkan fallback jika katalog gift kosong.
- **Pemeriksaan:** Tes renderer/menu terarah lulus (7/7); `pnpm check` lulus; `pnpm test` lulus (624/624 dengan `$env:NODE_OPTIONS='--use-system-ca'`); `pnpm build` lulus; tes packaging lulus (2/2); `pnpm e2e` lulus; `git diff --check` lulus.
- **Batasan:** Simulator dan tes browser memverifikasi konten/state, bukan penilaian visual oleh pemilik pada perangkat LIVE. Tidak ada perubahan versi karena kontrak tidak berubah.
- **Langkah berikutnya dan syarat lulus:** Commit/push ke branch `dev`, verifikasi SHA remote. UAT lulus bila mode default tetap menampilkan buku dua halaman; ticker menampilkan gift aktif tiga per halaman; minimal menampilkan perintah; dan kedua rotasi berhenti saat sesi dijeda.

## Serah Terima 2027-01-01 — Hapus panel impor khusus Gameplay Warung Bakso

- **Selesai:** Bagian **Impor Bank S.A.N.J.U.N.G.** di tab Gameplay dihapus. Tab Dialog & Reaksi tetap menyediakan pengelolaan bank; kontrol impor tidak lagi dirender pada Dashboard Warung Bakso. Endpoint dan validasi impor server tidak berubah.
- **ID terkait:** `S22`, `S23`, `S29`.
- **File utama:** `apps/dashboard/games/warung-bakso/workspace.tsx`, `apps/dashboard/games/warung-bakso/sanjung-panel.tsx`, `apps/dashboard/components/sanjung-bank-io.tsx`, `scripts/browser.mjs`, tes Dashboard, SRS Warung Bakso 05/README dan `docs/SRS.md`.
- **Keputusan/dampak:** Penghapusan panel menghilangkan akses impor JSON, prompt AI, izin kata, dan opsi nonaktif seed dari Dashboard Warung Bakso; data bank dan endpoint backend tidak dihapus.
- **Pemeriksaan:** TDD membuktikan tes lokasi panel gagal sebelum penghapusan. `pnpm check` lulus; `pnpm test` lulus (619/619); `pnpm build` lulus; `pnpm e2e` lulus, termasuk cek panel impor absen di kedua tab; `git diff --check` lulus.
- **Batasan:** Belum UAT pada browser pemilik.
- **Langkah berikutnya dan syarat lulus:** Commit/push ke branch aktif `dev` dan verifikasi SHA remote. UAT lulus bila tab Gameplay tidak menampilkan bagian/tombol impor dan Dialog & Reaksi tetap dapat mengelola bank.

## Serah Terima 2027-01-01 — Persistensi kontrol micro-challenge

- **Selesai:** Memperbaiki merge `/api/live` Warung Bakso agar `microChallengesEnabled` dan `microChallengeIntervalSec` ikut disimpan dalam preset server. Checkbox OFF tidak dicentang ulang ketika Dashboard membaca ulang status operator.
- **ID terkait:** `WB-SANJUNG-CHALLENGE`, `S26`, `S29`.
- **File utama:** `games/registry.ts`, `tests/live-settings.test.ts`, `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md`.
- **Reproduksi:** Tes API baru gagal sebelum perbaikan: setelah POST OFF, `/api/operator` masih mengembalikan `microChallengesEnabled: true`. Sebabnya merge preset tidak menyalin dua field challenge, walau `game.configure()` menerima nilai POST.
- **Pemeriksaan:** TDD mereproduksi `true !== false` dari `/api/operator` sebelum fix; sesudahnya tes terarah lulus (4/4). `pnpm check` lulus; `pnpm test` lulus (619/619); `pnpm build` lulus; `node --test tests/packaging.test.ts` lulus (2/2); `git diff --check` lulus.
- **Batasan:** Belum membuktikan UAT browser pada server 3210 pemilik; server yang sedang berjalan perlu memuat ulang source/build terbaru.
- **Langkah berikutnya dan syarat lulus:** Commit/push ke `dev`, verifikasi SHA remote. UAT lulus bila checkbox OFF tetap OFF setelah Simpan dan setelah Dashboard mengambil status operator ulang.

## Serah Terima 2026-12-31 — Panel impor bank S.A.N.J.U.N.G. di Gameplay

- **Selesai:** Kontrol pemilihan kategori untuk prompt, Salin Prompt AI, pilih file/tempel JSON, opsi izin kata dan nonaktif seed dipindahkan ke panel **Impor Bank S.A.N.J.U.N.G.** di tab Gameplay Warung Bakso. Tab Dialog & Reaksi tetap untuk kontrol suara dan kelola per kategori, edit, tambah, ekspor, serta kosongkan bank; tidak lagi menampilkan kontrol impor. Panjat Pinang memakai panel bank sebelumnya tanpa perubahan.
- **ID terkait:** `S22`, `S23`, `S29`.
- **Radius dampak:** Dashboard Warung Bakso, komponen BankIo bersama (mode khusus impor versus mode penuh Panjat Pinang), tes browser dan Dashboard, SRS per-game/master. API, SQLite, runtime ucapan, serta kontrak Panjat Pinang tidak berubah.
- **File utama:** `apps/dashboard/components/sanjung-bank-io.tsx`, `apps/dashboard/games/warung-bakso/sanjung-panel.tsx`, `apps/dashboard/games/warung-bakso/workspace.tsx`, `scripts/browser.mjs`, tes Dashboard, `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md`.
- **Pemeriksaan:** `pnpm check` lulus; `pnpm build` lulus; `pnpm test` lulus `618/618`; tes terarah Dashboard/S.A.N.J.U.N.G./impor/packaging lulus `32/32`; `pnpm e2e` lulus, termasuk impor dan dialog izin kata di Gameplay serta validasi bank setelah pindah ke Dialog & Reaksi; `git diff --check` lulus.
- **Batasan:** Verifikasi otomatis tidak menggantikan UAT pemilik untuk tata letak panel pada ukuran layar sasaran.
- **Langkah berikutnya dan syarat lulus:** UAT pemilik pada Dashboard untuk memastikan bagian impor berada di Gameplay dan panel tetap nyaman dipakai pada layar sasaran. Implementasi, tes browser lokal, dan build sudah lulus; tidak ada perubahan backend.

## Serah Terima 2026-12-31 — Badge timer VIP `MM:SS`

- **Selesai:** Nameplate VIP kini menampilkan badge `VIP · MM:SS` dari `vipRemainingMs` authoritative, dengan pembulatan ke atas untuk sisa pecahan detik. Badge memakai angka tabular dan kapsul kontras; kalkulasi safe-zone yang telah mengukur keseluruhan nameplate tetap mencakup baris timer. Tes formatter mencakup 30 detik, satu menit, pembulatan pecahan, cap 30 menit, dan nilai negatif.
- **ID terkait:** `WB-VIP-SEAT-ALL-6-GIFTS`, `WB-VIP-SEAT-1COIN`, `S18`.
- **File utama:** `apps/renderer/vip-label.ts`, `apps/renderer/index.ts`, `apps/renderer/style.css`, `tests/renderer.test.ts`, `docs/srs/warung-bakso/07-vip-meja-gift-one-coin.md`, `docs/SRS.md`.
- **Keputusan/dampak:** Tampilan mengambil saldo dari snapshot game dan tidak membuat timer klien terpisah. Maka jeda/antrean mengikuti timer runtime yang sama, sedangkan state VIP yang habis/keluar menghapus badge melalui jalur nameplate yang sudah ada.
- **Pemeriksaan:** Tes renderer/safe-zone/VIP/UI terkait lulus (35/35); `pnpm check`, `pnpm build`, dan `pnpm test` lulus (617/617); `node --test tests/packaging.test.ts` lulus (2/2); `git diff --check` lulus. `node scripts/audit-interactions.mjs warung-bakso --json` exit 0, tetapi tidak mengeluarkan laporan JSON (hanya peringatan SQLite), jadi bukti audit browser belum dapat diklaim.
- **Batasan:** Tes formatter dan simulator tidak membuktikan rendering pada perangkat LIVE pemilik. UAT visual 9:16 masih diperlukan.
- **Langkah berikutnya dan syarat lulus:** UAT pemilik pada preview 9:16 untuk memastikan nama/timer tetap terbaca dan tidak bertabrakan. Tes kode dan build lokal lulus; audit interaksi belum dapat diverifikasi karena skrip selesai tanpa mencetak laporannya.

## Serah Terima 2026-12-31 — Gaya Koki Custom Dinamis S.A.N.J.U.N.G.

- **Selesai:** Gaya custom dapat dibuat dari Dashboard sebagai slug lowercase tervalidasi (`2–32` karakter `[a-z0-9_-]` dengan awalan alfanumerik), dipakai sebagai `dialogueStyle`, dan ditampilkan otomatis dari tone aktif bank SQLite. Impor menormalisasi nama tone (contoh `Gen Z Gaul` → `gen-z-gaul`); engine memprioritaskan entri yang tone-nya cocok. Empat gaya bawaan dipertahankan.
- **ID terkait:** `S22`, `S23`, `WB-VOICE-PACK`, `WB-CUSTOM-STYLE`.
- **Radius dampak:** LiveRules/preset Warung Bakso, pemilih S.A.N.J.U.N.G. SQLite, endpoint daftar dialog, props Dashboard, tes dan SRS. Kontrol micro-challenge yang sudah ada tetap utuh; tidak mengubah skema tabel, Panjat Pinang, renderer, atau TTS transport.
- **File utama:** `games/warung-bakso/preset.ts`, `games/warung-bakso/dialogue-seed.ts`, `games/warung-bakso/dialogue-store.ts`, `games/warung-bakso/dialogue-engine.ts`, `games/warung-bakso/play.ts`, `apps/server/dialogue-routes.ts`, panel Dashboard S.A.N.J.U.N.G. dan `tests/dialogue-multigame-io.test.ts`.
- **Keputusan/dampak:** Nama display dinormalisasi ke slug agar konsisten antara pilihan operator, metadata SQLite dan filter engine. Engine memprioritaskan tone custom yang sama persis dan tetap memakai kandidat bank tersedia sebagai fallback; agar gaya custom terdengar, impor minimal satu entri aktif dengan tone tersebut. Versi naik ke `0.9.0-beta.7.31` karena kontrak `dialogueStyle` menerima slug custom.
- **Pemeriksaan:** `pnpm check` lulus; `pnpm build` lulus; `pnpm test` lulus `615/615`; tes terarah dialogue-multigame/S.A.N.J.U.N.G./V6 lulus `26/26`; `node --test tests/packaging.test.ts` lulus `2/2`; `npm run audit:interactions -- warung-bakso --json` lulus; `git diff --check` bersih. `games/warung-bakso/play.ts` `966` baris.
- **Batasan:** Gaya custom tanpa entri aktif tone sama akan fallback ke ucapan bank yang tersedia, sehingga gaya itu belum terdengar khusus sampai variasi ber-tone sama diimpor.
- **Langkah berikutnya dan syarat lulus:** Commit/push ke `dev` dan verifikasi SHA remote. UAT pemilik lulus bila gaya baru dari panel muncul sebagai pilihan, entri yang diimpor dengan tone sama terucap, dan empat gaya bawaan tetap berfungsi.

## Serah Terima 2026-12-31 — Kontrol Live Micro-Challenge Warung Bakso

- **Selesai:** `Aturan Gameplay (tanpa reset)` kini memuat sakelar mandiri micro-challenge (bawaan ON) dan interval minimum pembukaan-ke-pembukaan `60–600` detik (bawaan `120`). OFF membatalkan state dan efek bersih tertunda tanpa ucapan menang/kedaluwarsa palsu; V5, drama, antrean, dan sesi tidak ikut dimatikan. Interval berubah live tanpa reset; ON kembali menunggu interval penuh dan tidak memulihkan challenge lama. SRS mencatat lima jenis, termasuk `challenge-weather`.
- **ID terkait:** `WB-SANJUNG-CHALLENGE`, `S26`, `S29`.
- **Radius dampak:** preset dan validator Warung Bakso, LiveRules Dashboard, operator state, scheduler game, challenge HUD snapshot, tes dan SRS. Tidak mengubah SDK/transport, game Panjat Pinang, preview 9:16, CSS global, atau database.
- **File utama:** `games/warung-bakso/challenges.ts`, `games/warung-bakso/play.ts`, `games/warung-bakso/preset.ts`, `apps/dashboard/config.ts`, `apps/dashboard/settings.tsx`, `apps/dashboard/games/warung-bakso/workspace.tsx`, tes challenge/Dashboard, `docs/TODO.md`, SRS Warung Bakso 05 dan `docs/SRS.md`.
- **Keputusan/dampak:** Interval menjadi start-to-start, sehingga durasi aktif 30 detik dan hasil 5 detik termasuk hitungan. Tantangan pertama setelah sesi/reset tetap menunggu 20 detik; ON setelah OFF menunggu interval penuh. Versi naik ke `0.9.0-beta.7.30` karena kontrak LiveRules berubah.
- **Pemeriksaan:** `pnpm check` lulus; `pnpm build` lulus; `pnpm test` lulus `614/614`; `node --test tests/packaging.test.ts` lulus `2/2`; `npm run audit:interactions -- warung-bakso --json` lulus; tes terarah challenge/preset/Dashboard lulus `34/34`; `git diff --check` bersih. `games/warung-bakso/play.ts` tetap `964` baris.
- **Batasan:** Tes lokal tidak membuktikan operator UAT pada Dashboard/stream LIVE.
- **Langkah berikutnya dan syarat lulus:** Commit/push branch `dev`, verifikasi SHA remote sama dengan HEAD, lalu pemilik dapat UAT dengan mematikan challenge saat banner aktif; lulus bila banner hilang tanpa hasil palsu sementara dialog/drama V5 tetap berjalan, dan ON tidak membuka challenge sebelum interval penuh.

## Serah Terima 2026-12-31 — Impor Voice Pack S.A.N.J.U.N.G. 500 entri

- **Selesai:** Menerapkan patch voice pack: impor hingga 500 entri dengan batas body 512 KB, opsi opt-in menonaktifkan seed hanya pada kategori yang berhasil diisi, dan label dialog-variety yang lebih jelas. Seed tidak dihapus; game lain dan kategori yang tidak diimpor tetap berjalan.
- **ID terkait:** `S22`, `S23`, `WB-VOICE-PACK`.
- **File utama:** `apps/dashboard/components/sanjung-bank-io.tsx`, `apps/server/dialogue-routes.ts`, store dialog Warung Bakso/Panjat Pinang, `games/warung-bakso/dialogue-variety.ts`, `tests/dialogue-multigame-io.test.ts`, SRS 07 dan SRS Warung Bakso 05.
- **Keputusan/dampak:** Versi naik ke `0.9.0-beta.7.29`. Ditambah guard: daftar kategori kosong pada `disableSeeds` adalah no-op supaya tidak mematikan seluruh seed; tes mereproduksi kegagalan pada versi patch awal.
- **Pemeriksaan:** `pnpm check` lulus; `pnpm test` lulus (611/611; Windows memakai `$env:NODE_OPTIONS='--use-system-ca'`); `pnpm build` lulus; `node --test tests/packaging.test.ts` lulus (2/2); tes dialogue multi-game, S.A.N.J.U.N.G., dan Anti-Static lulus (17/17); `npm run audit:interactions -- warung-bakso` lulus. Hasil diff check dicatat setelah review final.
- **Batasan:** Impor JSON dan penonaktifan seed diuji lokal; belum ada UAT operator atau pengujian bank voice pack 500 kalimat asli.
- **Langkah berikutnya dan syarat lulus:** Commit/push ke `dev`, lalu cocokkan SHA remote dan periksa status; lulus bila verifikasi sinkron selesai. UAT Dashboard oleh pemilik masih dapat memeriksa checkbox replaceSeed dan impor paket voice pack nyata.

## Serah Terima 2026-12-31 — Fase A/B VIP enam gift Warung Bakso

- **Selesai:** Mengunci kontrak T1–T6 (`30/60/90/180/300/600` detik per unit; cap 1.800 detik) dan menerapkan keenam gift katalog. Karakter VIP yang sama langsung menuju kursi kosong atau menunggu FIFO; gift tidak memberi order/mangkuk gratis. Receipt dan gift scene menunggu karakter selesai berjalan ke kursi.
- **ID terkait:** `P19`, `P22`, `WB-VIP-SEAT-ALL-6-GIFTS`.
- **File utama:** `games/warung-bakso/gifts.ts`, `games/warung-bakso/vip.ts`, `games/warung-bakso/play.ts`, `tests/warung-vip.test.ts`, SRS Warung Bakso 03/06/07, enam SRS gift, `docs/PRD.md`, `docs/SRS.md`, `package.json`.
- **Keputusan/dampak:** Hanya kunci katalog enam gift unggulan membuka VIP; hadiah lain pada tier yang sama tidak. Corgi dikoreksi menjadi 299 koin T4. Durasi gift ditambah menurut tier dan count, tetapi saldo per penonton tidak melebihi 30 menit. Versi naik ke `0.9.0-beta.7.28`.
- **Pemeriksaan:** `pnpm check` lulus; `pnpm test` lulus (606/606; pada Windows gunakan `$env:NODE_OPTIONS='--use-system-ca'` agar tes HTTPS memakai CA sistem); `pnpm build` lulus; `node --test tests/packaging.test.ts` lulus (2/2); `npm run audit:interactions -- warung-bakso` lulus. Build dan tes penuh dilakukan setelah kedua fase sesuai arahan pemilik.
- **Batasan:** Fase C belum dikerjakan: badge timer kepala `VIP · MM:SS` masih format runtime lama. Bukti simulator tidak membuktikan payload/harga TikFinity LIVE atau UAT visual perangkat pemilik.
- **Langkah berikutnya dan syarat lulus:** Lanjutkan Fase C untuk merapikan badge timer kepala karakter; lulus bila timer terbaca konsisten di semua state VIP dan tampilan 9:16 tetap FYP-Safe. Setelah itu pemilik melakukan UAT simulator/live terpisah; hasil lokal di atas tidak membuktikan payload TikFinity LIVE atau UAT perangkat.

## Serah Terima 2026-12-31 — Rencana VIP dari enam gift Warung Bakso

- **Selesai saat dicatat:** Menulis rencana perluasan akses VIP dari gift satu koin ke enam gift berurutan. Implementasi dan keputusan kontrak berikutnya dicatat pada serah terima Fase A/B di bawah.
- **ID terkait:** `P19` (usulan perluasan), `WB-VIP-SEAT-ALL-6-GIFTS` (usulan).
- **File utama:** `docs/plans/plan-vip-enam-gift-warung-bakso.md`, `docs/TODO.md`.
- **Keputusan/dampak:** Pada saat entri ini dibuat belum ada perubahan runtime; kontrak kandidat tersebut kemudian dikunci dan diterapkan pada serah terima Fase A/B di bawah.
- **Pemeriksaan:** Review tautan dan diff dokumentasi serta `git diff --check`; tidak menjalankan tes runtime karena perubahan hanya dokumen.
- **Batasan saat dicatat:** Kode saat itu hanya membuka VIP dari gift satu koin; perilaku terkini ada pada serah terima Fase A/B. LIVE belum diverifikasi.
- **Langkah berikutnya dan syarat lulus:** Sepakati kontrak durasi/cap, lalu implementasikan berurutan dengan tes gagal-dulu; lulus bila enam gift yang tervalidasi membuka/menambah VIP tepat sekali, karakter sama menuju kursi prioritas, dan simulator serta audit interaksi lulus. UAT LIVE dilaporkan terpisah.

## Pembaruan 2026-12-31 — Pemetaan timer VIP di atas karakter

- **Selesai:** Menambahkan ke rencana dan TODO spesifikasi badge hitung mundur di atas karakter (`VIP · MM:SS`), sinkronisasi dengan saldo VIP authoritative, perilaku antre/jeda/duduk/habis, aturan safe-zone/nameplate, serta matriks uji visual 9:16.
- **ID terkait:** `WB-VIP-SEAT-ALL-6-GIFTS` (usulan).
- **File utama:** `docs/plans/plan-vip-enam-gift-warung-bakso.md`, `docs/TODO.md`.
- **Pemeriksaan:** Review diff dokumentasi, tautan SRS, dan `git diff --check`; tidak menjalankan tes runtime.
- **Batasan:** Perubahan hanya rencana; label runtime saat ini belum berubah dan UAT LIVE belum dilakukan.
- **Langkah berikutnya dan syarat lulus:** Implementasikan badge bersama perluasan VIP; lulus bila waktu yang terlihat cocok dengan saldo authoritative, timer mengikuti state duduk/jeda, dan nama/timer tidak bertabrakan dalam uji safe-zone 9:16.

## Serah Terima 2026-12-31 — Hapus drama Corgi Lapar

- **Selesai:** Menghapus drama `hungry-corgi` dari pemilih event acak, respons interaksi, seed dialog, dan pengaitan visual. Saat bank SQLite dibuka, entri seed lama dengan sub-intent `hungry_corgi_*` dinonaktifkan; baris custom operator dipertahankan. Gift Corgi tidak berubah.
- **ID terkait:** `S22`, drama Warung Bakso.
- **File utama:** `games/warung-bakso/random-events.ts`, `games/warung-bakso/dialogue-seed.ts`, `games/warung-bakso/dialogue-store.ts`, `apps/renderer/index.ts`, tes drama/dialog, SRS Warung Bakso.
- **Pemeriksaan:** TDD mereproduksi kegagalan saat Corgi masih dapat terpilih dan seed lama tetap aktif. Tes terkait dijalankan ulang setelah penghapusan, disertai `pnpm check`, `pnpm build`, dan `git diff --check`.
- **Batasan:** Bukti lokal/simulator; tidak memvalidasi LIVE atau output audio perangkat pemilik. Gift Corgi dan animasi gift tetap tersedia.
- **Langkah berikutnya dan syarat lulus:** Uji Dashboard setelah server restart; lulus bila drama Corgi tidak muncul, seed lama tak aktif, dan drama lain serta gift Corgi tetap bekerja.

## Serah Terima 2026-12-31 — SRS tombol Interaksi Dashboard Panjat Pinang

- **Selesai:** Memetakan kontrol panel Interaksi satu per satu: rotasi/pemilihan identitas, Kirim, tujuh aksi cepat, enam baris gift, serta tombol/jeda runner. Setiap tombol atau baris gift memiliki SRS mandiri yang menaut dari indeks.
- **ID terkait:** `PP-DASHBOARD-CONTROLS`, `PP-SIM-INTERACTION`, `PP-GIFT-SEQUENCE`.
- **File utama:** `docs/srs/panjat-pinang/07-tombol-interaksi-dashboard.md`, `10–31-*.md`, `docs/srs/panjat-pinang/README.md`, `docs/SRS.md`.
- **Audit aktual:** Seluruh kiriman panel adalah simulator. Like +100 mengirim `count=100`; NAIK/LICIN/KAPUR bergantung state/cooldown; gift #02 Botol Harapan bernilai 9 koin walau label menyebut VIP, sedangkan runtime mensyaratkan 10 koin. Dokumen menandai selisih itu dengan jelas.
- **Pemeriksaan:** Review silang label/event/limit terhadap `workspace.tsx`, `gift-sequence-panel.tsx`, `simulator.ts`, `play.ts`, `config.ts`, dan `gifts.ts`; periksa tautan dan `git diff --check`. Dokumentasi saja, tes aplikasi tidak dijalankan.
- **Batasan:** Pemetaan ini meliputi panel Interaksi yang ditunjukkan pengguna. Tab Dashboard lain tetap dirangkum pada SRS 06 dan domain khususnya; ini bukan klaim audit semua tab.
- **Langkah berikutnya dan syarat lulus:** Perluas pemetaan satu per satu ke tab Live, S.A.N.J.U.N.G., Suara, Siaran, Core, dan Database bila target “semua tombol Dashboard” mencakup semua tab; lulus bila setiap tombol yang terlihat tertaut ke SRS mandiri dengan event, efek, syarat aktif, batas, dan hasil verifikasi aktual.

## Serah Terima 2026-12-31 — Standar dan audit struktur SRS per game

- **Selesai:** Menetapkan [standar struktur SRS per game](srs/11-standar-struktur-srs-per-game.md), menautkannya dari `AGENTS.md` dan indeks master, memperbarui peta kode Warung Bakso/Panjat Pinang, serta menambah SRS 06 untuk kontrol Dashboard dan simulator Panjat Pinang.
- **ID terkait:** Dokumentasi lintas-game; `TLG-002`, `PP-DASHBOARD-CONTROLS`, `PP-LIVE-RULES`.
- **File utama:** `AGENTS.md`, `docs/SRS.md`, `docs/srs/11-standar-struktur-srs-per-game.md`, `docs/srs/warung-bakso/README.md`, `docs/srs/panjat-pinang/README.md`, `docs/srs/panjat-pinang/06-dashboard-preset-dan-simulator.md`.
- **Audit aktual:** Peta Panjat sebelumnya melewatkan modul SQLite dialog, like-fuel, beberapa modul renderer, dan Dashboard; metadata kontrak engine tertinggal di beta.7.19. Indeks master masih menyebut Panjat lima bagian. `queue.ts` menerapkan kapasitas total 8 + pool 25 dan prioritas sumber, bukan partisi tetap 2 VIP + 6 reguler seperti klaim lama. Ambang runtime VIP adalah `coins >= 10`, sehingga label katalog Botol Harapan 9 koin `VIP #1–#2` juga tidak sesuai; SRS kini membedakan label katalog dari efek runtime. Bagian Panjat 01–05 mendapat kriteria penerimaan dan tes terkait. Peta Warung kini mencakup modul kebijakan bayar/presentasi/VIP/variasi dialog/order gate dan Dashboard.
- **Pemeriksaan:** Cocokkan peta/label kontrol dengan registry, preset, `workspace.tsx`, modul game/renderer, dan tes Panjat; review tautan dan `git diff --check`. Tidak mengubah runtime, jadi tes aplikasi tidak dijalankan.
- **Batasan:** Ini audit dokumentasi terhadap sumber lokal; tidak membuktikan kompatibilitas TikFinity LIVE, output audio perangkat, atau UAT pemilik.
- **Langkah berikutnya dan syarat lulus:** Saat perubahan game berikutnya, pertahankan peta kode dan indeks ini; lulus bila file/label/enum/limit tercantum cocok dengan kode dan tes, serta bukti implementasi tetap dicatat terpisah di STATUS.

## Serah Terima 2026-12-31 — TODO mode jatah order follow

- **Selesai:** Menambahkan backlog tiga kebijakan order non-follower (0 bebas, 2 bebas sebagai default saat ini, dan tanpa batas) serta menegaskan prioritas antrean follower diatur secara terpisah.
- **ID terkait:** `P24`, `WB-BAKSO-FOLLOW-GATE`, `WB-ORDER-PRIORITY`.
- **File utama:** `docs/TODO.md`.
- **Keputusan dan dampak:** Ini pencatatan rencana saja; perilaku runtime belum berubah. Sebelum implementasi, dampak mengganti mode pada kuota sesi yang sudah berjalan harus ditentukan dan diuji.
- **Pemeriksaan:** Review diff dokumentasi dan `git diff --check`; tidak perlu tes runtime.
- **Langkah berikutnya dan syarat lulus:** Implementasikan pilihan mode di Gameplay tanpa reset di branch aktif; lulus bila tes membuktikan ketiga mode, default 2 order, perubahan saat sesi berlangsung, dan prioritas antrean independen.

## Serah Terima 2026-12-31 — Koreksi Aturan Branch dan Worktree

- **Selesai:** `AGENTS.md` kini menetapkan branch/worktree aktif sebagai bawaan. Branch khusus, termasuk `codex/follow-gated-orders`, atau worktree lain hanya dipakai jika pemilik memintanya secara langsung.
- **Kebutuhan terkait:** Tata kerja repo; tidak mengubah ID kebutuhan runtime.
- **File utama:** `AGENTS.md`, `docs/STATUS.md`.
- **Keputusan dan dampak:** Instruksi lama yang memaksa pekerjaan follow-gated ke branch khusus dihapus. Pekerjaan berikutnya mengikuti branch aktif kecuali ada permintaan branch/worktree eksplisit. Tidak ada branch yang dipindah, dibuat, dihapus, atau digabung dalam koreksi ini.
- **Pemeriksaan:** Review diff dan `git diff --check`; dokumentasi saja.
- **Keterbatasan:** Worktree `codex/follow-gated-orders` yang sudah ada tetap tidak berubah; aturan aktif di branch `dev` kini menyatakan bahwa pemakaiannya harus diminta langsung.
- **Langkah berikutnya dan syarat lulus:** Lanjutkan perubahan pada branch/worktree aktif. Gunakan branch/worktree lain hanya setelah pemilik menyebutkannya secara langsung.

## Serah Terima 2026-12-31 — TODO Kontrol Micro-Challenge Tanpa Reset

- **Selesai:** Permintaan kontrol tantangan dicatat sebagai backlog di [`docs/TODO.md`](TODO.md). `AGENTS.md` kini menetapkan `docs/TODO.md` sebagai daftar TODO Markdown dan menjelaskan kaitannya dengan `docs/STATUS.md`.
- **Kebutuhan terkait:** `WB-SANJUNG-CHALLENGE`.
- **File utama:** `docs/TODO.md`, `AGENTS.md`, `docs/STATUS.md`.
- **Keputusan dan dampak:** Belum mengubah kode/runtime. Backlog meminta sakelar Micro-Challenge terpisah dari V5, pengaturan jarak pembukaan awal yang diusulkan 120 detik, pembatalan tantangan aktif tanpa reset sesi, tes live-update, dan sinkronisasi SRS. Catatan mencantumkan lima jenis aktual serta selisih bahwa SRS saat ini belum menyebut `challenge-weather`.
- **Pemeriksaan:** Review tautan dan isi diff; `git diff --check`.
- **Keterbatasan:** Belum ada kontrol baru di Dashboard dan belum ada tes perilaku karena pekerjaan ini hanya pencatatan TODO.
- **Langkah berikutnya dan syarat lulus:** Implementasikan item backlog di branch kerja sesuai instruksi branch, lalu buktikan ON/OFF dan perubahan jarak berlaku tanpa reset, V5 tetap hidup saat tantangan OFF, tidak muncul hasil palsu setelah pembatalan, dan tes/SRS mencakup kelima jenis tantangan.

## Serah Terima 2026-12-31 — Integrasi Cooldown Follow dari `devtodo` ke `dev`

- **Selesai:** Commit `de95b19` dari `devtodo` diterapkan ke `dev` sebagai `b405afb` tanpa konflik. Penolakan follow pada order reguler dan VIP kini hanya memicu satu ucapan per `(source, userId)` dalam 15 detik jam simulasi; sesi baru menghapus cooldown. Order tanpa follow tetap ditolak, dan penonton lain tetap dapat menerima respons.
- **ID kebutuhan:** `P24`, `WB-BAKSO-FOLLOW-GATE`, `S23`.
- **File utama:** `games/warung-bakso/play.ts`, `tests/follow-gated-order.test.ts`, `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md`, `docs/plans/plan_tab_dialog_reaksi_dan_prompt_dinamis.md`.
- **Keputusan dan dampak:** Perbaikan diambil sebagai satu cherry-pick dengan asal commit tercatat; branch `devtodo` tidak diubah. Bank 100 dialog per kategori pada `dev` tetap utuh.
- **Pemeriksaan Windows lokal:** `pnpm check` dan `pnpm build` lulus; tes fokus follow, dialog, V5, dan packaging **28/28**; `pnpm test` dengan `NODE_OPTIONS=--use-system-ca` **600/600** lulus. `git show --check` lulus.
- **Keterbatasan:** Bukti otomatis memakai simulator; audio pada perangkat pemilik dan LIVE belum diuji.
- **Langkah berikutnya dan syarat lulus:** UAT audio dengan dua penonton sintetis pada perangkat pemilik. Lulus bila penonton pertama tidak diucapkan ulang sebelum 15 detik, penonton kedua tetap direspons, dan order ketiga tanpa follow tetap ditolak.

## Serah Terima 2026-12-31 — Variasi 100 Dialog per Kategori S.A.N.J.U.N.G.

- **Selesai:** Audit 35 kategori Warung Bakso menemukan bank 3–100 entri dan tone tidak seimbang. Seed aditif kini menjamin sedikitnya 100 kalimat utuh unik aktif per kategori dan sedikitnya 25 entri per tone Gaya Koki pada SQLite baru. Pemilihan engine mengutamakan tone gaya aktif setelah filter konteks, panjang, dan kata. Sub-intent VIP/tantangan/drama/rekap tetap dipertahankan; durasi VIP dan urutan angka rekap dijaga. Entri kustom dan entri yang dinonaktifkan operator tidak ditimpa.
- **ID kebutuhan:** `P15`, `S22`, `S23`, `WB-SANJUNG-100`.
- **File utama:** `games/warung-bakso/dialogue-variety.ts`, `dialogue-seed.ts`, `dialogue-engine.ts`, `packaging/stage.ts`, `tests/dialogue-100.test.ts`, `tests/dialogue-engine.test.ts`, `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md`, `docs/SRS.md`, `package.json`.
- **Keputusan dan dampak:** Bank awal tetap di SQLite melalui seed `INSERT OR IGNORE`; jumlah di Dashboard bertambah setelah proses server dimulai ulang. Versi engine `0.9.0-beta.7.27`. Kategori `SNIPING` dan `hype_burst` tetap tersimpan tetapi pemicunya masih tidak aktif sesuai keputusan sebelumnya.
- **Pemeriksaan:** `pnpm check` dan `pnpm build` lulus; 56 tes terarah dialog, VIP, anti-static, dan packaging lulus. `pnpm test` dengan `NODE_OPTIONS=--use-system-ca` di Windows lulus **599/599**; tanpa opsi itu tes HTTPS lokal gagal pada verifikasi sertifikat Node. `node scripts/audit-interactions.mjs warung-bakso --json` keluar dengan kode 0 tetapi tidak mencetak laporan, sehingga hasil audit browser belum dapat diklaim lulus. `git diff --check` lulus.
- **Keterbatasan:** Kualitas prosodi suara tetap bergantung pada TTS dan setting operator; uji LIVE/UAT penonton nyata belum dilakukan. Bank yang telah dikosongkan secara sengaja tetap kosong sampai server dimulai ulang untuk memuat seed lagi.
- **Langkah berikutnya dan syarat lulus:** Jalankan UAT simulator dan dengarkan sampel keempat Gaya Koki pada dashboard pengguna setelah restart server; lulus bila tiap kategori yang dipicu menghasilkan kalimat sesuai tone tanpa pengulangan dekat, dan tidak ada TTS yang terpotong.

## Serah Terima — Cooldown Ucapan Penolakan Follow

- **Selesai:** `BAKSO_FOLLOW_REQUIRED` dibatasi 15 detik per `(source, userId)` setelah ucapan berhasil dipilih. Berlaku pada order reguler dan VIP; penolakan order tetap terjadi selama syarat follow belum terpenuhi. Sesi baru menghapus batas lama.
- **ID kebutuhan:** `P24`, `WB-BAKSO-FOLLOW-GATE`, `S23`.
- **File utama:** `games/warung-bakso/play.ts`, `tests/follow-gated-order.test.ts`, SRS dialog Warung Bakso, dan plan Tab Dialog & Reaksi.
- **Keputusan dan dampak:** Cooldown memakai jam simulasi game dan hanya dicatat bila pemilihan ucapan berhasil. Tidak mengubah kuota order, status follow, atau bank SQLite.
- **Pemeriksaan Cloud:** Tes fokus `10/10` lulus setelah reproduksi gagal pada ucapan kedua. `pnpm check`, `pnpm build`, dan `tests/packaging.test.ts` (`2/2`) lulus. Pemeriksaan ini belum menggantikan UAT Windows lokal.
- **Keterbatasan:** Bukti otomatis menggunakan simulator; belum UAT suara pada perangkat pemilik.
- **Langkah berikutnya dan syarat lulus:** UAT audio pada perangkat pemilik dengan dua penonton sintetis. Lulus bila satu penonton tidak diucapkan berulang dalam 15 detik, penonton kedua tetap memperoleh respons, dan order ketiga tanpa follow tetap ditolak.

## Serah Terima 2026-12-31 — Popup Profesional untuk Bank S.A.N.J.U.N.G.

- **Selesai:** Dua popup native pada `SanjungBankIo` (izin mengimpor ulang kalimat yang terkena filter kata dan mengosongkan bank) serta tiga popup lama di Database Penonton (hapus sumber, ganti data impor, reset kuota) diganti dengan komponen standar bersama `DashboardConfirmDialog`. Dialog berjudul dan menjelaskan konsekuensi, fokus awal pada batal, mengurung navigasi Tab, mendukung Escape dan klik backdrop untuk batal, serta punya tombol aksi aman/destruktif. Izin kata tetap hanya mengirim ulang entri yang ditolak karena filter kata; penolakan lain tidak ikut diloloskan.
- **ID kebutuhan:** `S22`, `S23`, `S27`.
- **File utama:** `apps/dashboard/components/dashboard-confirm-dialog.tsx`, `sanjung-bank-io.tsx`, `database-panel.tsx`, `apps/dashboard/theme.css`, `scripts/browser.mjs`, `tests/sanjung-import.test.ts`, `docs/srs/07-sanjung-dialogue-viewer-history.md`, SRS dialog Warung Bakso dan Panjat Pinang, serta `.agents/skills/coding-standards/SKILL.md`.
- **Keputusan dan dampak:** `DashboardConfirmDialog` menjadi standar popup konfirmasi Dashboard untuk pekerjaan berikutnya. Tidak memakai `window.alert/confirm/prompt` pada alur baru; pemanggil memasok judul, akibat, label tombol, dan apakah aksi destruktif. Alur impor, izin persetujuan, dan pengosongan bank tetap sama.
- **Pemeriksaan:** `pnpm check` lulus; `pnpm build` lulus; tes fokus `tests/sanjung-import.test.ts` `4/4` lulus, `tests/packaging.test.ts` `2/2` lulus; browser E2E lulus termasuk batal via Escape, batal impor kata, persetujuan impor kata, konfirmasi kosongkan bank, dan batal reset kuota Database. Pencarian seluruh `apps/dashboard` tidak menemukan pemanggilan native `window.alert/confirm/prompt`.
- **Keterbatasan:** Tes browser memakai simulator dan database memori; popup belum diuji UAT pada perangkat pemilik.
- **Langkah berikutnya dan syarat lulus:** Gunakan `DashboardConfirmDialog` untuk setiap popup konfirmasi Dashboard berikutnya. Lulus bila semua popup baru menjelaskan dampak, memiliki aksi batal aman, dan tidak memakai API dialog bawaan browser.

## Serah Terima 2026-12-31 — SRS Mandiri Daftar 6 Gift Berurutan

- **Selesai:** Enam SRS mandiri dibuat untuk Mawar T1 (1 koin), Parfum T2 (20), Donat T3 (30), Corgi T4 (299), Galaxy T5 (1.000), dan TikTok Universe T6 (44.999). Setiap file mencatat trigger/pemetaan visual key, score dan FEVER aktual, VIP, visual/SFX/dialog, antrean/batas, kegagalan, serta acceptance criteria. Indeks Warung Bakso dan master `docs/SRS.md` menautkan daftar tersebut.
- **ID kebutuhan:** `S12`, `S16`, `S18`, `S25`, `WB-GIFT-ENTRY`.
- **File utama:** `docs/srs/warung-bakso/gift-mawar.md`, `gift-parfum.md`, `gift-donat.md`, `gift-corgi.md`, `gift-galaxy-t5.md`, `gift-tiktok-universe-t6.md`, `docs/srs/warung-bakso/README.md`, `docs/SRS.md`.
- **Keputusan dan dampak:** Koin tabel adalah contoh katalog; event memakai nilai aktual. Galaxy T5 dan Universe T6 berbagi visual key `galaxy`, tetapi tier dan receipt tetap terpisah. Dokumen menyebut skor sebagai `2 × koin aktual × jumlah` dengan FEVER multiplier jika aktif, dan tidak menggambarkan Hype room bersama. Tidak ada perubahan runtime.
- **Pemeriksaan:** Dokumentasi ditinjau terhadap katalog, resolver gift, plugin Warung Bakso, VIP, dialog, dan renderer. `git diff --check` serta pemeriksaan tautan lokal lulus. Tidak ada tes runtime dijalankan karena perubahan hanya dokumentasi.
- **Keterbatasan:** Pemetaan menerangkan runtime yang ada; nilai koin dan ketersediaan audio pada siaran tetap mengikuti event TikFinity dan perangkat pemilik. Ini bukan bukti UAT LIVE.
- **Langkah berikutnya dan syarat lulus:** Pada UAT simulator, kirim keenam gift berurutan. Lulus bila masing-masing mempertahankan identitas/tier receipt, memicu visual key yang dispesifikasikan sekali, dan Universe T6 memakai scene `galaxy` yang sama seperti Galaxy T5.

## Serah Terima 2026-12-31 — Tangki Hype Bersama Warung Bakso Dihapus

- **Selesai:** Sesuai keputusan pemilik, Warung Bakso tidak lagi membuat Tangki Hype room, Wave, overflow, sniping, atau ledakan level. Gift menghasilkan satu receipt dan satu adegan langsung; poin Sultan, FEVER, VIP dari gift satu koin, energi like pribadi SQLite (`10 like = 1 energi`, `15 energi = VIP 30 detik`), order follow, serta pesta 500 like tetap berjalan. Snapshot Warung Bakso tidak lagi memuat `hype`; kudeta takhta skor pribadi berada di `crownCoup`. Dashboard menghapus kontrol overflow dan indikator Wave. Panjat Pinang tetap memakai Hype miliknya sendiri. File tank dan HUD tank Warung Bakso serta tes Wave lama dihapus; tes perilaku langsung menggantikannya.
- **ID kebutuhan:** `P19`, `S12`, `S16`, `S18`, `S22`, `WB-VIP-ENERGY`.
- **File utama:** `games/warung-bakso/play.ts`, `vip.ts`, `viewer-store.ts`, `apps/renderer/hud.ts`, `menu-book.ts`, `apps/dashboard/settings.tsx`, `packages/client/index.ts`, `tests/warung-no-shared-hype.test.ts`, `docs/srs/warung-bakso/03-gift-6tier-hype-dan-animasi-3d.md`.
- **Keputusan dan dampak:** Rumus energi pribadi yang sudah ada dipertahankan; rumus `1.000 energi` dan bonus FOLLOW/SHARE/COMMENT/JOIN dalam draft plan tidak diterapkan. Preset lama `hypeOverflowCap` tetap diterima tanpa efek runtime; ID `v4-hype` tetap dipakai sebagai format Buku Menu agar preset lama tidak rusak. Kalimat SQLite `SNIPING`/`hype_burst` milik operator tidak dihapus, tetapi pemicunya dimatikan. Versi engine `0.9.0-beta.7.26`, plugin Warung Bakso `5.0.0-beta.5`.
- **Pemeriksaan Windows lokal:** TDD tes baru gagal saat snapshot masih berisi `hype`, lalu lulus. `tsc --noEmit`, `node scripts/build.mjs`, unit suite dengan CA sistem (`596/596`), `tests/packaging.test.ts` (`2/2`), `node scripts/browser.mjs`, audit interaksi Warung Bakso (`pageErrors=0`, `evalAnonOk=true`, Anti-Static Gate `diff=99.37%`) dan Panjat Pinang (`pageErrors=0`, `evalAnonOk=true`) lulus. Pratinjau sintetis 9:16 pada lebar `270`, `591`, dan `1080` px lulus tanpa Tangki Hype.
- **Keterbatasan:** Ini bukti simulator, Mock TikFinity, dan browser lokal; belum ada UAT LIVE Studio/TikFinity atau verifikasi suara pada perangkat penerima. Browser aktif di port `3210`/`3211` mungkin perlu reload atau restart Node untuk memuat backend baru.
- **Langkah berikutnya dan syarat lulus:** UAT pemilik pada runtime `dev` versi 7.26: periksa Buku Menu 9:16 tanpa label Hype, kirim gift T1–T6 dan 150 like sintetis dari satu pengguna, lalu periksa akses VIP serta saldo `user_session_energy` lewat database lokal. Lulus bila tiap gift menghasilkan satu adegan/receipt, VIP dari like aktif 30 detik, dan tidak ada Wave atau error. UAT LIVE tetap menunggu bukti perangkat nyata.

## Serah Terima 2026-12-31 — Impor Bank Dialog 50 Kalimat Melebihi 8 KB

- **Selesai:** Penyebab pesan penolakan umum ditemukan pada `413 Payload Too Large`: file JSON 50 entri sekitar 16 KB melewati batas umum server 8 KB sebelum mencapai validasi dialog. Endpoint `/api/dialogue` kini menerima body hingga 64 KB dan Dashboard menjelaskan penolakan `413` secara khusus. Lima puluh entri dari berkas lokal pemilik diimpor ke SQLite server `3210` dalam batch `15/15/15/5`; seluruh 50 ID terverifikasi ada, `0` ditolak, dan izin untuk entri `pelit` tersimpan. Berkas sumber tetap di Downloads dan tidak masuk Git.
- **ID kebutuhan:** `S22`, `S23`, `S27`, `P15`.
- **File utama:** `apps/server/dialogue-routes.ts`, `apps/dashboard/components/sanjung-bank-io.tsx`, `tests/dialogue-multigame-io.test.ts`, `docs/srs/07-sanjung-dialogue-viewer-history.md`.
- **Keputusan dan dampak:** Batas 64 KB berlaku hanya pada endpoint dialog; batas umum server tetap 8 KB. Kontrak batas payload dan versi naik ke `0.9.0-beta.7.25`. Pembatas 50 entri, izin kata, dan validasi per entri tetap berlaku.
- **Pemeriksaan Windows lokal:** Tes reproduksi batch 50 entri >8 KB gagal `413` sebelum perbaikan, lalu lulus `200` dan `added=50`. `pnpm check`, `pnpm build`, tes fokus `7/7`, `tests/packaging.test.ts` `2/2`, `pnpm run e2e`, dan audit interaksi Warung Bakso lulus. Suite penuh dengan CA sistem `599/601`; dua tes batas baris `play.ts` yang tidak terkait masih gagal.
- **Keterbatasan:** Data lokal aktif bergantung pada server SQLite di PC pemilik; ini bukan bukti LIVE/TikFinity. Dua tes suite penuh dari serah terima sebelumnya masih gagal karena batas baris `play.ts` yang tidak terkait impor.
- **Langkah berikutnya dan syarat lulus:** Muat ulang Dashboard `3210` dengan server versi 7.25, ekspor bank dialog Warung Bakso, dan periksa 50 ID baru. Lulus bila semua muncul satu kali dan impor file 50 entri baru yang valid tidak menghasilkan `413`.

## Serah Terima 2026-12-31 — Impor JSON S.A.N.J.U.N.G. dengan Izin Kata Diblokir

- **Selesai:** Berkas `Untitled-1.json` diperiksa secara lokal: 50 entri `RANDOM_EVENT` Warung Bakso, satu entri (`warung_bakso_ai_008`) memuat kata `pelit`. Impor sebelumnya membatalkan satu batch penuh; sekarang API menyimpan entri valid dan mengembalikan `rejected` per ID. Dashboard meminta izin eksplisit saat penolakan berasal dari kata terlarang dan, bila disetujui, mengirim ulang hanya entri itu. Checkbox izin sebelum impor juga tersedia. Berkas contoh pengguna tetap lokal dan tidak masuk Git.
- **ID kebutuhan:** `S22`, `S23`, `S27`, `P15`.
- **File utama:** `apps/dashboard/components/sanjung-bank-io.tsx`, `apps/dashboard/components/sanjung-import.ts`, `apps/server/dialogue-routes.ts`, kedua `games/*/dialogue-store.ts`, `tests/dialogue-multigame-io.test.ts`, `tests/sanjung-import.test.ts`, `tests/sanjung-v5.test.ts`, SRS 07 dan SRS dialog kedua game.
- **Keputusan dan dampak:** Izin hanya melewati filter kata yang diblokir pada entri terkait; validasi ID, kategori, panjang, placeholder, bobot, dan isolasi `gameId` tetap berlaku. Izin disimpan pada kolom baru SQLite `allow_banned` (migrasi aditif) agar engine Warung Bakso dapat memutar entri yang disetujui. API `import` kini merespons keberhasilan sebagian dengan `added` dan `rejected`; versi dinaikkan ke `0.9.0-beta.7.24`. Dashboard tidak mengubah state operator karena bank dialog diambil ulang segera setelah mutasi. Pratinjau 9:16 membaca bank yang sama setelah penyegaran.
- **Pemeriksaan Windows lokal:** Impor berkas asli pada SQLite memori memberi `49` diterima dan `1` ditolak tanpa izin; pengiriman ulang dengan izin memberi `1` diterima (`0` penolakan tersisa, flag izin tersimpan). Tes SQLite membuktikan entri yang diizinkan terpilih engine dan migrasi menjaga entri lama. `pnpm check`, `pnpm build`, tes impor fokus `6/6`, `tests/packaging.test.ts` `2/2`, `pnpm run e2e`, dan audit interaksi kedua game lulus. Suite penuh dengan CA sistem `598/600`: dua tes lama gagal karena `games/warung-bakso/play.ts` tepat `1000` baris sedangkan gerbang meminta `< 1000`; berkas itu tidak diubah dalam pekerjaan ini. `git diff --check` lulus.
- **Keterbatasan:** Dialog izin belum diuji manual pada browser/perangkat pemilik; impor lokal tidak membuktikan kelayakan kalimat untuk platform LIVE. Kegagalan batas baris `play.ts` masih perlu dibenahi terpisah.
- **Langkah berikutnya dan syarat lulus:** UAT Dashboard simulator pada tab Dialog & Reaksi: pilih berkas JSON yang sama, setujui dialog izin, lalu pastikan 50 ID muncul sekali tanpa duplikat dan ucapan dari kategori `RANDOM_EVENT` dapat dipilih. Lulus bila tidak ada penolakan tersisa dan impor ulang yang sama tidak merusak bank.

## Serah Terima 2026-12-31 — UI/UX Tab `4. Dialog & Reaksi` & Prompt AI Dinamis Per Kategori

- **Selesai:** Menambahkan `CATEGORY_META` dan `buildAiDialoguePrompt()` dinamis per kategori terpilih (mengunci 1 kategori, placeholder aktual kategori tersebut, `Gaya koki` aktif, dan pilihan `15`/`30`/`50` kalimat). Merombak UI/UX `SanjungBankIo` (`sanjung-bank-io.tsx`) menjadi alur 3 blok (Pilih Kategori + info momen di atas → Generator Prompt AI & Impor JSON bersih → Daftar Kalimat berbadge `Koki`/`Tamu` & `tone` + bar utilitas Ekspor/Kosongkan Bank di bawah). Memetakan `speaker` & `tone` saat impor JSON serta menambah aksi `clear` (`Kosongkan Bank`).
- **ID kebutuhan:** `S23`, `S27`, `WB-VIP-CTA-100`.
- **File utama:** `apps/dashboard/components/sanjung-prompt.ts`, `apps/dashboard/components/sanjung-bank-io.tsx`, `apps/dashboard/games/warung-bakso/sanjung-panel.tsx`, `apps/server/dialogue-routes.ts`, `games/warung-bakso/dialogue-store.ts`, `tests/dialogue-multigame-io.test.ts`, `docs/plans/plan_tab_dialog_reaksi_dan_prompt_dinamis.md`.
- **Pemeriksaan Windows lokal:** `tsc --noEmit` (0 error), `node scripts/build.mjs` (lulus), `dialogue-multigame-io.test.ts`, `dashboard-multigame.test.ts`, dan `packaging.test.ts` lulus `20/20`.
- **Keterbatasan:** Belum UAT visual di browser pemilik (`3210`); cooldown per-user `BAKSO_FOLLOW_REQUIRED` (`15–20` dtk) dan flag rilis `skipDefaultSeed` dicatat sebagai tugas lanjutan di plan.
- **Langkah berikutnya:** Restart server lokal, uji Tab `4. Dialog & Reaksi` (pilih `BAKSO_FOLLOW_REQUIRED` → `Salin Prompt AI` → impor JSON), lalu lanjutkan ke item lanjutan di `plan_tab_dialog_reaksi_dan_prompt_dinamis.md`.

## Serah Terima 2026-12-31 — Database Energi Pribadi Per Sesi (`WB-VIP-ENERGY`)

- **Selesai:** Menambah tabel SQLite baru **`user_session_energy`** (`likes`, `energy`, `vip_unlocks`, `updated_at`) dengan PK `(game_id, source, session_id, user_id)` sehingga saldo **otomatis mulai `0` pada setiap sesi baru**. Ketika seorang penonton mencapai **`15` energi** (bawaan `10 like = 1 energi` / `150 like = 15 energi`, setara 1 Gift Rose), energi dipotong atomik dan penonton mendapat **akses meja VIP `30 detik`**. Tabel ini ikut tercakup dalam `resetSessionQuota()` dan `SOURCE_TABLES` (`Ekspor/Impor/Hapus sumber JSON`).
- **ID kebutuhan:** `WB-VIP-ENERGY`, `WB-VIP-SEAT-1COIN`, `S29`.
- **File utama:** `games/warung-bakso/viewer-store.ts`, `games/warung-bakso/vip.ts`, `games/warung-bakso/order-gate.ts`, `games/warung-bakso/play.ts` (`999` baris, `< 1.000`), `apps/server/database-routes.ts`, `tests/vip-user-energy.test.ts`, `docs/srs/09-database-sqlite.md`, `docs/srs/warung-bakso/07-vip-meja-gift-one-coin.md`.
- **Keterbatasan:** Ambang `VIP_LIKES_PER_ENERGY = 10` & `VIP_ENERGY_COST = 15` masih berupa konstanta di `vip.ts` (belum ada input Dashboard); UAT perangkat LIVE nyata belum dilakukan.
- **Langkah berikutnya:** Uji simulasi 150 like (atau sesuaikan angka `VIP_LIKES_PER_ENERGY`) dan lanjutkan penentuan apakah energi ikut ditampilkan sebagai kolom di tab `Database Penonton`.

## Serah Terima 2026-12-31 — Sumber Tunggal Global 36 Nama Penonton Sintetis

- **Selesai:** Menyatukan tiga daftar nama demo/simulator terpisah ke satu sumber tunggal **`GLOBAL_FAKE_VIEWER_NAMES` (`36` nama unik natural)** di `packages/game-sdk/fake-viewers.ts`, dipakai ulang oleh Dashboard Simulator (`apps/dashboard/simulator.ts`), NPC Warung Bakso (`games/warung-bakso/phrases.ts`), dan pemanjat demo Panjat Pinang (`games/panjat-pinang/queue.ts`). Berkas baru didaftarkan ke `packaging/stage.ts` dan aturan wajib dicatat di `docs/srs/10-standar-game-baru-anti-static.md`.
- **ID kebutuhan:** `S28`, `S25`.
- **Pemeriksaan Windows lokal:** `tsc --noEmit`, `node scripts/build.mjs`, `dashboard.test.ts`, `npc.test.ts`, `panjat-chat-bot.test.ts`, dan `packaging.test.ts` lulus.
- **Keterbatasan:** Hanya menyamakan pool nama sintetis/demo; data penonton LIVE nyata tidak terpengaruh.
- **Langkah berikutnya:** Seluruh game baru wajib mengimpor `GLOBAL_FAKE_VIEWER_NAMES` dari `packages/game-sdk/fake-viewers.ts`.

## Serah Terima 2026-12-31 — Rapikan Tab `3. Gameplay` (Opsi A: Hapus Kartu `Modul 8`)

- **Selesai:** Menghapus kartu terpisah **`Modul 8 · BAYAR / KELUAR & 6 Animasi Kabur`** dari Tab `3. Gameplay` Warung Bakso; menyatukan `autoTimeoutMode`, `menuStyle`, dan `dashAnimsEnabled` ke dalam **`Aturan Gameplay (tanpa reset)`** (`LiveRulesPanel` + `readLive`) dengan satu tombol simpan **`Simpan aturan gameplay`**. Tombol **`🔄 Reset Kuota Sesi Penonton`** (`POST /api/viewer/quota/reset`) dipindahkan ke tab **`Database Penonton`**.
- **ID kebutuhan:** `S26`, `S29`, `WB-MOD8`.
- **File utama:** `apps/dashboard/config.ts`, `apps/dashboard/settings.tsx`, `apps/dashboard/games/warung-bakso/workspace.tsx`, `apps/dashboard/database-panel.tsx`, `tests/dashboard-multigame.test.ts`, `tests/database-dashboard.test.ts`, `docs/srs/03-dashboard-live-cycle-coins.md`, `docs/srs/09-database-sqlite.md`.
- **Pemeriksaan Windows lokal:** `tsc --noEmit` lulus (0 error), `node scripts/build.mjs` lulus, tes terarah (`dashboard-multigame`, `database-dashboard`, `dashboard`, `packaging`) lulus `24/24`, dan `git diff --check` bersih. Seluruh berkas `< 1.000` baris (`workspace.tsx` 373, `settings.tsx` 482, `database-panel.tsx` 145, `config.ts` 224, `index.tsx` 898 tidak berubah).
- **Keterbatasan:** Belum UAT visual manual di browser pemilik pada port `3210` (server lokal perlu memuat bundle Dashboard terbaru).
- **Langkah berikutnya:** Buka Tab `3. Gameplay` dan Tab `Database Penonton` setelah reload server lokal; lulus bila tidak ada kartu `Modul 8`, ketiga opsi tersimpan lewat `Simpan aturan gameplay`, dan tombol `Reset Kuota Sesi Penonton` berfungsi di `Database Penonton`.

## Serah Terima 2026-12-31 — FOLLOW Simulator dan Simetri Backup di `dev`

- **Selesai:** Klik **Ikuti** untuk Budi di sumber Simulator mencatat satu FOLLOW ke SQLite, juga bila evaluasi chat anonim dimatikan. Pelanggan yang masih menunggu langsung memperoleh prioritas follower; order berikutnya dengan pilihan status `Tidak diketahui` memakai FOLLOW sintetis tersimpan. Pilihan eksplisit `Belum follow` tetap menolak order ketiga. Tombol **Unduh Backup SQLite** kini sejajar dan sama ukuran dengan kolom tombol kanan di bawahnya. Versi `0.9.0-beta.7.23`.
- **ID kebutuhan:** `P24`, `WB-BAKSO-FOLLOW-GATE`, `WB-ORDER-PRIORITY`, `S29`.
- **Radius dampak:** `games/warung-bakso` (status internal/antrean), pencatatan server dan SQLite, CSS Dashboard, tes, PRD/SRS. SDK, mapper TikFinity, transport klien, Panjat Pinang, dan pratinjau 9:16 tidak berubah. Tombol Ikuti memakai API simulator yang sudah ada; tidak menambah mutasi pengaturan operator atau selektor CSS input generik.
- **File utama:** `games/warung-bakso/order-gate.ts`, `games/warung-bakso/play.ts`, `apps/server/index.ts`, `apps/dashboard/theme.css`, `tests/follow-gated-order.test.ts`, `scripts/browser.mjs`.
- **Keputusan dan dampak:** FOLLOW historis dipakai sebagai bukti hanya di sumber Simulator saat status order `unknown`/hilang; TikFinity LIVE tetap mensyaratkan snapshot event terbaru. Identitas pengguna, game, dan sumber tetap terisolasi. Pencatatan FOLLOW simulator dipisahkan dari sakelar evaluasi chat agar status sintetis tetap dapat dipakai pada order berikutnya.
- **Pemeriksaan Windows lokal:** TDD: tes FOLLOW/antrean/order baru gagal sebelum perbaikan, lalu lulus; tes HTTP memastikan SQLite mencatat satu FOLLOW walau evaluasi chat mati dan duplikat ditolak. `pnpm check`, `pnpm build`, `pnpm run e2e` lulus termasuk geometri tombol backup, tes fokus `31/31`, `tests/packaging.test.ts` `2/2`, audit interaksi Warung Bakso/Panjat Pinang lulus (`pageErrors=0`, `evalAnonOk=true`). Suite penuh dengan CA sistem lulus `592/592`; kegagalan awal tes batas baris diperbaiki, dan tes StreamDeck yang sempat gagal pada run paralel lulus saat diulang serta pada suite final. `git diff --check` diperiksa sebelum commit.
- **Keterbatasan:** Bukti memakai simulator/Mock TikFinity dan browser lokal; status follow LIVE serta UAT perangkat pemilik belum terbukti. Proses server lama pada port 3210 perlu memuat kode Node baru agar perilaku berubah.
- **Langkah berikutnya dan syarat lulus:** Muat runtime `dev` terbaru, lalu pemilik klik **Ikuti** untuk Budi, cek profil Simulator dan order berikutnya, serta bandingkan urutan antrean; lulus bila FOLLOW tercatat sekali, Budi diprioritaskan tanpa melompati layanan aktif, dan sumber TikFinity tetap terpisah.

## Serah Terima 2026-12-31 — Navigasi Database Penonton di `dev`

- **Selesai:** Tab **Profil penonton** dan **Leaderboard Poin Bakso · Simulator/TikFinity** ditempatkan di atas panel. Hanya tabel aktif yang tampil; label leaderboard mengikuti sumber. Tombol ekspor, impor, dan hapus sumber disusun tiga kolom simetris. Hitungan tabel teknis dan penjelasan berulang disembunyikan. Versi `0.9.0-beta.7.22`.
- **ID kebutuhan:** `P21`, `S29`.
- **Radius dampak:** Dashboard, CSS, tes browser, PRD/SRS. API, SQLite, SDK, transport, aturan game, dan pratinjau 9:16 tidak berubah. Tidak ada mutasi `POST /api/*` baru atau selektor lebar penuh untuk checkbox/radio.
- **File utama:** `apps/dashboard/database-panel.tsx`, `apps/dashboard/theme.css`, `scripts/browser.mjs`, `docs/srs/09-database-sqlite.md`.
- **Keputusan dan dampak:** Hitungan tabel tetap tersedia pada respons API untuk diagnostik tetapi tidak mengganggu tampilan operator. Tab leaderboard hanya tersedia untuk Warung Bakso; game lain tetap menampilkan profil. Pencarian nama hanya ditampilkan saat tab profil aktif.
- **Pemeriksaan Windows lokal:** Tes browser baru gagal terlebih dahulu karena tab belum ada, lalu `pnpm check`, `pnpm build`, `NODE_OPTIONS=--use-system-ca pnpm test` (`590/590`), `node --test tests/packaging.test.ts` (`2/2`), dan `pnpm run e2e` lulus. Tes browser memeriksa perpindahan tab, label sumber, hilangnya hitungan teknis, dan kesamaan posisi/ukuran tiga tombol. `git diff --check` lulus.
- **Keterbatasan:** Bukti ini dari simulator dan browser lokal; belum merupakan UAT LIVE pada perangkat pemilik.
- **Langkah berikutnya dan syarat lulus:** Pemilik memuat ulang Dashboard `dev` lalu memeriksa kedua sumber dan tombol pengelolaan dengan data sintetis; lulus bila tab mudah dicapai, tabel sesuai sumber, dan tombol sejajar serta berfungsi tanpa error.

## Integrasi `codex/follow-gated-orders` ke `dev` — 2026-12-31

- **Selesai:** Menggabungkan tiga commit branch `codex/follow-gated-orders` ke `dev` tanpa konflik, termasuk P24 order Bakso follow-gated/prioritas/dialog, aturan branch kerja, dan pengelolaan data penonton per game/sumber. Branch sumber tetap tersedia; `main` tidak diubah.
- **ID terkait:** `P24`, `WB-BAKSO-FOLLOW-GATE`, `WB-ORDER-PRIORITY`, `WB-VIP-CTA-100`, `P21`, `S29`.
- **File utama:** `games/warung-bakso/order-gate.ts`, `games/warung-bakso/play.ts`, `apps/server/database-routes.ts`, `apps/dashboard/database-panel.tsx`, `tests/follow-gated-order.test.ts`, `tests/database-dashboard.test.ts`, `docs/STATUS.md`.
- **Keputusan dan dampak:** `dev` kini memuat implementasi fitur yang sebelumnya hanya ada di branch kerja. Proses server yang sudah berjalan perlu dimulai ulang dari `dev` agar backend baru aktif; rebuild aset saja tidak memuat ulang kode Node. Tidak ada merge ke `main` atau penghapusan branch.
- **Pemeriksaan Windows lokal:** `pnpm check` lulus; `pnpm build` lulus; `NODE_OPTIONS=--use-system-ca pnpm test` lulus (`590/590`); `tests/packaging.test.ts` lulus (`2/2`); `pnpm run e2e` lulus; audit interaksi Warung Bakso dan Panjat Pinang dengan `NODE_OPTIONS=--use-system-ca` lulus (`pageErrors=0`, `evalAnonOk=true`); diff staged diperiksa. Audit tanpa CA sistem tidak mengeluarkan laporan pada checkout `dev` yang memakai HTTPS lokal, jadi hasil valid memakai CA sistem.
- **Keterbatasan:** Semua tes memakai simulator, Mock TikFinity, dan browser lokal; belum membuktikan status follow atau audio pada LIVE pemilik. Proses lama pada port 3210 tidak otomatis memuat ulang backend setelah merge.
- **Langkah berikutnya dan syarat lulus:** Mulai ulang server `dev` setelah sesi aman dihentikan, lalu UAT pemilik pada data sintetis untuk ekspor/hapus/impor sumber dan order ketiga follow; lulus bila tampilan, data sumber lain, antrean, dan audio pada perangkat penerima sesuai tanpa error.

## Serah Terima 2026-12-31 — Kelola Data Penonton per Sumber (Implementasi Lokal)

- **Selesai:** Panel Database menambah tombol **Ekspor sumber JSON**, **Impor sumber JSON**, dan **Hapus data sumber** untuk game dan sumber Simulator/TikFinity yang dipilih. Hitungan tabel kini mengikuti filter. Impor/hapus hanya saat sesi `ready`, membuat backup SQLite penuh lokal sebelum perubahan, lalu mengganti/menghapus baris dalam satu transaksi. Backup SQLite lengkap yang sudah ada tetap tersedia. Versi engine `0.9.0-beta.7.21`.
- **ID kebutuhan:** `P21`, `S29`, `P24` (kuota Bakso ikut sumber yang dipilih).
- **Radius dampak:** API database dan SQLite lokal, Dashboard Database Penonton, tes endpoint/UI, PRD/SRS umum dan SRS Warung Bakso. Tidak mengubah SDK, mapper TikFinity, transport klien, preview 9:16, atau aturan gameplay Panjat Pinang. Semua mutasi berasal dari Dashboard tetapi tidak mengubah state `operator`; panel memuat ulang hasil segera setelah respons. Tidak ada selektor CSS lebar penuh untuk checkbox/radio.
- **File utama:** `apps/server/database-routes.ts`, `apps/server/index.ts`, `apps/dashboard/database-panel.tsx`, `apps/dashboard/theme.css`, `tests/database-dashboard.test.ts`, `docs/srs/09-database-sqlite.md`.
- **Keputusan dan dampak:** Arsip terpilih memakai JSON berversi `liveplay-source-v1` agar impor dapat divalidasi per tabel/kolom/game/sumber; backup SQLite penuh tetap sarana pemulihan manual. Data sumber lain, preset, dan bank dialog tidak ikut terhapus. Sesi aktif/jeda tidak dapat dimutasi agar state permainan tidak berbeda dari SQLite.
- **Pemeriksaan Windows lokal:** TDD: endpoint baru mula-mula gagal `404`, lalu tes `tests/database-dashboard.test.ts` lulus (`3/3`), termasuk round-trip, backup, rollback, isolasi sumber, serta penolakan sesi aktif/jeda. `pnpm check` dan `pnpm build` lulus; `NODE_OPTIONS=--use-system-ca pnpm test` lulus (`590/590`); `tests/packaging.test.ts` lulus (`2/2`); `pnpm run e2e` lulus termasuk kontrol Database per sumber dan unduhan JSON. Audit interaksi Warung Bakso lulus; Panjat Pinang sempat gagal satu kasus emote saat kedua audit berjalan paralel, lalu lulus saat dijalankan sendiri (`pageErrors=0`, `evalAnonOk=true`). `git diff --check` lulus. Uji browser memakai data sintetis dan server lokal.
- **Keterbatasan:** Impor JSON maksimal 10 MB/100.000 baris dan hanya mencakup tabel data yang memiliki `game_id` serta `source` dalam kontrak S29; evaluasi sesi global dan preset tidak ikut. Backup lokal memerlukan pengelolaan/pemulihan manual. UAT LIVE belum dilakukan.
- **Langkah berikutnya dan syarat lulus:** UAT pemilik dengan data sintetis: ekspor Simulator, hapus lalu impor kembali; pastikan profil/skor/kuota kembali, TikFinity dan preset tidak berubah, dan sesi aktif menolak mutasi. Lulus bila hasil panel dan game konsisten tanpa error; data LIVE asli jangan dipakai untuk percobaan pertama.

## Serah Terima 2026-12-31 — Branch dan Worktree Lanjutan

- **Selesai dan alasan:** Menetapkan `codex/follow-gated-orders` sebagai satu branch untuk semua perbaikan lanjutan sampai ada instruksi baru; worktree lama diutamakan agar dependensi/cache lokal dapat dipakai ulang. Perpindahan dari branch berbeda dibatasi oleh status bersih, perlindungan perubahan pengguna, dan aturan Git satu checkout per branch. Dampaknya tidak mengubah runtime atau kontrak game.
- **ID terkait:** `P24`, `WB-BAKSO-FOLLOW-GATE`, `WB-ORDER-PRIORITY`, `WB-VIP-CTA-100`.
- **File utama:** `AGENTS.md`, `docs/STATUS.md`.
- **Pemeriksaan:** Review diff dan `git diff --check`; perubahan dokumentasi saja, sehingga tes runtime dan build tidak dijalankan.
- **Keterbatasan:** Aturan ini tidak menggantikan UAT LIVE dan tidak membuktikan kompatibilitas artefak build lama setelah perubahan kode/dependensi.
- **Langkah berikutnya dan syarat lulus:** Jalankan UAT P24 sesuai daftar pada serah terima implementasi di bawah; lulus bila order ketiga dan prioritas campuran sesuai kontrak, audio sampai perangkat penerima, dan tidak ada error.

## Serah Terima 2026-12-31 — Order Bakso Follow, Prioritas, dan Dialog (Implementasi Lokal)

- **Selesai:** `P24` diimplementasikan pada branch `codex/follow-gated-orders`: mapper TikFinity menormalkan status follow `0`/`1` dan menahan `2`/konflik sebagai `unknown`; core memberi `sessionId` ke plugin; SQLite `bakso_order_quota` menghitung hanya order diterima per game/sumber/sesi/pengguna. VIP tetap perlu follow mulai order ketiga. Order menunggu dipilih VIP → follower non-VIP → lainnya, FIFO per kelompok. Simulator memiliki pilihan status follow sintetis. Bank SQLite kategori `BAKSO_FOLLOW_REQUIRED` dan `VIP_ACCESS_EXPLAIN` masing-masing menambah 100 template unik aktif melalui seed aditif. Versi engine `0.9.0-beta.7.20`, plugin Warung Bakso `5.0.0-beta.4`.
- **ID kebutuhan:** `P24`, `WB-BAKSO-FOLLOW-GATE`, `WB-ORDER-PRIORITY`, `WB-VIP-CTA-100`.
- **Radius dampak:** Tipe event SDK dan hook sesi core; mapper TikFinity; tabel SQLite dan logika order/antrean Warung Bakso; bank dialog dan Dashboard simulator; packaging runtime; tes serta PRD/SRS. Panjat Pinang tidak diubah. Komentar LIVE tetap hanya lewat konektor; pilihan simulator tidak mengirim event LIVE. Mutasi pilihan UI adalah state lokal dan tidak memakai `POST /api/*`, sehingga tidak ada polling operator yang perlu disinkronkan. Form tidak memakai selektor lebar penuh untuk checkbox/radio.
- **File utama:** `packages/game-sdk/index.ts`, `packages/core/index.ts`, `packages/connectors/tikfinity/index.ts`, `games/warung-bakso/order-gate.ts`, `games/warung-bakso/play.ts`, `games/warung-bakso/viewer-store.ts`, `games/warung-bakso/dialogue-seed.ts`, `apps/dashboard/games/warung-bakso/workspace.tsx`, `packaging/stage.ts`, `tests/follow-gated-order.test.ts`, `docs/srs/warung-bakso/28-follow-gated-order-dan-prioritas.md`.
- **Keputusan dan dampak:** Kuota baru dipisah dari `viewer_session_quota` agar arti kuota umum tidak berubah; kegagalan baca/tulis SQLite menahan order sehingga syarat follow tidak bisa dilewati saat storage bermasalah. Nilai friends `2` tetap `unknown` sampai ada bukti payload, sehingga tidak memberi akses keliru.
- **Tes Windows lokal:** `pnpm check` lulus; `pnpm build` lulus; suite penuh dengan `NODE_OPTIONS=--use-system-ca` lulus **589/589**; `pnpm run e2e` lulus termasuk pilihan follow sintetis; `npm run audit:interactions -- warung-bakso --json` dan `-- panjat-pinang --json` lulus (`pageErrors=0`, `evalAnonOk=true`); `tests/packaging.test.ts` lulus. Tangkapan layar Dashboard lokal memperlihatkan pilihan follow tanpa merusak tata letak panel. Audit interaksi kini memeriksa keberadaan label DOM saat spawn; visibilitasnya memang ditunda oleh safe zone sampai karakter masuk viewport, sementara tes renderer menguji aturan visibilitas itu.
- **Keterbatasan:** Tes otomatis dan audit memakai simulator/Mock TikFinity; tidak membuktikan status follow TikFinity LIVE pada akun pemilik, suara sampai penerima, atau UAT TikTok LIVE Studio. Nilai `2` belum teramati langsung.
- **Langkah berikutnya dan syarat lulus:** UAT pemilik di Windows dengan dua akun uji dan sumber `/game`: dua order diterima tanpa follow; setelah pelanggan selesai/keluar, order ketiga non-follower ditolak dengan penjelasan jujur dan follower diterima; ulangi pada VIP serta cek urutan antrean campuran, log/ucapan, dan tampilan tanpa error. Lulus LIVE hanya bila perilaku dan audio pada perangkat penerima sesuai, tanpa menandai `unknown` sebagai follower.

## Serah Terima 2026-12-31 — Kontrak Order Follow dan Prioritas (Dokumen)

- **Selesai:** Empat keputusan pemilik disahkan sebagai target `P24`: hanya order diterima mengurangi dua jatah sesi; VIP tetap wajib follow mulai order ketiga; prioritas order menunggu VIP → follower non-VIP → lainnya dengan FIFO; dua kategori dialog masing-masing ≥100 kalimat unik aktif. PRD, SRS per-game dan indeks, SQLite, TikFinity, serta plan diselaraskan. Keputusan ini menjaga kesempatan gratis saat order ditolak, memberi aturan VIP yang konsisten, dan mempertahankan layanan berjalan.
- **ID terkait:** `P24`, `WB-BAKSO-FOLLOW-GATE`, `WB-ORDER-PRIORITY`, `WB-VIP-CTA-100`.
- **Radius dampak:** Dokumen kontrak/produk/status saja; tidak mengubah tipe SDK, mapper TikFinity, server/SQLite, transport, Dashboard, preview 9:16, game Panjat Pinang, atau tes runtime. Semua klaim baru ditandai **target belum diimplementasikan**.
- **File utama:** `docs/PRD.md`, `docs/SRS.md`, `docs/srs/warung-bakso/28-follow-gated-order-dan-prioritas.md`, SRS gameplay/parser/VIP/dialog/SQLite terkait, `docs/SRS-TIKFINITY.md`.
- **Pemeriksaan:** review diff selesai tanpa temuan yang mengubah runtime; seluruh tautan lokal pada PRD, indeks SRS, SRS baru, dan plan ditemukan; `git diff --check` lulus. Tes runtime tidak dijalankan karena perubahan hanya dokumen target.
- **Keterbatasan:** Belum ada migrasi, mapper, kuota, prioritas, atau dua bank dialog di runtime; nilai TikFinity `2` belum teramati langsung. Tidak ada klaim UAT LIVE.
- **Langkah berikutnya dan syarat lulus:** Implementasi `P24` pada branch fitur dari `origin/main` terbaru setelah mengintegrasikan kontrak ini; tes perilaku lebih dulu membuktikan kuota/order diterima, VIP wajib follow, FIFO tiga kelompok, kategori SQLite masing-masing ≥100, dan isolasi simulator/TikFinity; kemudian `pnpm check`, `pnpm build`, `pnpm test`, `tests/packaging.test.ts`, serta audit interaksi Warung Bakso lulus.

## Integrasi ke `dev` — 2026-12-31

- **Selesai:** Menggabungkan `codex/liveplay-2026-12-30` ke `dev` dengan merge commit; commit khusus `dev` tetap dipertahankan. Branch sumber tidak dihapus dan tetap tersedia lokal maupun di `origin`.
- **Pemeriksaan Windows lokal:** `pnpm check`, `NODE_OPTIONS=--use-system-ca pnpm test` (`582/582`), `pnpm build`, `pnpm audit:interactions warung-bakso --json`, `pnpm audit:interactions panjat-pinang --json`, `pnpm run e2e`, dan `git diff --check HEAD^1 HEAD` lulus.
- **Keterbatasan:** E2E/audit memakai simulator lokal dan mock; bukan UAT TikFinity atau TikTok LIVE nyata.
- **Langkah berikutnya:** Pemilik menguji kandidat integrasi di simulator/preview; lulus bila Dashboard, tombol Bakso, Gift 6 Berurutan, dan alur VIP tampil serta berjalan sesuai SRS tanpa error konsol.

## Serah Terima 2026-12-31 — Rancangan Follow-Gated Order Bakso dan CTA VIP

- **Selesai:** Menyimpan rancangan awal aturan dua trigger Bakso gratis per sesi, syarat follow pada trigger ketiga+, pencatatan audit lintas sesi, prioritas antrean VIP/follower, dan dua bank dialog minimal 100 kalimat ke [plan terpisah](plans/warung-bakso-follow-gated-orders-and-vip-cta.md).
- **Kebutuhan terkait:** rancangan `WB-BAKSO-FOLLOW-GATE`, `WB-ORDER-PRIORITY`, `WB-VIP-CTA-100` (ID draft; belum menjadi kontrak SRS).
- **Radius dampak:** Dokumentasi plan dan status saja. Tidak mengubah PRD/SRS normatif, mapper TikFinity, parser, SQLite, antrean, atau runtime.
- **File utama:** `docs/plans/warung-bakso-follow-gated-orders-and-vip-cta.md`, `docs/STATUS.md`.
- **Pemeriksaan:** `git diff --check` dan pemeriksaan tautan lokal pada plan.
- **Keterbatasan saat serah terima ini:** Bentuk/nilai `followStatus` yang diteruskan TikFinity Desktop `2.0.0.0` sudah terverifikasi secara anonim (`followRole` & `followInfo.followStatus`: `0` = non-follower, `1` = follower; format flat v1). Mapper `mapTikFinity()` belum diimplementasikan. Empat keputusan produk pada saat itu masih menunggu konfirmasi; kini sudah disahkan di bagian serah terima terbaru.
- **Langkah berikutnya saat itu:** Konfirmasi empat keputusan produk dan sinkronkan PRD/SRS; langkah ini sudah selesai pada serah terima terbaru di atas.

## Serah Terima 2026-12-31 — Tombol Order Bakso Simulator

- **Selesai:** Menambahkan tombol cepat `Bakso 🍜` untuk mengirim satu komentar order biasa (`bakso`) atas nama penonton simulator terpilih, terpisah dari tombol 10 pesanan, random order, Pedas, dan Jumbo. Membuat SRS tunggal `WB-QUICK-BAKSO` yang mendokumentasikan alur klik, visual/animasi yang dipakai, dialog SQLite, prasyarat, dan hasil gagal.
- **Kebutuhan terkait:** `WB-QUICK-BAKSO`, `WB-INTERACTION-CONTROLS`, `WB-PAY-WALK`, `WB-GIFT-ENTRY`.
- **Radius dampak:** Panel Interaksi Warung Bakso, tes Dashboard, indeks SRS per-game/master, SRS tombol Bakso dan status. Tidak mengubah parser/order game, scoring, gift, TikFinity atau database.
- **File utama:** `apps/dashboard/games/warung-bakso/workspace.tsx`, `tests/dashboard-multigame.test.ts`, `docs/srs/warung-bakso/27-bakso.md`, `docs/srs/warung-bakso/09-interaksi-penonton-dashboard.md`.
- **Pemeriksaan:** `node --test tests/dashboard-multigame.test.ts` lulus (`14/14`), `pnpm check` lulus, `pnpm build` lulus, dan `NODE_OPTIONS=--use-system-ca pnpm test` lulus (`582/582`). `pnpm test` tanpa opsi CA gagal pada sertifikat HTTPS lokal Windows; pengulangan dengan CA sistem lulus. `git diff --check` lulus.
- **Keterbatasan:** Tes otomatis memeriksa tombol mengirim satu komentar biasa dan isi SRS tersedia; belum menjalankan visual UAT di browser. Dialog tidak dijamin langsung saat klik: SRS mencatat jalur layanan/batch aktual dan batas TTS.
- **Langkah berikutnya:** Uji tombol pada simulator saat sesi running. Lulus bila satu klik membuat paling banyak satu order Bakso biasa, identitasnya benar, kapasitas/cooldown tetap dipatuhi, dan tombol tidak mengirim event LIVE.

## Serah Terima 2026-12-31 — SRS Satu Berkas per Tombol Aksi Cepat

- **Selesai:** Memisahkan 17 tombol Aksi Cepat menjadi satu SRS mandiri per tombol. Setiap SRS menyebut apa yang terjadi, animasi/visual yang benar-benar tersedia, kategori dialog SQLite (atau ketiadaannya), prasyarat/cooldown, dan acceptance criteria. Berkas `09-interaksi-penonton-dashboard.md` menjadi indeks tombol dan tetap menjelaskan kontrol panel lainnya.
- **Kebutuhan terkait:** `WB-INTERACTION-CONTROLS`, `WB-QUICK-LIKE`, `WB-QUICK-FOLLOW`, `WB-QUICK-SHARE`, `WB-QUICK-JOIN`, `WB-QUICK-CLEAN`, `WB-QUICK-TEN-ORDERS`, `WB-QUICK-SPICY`, `WB-QUICK-JUMBO`, `WB-QUICK-NGUTANG`, `WB-QUICK-DANCE`, `WB-QUICK-JUMP`, `WB-QUICK-MANTAP`, `WB-QUICK-PAY`, `WB-QUICK-LEAVE`, `WB-QUICK-WEATHER-*`.
- **Radius dampak:** Dokumentasi SRS/indeks/status saja. Tidak mengubah runtime. Perilaku saat ini dibandingkan dengan Dashboard, simulator, parser, game loop, bank dialog dan renderer; gaps tetap dicatat per tombol.
- **File utama:** `docs/srs/warung-bakso/09-interaksi-penonton-dashboard.md`, `10-suka.md`–`26-pagi.md`, `docs/srs/warung-bakso/README.md`, `docs/SRS.md`.
- **Pemeriksaan:** Verifikasi silang source code dan `git diff --check`; tidak menjalankan tes runtime karena tidak ada kode yang berubah.
- **Keterbatasan:** Implementasi tombol Suka masih satu klik = 100 LIKE dan timer burst per pengguna belum ada. Beberapa aksi memang hanya berbagi visual umum atau belum memiliki dialog khusus; SRS menandainya, bukan mengklaim sudah ada.
- **Langkah berikutnya:** Implementasikan WB-TAP-TTS-100 dari SRS Suka; lulus dengan tes 1 klik/1 LIKE, burst per pengguna, isolasi A/B/A, satu respons TTS per burst, lalu lanjutkan gap tombol lain hanya jika pemilik memilihnya.

## Serah Terima 2026-12-31 — SRS Lengkap Kontrol Interaksi Penonton

- **Selesai:** Membuat SRS mandiri yang memetakan fungsi setiap kontrol di Interaksi Penonton: identitas/komentar, tombol aksi cepat, cuaca, daftar gift berurutan, dan footer. SRS Tap/LIKE diperjelas: satu klik Suka = satu LIKE, tap beruntun membentuk burst per pengguna setelah jeda 1 detik, dan identitas serta hitungan setiap pengguna harus tetap terpisah.
- **Kebutuhan terkait:** `WB-INTERACTION-CONTROLS`, `P23`, `WB-TAP-TTS-100`, `WB-VIP-SEAT-1COIN`, `WB-PAY-WALK`, `WB-GIFT-ENTRY`.
- **Radius dampak:** dokumentasi produk dan SRS saja. Tidak mengubah tombol Dashboard, parser, simulator, state game, TTS atau database. Audit kode menemukan tombol sekarang berlabel `Suka ×100` dan mengirim `count=100` per klik; timer burst per pengguna dan antrean TTS terpisah juga belum diimplementasikan.
- **File utama:** `docs/PRD.md`, `docs/SRS.md`, `docs/srs/warung-bakso/README.md`, `docs/srs/warung-bakso/08-tap-layar-like-tts.md`, `docs/srs/warung-bakso/09-interaksi-penonton-dashboard.md`.
- **Pemeriksaan:** Perilaku dibandingkan dengan Dashboard simulator, gift sequence panel, pengiriman event, `play.ts`, `phrases.ts`, dan parser cuaca. `git diff --check` wajib lulus sebelum commit. Tidak menjalankan tes runtime karena perubahan ini dokumentasi saja.
- **Keterbatasan:** Acceptance criteria baru belum dipenuhi runtime; khususnya satu klik satu like dan burst/timer per `(source,user.id)` masih merupakan target spesifikasi.
- **Langkah berikutnya:** Implementasikan WB-TAP-TTS-100 dan perubahan simulator mengikuti SRS; lulus bila tes membuktikan 1 klik = 1 LIKE, burst 1 detik idle per pengguna, isolasi A/B/A, satu TTS per burst, dan seluruh kontrol tetap mematuhi prasyaratnya.

## Serah Terima 2026-12-31 — SRS Tap Layar Menjadi TTS (Berkas Mandiri)

- **Selesai:** Memindahkan requirement `WB-TAP-TTS-100` / PRD `P23` ke satu berkas SRS khusus dan menautkannya dari indeks SRS Warung Bakso serta indeks master. Isinya menetapkan satu batch tap diakui satu kali lewat TTS, minimal 100 kalimat SQLite utuh unik lintas `LIKE`/`LIKE_STREAK`, anti-repeat, dan batch tertunda tidak kehilangan hitungan saat dialog prioritas.
- **Kebutuhan terkait:** `P23`, `WB-TAP-TTS-100`, `S22–S24`.
- **Radius dampak:** perubahan ini dokumentasi saja: indeks SRS master dan per-game, SRS dialog umum, serta berkas Tap/LIKE TTS baru. Belum ada perubahan ke parser, game runtime, bank seed, scheduler, database lokal, UI, atau TTS.
- **File utama:** `docs/SRS.md`, `docs/srs/warung-bakso/README.md`, `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md`, `docs/srs/warung-bakso/08-tap-layar-like-tts.md`.
- **Pemeriksaan:** Klaim implementasi dibandingkan dengan `play.ts`, `dialogue-seed.ts`, `dialogue-engine.ts`, `dialogue-store.ts`, dan tes like; `git diff --check` lulus. Tidak menjalankan tes runtime karena perubahan hanya dokumen.
- **Keterbatasan:** runtime saat ini punya kategori LIKE/LIKE_STREAK dan komposisi fragmen SQLite, tetapi belum menjamin 100 baris kalimat utuh atau setiap batch yang tertahan dialog prioritas akhirnya terucap. Kebutuhan ini masih **belum diimplementasikan**.
- **Langkah berikutnya:** Lanjutkan pemetaan logika interaksi penonton berikutnya. Setelah daftar kebutuhan pemilik selesai, implementasikan `WB-TAP-TTS-100`; lulus bila enam kriteria penerimaan SRS dan tes otomatis terpenuhi.

## Serah Terima 2026-12-31 — Parade Gift Corgi Warung Bakso

- **Selesai:** Animasi Corgi T4 (299 koin) diganti dari lari berulang menjadi satu lintasan 5,5 detik: masuk dari kiri, berhenti dan meloncat di tengah saat koki bereaksi, lalu keluar ke kanan. Jejak debu menjadi emas dan badge berubah menjadi “BAKSO SULTAN!”. Nama di katalog Daftar 6 Gift dan tombol uji SFX diselaraskan menjadi Parade Bakso Sultan.
- **Kebutuhan terkait:** `S12`, `S18`, `S25`, `WB-GIFT-3D-SYNC`.
- **Radius dampak:** metadata katalog Warung Bakso, renderer Three.js, pose koki/kamera yang sudah ada, label SFX Dashboard, tes integrasi gift, dan SRS gift. Tidak mengubah event, koin, Hype, VIP, snapshot, API, database, paket runtime, atau animasi Panjat Pinang.
- **File utama:** `apps/renderer/gift-comedy.ts`, `games/warung-bakso/gifts.ts`, `apps/dashboard/games/warung-bakso/workspace.tsx`, `tests/v3-integration.test.ts`, `tests/gift-catalog.test.ts`, `tests/hud.test.ts`, `docs/srs/warung-bakso/03-gift-6tier-hype-dan-animasi-3d.md`.
- **Pemeriksaan:** Tes parade terarah lulus (`2/2`); `pnpm check`, `pnpm build`, `NODE_OPTIONS=--use-system-ca pnpm test` (`581/581`), `pnpm audit:interactions warung-bakso`, dan `git diff --check` lulus. Tes penuh tanpa `--use-system-ca` sempat gagal pada HTTPS lokal karena CA, lalu lulus setelah memakai opsi sistem CA.
- **Keterbatasan:** verifikasi otomatis memeriksa lintasan, lompatan, label katalog dan cleanup Three.js; belum mengonfirmasi keterbacaan badge atau komposisi visual di preview 9:16/perangkat LIVE.
- **Langkah berikutnya:** UAT visual pemilik pada preview 9:16. Lulus bila lintasan satu kali terlihat utuh, Corgi dan badge tidak tertutup HUD/nama penonton, serta momen tengah dan reaksi koki terbaca.

## Serah Terima 2026-12-31 — Dialog VIP dan Event dari S.A.N.J.U.N.G.

- **Selesai:** Dialog akses VIP baru/diperpanjang, pesanan diterima/berhasil disajikan, dan akses selesai memakai bank SQLite sesuai momen; dialog VIP prioritas tidak tertahan CTA biasa, tetapi tetap menghormati takeover `CROWN_COUP`. Tantangan, buka/hasil drama, perubahan cuaca yang benar-benar aktif, serta selesai bersih meja juga memakai seed bank SQLite. Rekap like/sajian memilih template sesuai isi batch sehingga tidak menyebut angka nol. Kategori baru memiliki template dan fragmen untuk pengelolaan melalui Bank S.A.N.J.U.N.G.
- **Kebutuhan terkait:** `WB-VIP-DIALOGUE`, `WB-SANJUNG-CHALLENGE`, `WB-SANJUNG-EVENTS`, kebutuhan umum `S22`/`S23`.
- **Radius dampak:** tipe kategori/variabel dan validasi bank, seed SQLite, seleksi sub-intent, trigger VIP/chat/cuaca/tantangan/drama, state hasil bersih meja, Dashboard Bank S.A.N.J.U.N.G. dinamis, tes, SRS Warung Bakso.
- **File utama:** `games/warung-bakso/dialogue-seed.ts`, `dialogue-engine.ts`, `dialogue-store.ts`, `play.ts`, `challenges.ts`, `random-events.ts`, `vip.ts`, tes dialog/interaksi/VIP, `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md`, dan `07-vip-meja-gift-one-coin.md`.
- **Pemeriksaan:** `pnpm check`, `pnpm build`, `pnpm test` (`580/580`), `pnpm audit:interactions warung-bakso`, `pnpm audit:interactions panjat-pinang`, dan `git diff --check` lulus. Audit Warung Bakso sempat gagal satu komentar order acak sekali, lalu dua pengulangan lulus penuh.
- **Perlindungan data:** seed ditambahkan secara aditif ke SQLite (`INSERT OR IGNORE`); tidak ada reset atau penghapusan preset, dialog operator, profil, maupun log.
- **Keterbatasan:** bukti berasal dari tes dan simulator lokal; belum membuktikan penonton LIVE benar-benar mendengar TTS atau UAT tampilan/latensi perangkat. Ucapan selain `PAY_HONEST` tetap membutuhkan V5 Dialogue aktif.
- **Langkah berikutnya:** Uji pada simulator/preview dengan V5 aktif: satu Rose, perpanjangan gift, pesanan VIP sampai tersaji, `KELUAR`, tantangan, drama, vote cuaca sampai berubah, dan `bersih` sampai animasi selesai. Lulus bila nama/varian/waktu sesuai kejadian, tidak ada ucapan sukses sebelum tindakan selesai, dan audio tidak menimpa dialog prioritas.

## Serah Terima 2026-12-31 — Bayar di Konter dan Adegan Gift Setelah Masuk

- **Selesai:** Perintah bayar `BAYAR`, `PAY`, `BAYAL`, dan alias terkait saat makan memindahkan karakter ke fase jalan menuju koki; koki lalu memberi respons TTS lewat kategori SQLite `PAY_HONEST`, tetap aktif saat dialog V5 mati. Seed memuat 100 variasi unik tambahan, dimasukkan aditif dengan `INSERT OR IGNORE`. Adegan setiap gift sekarang menunggu karakter pengirim keluar dari fase spawn/masuk; saat adegan aktif pengirim difokuskan ke tengah termasuk VIP yang duduk, lalu VIP kembali ke kursi. Gift non-VIP memakai karakter presentasi tanpa pesanan/kursi gratis. Hak akses VIP satu koin dan durasi per gift tidak berubah.
- **Kebutuhan terkait:** PRD `P22`; SRS `WB-PAY-WALK`, `WB-PAY-DIALOG`, `WB-GIFT-ENTRY`, `WB-VIP-SEAT-1COIN`.
- **Radius dampak:** parser/status permainan, transisi pelanggan dan FIFO gift, SQLite bank dialog, tipe snapshot, animasi posisi karakter dan jalur bayar, kompatibilitas klien, tes, PRD/SRS.
- **File utama:** `games/warung-bakso/payment-policy.ts`, `games/warung-bakso/play.ts`, `games/warung-bakso/dialogue-seed.ts`, `games/warung-bakso/types.ts`, `apps/renderer/index.ts`, `apps/renderer/layout.ts`, `packages/client/index.ts`, serta tes dan SRS Warung Bakso.
- **Pemeriksaan:** `pnpm check`, `pnpm build`, `NODE_OPTIONS=--use-system-ca pnpm test` (`572/572`), `pnpm audit:interactions warung-bakso`, `pnpm run e2e`, dan `git diff --check` lulus.
- **Perlindungan data:** tidak mengubah atau mereset database lokal. Seed baru hanya ditambahkan saat bank SQLite dimulai; baris preset, dialog lain, profil dan log yang sudah ada dipertahankan.
- **Keterbatasan:** uji memakai simulator lokal. Tes memverifikasi kategori/dialog yang dipilih, tetapi tidak membuktikan suara benar-benar terdengar ke penonton LIVE atau latensi perangkat TikFinity. Efek gift bergerak ke tengah mengikuti snapshot adegan; kelancaran gerak dan keterbacaan tetap perlu UAT pada preview 9:16.
- **Langkah berikutnya:** Jalankan simulator dari worktree ini. Uji beberapa alias bayar saat karakter makan, pastikan berjalan ke koki dan dialog berbeda keluar; kirim gift saat karakter baru masuk dan saat VIP duduk, pastikan karakter tampak dulu, efek tampil ketika terpusat, VIP kembali ke meja dan timer tetap akumulatif. Lulus bila perilaku itu terlihat konsisten dan audio terkonfirmasi pada perangkat LIVE pemilik.

## Serah Terima 2026-12-31 — Panel Database Dashboard

- **Selesai:** Menambahkan bagian sidebar `Data → Database Penonton` untuk seluruh game terdaftar. Operator dapat mencari profil dengan filter game/sumber dan halaman 50 baris, membaca metrik kunjungan/interaksi/koin, melihat jumlah baris tiap tabel, serta membuka leaderboard Poin Bakso top 30 yang tetap terpisah antara Simulator dan TikFinity. Tombol ekspor mengunduh backup SQLite utuh saat server berjalan.
- **Kebutuhan terkait:** PRD `P21`; SRS `S29` pada Dashboard dan database SQLite.
- **Radius dampak:** API server baca-saja dan backup, pembatasan akses loopback/proxy, Dashboard/sidebar bersama, tipe tab Warung Bakso/Panjat Pinang/generic, packaging runtime, tes, PRD dan SRS. Tidak ada perubahan schema atau isi database.
- **File utama:** `apps/server/database-routes.ts`, `apps/server/index.ts`, `apps/dashboard/database-panel.tsx`, `apps/dashboard/index.tsx`, `apps/dashboard/theme.css`, `packaging/stage.ts`, `tests/database-dashboard.test.ts`, PRD/SRS.
- **Pemeriksaan:** `pnpm check`, `pnpm build`, `pnpm test` (`568/568`), `pnpm audit:interactions warung-bakso`, `pnpm audit:interactions panjat-pinang`, tes packaging, dan `git diff --check` lulus.
- **Perlindungan data:** Dashboard tidak menyediakan hapus, reset, edit, atau pemangkasan. Endpoint memerlukan token operator, ditolak dari request tunnel/proxy, tidak mengirim ID internal/isi komentar ke UI, dan backup diekspor lokal. File backup mencakup profil, skor, preset, serta seluruh tabel/log; pemilik harus menyimpannya sebagai data privat.
- **Keterbatasan:** Verifikasi memakai SQLite sintetis dan simulator lokal; belum UAT tampilan pada Dashboard pemilik atau TikFinity/LIVE nyata. Menu membaca seluruh profil, tetapi leaderboard khusus Poin Bakso karena hanya game itu yang memiliki skema `bakso_scores`.
- **Langkah berikutnya:** Jalankan Dashboard dari worktree ini dan UAT manual tab Database; lulus bila pencarian/halaman memuat profil sesuai sumber, leaderboard tidak mencampur sumber, backup dapat dibuka sebagai SQLite serta memuat preset dan log, dan semua data aktif tetap utuh.

## Serah Terima 2026-12-31 — Reset Skor Bakso dan Preservasi Log

- **Selesai:** Leaderboard persisten baru menghitung +1 saat mangkuk berhasil disajikan ke kursi dan +2 per koin gift (pengganda FEVER tetap berlaku jika Poin Gift aktif). Like/follow tetap memengaruhi Hype saja. Sajian reguler dan pengantaran pesanan VIP dicatat masing-masing satu kali; angka pesanan tersaji terpisah dari poin. Papan Simulator dan TikFinity terpisah. Pembersihan lokal mengosongkan `viewer_profiles` (885 → 0), `viewer_session_quota` (47 → 0), dan memastikan `bakso_scores` kosong. Preset, bank dialog, serta semua tabel log tetap utuh. Retensi otomatis log/profil/daily coin/evaluasi dinonaktifkan.
- **Kebutuhan terkait:** PRD `P03`, `P20`; SRS gameplay Warung Bakso dan SQLite.
- **Radius dampak:** skor, profil viewer, persistensi SQLite, Hype/ucapan leaderboard, HUD dan TTS, retensi viewer/daily coin/evaluasi, simulator/audit, PRD, SRS, tes. Game Panjat Pinang tidak mengubah gameplay; tabel log SQLite bersama kini tidak dipangkas otomatis.
- **File utama:** `games/warung-bakso/play.ts`, `games/warung-bakso/viewer-store.ts`, `apps/renderer/hud.ts`, `apps/server/tts.ts`, `apps/server/eval-store.ts`, `apps/server/daily-coins.ts`, tes viewer/score/retensi, PRD dan SRS SQLite/Warung Bakso.
- **Pemeriksaan:** `pnpm check`, `pnpm build`, `NODE_OPTIONS=--use-system-ca pnpm test` (566/566), `pnpm audit:interactions warung-bakso` (25/25), dan `git diff --check` lulus. Query SQLite baca-saja sebelum reset membuktikan preset 10, dialog 438 + fragmen 351, viewer event 8.451, viewer speech 925, daily coin event 207, ledger 5, CTA 296 + playback 19, dan evaluasi 61 + dampak 2.051 tetap sama sesudah reset.
- **Keterbatasan:** Simulator lama di port 3210 dari checkout lain dihentikan supaya tidak menulis profil lama kembali; belum LIVE/TikFinity sungguhan. Perlu menjalankan ulang server dari worktree ini sebelum UAT. Tidak ada penghapusan manual per penonton yang diubah; permintaan hapus eksplisit tetap berlaku.
- **Langkah berikutnya:** Jalankan simulator dari worktree ini dan uji manual: satu Mawar 1 koin memberi 2 poin/VIP; tiap sajian sukses menambah 1 poin dan 1 sajian; likes/follow tidak menambah leaderboard; restart mempertahankan skor; preset/dialog/log lama tetap tersedia.

## Serah Terima 2026-12-31 — Perbaikan Lintasan Koki VIP dan Panel Antrean

- **Selesai:** Lintasan antar VIP tidak lagi melalui lorong tengah di dalam gerobak; koki naik di atas bibir konter, menuju lorong luar `x=±3.85`, mengantar mangkuk di sisi meja lalu kembali. Model koki kini memiliki kaki/sepatu dengan ayunan langkah saat bergerak. Kartu antrean tidak disembunyikan saat kosong: menampilkan `Antre (0)` dan `Belum ada antrean`, lalu memperbarui nama saat ada antrean. Efek milestone personal VIP tidak lagi mengganti efek gift katalog.
- **Kebutuhan terkait:** `WB-VIP-ORDER-AT-SEAT`, `WB-VIP-SEAT-1COIN`, `S13`.
- **Radius dampak:** renderer koki dan HUD Warung Bakso, helper game VIP, katalog gift, daftar berkas paket runtime, tes renderer/interaksi dan SRS. Panjat Pinang hanya tersentuh audit paritas, tanpa perubahan perilaku.
- **File utama:** `apps/renderer/chef.ts`, `apps/renderer/hud.ts`, `apps/renderer/style.css`, `games/warung-bakso/vip.ts`, `games/warung-bakso/play.ts`, `packaging/stage.ts`, tes VIP/renderer/gift, SRS Warung Bakso Bagian 04 dan 07.
- **Pemeriksaan:** Tes terarah `32/32`; `pnpm check`, `pnpm build`, `NODE_OPTIONS=--use-system-ca pnpm test` (`562/562`), tes packaging, `npm run audit:interactions -- warung-bakso`, `npm run audit:interactions -- panjat-pinang`, dan `git diff --check` lulus.
- **Keterbatasan:** Tes lintasan membuktikan waypoint dan kondisi jalan, bukan inspeksi visual setiap sudut/kursi. Koki melangkahi bibir konter saat keluar/masuk lorong; kewajaran gerak dan keterbacaan kaki perlu UAT pemilik. Audit simulator tidak membuktikan TikFinity atau LIVE Studio nyata.
- **Langkah berikutnya:** UAT preview vertikal dengan VIP di kursi dekat dan jauh pada kedua sisi; lulus bila mangkuk sampai tanpa tembus gerobak/meja, kaki tampak sepanjang jalan, serta panel antrean kosong/terisi tetap terbaca di safe zone.

## Serah Terima 2026-12-30 — TODO Pengantaran VIP dan Panel Antrean

- **Selesai:** Mencatat temuan visual dari pemilik pada SRS: jalur koki mengantar VIP menembus gerobak, kaki koki tidak tampak saat berjalan, dan panel antrean hilang ketika kosong. SRS sekarang meminta panel kosong tetap terlihat dengan teks status dan menetapkan batas safe zone 9:16.
- **Kebutuhan terkait:** `WB-VIP-ORDER-AT-SEAT`, `WB-VIP-SEAT-1COIN`, `S13` (HUD/safe zone).
- **File utama:** `docs/srs/warung-bakso/07-vip-meja-gift-one-coin.md`, `docs/srs/warung-bakso/04-visual-3d-kamera-hud-dan-zona-aman.md`.
- **Pemeriksaan:** Perubahan dokumentasi ditinjau dan `git diff --check` bersih; belum ada tes runtime karena permintaan ini hanya menambahkan TODO.
- **Keterbatasan:** Belum ada perbaikan kode. Jalur koki, pose kaki, dan visibilitas panel kosong tetap bug terbuka; batas safe zone perlu dibuktikan pada pratinjau 9:16. Belum diuji UAT LIVE.
- **Langkah berikutnya:** Perbaiki lintasan koki dengan waypoint yang mengitari gerobak, pulihkan animasi langkah/kaki, dan pertahankan kartu antrean dalam keadaan kosong; lulus bila tes renderer/interaksi menunjukkan panel kosong dan terisi di safe zone, lalu koki sampai ke kursi VIP tanpa menembus properti.

## Serah Terima 2026-12-30 — Tampilan Daftar Gift Vertikal

- **Selesai:** Daftar 6 Gift Berurutan pada kedua game diubah dari grid kartu kecil menjadi daftar vertikal bernomor dengan satu gift per baris. Nama, animasi, nilai koin, status dicoba, sorotan gift berikutnya, dan progres auto tetap tersedia.
- **Kebutuhan terkait:** `S25`, `WB-GIFT-3D-SYNC`, `PP-GIFT-17AN`.
- **Radius dampak:** panel Dashboard bersama Warung Bakso/Panjat Pinang, CSS panel, tes UI, dan SRS. Tidak mengubah event, ekonomi, atau runtime animasi game.
- **File utama:** `apps/dashboard/components/gift-sequence-panel.tsx`, `apps/dashboard/theme.css`, `tests/dashboard-multigame.test.ts`, dan dokumen SRS gift.
- **Pemeriksaan:** Tes layout awal gagal pada implementasi grid; tes terarah kemudian lulus. `pnpm check`, `node scripts/build.mjs`, dan `NODE_OPTIONS=--use-system-ca pnpm test` lulus (`553/553`); `git diff --check` bersih. `pnpm run e2e` berhenti sebelum panel gift karena locator mencari heading pengaturan yang tersembunyi.
- **Keterbatasan:** E2E tidak memberi verifikasi visual panel ini karena berhenti pada locator tersebut; UAT tampilan akhir tetap dilakukan pemilik di Dashboard.
- **Langkah berikutnya:** Pemilik UAT pada Dashboard 3210 memeriksa enam baris, teks animasi terbaca penuh, tombol urutan/auto tetap dapat dipakai; lulus bila gift tidak lagi tampil sebagai kotak-kotak grid.

## Serah Terima 2026-12-30 — Label Animasi Katalog 6 Gift Berurutan

- **Selesai:** Kartu Warung Bakso dan Panjat Pinang kini menjelaskan animasi yang benar-benar dipakai. Metadata katalog Panjat Pinang juga menentukan gift simulator agar ID, tier, dan koin sama dengan kartu; Kembang Api memakai key `fireworks` (1.088 koin/T5), bukan event Galaxy. Pemakaian scene visual bersama pada tier berbeda disebutkan eksplisit.
- **Kebutuhan terkait:** `S12`, `S25`, `WB-GIFT-3D-SYNC`, `PP-GIFT-17AN`.
- **Radius dampak:** metadata katalog UI per-game, resolusi gift Panjat Pinang, panel gift, tes dan SRS kedua game. Tidak mengubah ekonomi runtime/live; hanya menyamakan event simulasi pilihan dengan kartu Panjat Pinang.
- **File utama:** `games/warung-bakso/gifts.ts`, `games/panjat-pinang/gifts.ts`, `apps/dashboard/games/panjat-pinang/workspace.tsx`, `apps/dashboard/components/gift-sequence-panel.tsx`, tes katalog, dan SRS.
- **Pemeriksaan:** Tes terarah gift/dashboard/Panjat Pinang lulus `38/38`. Pemeriksaan terintegrasi masih berjalan.
- **Keterbatasan:** Label animasi menjelaskan adegan yang dipakai; simulator tidak membuktikan hasil TikFinity/LIVE nyata. Beberapa tier sengaja memakai visual renderer inti yang sama.
- **Langkah berikutnya:** Pemilik UAT jalankan daftar 6 gift pada masing-masing game dan cocokkan kartu dengan animasi serta status gift di frame; lulus bila seluruh enam pasangan tampil sesuai deskripsi dan gift Panjat memakai jumlah koin/tier pada kartu.

## Serah Terima 2026-12-30 — Mode Hype Tanpa Overflow, Satu Ledakan per Aksi

- **Selesai:** Mode `no-overflow` pada Warung Bakso dan Panjat Pinang sekarang mengeluarkan maksimal satu burst untuk tiap aksi energi yang melewati ambang, memilih level tertinggi yang tercapai. Level yang terlewati tetap dibuka, sementara overflow tetap nol dan tidak membuat burst susulan saat Wave berganti. Label dashboard kini menjelaskan batas tersebut.
- **Kebutuhan terkait:** `S12`, `S25`, `WB-GIFT-3D-SYNC`, `PP-GIFT-17AN`.
- **File utama:** `games/warung-bakso/hype-tank.ts`, `games/panjat-pinang/hype-tank.ts`, kedua kontrol `hypeOverflowCap` di Dashboard, tes tangki, dan SRS gift kedua game.
- **Pemeriksaan:** Tes tangki + Panjat Pinang `25/25`; `pnpm check` lulus; `node scripts/build.mjs` lulus; dashboard + packaging `18/18`; `NODE_OPTIONS=--use-system-ca pnpm test` lulus `550/550`; `npm run audit:interactions -- warung-bakso` dan `-- panjat-pinang` keduanya keluar `0`.
- **Keterbatasan:** Audit otomatis memakai simulator dan tidak membuktikan audio/animasi pada LIVE Studio nyata. Mode `cap-1-wave` dan `unlimited` mempertahankan perilaku burst beruntun yang lama.
- **Langkah berikutnya:** UAT simulator pada kedua game: pilih “1 Ledakan per Aksi · Tanpa Overflow”, kirim gift besar yang melewati beberapa level, lalu pastikan hanya burst level tertinggi tampil, Wave berganti tanpa burst susulan, dan saldo/poin gift tetap utuh.

## Serah Terima 2026-12-30 — Spesifikasi Akses Meja VIP Gift 1 Koin

- **Selesai:** Ditambahkan rancangan target `WB-VIP-SEAT-1COIN`, `WB-VIP-ORDER-AT-SEAT`, dan `WB-VIP-WEATHER-FASTLANE` ke SRS Warung Bakso Bagian 07 dan PRD P19. Aturannya mencakup penambahan 30 detik per unit gift, VIP prioritas ketika kursi penuh, pesanan dari meja, satu komentar cuaca dari VIP duduk, cooldown 45 detik, `KELUAR`, animasi, dan kriteria penerimaan. Gift VIP memberi poin pribadi, receipt, dan adegan gift; kontribusinya ke Wave Hype bersama dikecualikan, sementara Hype dari event lain tetap berfungsi.
- **Radius dampak:** Dokumentasi PRD/SRS dan indeks. Tidak mengubah kode atau perilaku runtime; status spesifikasi tetap target/pending.
- **File utama:** `docs/srs/warung-bakso/07-vip-meja-gift-one-coin.md`, `docs/srs/warung-bakso/README.md`, `docs/SRS.md`, `docs/PRD.md`.
- **Pemeriksaan:** Pemeriksaan tautan, cakupan ID, dan diff dokumentasi dilakukan; belum ada tes runtime karena belum ada implementasi.
- **Keterbatasan:** Implementasi state VIP, delivery animation, UI timer/nameplate, dan acceptance tests belum dikerjakan. Durasi aditif tanpa batas berarti gift yang dikirim lebih awal dapat menimbun waktu akses.
- **Langkah berikutnya:** Implementasikan target P13 dengan tes perilaku dan audit lintas lapisan; lulus bila seluruh kriteria penerimaan di SRS 07 terbukti pada simulator, lalu siapkan daftar UAT LIVE.

## Serah Terima 2026-12-30 — HUD Antrean Panjat Pinang Selalu Terlihat

- **Selesai:** Kartu antrean tetap terpasang di semua state HUD, tampil lebih kontras dan lebar, berada di atas lapisan arena; nama tiap slot aktif sekarang disertai posisi serta tanda `ANTRE`.
- **Kebutuhan terkait:** `PP-SAFE-ZONE` dan SRS visual Panjat Pinang (`docs/srs/panjat-pinang/04-visual-3d-kamera-hud-dan-zona-aman.md`).
- **Radius dampak:** renderer HUD/CSS, tes renderer dan safe-zone, SRS. Tidak mengubah kontrak snapshot, server, ekonomi, atau aturan antrean.
- **File utama:** `apps/renderer-panjat/hud.ts`, `apps/renderer-panjat/style.css`, `tests/panjat-renderer.test.ts`, `tests/panjat-standard-sync.test.ts`, SRS visual Panjat Pinang.
- **Pemeriksaan:** Tes renderer awal gagal pada label lama `1. @Sari`; sesudah perubahan `node --use-system-ca --test tests/panjat-renderer.test.ts tests/panjat-standard-sync.test.ts` lulus 28/28.
- **Keterbatasan:** Waiting Pool hanya menampilkan jumlah orang yang menunggu, bukan nama tiap orang. Belum diuji pada siaran LIVE nyata.
- **Pemeriksaan integrasi:** `pnpm check`, `pnpm build`, `pnpm audit:interactions panjat-pinang`, packaging (2/2), dan suite penuh `node --use-system-ca --test tests/*.test.ts` (547/547) lulus. `pnpm test` tanpa opsi CA gagal pada tes HTTPS viewer karena sertifikat sistem lokal; suite dengan CA Windows lulus. Audit memakai simulator lokal, bukan sesi LIVE.
- **Langkah berikutnya:** Pemilik UAT melihat preview vertikal dan LIVE Studio; lulus bila label posisi/nama tetap terbaca selama antre dan tidak tertutup UI TikTok.

## Serah Terima 2026-12-30 — Dev Dashboard Auto-Reload

- **Selesai:** `pnpm dev` membangun bundle Dashboard dengan esbuild watch dan memuat ulang browser setelah build sukses. Menjalankan server Simulator sementara di `127.0.0.1:3211` dengan database memori; server normal tidak memasang route reload kecuali diberi kunci dev.
- **Kebutuhan terkait:** `S25` (Dashboard); alat pengembangan lokal, tidak mengubah kebutuhan game.
- **Radius dampak:** bundle Dashboard dev-only, server opt-in SSE reload dengan kunci acak dan loopback check, skrip/package command, packaging helper, tes dan panduan. Tidak mengubah state game, API Dashboard produksi, kontrak SDK atau jalur LIVE.
- **File utama:** `scripts/dev-dashboard.mjs`, `apps/dashboard/dev-reload.ts`, `apps/server/dashboard-dev-reload.ts`, `apps/server/index.ts`, `packaging/stage.ts`, `package.json`, `tests/dashboard-live-reload.test.ts`, `README.md`, `docs/LOCAL.md`.
- **Pemeriksaan:** Tes route SSE berotorisasi dan shutdown lulus; route tidak terpasang pada server biasa. Uji Playwright lokal membuktikan perubahan file memicu reload (`before: 1`, `after: 2`, SSE `200`). `pnpm check`, `pnpm build`, seluruh unit test (547/547), packaging (2/2), dan E2E Dashboard lulus.
- **Keterbatasan:** Ini auto-reload satu halaman, bukan HMR: nilai input lokal yang belum dikirim hilang saat reload. Build gagal mempertahankan halaman terbuka dan melaporkan kesalahan di terminal. Data simulator berada di memori dan reset saat `pnpm dev` dihentikan.
- **Langkah berikutnya:** Pemilik UAT menjalankan `pnpm dev`, membuka `http://127.0.0.1:3211/dashboard`, lalu menyimpan edit file Dashboard; lulus bila build sukses memuat ulang browser dan server normal tetap tidak menyediakan route reload.

## Serah Terima 2026-12-30 — Tambahkan Aksi Cepat KAPUR

- **Selesai:** Menambahkan tombol `🧽 KAPUR` pada chip Interaksi simulator Panjat Pinang dan mencantumkan `KAPUR` pada label serta placeholder input. Tombol mengirim komentar `KAPUR` melalui jalur simulator yang sudah ada.
- **Kebutuhan terkait:** `PP-PARSER`, `PP-MENU-1-6`, `S25`, `S26`.
- **Radius dampak:** UI Dashboard Panjat Pinang dan bukti tes/SRS. Tidak mengubah parser, efek kapur runtime, kontrak SDK, server/persistensi, atau game lain.
- **File utama:** `apps/dashboard/games/panjat-pinang/workspace.tsx`, `tests/dashboard-multigame.test.ts`, `docs/srs/panjat-pinang/02-parser-chat-angka-emote-cuaca.md`, indeks `docs/srs/panjat-pinang/README.md` dan `docs/SRS.md`, `docs/STATUS.md`.
- **Pemeriksaan:** Tes perilaku UI baru gagal sebelum tombol ditambahkan; sesudahnya panel + standar sinkron game lulus 30/30, `pnpm check`, `pnpm build`, seluruh unit suite (545/545), packaging (2/2), dan E2E Dashboard lulus.
- **Keterbatasan:** Belum UAT visual pada perangkat pemilik.
- **Langkah berikutnya:** UAT simulator; lulus bila chip KAPUR terlihat, menambah aksi kapur pada pemanjat aktif, dan mengurangi oli sesuai aturan yang sudah ada.

## Serah Terima 2026-12-30 — Siaran LIVE Menjadi Tab Nomor 2

- **Selesai:** Memindahkan Siaran LIVE ke posisi kedua pada sidebar untuk semua game; urutan menjadi `1. Koneksi & Link`, `2. Siaran LIVE`, `3. Gameplay`, `4. Interaksi & S.A.N.J.U.N.G.`, `5. Audio & Cuaca`, `6. Simulator & Pantau`. ID tab dan konten masing-masing tidak berubah.
- **Kebutuhan terkait:** `S25`, `S26`.
- **Radius dampak:** hanya urutan dan label navigasi Dashboard, tes urutan tab, serta SRS Dashboard. Tidak mengubah kontrak, server/persistensi, transport, atau state operator; tab memakai ID yang sama. Berlaku pada seluruh game karena sidebar bersama.
- **File utama:** `apps/dashboard/index.tsx`, `scripts/browser.mjs`, `tests/dashboard-multigame.test.ts`, `docs/srs/03-dashboard-live-cycle-coins.md`, SRS per-game terkait, `docs/SRS.md`, `docs/STATUS.md`.
- **Pemeriksaan:** Tes urutan baru gagal pada urutan lama sebelum implementasi; sesudahnya `tests/dashboard-multigame.test.ts` lulus 10/10, `pnpm check`, `pnpm build`, unit suite `node --use-system-ca --test tests/*.test.ts` (544/544), `tests/packaging.test.ts` (2/2), dan `pnpm run e2e` lulus. E2E awal juga menemukan selector tab lama; diperbarui ke tab 2 lalu E2E lulus.
- **Keterbatasan:** Belum UAT visual pada perangkat pemilik.
- **Langkah berikutnya:** UAT kedua game; lulus bila tab nomor 2 membuka panel Siaran LIVE dan tombol lain membuka panel yang sama seperti sebelumnya.

## Serah Terima 2026-12-30 — Satu Kontrol Gift pada Interaksi Penonton

- **Selesai:** Menghapus hanya panel tombol manual **Tes Cepat 13 Animasi 3D** dari tab Interaksi penonton Warung Bakso. **Daftar 6 Gift Berurutan** tetap menjadi kontrol simulasi gift; katalog 13 visual key dan seluruh efek runtime tidak berubah.
- **Kebutuhan terkait:** `S12`, `S25`, `S26`, `P14`.
- **Radius dampak:** Perubahan hanya UI Dashboard Warung Bakso dan dokumentasi; tidak mengubah katalog/tipe SDK, API/server/persistensi, transport, sinkronisasi operator, atau workspace Panjat Pinang. CSS tidak berubah sehingga anti-stretched input tidak terdampak.
- **File utama:** `apps/dashboard/games/warung-bakso/workspace.tsx`, `tests/dashboard-multigame.test.ts`, `docs/srs/warung-bakso/03-gift-6tier-hype-dan-animasi-3d.md`, `docs/SRS.md`, `docs/plans/plan_warung_bakso_buku_menu_sanjung.md`, `README.md`.
- **Pemeriksaan:** Tes baru terbukti gagal sebelum penghapusan; sesudahnya `tests/dashboard-multigame.test.ts` lulus 10/10. `pnpm check`, `pnpm build`, `tests/packaging.test.ts` (2/2), `pnpm run e2e`, dan seluruh unit suite (544/544 dengan `node --use-system-ca`) lulus.
- **Keterbatasan:** E2E memastikan alur Dashboard/simulator tetap jalan, tetapi tampilan browser belum diperiksa khusus untuk memastikan lipatan hilang pada perangkat pemilik.
- **Langkah berikutnya:** UAT Dashboard; lulus bila tombol Tes Cepat 13 Animasi tidak tampil, Daftar 6 Gift Berurutan tetap tampil, dan urutan simulasi gift tetap berjalan.

## Serah Terima 2026-12-30 — Nameplate Spawn di Tepi Viewport

- **Selesai:** Nameplate karakter Warung Bakso kini tetap pada jangkar kepala dan disembunyikan jika kotak DOM-nya melampaui viewport; label tidak lagi dijepit masuk ke margin kiri/kanan saat karakter masih di luar frame.
- **Kebutuhan terkait:** `S18`, `S15.0–S15.7`, `WB-SAFE-ZONE`.
- **Radius dampak:** tipe/helper renderer `projectSafeLabel`; konsumen hanya nameplate pelanggan `apps/renderer/index.ts` yang memakai `preserveAnchor: true`. Helper label lain yang tidak memakai opsi itu tetap memakai aturan clamp lama. Tidak mengubah API server, persistensi, Dashboard, atau parity game Panjat Pinang.
- **File utama:** `apps/renderer/safe-zone.ts`, `tests/gift-safe-zone.test.ts`, `docs/srs/warung-bakso/04-visual-3d-kamera-hud-dan-zona-aman.md`, `docs/SRS.md`.
- **Pemeriksaan:** `node --test tests/gift-safe-zone.test.ts` lulus 8/8. Tes regresi baru terlebih dahulu gagal pada perilaku lama, lalu lulus setelah perbaikan. `pnpm check`, `pnpm build`, `node --test tests/packaging.test.ts`, serta seluruh suite `node --use-system-ca --test tests/*.test.ts` (543/543) lulus. `pnpm test` tanpa opsi CA gagal pada tes HTTPS lokal karena Node tidak mempercayai sertifikat lingkungan (`UNABLE_TO_VERIFY_LEAF_SIGNATURE`); suite yang sama lulus saat CA sistem diaktifkan.
- **Keterbatasan:** Belum ada inspeksi visual browser atau UAT siaran/perangkat pemilik; tes membuktikan proyeksi tepi dan perilaku renderer secara otomatis.
- **Langkah berikutnya:** UAT simulator/browser dengan beberapa karakter spawn bersamaan; lulus bila label tetap terpasang ke kepala masing-masing dan baru muncul setelah seluruh kotak label berada di frame.

> **Branch Aktif:** `codex/liveplay-2026-12-30` (bercabang dari `origin/main` @ `8d02c72`)<br>
> **Kebijakan Dokumen:** Berkas ini **hanya** memuat fitur yang terbukti lulus pemeriksaan otomatis terbaru (`tsc --noEmit`, `node scripts/build.mjs`, `node --test tests/*.test.ts`). Fitur yang belum di-UAT pada perangkat nyata dipisahkan secara tegas di bagian bawah.

---

## 1. Matriks Fitur Teruji (Terverifikasi Otomatis & Simulator)

| ID | Fitur / Subsistem | Berkas Utama | Bukti Verifikasi Terakhir |
| :--- | :--- | :--- | :--- |
| **Core / Multi-Game** | Registry multi-game (`warung-bakso`, `panjat-pinang`, + dukungan `gameId` baru otomatis) | `games/registry.ts`, `packages/core/index.ts`, `apps/server/index.ts` | `tests/registry.test.ts`, `tests/game-switcher.test.ts` |
| **S26 · Alur 1→6, Tab S.A.N.J.U.N.G. & Koin Hari Ini** | Urutan sidebar seragam lintas game `Persiapan (1–5)` (`1. Koneksi & Link`, `2. Siaran LIVE`, `3. Gameplay` berjudul seragam **`Aturan Gameplay (tanpa reset)`**, tab khusus **`4. Interaksi & S.A.N.J.U.N.G.`**, `5. Audio & Cuaca`) → `Operasional (6)` (`6. Simulator & Pantau`), 9 opsi live Panjat Pinang (termasuk `Batas Waktu Giliran 30–120d`, `Tingkat Licin Oli`, `Perisai VIP`, `Gaya Daftar Menu`, `VIP Bundaran`), modularisasi `index.tsx` (`849` baris), & SQLite `daily_coin_ledger` | `apps/dashboard/index.tsx`, `apps/dashboard/components/coin-banner.tsx`, `apps/dashboard/components/preview-aside.tsx`, `apps/dashboard/components/panjat-sanjung-panel.tsx`, `apps/dashboard/games/panjat-pinang/workspace.tsx`, `apps/dashboard/games/warung-bakso/workspace.tsx`, `apps/server/daily-coins.ts` | `tests/dashboard-multigame.test.ts`, `tests/dashboard.test.ts`, `tests/panjat-standard-sync.test.ts` (10/10), `tests/packaging.test.ts` |
| **S25 · Dashboard Permanen** | Shell Dashboard permanen untuk semua `gameId`: Kontrol TikTok LIVE, Siklus LIVE Terjadwal, 3 mode tautan tersimpan, kamera 4-mode, & `GenericGameWorkspace` untuk game baru | `apps/dashboard/index.tsx`, `apps/dashboard/components/live-studio-panel.tsx`, `apps/dashboard/components/live-cycle-modal.tsx`, `apps/dashboard/games/generic-workspace.tsx`, `apps/server/live-routes.ts` | `tests/dashboard-multigame.test.ts`, `tests/dashboard.test.ts`, `node scripts/build.mjs` |
| **S25 · Katalog Gift 6-Tier** | Katalog tunggal berbasis `daftar-gift-tiktok-koin.md` (1 s/d 44.999 koin, lokal RI + Sultan), klasifikasi 6 Tier Psikologi (`T1`–`T6`), menu HUD ringkas 6 kartu FYP-Safe | `packages/game-sdk/gift-catalog.ts`, `games/warung-bakso/gifts.ts`, `games/panjat-pinang/gifts.ts` | `tests/gift-catalog-v2.test.ts`, `tests/gift-catalog.test.ts`, `tests/ui-symmetry.test.ts`, `tests/panjat-renderer.test.ts` |
| **S20 / S20.1 · HTTPS Lokal & Siklus LIVE** | Auto-HTTPS lokal `mkcert` + fallback HTTP aman, alias `/game.html`, `wss://`, serta pilihan sumber `local-https` / `tunnel` pada jadwal Siklus LIVE | `apps/server/local-https.ts`, `apps/server/live-cycle.ts`, `scripts/setup-local-https.mjs` | `tests/local-https.test.ts`, `tests/live-cycle.test.ts`, `tests/live-cycle-server.test.ts` |
| **S19.8 · Tunnel & Diagnostik TikFinity** | Verifikasi kesiapan URL Quick Tunnel sebelum `ready`, pengaturan Named Tunnel terenkripsi, & diagnostik frame/event TikFinity anonim | `apps/server/tunnel.ts`, `apps/server/tunnel-config.ts`, `packages/connectors/tikfinity/index.ts` | `tests/tunnel.test.ts`, `tests/tunnel-config.test.ts`, `tests/tikfinity.test.ts` |
| **S21 · TTS Multi-Provider** | Pilihan `Azure AI Speech`, `Neural Edge`, & `Browser`, penyimpanan API Key terenkripsi lokal (write-only anti-tunnel), & peran suara per game (`ttsRoles`) | `apps/server/tts-azure.ts`, `apps/server/tts-router.ts`, `apps/server/tts-secrets.ts`, `apps/server/audio-routes.ts` | `tests/tts-secrets-azure.test.ts`, `tests/tts-router-profiles.test.ts`, `tests/audio-routes.test.ts` |
| **Warung Bakso V5/V6** | Antrean & meja, S08 reminder, dialog state-aware V6, micro-challenge, NPC 36 nama acak + 8 warna, profil penonton lokal (`evalChat`), & drama 3D | `games/warung-bakso/play.ts`, `games/warung-bakso/challenges.ts`, `games/warung-bakso/npc.ts`, `games/warung-bakso/dialogue-store.ts`, `games/warung-bakso/viewer-store.ts` | `tests/play.test.ts`, `tests/npc.test.ts`, `tests/challenges.test.ts`, `tests/dialogue-v6.test.ts`, `tests/cta-regression.test.ts`, `tests/viewer-history.test.ts` |
| **Panjat Pinang 3D** | Fisika tiang/oli, antrean VIP & reguler, **Formula 3-Lapis Bahan Bakar (`like-fuel.ts`: Like mikro `+0.06m`/5 tap cap `0.36m/dtk` + Komentar 2 kubu + Gift turbo)**, **Papan Buku Menu 2-Kolom 17-an (`menu-book.ts`: Multi-Gaya `book-17an` / `ticker-compact` / `minimal-fyp`)**, **VIP bundaran bersorak (Mahkota 3D + Aura + Label `👑 VIP #N` + Gelembung Komentar Live)**, **Batas Waktu Giliran `60d` (`warning 15d` + `sudden-death 10d` + `Waktu Habis`)**, 100% gift & prop 3D 17-an non-makanan | `games/panjat-pinang/play.ts`, `games/panjat-pinang/like-fuel.ts`, `games/panjat-pinang/preset.ts`, `games/panjat-pinang/gifts.ts`, `apps/renderer-panjat/menu-book.ts`, `apps/renderer-panjat/arena.ts`, `apps/renderer-panjat/vip-crowd-hud.ts`, `apps/renderer-panjat/hud.ts` | `tests/panjat-standard-sync.test.ts` (9/9), `tests/panjat-*.test.ts` & `tests/packaging.test.ts` (56/56), `npm run audit:interactions -- panjat-pinang` (15/15) |
| **Packaging & Portabilitas** | Manifest staging runtime CLI lengkap tanpa `.env`/rahasia | `packaging/stage.ts` | `tests/packaging.test.ts` |

---

## 2. Bukti Perintah & Hasil Validasi Terakhir

- `tsc --noEmit` → **0 error**
- `node scripts/build.mjs` → **lulus (EXIT 0)**
- `node --experimental-strip-types --test tests/panjat-*.test.ts tests/play.test.ts tests/dashboard-multigame.test.ts tests/dashboard.test.ts tests/packaging.test.ts` → **76/76 lulus (100%)**
- `npm run audit:interactions -- panjat-pinang` → **15/15 lulus (`pageErrors=0`, `evalAnon=true`)**
- Proteksi opsional **`⚡ Batas Overflow Hype`** (`cap-1-wave` default aman LIVE / `no-overflow` / `unlimited`) aktif di `panjat-pinang` & `warung-bakso`, ditambah **Context-Aware Moderator Fokus Pemanjat** (`MC_CLIMB`, `MC_CLIMB_NEAR`, `MC_CLIMB_OIL`, `MC_CLIMB_RIVAL`) di SQLite Panjat Pinang.
- Verifikasi visual 1 frame 9:16 lokal (`recordings/panjat-pinang/eval-1frame.png`) → Papan Buku Menu 2-Kolom 17-an (Gaya A) + VIP #1/#2 bermahkota & gelembung komentar + timer `⏱ 59d` + 0% overlap pita CTA terkonfirmasi.

---

## 3. Belum Terbukti / Menunggu UAT Perangkat Nyata Pemilik

Item berikut **belum** dinyatakan lulus produksi hingga diuji langsung oleh pemilik pada perangkat Windows + TikTok LIVE Studio + TikFinity Desktop:
1. Koneksi TikFinity Desktop LIVE nyata dengan penonton publik (saat ini terverifikasi pada Mock TikFinity & Simulator).
2. Trust store CEF TikTok LIVE Studio terhadap sertifikat lokal `mkcert` (`https://127.0.0.1:3210/game.html` setelah 1× `npm run setup:https`).
3. Siklus LIVE terjadwal (`local-https` / `tunnel`) pada TikTok LIVE Studio Practice Mode (2 sesi berurutan).
4. Uji stabilitas 60 menit penuh (`U09`) pada PC target bersama OBS/LIVE Studio dan audio siaran nyata.

---

## 4. Satu Langkah Berikutnya

- Jalankan UAT lokal pada `dev`: buka Dashboard untuk `warung-bakso` dan `panjat-pinang`, verifikasi panel **Kontrol TikTok LIVE & Siklus LIVE** tampil seragam di kedua game serta menu gift 6-Tier tampil ringkas di pratinjau 9:16; syarat lulus: tidak ada error konsol/layout dan seluruh tombol simulasi gift T1–T6 merespons sesuai tier.

## 5. Serah Terima Audit Branch `dev` (29 Desember 2026)

- **Selesai:** Analisis statis lintas fitur global dan pemetaan domain; temuan beserta akar sebab, dampak, perbaikan, kebutuhan dan bukti kode dicatat di [DEV-BRANCH-DEEP-REVIEW.md](audits/DEV-BRANCH-DEEP-REVIEW.md).
- **Kebutuhan terkait:** `S01–S04`, `S26`, `P06`, `P17`; backlog terpisah `totalLikesRoom`.
- **File utama:** `packages/core/index.ts`, `packages/connectors/tikfinity/index.ts`, `apps/server/index.ts`, `apps/server/daily-coins.ts`, `games/warung-bakso/play.ts`, `games/panjat-pinang/play.ts`.
- **Pemeriksaan:** inspeksi statis source, SRS/PRD, dan inventaris tes terkait; perintah runtime/test tidak dijalankan dalam audit ini. Tidak ada perubahan kode atau kontrak.
- **Keterbatasan:** Belum ada reproduksi dinamis untuk payload gift ekstrem atau fault injection SQLite; koneksi TikFinity/LIVE Studio dan UAT Windows tidak termasuk.
- **Langkah berikutnya:** F-01 (`MAX_GIFT_COUNT = 10000` & cek overflow `coins * count`), F-02 (dedupe dicatat sesudah `onEvent` sukses + `try/catch` callback TikFinity), dan F-03 (transaksi atomik `BEGIN/COMMIT/ROLLBACK` di `daily-coins.ts`) sudah diselesaikan & terverifikasi di `dev-clone` melalui `tests/audit-f01-f03.test.ts` (3/3 lulus). Sisa UAT perangkat Windows nyata + TikFinity Desktop + LIVE Studio.

---

## 6. TODO / Backlog Terjadwal (Panjat Pinang & Lintas-Game)

### Warung Bakso

- [x] **Opsi jatah order non-follower (`nonFollowerOrderLimit`):** tersedia mode `0` (wajib follow dari order pertama), `2` (dua order bebas, default), dan `unlimited`. Prioritas FIFO VIP → follower → lainnya tetap terpisah; detail dan bukti di serah terima terbaru.

- [x] **Durasi Makan Configurable (`eatDurationSec`) & Perapian Kontrol `DINE_AND_DASH`:** selesai pada serah terima 2027-01-01 di bagian atas dokumen.
  - Tambah opsi live opsional **`eatDurationSec`** (rentang `5–60` detik, default `15` detik saat `queueS08` aktif / `5` detik saat mati) di preset Warung Bakso (`games/warung-bakso/preset.ts`), `apps/dashboard/config.ts` (`readLive`), dan **`Aturan Gameplay (tanpa reset)`** (`apps/dashboard/settings.tsx`).
  - Ganti nilai hardcode `15000` (baris `493`) dan ambang teguran `8000` (baris `545`) di `games/warung-bakso/play.ts` agar mengikuti `eatDurationSec` (ambang teguran proporsional, min `3` dtk). VIP tetap memakai timer saldo gift (`+30` dtk/unit).
  - Selaraskan penjagaan `dashAnimsEnabled !== false` pada jalur timeout `STRICT_PAY` / `GRACE_DASH` di `play.ts` baris `501` dan **ubah checkbox menjadi dropdown `Gaya Pose Kabur (DINE_AND_DASH)`** dengan pilihan **`random`** (*Acak Anti-Repeat — Default Aman FYP*), **6 pose spesifik** (`CHEF_LADLE_CHASE` / `Lari Zig-Zag`, `SLIP_FALL` / `Miring Terpeleset`, `DISHWASH_PENALTY` / `Gosok Mangkuk`, `SNEAK_SPOTLIGHT` / `Jalan Mengendap`, `LEFT_SHOE_DASH` / `Lari Terpincang`, `PET_CHASE` / `Lompat Panik`), dan **`off`** (*Mati — Keluar Normal*), tanpa menyiratkan properti 3D tambahan sebelum benar-benar dibuat.
  - **Lulus:** input tersimpan lewat `Simpan aturan gameplay` tanpa reset; default durasi mengikuti S08; reminder proporsional minimum 3 detik; pose `random`, enam pilihan khusus dan `off` bekerja; tes, `tsc --noEmit`, build, dan SRS lulus.

- [ ] **Verifikasi & Perapian Visual 3 Gaya Papan Menu (`menuStyle`):**
  - Uji visual langsung di pratinjau `9:16` (dan/atau tangkapan layar Playwright) untuk ketiga mode **`book`**, **`ticker-compact`**, dan **`minimal-fyp`** di `apps/renderer/menu-book.ts`.
  - Pastikan perpindahan gaya melalui **`Simpan aturan gameplay`** langsung terlihat tanpa reset sesi, posisi elemen (header, footer, papan nama `WARUNG BAKSO NUSANTARA`) tetap simetris, tidak memotong/menutupi karakter 3D, dan aman di zona FYP TikTok.
  - Perbaiki ketidaksesuaian visual bila ditemukan saat cek langsung, lalu dokumentasikan bukti hasilnya di `docs/STATUS.md`.

- [x] **SRS per gift untuk Daftar 6 Gift Berurutan:** dibuat enam SRS mandiri untuk Mawar, Parfum, Donat, Corgi, Galaxy T5, dan TikTok Universe T6. Masing-masing mencatat identitas/tier/koin, jalur trigger/pemetaan, score/FEVER/VIP aktual, visual/SFX/dialog, queue/limit, hasil gagal, dan acceptance criteria. Keenamnya ditautkan dari indeks README Warung Bakso dan `docs/SRS.md`; T5/T6 secara eksplisit berbagi visual key `galaxy`. **Lulus bila** keenam baris daftar memiliki satu tautan SRS masing-masing dan rincian sesuai implementasi.

- [x] **Database S.A.N.J.U.N.G. Multi-Game (SQLite) untuk Panjat Pinang:** `games/panjat-pinang/dialogue-store.ts` terhubung ke `dialogue_entries` SQLite (`game_id = 'panjat-pinang'`, 37+ kalimat 17-an anti-jenuh LRU, kategori & `utteranceId` tampil di log `[TTS]`).
- [ ] **Opsi LLM API Key pada S.A.N.J.U.N.G.:** dukungan opsional API Key (mis. OpenRouter/Groq) sebagai pengganti/pelengkap bank kalimat SQLite.
- [ ] **Rilis Installer Windows (`LivePlay-Setup-vX.X.X.exe` · Inno Setup) & Mode Bank Dialog Kosong (`skipDefaultSeed`):**
  - Tahap Beta/UAT tetap memakai folder portabel (`npm run build:release`).
  - Untuk rilis publik/komersial, bungkus folder portabel + runtime Node.js 24 portabel menjadi installer **`LivePlay-Setup-vX.X.X.exe`** (Inno Setup) yang memasang ke `%LOCALAPPDATA%\Programs\LivePlay\` (non-admin), membuat shortcut Desktop, dan menjaga database lokal terpisah di `%LOCALAPPDATA%\.liveplay\settings.db` agar update versi tidak menimpa data pengguna.
  - Sediakan mode rilis opsional `skipDefaultSeed` agar instalasi pertama dimulai dengan bank dialog kosong (`0` baris) sehingga tiap pengguna menghasilkan narasi unik sendiri lewat **Salin Prompt AI → Impor JSON** (tab `4. Dialog & Reaksi`), dengan `dialogue-routes.ts` tetap membaca skema kategori & placeholder tanpa bergantung pada baris DB.
  - **Lulus bila:** installer non-admin berjalan di PC Windows bersih tanpa Node terinstal, update menjaga data lama, mode dialog kosong tetap stabil tanpa crash/TTS ganda, dan alur **Salin Prompt AI → Impor JSON** langsung mengaktifkan TTS.
- [x] **Perbaikan Mapping Simulator Lokal Panjat Pinang:** tombol simulator gift Panjat Pinang kini mengirim nama gift 17-an resmi (`Nusantara Coin`, `Botol Harapan`, `Topi`, `Konfeti`, `Kembang Api`, `Bundaran HI`).
- [x] **Log Ringkasan 15 Detik Terminal Multi-Game:** `apps/server/monitor.ts` menampilkan metrik Panjat Pinang (`aksi diterima`, `tinggi`, `oli`, `antre`, `juara`) saat aktif di `panjat-pinang`.
- [x] **Perubahan Gaya Daftar Gift & Perluasan Logika Panjat Pinang:** Formula 3-Lapis Bahan Bakar (`like-fuel.ts`) + Papan Buku Menu 2-Kolom 17-an Multi-Gaya (`menu-book.ts`) selesai & teruji.

### Urutan Eksekusi Terjadwal (3 Tahap — Prioritas Aktif)
1. [x] **Tahap 1 (Prioritas Mendesak) — Anti-Shadowban & Integritas TikTok LIVE Panjat Pinang:** Selesai & terverifikasi di `dev-clone` (68+ bank kalimat LRU 12 lintas-tone, 36 nama demo natural, cooldown bot demo 25d, Auto-Director 14d, Zero Engagement-Bait, alias typo alami, & `eval-report.mjs` hitung `clip_ready`; `tsc --noEmit`, `build`, 37/37 tes Panjat & packaging lulus).
2. [x] **Tahap 2 (Standar Multi-Game `S27` + Blueprint v2 Universal) — Unifikasi SQLite Penonton & Voice Rule Engine:** Selesai & terverifikasi di `dev-clone` (`viewer-store.ts` migrasi non-destruktif + `viewer_session_quota` + `voice_rules`, `apps/server/viewer-bridge.ts`, `apps/server/voice-rule-engine.ts`, kategori SQLite `JOIN_NEW`/`JOIN_RETURNING`/`QUEUE_CUE_*` Panjat Pinang, `apps/server/index.ts` turun ke `970` baris, `eval-report.mjs` tampilkan `Audiens`, & optimasi transaksi seed SQLite; `tsc --noEmit`, `build`, 18/18 tes S27/viewer/eval/packaging lulus).
3. [x] **Tahap 3 (Plan Terpisah Khusus Warung Bakso) — Modul 8 `BAYAR/KELUAR` & 6 Animasi 3D `DINE_AND_DASH`:** Selesai & terverifikasi di `dev-clone` (`payment-policy.ts`, state `PAYING`/`DINE_AND_DASH`, 3 mode `autoTimeoutMode`, `dash_animations` & `payment_incidents`, Gift Rescue & Clean Record, 6 animasi 3D `apps/renderer/dash-animations.ts`, kontrol Dashboard `workspace.tsx`, & `games/warung-bakso/play.ts` turun ke `916` baris; `tsc --noEmit`, `build`, 18/18 tes Modul 8/play/dashboard/packaging lulus).
4. [x] **Tahap 4 (Perluasan Siklus LIVE Multi-Game) — Rotasi Jadwal LIVE Beda `gameId` + Auto-Switch & Auto-Start:** Selesai & terverifikasi di `dev-clone` (`LiveCycleRound.gameId` & `LiveCycleState.gameId` di `apps/server/live-cycle.ts`, `performGameSwitch` terhubung ke `createLiveCycle` di `apps/server/index.ts`, dropdown pilih Game per slot di `live-cycle-modal.tsx`, & SRS 03 disinkronkan; `tsc --noEmit`, `build`, 13/13 tes `live-cycle` & `live-cycle-server` lulus).
5. [x] **Tahap 5 (Standar Permanen Game Baru — Anti-Static & Blueprint Kode/Animasi):** Selesai & terverifikasi di `dev-clone` (SRS global `docs/srs/10-standar-game-baru-anti-static.md`, helper bersama `packages/game-sdk/anti-static.ts`, aturan wajib poin 7 di `AGENTS.md`, **Anti-Static Gate** pixel-diff 3D + FYP-safe HUD di `scripts/audit-interactions.mjs`, & `tests/anti-static-gate.test.ts`; `tsc --noEmit`, `build`, 6/6 tes lulus).
6. [x] **Integrasi SQLite Lintas-Sesi, Tangga Konversi Repeat Order → Soft CTA Gift, Voice Rule Engine, Sinkronisasi 3D Modul 8, & Reset Kuota Sesi (`S27` / `plan_integrasi_sqlite_repeat_order_cta_dan_voice_rules.md`):** Selesai & terverifikasi di `dev` (`viewer-store.ts` `markViewerCtaAt`, `payment-policy.ts` `shouldTriggerRepeatOrderGiftCta` cooldown 90d & anti-sultan, hidrasi SQLite lintas-restart `games/warung-bakso/play.ts` (`913` baris) + `games/panjat-pinang/play.ts` (`945` baris) via `games/registry.ts`, aktivasi `voiceRuleEngine.evaluate` + endpoint loopback-only `POST /api/viewer/quota/reset`, tombol `🔄 Reset Kuota Sesi Penonton`, sinkronisasi 3D `dashAnim` + badge `⭐ Teladan`/`🚨 BURONAN`, & `tests/sqlite-repeat-order-cta.test.ts`).
7. [x] **Jadwal Siklus LIVE Fleksibel & Auto End LIVE saat Sepi (`S20.1` / `S25` / `S28`, tergabung dari `feat/live-cycle-flexible-watchdog` + Persistensi SQLite & Mode Simulator):**
   - **Selesai:** Perluasan [`apps/server/live-cycle.ts`](../apps/server/live-cycle.ts) mendukung 2 mode jadwal (**`rest-interval` Jeda Waktu Jam+Menit 1–12 sesi + `startImmediately` + `operatingWindow` jam buka–tutup** vs **`fixed-clock` Waktu Tertentu**) serta **`executionMode: 'live-studio' | 'simulator'`** (dapat dijalankan & diuji penuh di Mode Simulator tanpa menyentuh TikTok LIVE Studio), persistensi SQLite permanen `live-cycle/config-v1` melalui `POST /api/live-cycle/save` & `savedConfig` di `POST /api/live-cycle/status` (`apps/server/live-routes.ts`), modul [`apps/server/viewer-watchdog.ts`](../apps/server/viewer-watchdog.ts) untuk **Auto End LIVE saat Sepi** (preset uji cepat `1/2/3`, `5/10/15`, `10/20/30`, `15/30/45` mnt & input bebas Cek 1/2/3), serta tombol **`💾 Simpan jadwal`**, **`▶ Jalankan jadwal tersimpan`**, dan panel mini **🧪 Simulasi Penonton (`0`/`3`/`7`/`15` + heartbeat 30d)** di Tab `5. Siaran LIVE` (`live-cycle-modal.tsx`, `live-studio-panel.tsx`, `index.tsx`), & sinkronisasi `docs/srs/03-dashboard-live-cycle-coins.md`.
8. [x] **Tahap 7 (Prioritas P0 Pra-LIVE — Selesai & Terverifikasi 100% di `dev`):**
   - **P0.1 Standar Trigger Angka Universal (`1–6`):** `parseMenuSlotNumber()` di `packages/game-sdk/index.ts` tersambung ke `warung-bakso` & `panjat-pinang` (`1`, `1.`, `no 1`, `nomor 2`, `pesan 3`, `pilih 4`, `menu 5`, `6 bang`, font Unicode).
   - **P0.2 UI/UX Banner, Buku Menu `BAYAR/KELUAR`, Pill Antrean Makan & Simulator `Bayar`:** Buku Menu & `pickCallHint` mengedukasi alur `1–4/BAKSO` → `BAYAR/KELUAR`, `#queue-pill` menampilkan `#1–#3` pengantre nyata, dan tombol `Bayar 💳` hadir di Dashboard Simulator.
   - **P0.3 Warung Bakso Meja Panjang 12 Kursi Kanan-Kiri (`SEAT_COUNT = 12`) & Mitigasi Visual 20 Pelanggan:** 2 meja panjang ramping + 6 bangku kanan-kiri per meja (100% di luar daun meja), `seatFacing()`, Rush Hour Chef Speed, antrean memanjang kiri→kanan, jalur keluar `leaveTarget()` anti-tumpuk, `#call` 1 baris tepat di bawah Buku Menu (`top: 34.2%`), Panel Daftar Antrean kiri (`.queue-card`) terhubung SQLite `viewer_profiles` (`Baru` / `N×` / `⭐` / `🚨`), `.card.rank` auto-height, & terverifikasi visual pada 1 frame 9:16 20 pelanggan (`recordings/warung-bakso/eval-20-customers.png`, `525/525` unit test, `25/25` audit interaksi `diff=99.40%`).
   - **P0.4 Multi-Gaya Menu & Anti-Static Gate Warung Bakso:** `menuStyle` (`book` / `ticker-compact` / `minimal-fyp`) aktif live tanpa reset + **Anti-Static Gate** lulus di kedua game (`41/41` audit interaksi, `521/521` unit test).
9. [x] **Tahap 8 (Sinkronisasi UI/UX Tab S.A.N.J.U.N.G. Lintas-Game — Impor/Ekspor JSON Per-`gameId` & Prompt Generator AI):** Selesai & terverifikasi di `dev` (`apps/server/dialogue-routes.ts` multi-game per-`gameId` + isolasi `packGameId` + rollback atomik, CRUD `games/panjat-pinang/dialogue-store.ts`, komponen universal `apps/dashboard/components/sanjung-bank-io.tsx` & `sanjung-prompt.ts` terpasang di Warung Bakso & Panjat Pinang dengan Ekspor JSON, Impor File/Tempel Teks dari Gemini/ChatGPT, & tombol **Salin Prompt AI**; `523/523` unit test lulus).
10. [x] **Tahap 9 (Sisa Paritas Lintas-Game `warung-bakso` ↔ `panjat-pinang` — Selesai & Terverifikasi di `dev`):**
   - [x] **Multi-Gaya Papan Menu (`menuStyle`) di Warung Bakso** *(selesai di P0.4)*.
   - [x] **Anti-Static Gate di `audit:interactions` Warung Bakso** *(selesai di P0.4)*.
   - [x] **Tombol `🔄 Reset Kuota Sesi` di Panjat Pinang:** Terpasang di Dashboard Panjat Pinang (`apps/dashboard/games/panjat-pinang/workspace.tsx` → `/api/viewer/quota/reset`).
   - [x] **Badge Reputasi & Julukan 3D di Panjat Pinang:** `resolvePanjatReputationBadge()` di `apps/renderer-panjat/hud.ts` & `vip-crowd-hud.ts` menampilkan `👑 Sultan`, `🛢️ Ratu Oli`, `🛡️ Pahlawan Kapur`, dan `⭐ Setia`.
   - [x] **Panel Tes SFX di Tab Audio & Cuaca Warung Bakso:** Panel `🔊 Tes Cepat SFX Warung Bakso` (6 tombol SFX langsung) terpasang di `apps/dashboard/games/warung-bakso/workspace.tsx` (`tests/tahap9-parity.test.ts` 3/3 lulus).
11. [x] **Tahap 10 (Polesan UI/UX Layar 9:16 Warung Bakso — Subtitle TTS Transparan & Label Kepala Ringkas — Selesai & Terverifikasi di `dev`):**
   - [x] **Teks TTS Tanpa Latar Belakang (`.chef-bubble` & `.spotlight.caption`):** Latar transparan + outline/shadow gelap kontras tinggi di `apps/renderer/style.css`, sementara kartu Gift/Tantangan/Vote tetap berkartu solid.
   - [x] **Label Karakter di Atas Kepala Lebih Simpel & Mini:** Pil tipis polos tanpa glow neon tebal (`apps/renderer/style.css` & `index.ts`); `Tamu Baru` 1 baris ringkas (`🍜 Nama`), gelar naik/Sultan ukuran mini (`~1.0cqw`), & kelas `.in-queue` untuk barisan antrean.
   - [x] **Papan Nama `🍲 WARUNG BAKSO NUSANTARA` di Atas Menu:** Header permanen `.mb-brand` di `apps/renderer/menu-book.ts` (`top: 12.8%; left: 6%`) dan papan 3D atap kanopi yang terpotong disembunyikan (`board.ts` + `art.ts`; `tests/tahap10-ui-polish.test.ts` 3/3 lulus).
12. [x] **Tahap 11 (Migrasi Database Ucapan Modul 8 Warung Bakso ke SQLite — SOP 5 Langkah — Selesai & Terverifikasi di `dev`):**
   - [x] 5 kategori ucapan bayar/kabur (`PAY_HONEST`, `DINE_AND_DASH`, `DASH_RESCUE`, `BURONAN_RETURN`, `BURONAN_REDEEM`) dimigrasikan ke `dialogue-seed.ts` (17 seed FYP-Safe + fragmen 4-slot A/B/C/D, total `327` seed) & `dialogue_entries` SQLite, terhubung langsung ke `games/warung-bakso/play.ts` (`917` baris `< 920`), serta otomatis muncul di Tab `3. Interaksi & S.A.N.J.U.N.G.`, Ekspor JSON, & **Salin Prompt AI** (`tests/tahap11-mod8-sqlite-speech.test.ts`, total `533/533` unit test lulus, `audit:interactions` kedua game lulus).
   - [ ] *(Opsional)* Perluasan ekspor/impor JSON untuk mencakup tabel `voice_rules` Blueprint v2 (`WELCOME_BACK`, `COMEBACK`, `RANK_UP`, `RIVALRY_ALERT`, `HAPPY_HOUR`, `TROLL_TAG`, `ANTI_SPAM`, `NIGHT_CONTEXT`) per `gameId`.

## 7. Serah Terima Perbaikan Animasi Keluar Warung Bakso (30 Desember 2026)

- **Selesai:** Penyebab pelanggan menghilang di tengah adalah `leaveTarget()` yang mengarah ke `x≈±0,55` untuk kursi sisi dalam, lalu state menghapus pelanggan setelah 2 detik. Sekarang seluruh kursi keluar menuju `|x|>=6,7` sesuai sisi meja; kursi sisi dalam memakai titik belok di depan/belakang meja, dan fase `LEAVING` bertahan 3 detik. Kursi tetap langsung bebas saat pelanggan mulai keluar.
- **Kebutuhan terkait:** `S08`, `S11`, `S14`, `WB-MOD8`.
- **File utama:** `apps/renderer/layout.ts`, `apps/renderer/index.ts`, `games/warung-bakso/play.ts`, `tests/renderer.test.ts`, `tests/queue.test.ts`, `docs/srs/warung-bakso/01-gameplay-alur-antrean-meja.md`.
- **Pemeriksaan Windows lokal:** tes reproduksi gagal sebelum perbaikan pada kursi sisi dalam; setelah perbaikan `pnpm check`, `pnpm build`, tes renderer/queue/pembayaran 16/16, `pnpm test` 539/539, `tests/packaging.test.ts` 2/2, dan `npm run audit:interactions -- warung-bakso --json` lulus (`pageErrors=0`, `evalAnonOk=true`, Anti-Static Gate `diff=99,42%`).
- **Keterbatasan:** Audit browser memeriksa trigger dan render 3D, tetapi belum membuktikan dengan rekaman visual bahwa seluruh 12 pelanggan menyelesaikan lintasan keluar pada PC pemilik. Koneksi LIVE nyata juga belum diuji.
- **Langkah berikutnya dan syarat lulus:** UAT simulator 9:16 pada 12 kursi dengan `BAYAR`/`KELUAR` dan timeout makan; lulus bila pelanggan sisi dalam memutar ujung meja, semua pelanggan tampak keluar di tepi kiri/kanan tanpa menghilang di tengah atau menembus meja, dan kursi kosong dapat langsung dipakai ulang.

## 8. Bukti Pemutaran Audio dan Variasi Ajakan Gift (30 Desember 2026)

- **Selesai pada kode:** Kontrak laporan display menerima `playback_failed` dengan empat alasan terbatas; renderer melaporkan kegagalan autoplay/media/Web Speech dan timeout awal, server mencatatnya sekali per `utteranceId` pada terminal dan JSONL. `eval:report` kini memisahkan `shown`, `playback_started`, `playback_finished`, dan `playback_failed`, serta menandai klip siap tanpa bukti mulai. Delapan seed gift berbeda susunan ditambahkan melalui SQLite; frekuensi, ambang pesanan ke-3, dan cooldown tetap.
- **Kebutuhan terkait:** `S06`, `S21`, `S22`, `S24`. Perubahan kontrak tercatat pada `docs/srs/05-audio-tts-ambience.md`; alur dialog Warung Bakso pada `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md`. Versi naik ke `0.9.0-beta.7.18`.
- **File utama:** `packages/game-sdk/index.ts`, `apps/renderer/tts.ts`, `apps/server/index.ts`, `apps/server/chat-eval.ts`, `games/warung-bakso/dialogue-seed.ts`, `games/warung-bakso/dialogue-store.ts`, `scripts/eval-report.mjs`, `docs/MANUAL_TESTING.md`.
- **Bukti tes Windows lokal:** `pnpm check`, `pnpm build`, `pnpm test` (`541/541`), `node --test tests/packaging.test.ts` (`2/2`), dan `npm run audit:interactions -- warung-bakso --json` lulus (`wbPageErrors=0`, `wbEvalAnonOk=true`, Anti-Static Gate `diff=99,39%`). Tes TTS menolak `audio.play()` dan memeriksa alasan; tes server memeriksa deduplikasi laporan gagal. `eval:report` terhadap log LIVE lama menandai `135 clip_ready`, `0 playback_started`, `0 playback_finished` pada sesi terakhir yang tercatat.
- **Keterbatasan:** Rekaman `record-cta-playback-proof.mjs` belum lulus pada Windows ini: FFmpeg tidak menyediakan filter `flite`; percobaan fallback suara Windows mencapai tes tetapi skenario waktu dipercepat membuat challenge menutupi ucapan. Tidak ada klaim audio sampai LIVE Studio atau perangkat penonton. Log lama tidak dapat membuktikan penyebab nol laporan pemutaran; kode baru akan mencatat alasan browser bila sumber game mandiri melapor.
- **Langkah berikutnya dan syarat lulus:** UAT pemilik memakai sumber `/game` mandiri dan rekaman siaran dari perangkat kedua sesuai `docs/MANUAL_TESTING.md`. Lulus jika satu `utteranceId` mempunyai `playback_started` dan `playback_finished`, ucapan yang sama terdengar jelas pada rekaman penerima, dan enam ajakan gift yang terdengar tidak mengulang kalimat sama berurutan. Setelah rekaman/log diberikan, agen mencocokkan bukti dan menyatakan lulus atau gagal.
## 9. Serah Terima Uji Dashboard Simulator Gift (30 Desember 2026)

- **Selesai:** Alur E2E Dashboard diselaraskan dengan tab 1/5/6 dan label tombol jadwal terkini. Assert skor yang tidak dipicu deterministik diganti dengan pemeriksaan sesi kembali berjalan setelah Jeda/Lanjutkan. Tidak ada kontrak produk yang berubah.
- **Kebutuhan terkait:** `S25`, `S26`, `S12`, `P14`.
- **File utama:** `scripts/browser.mjs`; dokumen hasil ini `docs/STATUS.md`.
- **Perintah dan hasil Windows lokal:** `pnpm check` lulus; `pnpm build` lulus; `pnpm test` 538/538 lulus; `npm run audit:interactions -- warung-bakso --json` 25/25 lulus (`pageErrors=0`, `evalAnonOk=true`); `npm run audit:interactions -- panjat-pinang --json` lulus (`pageErrors=0`, `evalAnonOk=true`); `pnpm run e2e` lulus setelah perbaikan alur tes.
- **Keterbatasan:** E2E ini memeriksa kendali LIVE dengan mock, interaksi Warung Bakso, dan pratinjau browser lokal; pemeriksaan visual semua tier T1–T6 pada kedua game serta UAT TikTok LIVE Studio/TikFinity perangkat pemilik belum dilakukan. Hasil simulator tidak menggantikan UAT perangkat.
- **Langkah berikutnya dan syarat lulus:** Pemilik menjalankan UAT lokal pada kedua game: buka tab `5. Siaran LIVE` dan pratinjau 9:16, tekan gift T1–T6 di tab `6. Simulator & Pantau`, lalu periksa respons tier, tata letak, dan konsol. Lulus jika kedua game tidak menampilkan error atau overlap dan seluruh enam tier merespons sesuai katalog.

## 10. Integrasi Branch Kerja Hari Ini (30 Desember 2026)

- **Selesai:** Commit E2E Dashboard, perbaikan jalur keluar pelanggan, dan bukti audio/variasi CTA digabung pada satu branch kerja `codex/liveplay-2026-12-30`. Branch `main` tidak diubah. Branch percobaan audio kosong; branch Dashboard lama sudah disalin seluruh commitnya ke riwayat gabungan.
- **Kebutuhan terkait:** `S06`, `S08`, `S11`, `S12`, `S21`, `S22`, `S24`, `S25`, `S26`.
- **File utama:** `scripts/browser.mjs`, `apps/renderer/layout.ts`, `apps/renderer/tts.ts`, `apps/server/index.ts`, `games/warung-bakso/dialogue-seed.ts`, serta tes dan SRS terkait pada bagian 7–9 di atas.
- **Pemeriksaan integrasi Windows lokal:** `pnpm check`, `pnpm test` (`541/541`), `pnpm build`, `pnpm run e2e`, `npm run audit:interactions -- warung-bakso --json` (`wbPageErrors=0`, `wbEvalAnonOk=true`, `diff=99,40%`) dan `npm run audit:interactions -- panjat-pinang --json` (`ppPageErrors=0`, `ppEvalAnonOk=true`, `diff=99,36%`) lulus.
- **Keterbatasan:** Tes lokal belum menggantikan UAT LIVE Studio/TikFinity dan bukti suara pada perangkat penonton. Rekaman audio dari perangkat kedua masih diperlukan.
- **Langkah berikutnya dan syarat lulus:** Pemilik menguji branch gabungan sesuai `docs/MANUAL_TESTING.md`; lulus jika animasi keluar mencapai tepi layar, enam tier gift kedua game merespons, dan satu ucapan TTS terdengar pada rekaman penerima serta mempunyai bukti `playback_started`/`playback_finished` di log.

## 10. Nameplate Di Atas Kepala Tanpa Tumpang Tindih (30 Desember 2026)

- **Selesai pada kode:** Titik label dihitung dari batas atas bounding box karakter setelah pose/bobbing diterapkan. Pil memakai jangkar tepi bawah tepat di atas kepala. Batas horizontal dibuka hingga 6–94% dan menyesuaikan setengah lebar label. Collision memakai ukuran DOM aktual; label mempertahankan kolom horizontal kepala dan hanya boleh bergeser ke atas maksimal 9%. Jika tidak ada slot aman, label ditahan tersembunyi daripada berpindah jauh dari pemiliknya.
- **Kebutuhan terkait:** `S15.2`, `S15.6`, `WB-SAFE-ZONE`.
- **Peta dampak:** Renderer Three.js + overlay DOM dan Pratinjau 9:16/LIVE ikut berubah melalui renderer yang sama; tidak mengubah kontrak SDK/server, persistensi, transport, game Panjat Pinang, atau endpoint Dashboard. Tes proyeksi dan collision ada di `tests/gift-safe-zone.test.ts`.
- **File utama:** `apps/renderer/index.ts`, `apps/renderer/safe-zone.ts`, `apps/renderer/style.css`, `tests/gift-safe-zone.test.ts`, `docs/srs/warung-bakso/04-visual-3d-kamera-hud-dan-zona-aman.md`, `docs/SRS.md`.
- **Tes:** `pnpm check`, `pnpm build`, `pnpm test` (`542/542`; pada Windows gunakan `NODE_OPTIONS=--use-system-ca` agar tes HTTPS lokal mempercayai sertifikat sistem), `node --test tests/packaging.test.ts` (`2/2`), dan `npm run audit:interactions -- warung-bakso --json` lulus. Tes perilaku baru gagal sebelum implementasi.
- **Keterbatasan:** Belum ada rekaman browser 9:16 setelah patch untuk menilai tampilan aktual dalam kepadatan LIVE pemilik. Saat tidak ada ruang dalam toleransi dekat kepala, sebagian label akan disembunyikan sampai ada ruang.
- **Langkah berikutnya dan syarat lulus:** Jalankan simulator 9:16 dengan 12 pelanggan pada pratinjau dan `/game`. Lulus jika tiap label yang terlihat tepat di atas kepala pemiliknya, kotak label tidak bertumpuk, posisi kiri/kanan mengikuti karakter, dan nama yang sementara tersembunyi muncul kembali saat ruang tersedia.

## 11. Slot Masuk Karakter dan Kepemilikan Nameplate (30 Desember 2026)

- **Selesai pada kode:** Karakter fase `SPAWN` yang datang bersamaan kini mulai dari titik kiri berbeda menurut indeks antrean (jarak X `0,9` unit), lalu berjalan ke slot antrean masing-masing. Resolver label tidak menggeser label ke samping; kotak nama tetap di kolom kepala karakter sepanjang masuk. Jika tabrakan tidak bisa diselesaikan dengan geser vertikal aman, label tersebut disembunyikan sementara.
- **Kebutuhan terkait:** `S15.2`, `WB-SAFE-ZONE`.
- **File utama:** `apps/renderer/layout.ts`, `apps/renderer/safe-zone.ts`, `tests/renderer.test.ts`, `tests/gift-safe-zone.test.ts`, SRS visual Warung Bakso.
- **Tes:** `tests/renderer.test.ts` membuktikan 10 posisi spawn unik, di luar frame kiri dan menuju slot antrean; `tests/gift-safe-zone.test.ts` memastikan label tetap pada X kepala dan label yang tak muat disembunyikan. Full suite dan build dijalankan ulang setelah perubahan.
- **Keterbatasan:** Belum ada rekaman visual browser sesudah patch. Pelanggan antrean bagian belakang dapat mulai di luar viewport dan nama baru terlihat ketika karakternya masuk ke dalam frame; ini disengaja agar tidak menumpuk pada titik spawn.
- **Langkah berikutnya dan syarat lulus:** Uji beberapa pesanan yang datang dalam satu detik pada simulator 9:16. Lulus jika setiap tubuh mulai terpisah, bergerak ke antrean tanpa bertumpuk, label tetap di atas kepala sendiri, dan tidak berpindah ke karakter sebelah.

## 12. Backlog Prioritas Anti-Static Panjat Pinang (31 Desember 2026)

- **Status:** Tercatat sebagai backlog/rencana saja di [plan_panjat_anti_static_parity.md](plans/plan_panjat_anti_static_parity.md); belum ada perubahan kode runtime atau kontrak pada commit ini.
- **Kebutuhan terkait:** `S28`, `PP-HUD`, `PP-TTS`, `PP-VISUAL`.
- **Ringkasan 4 prioritas perbaikan (paritas terhadap Warung Bakso):**
  1. [ ] Rotasi langit & cuaca otomatis independen dari fase makro di Panjat Pinang (siklus 90–150 detik seperti `sceneAt()` Warung, awan melintas penuh & partikel hidup).
  2. [ ] Aktivitas latar & *random event* 17-an tiap ~60–90 detik (warga lalu-lalang/arak-arakan mini, burung/balon/kembang api kecil, serta evaluasi ulang default `autoDemo` saat tiang kosong).
  3. [ ] Rem pengulangan TTS (`InteractionDirector`), jeda idle lebih panjang saat 0 interaksi nyata, dan ekspansi bank kalimat kombinatorial agar tidak cepat mengulang *audio fingerprint*.
  4. [ ] Ringankan kotak overlay solid: ubah `.pp-tts-caption` menjadi transparan seperti Warung Bakso dan pertimbangkan mode menu ringkas sebagai default.
- **Catatan metrik:** `games/panjat-pinang/play.ts` saat ini **945 baris** (sisa kuota **55** dari batas 1.000 baris); implementasi nanti wajib mengekstrak helper/modul terpisah.
- **Syarat lulus saat nanti dieksekusi:** `pnpm check`, `pnpm build`, tes unit Panjat & `tests/packaging.test.ts`, `npm run audit:interactions -- panjat-pinang --json`, serta evaluasi visual rekaman 9:16 kondisi sepi selama 2–3 menit sebelum UAT LIVE Studio.

## 13. Pemetaan Micro-Challenge Warung Bakso dan Pensiun Ucapan Sultan (1 Januari 2027)

- **Selesai:** SRS memetakan lima jenis challenge aktual (`clean`, `tap-wake`, `joget`, `pedas`, `weather`), kondisi buka dan prioritas, event yang menambah progres, target menang, efek, kedaluwarsa, interval/jeda, kontrol operator, serta keterbatasan yang ditemukan. Dua seed drama yang terdengar di simulator — “Mantap, rebutan takhta Sultan dimulai di warung.” dan “Wuih, cerita rebutan takhta Sultan selesai dulu.” — tidak lagi dibuat seed baru; seed lama dinonaktifkan saat SQLite store dibuka. Entri custom operator tidak disentuh. Event Sultan dan seed Sultan lain tetap drama dan belum dialihkan menjadi challenge karena aturan progres/hasil Sultan belum ditentukan.
- **Kebutuhan terkait:** `WB-SANJUNG-CHALLENGE`, `WB-SANJUNG-EVENTS`, `S22`, `S26`, `S29`.
- **Peta dampak 6 lapisan:** (1) kontrak/tipe dan API tidak berubah; (2) store SQLite hanya mengubah enabled untuk dua template dengan `source='seed'`; (3) transport/client tidak berubah; (4) Dashboard tetap memakai sakelar/interval gameplay yang ada; (5) hanya Warung Bakso terdampak, Panjat Pinang tidak; (6) tes challenge/dialogue dan SRS diperbarui. Backup data lokal dibuat sebelum dua baris seed di DB operator dinonaktifkan.
- **File utama:** `games/warung-bakso/dialogue-variety.ts`, `games/warung-bakso/dialogue-store.ts`, `tests/dialogue-engine.test.ts`, `tests/challenges.test.ts`, `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md`, `docs/SRS.md`.
- **Tes:** tes perilaku baru untuk pensiun seed awalnya gagal, lalu lulus setelah implementasi. `pnpm check`, `pnpm build`, `pnpm test` dengan `NODE_OPTIONS=--use-system-ca` (`648/648`), `node --test tests/packaging.test.ts` (`2/2`), `npm run audit:interactions -- warung-bakso --json`, dan `git diff --check` lulus. `pnpm test` tanpa opsi CA gagal pada fetch HTTPS lokal karena sertifikat sistem tidak dipakai Node.
- **Keterbatasan:** Pemetaan menjelaskan perilaku yang ada, tidak merombak mekanik. Challenge joget saat ini menghitung dua event, bukan dua penonton unik. Kandidat weather belum mengunci mode `auto`, padahal vote hanya diterima di mode itu. Dua ucapan Sultan dipensiunkan dari seed, belum dipakai sebagai challenge baru. Belum ada UAT LIVE pemilik.
- **Langkah berikutnya dan syarat lulus:** Uji simulator Warung Bakso setelah restart server. Lulus jika dua seed Sultan tidak diputar, custom operator tetap tersedia, dan sakelar OFF/ON micro-challenge mengikuti jeda yang didokumentasikan; UAT perangkat pemilik tetap terpisah dari audit simulator.

## 14. Rebutan Sultan Dipindah ke Micro-Challenge (1 Januari 2027)

- **Selesai:** Bagian ini menggantikan status sementara pada §13. `sultan-rivalry` dihapus dari daftar drama acak dan prop 3D. Pergantian pemimpin papan skor nyata kini menjadi pemicu tertunda `challenge-sultan`; challenge menyelesaikan diri setelah dua pergantian pemimpin tambahan saat 30 detik aktif. Pemimpin awal, kenaikan skor tanpa pergantian peringkat, dan event order yang ditolak tidak memicu progres. Jika interval atau challenge lain menghalangi, pemicu menunggu; OFF/penutupan menghapus pending. Dua kalimat Sultan yang sebelumnya dipensiunkan sekarang menjadi seed ucapan pembukaan/kedaluwarsa `MICRO_CHALLENGE`, sementara ucapan menang terpisah menyatakan hasil dua kali salip.
- **Kebutuhan terkait:** `WB-SANJUNG-CHALLENGE`, `WB-SANJUNG-EVENTS`, `S22`, `S23`, `S26`, `S29`.
- **Peta dampak 6 lapisan:** (1) kontrak internal challenge menambah `challenge-sultan`/`LEADER_CHANGE`, tanpa perubahan SDK/API; (2) `dialogue-store` mematikan semua seed `DRAMA_EVENT/sultan_rivalry_*` lama dan menambah seed challenge, data custom tidak dihapus; (3) WS tetap mengirim snapshot challenge dan renderer tidak lagi menerima prop drama Sultan; (4) Dashboard tidak berubah, kontrol micro-challenge yang ada mengatur fitur; (5) hanya Warung Bakso, Panjat Pinang tidak berubah; (6) tes skor, scheduler, SQLite, animasi, SRS dan audit interaksi disinkronkan.
- **File utama:** `games/warung-bakso/challenges.ts`, `games/warung-bakso/play.ts`, `games/warung-bakso/random-events.ts`, `games/warung-bakso/dialogue-seed.ts`, `games/warung-bakso/dialogue-store.ts`, `apps/renderer/random-events-visual.ts`, `tests/challenges.test.ts`, `tests/sanjung-v5.test.ts`, `tests/dialogue-engine.test.ts`, SRS dialog Warung Bakso.
- **Tes:** Tes baru terlebih dahulu gagal untuk challenge Sultan, pemindahan seed, daftar drama, dan prop 3D; setelah implementasi tes terkait lulus. Gate akhir: `pnpm check` lulus; `pnpm test` dengan `NODE_OPTIONS=--use-system-ca` lulus (`650/650`); `pnpm build` lulus; `node --test tests/packaging.test.ts` lulus (`2/2`); `npm run audit:interactions -- warung-bakso --json` lulus; `git diff --check` lulus.
- **Keterbatasan:** Sultan challenge tidak menambah prop 3D khusus; payoff memakai lampu/sorak existing. Custom baris `DRAMA_EVENT/sultan_rivalry_*` dipertahankan di SQLite tetapi tidak dipanggil lagi dari random drama. Belum UAT LIVE.
- **Langkah berikutnya dan syarat lulus:** Restart server lokal dan jalankan simulator dengan dua pengguna papan skor. Lulus jika pergantian pemimpin membuka banner/TTS `MICRO_CHALLENGE`, dua pergantian setelah pembukaan menghasilkan menang, serta log tidak lagi mencatat `drama:sultan-rivalry`.
