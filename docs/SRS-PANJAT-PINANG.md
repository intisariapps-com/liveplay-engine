# SRS Khusus Game 2 — Panjat Pinang 3D (`panjat-pinang`)

Dokumen spesifikasi teknis resmi untuk game kedua di **LivePlay Engine** (`gameId: 'panjat-pinang'`, judul **Panjat Pinang 3D**), mengacu pada [Master Roadmap v0.0.0-beta → v1.0.0](plans/plan_roadmap_panjat_pinang_3d_v0_ke_v1.md).

---

## 1. Identitas Multi-Game & Isolasi
- **`gameId`**: `panjat-pinang` (terdaftar di `games/registry.ts`).
- **Kunci SQLite Terisolasi**: `panjat-pinang/v1` (preset) dan `panjat-pinang/audio-v1` (audio).
- **Routing Overlay Dinamis**: `/game` dan `/game/panjat-pinang` menyajikan `dist/game-panjat-pinang.html`, `/game-panjat-pinang.js`, dan `/game-panjat-pinang.css` secara terpisah dari `warung-bakso` (`dist/game.*`).
- **Isolasi Mutlak**: Tidak boleh mengubah perilaku, file, atau tes `warung-bakso`.

---

## 2. Scope Lock `v1.0.0` (Anti-Overcode)
- **Mekanik Inti (Zero Logika Warung)**:
  1. **Sistem Antrian Pemanjat**: Tiket reguler `🌹 Rose` (`1` koin, anti-dobel jadi bonus kapur `+10%`), salip VIP #1 `🧴 Parfum` (`20` koin + aura emas + *shield* anti-oli `3 dtk`), fallback komentar gratis `NAIK` (`+0,25m`) & `LICIN` (`+3%` oli, `-0,22m`).
  2. **Fisika Tiang 15m & Kadar Oli (`0–100%`)**: 3 zona gesekan (Kesat `0–30%`, Licin `31–70%`, Banjir Oli `71–100%`), *cliffhanger* 1 tangan (`1,8–2,5 dtk`), 5 hadiah fisik roda 17-an (`PRIZES_17AN`).
  3. **14 Gift Murni Panjat Pinang**: 6 Helper/Tiket (`rose`, `coffee`, `jarihati`, `parfum`, `moneygun`, `galaxy`) & 8 Troll/Chaos (`cabai`, `petir`, `eskrim`, `donat`, `topi`, `kacamata`, `corgi`, `confetti`) dengan deduplikasi streak TikFinity.
  4. **4-State Closing Machine & *Anti-Collision Gift Buffer***: `CLIMBING` → `FAIL_SPLASH` (`4,0 dtk`) / `WIN_SUMMIT` (`5,0 dtk`) → `HANDOVER` (`2,0 dtk`), eksekusi `pendingGiftBuffer` berjeda `0,65 dtk` saat masuk `CLIMBING`.
  5. **Pacing Durasi Live & 4 Fase Makro (`LIVE_SESSION_CONFIG`)**: preset `4m`/`30m`/`60m`/`120m` (Wave Loop `>= 90m`), transisi `day` → `sunset` → `night` → `final_push`.
  6. **Renderer 3D Prosedural (`apps/renderer-panjat/`)**: Three.js prosedural *low-poly* tanpa aset `.glb` eksternal, Object Pooling `<= 120` partikel, Canvas Reuse 2-fase username `THREE.Sprite`, kamera vertikal 3-lapis, Web Audio SFX prosedural, HUD 9:16.
  7. **Dashboard Workspace (`apps/dashboard/games/panjat-pinang/`)**: zero-scroll 3-kolom, 1 kolom perintah, 14 Gift berurutan, pemilih preset durasi, serta dukungan global `POST /api/game/switch` dari Dashboard.
  8. **Buka-Tutup Tirai Sesi Live & Auto-Kill LIVE Studio (`liveSession`, `apps/renderer-panjat/closing.ts`)**:
     - `PanjatPreset` & `PanjatLiveRules` mendukung `sessionDurationSec` (`0` = tanpa batas, `45–43200` detik) dan `autoKillLiveStudio` (`boolean`, bawaan `false`).
     - `PanjatState` menyertakan `liveSession: {durationSec, elapsedSec, remainingSec, phase: 'open' | 'closing' | 'closed'}` dan `totalWins`, serta `hostAction('close-soon')` untuk tombol global **`Tutup 30d`** (`POST /api/session/close`).
     - **Buka Tirai (Opening Curtain 1,2 dtk)**: tirai panggung Merah-Putih terbelah kiri-kanan halus saat sesi berubah `ready → running`.
     - **Tutup Tirai (Closing Curtain 30 dtk → 10 dtk → Closed)**: pada 30 detik terakhir suasana masuk malam + banner hitung mundur `ARENA TUTUP DALAM XX DETIK!`; pada 10 detik terakhir tirai Merah-Putih turun halus `0 → 1` hingga menutup penuh 100% di `closed` dengan **Plakat Rekap Panjat Pinang 3D (Total Juara, Total Gift, Top 3 Hall of Fame)**, mengunci input penonton baru, dan memicu **Auto-Kill TikTok LIVE Studio (+5 dtk)** di `apps/server/index.ts` bila `autoKillLiveStudio === true`.
