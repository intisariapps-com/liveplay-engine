# Plan Detail: Global 1 Perintah (Hot-Swap Game Switcher di Dashboard) & Logika Buka-Tutup Tirai Panjat Pinang 3D

> [!IMPORTANT]
> Dokumen ini adalah rencana teknis & arsitektur hasil audit kode aktual pada branch `feat/panjat-pinang-3d` (`90bb729`). Tidak ada kode aplikasi yang diubah sebelum rencana ini disetujui.

---

## 1. Konteks, Rekam Jejak & Analisis Kode Aktual (RCA)

### Rekam Jejak (*Contextual Baseline*)
- **Warung Bakso Nusantara (`warung-bakso`)**: Sudah stabil dengan Dashboard 3-kolom zero-scroll, 13 Gift, timer durasi sesi live (`sessionDurationSec`), tombol **`Tutup 30d`** (`POST /api/session/close`), animasi **Rolling Shutter Tirai Tutup** (`apps/renderer/closing.ts`), dan **Auto-Kill TikTok LIVE Studio (+5 detik)** di `apps/server/index.ts`.
- **Panjat Pinang 3D (`panjat-pinang`)**: Sudah lulus **Release Lock `v1.0.0`** (`90bb729`, **252/252** tes `npm test`, `npm run e2e`, Dashboard zero-scroll `1440×900` & `1366×768`, video demo 9:16 terverifikasi).

### Temuan Audit Aktual Kode #1 — Mengapa Belum Bisa 1 Perintah Global + Ganti Game Bebas di Dashboard?
1. **Penguncian `gameId` di `apps/server/index.ts` (baris 67–119)**:
   - Variabel `entry`, `presetKey`, `audioKey`, `game`, `gameBundle`, dan `overlayPaths` dideklarasikan sebagai **`const` sekali saja** saat `buildServer({gameId})` dinyalakan.
   - Akibatnya, untuk pindah dari `warung-bakso` ke `panjat-pinang` (atau sebaliknya), operator saat ini terpaksa **mematikan server terminal** lalu mengetik ulang `npm start -- panjat-pinang open`.
2. **Kesiapan Infrastruktur yang Sudah Ada (Sangat Kondusif untuk Hot-Swap)**:
   - `games/registry.ts` sudah memuat semua game (`warung-bakso` & `panjat-pinang`) lengkap dengan `defaultPreset`, `isPreset`, `isLiveRules`, `mergeLiveRules`, dan `create(...)`.
   - SQLite `presets(game TEXT PRIMARY KEY, config TEXT)` sudah mengisolasi konfigurasi per-game (`warung-bakso/v1` vs `panjat-pinang/v1`, serta `*/audio-v1`) dalam 1 file database yang sama.
   - Dashboard (`apps/dashboard/index.tsx`) sudah memiliki **Sidebar Katalog Game**, tetapi klik di sidebar baru mengubah state lokal UI (`selectedGameId`) tanpa memanggil backend karena endpoint **`POST /api/game/switch`** belum ada.
3. **Kelebihan Jika Diubah Menjadi Global 1 Perintah + Hot-Swap**:
   - Operator cukup menjalankan **1 perintah global** (`npm start` atau `npm run start:tunnel` atau `npm run start:live`) tanpa argumen nama game.
   - URL OBS / TikTok LIVE Studio tetap **1 tautan permanen (`/game`)**. Saat operator memilih game lain di Dashboard, server mengganti sesi aktif lalu menyiarkan `gameId` baru via WebSocket; overlay `/game` yang terbuka di OBS/pratinjau mendeteksi `snapshot.gameId !== currentGameId` dan **otomatis reload ke bundle game yang baru** tanpa mengubah URL di OBS!

### Temuan Audit Aktual Kode #2 — Status Logika Buka-Tutup Tirai pada Panjat Pinang 3D
Hasil inspeksi aktual pada `games/panjat-pinang/play.ts`, `games/panjat-pinang/preset.ts`, `packages/client/panjat-pinang.ts`, dan `apps/renderer-panjat/index.ts` membuktikan bahwa **logika buka-tutup tirai BELUM ADA di Panjat Pinang 3D**:
1. **Domain (`games/panjat-pinang/play.ts`)**:
   - `PanjatState` belum memiliki objek `liveSession: {durationSec, elapsedSec, remainingSec, phase: 'open' | 'closing' | 'closed'}`.
   - Plugin `panjatPinang()` belum mengimplementasikan `hostAction('close-soon')`, sehingga endpoint `POST /api/session/close` (`Tutup 30d`) saat ini selalu gagal `409`.
   - Saat waktu preset `durationMinutes` (`4/30/60/120` menit) habis, pacing saat ini hanya menempel di fase `final_push` — tidak pernah masuk fase `closing` (30 detik terakhir) maupun `closed`.
