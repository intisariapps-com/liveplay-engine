# Plan Detail: Paket Perbaikan FYP/TTS (`P1–P5`) & Alur Evaluasi Permanen (`npm run eval:report`)

> **Target Cakupan:** Engine Evaluasi Lintas-Game (`apps/server/chat-eval.ts`, `scripts/eval-report.mjs`) + Optimasi `warung-bakso` · **Branch Kerja:** `dev`  
> **Dasar Empiris:** Audit 3 arah audio LIVE `Robloxxx.m4a` (`164/166` klip TTS terdengar = `98,8%`, `0` dead-air, `10.703` Like resmi TikTok).

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline*)

### Temuan Akar Masalah (RCA) dari Audit 3 Arah LIVE Nyata (`16:27–17:04 WIB`)
1. **P1 — Sumbatan CTA Gift (`0×` di LIVE):** Audio TTS terbukti `98,8%` berbunyi di LIVE Studio, namun laporan balik `POST /api/display` menghasilkan `playback_finished: 0` sehingga `director.canGiftCta()` selalu menganggap `entertainmentCount === 0` dan mengunci `SOFT_CTA:gift` menjadi `0×`.
2. **P2 — Artefak Pengucapan TTS & Kejenuhan Kalimat:**
   - Teks Hype Burst `"Lv.1 · Chaos Ringan"` yang dibersihkan `normalizeSpeechText()` menyisakan tanda `·` sehingga di rekaman audio terdengar rancu (*"Makasih sudah kirim Ikea seringan"*).
   - `ROUTINE_SUMMARY` mendominasi **`38,6%`** ucapan LIVE (`64/166` klip) dengan interval terlalu rapat (`28` detik).
   - Teks tantangan `challenges.ts` masih 1 string hardcode (terulang **`35×`** pada `"Waduh, {N} mangkuk kotor numpuk..."` dan **`24×`** pada `"Koki turun tangan sendiri..."`).
