# Plan Detail: Perbaikan Koneksi TikFinity, Konfigurasi Multi-Game & Trigger Chat Panjat Pinang 3D (Zero-Downtime Terhadap LIVE Warung Bakso)

> [!IMPORTANT]
> **Jaminan Zero-Downtime LIVE Berjalan:** Seluruh proses pengembangan, unit test (`npm test`), dan pengujian Playwright (`npm run e2e`, `check-ui-symmetry.mjs`) **100% menggunakan port acak terisolasi (`port: 0`) dan folder repo terpisah**. Proses LivePlay Warung Bakso yang sedang LIVE dari folder rilis `releases/LivePlay-v0.9.0-beta.7.6__wb-v4.1.1_pp-v3.1.1__20261227-1530` (PID `14344`, port `3210`) maupun TikFinity (PID `4100`, port `21213`) **TIDAK AKAN disentuh, dimatikan, atau diganggu sedikit pun.**

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline*)

### Rekam Jejak Sebelumnya (Tergabung di `main @ eb6e9fb`)
1. **`S19` (Evaluasi LIVE Warung Bakso)**: Smart chat parser Unicode (`bakso 10`, `bakdo`, `jumbo`, `mercon`), TTS koki lebih tenang (`42 dtk`), rekam gift anonim, dan launcher `Start LivePlay (Admin).cmd`.
2. **`S19.5` (End LIVE Resmi TikTok LIVE Studio)**: Integrasi protokol Stream Deck Socket.IO (`ws://127.0.0.1:<port>/socket.io/`) yang sudah lulus UAT nyata pada port `28189`.
3. **Panjat Pinang `v3.1.1`**: Handover instan menggantikan bot demo (`Warga17an`), penguatan dorongan `NAIK` (`+0.65m`), `LICIN` (`-0.45m`, `+5%` oli), banner `lastChatCue`, dan SFX/partikel instan.
4. **Evaluasi Global Semua Game (`v0.9.0-beta.7.6`)**: Pencatatan anonim lintas game (`COMMENT`, `GIFT`, `LIKE`, `FOLLOW`, `SHARE`, `JOIN`) ke `logs/chat-eval-<gameId>.jsonl` + helper global `normalizeViewerText()` di `packages/game-sdk/index.ts`.

### Temuan Akar Masalah (RCA) — Mengapa `PINANG` / `NAIK` Tidak Ter-Trigger via TikFinity
Investigasi langsung membandingkan alur `warung-bakso` vs `panjat-pinang` membuktikan:

1. **Akar Masalah #1 (FATAL — Dashboard Menolak Simpan Mode `TikFinity` pada Panjat Pinang):**
   - Di level backend (`apps/server/index.ts`), socket TikFinity (`ws://127.0.0.1:21213/`) sebenarnya **sudah global** untuk semua game.
   - Namun di Dashboard, `CoreSettingsPanel` (`apps/dashboard/settings.tsx`), `readConfig()` (`apps/dashboard/config.ts`), dan `useOperator.apply()` masih **hardcode skema Warung Bakso** (`limit`, `npc`, `queueS08`):
     - Input `<input name="limit" required>` kosong (`undefined`) pada Panjat Pinang → form mentok validasi browser.
     - Kalaupun diisi angka, `useOperator.apply()` tetap menyuntikkan key asing `limit`, `npc: false`, `queueS08: false` ke `POST /api/config`.
     - Server memvalidasi via `isPanjatPreset()` (`games/panjat-pinang/preset.ts`) (`keys.every(k => presetKeys.has(k))`) → **mengembalikan `false` → `HTTP 400 ("Pengaturan ditolak")`**!
     - Akibatnya `mode` tertahan di `'simulator'`, `bridge.start()` tidak pernah berjalan, dan seluruh chat penonton dari TikFinity tidak pernah masuk (dibuktikan `releases/...1530/logs/` masih kosong padahal TikFinity aktif di port `21213`).