- **Di Luar Cakupan `v1.0.0` (Backlog `v1.1+`)**: model Blender `.glb`/Draco, server bridge terpisah `tiktok-live-connector`, Prisma lintas-sesi, Neural TTS backend.

---

## 3. Versi & Fase Pengerjaan
- `v0.0.0-beta`: Fondasi multi-game, kontrak `packages/client/panjat-pinang.ts`, skeleton `games/panjat-pinang/*`, overlay routing `dist/game-panjat-pinang.*`.
- `v0.1.0-beta`: Core 14 Gift, `ClimberQueue` (1k/VIP 20k/NAIK) & `GiftBuffer`.
- `v0.2.0-beta`: Fisika 15m, Kadar Oli, *Cliffhanger* & 4-State Closing Machine.
- `v0.3.0-beta`: `SessionPacer` 4 Fase Makro, Wave Loop & integrasi REST/WS.
- `v0.5.0-beta`: Renderer 3D Prosedural (arena, tiang, pemanjat, roda hadiah, kamera).
- `v0.7.0-beta`: `ParticlePool <= 120`, Corgi 3D, Sprite Username, SFX & HUD 9:16.
- `v0.9.0-rc`: Dashboard Workspace, E2E Playwright & rekaman evaluasi 2 menit.
- `v1.0.0` (**RELEASE LOCK · TERVERIFIKASI LOKAL**): Zero regresi `warung-bakso` (`252/252` `npm test`, `npm run e2e`, `check-ui-symmetry.mjs`, `check-sound.mjs`), packaging portable, audit `< 1.000` baris (`0` pelanggaran), serta Dashboard zero-scroll `1440×900` & `1366×768`.
- `v1.1.0`: Rombak animasi 3D lucu & gemas (`spring.ts`, Pemanjat Chibi 5 ekspresi, `comedy-props.ts`, 6 Penonton Chibi, Chibi Corgi Gemoy, 5 Hadiah 17-an ikonik berayun pendulum).
- `v2.0.0` (**Akumulasi Energi Seragam Warung V4.1**):
  - **Konversi Energi Universal (`games/panjat-pinang/hype-tank.ts`)**: `❤️ Tap Like` (`+25⚡`/target adaptif `50 → 1.000`, turun `-20%`/60 dtk sepi), `➕ Follow` (`+40⚡`), `💬 NAIK` (`+6⚡`), `💬 LICIN` (`+4⚡`), dan **`🎁 Gift Apa Saja` (`1 koin = +15⚡`)** mengisi **Tangki 5 Level (`100 / 300 / 700 / 1.500 / 3.000 ⚡`, scaling `+12%`/Wave maks `2×`)**.
  - **Tiket Antrian & 3 Signature Bypass Tetap Berlaku**: `🌹 Rose (1k)` antre + `+15⚡`, `🧴 Parfum (20k)` salip VIP #1 + shield 3 dtk + `+300⚡`; 3 Signature Bypass (`🍩 Donat`, `🎥 Kacamata 360°`, `🐶 Corgi`) memicu efek 3D instan **sekaligus** mengisi tangki penuh.
  - **Wave Rollover, `FINALE_LOCK` (6 dtk) & `overflowBank` (`160⚡/dtk`)**: tembus Lv.5 meluncurkan Roket Puncak `15.0m` (`WIN_SUMMIT`) + poin Hall of Fame `2×` selama 15 dtk, menyimpan kelebihan energi ke `overflowBank` (*Zero Lost Coins*) tanpa pernah mereset **Hall of Fame**; sakelar live `giftMode: 'v2-hype' | 'v1-legacy'` (bawaan `'v2-hype'`) dan HUD 9:16 2-baris ramping (`apps/renderer-panjat/hype-hud.ts`).
