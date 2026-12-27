# Plan Detail: Port TikFinity Dinamis (Multi-Instance & Multi-Game Ready)

> [!IMPORTANT]
> **Jaminan Zero-Downtime & Keamanan Loopback:**
> 1. Koneksi WebSocket TikFinity **tetap dikunci khusus loopback `ws://127.0.0.1:<tikPort>/`** (tidak pernah menerima host eksternal, mencegah SSRF). Hanya nomor port integer `1024–65535` yang dapat dikonfigurasi.
> 2. Seluruh pengembangan dan pengujian berjalan di `port: 0` terisolasi — **tidak akan menyentuh atau mematikan server LIVE yang sedang berjalan** di port `3210`.

---

## 1. Konteks, Analisis Mendalam & Rekam Jejak Sebelumnya (*Contextual Baseline*)

### Rekam Jejak Sebelumnya (`main @ a6d84eb`)
1. **Perbaikan Konfigurasi TikFinity Multi-Game (`9395644`, `v0.9.0-beta.7.7`)**: `CoreSettingsPanel` & `readCoreConfig()` kini *multi-game aware* sehingga mode `TikFinity` dapat disimpan bersih untuk `warung-bakso`, `panjat-pinang`, maupun game baru masa depan.
2. **Port Server LivePlay Dinamis (`a6d84eb`)**: `listenWithFallback()` otomatis memindahkan server LivePlay dari `3210 → 3211..3220` saat dijalankan berdampingan lewat `Start LivePlay (Admin).cmd`.

### Analisis Celah Saat Ini (Mengapa Port TikFinity Belum Dinamis)
Berdasarkan audit kode aktual:
1. **Connector (`packages/connectors/tikfinity/index.ts`)**: `createTikFinity()` hanya menerima `port = 21213` sekali saat inisialisasi dan belum punya metode `setPort(nextPort)` untuk berpindah port saat runtime tanpa membuat ulang instance.
2. **CLI & Startup (`apps/server/cli-args.ts`, `apps/server/cli.ts`)**: belum ada argumen `--tik-port=<port>` maupun variabel lingkungan `TIKFINITY_PORT`, sehingga `buildServer()` selalu mendapat `tikPort = undefined` → terkunci pada `21213`.
3. **Server & Persistensi (`apps/server/index.ts`, `POST /api/config`, `POST /api/operator`)**:
   - `POST /api/operator` belum mengirim `tikPort` aktif ke Dashboard.
   - `POST /api/config` belum menerima/memvalidasi `tikPort` untuk mengubah port TikFinity dari Dashboard.
   - **Keputusan Desain Kunci (Anti-Duplikasi per Game):** Menyimpan `tikPort` di SQLite memakai kunci terpisah `<gameId>/tikfinity-v1` (seperti pola `<gameId>/audio-v1`), **bukan** di dalam skema `Preset` masing-masing game. Dengan begitu:
     - **Tidak perlu mengubah `isPreset()` di `warung-bakso`, `panjat-pinang`, atau game masa depan** — otomatis berlaku global 100% untuk semua game!
     - `POST /api/config` menerima `{ mode, tikPort?, preset }` secara kompatibel mundur penuh (klien lama tanpa `tikPort` tetap lulus tanpa perubahan).
4. **Dashboard (`apps/dashboard/settings.tsx`, `apps/dashboard/config.ts`)**:
   - Tab **Sumber & Pengaturan Dasar** belum menyediakan kolom **Port TikFinity (`1024–65535`, bawaan `21213`)** dan badge status belum menampilkan nomor port aktif (`TikFinity :21213 Terhubung`).
5. **Catatan Realitas Operasional 2 Akun LIVE di 1 PC:**
   - Dengan fitur ini, **LivePlay 100% mampu menjalankan 2+ server secara independen**, misalnya:
     - Server 1 (`127.0.0.1:3210`, Warung Bakso) → `ws://127.0.0.1:21213/`
     - Server 2 (`127.0.0.1:3211`, Panjat Pinang) → `ws://127.0.0.1:21214/`
   - Di sisi sumber Windows, operator tinggal mengarahkan 2 sumber TikFinity/bridge (profil/sandbox terpisah atau bridge lokal) ke port `21213` dan `21214`, atau tetap memakai port `21213` yang sama bila hanya untuk 1 akun LIVE.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (< 1.000) | Estimasi Dampak | Status Kepatuhan |
|---|---:|---:|---:|---|
| `packages/connectors/tikfinity/index.ts` | 124 | 876 | +18 | Aman (~142) |
| `apps/server/cli-args.ts` | 217 | 783 | +28 | Aman (~245) |
| `apps/server/cli.ts` | 184 | 816 | +8 | Aman (~192) |
| `apps/server/index.ts` | 561 | 439 | +35 | Aman (~596) |
| `apps/server/monitor.ts` | 139 | 861 | +8 | Aman (~147) |
| `apps/dashboard/config.ts` | 117 | 883 | +18 | Aman (~135) |
| `apps/dashboard/settings.tsx` | 377 | 623 | +25 | Aman (~402) |
| `tests/tikfinity.test.ts` | 302 | 698 | +95 | Aman (~397) |
| `tests/cli-args.test.ts` | 163 | 837 | +35 | Aman (~198) |

