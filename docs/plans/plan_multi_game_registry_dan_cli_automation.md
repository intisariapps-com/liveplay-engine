# Rencana Kerja (Plan 2): Fondasi Multi-Game Registry (`gameId`) & Otomasi CLI (`startGame`, `open`, `record:eval`)

> [!NOTE]
> Dokumen ini **dipisahkan secara modular** dari [plan_dashboard_suara_rekam_dan_simulator_acak.md](plan_dashboard_suara_rekam_dan_simulator_acak.md) (**Plan 1: UI Dashboard, Suara Pratinjau & Simulator Acak**). Kedua rencana memiliki batas berkas yang jelas dan dapat dieksekusi secara berurutan tanpa saling merusak kontrak.

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya

### Rekam Jejak (*Contextual Baseline*)
- Basis kode berada di `main` @ `9c734ed` (**146/146 unit test + Playwright Chromium E2E lulus**).
- `packages/game-sdk/index.ts` dan `packages/core/index.ts` sejak awal sudah dirancang generik dengan `GameDefinition<T> { gameId, create }` serta menyertakan `gameId` pada setiap `SessionSnapshot` WebSocket, dan tabel SQLite `presets` sudah menyimpan konfigurasi dengan kunci `<gameId>/v1` (`'warung-bakso/v1'`).
- Plan 1 ([plan_dashboard_suara_rekam_dan_simulator_acak.md](plan_dashboard_suara_rekam_dan_simulator_acak.md)) menangani pengalaman di dalam browser Dashboard (`🎲 Simulator Acak`, `🔊 Suara Pratinjau`, dan `⏺ Rekam Evaluasi AI` dari UI).

### Analisis Akar Masalah (RCA — Fondasi Multi-Game & CLI)
1. **`RCA-1` · Hardcode `'warung-bakso'` di Server & Judul Dashboard (`apps/server/index.ts` & `apps/dashboard/index.tsx`)**:
   - `apps/server/index.ts` mengimpor `restaurant`, `defaults`, `isPreset`, dan `isLiveRules` milik `games/warung-bakso` secara langsung serta mengunci kunci SQLite ke `'warung-bakso/v1'`. Belum ada registri katalog terpusat (`games/registry.ts`) yang memetakan `gameId` ke definisi plugin, judul tampilan, validator preset, dan ruang simpan per-game.
2. **`RCA-2` · CLI `apps/server/cli.ts` Hanya Mengenali Flag Tunggal `--tunnel` (`apps/server/cli.ts` & `package.json`)**:
   - Menjalankan `npm run start:tunnel` selalu membiarkan sesi tertahan di status `ready`, tidak membuka Dashboard otomatis, tidak menyalin URL tunnel ke clipboard, dan belum memiliki kata kunci cepat seperti `startGame` (`--autostart`), `open` (`--open`), `copy` (`--copy`), `tikfinity` (`--mode=tikfinity`), maupun pemilihan `--game=<gameId>`.
   - Terminal interaktif (`terminal.ts`) baru memiliki perintah `link`, `status`, `tunnel`, `bersih`, `bantuan` — belum menyediakan perintah cepat `mulai`, `jeda`, `lanjut`, dan `reset` dari terminal.
3. **`RCA-3` · Belum Ada Skrip CLI Headless Video Recorder per-`gameId` (`npm run record:eval`)**:
   - Karena Node.js server hanya menghitung state simulasi sedangkan visual 3D WebGL + DOM HUD dirender oleh GPU browser, perekaman satu perintah dari terminal membutuhkan skrip khusus berbasis Playwright Chromium (`scripts/record-eval.mjs`) yang menyalakan server lokal untuk `gameId` sasaran, menjalankan skenario penonton bervariasi, dan merekam piksel `9:16` ke `recordings/<gameId>/latest-eval.webm` tanpa popup izin browser.

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

Seluruh berkas target dan modul baru berada sangat jauh di bawah batas mutlak **1.000 baris per berkas**:

| Berkas Target | Status | Baris Saat Ini | Kuota Sisa (< 1.000) | Estimasi Dampak | Estimasi Akhir |
|---|---|---:|---:|---:|---:|
| `games/registry.ts` | **Berkas Baru** | 0 | 1.000 | `+62` baris | ~62 baris |
| `apps/server/cli-args.ts` | **Berkas Baru** | 0 | 1.000 | `+85` baris | ~85 baris |
| `apps/server/cli.ts` | Modifikasi | 81 | 919 | `+44` baris | ~125 baris |
| `apps/server/terminal.ts` | Modifikasi | 32 | 968 | `+12` baris | ~44 baris |
| `apps/server/index.ts` | Modifikasi | 256 | 744 | `+30` baris | ~286 baris |
| `scripts/record-eval.mjs` | **Berkas Baru** | 0 | 1.000 | `+115` baris | ~115 baris |
| `package.json` | Modifikasi | 39 | 961 | `+4` baris | 43 baris |
| `packaging/stage.ts` | Modifikasi | 28 | 972 | `+2` baris | 30 baris |
| `tests/cli-args.test.ts` | **Berkas Baru** | 0 | 1.000 | `+95` baris | ~95 baris |
| `tests/registry.test.ts` | **Berkas Baru** | 0 | 1.000 | `+65` baris | ~65 baris |
| `tests/server.test.ts` | Modifikasi | 127 | 873 | `+35` baris | ~162 baris |
| `tests/terminal.test.ts` | Modifikasi | 27 | 973 | `+15` baris | ~42 baris |