- `v3.0.0` (**TLG-002 · Mesin Poin Universal Akumulatif & Batasan Antrian Total — Arsitektur Dual-Layer**):
  - **Konfigurasi Terpusat (`games/panjat-pinang/config.ts` · `PANJAT_PINANG_V3_CONFIG`)**: menyatukan seluruh konstanta energi, batas antrian, *fatigue timer*, dan *Signature Bypass* dalam satu modul tervalidasi yang ikut dipaketkan di `packaging/stage.ts`.
  - **Lapisan 1 — Tangki Akumulasi Poin Universal (`⚡`) & Poin Sultan (`🏆`)**:
    - `❤️ Tap-Tap Like` (target adaptif `50 → 1.000`, *Idle Decay* `-20%`/60 dtk): `+25⚡` + **Lap Kapur Bersama** (oli `-8%`, dorong pemanjat `+0,5m`), **BUKAN** untuk daftar antrian.
    - `💬 PINANG`: `+6⚡`, `+1🏆` Poin Sultan, mendaftar **Antrian Reguler** (slot kosong / *Waiting Pool*).
    - `💬 NAIK` / `LICIN`: `+4⚡` (duel real-time saja: `NAIK +0,22m`, `LICIN +3% oli / -0,20m`; **tidak** masuk antrian).
    - `➕ Follow`: `+40⚡`, `+2🏆`, **Fast-Track Reguler** + **Ikat Kepala Merah-Putih** (stamina/kapur awal `+15%`).
    - `↗️ Share` (didukung penuh oleh `packages/connectors/tikfinity/index.ts` & simulator): `+30⚡`, `+2🏆`, **Fast-Track Reguler** + **"Bawa Rombongan"** (*Shield* Anti-Oli `2 dtk` saat gilirannya tiba).
    - `🎁 Gift Apa Saja (N koin)`: `N × 15⚡` + `N × 2🏆` (`×2` saat FEVER/Golden Round); **Tier 1 (`1–9 koin`)** → Tiket Reguler Pasti + dorong `+(koin × 0,25m)`; **Tier 2–4 (`≥ 10 koin`)** → **VIP Salip `#1`** (Aura Emas + *Shield* `4 dtk`).
    - **3 Signature Bypass Resmi V3**: `🌶️ Cabai (1k)` (muka merah berasap, `-1,0m`, oli `+8%`), `🍩 Donat (30k)` (oli `+30%`, `-2,8m`, *Cliffhanger*), `🐶 Corgi (299k)` (`-4,8m`, *Cliffhanger* + Orbit 360°) — masing-masing tetap setor `N × 15⚡` & hak antrian penuh.
    - **Tangga Eskalasi 5 Level Native V3**: **Lv.1 (`100⚡`)** *Kapur vs Keringat* (`-15% oli, +1,2m`, `climberFollow`), **Lv.2 (`300⚡`)** *Hujan Sabun / Angin 17-an* (`widePole`), **Lv.3 (`700⚡`)** *Ember Oli vs Pegas Bambu* (*Cliffhanger* wajib `2 dtk`, `closeupHero`), **Lv.4 (`1.500⚡`)** *Corgi Tabrak Tiang + Orbit 360°* (`orbit360`), **Lv.5 (`3.000⚡`)** *GRAND FINALE 17-AN GALAXY + FEVER 2×* (`summitHero`, `FINALE_LOCK 6 dtk`).
    - **Pemisahan Reset Wave +1**: Hanya Tangki Wave & Lv.1–5 yang mulai ulang; **Antrian `#1–#8`, Posisi Pemanjat Aktif, Hall of Fame, dan Papan Top 3 Sultan Pinang (`sultanBoard`) TIDAK PERNAH di-reset**.
  - **Lapisan 2 — *Bounded Queue* (`MAX 8 Slot` = `2 VIP #1–#2` + `6 Reguler #3–#8`) + *Waiting Pool* (`maks 25`) + *Fatigue Timer***:
    - Prioritas Reguler: **Gift Tier 1 (`1–9k`) > Follow/Share (Fast-Track) > Komentar `PINANG`**.
    - Aturan Penuh `8/8`: peserta dobel → konversi stamina/shield; gratis masuk `WAITING_POOL` (Follow/Share di puncak); Tier 1 masuk prioritas `#1` `WAITING_POOL`; **VIP (`≥ 10k`) Salip ke Slot `#1`** dan hanya menggeser peserta **jalur gratis** terbawah ke puncak `WAITING_POOL` (*peserta berbayar koin tidak pernah tergusur keluar dari antrian aktif*).
    - **Anti-Macet (*Fatigue Timer*)**: setelah `60 dtk` di tiang laju melorot naik bertahap, di `120 dtk` (*hard cap*) giliran tuntas otomatis agar 1 giliran ±1–1,5 menit (estimasi tunggu penuh `8/8` ≈ `8–10 mnt`, tampil di HUD: `📋 Antrian X/8 · ⏳ ~X mnt`).
    - Kompatibilitas mundur penuh: sakelar live `giftMode: 'v2-hype' | 'v1-legacy'` tetap tersedia di tab *Aturan Live* (mode aktif bawaan menjalankan standar V3 Universal Akumulatif).