> Seluruh berkas tetap jauh di bawah ambang 850 baris (terbesar `apps/server/index.ts` di ~596 baris). Nol risiko melewati batas 1.000 baris.

---

## 3. Arsitektur & Diagram Alur

### A. Urutan Prioritas Resolusi `tikPort` & Alur Rebind Dinamis

```mermaid
flowchart TD
  CLI["CLI: --tik-port=21214"] -->|"Prioritas 1"| Res["resolveInitialTikPort()"]
  ENV["Env: TIKFINITY_PORT=21214"] -->|"Prioritas 2"| Res
  DB["SQLite: <gameId>/tikfinity-v1"] -->|"Prioritas 3"| Res
  DEF["Default: 21213"] -->|"Fallback"| Res
  Res --> Bridge["createTikFinity(port, setPort, getPort)"]

  UI["Dashboard: Input Port TikFinity (1024-65535)"] -->|"POST /api/config { mode, tikPort, preset }"| Valid["Validasi Port Integer 1024-65535"]
  Valid -->|"Simpan <gameId>/tikfinity-v1"| DB
  Valid -->|"bridge.setPort(tikPort)"| Bridge
  Bridge -->|"ws://127.0.0.1:<tikPort>/"| Src["TikFinity / Local Bridge"]
```

### B. Skenario 2 Server Independen Berdampingan di 1 PC