---

## 3. Arsitektur & Diagram Alur Sistem

```mermaid
flowchart TD
    CLI["CLI: npm run start:tunnel [gameId] [startGame] [open] [copy] [tikfinity]"] --> PARSER["apps/server/cli-args.ts (Parser Argumen & Validasi)"]
    PARSER --> REG["games/registry.ts (Katalog Multi-Game berbasis gameId)"]
    REG -->|"Default: warung-bakso"| SRV["buildServer({ gameId, initialMode, autoStart })"]

    SRV --> DB["SQLite presets: '<gameId>/v1' & '<gameId>/audio-v1'"]
    SRV --> OVERLAY["Overlay Route: /game & /game/:gameId"]
    SRV --> OP["POST /api/operator -> { gameId, gameTitle, games: [...] }"]

    PARSER -->|"startGame / --autostart"| AUTO_RUN["Otomatis transisi sesi: ready -> running"]
    PARSER -->|"open / --open (Hanya TTY)"| BROWSER["Buka Dashboard Pribadi di Browser Default OS"]
    PARSER -->|"--tunnel + copy"| TUNNEL["Cloudflare Tunnel -> Auto-Copy URL /game ke Clipboard"]

    EVAL_CLI["CLI: npm run record:eval [gameId]"] --> PW["scripts/record-eval.mjs (Playwright 9:16 Video Recorder)"]
    PW -->|"Simulasi pesanan & event otomatis 15 dtk"| OUT["recordings/<gameId>/latest-eval.webm (Siap Dibaca AI)"]
```

### Rincian Desain Teknis
1. **Fondasi `Game Registry` (`games/registry.ts`)**:
   - Mendefinisikan kontrak `RegisteredGame`:
     - `gameId`: slug unik (`^[a-z0-9-]+$`, mis. `'warung-bakso'`).
     - `title`: nama tampilan (`'Warung Bakso Nusantara'`).
     - `defaultPreset`, `isPreset(v)`, `isLiveRules(v)`, dan factory `create(preset, explain, mix)`.
   - `DEFAULT_GAME_ID = 'warung-bakso'`, `getGame(gameId)`, dan `listGames()` (`[{ gameId, title }]`).
   - `buildServer` membaca definisi dari `getGame(options.gameId ?? DEFAULT_GAME_ID)`, memakai kunci SQLite `${entry.gameId}/v1` & `${entry.gameId}/audio-v1` (100% kompatibel mundur dengan data `'warung-bakso/v1'` yang sudah ada!), melayani `/game` serta alias `/game/:gameId`, dan menyertakan `gameId`, `gameTitle`, serta `games` pada respons `POST /api/operator`.
2. **Parser Argumen CLI Ramah Operator (`apps/server/cli-args.ts` & `cli.ts`)**:
   - Mendukung baik flag standar (`--tunnel`, `--autostart`, `--open`, `--copy`, `--mode=tikfinity`, `--game=warung-bakso`) maupun **kata kunci langsung tanpa `--`** agar praktis diketik lewat `npm run`:
     - `npm run start:tunnel startGame` → tunnel aktif + sesi langsung `running`.
     - `npm run start:tunnel startGame open copy` → tunnel aktif + sesi `running` + Dashboard terbuka otomatis di browser + URL tunnel `/game` disalin otomatis ke clipboard Windows (`clip.exe`).
     - `npm run start:tunnel warung-bakso tikfinity startGame` → pilih `gameId` + sumber `tikfinity` + langsung mulai.
   - **Kepatuhan Keamanan `AGENTS.md`**:
     - Tanpa argumen `tikfinity` / `--mode=tikfinity`, sumber bawaan **selalu tetap `simulator`**.
     - Auto-open browser (`--open` / `open`) **hanya** berjalan bila terminal interaktif (`stdin.isTTY && stdout.isTTY`) dan menggunakan pemanggilan argumen aman tanpa membocorkan token ke file log.
     - Jika `gameId` tidak dikenal, CLI menolak dengan pesan jelas beserta daftar `gameId` yang tersedia.
   - Menambahkan perintah terminal interaktif: `mulai`, `jeda`, `lanjut`, `reset` di samping `link`, `status`, `tunnel`, `bersih`, `bantuan`.