- `v3.1.0` (**Sistem Audio Multi-Bus: 16 SFX Komedi/Cuaca/Sorak, Ambience 17-an & Dual-Engine TTS Komentator**):
  - **SFX Multi-Kanal & Master Limiter (`apps/renderer-panjat/sfx-synth.ts` & `sfx.ts`)**: 16 efek suara berlapis memakai *shared pre-allocated White/Pink Noise Buffer* & `DynamicsCompressorNode` (anti-*clipping*) dengan **5 kanal cooldown independen** (`movement`, `comedy`, `weather`, `crowd`, `fanfare`): `climb`, `chalk`, `oil`, `fall_whistle`, `splash` (*BYUR! lumpur + gelembung*), `duck_squeak` (*bebek karet*), `crowd_laugh` (*ketawa penonton kocak*), `crowd_cheer` (*sorak-sorak & tepuk tangan meriah*), `fireworks` (*whistle + DUAR! + crackle*), `win` (*fanfare juara*), `wind_gust` (*angin topan sweep*), `thunder` (*petir crack + guntur bergema*), `spicy_sizzle` (*cabai mendesis*), `ice_freeze` (*kristal beku*), `cliff_heartbeat` (*detak jantung cliffhanger*), `crown_coup` (*fanfare kudeta Sultan*), dan `corgi_bonk`.
  - **Suasana Cuaca / Latar (`apps/renderer-panjat/ambience.ts`)**: memanfaatkan kembali `/angin.mp3` & `/hujan.mp3` (48 kHz broadcast) dengan mode `auto`/`calm`/`storm`/`off`, volume `0–100%`, *real-time ducking* ke `35%` saat TTS berbicara, respek `previewMuted`, dan tombol `#enable-sound` bila autoplay browser ditahan.
  - **Dual-Engine TTS Komentator 17-an (`games/panjat-pinang/phrases.ts`, `apps/server/tts-panjat.ts`, `apps/renderer-panjat/tts.ts`)**: mendukung **Neural Edge 48kHz** (`id-ID-ArdiNeural` MC Lomba 17-an + `id-ID-GadisNeural` Sahutan Warga Desa) dan fallback **Browser `speechSynthesis`**, Priority Queue `P1/P2/P3` + cooldown anti-spam + LRU cache + `ownerDisplayId` anti-*comb-filtering*, serta *real-time ducking* ke Ambience (`35%`) dan SFX (`45%`).
  - **Kontrol Audio Live di Dasbor (`apps/dashboard/games/panjat-pinang/workspace.tsx`)**: Tab **Suasana** menyediakan pengaturan live (`tts`, `ttsEngine`, `sfxVolume`, `ambienceMode`, `ambienceVolume` via `POST /api/live` tanpa reset sesi) dan tombol **Tes Bunyi** (*Jatuh+Ketawa*, *Sorak Juara*, *Angin Topan*, *Petir*), tetap 100% zero-scroll pada `1440×900` & `1366×768`.

