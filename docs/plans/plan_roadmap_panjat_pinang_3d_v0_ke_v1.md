# Master Roadmap & Pemetaan File — Panjat Pinang 3D (`panjat-pinang`) · `v0.0.0-beta` → `v1.0.0`

Dokumen ini memetakan seluruh isi arsip `paket_lengkap_tiktok_live_3d_v2.zip` ke dalam arsitektur multi-game **LivePlay Engine** pada branch baru **`feat/panjat-pinang-3d`**, menetapkan **Scope Lock `v1.0.0`** sejak awal agar pengerjaan bertahap, terukur, modular (`< 1.000` baris/berkas), dan **bebas *overcoding***.

---

## 1. Konteks & Audit Lengkap Isi `paket_lengkap_tiktok_live_3d_v2.zip` (11 Berkas)

| Nama Berkas di ZIP | Ukuran | Klasifikasi | Peran Terhadap Proyek `liveplay-engine` |
|---|---:|---|---|
| `gdd_panjat_pinang_3d_v2.md` | 14,3 KB | ✅ **Acuan Utama V2** | Spesifikasi resmi gameplay: Antrian 1 koin Rose, VIP 20 koin Parfum, Kadar Oli 0–100%, 14 Gift, 4-State Closing Machine, Gift Buffer, `LIVE_SESSION_CONFIG`. |
| `psikologi_panjat_pinang_3d_v2.md` | 8,0 KB | ✅ **Acuan Utama V2** | Dasar psikologi: *Identity Projection*, *Queue-Driven Troll Economy*, *Loss Aversion*, *Catharsis* penutup 4–5 dtk, dan 4 Fase Makro. |
| `blueprint_teknis_produksi_panjat_pinang_3d_v2.md` | 10,5 KB | ✅ **Acuan Teknis V2** | Standar performa live 2–3 jam (Object Pooling `<= 120` partikel, Canvas Reuse username berkedip, streak deduplikasi). *Catatan: arsitektur bridge & bundler disesuaikan ke LivePlay Engine.* |
| `panjat_pinang_tiktok_live_v2.html` | 105,9 KB | ✅ **Referensi Visual & SFX** | Referensi geometri Three.js prosedural (2.060 baris), 5 hadiah 17-an, animasi 10 pose, dan sintesis SFX Web Audio. **Dilarang di-commit ke Git.** |
| `gdd_panjat_pinang_3d_v1.md` | 10,0 KB | 🗄️ *Legacy V1 (Skip)* | Versi awal yang masih membawa logika warung/Fever. Digantikan total oleh V2. |
| `psikologi_panjat_pinang_3d_v1.md` | 8,3 KB | 🗄️ *Legacy V1 (Skip)* | Versi awal sebelum sistem antrian penonton. Digantikan total oleh V2. |
| `panjat_pinang_tiktok_live_v1.html` | 91,1 KB | 🗄️ *Legacy V1 (Skip)* | Prototipe V1. Digantikan total oleh V2 HTML. |
| `blueprint_psikologi_warung_bakso_v3.md` | 14,4 KB | 🍜 *Game 1 (Sudah Selesai)* | Sudah diterapkan 100% di `warung-bakso` (commit `62f0a4a`). |
| `warung_bakso_tiktok_live*.html` (3 berkas) | 287 KB | 🍜 *Game 1 (Referensi Lama)* | Sudah selesai dan tidak disentuh ulang di branch ini. |

- **Branch Kerja Aktif**: `feat/panjat-pinang-3d` (dicabang bersih dari `refactor/kurangi-overcoding` pada commit `62f0a4a` yang telah memiliki Multi-Game Registry, Dashboard 3-Kolom Zero-Scroll, dan `233/233` tes lulus).

---

## 2. Definisi Mutlak `v1.0.0` (Scope Lock & Garis Merah Anti-Overcode)

Seluruh target akhir `v1.0.0` **dikunci sejak hari pertama** agar fitur tidak melebar tanpa batas:

### ✅ IN-SCOPE (Wajib Selesai untuk Merilis `v1.0.0`)
1. **Multi-Game First-Class (`gameId: 'panjat-pinang'`)**: terdaftar di `games/registry.ts`, penyimpanan SQLite terisolasi (`panjat-pinang/v1`, `panjat-pinang/audio-v1`), URL `/game/panjat-pinang`, dapat dijalankan langsung via `npm start -- panjat-pinang`.
2. **Murni Mekanik Panjat Pinang V2 (Zero Logika Warung)**:
   - **Sistem Antrian Pemanjat**: Tiket reguler `🌹 Rose` (1 koin), salip antrian VIP #1 `🧴 Parfum` (20 koin + ikat kepala emas + *shield* anti-oli 3 dtk), fallback komentar gratis **`NAIK`** (`+0,25m`) & **`LICIN`** (`+3%` oli, `-0,22m`).
   - **Fisika Tiang 15m & Kadar Oli (`0–100%`)**: 3 zona gesekan (Kesat `0–30%`, Licin `31–70%`, Banjir Oli `71–100%`), cincin 3m/6m/9m/12m/15m, *Cliffhanger* 1 tangan (`1,8–2,5 dtk` tergantung Fase Makro).
   - **14 Gift Murni Panjat Pinang**: 6 Kubu Helper/Tiket (`rose`, `coffee`, `jarihati`, `parfum`, `moneygun`, `galaxy`) + 8 Kubu Troll/Chaos (`cabai`, `petir`, `eskrim`, `donat`, `topi`, `kacamata`, `corgi`, `confetti`) dengan deduplikasi streak TikFinity (Rose daftar di `repeatCount = 1`, efek berat memakai `deltaCount`).
   - **4-State Closing Machine & *Anti-Collision Gift Buffer***: `CLIMBING` → `FAIL_SPLASH` (4,0 dtk: jatuh berputar, cipratan lumpur 3D BYUR!, muka belepotan lumpur + bintang pusing, jalan keluar) / `WIN_SUMMIT` (5,0 dtk: slow-mo puncak, raih 1 dari 5 hadiah fisik roda 17-an, kembang api, parasut merah-putih turun) → `HANDOVER` (2,0 dtk: turun oli 40%, pemanjat #1 masuk) + eksekusi otomatis `pendingGiftBuffer` (jeda 0,65 dtk).
   - **Pacing Durasi Live & 4 Fase Makro (`LIVE_SESSION_CONFIG`)**: preset `4m` (uji cepat), `30m`, `60m`, `120m` (Wave Loop untuk `>= 90m`), transisi suasana Siang → Sore Emas → Malam/Badai → Final Push MVP & Hall of Fame.
3. **Renderer 3D Prosedural Ringan (`apps/renderer-panjat/`)**:
   - Geometri prosedural Three.js *low-poly* setara `panjat_pinang_tiktok_live_v2.html` (**zero ketergantungan file `.glb` eksternal**, muat `< 1 dtk`).
   - Stabilitas 2–3 jam nonstop: **Object Pooling `<= 120` partikel** & **Reuse 2 Canvas** untuk `THREE.Sprite` username 3D berkedip 2-fase.
   - Kamera vertikal 3-lapis mengikuti ketinggian `0–15m` + *auto-cut* (Drone 360°, Corgi, Summit Slow-Mo, Splash Shake) + Web Audio SFX prosedural (tunduk `previewMuted`).
   - HUD 9:16 mobile-first aman dari UI TikTok LIVE (daftar 14 Gift 2 kubu jelas Helper vs Troll + sorotan aktif, meteran 15m kanan, meteran Oli, giliran & antrian, banner penutup, timer fase).
4. **Dashboard Workspace Terintegrasi (`apps/dashboard/games/panjat-pinang/`)**:
   - Tampil otomatis saat memilih **🎋 Panjat Pinang 3D** di sidebar kiri Dashboard (zero-scroll desktop, 1 kolom perintah `NAIK`/`LICIN`/`#1..#14`, `GiftSequencePanel` 14 Gift berurutan, pemilih preset durasi `4m/30m/60m/120m`).
5. **Kualitas Produksi**:
   - Seluruh file `< 1.000` baris, `npm run check`, 100% unit test (`warung-bakso` + `panjat-pinang`), `npm run build`, `npm run e2e`, audit visual 1080p, dan rekaman evaluasi 2 menit lulus tanpa regresi pada `warung-bakso`.

### ❌ OUT-OF-SCOPE (DILARANG Dikerjakan pada `v1.0.0` — Backlog `v1.1+`)
- ❌ **Tidak ada** loader/aset model Blender `.glb`/Draco/KTX2 eksternal (menghindari bloat aset & bottleneck pipeline 3D pada `v1.0.0`).
- ❌ **Tidak ada** server bridge terpisah `bridge/server.js` (`tiktok-live-connector`) — memakai konektor TikFinity & server tunggal LivePlay Engine yang sudah teruji.
- ❌ **Tidak ada** Prisma/database lintas-sesi, akun pengguna, atau klaim hadiah fisik/uang nyata.
- ❌ **Tidak ada** Neural TTS backend untuk `panjat-pinang` di `v1.0.0` (cukup SFX Web Audio prosedural yang cepat & responsif).
- ❌ **Tidak ada** perubahan terhadap file game `warung-bakso` (`games/warung-bakso/*` dan `apps/renderer/*`).

---

## 3. Pemetaan Nama File Eksak & Anggaran Metrik (`< 1.000` Baris/Berkas)

### A. Berkas Baru — Domain Game (`games/panjat-pinang/`)
| Nama File Target | Sumber Referensi di ZIP | Tanggung Jawab Tunggal (SRP) | Est. Baris |
|---|---|---|---:|
| `games/panjat-pinang/gifts.ts` | GDD §4.2, HTML L457 | Katalog 14 Gift (6 Helper + 8 Troll), multi-ID TikTok, `resolveGift`, `simulatorGift`, `giftMenu`, aturan streak (`repeatCount=1` vs `deltaCount`). | ~120 |
| `games/panjat-pinang/preset.ts` | GDD §6.2, HTML L433 | `PanjatPreset`, `PanjatLiveRules`, `buildSessionConfig(4\|30\|60\|120)`, validator `isPanjatPreset` & `isPanjatLiveRules`. | ~95 |
| `games/panjat-pinang/queue.ts` | GDD §2 & §5.3, HTML L1243 | `ClimberQueue` (Rose 1k reguler, Parfum 20k VIP #1 + shield, fallback `NAIK`) & `GiftBuffer` anti-collision (jeda 0,65 dtk). | ~140 |
| `games/panjat-pinang/physics.ts` | GDD §3 & §5, HTML L476, L1474 | Fisika tiang 15m, `oilLevel` 0–100%, *cliffhanger* 1 tangan (`1.8–2.5s`), 5 hadiah 17-an (`PRIZES_17AN`), fungsi efek 14 gift & komentar. | ~190 |
| `games/panjat-pinang/pacing.ts` | GDD §6.1, HTML L1209, L1594 | `SessionPacer`: hitung 4 Fase Makro (`warmup`/`rivalry`/`chaos`/`final_push`), Wave Loop `>= 90m`, multiplier 1×/2×, suasana `day`/`sunset`/`night`. | ~110 |
| `games/panjat-pinang/play.ts` | GDD §5, HTML L491, L1269–1575 | Plugin `panjatPinang()`: State Machine 4 State (`CLIMBING`/`FAIL_SPLASH`/`WIN_SUMMIT`/`HANDOVER`), Hall of Fame, `coinStats`, `onEvent`, `tick`, `snapshot`. | ~340 |

### B. Berkas Baru — Renderer 3D & HUD (`apps/renderer-panjat/`)
| Nama File Target | Sumber Referensi di ZIP | Tanggung Jawab Tunggal (SRP) | Est. Baris |
|---|---|---|---:|
| `apps/renderer-panjat/arena.ts` | Blueprint §2, HTML L620–800 | Panggung desa 17-an: kolam lumpur + cincin riak, gapura bambu, bendera, 6 penonton `InstancedMesh`, langit & pencahayaan `day`/`sunset`/`night`. | ~240 |
| `apps/renderer-panjat/pole.ts` | GDD §3, HTML L801–910 | Tiang pinang 15m + cincin 3/6/9/12m + roughness oli dinamis + Roda Hadiah 17-an dengan 5 hadiah fisik terpisah yang bisa dilepas ke pemenang. | ~190 |
| `apps/renderer-panjat/climber.ts` | Blueprint §2.2, HTML L911–1020 | Pemanjat 3D prosedural (warna kaos/ikat kepala per peserta, aura VIP emas, material belepotan lumpur, 3 bintang pusing, parasut merah-putih, 10 pose). | ~280 |
| `apps/renderer-panjat/effects.ts` | Blueprint §5, HTML L938, L1024–1065 | `ParticlePool` (`<= 120` mesh pooled: lumpur BYUR!, oli, kapur, kembang api, confetti), `CorgiActor` 3D tabrak tiang, `NameplateSprite` (2 canvas reuse). | ~240 |
| `apps/renderer-panjat/camera.ts` | Blueprint §1, HTML L1687–1780 | Kamera vertikal 3-lapis mengikuti tinggi `0–15m` + *auto-cut* (`drone` 360°, `corgi`, `FAIL_SPLASH` shake, `WIN_SUMMIT` orbit). | ~170 |
| `apps/renderer-panjat/sfx.ts` | Blueprint §1, HTML L544–615 | Web Audio SFX prosedural (siulan jatuh, BYUR! lumpur, kapur, petir, kembang api, Corgi bonk, respek `previewMuted`). | ~150 |
| `apps/renderer-panjat/hud.ts` | GDD §4.1, HTML L1066–1208 | HUD 9:16: daftar 14 Gift 2 kubu Helper vs Troll + sorotan `.is-active`, meteran 15m kanan, meteran Oli, widget Giliran & Antrian, banner penutup, timer fase. | ~290 |
| `apps/renderer-panjat/style.css` | GDD §4.1, HTML L1–350 | Gaya mobile-first 9:16 aman dari UI TikTok LIVE (zona atas `>= 13%`, bawah `>= 11%`). | ~135 |
| `apps/renderer-panjat/index.ts` | Blueprint §1, HTML L1667–2050 | Bootstrapper `/ws`, `display.ts` reporter, render loop `frame()`, `pagehide` dispose total. | ~260 |

### C. Berkas Baru — Kontrak, Dashboard & Pengujian
| Nama File Target | Tanggung Jawab Tunggal | Est. Baris |
|---|---|---:|
| `packages/client/panjat-pinang.ts` | Tipe kontrak `PanjatState` & `PanjatSnapshot` + subscriber terpisah dari `warung-bakso`. | ~70 |
| `apps/dashboard/games/panjat-pinang/workspace.tsx` | Workspace zero-scroll khusus Panjat Pinang: 1 kolom perintah (`NAIK`/`LICIN`/`#1..#14`), `GiftSequencePanel` 14 Gift urut, preset durasi `4m/30m/60m/120m`, status oli/fase/antrian. | ~240 |
| `tests/panjat-queue.test.ts` | Unit test antrian 1k Rose, VIP 20k Salip, fallback `NAIK`, *Gift Buffer* anti-collision. | ~140 |
| `tests/panjat-physics.test.ts` | Unit test fisika tiang 15m, oli 0–100%, *cliffhanger*, `FAIL_SPLASH`/`WIN_SUMMIT`/`HANDOVER`. | ~160 |
| `tests/panjat-pacing.test.ts` | Unit test 4 Fase Makro, Wave Loop `>= 90m`, 14 Gift & streak deduplikasi. | ~130 |
| `tests/panjat-renderer.test.ts` | Unit test object pooling `<= 120`, `dispose()` 0 sisa scene, kamera 3-lapis, HUD & CSS 9:16. | ~150 |
| `tests/panjat-e2e.test.ts` | Integrasi server `/game/panjat-pinang`, `/api/simulate`, dan bukti nol regresi pada `warung-bakso`. | ~120 |

### D. Berkas Eksisting yang Disentuh (Minimal & Terukur)
| Berkas Eksisting | Baris Saat Ini | Dampak | Perubahan Spesifik |
|---|---:|---:|---|
| `games/registry.ts` | 92 | +25 | Daftarkan `panjatPinangGame` (`gameId: 'panjat-pinang'`, title `'Panjat Pinang 3D'`). |
| `apps/server/index.ts` | 429 | +18 | Peta berkas overlay dinamis per `entry.gameId` (`game-panjat-pinang.html/.js/.css` untuk `panjat-pinang`, tetap `game.html/.js/.css` untuk `warung-bakso`). |
| `scripts/build.mjs` | 15 | +14 | Tambah entrypoint esbuild `game-panjat-pinang` & cetak `dist/game-panjat-pinang.html`. |
| `apps/dashboard/games/registry.tsx` & `registry-meta.ts` | ~60 | +12 | Petakan `panjat-pinang` → `PanjatPinangWorkspace` di sidebar kiri Dashboard. |
| `packaging/stage.ts` | 28 | +6 | Daftarkan berkas `games/panjat-pinang/*.ts` & `dist/game-panjat-pinang.*`. |

---

## 4. Arsitektur Multi-Game Terisolasi (Mermaid)

```mermaid
flowchart TD
    subgraph SharedCore["Core & Server Bersama (Tanpa Duplikasi)"]
        REG["games/registry.ts\n- warung-bakso (default)\n- panjat-pinang (BARU)"]
        SRV["apps/server/index.ts\n/game/:gameId · /ws · /api/simulate\nSQLite: <gameId>/v1"]
        TF["packages/connectors/tikfinity\nEvent LIVE -> Streak Dedup"]
        REG --> SRV
        TF --> SRV
    end

    subgraph Game2["Domain Panjat Pinang 3D (games/panjat-pinang/)"]
        G["gifts.ts (14 Gift)"]
        Q["queue.ts (Antrian 1k / VIP 20k + Buffer)"]
        PH["physics.ts (Tiang 15m + Oli + Cliffhanger)"]
        PA["pacing.ts (4 Fase Makro + Wave Loop)"]
        PL["play.ts (4-State Closing Machine)"]
        G & Q & PH & PA --> PL
    end

    subgraph Render2["Renderer 3D Terisolasi (apps/renderer-panjat/)"]
        AR["arena.ts + pole.ts + climber.ts"]
        EF["effects.ts (Pool <=120, Corgi, Sprite Reuse)"]
        CM["camera.ts (Vertikal 0-15m + Auto-Cut) + sfx.ts"]
        HD["hud.ts + style.css (9:16 14 Gift Helper vs Troll)"]
        IX["index.ts -> dist/game-panjat-pinang.js"]
        AR & EF & CM & HD --> IX
    end

    subgraph Dash2["Dashboard Multi-Game (apps/dashboard/)"]
        WS["games/panjat-pinang/workspace.tsx\n1 Kolom Perintah + 14 Gift Urut + Preset Durasi"]
    end

    SRV --> PL
    PL -->|WS Snapshot| IX
    SRV <--> WS
```

---

## 5. Roadmap Bertahap Berversi (`v0.0.0-beta` → `v1.0.0`) & Checklist TODO

Setiap versi wajib melalui **TDD (Red → Green)**, lulus `npm run check` + `npm test`, dan **di-commit & di-push** ke `origin/feat/panjat-pinang-3d` sebelum lanjut ke versi berikutnya.

### 🔹 Fase 0 · `v0.0.0-beta` — Fondasi Multi-Game & Skeleton `panjat-pinang`
- [x] Buat dokumen spesifikasi khusus `docs/SRS-PANJAT-PINANG.md` dan rujukan di `docs/SRS.md` (Auto-SRS + Auto-Commit).
- [x] Siapkan skeleton `games/panjat-pinang/{gifts.ts,preset.ts,play.ts}`, `packages/client/panjat-pinang.ts`, dan placeholder `apps/renderer-panjat/index.ts`.
- [x] Daftarkan `panjat-pinang` di `games/registry.ts`, perbarui routing overlay per-`gameId` di `apps/server/index.ts`, entrypoint `scripts/build.mjs`, dan `packaging/stage.ts`.
- [x] **Syarat Lulus (`v0.0.0-beta`)**: `npm run check`, `npm run build`, dan tes `tests/panjat-e2e.test.ts` (server `buildServer({gameId: 'panjat-pinang'})` melayani `/game/panjat-pinang` dengan `200 OK`, sedangkan `warung-bakso` tetap `233/233` lulus 100%).

### 🔹 Fase 1 · `v0.1.0-beta` — Core Domain: 14 Gift, Antrian 1 Koin, VIP Salip & *Gift Buffer*
- [x] Tulis TDD Red di `tests/panjat-queue.test.ts` (Rose 1k daftar antrian & anti-dobel jadi +kapur, Parfum 20k salip ke #1 + aura VIP + shield 3 dtk, fallback `NAIK`, *Gift Buffer* menyimpan gift saat penutup & memutar berjeda 0,65 dtk saat `CLIMBING`).
- [x] Implementasikan `games/panjat-pinang/gifts.ts` (14 Gift + multi-ID TikTok + aturan streak) dan `games/panjat-pinang/queue.ts`.
- [x] **Syarat Lulus (`v0.1.0-beta`)**: Seluruh tes `tests/panjat-queue.test.ts` lulus 100%, tidak ada gift hilang saat transisi.

### 🔹 Fase 2 · `v0.2.0-beta` — Fisika Tiang 15m, Kadar Oli, *Cliffhanger* & 4-State Closing Machine
- [x] Tulis TDD Red di `tests/panjat-physics.test.ts` (3 zona kadar oli `0–100%`, 14 aksi Helper vs Troll, *cliffhanger* 1 tangan selamat via Helper/3× `NAIK` vs jatuh, transisi penuh `CLIMBING` → `FAIL_SPLASH 4s` / `WIN_SUMMIT 5s` + 5 hadiah fisik → `HANDOVER 2s` turun oli 40% → `CLIMBING`).
- [x] Implementasikan `games/panjat-pinang/physics.ts` dan lengkapi `games/panjat-pinang/play.ts` (4-State Machine + Hall of Fame + `coinStats`, membeku saat `pause`, bersih saat `reset`).
- [x] **Syarat Lulus (`v0.2.0-beta`)**: Seluruh tes `tests/panjat-physics.test.ts` lulus 100% deterministik tanpa `Math.random` tak terkontrol.

### 🔹 Fase 3 · `v0.3.0-beta` — Pacing Durasi Live, 4 Fase Makro & Wave Loop
- [x] Tulis TDD Red di `tests/panjat-pacing.test.ts` (preset `4m`/`30m`/`60m`/`120m`, 4 fase 15%/35%/35%/15%, Wave Loop `>= 90m`, pergantian `timeOfDay`, `baseOilPct`, `cliffhangerSec`, `scoreMultiplier` 1×/2×, konfigurasi live via `POST /api/live` tanpa reset).
- [x] Implementasikan `games/panjat-pinang/pacing.ts` & `games/panjat-pinang/preset.ts`, integrasikan ke `games/panjat-pinang/play.ts`.
- [x] **Syarat Lulus (`v0.3.0-beta`)**: Seluruh tes domain `panjat-*` lulus 100% + server REST/WS stabil.

### 🔹 Fase 4 · `v0.5.0-beta` — Renderer 3D Prosedural (Arena, Tiang 15m, Pemanjat, Roda Hadiah & Kamera)
- [x] Implementasikan `apps/renderer-panjat/arena.ts` (kolam lumpur, gapura bambu, bendera, 6 penonton `InstancedMesh`, pencahayaan `day`/`sunset`/`night`).
- [x] Implementasikan `apps/renderer-panjat/pole.ts` (tiang 15m, cincin 3/6/9/12m, kilap oli dinamis, roda hadiah puncak + 5 hadiah fisik terpisah).
- [x] Implementasikan `apps/renderer-panjat/climber.ts` (10 pose/animasi state, kaos/ikat kepala dinamis, aura VIP emas, efek belepotan lumpur, bintang pusing, parasut merah-putih).
- [x] Implementasikan `apps/renderer-panjat/camera.ts` (kamera vertikal mengikuti `0–15m`, Drone 360°, Corgi low-angle, Summit orbit, Splash shake).
- [x] **Syarat Lulus (`v0.5.0-beta`)**: Screenshot 1080p verifikasi visual arena 3D, pemanjat, roda hadiah 15m, dan 3 waktu hari (`day`/`sunset`/`night`) lulus tanpa error WebGL.

### 🔹 Fase 5 · `v0.7.0-beta` — Efek Pooled (`<= 120`), Corgi 3D, Sprite Username, SFX & HUD 9:16
- [x] Implementasikan `apps/renderer-panjat/effects.ts` (`ParticlePool <= 120`, `CorgiActor` 3D tabrak tiang, `NameplateSprite` 2-canvas reuse berkedip).
- [x] Implementasikan `apps/renderer-panjat/sfx.ts` (Web Audio prosedural: siulan jatuh, BYUR!, kapur, petir, kembang api, Corgi bonk, respek `previewMuted`).
- [x] Implementasikan `apps/renderer-panjat/hud.ts`, `apps/renderer-panjat/style.css`, dan `apps/renderer-panjat/index.ts` (daftar 14 Gift Helper vs Troll + `.is-active`, meteran 15m kanan, meteran Oli, giliran & antrian, banner penutup, timer fase).
- [x] Tulis & luluskan `tests/panjat-renderer.test.ts` (object pooling `<= 120`, `dispose()` 0 sisa scene, kamera 3-lapis, HUD & CSS 9:16).
- [x] **Syarat Lulus (`v0.7.0-beta`)**: Seluruh 14 gift & animasi `FAIL_SPLASH` + `WIN_SUMMIT` + `HANDOVER` berjalan mulus di Chromium 1080p.

### 🔹 Fase 6 · `v0.9.0-rc` — Dashboard Workspace, Uji E2E & Rekaman Evaluasi
- [x] Implementasikan `apps/dashboard/games/panjat-pinang/workspace.tsx` (zero-scroll 3-kolom, 1 kolom perintah `NAIK`/`LICIN`/`#1..#14`, `GiftSequencePanel` 14 Gift berurutan, pemilih durasi `4m/30m/60m/120m`, metrik oli/antrian/fase) dan hubungkan di `apps/dashboard/games/registry.tsx`.
- [x] Perluas `tests/panjat-e2e.test.ts` (uji alur penuh Dashboard → WS → WebGL `/game/panjat-pinang` → 14 gift → nyebur & menang → reset).
- [x] Rekam video demo evaluasi (`recordings/panjat-pinang/v09-demo.mp4` + artefak `panjat_pinang_v09_demo.mp4`) menampilkan antrian Rose/VIP, *cliffhanger*, `FAIL_SPLASH` lumpur, `WIN_SUMMIT` hadiah + parasut, 14 gift berurutan, dan transisi fase makro.
- [x] **Syarat Lulus (`v0.9.0-rc`)**: Audit visual video lulus, Dashboard zero-scroll pada `1440×900` & `1366×768`, memory/scene dispose 0 leak.

### 🔹 Fase 7 · `v1.0.0` — Release Lock, Zero Regresi & Final Sign-Off
- [x] Jalankan seluruh gerbang validasi penuh: `npm run check`, `npm test` (252/252 tes `warung-bakso` + `panjat-pinang`), `npm run build`, `npm run e2e`, `node scripts/check-ui-symmetry.mjs`, `node scripts/check-sound.mjs`, dan `packaging` smoke test.
- [x] Audit metrik baris: pastikan **0 berkas** melampaui batas `1.000` baris (terbesar `574` baris).
- [x] Perbarui `docs/STATUS.md`, `docs/SRS-PANJAT-PINANG.md`, dan daftar UAT manual `panjat-pinang` (`PP-U01`–`PP-U06`).
- [x] Commit & push final ke `origin/feat/panjat-pinang-3d`, verifikasi SHA `HEAD === origin`, lalu siap review untuk merge ke `main`.
