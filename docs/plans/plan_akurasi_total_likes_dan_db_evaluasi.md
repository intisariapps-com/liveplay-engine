# Plan Detail: Akurasi `totalLikesRoom` Resmi TikTok & Database Evaluasi Permanen

> **Target Cakupan:** Lintas-Game (`apps/server/eval-store.ts`, `apps/server/chat-eval.ts`, `apps/server/index.ts`, `scripts/eval-report.mjs`, Dashboard) · **Branch Kerja:** `dev`  
> **Prinsip Utama:** Satu sumber kebenaran (*Single Source of Truth*) antara angka **TikTok LIVE Center** (`totalLikesRoom`) dan **perhitungan poin game** (`totalLikesSession`), 100% anonim, isolasi per `sessionId`, dan kepatuhan ketat `< 1.000` baris per berkas.

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline*)

### Apa yang Sudah Selesai Sebelumnya
1. **Akurasi `totalLikes` & Carry Poin Like (`a2dd390`):** `likeTracker` menyimpan kumulatif like sesi tanpa modulo reset `500` dan *carry* `50` like = `+1` poin (`×2` saat FEVER).
2. **Paket Perbaikan `P1–P5` & `npm run eval:report` (`f6a1083`):** Log `logs/anim-eval-<gameId>.jsonl` aktif, gimmick `mie_ayam`/`tanya_menu`, anti-jenuh `ROUTINE_MS = 55 dtk`, dan perintah rapor `npm run eval:report` sudah berjalan.
3. **Konektor `mapTikFinityTotalLikeCount(frame)`:** Sudah tersedia di `packages/connectors/tikfinity/index.ts` dan mengisi `tikfinityDiagnostics.totalLikeCount` di `apps/server/index.ts`.

### Temuan Akar Masalah (RCA) yang Diselesaikan Plan Ini
1. **Perbedaan Angka Total Suka saat Restart di Tengah LIVE:**
   - Saat server di-restart di tengah siaran, penjumlahan `likeCount` (`totalLikesSession`) kehilangan event selama jeda reconnect (`9.886` vs `10.703` resmi TikTok LIVE Center).
   - `tikfinityDiagnostics.totalLikeCount` yang membawa angka kumulatif resmi langsung dari server TikTok belum dicatat ke log/DB evaluasi dan belum ditampilkan sebagai **Total Suka Resmi Room (`totalLikesRoom`)**.
2. **Log JSONL Lintas Sesi Masih Tercampur pada `eval:report`:**
   - `chat-eval.ts` baru menyertakan `sessionId` di `recordAnim()`, belum di `record()`, `recordGift()`, `recordInteraction()`, dan `recordSpeech()`. Akibatnya, `npm run eval:report` menjumlahkan semua sesi lama menjadi satu (`24.171` Like) jika tidak difilter per sesi terakhir.
3. **Database Evaluasi Efektivitas Konten & Retensi Belum Ada:**
   - Belum ada tabel SQLite anonim yang menghitung otomatis:
     - **Dampak +20 detik** (Like/Chat/Follow) pasca setiap ucapan TTS per kategori (`CROWN_COUP`, `SNIPING`, `CHAT_GIMMICK`, dll.),
     - **Rerata durasi aktif penonton** per sesi (selisih timestamp event pertama → terakhir per penonton dalam memori, hanya disimpan agregatnya secara anonim),
     - **Ringkasan per sesi (`eval_session_summary`)** yang tahan restart server.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (<1.000) | Estimasi Dampak | Strategi Modularisasi (< 1.000 Baris) |
| :--- | :---: | :---: | :---: | :--- |
| `apps/server/eval-store.ts` *(Baru)* | 0 | 1.000 | **+135 s/d +165** | **MODUL BARU TERISOLASI:** Tabel SQLite `eval_session_summary` & `eval_speech_impact` (retensi 30 hari, 100% anonim), pelacak jendela dampak `+20` detik & rerata durasi aktif penonton. |
| `apps/server/index.ts` | **976** | **24** | **+10 s/d +14** (target ≤ 990) | **KETAT:** Hanya inisialisasi `createEvalStore(db)` + panggil hook 1 baris di `onTotalLikeCount`, `onEvent`, `emitTtsClip`, dan ekspos `totalLikesRoom` di `POST /api/operator`. |
| `apps/server/chat-eval.ts` | 275 | 725 | **+25** | Tambahkan `sessionId` pada `record`, `recordGift`, `recordInteraction`, `recordSpeech`, dan tambah `recordRoomLikes()`. |
| `scripts/eval-report.mjs` | 71 | 929 | **+65** (total ~136) | Default filter ke **`sessionId` terakhir** (opsional `--all`), tampilkan `totalLikesRoom` vs `totalLikesSession`, ranking dampak `+20` detik dari `eval-store`, dan durasi aktif rata-rata penonton. |
| `apps/dashboard/config.ts` | 216 | 784 | **+2** | Tambah field `totalLikesRoom?: number | null` pada tipe `Operator`. |
| `packaging/stage.ts` | 29 | 971 | **+1** | Daftarkan `'apps/server/eval-store.ts'` agar paket rilis lulus `packaging.test.ts`. |
| `tests/eval-store-accuracy.test.ts` *(Baru)* | 0 | 1.000 | **+120** | Suite TDD untuk `eval-store.ts`, pemisahan `totalLikesRoom` vs `totalLikesSession`, filter `sessionId` terakhir di `eval-report`, dan hitung dampak `+20` detik. |

