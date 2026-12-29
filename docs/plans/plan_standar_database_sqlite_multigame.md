# Plan Detail: Standar Pengelolaan Database SQLite Multi-Game (`S27`) — Profil Pengunjung Baru vs Lama & Bank S.A.N.J.U.N.G. Terpadu

> **Status:** Menunggu Persetujuan Pemilik (*Review Gate*)  
> **Branch Aktif:** `dev` (basis `b24e6a7`)  
> **SRS Referensi:** `docs/srs/09-database-sqlite.md` (§5 Standar Wajib `S27`)  
> **Cakupan:** Lintas-Game Permanen (`warung-bakso`, `panjat-pinang`, dan setiap `gameId` baru di `games/registry.ts`)

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya

### Contextual Baseline
- Saat ini LivePlay sudah memiliki `12` tabel SQLite lokal di `settings.db` (`docs/srs/09-database-sqlite.md`), tetapi penerapannya **belum seragam lintas game**:
  1. **`viewer_profiles` (`games/warung-bakso/viewer-store.ts`)** baru aktif untuk `warung-bakso`, sementara **`panjat-pinang`** masih menyimpan riwayat percobaan penonton (`viewerSession`) di `Map` RAM sementara yang **hilang setiap kali server restart**!
  2. Akibatnya, saat penonton setia seperti **`faldi Clipper Ai`** datang lagi di sesi LIVE Panjat Pinang berikutnya, sistem belum otomatis mengenalinya sebagai **`returning` / `regular` / `sultan`** lintas sesi.
  3. Kalimat `QUEUE_CUE` (`soft-gift-2nd`, `soft-gift-3rd`, `duplicate-nudge`) serta sambutan `JOIN_NEW` / `JOIN_RETURNING` untuk Panjat Pinang belum masuk ke tabel SQLite `dialogue_entries`.
  4. Belum ada laporan ringkas rasio **Pengunjung Baru vs Pengunjung Lama (*Returning Rate*)** di `npm run eval:report` dan Dashboard.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (<1000) | Estimasi Dampak | Strategi Modularisasi & Kepatuhan |
| :--- | :---: | :---: | :---: | :--- |
| `games/warung-bakso/viewer-store.ts` | 132 | 868 | +45 baris (migrasi non-destruktif `total_likes`, `total_coins`, `total_wins`, `last_cta_at`, fungsi `classifyViewerSegment()` & `sessionAudienceStats()` untuk semua `gameId`) | ✅ Aman (`~177` baris) |
| `apps/server/viewer-bridge.ts` *(Baru)* | 0 | 1000 | ~95 baris (jembatan universal server → `viewer_profiles` untuk **semua `gameId`**, termasuk `recordJoin`, `recordEvent`, `getSegment` — mencegah `apps/server/index.ts` melebihi 1.000 baris!) | ✅ Modular Proaktif |
| **`apps/server/index.ts`** | **1.000** | **0** | **-40 baris (→ ~960)** — *WAJIB ekstrak sebagian helper ke `viewer-bridge.ts` agar turun jauh di bawah batas 1.000 baris!* | ⚠️ Kritis `= 1.000` baris — **Wajib ekstrak sebelum tambah baris** |
| `apps/server/voice-rule-engine.ts` *(Baru)* | 0 | 1000 | ~130 baris (mesin evaluasi `voice_rules` universal lintas game: `WELCOME_BACK`, `COMEBACK >= 3 hari`, `RANK_UP`, `RIVALRY_ALERT`, `HAPPY_HOUR`, `TROLL_TAG`, `ANTI_SPAM`, `NIGHT_CONTEXT` 23:00–04:00 WIB — 100% FYP-Safe) | ✅ Modular Proaktif |
| `games/panjat-pinang/dialogue-store.ts` | 181 | 819 | +35 baris (tambah kategori `JOIN_NEW`, `JOIN_RETURNING`, `QUEUE_CUE_2ND`, `QUEUE_CUE_3RD`, `QUEUE_CUE_DUP` di SQLite) | ✅ Aman |
| `apps/server/tts-panjat.ts` | 288 | 712 | +18 baris (gunakan `dialogueStore` untuk `QUEUE_CUE` & sapaan `JOIN_NEW`/`JOIN_RETURNING` dengan cooldown anti-spam) | ✅ Aman |
| `scripts/eval-report.mjs` | 101 | 899 | +20 baris (tampilkan metrik **Pengunjung Baru vs Lama (`new / returning / regular / sultan`)** dari SQLite) | ✅ Aman |
| `packaging/stage.ts` | 29 | 971 | +1 entri (`apps/server/viewer-bridge.ts`) | ✅ Aman |