---

## 4. Daftar Uji Manual UAT (`PP-U01` – `PP-U06`)
Untuk dijalankan pemilik saat kandidat rilis dicoba pada OBS / TikTok LIVE Studio + TikFinity Desktop:
- **PP-U01 (Jalankan Game 2)**: `npm start -- panjat-pinang open` membuka Dashboard dengan tab `🎋 Panjat Pinang 3D` aktif dan pratinjau `/game/panjat-pinang` (`9:16`) tanpa mengganggu data SQLite `warung-bakso`.
- **PP-U02 (Antrian Rose & Salip VIP Parfum)**: Kirim `🌹 Rose` (`1` koin) mendaftar antrian reguler (kirim ulang menambah kapur `+10%`); kirim `🧴 Parfum` (`20` koin) langsung menyalip ke `#1` dengan aura emas + *shield* `3 dtk`.
- **PP-U03 (Komentar Gratis `NAIK` / `LICIN`)**: Penonton mengetik `NAIK` membantu dorong/masuk fallback antrian saat kosong; `LICIN` menambah kadar oli & menggeser turun.
- **PP-U04 (14 Gift & Anti-Collision Buffer)**: Klik `▶ Auto 1→14` di Dashboard memastikan seluruh 14 chip `.is-active` menyala, Corgi 3D menghantam tiang, dan gift saat `FAIL_SPLASH`/`WIN_SUMMIT` ditampung di `GiftBuffer` lalu keluar berjeda `0,65 dtk`.
- **PP-U05 (4-State Closing & Hall of Fame)**: Verifikasi `FAIL_SPLASH` (`4 dtk` lumpur + 3 bintang pusing), `WIN_SUMMIT` (`5 dtk` kembang api + ambil 1 dari 5 hadiah + parasut merah-putih + masuk Hall of Fame), dan `HANDOVER` (`2 dtk` oli turun `40%`).
- **PP-U06 (Stabilitas LIVE 60–120 Menit)**: Uji koneksi TikFinity Desktop + OBS Browser Source `1080×1920` pada preset `60m`/`120m` (Wave Loop), verifikasi transisi `day` → `sunset` → `night` serta RAM/FPS tetap stabil.

## `v3.1.1` · Perbaikan Interaksi Chat (`PINANG`, `NAIK`, `LICIN`) & Handover Cepat Bot Demo
- **Handover Instan dari Bot Demo (`demo-*`)**: saat `autoDemo: true` aktif dan tiang sedang ditempati bot `Warga17an-*`, kedatangan penonton nyata pertama via komentar **`PINANG`** (atau `FOLLOW`/`SHARE`/Gift) langsung menggantikan bot di tiang tanpa harus menunggu giliran bot 1–2 menit.
- **Daya Dorong `NAIK` & `LICIN` Terasa Nyata**: menaikkan `upHeightM` dari `0.22m` menjadi **`0.65m`** (melampaui laju melorot alami oli `-0.25..-0.45 m/dtk`) dan `downHeightM` menjadi **`0.45m`** (`downOilPct: 5`), menurunkan ambang SFX `climb` menjadi `+0.08m`, serta memicu partikel kapur/oli + SFX instan.
- **Umpan Balik Visual (`state.lastChatCue`) & Parser Ramah Penonton**: menambahkan `parsePanjatChatCommand()` dengan normalisasi font Unicode (`normalizeViewerText` di `packages/game-sdk`) dan variasi alami termasuk typo cepat penonton (`pina+ng`/`pinag`/`pinnag`/`pijang`/`panjat`/`antre`/`daftar`/`ikut`, `nai+k`/`naek`/`nayk`/`dorong`/`gas+`, `lici+n`/`licn`/`oli+`/`siram`/`pleset`), berlaku di mode V3 maupun V1, serta menampilkan banner umpan balik 2,2 detik di HUD (`lastChatCue`).
- **Koneksi TikFinity Multi-Game (`v3.1.2`)**: pergantian sumber `simulator ↔ tikfinity` dari Dashboard wajib mempertahankan skema `PanjatPreset` bersih (tanpa injeksi field Warung Bakso `limit`/`npc`/`queueS08`) agar `POST /api/config` lulus `isPanjatPreset()` dan langsung menyambungkan WebSocket TikFinity ke Panjat Pinang 3D.