---

## 3. Arsitektur & Diagram Alur Akurasi Suka & Database Evaluasi

```mermaid
flowchart TD
  TF["TikFinity Frame\n(likeCount + totalLikeCount)"] --> CON["packages/connectors/tikfinity"]
  CON -- "totalLikeCount resmi" --> ROOM["totalLikesRoom\n(100% identik TikTok LIVE Center)"]
  CON -- "likeCount per penonton" --> SESS["totalLikesSession\n(carry 50 like = +1 poin & Hype)"]

  ROOM --> ES["apps/server/eval-store.ts (SQLite)"]
  SESS --> ES
  TTS["emitTtsClip (clip_ready)"] --> WIN["Jendela Pengamat +20 Detik\n(hitung Like/Chat/Follow pasca ucapan)"]
  WIN --> ES

  ES --> T1["eval_session_summary\n(per sessionId, retensi 30 hari)"]
  ES --> T2["eval_speech_impact\n(ranking kategori TTS terbaik)"]

  LOG["logs/*-eval-*.jsonl\n(semua bertanda sessionId)"] --> RPT["npm run eval:report [gameId]\n(default: sesi terakhir | --all)"]
  T1 --> RPT
  T2 --> RPT
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Pembaruan Spesifikasi (SRS) & Arsip Plan
- [x] Arsipkan rencana kerja ke `docs/plans/plan_akurasi_total_likes_dan_db_evaluasi.md` dan commit ke `origin/dev`.
- [ ] Perbarui `docs/srs/03-dashboard-live-cycle-coins.md` (definisi `totalLikesRoom` resmi TikTok vs `totalLikesSession` + skema `eval-store.ts` & retensi 30 hari).
- [ ] Perbarui `docs/srs/08-roadmap-and-revisions.md` (tandai pemisahan `totalLikesRoom` & DB evaluasi masuk fase implementasi aktif).
- [ ] Commit pembaruan SRS (`docs(srs): ...`) sebelum menyentuh kode aplikasi.

### Fase 2: TDD Pre-Flight (Tulis Tes Gagal Dahulu)
- [ ] Buat `tests/eval-store-accuracy.test.ts` (SQLite `:memory:`):
  - [ ] Uji `eval-store.ts` menyimpan `totalLikesRoom` (mengambil nilai maksimum resmi TikTok tanpa turun saat reconnect) terpisah dari `totalLikesSession` (penjumlahan `likeCount`).
  - [ ] Uji jendela dampak `+20` detik pasca ucapan TTS: ucapan `CROWN_COUP` diikuti `+120` like & `+2` chat dalam 20 dtk menghasilkan `avgLikes20s = 120`, sedangkan event pada detik ke-25 tidak ikut dihitung.
  - [ ] Uji perhitungan rerata durasi aktif penonton per sesi (berbasis userId in-memory, 0 identitas masuk SQLite).
  - [ ] Uji `chat-eval.ts` menuliskan `sessionId` pada `chat-eval-*.jsonl` dan `speech-eval-*.jsonl`.
- [ ] Jalankan tes dan amati kegagalan (Red phase TDD).

### Fase 3: Implementasi Modular (< 1.000 Baris)
- [ ] Buat `apps/server/eval-store.ts` (tabel `eval_session_summary` & `eval_speech_impact`, retensi 30 hari, jendela dampak `+20` dtk, rerata durasi aktif penonton anonim).
- [ ] Daftarkan `apps/server/eval-store.ts` di `packaging/stage.ts`.
- [ ] Perbarui `apps/server/chat-eval.ts` agar semua fungsi pencatatan (`record`, `recordGift`, `recordInteraction`, `recordSpeech`, `recordRoomLikes`) menyertakan `sessionId`.
- [ ] Integrasikan `eval-store.ts` & `totalLikesRoom` ke `apps/server/index.ts` (jaga total baris `<= 990`) dan ekspos `totalLikesRoom` di `POST /api/operator` + `apps/dashboard/config.ts`.
- [ ] Perbarui `scripts/eval-report.mjs` agar default menampilkan **sesi terakhir (`sessionId` terbaru)** (dengan opsi `--all`), menampilkan `totalLikesRoom` vs `totalLikesSession`, ranking dampak `+20` dtk per kategori TTS, serta rerata durasi aktif penonton.

### Fase 4: Validasi & Pengujian Menyeluruh (`CHANGE-IMPACT-GATE`)
- [ ] Verifikasi metrik seluruh berkas yang disentuh `< 1.000` baris (`apps/server/index.ts` wajib `< 990`).
- [ ] Jalankan `tsc --noEmit` (`0` error) dan `node scripts/build.mjs` (`EXIT 0`).
- [ ] Jalankan seluruh unit test terkait (`eval-store-accuracy`, `eval-fyp-improvements`, `camera-sync`, `daily-coins`, `packaging`).
- [ ] Uji langsung `npm run eval:report warung-bakso` dan `npm run eval:report warung-bakso --all`.

### Fase 5: Final Commit, Push & Verifikasi Remote
- [ ] Commit seluruh perubahan kode, tes, dan pembaruan SRS ke branch `dev`.
- [ ] Push ke `origin/dev`, cocokkan `git rev-parse HEAD` dengan `git ls-remote origin refs/heads/dev`, dan pastikan `git status -sb` bersih.