2. **Akar Masalah #2 (State Form & Transisi `POST /api/game/switch`):**
   - `CoreSettingsPanel` memakai `useState(operator.mode)` tanpa `key={operator.gameId}` dan tanpa sinkronisasi ulang saat `operator.mode` berubah → tampilan dropdown Sumber tidak selalu sinkron setelah ganti game.
   - Setelah `POST /api/game/switch`, status sesi selalu kembali ke `ready` (harus ditekan **Mulai**), sementara layar overlay `/game` yang terbuka di OBS/LIVE Studio masih memuat bundle JS game sebelumnya hingga di-refresh manual.
3. **Akar Masalah #3 (Toleransi Typo & Observabilitas Koneksi TikFinity):**
   - Penonton sering mengetik typo cepat seperti `pinag`, `pinnag`, `pijang`, `naek`, `nayk`, `licn` yang belum seluruhnya tercakup di `games/panjat-pinang/phrases.ts`.
   - Di `apps/server/index.ts`, saat `POST /api/config` gagal karena validasi preset, pesan error hanya `{ result: 'invalid' }` tanpa log diagnostik non-PII bagi operator; pergantian sumber `simulator ↔ tikfinity` wajib dijamin tidak pernah terblokir oleh field spesifik game lain.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (< 1.000) | Estimasi Dampak | Status Kepatuhan |
|---|---:|---:|---:|---|
| `apps/dashboard/config.ts` | 73 | 927 | +35 | Aman (~108) |
| `apps/dashboard/settings.tsx` | 348 | 652 | +30 / -10 | Aman (~368) |
| `apps/dashboard/index.tsx` | 667 | 333 | +8 / -2 | Aman (~673) |
| `apps/server/index.ts` | 559 | 441 | +20 | Aman (~579) |
| `games/panjat-pinang/phrases.ts` | 121 | 879 | +4 / -2 | Aman (~123) |
| `packages/client/index.ts` | 83 | 917 | +6 | Aman (~89) |
| `packages/client/panjat-pinang.ts` | 130 | 870 | +6 | Aman (~136) |
| `tests/tikfinity.test.ts` | 143 | 857 | +90 | Aman (~233) |
| `tests/panjat-chat-bot.test.ts` | 99 | 901 | +20 | Aman (~119) |

> Seluruh berkas tetap jauh di bawah ambang 850 baris (terbesar `apps/dashboard/index.tsx` di ~673 baris). Tidak ada risiko melampaui batas 1.000 baris.

---

## 3. Arsitektur & Diagram Alur Solusi

### A. Alur Konfigurasi Multi-Game & Koneksi TikFinity (Baru — Global & Aman untuk Semua Game)

```mermaid
flowchart LR
  UI["CoreSettingsPanel (key=gameId)"] -->|"readCoreConfig(gameId, formData)"| Merge["useOperator.apply()"]
  Merge -->|"Warung Bakso: preset Warung + limit/npc/queueS08"| API["POST /api/config"]
  Merge -->|"Panjat Pinang / Game Lain: preset asli + quality/blocked/giftId"| API
  API -->|"Validasi entry.isPreset(preset)"| Bridge["createTikFinity (ws://127.0.0.1:21213)"]
  Bridge -->|"mode === tikfinity"| Dispatch["dispatch(event, sessionId)"]
  Dispatch -->|"COMMENT / GIFT / LIKE / FOLLOW / SHARE"| Game["Active GamePlugin (warung-bakso / panjat-pinang / future)"]
  Dispatch -->|"Anonim otomatis"| Eval["logs/chat-eval-<gameId>.jsonl"]
  Game -->|"Snapshot WS (/ws)"| Overlay["Overlay /game (Auto-reload bila gameId berubah)"]
```

### B. Alur Proteksi Zero-Downtime Terhadap LIVE Warung Bakso

