# SRS 10 · Standar Permanen Game Baru — Anti-Static, Blueprint Kode & Animasi (`S28`)

> Bagian dari [Indeks Master SRS](../SRS.md) · **Cakupan:** Wajib dipatuhi oleh **setiap `gameId` baru** di `games/registry.ts` (dan seluruh game aktif `warung-bakso`, `panjat-pinang`)  
> **Sumber Helper Bersama:** `packages/game-sdk/anti-static.ts`, `scripts/audit-interactions.mjs`

---

## 1. Tujuan & Latar Belakang

Untuk menjamin setiap game baru LivePlay aman dari pembatasan visibilitas TikTok LIVE (*Kebijakan Integritas dan Keaslian* / anti-siaran rekaman loop statis), setiap plugin game **WAJIB** menerapkan 5 pilar **Anti-Static & FYP-Safe** sejak desain awal.

## 2. 5 Pilar Wajib Game Baru (`ANTI_STATIC_CONTRACT`)

1. **Auto-Cam Dinamis (`<= 15` detik per sudut):**
   - Wajib memakai helper `pickAutoCamAngle(clockSec, modes, 14)` (atau rotasi kamera halus setara) saat `autoCam` aktif dan tidak ada override manual/gift. Kamera tidak boleh diam 100% pada satu sudut sepanjang sesi.
2. **Ambient 3D Non-Statis & Siklus Langit/Fase:**
   - Arena 3D wajib memiliki gerakan hidup kontinu pada setiap frame (karakter/warga bernapas/bergoyang, partikel/awan/bendera/lampu berkedip halus) serta rotasi suasana langit/cuaca otomatis (`day/sunset/night/storm` atau fase makro dinamis).
3. **Filter Teks 100% FYP-Safe (`isFypSafeText`):**
   - Seluruh HUD permanen, banner, dan template TTS dilarang memuat teks *engagement bait* berulang (`Follow / Share / Fast-Track`) maupun kalimat pemaksaan transaksional (`wajib gift`, `harus koin`, `harus sawer`).
4. **Bank Kalimat TTS SQLite Anti-Loop (`>= 40` kalimat, `LRU >= 10`):**
   - Seluruh dialog rutin & reaksi game wajib disimpan di SQLite `dialogue_entries(game_id, id)` dengan minimal **40 kalimat unik**, jendela anti-jenuh **LRU minimal 10 ID terakhir**, dan fallback lintas-tone agar tidak memicu pengulangan *audio fingerprint*.
   - Pemanjat/karakter demo & simulator wajib selalu mengimpor sumber tunggal **`GLOBAL_FAKE_VIEWER_NAMES` (36 nama unik natural)** dari `packages/game-sdk/fake-viewers.ts` (tanpa membuat daftar nama lokal baru di tiap game), serta cooldown TTS ekstra saat hanya bot demo yang aktif.
5. **Modularitas Kode & Isolasi Multi-Game (`< 1.000` baris/berkas):**
   - Setiap berkas sumber wajib `< 1.000` baris; logika khusus game dilarang masuk ke `packages/core` atau `apps/server`; seluruh interaksi penonton wajib tercatat ke SQLite `viewer_profiles(game_id, source, user_id)` sesuai standar `S27`.

## 3. Gerbang Pemeriksaan Otomatis (**Anti-Static Gate**) & Parser Angka Standar

- **Standar Parser Angka Menu Lintas-Game (`parseMenuSlotNumber` di `packages/game-sdk/`):** Setiap game yang menampilkan daftar menu bernomor (`1–6`) wajib menggunakan `parseMenuSlotNumber(message, maxSlot)` agar variasi alami penonton (`1`, `1.`, `no 1`, `nomor 2`, `pesan 3`, `pilih 4`, `menu 5`, `1 bang`) selalu terbaca seragam di semua game.
- `scripts/audit-interactions.mjs` menjalankan pemeriksaan **Anti-Static Gate** otomatis pada kanvas `9:16` untuk **seluruh game aktif (`warung-bakso`, `panjat-pinang`, dan setiap game baru)**:
- **Frame Diff 3D (`computeFrameByteDiffRatio`):** mengambil 2 tangkapan layar berjarak ~1,2 detik dan memastikan buffer PNG berubah (`diffRatio > 0`) — menolak layar 3D yang membeku/statis.
- **Regex Anti-Hard-Sell & Engagement Bait (`isFypSafeText`):** memindai teks HUD yang tampil di DOM agar bebas kata paksaan gift/koin maupun teks bait statis.
- **Variasi TTS (`evaluateTtsVariety`):** diuji otomatis lewat unit test `tests/anti-static-gate.test.ts` (minimal 40 entri SQLite dan rasio unik `>= 0.65` pada panggilan beruntun).