```mermaid
flowchart LR
  S1["LivePlay #1 (:3210 · Warung Bakso)"] -->|"ws://127.0.0.1:21213/"| T1["Sumber TikFinity #1 (:21213 · Akun A)"]
  S2["LivePlay #2 (:3211 · Panjat Pinang)"] -->|"ws://127.0.0.1:21214/"| T2["Sumber TikFinity #2 (:21214 · Akun B)"]
  S1 -->|"Tunnel URL #1"| OBS1["LIVE Studio / OBS #1"]
  S2 -->|"Tunnel URL #2"| OBS2["LIVE Studio / OBS #2"]
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 0: Persiapan Branch Bersih dari `origin/main`
- [ ] Jalankan `git fetch origin` lalu buat branch baru langsung dari `origin/main` terbaru:
  - `git checkout -b feat/tikfinity-dynamic-port origin/main`
  - Verifikasi `git rev-parse HEAD === git rev-parse origin/main`.

### Fase 1: Auto-SRS & Spesifikasi Kontrak Port TikFinity Dinamis
- [ ] Perbarui `docs/SRS.md` untuk mendokumentasikan:
  - Flag CLI `--tik-port=<port>` & env `TIKFINITY_PORT` (valid `1024–65535`, default `21213`).
  - Field opsional `tikPort` pada `POST /api/config` & respons `POST /api/operator`, tersimpan di SQLite pada kunci `<gameId>/tikfinity-v1`.
  - Jaminan keamanan *loopback-only* (`127.0.0.1`).
- [ ] Auto-commit pembaruan SRS (`docs(srs): tambah spesifikasi port tikfinity dinamis`).

### Fase 2: TDD Pre-Flight (Tulis Tes Gagal / RED Dulu — 100% Port 0 Terisolasi)
- [ ] Tambahkan tes di `tests/cli-args.test.ts`:
  - `parseCliArgs` menerima `--tik-port=21214` dan menolak port tidak valid (`--tik-port=80`, `--tik-port=99999`, `--tik-port=abc`).
  - `resolveTikFinityPort()` mengikuti prioritas CLI > env `TIKFINITY_PORT` > fallback `21213`.
- [ ] Tambahkan tes di `tests/tikfinity.test.ts`:
  - `createTikFinity` mendukung `setPort(nextPort)` dan `getPort()` — memutus koneksi port lama lalu otomatis menyambung ke mock WebSocket port baru!
  - `buildServer` + `POST /api/config` dengan `{ mode: 'tikfinity', tikPort: portB, preset }`:
    1. Menolak `tikPort` tidak valid (`80`, `-1`, `70000`, `'21214'`) dengan `HTTP 400`.
    2. Menerima `tikPort: portB`, langsung menyambung ke Mock TikFinity #2 (`portB`), dan menerima event `chat` dari Mock #2 (bukan Mock #1)!
    3. Menyimpan `tikPort` ke SQLite `<gameId>/tikfinity-v1` sehingga tetap persisten saat `loadActiveGame` / ganti game.
    4. Tetap kompatibel mundur bila `tikPort` tidak dikirim di `POST /api/config`.
  - `readCoreConfig()` di `apps/dashboard/config.ts` mem-parse `tikPort` untuk `warung-bakso` maupun `panjat-pinang` tanpa mengotori `preset`.
- [ ] Jalankan `node --test tests/cli-args.test.ts tests/tikfinity.test.ts` untuk mengamati kegagalan **RED**.

### Fase 3: Implementasi (Connector, Server, CLI, Monitor & Dashboard)
- [ ] **`packages/connectors/tikfinity/index.ts`**:
  - Ubah `port` internal menjadi `let currentPort = port`.
  - Tambah `getPort(): number` dan `setPort(nextPort: number): void` (validasi integer `1..65535`; jika berbeda dan sedang `active`, lakukan `stop()` lalu `start()`).
- [ ] **`apps/server/cli-args.ts`**:
  - Tambah `tikPort?: number` ke `CliOptions` + parser `--tik-port=<1024..65535>` (dan `--tikfinity-port=<port>` sebagai alias ramah).
  - Tambah helper `isValidTikFinityPort(n: unknown): n is number` (`Number.isInteger(n) && n >= 1024 && n <= 65535`) dan `resolveTikFinityPort(cliPort?, envRaw?, fallback = 21213)`.
- [ ] **`apps/server/cli.ts`**:
  - Teruskan `tikPort` dari CLI/env (jika diset eksplisit) ke `buildServer({ ..., tikPort })`.
  - Cetak info port TikFinity di startup jika menggunakan port non-default (`[TikFinity] Port kustom aktif: 21214`).
- [ ] **`apps/server/monitor.ts`**:
  - Terima info port opsional saat melaporkan status koneksi (`[TikFinity :21214] terhubung`) agar operator langsung melihat port aktif di terminal.
- [ ] **`apps/server/index.ts`**:
  - Simpan & muat `tikPort` per game di SQLite pada kunci `${entry.gameId}/tikfinity-v1` (jika `tikPort` tidak dipaksa eksplisit lewat opsi `ServerOptions.tikPort`).
  - Ekspos `tikPort: currentTikPort` di respons `POST /api/operator`.
  - Terima `tikPort?: unknown` opsional di `POST /api/config`:
    - Jika `next.tikPort !== undefined`: validasi integer `1024..65535` (jika tidak valid → `400 invalid`), simpan ke `${entry.gameId}/tikfinity-v1`, update `currentTikPort`, dan panggil `bridge.setPort(currentTikPort)`.
  - Saat `loadActiveGame()` (pindah game), muat `tikPort` milik game tujuan (kecuali jika `tikPort` eksplisit diset via CLI/env) dan sinkronkan `bridge.setPort(...)`.
- [ ] **`apps/dashboard/config.ts` & `apps/dashboard/settings.tsx`**:
  - Tambahkan `tikPort?: number` ke `CoreConfiguration` & `Operator`.
  - Di `readCoreConfig()`: baca input `tikPort` (`1024–65535`, fallback `21213`) dan kembalikan di level teratas `{ mode, tikPort, preset }` (bukan di dalam `preset`!).
  - Di `CoreSettingsPanel`:
    - Tampilkan input **Port WebSocket TikFinity (`1024–65535`)** (default `operator.tikPort ?? 21213`).
    - Tampilkan port aktif pada badge koneksi (mis. `TikFinity :21213 Terhubung` / `TikFinity :21214 Menyambungkan…`) serta teks penjelasan `ws://127.0.0.1:<tikPort>/`.
    - Di `useOperator.apply()`: kirim `tikPort` ke `POST /api/config` dan update state `operator.tikPort`.

### Fase 4: Validasi & Pengujian Menyeluruh (Port Terisolasi — Zero-Downtime LIVE)
- [ ] Jalankan tes target `node --test tests/cli-args.test.ts tests/tikfinity.test.ts` → wajib **100% HIJAU**.
- [ ] Jalankan validasi penuh:
  - `npm run check` (`tsc --noEmit`)
  - `npm run build`
  - `npm test` (seluruh 315+ unit test)
  - `npm run e2e` (`scripts/browser.mjs`)
  - `node scripts/check-ui-symmetry.mjs`
- [ ] Pastikan server LIVE yang berjalan di `3210` tidak terganggu sedikit pun.

### Fase 5: Dokumentasi, Commit, Push, Merge `main` & Build Rilis
- [ ] Naikkan versi `package.json` → `0.9.0-beta.7.8` dan perbarui `docs/STATUS.md`.
- [ ] Commit & push ke `feat/tikfinity-dynamic-port`, verifikasi SHA.
- [ ] Merge *fast-forward* aman ke `main`, push `origin/main` + verifikasi SHA, bersihkan branch sementara.
- [ ] *(Opsional setelah konfirmasi)* Jalankan `/build-release-folder` untuk membuat folder rilis baru `v0.9.0-beta.7.8`.