2. **Preset (`games/panjat-pinang/preset.ts`)**:
   - Belum memiliki field `sessionDurationSec` (opsi `0` tanpa batas, `45d` uji cepat, `30m`, `1j`, `2j`, `3j`, atau sinkron otomatis dengan `durationMinutes`) dan `autoKillLiveStudio: boolean`.
   - Akibatnya, hook **Auto-Kill TikTok LIVE Studio (+5 detik)** di `apps/server/index.ts` baris 267 tidak pernah terpicu untuk Panjat Pinang 3D.
3. **Renderer (`apps/renderer-panjat/`)**:
   - Belum ada modul **`closing.ts`** setara `apps/renderer/closing.ts` untuk animasi **Buka Tirai (Opening)** saat sesi mulai, **Hitung Mundur 30 Detik Terakhir**, **Tirai Panggung Merah-Putih Menutup (10 detik terakhir → 100%)**, dan **Plakat Rekap Juara Puncak / Hall of Fame**.
4. **Dashboard (`apps/dashboard/index.tsx`)**:
   - Pada Fase 6, `session-meta-card` (Durasi, Auto-tutup LIVE Studio +5d, Matikan LIVE Studio, Strip Koin Sesi) dan tombol **`Tutup 30d`** sengaja disembunyikan untuk `panjat-pinang`. Setelah backend & renderer Panjat Pinang mendukung kontrak `liveSession` yang sama, seluruh kontrol tersebut dapat **diaktifkan kembali secara global untuk semua game**!

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

Seluruh berkas target dijamin tetap jauh di bawah batas mutlak **1.000 baris**:

| Berkas Target | Status | Baris Saat Ini | Sisa Kuota (<1.000) | Estimasi Dampak | Estimasi Akhir |
|---|---|---:|---:|---:|---:|
| `apps/server/index.ts` | Modifikasi | 434 | 566 | +75 / -25 | ~484 |
| `apps/dashboard/index.tsx` | Modifikasi | 574 | 426 | +45 / -15 | ~604 |
| `apps/dashboard/settings.tsx` | Modifikasi | 313 | 687 | +20 / -2 | ~331 |
| `apps/dashboard/games/panjat-pinang/workspace.tsx` | Modifikasi | 241 | 759 | +12 / -4 | ~249 |
| `packages/client/index.ts` | Modifikasi | 80 | 920 | +6 / -0 | ~86 |
| `packages/client/panjat-pinang.ts` | Modifikasi | 91 | 909 | +8 / -0 | ~99 |
| `games/panjat-pinang/preset.ts` | Modifikasi | 89 | 911 | +18 / -4 | ~103 |
| `games/panjat-pinang/play.ts` | Modifikasi | 385 | 615 | +55 / -5 | ~435 |
| `apps/renderer/index.ts` | Modifikasi | 471 | 529 | +8 / -0 | ~479 |
| `apps/renderer-panjat/index.ts` | Modifikasi | 196 | 804 | +14 / -0 | ~210 |
| `apps/renderer-panjat/closing.ts` | **Baru (Modular)** | 0 | 1.000 | +170 | ~170 |
| `apps/renderer-panjat/style.css` | Modifikasi | 42 | 958 | +35 / -0 | ~77 |
| `tests/game-switcher.test.ts` | **Baru (TDD)** | 0 | 1.000 | +120 | ~120 |
| `tests/panjat-closing.test.ts` | **Baru (TDD)** | 0 | 1.000 | +130 | ~130 |
| `packaging/stage.ts` | Cek | 29 | 971 | +0 | 29 |

---

## 3. Arsitektur & Diagram Alur

### A. Alur Global 1 Perintah & Hot-Swap Game Switcher (Tanpa Restart Server & 1 URL OBS)