## 4. Standar Penamaan Folder & Berkas Berbasis `<gameId>`

Untuk menjaga konsistensi multi-game dan memudahkan audit dampak lintas-lapisan, setiap game aktif maupun game baru **WAJIB** mengikuti konvensi penamaan berbasis `<gameId>` (`^[a-z0-9]+(?:-[a-z0-9]+)*$`):

| Lapisan | Konvensi Wajib | Contoh Aktif |
| :--- | :--- | :--- |
| **Logika & Ekonomi Game** | `games/<gameId>/` | `games/warung-bakso/`, `games/panjat-pinang/` |
| **Renderer 3D & HUD 9:16** | `apps/renderer-<gameId>/` | `apps/renderer-warung-bakso/`, `apps/renderer-panjat-pinang/` |
| **Dashboard Workspace** | `apps/dashboard/games/<gameId>/` | `apps/dashboard/games/warung-bakso/`, `apps/dashboard/games/panjat-pinang/` |
| **Dokumentasi SRS Per-Game** | `docs/srs/<gameId>/` | `docs/srs/warung-bakso/`, `docs/srs/panjat-pinang/` |
| **Kontrak Klien / Snapshot** | `packages/client/<gameId>.ts` | `packages/client/panjat-pinang.ts` *(shared + default `warung-bakso` tetap di `index.ts`)* |
| **Bundle Output (`scripts/build.mjs`)** | `dist/game-<gameId>.html` | `dist/game-panjat-pinang.html` *(default `warung-bakso` tetap `dist/game.html` demi kompatibilitas URL OBS/LIVE Studio)* |
| **TTS Server Khusus Game** | `apps/server/tts-<gameId>.ts` | `apps/server/tts-panjat.ts` *(shared/default tetap `tts.ts`)* |

## 5. Standar Wajib Tab `6. Simulator & Pantau` (Lintas Semua Game)

Di luar tombol aksi khusus gameplay yang unik per game, setiap `apps/dashboard/games/<gameId>/workspace.tsx` **WAJIB** menyediakan **6 komponen standar tetap** pada tab `6. Simulator & Pantau`:

1. **Header & Rotasi Penonton (`.interact-head`):** judul game, sakelar **`🎲 Auto-ganti penonton`** (`GLOBAL_FAKE_VIEWER_NAMES` 36 nama natural), tombol **`Acak nama`**, serta `<output>` umpan balik pengiriman event.
2. **Input Perintah Terpadu (`.unified-cmd` + `resolveUnifiedCommand`):** input **Nama penonton**, input **Perintah terpadu** (komentar bebas, perintah game, pintasan sosial `/join` `/like` `/follow` `/share`, serta pintasan gift `#1–#6` / `/gift`), dan tombol primer `.send` (**Kirim**).
3. **4 Tombol Sosial TikTok Universal (`.chip-strip`):** wajib selalu menyertakan **`❤️ Like`**, **`➕ Follow`**, **`↗️ Share`**, dan **`👋 Gabung` (`simulate('JOIN', ...)`)** di samping tombol aksi khusus game agar sapaan masuk (`JOIN_NEW`/`JOIN_RETURNING`), like, follow, dan share dapat langsung diuji dalam 1 klik.
4. **Daftar 6 Gift Berurutan (`<GiftSequencePanel />`):** memakai komponen bersama `<GiftSequencePanel />` (6 gift terkurasi T1–T6 vertikal lengkap nilai koin, nama animasi, kirim berurutan, penanda `is-tested`, dan reset).
5. **Footer Status Arena Ringkas (`.live-footer-bar`):** baris ringkas status real-time inti (antrean/peserta aktif, skor/top board, atau Hype/cuaca) agar hasil klik simulator langsung terverifikasi di Dashboard.
6. **Guard Status & Tema (`S30-04`/`S30-06`):** otomatis terkunci (`disabled`) saat mode `tikfinity`, `status !== 'running'`, atau `gameId` server tidak cocok (dengan pesan panduan), serta mematuhi kontras Mode Terang & Mode Gelap (`--dashboard-text` `#e0ebe5`).