3. **P3 — Chat Penonton FYP yang Terbuang (`88` Chat `other`):**
   - `"mie ayam"` diketik **`14×`** (ranking #1 chat terbuang), `"menunya ada apa aja?"` diabaikan, `"kluar"` (`2×`) ditolak typo, dan frasa niat pesan (`aku mau`, `beli 1`, `bang mau pesen`) terbuang.
4. **P4 — Selisih `totalLikes` saat Restart Server:**
   - Penjumlahan `likeCount` menghasilkan `9.886` vs `10.703` resmi TikTok LIVE Center saat server di-restart di tengah LIVE; padahal `mapTikFinityTotalLikeCount(frame)` sudah tersedia di konektor TikFinity.
5. **P5 — Log `[Animasi]` Hilang saat Terminal Tutup & Belum Ada Rapor 1 Perintah:**
   - Log `[Animasi] gift:corgi | cam=orbit` baru tercetak di terminal tanpa arsip `logs/anim-eval-<gameId>.jsonl`, dan log JSONL lintas sesi belum dipisahkan dengan `sessionId` untuk rapor cepat pasca-LIVE.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (<1.000) | Estimasi Dampak | Strategi Modularisasi (< 1.000 Baris) |
| :--- | :---: | :---: | :---: | :--- |
| `apps/server/index.ts` | **974** | **26** | **+8 s/d +12** (target ≤ 986) | **KETAT:** Semua pencatatan `anim-eval` & `totalLikesRoom` diarahkan ke `chat-eval.ts`; `index.ts` hanya memanggil 1 baris `chatEval.recordAnim(...)` & fallback `acknowledgeDialogue` saat `clip_ready` jika perlu. |
| `apps/server/chat-eval.ts` | 264 | 736 | **+45** | Tambah `recordAnim(...)` ke `logs/anim-eval-<gameId>.jsonl`, sertakan `sessionId` pada log, dan catat `totalLikesRoom` resmi TikFinity. |
| `apps/server/tts.ts` | 328 | 672 | **+18** | Pisahkan template pengumuman Hype Burst (`eventId.startsWith('hype-')`) agar natural tanpa kata *"kirim / atas · ..."*. |
| `apps/renderer/tts.ts` | 463 | 537 | **+4** | Hapus karakter `·` / bullet separator di `normalizeSpeechText()`. |
| `games/warung-bakso/play.ts` | **979** | **21** | **+4 s/d +8** (target ≤ 988) | **KETAT:** Naikkan `ROUTINE_MS` (`28000` → `55000`), panggil helper `parseChatGimmick()` dari `phrases.ts` (1 cabang umum untuk `ngutang` / `mie_ayam` / `tanya_menu`). |
| `games/warung-bakso/challenges.ts` | 177 | 823 | **+25** | Ganti 1 string hardcode menjadi pool `6–8` variasi kalimat rotatif anti-jenuh. |
| `games/warung-bakso/phrases.ts` | 311 | 689 | **+30** | Tambah `parseChatGimmick()` (`ngutang`, `mie_ayam`, `tanya_menu`), alias typo `kluar`, dan niat pesan (`aku mau`, `beli 1`, `mau pesen`). |
| `games/warung-bakso/dialogue-seed.ts` | 205 | 795 | **+22** | Tambah seed `CHAT_GIMMICK` subIntent `mie_ayam` (6 kalimat) & `tanya_menu` (5 kalimat) + variasi `ROUTINE_SUMMARY`. |
| `scripts/eval-report.mjs` *(Baru)* | 0 | 1.000 | **+140** | Skrip permanen `npm run eval:report [gameId]` pencetak Rapor Sesi 1 Halaman pasca-LIVE. |
| `tests/eval-fyp-improvements.test.ts` *(Baru)* | 0 | 1.000 | **+110** | Suite TDD untuk P1–P5 (pembersihan `·`, variasi challenge, gimmick `mie_ayam`/`tanya_menu`/`kluar`, `anim-eval` log, dan CTA gift fallback). |

---

## 3. Arsitektur & Diagram Alur Evaluasi Permanen

```mermaid
flowchart LR
  subgraph LIVE["Saat LIVE Berjalan (Otomatis 0 Effort)"]
    TF["TikFinity WS\n(chat, like, follow, gift,\ntotalLikeCount resmi)"] --> SRV["Server LivePlay\n(apps/server)"]
    SRV --> L1["logs/chat-eval-<gameId>.jsonl\n(+ sessionId & totalLikesRoom)"]
    SRV --> L2["logs/speech-eval-<gameId>.jsonl\n(+ sessionId & stage funnel)"]
    SRV --> L3["logs/anim-eval-<gameId>.jsonl\n(+ sessionId, animId, cameraMode)"]
    SRV --> DB["SQLite Lokal\n(daily_coin_ledger & viewer_store)"]
  end

  subgraph EVAL["Pasca-LIVE (1 Perintah)"]
    L1 --> RPT["npm run eval:report [gameId]\n(scripts/eval-report.mjs)"]
    L2 --> RPT
    L3 --> RPT
    DB --> RPT
    RPT --> OUT["Rapor Sesi Terakhir:\n1. Funnel Join->Chat->Follow->Gift\n2. Total Suka Resmi TikTok\n3. Kejenuhan TTS (%) & Impact +20d\n4. Top Animasi & Kamera\n5. Top 10 Chat 'other' Terbuang"]
  end
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Pembaruan Dokumentasi & SRS
- [x] Arsipkan rencana kerja ke `docs/plans/plan_perbaikan_fyp_tts_dan_alur_evaluasi.md` dan commit ke `origin/dev`.
- [ ] Perbarui `docs/srs/warung-bakso/02-parser-chat-interaksi-cuaca.md` (gimmick `mie_ayam`, `tanya_menu`, typo `kluar`, frasa niat pesan).
- [ ] Perbarui `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md` (`ROUTINE_MS = 55 dtk`, pembersihan `·` TTS Hype Burst, variasi `challenges.ts`, dan SOP `npm run eval:report` + `logs/anim-eval-*.jsonl`).
- [ ] Commit pembaruan SRS (`docs(srs): ...`) sebelum menyentuh kode aplikasi.

### Fase 2: TDD Pre-Flight (Tulis Tes Gagal Dahulu)
- [ ] Buat `tests/eval-fyp-improvements.test.ts`:
  - [ ] Uji `normalizeSpeechText('Terima kasih Raka atas · Chaos Ringan!')` tidak menyisakan `·` atau spasi ganda.
  - [ ] Uji `parseChatGimmick()` mengenali `mie ayam` (`mie_ayam`), `menunya ada apa aja?` (`tanya_menu`), `ngutang` (`ngutang`), `parseLeaveCommand('kluar') === true`, dan niat pesan `beli 1` / `aku mau`.
  - [ ] Uji variasi `challenges.ts` menghasilkan minimal `3` variasi kalimat unik (tidak 1 string hardcode).
  - [ ] Uji `chatEval.recordAnim()` menulis baris valid ke `anim-eval-<gameId>.jsonl` dengan `sessionId`, `animId`, dan `cameraMode`.
  - [ ] Uji `director.canGiftCta()` bisa menyala di sesi LIVE setelah 3 ucapan hiburan terverifikasi (membuka sumbatan `0×` CTA Gift).
- [ ] Jalankan tes dan amati kegagalan (Red phase TDD).

### Fase 3: Implementasi Modular (`P1–P5` + `npm run eval:report`)
- [ ] **P1 (Buka CTA Gift & Bukti Playback):** Periksa & perbaiki jalur `acknowledgeDialogue` saat `clip_ready` (fallback terukur bila `POST /api/display` tertahan di LIVE Studio HTTPS/Tunnel, tetap menjaga rasio ketat 3:1).
- [ ] **P2 (TTS & Anti-Jenuh):**
  - [ ] Bersihkan `·` di `apps/renderer/tts.ts` (`normalizeSpeechText`) dan gunakan kalimat alami untuk Hype Burst di `apps/server/tts.ts`.
  - [ ] Naikkan `ROUTINE_MS` dari `28000` → `55000` di `games/warung-bakso/play.ts`.
  - [ ] Tambahkan pool variasi kalimat di `games/warung-bakso/challenges.ts`.
- [ ] **P3 (Tangkap Chat FYP):**
  - [ ] Tambahkan `parseChatGimmick()`, alias `kluar`, dan frasa niat pesan (`aku mau`, `beli 1`, `mau pesen`) di `games/warung-bakso/phrases.ts`.
  - [ ] Tambahkan seed `mie_ayam` & `tanya_menu` di `games/warung-bakso/dialogue-seed.ts` dan hubungkan ke `play.ts` tanpa melewati 990 baris.
- [ ] **P4 & P5 (Log Permanen & Rapor 1 Perintah):**
  - [ ] Tambahkan `recordAnim()` & `totalLikesRoom` + `sessionId` di `apps/server/chat-eval.ts` dan panggil dari `apps/server/index.ts`.
  - [ ] Buat `scripts/eval-report.mjs` dan daftarkan `"eval:report": "node scripts/eval-report.mjs"` di `package.json`.

### Fase 4: Validasi & Pengujian Menyeluruh (`CHANGE-IMPACT-GATE`)
- [ ] Verifikasi jumlah baris seluruh file yang disentuh `< 1.000` baris (`play.ts` & `apps/server/index.ts` wajib `< 990` baris).
- [ ] Jalankan `tsc --noEmit` (`0` error) dan `node scripts/build.mjs` (`EXIT 0`).
- [ ] Jalankan seluruh unit test terkait (`eval-fyp-improvements`, `warung-menu-book`, `warung-hype-sanjung-accuracy`, `cta-regression`, `camera-sync`, `hud`, `packaging`).
- [ ] Jalankan `npm run eval:report warung-bakso` untuk memverifikasi rapor sesi keluar rapi dari log nyata!

### Fase 5: Final Commit, Push & Verifikasi Remote
- [ ] Commit seluruh perubahan kode, skrip rapor, tes, dan SRS ke branch `dev`.
- [ ] Push ke `origin/dev`, cocokkan `git rev-parse HEAD` dengan `git ls-remote origin refs/heads/dev`, dan pastikan `git status -sb` bersih.