```mermaid
flowchart TD
    CLI["1 Perintah Global: npm start / npm run start:tunnel"] --> SRV["apps/server/index.ts (Active Game Mutable)"]
    DASH["Dashboard Sidebar (Warung Bakso / Panjat Pinang)"] -->|"POST /api/game/switch {gameId, force}"| SRV
    SRV -->|"1. Cek status (tolak 409 jika running tanpa force)"| CHK{"Sesi aman diganti?"}
    CHK -->|"Tidak"| ERR["409 busy -> Modal konfirmasi di Dashboard"]
    CHK -->|"Ya"| SWAP["Hentikan sesi lama -> Muat preset & audio gameId baru dari SQLite -> createSession baru"]
    SWAP -->|"Broadcast WS snapshot (gameId baru)"| WS["WebSocket /ws"]
    WS -->|"Deteksi gameId != bundle lokal"| OBS["OBS / TikTok LIVE Studio (/game) -> Auto location.reload()"]
    WS -->|"activeServerGameId berubah"| PRV["Pratinjau 9:16 Dashboard (/game?g=gameId) & Workspace pindah otomatis"]
```

### B. State Machine Buka-Tutup Tirai Panjat Pinang 3D (Identik Kontrak Warung Bakso)

```mermaid
stateDiagram-v2
    [*] --> READY_CURTAIN: "Status ready (Tirai panggung siap buka)"
    READY_CURTAIN --> OPENING: "Klik Mulai -> Buka Tirai Merah-Putih (1,2 detik)"
    OPENING --> OPEN: "liveSession.phase = open (Arena aktif normal)"
    OPEN --> CLOSING: "Sisa waktu <= 30 dtk ATAU klik Tutup 30d (hostAction close-soon)"
    CLOSING --> SHUTTER_DOWN: "Sisa waktu <= 10 dtk (Tirai Merah-Putih turun halus 0 -> 1)"
    SHUTTER_DOWN --> CLOSED: "Sisa waktu = 0 dtk (Tirai 100% + Plakat Rekap Hall of Fame + Tolak event baru)"
    CLOSED --> AUTOKILL: "Jika autoKillLiveStudio = true -> Stop LIVE Studio (+5 dtk)"
    CLOSED --> READY_CURTAIN: "Klik Reset -> Tirai siap untuk sesi baru"
```

---

## 4. Rencana Eksekusi & TODO Checklist Detail Bertingkat

### Fase 1 — Pembaruan Spesifikasi (Auto-SRS & Auto-Commit)
- [ ] Perbarui `docs/SRS.md` dengan kontrak endpoint `POST /api/game/switch` (otentikasi Bearer + khusus loopback/tolak tunnel, proteksi `409 busy` saat `running` kecuali `force: true`, serta kontrak auto-reload overlay `/game` saat `snapshot.gameId` berubah).
- [ ] Perbarui `docs/SRS-PANJAT-PINANG.md` dengan spesifikasi `liveSession` (`open`/`closing`/`closed`), `sessionDurationSec`, `autoKillLiveStudio`, `hostAction('close-soon')`, serta animasi **Buka Tirai (Opening 1,2s)** dan **Tutup Tirai Merah-Putih 17-an (30d hitung mundur → 10d tirai turun → Plakat Hall of Fame)**.
- [ ] Jalankan `git add docs/SRS.md docs/SRS-PANJAT-PINANG.md` dan `git commit -m "docs(srs): perbarui spesifikasi global game switcher dan tirai tutup panjat pinang"` sebelum menyentuh kode aplikasi.

### Fase 2 — TDD Pre-Flight (Test-First, Isolasi Mutlak)
- [ ] Buat `tests/game-switcher.test.ts` (TDD Red):
  - [ ] Verifikasi `POST /api/game/switch` berpindah `warung-bakso` → `panjat-pinang` → `warung-bakso` dalam 1 instance `buildServer` tanpa restart, memuat preset SQLite masing-masing secara terisolasi.
  - [ ] Verifikasi `GET /game` berubah HTML bundle (`game.js` ↔ `game-panjat-pinang.js`), dan kedua bundle JS/CSS masuk `overlayPaths` tunnel HTTPS.
  - [ ] Verifikasi proteksi: tolak `400` untuk `gameId` asing, tolak `403` dari tunnel HTTPS (`x-forwarded-proto`), tolak `409 busy` saat sesi `running` tanpa `force: true`, dan izinkan saat `force: true`.
  - [ ] Verifikasi WebSocket menyiarkan snapshot dengan `gameId` baru agar klien `/game` dapat melakukan auto-reload.