## Matriks Pemetaan Komentar, Interaksi & Celah Kosong (`panjat-pinang v3.1.2` — Terverifikasi Mock TikFinity + Playwright)
Pemetaan aktual seluruh event pada `games/panjat-pinang/play.ts` & `apps/renderer-panjat/index.ts` (diverifikasi end-to-end 27 Desember 2026 via Mock TikFinity WS → Server → Chromium `9:16`, `0` page error):

| Input Penonton | Syarat Trigger | Efek Backend & Animasi 3D/HUD | Status |
|---|---|---|---|
| `pinang`, `pinag`, `pinnag`, `pijang`, `panjat`, `antre`, `antri`, `daftar`, `ikut panjat` (+ Unicode) | Sesi `running` (V3 & V1) | Daftar antrean / langsung gantikan bot demo (`Warga17an`) di tiang + banner `.pp-banner` + partikel kapur + SFX `chalk` + Hype | **Aktif (Terverifikasi)** |
| `naik`, `naek`, `nayk`, `dorong`, `gas` (+ Unicode) | Sesi `running` (V3 & V1) | Dorong ketinggian `+0.65m` (`+0.975m` boost) / selamatkan cliffhanger + animasi naik + `.pp-banner` + partikel emas + SFX `climb` | **Aktif (Terverifikasi)** |
| `licin`, `licn`, `oli`, `siram`, `pleset` (+ Unicode) | Sesi `running` (bebas perisai shield) | Tambah oli `+5%`, turunkan `-0.45m` (bisa picu `FAIL_SPLASH` byur lumpur) + `.pp-banner` + partikel oli + SFX `oil` | **Aktif (Terverifikasi)** |
| `LIKE`, `FOLLOW`, `SHARE` | Mode V3 (`v2-hype`) | Progres Lap Kapur & Hype (`LIKE`), Fast-Track + stamina kapur + skor Sultan (`FOLLOW`), Fast-Track + shield 2 dtk + skor Sultan (`SHARE`) | **Aktif di V3** *(diabaikan di mode `v1-legacy`)* |
| `GIFT` (14 Gift & Hype Tank Lv.1–5) | Sesi `running` | Antrean Gift/VIP, fisika helper/troll, Corgi 3D/Cabai/Donat/Topan/Petir/Galaxy, SFX berlapis, skor Sultan & koin | **Aktif (Terverifikasi)** |
| `kapur`, `bersih`, `berish`, `lap` (`v3.2.0`) | Sesi `running`, cooldown global `2 dtk` | Mengurangi oli tiang `-4%`, partikel kapur putih, SFX `chalk`, Hype `+2⚡`, banner `.pp-banner` | **Aktif (`v3.2.0`)** |
| `keluar`, `turun`, `mundur`, `nyerah` (`v3.2.0`) | Khusus pemanjat aktif di tiang atau anggota antrean sendiri (anti-troll) | Pemanjat aktif mundur/handover ke peserta berikutnya atau keluar dari antrean + banner `.pp-banner` | **Aktif (`v3.2.0`)** |
| `pagi`/`siang`, `sore`/`senja`, `malam`, `hujan`/`badai`/`angin` (`v3.2.0`) | Bebas cooldown `45 dtk`; 1–2 voter tampilkan progres `state.weatherVote` (`1/3..2/3`) di `.pp-banner`, **3 voter unik** ubah waktu/badai `30 dtk` | Override `arena.setTimeOfDay('day'|'sunset'|'night')` atau badai hujan (`stormy` + tetes hujan + audio `/angin.mp3` & `/hujan.mp3`) | **Aktif (`v3.2.0`)** |
| `joget`, `lompat`, `semangat`, `mantap`, `hore`, `haha`/`wkwk` (`v3.2.0`) | Sesi `running`, cooldown global `2 dtk` | `state.crowdEmote` menggerakkan 6 Chibi warga desa 3D + ekspresi/bounce pemanjat + partikel konfeti + `.pp-banner` + SFX ringan | **Aktif (`v3.2.0`)** |
| `JOIN` & obrolan umum di luar daftar perintah | — | Dicatat anonim ke `logs/chat-eval-panjat-pinang.jsonl` tanpa memicu spam state | **Dibatasi Secara Sengaja** |