3. **CLI Headless Evaluator (`scripts/record-eval.mjs` & `npm run record:eval`)**:
   - Dapat dipanggil dengan `npm run record:eval` (default `warung-bakso`, 15 detik) atau `npm run record:eval warung-bakso --duration=20`.
   - Menjalankan server lokal sementara di port acak (`127.0.0.1:0`), membuka Playwright Chromium konteks `540 × 960` (`deviceScaleFactor: 1`, rasio `9:16`) dengan `recordVideo`, menyalakan sesi, mengirim rangkaian interaksi penonton acak (pesanan reguler/pedas/jumbo, Like, Follow, Gift), lalu menutup konteks dan menyalin hasil rekaman ke `recordings/<gameId>/latest-eval.webm` (diabaikan `.gitignore`).

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Pembaruan Panduan AI (`AGENTS.md`), Spesifikasi SRS & Dokumentasi Lokal
- [x] Tambahkan panduan `games/registry.ts` (`gameId`), argumen otomasi CLI (`startGame`, `open`, `copy`, `tikfinity`, `--game`), perintah terminal interaktif (`mulai`, `jeda`, `lanjut`, `reset`), serta `npm run record:eval` ke **`AGENTS.md`** agar seluruh model AI langsung memahami cara memakainya.
- [x] Perbarui `docs/SRS.md`, `docs/LOCAL.md`, dan `README.md` untuk menyelaraskan kontrak `Game Registry` (`gameId`) dan otomasi CLI.
- [x] Tambahkan `recordings/` ke `.gitignore`.
- [x] Commit otomatis pembaruan dokumen (`"docs(srs,agents): panduan multi-game registry, otomasi CLI dan rekaman evaluasi AI"`) serta push ke `origin/main`.

### Fase 2: TDD Pre-Flight (Penulisan Unit Test Gagal / *RED*)
- [x] Buat `tests/registry.test.ts` untuk memverifikasi `DEFAULT_GAME_ID`, `getGame('warung-bakso')`, `listGames()`, isolasi kunci SQLite `<gameId>/v1`, dan penolakan `gameId` asing.
- [x] Buat `tests/cli-args.test.ts` untuk menguji kombinasi argumen CLI (`--tunnel`, `startGame`, `open`, `copy`, `tikfinity`, `--game=warung-bakso`, nama `gameId` posisional, dan error argumen tidak valid).
- [x] Tambahkan tes di `tests/server.test.ts` & `tests/terminal.test.ts` untuk opsi `buildServer({ gameId, initialMode, autoStart })`, alias route `/game/warung-bakso`, field `{ gameId, gameTitle, games }` pada `/api/operator`, dekorator kontrol sesi CLI (`mulai`/`jeda`/`lanjut`/`reset`), serta cek `packaging/stage.ts` di `tests/packaging.test.ts`.
- [x] Jalankan unit test baru dan verifikasi kegagalan awal (*TDD RED*).

### Fase 3: Implementasi Kode Runtime (*GREEN*)
- [x] Buat `games/registry.ts` dan daftarkan `'warung-bakso'` sebagai entri katalog pertama yang utuh.
- [x] Buat `apps/server/cli-args.ts` (parser argumen CLI + helper *safe open browser* & clipboard Windows opsional).
- [x] Perbarui `apps/server/index.ts` untuk memakai `games/registry.ts`, mendukung `gameId`, `initialMode`, `autoStart`, dekorator kontrol sesi terminal, serta route `/game/:gameId`.
- [x] Perbarui `apps/server/terminal.ts` dan `apps/server/cli.ts` untuk mengintegrasikan flag CLI serta perintah interaktif `mulai`, `jeda`, `lanjut`, `reset`.
- [x] Tambahkan `'games/registry.ts'` dan `'apps/server/cli-args.ts'` ke `packaging/stage.ts`.
- [x] Buat `scripts/record-eval.mjs` dan tambahkan script `"start:live"`, `"record:eval"` pada `package.json`.

### Fase 4: Validasi, Build, Smoke Test Paket & E2E
- [x] Jalankan `node --test tests/registry.test.ts tests/cli-args.test.ts tests/server.test.ts tests/terminal.test.ts tests/packaging.test.ts` hingga 100% lulus (*GREEN*).
- [x] Jalankan `corepack pnpm check`, `corepack pnpm test`, `corepack pnpm build`, `node scripts/check-sound.mjs`, dan `node scripts/browser.mjs`.
- [x] Uji jalankan `npm run record:eval` dan pastikan `recordings/warung-bakso/latest-eval.webm` terbentuk bersih tanpa mengotori `git status`.
- [x] Verifikasi seluruh berkas tetap jauh di bawah batas 1.000 baris.

### Fase 5: Pembaruan Status, Commit Akhir & Push Terverifikasi
- [x] Perbarui `docs/STATUS.md` dan tandai checklist selesai pada `docs/plans/plan_multi_game_registry_dan_cli_automation.md`.
- [x] Tinjau `git diff --check` dan `git status -sb`.
- [x] Commit perubahan, push ke `origin/main` (dan sinkronkan `origin/antigravity`), serta verifikasi `git rev-parse HEAD` cocok dengan `git ls-remote origin refs/heads/main`.