- [ ] Buat `tests/panjat-closing.test.ts` (TDD Red):
  - [ ] Verifikasi `liveSession` Panjat Pinang: `open` → `closing` saat sisa `<= 30s` → `closed` saat `0s` (dan menolak event baru saat `closed`).
  - [ ] Verifikasi `hostAction('close-soon')` dan `POST /api/session/close` memicu sisa `30 detik` instan (`phase: 'closing'`).
  - [ ] Verifikasi `autoKillLiveStudio: true` memicu callback `liveStudio.stop()` setelah grace period saat `phase === 'closed'` (terisolasi dengan mock `liveStudio`!).
  - [ ] Verifikasi modul `apps/renderer-panjat/closing.ts`: fungsi `panjatShutterProgress` (`0` saat `>10s`, naik halus `0..1` pada `10..0s`, `1` saat `closed`), opening curtain saat `ready → running`, plakat rekap Top 3 Hall of Fame, serta `dispose()` bersih.

### Fase 3 — Implementasi Kode Modular

#### 3A. Global 1 Perintah & Hot-Swap Game Switcher
- [ ] Refactor `apps/server/index.ts`:
  - [ ] Ubah `entry`, `presetKey`, `audioKey`, `preset`, `mix`, `game`, `gameBundle`, dan `chatEval` menjadi state aktif yang dikelola oleh fungsi internal `activateGame(nextGameId)`.
  - [ ] Daftarkan seluruh aset bundle game terdaftar (`registry.listGames()`) di `overlayPaths` dan route static `GET /<bundle>.js|.css` agar `/game` maupun tunnel HTTPS dapat berganti game kapan saja tanpa 404.
  - [ ] Tambahkan `POST /api/game/switch` (`{gameId, force?: boolean}`) khusus loopback + Bearer token (blokir jika `x-forwarded-proto` ada).
  - [ ] Pastikan `activateGame` menghentikan `autoKillTimer`, `bridge`, `serverTts`, memanggil `game.destroy()`, membersihkan `displays`, membuat sesi baru, menyalakan ulang `bridge` jika `mode === 'tikfinity'`, lalu memanggil `broadcast()`.
  - [ ] Izinkan `GET /game/:gameId` menyajikan bundle game aktif (atau `404` jika tidak cocok `activeEntry.gameId`).
- [ ] Auto-reload klien overlay 1-URL permanen (`/game`):
  - [ ] Di `apps/renderer/index.ts`: jika menerima snapshot WebSocket dengan `s.gameId && s.gameId !== 'warung-bakso'`, lakukan `window.location.reload()`.
  - [ ] Di `apps/renderer-panjat/index.ts`: jika menerima snapshot WebSocket dengan `s.gameId && s.gameId !== 'panjat-pinang'`, lakukan `window.location.reload()`.
- [ ] Dashboard Switcher (`apps/dashboard/settings.tsx` & `apps/dashboard/index.tsx`):
  - [ ] Tambahkan helper `switchGame(gameId, force?)` di `useOperator()` (`apps/dashboard/settings.tsx`).
  - [ ] Saat operator mengklik game lain di Sidebar Katalog Game:
    - Jika sesi `ready` / `paused`: langsung panggil `POST /api/game/switch` → reload iframe pratinjau (`/game?g=${activeServerGameId}`) & otomatis tampilkan workspace game tujuan!
    - Jika sesi sedang `running`: tampilkan banner konfirmasi aman *"Sesi sedang berjalan. Ganti ke [Nama Game] sekarang? (Sesi aktif akan dihentikan)"* dengan tombol **Ya, Ganti Game** (`force: true`) & **Batal**.

#### 3B. Logika Buka-Tutup Tirai & Auto-Kill LIVE Studio pada Panjat Pinang 3D
- [ ] Perbarui kontrak `packages/client/panjat-pinang.ts`:
  - [ ] Tambahkan `liveSession: {durationSec: number; elapsedSec: number; remainingSec: number; phase: 'open' | 'closing' | 'closed'}` dan `totalWins: number` pada `PanjatState`.