---

## 3. Arsitektur & Diagram Alur (`S27` — Unified Multi-Game SQLite)

```mermaid
flowchart TD
    EV["Event TikFinity / Simulator\n(JOIN · COMMENT · LIKE · FOLLOW · SHARE · GIFT)\nUntuk SEMUA gameId"] --> VB["apps/server/viewer-bridge.ts\n(Universal Multi-Game Bridge)"]
    VB --> DB[("SQLite settings.db\nviewer_profiles(game_id, source, user_id)\nRetensi 90 hari · Lokal-Only")]
    DB --> SEG{"classifyViewerSegment()\nBaru vs Lama"}

    SEG -- "new\n(visits<=1, aksi<=1)" --> N["Sambutan Orientasi Ramah\n0 Tekanan Gift (Foot-in-the-Door)\nDB: JOIN_NEW"]
    SEG -- "returning\n(visits>=2 / attempts>=2)" --> R["Sapaan Personal 'Balik Lagi!'\nSoft CTA Manfaat VIP (Cooldown >=45d)\nDB: JOIN_RETURNING / QUEUE_CUE"]
    SEG -- "regular\n(visits>=5 / likes>=200)" --> REG["Pengakuan Gelar Komunitas\nPrioritas Sapaan MC/Koki"]
    SEG -- "sultan\n(gifts>=1 / coins>=10)" --> S["Pengakuan Status Sultan Lintas Sesi\nTanpa Spam CTA"]

    DB --> REP["npm run eval:report\nRasio Pengunjung Baru vs Lama\n+ Efektivitas CTA (+20d)"]
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Pembaruan SRS & Kontrak (Auto-SRS)
- [x] Perbarui `docs/srs/09-database-sqlite.md`: tetapkan **§5 Standar Wajib Pengelolaan Database SQLite Multi-Game (`S27`)** — 5 pilar wajib semua `gameId` + skema kolom baru + 4 segmen pengunjung (`new | returning | regular | sultan`).
- [x] Arsipkan Plan di `docs/plans/plan_standar_database_sqlite_multigame.md` dan commit & push sebelum menyentuh kode.

### Fase 2: TDD Pre-Flight (Test-First)
- [ ] Buat berkas unit test khusus `tests/sqlite-standard-s27.test.ts` (menggunakan `DatabaseSync(':memory:')` terisolasi penuh):
  - [ ] Verifikasi migrasi non-destruktif `viewer_profiles` menambahkan kolom `total_likes`, `total_coins`, `total_wins`, `last_cta_at` tanpa merusak baris lama.
  - [ ] Verifikasi `classifyViewerSegment()` membedakan akurat `new` → `returning` → `regular` → `sultan` secara lintas-sesi.
  - [ ] Verifikasi isolasi mutlak `game_id` (`warung-bakso` vs `panjat-pinang` vs `game-baru`) dan isolasi `source` (`tikfinity` vs `simulator`).
  - [ ] Verifikasi `panjatDialogueStore` menyediakan kategori `JOIN_NEW`, `JOIN_RETURNING`, `QUEUE_CUE_2ND`, `QUEUE_CUE_3RD` di SQLite `dialogue_entries`.
  - [ ] Verifikasi `apps/server/index.ts` tetap `< 1.000` baris.
- [ ] Jalankan tes baru untuk memastikan gagal (*Red*) sebelum implementasi.

### Fase 3: Modifikasi Kode (Viewer Store, Universal Bridge, Voice Rule Engine Blueprint v2, Panjat SQLite CTA & Eval Report)
- [ ] **`games/warung-bakso/viewer-store.ts`**:
  - [ ] Tambah migrasi non-destruktif kolom `total_likes`, `total_coins`, `total_wins`, `last_cta_at`, serta kolom reputasi universal Blueprint v2 (`visit_days`, `last_visit_date`, `rank_title`, `reputation_status` `TELADAN|NETRAL|BURONAN`, `helper_count`, `troll_count`, `custom_nickname`) pada `viewer_profiles`.
  - [ ] Tambah tabel universal `viewer_session_quota` (kuota aksi gratis per sesi + `unlocked_until` Happy Hour) dan `voice_rules` (aturan ambang batas, cooldown, prioritas per `game_id`).
  - [ ] Ekspor `classifyViewerSegment(profile)` (`'new' | 'returning' | 'regular' | 'sultan'`) & `recordGenericEvent(...)` & `audienceBreakdown(gameId, source, sessionId)`.
- [ ] **`apps/server/viewer-bridge.ts` & `apps/server/voice-rule-engine.ts` *(Baru)***:
  - [ ] Bungkus pencatatan event universal untuk **semua `gameId`** (`JOIN`, `COMMENT`, `LIKE`, `FOLLOW`, `SHARE`, `GIFT`) + evaluasi aturan suara universal (`WELCOME_BACK`, `COMEBACK >= 3 hari`, `RANK_UP`, `RIVALRY_ALERT`, `HAPPY_HOUR`, `TROLL_TAG`, `ANTI_SPAM`, `NIGHT_CONTEXT` 23:00–04:00 WIB) dengan filter **100% FYP-Safe**.
  - [ ] Sediakan lookup cepat `getViewerSegment(gameId, source, userId)` untuk `tts-panjat.ts` & game baru mendatang.
- [ ] **`apps/server/index.ts` & `packaging/stage.ts`**:
  - [ ] Ekstrak helper lama dari `apps/server/index.ts` (`1.000 → ~960` baris) sebelum menyambungkan `viewerBridge` & `voiceRuleEngine`, lalu daftarkan keduanya di `packaging/stage.ts`.
- [ ] **`games/panjat-pinang/dialogue-store.ts` & `apps/server/tts-panjat.ts`**:
  - [ ] Tambah bank kalimat SQLite `JOIN_NEW`, `JOIN_RETURNING`, `QUEUE_CUE_2ND`, `QUEUE_CUE_3RD`, `QUEUE_CUE_DUP`.
  - [ ] Alihkan `queueVoiceCue` di `tts-panjat.ts` agar mengambil kalimat dari SQLite `dialogueStore` (anti-jenuh LRU).
- [ ] **`scripts/eval-report.mjs`**:
  - [ ] Tambahkan baris **`Audiens : Baru X | Kembali Y | Setia Z | Sultan W`** di rapor evaluasi untuk semua `gameId`.

### Fase 4: Validasi Lintas-Lapisan (`CHANGE-IMPACT-GATE`)
- [ ] Jalankan `npm run check` (`tsc --noEmit`) — 0 error.
- [ ] Jalankan `npm run build` (`node scripts/build.mjs`) — lulus tanpa error.
- [ ] Jalankan `tests/sqlite-standard-s27.test.ts`, `tests/viewer-history.test.ts`, `tests/panjat-*.test.ts`, `tests/eval-store-accuracy.test.ts`, dan `tests/packaging.test.ts` — lulus 100%.
- [ ] Pastikan `apps/server/index.ts` tetap `< 1.000` baris.

### Fase 5: Update `STATUS.md`, Commit & Push ke `origin/dev`
- [ ] Perbarui `docs/STATUS.md` dengan standar `S27` terverifikasi.
- [ ] Commit ke branch `dev`, `git push origin dev`, dan verifikasi `git rev-parse HEAD` === `git ls-remote origin refs/heads/dev`.