```mermaid
sequenceDiagram
  participant Live as "Server LIVE Warung Bakso (PID 14344, Port 3210)"
  participant Repo as "Repo d:/liveplay-engine (Branch fix/...)"
  participant Test as "Node Test + Mock TikFinity (Port 0 Acak)"

  Note over Live: Tetap berjalan normal tanpa gangguan!
  Repo->>Test: Jalankan TDD & E2E pada 127.0.0.1:0 (ephemeral)
  Test-->>Repo: Verifikasi 100% lulus (POST /api/config + Mock WS TikFinity -> Panjat Pinang)
  Repo->>Repo: Commit, Push & Merge ke main
  Note over Live: Tidak ada restart/kill proses PID 14344!
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 0: Isolasi Branch & Keamanan LIVE Berjalan
- [ ] Verifikasi proses LIVE Warung Bakso (`127.0.0.1:3210`) tetap berjalan dan tidak disentuh sama sekali.
- [ ] Jalankan `git fetch origin` dan buat branch baru langsung dari `origin/main` terbaru:
  - `git checkout -b fix/panjat-tikfinity-config-connect origin/main`
  - Verifikasi `git rev-parse HEAD === git rev-parse origin/main`.

### Fase 1: Auto-SRS & Spesifikasi Kontrak Multi-Game Config
- [ ] Perbarui `docs/SRS.md` & `docs/SRS-PANJAT-PINANG.md` untuk menetapkan kontrak global `CoreSettingsPanel` / `POST /api/config` lintas game (`mode`, `quality`, `blocked`, `giftId` selalu didukung tanpa menyuntikkan field spesifik Warung Bakso ke game lain) dan auto-reload overlay `/game` saat `snapshot.gameId` berubah.
- [ ] Auto-commit pembaruan SRS ke branch kerja (`docs(srs): perbarui kontrak config tikfinity multi-game & typo panjat pinang`).

### Fase 2: TDD Pre-Flight (Tulis Tes Gagal / RED Dulu — Port 0 Terisolasi)
- [ ] Tambahkan tes di `tests/tikfinity.test.ts`:
  - Uji `readCoreConfig(formData, 'panjat-pinang', panjatDefaults)` menghasilkan payload `{ mode: 'tikfinity', preset }` **tanpa** key `limit`, `npc`, `queueS08` dan lulus `isPanjatPreset()`.
  - Uji integrasi end-to-end **Mock TikFinity WS (`port: 0`) → `buildServer({ gameId: 'panjat-pinang', clock: false })` (`port: 0`)**:
    1. Panggil `POST /api/config` untuk mengubah `mode: 'simulator'` → `mode: 'tikfinity'` menggunakan payload hasil `readCoreConfig(...)` → wajib `200 accepted` dan `operator.mode === 'tikfinity'`, `operator.connection === 'connected'`.
    2. Panggil `POST /api/session/start` → kirim frame TikFinity nyata (`event: 'chat'`, `comment: 'pinag'`, `'pinang'`, `'naik'`, `'licin'`, ditambah `event: 'like'`, `event: 'follow'`, `event: 'gift'`) lewat Mock WebSocket TikFinity.
    3. Verifikasi `panjat-pinang` memproses semuanya (`climber` berubah ke user nyata, `heightM` bertambah, `lastChatCue` muncul, dan `logs/chat-eval-panjat-pinang.jsonl` mencatat seluruh event secara anonim!).
  - Uji `POST /api/game/switch` dari `warung-bakso` (`mode: 'tikfinity'`) ke `panjat-pinang` → pastikan koneksi TikFinity tetap aktif/tersambung ulang dan setelah `POST /api/session/start` event chat TikFinity langsung masuk ke Panjat Pinang.
- [ ] Tambahkan tes typo `pinag`, `pinnag`, `pijang`, `nayk`, `licn` di `tests/panjat-chat-bot.test.ts`.
- [ ] Jalankan `node --test tests/tikfinity.test.ts tests/panjat-chat-bot.test.ts` untuk mengamati kegagalan **RED** sebelum mengubah kode produksi.

### Fase 3: Implementasi Perbaikan (Dashboard, Backend, Panjat Pinang & Overlay)
- [ ] **`apps/dashboard/config.ts`**:
  - Ubah tipe `Configuration` agar mendukung preset generik multi-game (`Record<string, unknown>`) sambil mempertahankan kompatibilitas mundur `readConfig()` untuk Warung Bakso.
  - Tambahkan `readCoreConfig(data: FormData, gameId: string, currentPreset: Record<string, unknown>)`:
    - Jika `gameId === 'warung-bakso'`: perilaku identik penuh dengan `readConfig()`.
    - Jika `gameId !== 'warung-bakso'` (termasuk `panjat-pinang` dan game baru lainnya): ambil hanya field umum (`mode`, `quality`, `blocked`, `giftId`) dan gabungkan ke `currentPreset` asli **tanpa pernah menyuntikkan** `limit`, `npc`, atau `queueS08`!
- [ ] **`apps/dashboard/settings.tsx`**:
  - Perbaiki `useOperator.apply()` agar tidak lagi memaksa menyuntikkan `npc: Boolean(...)`, `queueS08: Boolean(...)`, `tts: Boolean(...)` ke game selain `warung-bakso`.
  - Perbaiki `CoreSettingsPanel`:
    - Sinkronkan `draft` dengan `operator.mode` lewat `useEffect`.
    - Hanya render field `Batas pelanggan (limit)` dan hidden input `cooldown/npc/tts/queueS08` saat `operator.gameId === 'warung-bakso'`.
    - Gunakan `readCoreConfig(new FormData(e.currentTarget), operator.gameId ?? 'warung-bakso', operator.preset)`.
    - Tambahkan indikator status koneksi TikFinity langsung di panel (`Terhubung` / `Menyambungkan` / `Mencoba ulang` / `Berhenti`).
- [ ] **`apps/dashboard/index.tsx`**:
  - Tambahkan `key={activeServerGameId}` pada `<CoreSettingsPanel>` agar form 100% segar tiap kali pindah game.
- [ ] **`apps/server/index.ts`**:
  - Pada `POST /api/config`: tetap validasi ketat `entry.isPreset(next.preset)`, dan tambahkan `report?.('[Config] Pengaturan ditolak untuk ' + entry.gameId)` jika ditolak.
  - Pada `POST /api/game/switch`: pertahankan log informatif status koneksi TikFinity (`[Game] Beralih ke ... — klik Mulai untuk menerima interaksi`).
- [ ] **`games/panjat-pinang/phrases.ts`**:
  - Perluas `parsePanjatChatCommand()` agar menangkap typo cepat penonton: `pinag`, `pinnag`, `pijang`, `naek`, `nayk`, `licn`.
- [ ] **`packages/client/index.ts` & `packages/client/panjat-pinang.ts`**:
  - Jika overlay `/game` menerima snapshot dengan `next.gameId` yang berbeda dari bundle halaman yang sedang terbuka (khusus jalur `/game`, bukan `/dashboard`), panggil `location.reload()` agar OBS/LIVE Studio langsung memuat tampilan game baru tanpa refresh manual.

### Fase 4: Validasi & Pengujian Menyeluruh (Tanpa Menyentuh Port 3210)
- [ ] Jalankan tes target `node --test tests/tikfinity.test.ts tests/panjat-chat-bot.test.ts` → wajib **100% HIJAU**.
- [ ] Jalankan gerbang kualitas penuh (semua berjalan di `port: 0`, nol dampak ke LIVE Warung Bakso):
  - `npm run check` (`tsc --noEmit`)
  - `npm run build`
  - `npm test` (seluruh 310+ unit test)
  - `npm run e2e` (`scripts/browser.mjs` di `port: 0`)
  - `node scripts/check-ui-symmetry.mjs` (di `port: 0`)
- [ ] Verifikasi ulang proses LIVE Warung Bakso (PID `14344`, port `3210`) masih hidup & tidak terganggu.

### Fase 5: Dokumentasi, Commit, Push & Sinkronisasi `main`
- [ ] Perbarui `package.json` (`0.9.0-beta.7.7`), `games/registry.ts` (`panjat-pinang: '3.1.2'`), `tests/registry.test.ts` (jika perlu), dan `docs/STATUS.md`.
- [ ] Commit & push ke branch `fix/panjat-tikfinity-config-connect` + verifikasi `HEAD === origin/fix/panjat-tikfinity-config-connect`.
- [ ] Gabungkan *fast-forward* ke `main`, push `origin/main` + verifikasi SHA, dan bersihkan branch sementara.
- [ ] *(Opsional setelah konfirmasi)* Bangun folder rilis baru (`LivePlay-v0.9.0-beta.7.7__wb-v4.1.1_pp-v3.1.2__...`) di `releases/` — folder baru terpisah dari folder `1530` yang sedang dipakai LIVE sekarang.