- [ ] Perbarui `games/panjat-pinang/preset.ts`:
  - [ ] Tambahkan `sessionDurationSec: number` (`0` = tanpa batas, atau `45`..`10800` detik) dan `autoKillLiveStudio: boolean` pada `PanjatPreset` & `PanjatLiveRules` (tetap kompatibel mundur dengan preset SQLite lama!).
- [ ] Perbarui `games/panjat-pinang/play.ts`:
  - [ ] Tambahkan helper `liveSessionState()`, pembatasan `clock` saat `sessionDurationSec > 0`, penolakan event baru saat `closed`, serta `hostAction('close-soon')` untuk memicu hitung mundur `30 detik` terakhir kapan saja.
  - [ ] Sinkronkan `timeOfDay` ke `'night'` saat `liveSession.phase === 'closing' || 'closed'` agar atmosfer penutupan meriah.
- [ ] Buat modul `apps/renderer-panjat/closing.ts` & perbarui `apps/renderer-panjat/index.ts` + `style.css`:
  - [ ] **Opening Curtain (Buka Tirai)**: tirai panggung Merah-Putih terbelah ke kiri & kanan (`1,2 detik`) saat status berpindah `ready → running` (atau saat reset → mulai).
  - [ ] **Timer Live & Banner 30 Detik Terakhir**: lencana `⏱ LIVE MM:SS` / `🔔 Tutup 00:XX` + banner `🎪 ARENA TUTUP DALAM XX DETIK!` dengan progress bar.
  - [ ] **Closing Curtain (Tutup Tirai)**: pada 10 detik terakhir (`remainingSec <= 10`), tirai Merah-Putih turun halus (`0 → 1`) hingga menutup penuh 100% di `closed`, menampilkan **Plakat Penutup Panjat Pinang 3D** (Total Juara Puncak, Total Gift, dan Top 3 Hall of Fame `👑/🥈/🥉`).
- [ ] Aktifkan kembali kontrol sesi global di `apps/dashboard/index.tsx`:
  - [ ] Tampilkan **`Tutup 30d`** dan **`session-meta-card`** (Durasi, `Auto-tutup LIVE Studio (+5d)`, `Matikan LIVE Studio`, dan `Strip Koin Sesi`) untuk **kedua game** (`warung-bakso` & `panjat-pinang`), dengan `updateSessionControl` yang menyesuaikan payload `POST /api/live` sesuai `workspaceKind` aktif!
  - [ ] Pastikan Dashboard tetap **100% zero-scroll** pada `1440×900` & `1366×768` untuk kedua game.

### Fase 4 — Validasi, Pengujian & Rekaman Demo Visual
- [ ] Jalankan `npm run check` (`0` error) dan `npm run build`.
- [ ] Jalankan `npm run test:panjat`, `npm run test:core`, `node --test tests/game-switcher.test.ts tests/panjat-closing.test.ts`, lalu regresi penuh `npm test` + `npm run e2e` + `node scripts/check-ui-symmetry.mjs`.
- [ ] Audit zero-scroll Dashboard `1440×900` & `1366×768` pada kedua game (setelah switch langsung dari Dashboard).
- [ ] Rekam video demo singkat (MP4) membuktikan:
  1. 1 server global `npm start` → pindah game langsung dari Dashboard (`Warung Bakso` ↔ `Panjat Pinang`) dan layar `/game` otomatis berganti!
  2. Animasi **Buka Tirai → Klik `Tutup 30d` → Hitung Mundur 30 Detik → Tirai Merah-Putih Menutup Penuh + Plakat Hall of Fame** di Panjat Pinang 3D!

### Fase 5 — Dokumentasi & Final Commit + Push
- [ ] Audit batas `< 1.000` baris seluruh berkas yang disentuh.
- [ ] Perbarui `docs/STATUS.md` dengan bukti tes, hasil visual, dan batasan.
- [ ] Commit terpisah dan rapi (`feat(server): ...`, `feat(panjat-pinang): ...`), push ke `origin/feat/panjat-pinang-3d`, dan verifikasi `git rev-parse HEAD === git ls-remote origin`.
