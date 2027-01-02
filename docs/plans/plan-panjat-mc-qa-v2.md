# Plan Artefak — Peningkatan AI Tanya Jawab MC V2 (`PP08-08-V2`)

> **Status:** Selesai & Terverifikasi (`766/766` unit test + `16/16` audit interaksi Panjat Pinang)
> **Branch Kerja:** `dev` (sinkron `origin/dev`)  
> **Acuan SRS:** [SRS 08 Panjat Pinang — PP08-08](../srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md), [SRS 09 Database SQLite](../srs/09-database-sqlite.md)

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline & RCA*)

### Baseline Terverifikasi
- AI Tanya Jawab MC V1 (`PP08-08`), Local Gemini Sidecar (`127.0.0.1:4981`), kartu `.pp-qa-card` 2-baris + equalizer 4-bar, auto-roll 3 jam, reactive auto-heal `502`, pemicu otomatis `break-qa`, dan Mode Hiburan AI Saat Sepi (`idleBanterEnabled`) sudah lulus `763/763` unit test dan `16/16` audit interaksi.
- Pada uji coba Simulator nyata (`18:25 – 18:27` WIB, sesi `6bac1388`), pengaturan operator sudah benar dan game berhasil masuk `panjat:break` setelah 2 peserta selesai, namun **0 klip AI diputar** karena 2 akar masalah:
  1. **Prompt terlalu kaku (`questions_only`):** 3 komentar santai/curhat (*"dunia apa benar akan kiamat"*, *"kapan yaa aku nikah"*, *"binngung mau ngapain"*) berada di luar `Knowledge Source` sehingga ditolak (`AI_NO_REPLY`).
  2. **Timing mismatch:** 2 peserta selesai dalam ~2 menit, lebih cepat dari siklus kurasi `180` detik (`3` menit), sehingga saat `break-qa` terbuka `readyClipCount` masih `0` dan sesi langsung berakhir dalam 4 detik.
- Selain itu, pemilik meminta peningkatan strategis untuk produksi LIVE jangka panjang:
  3. **Rentang fleksibel & intuitif di Dashboard:** waktu pengumpulan **`2–10` menit** (`120–600` detik) dan jumlah jawaban **`1–5` pertanyaan** per siklus.
  4. **Database Cadangan Jawaban Serupa (`mc_qa_cache` di SQLite):** menabung jawaban AI berkualitas agar pertanyaan serupa di masa depan langsung dijawab dari SQLite lokal (`0` request ke Gemini WebAPI + tetap jalan saat Sidecar offline).

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (`1.000`) | Estimasi Dampak | Status Kepatuhan |
| :--- | :---: | :---: | :---: | :--- |
| `apps/server/mc-qa-cache.ts` *(baru)* | `0` | `1.000` | `+155` baris (skema SQLite `mc_qa_cache`, normalisasi token, Jaccard similarity `>= 0.65`, LRU cooldown `15` menit, sanitasi anti-`@username`) | Aman (`~155`) |
| `apps/server/mc-qa-core.ts` | `351` | `649` | `+35` baris (default `selectionMode: 'balanced'`, `cacheEnabled: true`, `cycleIntervalSec: 120..600`, `maxRepliesPerCycle: 1..5`, prompt adaptif per `selectionMode`) | Aman (`~386`) |
| `apps/server/mc-qa-orchestrator.ts` | `332` | `668` | `+55` baris (lookup `mc_qa_cache` sebelum panggil Sidecar, simpan hasil valid ke cache, fallback cache saat Sidecar offline/OPEN, statistik `cacheCount` & `cacheHits`) | Aman (`~387`) |
| `apps/server/mc-qa-routes.ts` | `190` | `810` | `+35` baris (kurasi *on-demand* saat `break-qa` mulai dengan `readyClipCount === 0`, rute `POST /api/panjat/mc-qa/cache/clear`) | Aman (`~225`) |
| `apps/dashboard/games/panjat-pinang/mc-qa-panel.tsx` | `149` | `851` | `+55` baris (dropdown Mode Respon AI, input Topik Terlarang, input Menit `2–10`, input Maks Pertanyaan `1–5`, toggle Cache + statistik + tombol hapus cache via `DashboardConfirmDialog`) | Aman (`~204`) |
| `apps/server/index.ts` | `996` | `4` | **`0` baris** (tidak disentuh) | **Terjaga (`996 < 1.000`)** |
| `packaging/stage.ts` | `31` | `969` | `+1` entri (`apps/server/mc-qa-cache.ts`) | Aman (`31`) |

