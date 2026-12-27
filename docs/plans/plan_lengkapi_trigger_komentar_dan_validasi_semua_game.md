# Plan Detail: Melengkapi Trigger Komentar yang Masih Kosong & Validasi Ulang End-to-End Semua Game

> [!IMPORTANT]
> **Target Utama:** Menutup seluruh celah komentar yang sebelumnya terbukti kosong (`outcome=other`) pada audit end-to-end `8651c55` di **Warung Bakso Nusantara (`v4.1.1 → v4.2.0`)** dan **Panjat Pinang 3D (`v3.1.2 → v3.2.0`)**, memastikan setiap trigger memiliki **umpan balik visual 3D/HUD + audio yang terukur**, menjaga keseimbangan gameplay (anti-spam & anti-troll), serta memvalidasi ulang semuanya lewat **Server Tiruan TikFinity + Playwright Chromium (`9:16`)**.

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline*)

### Rekam Jejak Terbaru (`main @ 8651c55`)
1. **Evaluasi Global Semua Game (`eb6e9fb`)**: Pencatatan anonim `COMMENT`, `GIFT`, `LIKE`, `FOLLOW`, `SHARE`, `JOIN` ke `logs/chat-eval-<gameId>.jsonl` + helper global `normalizeViewerText()` di `packages/game-sdk/index.ts`.
2. **Perbaikan Koneksi TikFinity Multi-Game & Port Dinamis (`9395644`, `a6d84eb`, `c62efb4`)**: `readCoreConfig()` multi-game aware, auto-fallback port server (`3210 → 3211..3220`), dan Port WebSocket TikFinity dinamis (`1024–65535`, CLI/env/Dashboard/SQLite).
3. **Audit End-to-End Terukur Mock TikFinity + Playwright (`8651c55`)**:
   - **Warung Bakso (`v4.1.1`)**: 22/22 trigger eksisting lulus, tetapi teridentifikasi celah nyata:
     1. `keluar` menolak frasa alami (`keluar bang`) dan font Unicode (`𝙠𝙚𝙡𝙪𝙖𝙧`) karena regex kaku `/^keluar$/i` tanpa `normalizeViewerText()`.
     2. Vote cuaca (`malam`/`hujan`/`pagi`) terasa "diam" pada 1–2 voter karena **tidak ada indikator progres vote (`1/3`, `2/3`) di HUD**, tidak mencakup `sore`/`siang`/`angin`/`petir`, dan menolak frasa pendek alami (`malam bang`, `bikin malam`).
     3. Emote/sorak dari penonton yang belum aktif (`joget`, `lompat`, `semangat`, `mantap`) belum memberi umpan balik ringan.
   - **Panjat Pinang (`v3.1.2`)**: 15/15 trigger eksisting lulus, tetapi 10 kata umum penonton terbukti **100% kosong (`outcome=other`)**:
     1. `keluar` / `turun` (mengundurkan diri dari tiang/antrean).
     2. `kapur` / `bersih` / `lap` (mengurangi oli tiang via chat).
     3. `malam`, `hujan`, `pagi`, `sore` / `angin` / `badai` (vote waktu hari & cuaca arena).
     4. `joget`, `lompat`, `semangat`, `mantap`, `hore` (emote & sorak warga desa 3D).

> **Catatan Batasan Disengaja (Tetap Dijaga):** Komentar di luar domain menu seperti `es teh` dan `mie ayam` di Warung Bakso **tetap tidak menjadi pesanan bakso** (sesuai kontrak `tests/live-eval-improvements.test.ts`), dan `JOIN` tetap tidak memicu spam state/animasi.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (< 1.000) | Estimasi Dampak | Status Kepatuhan |
|---|---:|---:|---:|---|
| `games/warung-bakso/phrases.ts` | 206 | 794 | +30 | Aman (~236) |
| `games/warung-bakso/play.ts` | 626 | 374 | +40 | Aman (~666) |
| `packages/client/index.ts` | 90 | 910 | +4 | Aman (~94) |
| `apps/renderer/hud.ts` | 513 | 487 | +18 | Aman (~531) |
| `games/panjat-pinang/phrases.ts` | 121 | 879 | +45 | Aman (~166) |
| `games/panjat-pinang/play.ts` | 697 | 303 | +85 | Aman (~782) |
| `packages/client/panjat-pinang.ts` | 136 | 864 | +14 | Aman (~150) |
| `apps/renderer-panjat/index.ts` | 321 | 679 | +28 | Aman (~349) |
| `apps/renderer-panjat/hud.ts` | 259 | 741 | +20 | Aman (~279) |
| `apps/renderer-panjat/arena.ts` | 360 | 640 | +18 | Aman (~378) |
| `apps/renderer-panjat/climber.ts` | 494 | 506 | +16 | Aman (~510) |

> Seluruh berkas terjaga di bawah ambang 850 baris (terbesar `games/panjat-pinang/play.ts` ~782 baris). Jika mendekati 850 baris saat implementasi, logika vote cuaca/emote Panjat Pinang akan diekstrak ke modul terpisah (`games/panjat-pinang/chat-effects.ts`).

---

## 3. Arsitektur & Diagram Alur Trigger Lengkap Semua Game