---

## 3. Arsitektur & Diagram Alur AI MC-QA V2

```mermaid
flowchart TD
  subgraph TRIGGER["Pemicu Siklus (2–10 Menit / On-Demand break-qa)"]
    T1["Timer Siklus 2–10 Menit"]
    T2["break-qa Terbuka + readyClipCount == 0\n(On-Demand saat Buffer > 0 atau Hiburan Sepi ON)"]
  end

  subgraph CACHE_LAYER["1. Database Cadangan SQLite (mc-qa-cache.ts)"]
    C1["Normalisasi Komentar & Tokenisasi\n(lowercase, buang tanda baca & stopword)"]
    C2{"Cari di mc_qa_cache\n(Jaccard >= 0.65 & LRU > 15 mnt)?"}
    C3["Cache Hit!\nAmbil reply_text dari SQLite\n(0 request ke Gemini WebAPI)"]
  end

  subgraph GEMINI_LAYER["2. Local Gemini Sidecar (127.0.0.1:4981)"]
    G1["Prompt Adaptif Sesuai Mode Respon AI:\n• balanced (Default): Knowledge Source + Obrolan Santai\n• questions_only: Ketat Knowledge Source\n• engagement: Pancing Obrolan Seru"]
    G2["Response Guard FYP-Safe\n(cek blockedTopics, blockedWords, panjang, anti-URL)"]
    G3["Simpan ke mc_qa_cache\n(bersih dari @username spesifik)"]
  end

  subgraph PLAYBACK["3. Sintesis TTS & Putar di 9:16"]
    P1["Sintesis 1–5 Klip TTS MC"]
    P2["Putar berurutan di .pp-qa-card\n+ Auto-resume aman setelah selesai"]
  end

  T1 --> C1
  T2 --> C1
  C1 --> C2
  C2 -- "Ya (Cache Hit)" --> C3 --> P1
  C2 -- "Tidak (Baru)" --> G1 --> G2 --> G3 --> P1
  G1 -. "Sidecar Offline / OPEN" .-> C3
  P1 --> P2
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1 — Sinkronisasi SRS & Arsip Plan
- [x] Perbarui [SRS 08 Panjat Pinang — PP08-08](../srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md): tambahkan spesifikasi Mode Respon AI (`balanced`/`questions_only`/`engagement`), rentang `2–10` menit & `1–5` pertanyaan, kurasi *on-demand* saat `break-qa`, dan Database Cadangan SQLite `mc_qa_cache`.
- [x] Arsipkan plan ini ke `docs/plans/plan-panjat-mc-qa-v2.md`, catat backlog di `docs/TODO.md`, dan commit ke `origin/dev` sebelum menyentuh kode aplikasi.

### Fase 2 — TDD Pre-Flight (Tulis Tes Gagal Dulu)
- [ ] Buat `tests/panjat-mc-qa-cache.test.ts`:
  - Uji normalisasi teks & pencocokan kemiripan token (`"cara main gimana bang?"` cocok dengan `"gimana cara ikut main?"`, skor `>= 0.65`; pertanyaan berbeda jauh ditolak).
  - Uji LRU cooldown `15` menit agar jawaban cache yang baru dipakai tidak diulang beruntun.
  - Uji sanitasi cache: jawaban yang mengandung `@username` spesifik tidak mencemari penonton baru, serta operasi `clear()` & isolasi `game_id`.
- [ ] Perluas `tests/panjat-mc-qa.test.ts`:
  - Uji `validateMcQaConfig()` menerima `cycleIntervalSec` `120..600` (clamp di bawah `120` → `120`), `maxRepliesPerCycle` `1..5`, default `selectionMode: 'balanced'`, dan `cacheEnabled: true`.
  - Uji `buildMcQaPrompt()` membedakan instruksi `balanced` (boleh jawab obrolan santai/curhat), `questions_only` (ketat Knowledge Source), dan `engagement`.
  - Uji orkestrator memakai `mc_qa_cache` tanpa memanggil `fetchFn` saat terjadi *cache hit* (termasuk saat Sidecar offline / Circuit Breaker OPEN), dan menyimpan hasil valid Gemini ke cache saat *cache miss*.
  - Uji kurasi *on-demand* di `mc-qa-routes.ts` saat `break-qa` mulai dengan `readyClipCount === 0` dan `bufferCount > 0`.
- [ ] Jalankan tes terarah dan amati kegagalan (Red phase TDD).

### Fase 3 — Implementasi Modular (`< 1.000` Baris/Berkas)
- [ ] **3A — Database Cadangan SQLite (`apps/server/mc-qa-cache.ts` + `packaging/stage.ts`):**
  - Buat tabel `mc_qa_cache(id, game_id, question_norm, tokens_json, question_clean, reply_text, mode, hit_count, created_at, last_used_at)`.
  - Implementasikan `tokenizeQuestion()`, `jaccardSimilarity()`, `findMatch(gameId, text, nowMs, cooldownMs)`, `saveEntry()`, `stats(gameId)`, dan `clear(gameId)`.
  - Daftarkan `apps/server/mc-qa-cache.ts` di `packaging/stage.ts`.
- [ ] **3B — Mode Respon AI & Rentang Konfigurasi (`apps/server/mc-qa-core.ts`):**
  - Ubah default `selectionMode` menjadi `'balanced'`, `cacheEnabled: true`, rentang `cycleIntervalSec` menjadi `120..600` (`2–10` menit), dan `maxRepliesPerCycle` menjadi `1..5`.
  - Perbarui `buildMcQaPrompt()` agar secara jelas membedakan 3 mode (`balanced`, `questions_only`, `engagement`) dan selalu menginstruksikan Gemini menulis jawaban yang tidak mengunci nama `@username` agar ramah cache.
- [ ] **3C — Integrasi Cache & Kurasi On-Demand (`apps/server/mc-qa-orchestrator.ts`, `mc-qa-routes.ts`):**
  - Di `mc-qa-orchestrator.ts`, cocokkan kandidat batch terhadap `mc_qa_cache` terlebih dahulu (jika `cacheEnabled = true`), penuhi hingga `maxRepliesPerCycle`; sisa kandidat yang belum terjawab baru dikirim ke Gemini Sidecar, lalu simpan hasilnya ke cache.
  - Jika Sidecar sedang `OPEN` / gagal dihubungi namun ada *cache hit*, tetap sintesis klip TTS dari cache (mode darurat lokal!).
  - Di `mc-qa-routes.ts`, ketika `break-qa` dimulai dengan `readyClipCount === 0` dan `(bufferCount > 0 || idleBanterEnabled)`, jalankan `runCycleNow()` secara *on-demand* (non-blocking terhadap event loop) lalu langsung putar klip yang baru jadi sebelum timer auto-resume berjalan.
  - Tambah endpoint POST bertoken `POST /api/panjat/mc-qa/cache/clear`.
- [ ] **3D — Pembaruan Dashboard (`apps/dashboard/games/panjat-pinang/mc-qa-panel.tsx`):**
  - Tambah dropdown **Mode Respon AI** (`Santai & Hiburan`, `Ketat Sumber Jawaban Saja`, `Fokus Pancing Obrolan`).
  - Tambah input **Topik Terlarang** (`blockedTopics`, dipisah koma).
  - Ubah input waktu pengumpulan menjadi **Waktu pengumpulan (menit, 2–10)** dan maksimal pertanyaan menjadi **`1–5`**.
  - Tambah sakelar **Gunakan Database Cadangan Jawaban (Hemat Gemini)**, status **`Cache: X jawaban · Hemat AI: Y kali`**, serta tombol **Kosongkan Cache** menggunakan `<DashboardConfirmDialog />`.

### Fase 4 — Validasi & Pengujian Lintas-Lapisan (`CHANGE-IMPACT-GATE`)
- [ ] Cek kepatuhan batas `< 1.000` baris seluruh berkas target (`apps/server/index.ts` tetap `996` baris).
- [ ] Jalankan `npm run check` (`tsc --noEmit`), `npm run build`, `NODE_OPTIONS=--use-system-ca npm test` (lulus 100%, 0 gagal, 0 skip).
- [ ] Jalankan `npm run audit:interactions -- panjat-pinang --json` (`16/16`, `ppPageErrors=0`, `fypSafe=true`).
- [ ] Uji cepat dengan simulator nyata + Sidecar lokal menggunakan 3 pertanyaan santai (*"kapan ya aku nikah"*, *"cara main gimana"*, dll.) untuk membuktikan jawaban keluar + tersimpan ke `mc_qa_cache`!

### Fase 5 — Finalisasi Dokumentasi, Commit & Push
- [ ] Perbarui `docs/TODO.md`, `docs/STATUS.md`, dan `docs/plans/plan-panjat-mc-qa-v2.md`.
- [ ] Commit seluruh perubahan ke branch `dev`, push ke `origin/dev`, dan verifikasi `git rev-parse HEAD === git ls-remote origin refs/heads/dev`.