```mermaid
flowchart LR
  Chat["Chat Penonton (TikFinity / Simulator)"] --> Norm["normalizeViewerText() · packages/game-sdk"]
  Norm --> WB["Warung Bakso Parser (phrases.ts)"]
  Norm --> PP["Panjat Pinang Parser (phrases.ts)"]

  WB --> WB1["keluar + Unicode/Frasa (EATING)"]
  WB --> WB2["Vote 6 Suasana: pagi/siang/sore/angin/malam/hujan/petir + Progres 1/3 di HUD"]
  WB --> WB3["Emote Aktif (3D) + Sorak Non-Aktif (Fever +1 & Cheer ber-cooldown)"]

  PP --> PP1["pinang/naik/licin (Eksisting v3.1.2)"]
  PP --> PP2["keluar/turun (Pemanjat aktif turun / keluar antrean)"]
  PP --> PP3["kapur/bersih/lap (-4% oli + partikel putih + SFX chalk, cooldown 2d)"]
  PP --> PP4["Vote Waktu & Badai: pagi/sore/malam/hujan/badai (3 voter + progres 1/3 di .pp-banner)"]
  PP --> PP5["Emote Warga Desa: joget/lompat/semangat/mantap (6 Chibi 3D + Climber Bounce + .pp-banner)"]
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 0: Persiapan Branch Bersih dari `origin/main`
- [x] Jalankan `git fetch origin` lalu buat branch baru langsung dari `origin/main` terbaru:
  - `git checkout -b feat/complete-chat-triggers-all-games origin/main`
  - Verifikasi `git rev-parse HEAD === git rev-parse origin/main`.

### Fase 1: Auto-SRS (Pembaruan Kontrak Trigger Lengkap)
- [x] Perbarui `docs/SRS.md` dan `docs/SRS-PANJAT-PINANG.md` untuk menetapkan kontrak seluruh trigger baru:
  - Warung Bakso (`v4.2.0`): `parseLeaveCommand` (Unicode + frasa alami), `parseWeatherVote` 6 suasana (`pagi`/`siang`/`sore`/`angin`/`malam`/`hujan`/`petir`) + `state.weatherVote` progres `1/3..2/3` di HUD, dan sorak penonton non-aktif (`semangat`/`mantap`/`joget`/`lompat`, cooldown 5 dtk).
  - Panjat Pinang (`v3.2.0`): `keluar`/`turun` (khusus diri sendiri di tiang/antrean), `kapur`/`bersih`/`lap` (`-4%` oli, cooldown 2 dtk), vote waktu & badai (`pagi`/`sore`/`malam`/`hujan`/`badai`, 3 voter unik + indikator `1/3`, override `30 dtk`), dan emote warga desa (`joget`/`lompat`/`semangat`/`mantap`/`hore`, animasi 6 Chibi + climber bounce + `.pp-banner`).
- [x] Auto-commit & push SRS (`docs(srs): tambah spesifikasi trigger komentar lengkap warung bakso & panjat pinang`).

### Fase 2: TDD Pre-Flight (Tulis Tes Gagal / RED Dulu)
- [x] Tambahkan unit test di `tests/chat-triggers-complete.test.ts`:
  - **Warung Bakso**:
    1. `parseLeaveCommand()` menerima `keluar`, `𝙠𝙚𝙡𝙪𝙖𝙧`, `keluar bang`, `selesai makan`, `cabut` dan menolak kalimat acak; memicu `LEAVING` + skor `+1` saat `EATING`.
    2. `parseWeatherVote()` menerima `malam`, `malam bang`, `pagi`, `siang`, `sore`, `angin`, `petir`, `hujan` (tetap menghormati `tests/engagement.test.ts`).
    3. 1 voter `malam` langsung menerbitkan `state.weatherVote = { scene: 'malam', count: 1, target: 3 }`; 3 voter unik mengubah `state.ambience.scene = 'malam'` selama 30 dtk dan membersihkan `weatherVote`.
    4. Penonton belum aktif mengetik `semangat` / `joget` memicu `accepted` + `effects.cheer > 0` + `fever` +1 (ber-cooldown 5 dtk, tidak spawn pelanggan hantu).
  - **Panjat Pinang**:
    1. `keluar` / `turun` oleh pemanjat aktif langsung melakukan handover ke peserta berikutnya di antrean (atau kosongkan tiang); `keluar` oleh orang lain **tidak** menjatuhkan pemanjat aktif (`ignored`).
    2. `kapur` / `bersih` / `lap` mengurangi `oilLevel` `-4%`, memicu `lastChatCue.kind === 'kapur'`, dan menghormati cooldown 2 dtk.
    3. Vote cuaca `malam` / `sore` / `pagi` / `hujan` / `badai`: 1 voter menerbitkan `state.weatherVote` (`1/3`) + `.pp-banner` progres; 3 voter unik meng-override `state.phase.timeOfDay` (`night`/`sunset`/`day`) atau `state.weatherOverride = 'storm'` selama 30 dtk.
    4. `joget`, `lompat`, `semangat`, `mantap`, `hore` menerbitkan `state.crowdEmote` (`dance`/`jump`/`cheer`) + `lastChatCue` (ber-cooldown 2 dtk agar bebas spam).
- [x] Jalankan tes baru untuk mengamati kegagalan **RED**.

### Fase 3: Implementasi Trigger Baru — Warung Bakso (`v4.2.0`)
- [x] **`games/warung-bakso/phrases.ts`**:
  - Tambahkan `parseLeaveCommand(message)` berbasis `normalizeViewerText()`.
  - Perluas `WeatherVote` menjadi `'pagi' | 'warung' | 'angin' | 'malam' | 'hujan' | 'petir'` dan perluas `parseWeatherVote()` mendukung `malam bang`, `bikin malam`, `sore`, `siang`, `angin`, `petir` (jaga kompatibilitas penuh `tests/engagement.test.ts`).
  - Tambahkan `parseCrowdCheer(message)` untuk sorak penonton non-aktif (`semangat`, `mantap`, `joget`, `lompat`, `hore`).
- [x] **`games/warung-bakso/play.ts` & `packages/client/index.ts`**:
  - Ganti `/^keluar$/i` dengan `parseLeaveCommand(e.data.message)`.
  - Tambahkan state `weatherVote` (`{ scene, count, target }`, durasi 6 dtk) ke `snapshot()` setiap kali voter ke-1 atau ke-2 memilih cuaca.
  - Tangani sorak non-aktif dengan cooldown 5 dtk (`effects.cheer = Math.max(effects.cheer, 2200)`, `addFever(1)`).
- [x] **`apps/renderer/hud.ts`**:
  - Tampilkan progres `weatherVote` (mis. `🌙 Vote MALAM 1/3 — ketik MALAM!`) pada slot aman `.spotlight` saat tidak ada gift hologram aktif (0 tabrakan DOM).

### Fase 4: Implementasi Trigger Baru — Panjat Pinang 3D (`v3.2.0`)
- [x] **`games/panjat-pinang/phrases.ts`**:
  - Perluas `parsePanjatChatCommand()` atau tambahkan parser spesifik:
    - `pinang`, `naik`, `licin` (eksisting)
    - `kapur` (`kapur`, `bersih`, `berish`, `lap`)
    - `keluar` (`keluar`, `turun`, `mundur`, `nyerah`)
    - `parsePanjatWeatherVote()` (`pagi`/`siang` → `'day'`, `sore`/`senja` → `'sunset'`, `malam` → `'night'`, `hujan`/`badai`/`angin` → `'storm'`)
    - `parsePanjatCrowdEmote()` (`joget`/`goyang`/`nari` → `'dance'`, `lompat`/`loncat` → `'jump'`, `semangat`/`mantap`/`hore`/`keren`/`gaspol` → `'cheer'`, `haha`/`wkwk`/`ngakak` → `'laugh'`)
- [x] **`games/panjat-pinang/play.ts`, `queue.ts`, & `packages/client/panjat-pinang.ts`**:
  - Perluas `lastChatCue.kind` mendukung `'pinang' | 'naik' | 'licin' | 'kapur' | 'keluar' | 'weather' | 'emote'`.
  - Tambahkan `weatherVote`, `weatherOverride`, dan `crowdEmote` ke `PanjatState`.
  - Terapkan logika `keluar` (khusus climber/anggota antrean sendiri + `queue.removeUser()`), `kapur` (`-4%` oli, cooldown 2 dtk), vote cuaca (3 voter unik → override 30 dtk, cooldown 45 dtk), dan emote warga (cooldown 2 dtk).
- [x] **`apps/renderer-panjat/index.ts`, `hud.ts`, `arena.ts`, `climber.ts`**:
  - Hubungkan `weatherOverride` ke `arena.setTimeOfDay(...)`, mode `stormy` di `arena.step(...)`, partikel tetes hujan saat `'storm'`, dan `ambience.update({ stormy, rainy })`.
  - Hubungkan `crowdEmote` ke gerakan heboh 6 Chibi warga desa di `arena.step(...)`, *bounce* / ekspresi senang `climber`, partikel konfeti mini, serta SFX ringan.
  - Hubungkan `kapur`, `keluar`, `weather`, dan `emote` ke `.pp-banner` di `hud.ts`.

### Fase 5: Validasi Ulang End-to-End Terukur & Gerbang Kualitas Penuh
- [x] Jalankan unit test baru → **100% HIJAU**.
- [x] Jalankan gerbang penuh: `npm run check`, `npm run build`, `npm test`, `npm run e2e`, `node scripts/check-ui-symmetry.mjs`.
- [x] Jalankan ulang audit end-to-end **Mock TikFinity WS → Server → Playwright Chromium (`9:16`)** memverifikasi seluruh trigger baru pada **Warung Bakso** dan **Panjat Pinang** (`backendOk: true`, `animDomOk: true`, `0` page error).

### Fase 6: Dokumentasi, Commit, Push, Merge `main` & Build Rilis
- [x] Sinkronkan versi: `package.json` → `0.9.0-beta.7.9`, `games/registry.ts` → `warung-bakso: '4.2.0'`, `panjat-pinang: '3.2.0'`, perbarui `tests/registry.test.ts`, `docs/SRS.md`, `docs/SRS-PANJAT-PINANG.md`, dan `docs/STATUS.md`.
- [x] Commit & push ke branch `feat/complete-chat-triggers-all-games`, verifikasi SHA.
- [x] Merge *fast-forward* aman ke `main`, push `origin/main` + verifikasi SHA, bersihkan branch sementara.
- [x] Jalankan `/build-release-folder` (`LivePlay-v0.9.0-beta.7.9__wb-v4.2.0_pp-v3.2.0__...`).
