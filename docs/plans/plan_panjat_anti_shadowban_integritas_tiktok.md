# Plan Detail: Panjat Pinang 3D — Anti-Shadowban & Kepatuhan Kebijakan *Integritas dan Keaslian* TikTok LIVE

> **Status:** Menunggu Persetujuan Pemilik (*Review Gate*)  
> **Branch Aktif:** `dev` (basis `4970f39`)  
> **Bukti Pemicu:** Uji coba LIVE nyata `18,0` menit (sesi `45926fcf`, `248` chat, `1.723` like, `65` join) berakhir pada peringatan TikTok LIVE Studio **`Visibilitas LIVE dibatasi — kebijakan Integritas dan Keaslian`** pada menit `00:17:23`.

---

## 1. Konteks & Akar Masalah (RCA dari Data LIVE Nyata 18 Menit)

### Temuan Terukur dari Log & Screenshot LIVE Studio
1. **Audio Fingerprint Loop Berulang (Pemicu #1 Terkuat):**
   - Dalam 18 menit (`126` klip TTS), **`pp-fail-04` (19×)** & **`pp-fail-01` (18×)** serta **`pp-climb-04` (16×)** & **`pp-climb-01` (15×)** berputar bolak-balik setiap ~25–27 detik dengan berkas MP3 identik (karena filter `tone === 'heboh'` di `dialogue-store.ts` hanya memiliki 2 kalimat per kategori!).
   - **`50,0%` (`63/126`) ucapan TTS menyebut nama bot `@Warga17an-31` / `@Warga17an-32`**, dan bot jatuh `fail_splash` **39 kali** dalam 18 menit → langsung terbaca AI TikTok sebagai **siaran rekaman loop otomatis**.
2. **Overlay Teks *Engagement Bait* Statis Dobel (Pemicu OCR TikTok):**
   - Layar menampilkan teks eksplisit `Follow / Share / Tap Like` di **2 tempat sekaligus** (footer Papan Buku Menu + pita `.pp-call` di bawah) bersamaan dengan label `MENU GIFT 17-AN` yang diam di layar, sementara chat penuh spam 1 kata (`Naik`, `Naik`, `Naik`).
3. **Kamera 100% Statis (`cam=default` 130/130 kali):**
   - Sudut kamera tidak pernah bergeser selama 17 menit penuh (berbeda dengan Warung Bakso yang memakai `Auto-Cam 13 dtk` dan aman 37 menit tanpa pembatasan).
4. **15 Chat Penonton Asli Ditolak (`other`) & `eval:report` Belum Hitung `clip_ready`:**
   - Chat alami `"ikut"` (3×), `"mau ikut"`, `"baik"` (typo `naik`), `"nail"`, `"aik"`, `"nalk"`, `"kicin"`, `"kapu"` ditolak.
   - `scripts/eval-report.mjs` melaporkan `Dipilih 0 | Unik 0` untuk Panjat Pinang karena hanya menghitung `stage === 'selected'`.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (<1000) | Estimasi Dampak | Status |
| :--- | :---: | :---: | :---: | :--- |
| `games/panjat-pinang/dialogue-store.ts` | 181 | 819 | +55 baris (ekspansi ke **60+ kalimat unik**, hilangkan filter ketat 2-kalimat, fallback lintas-tone) | ✅ Aman |
| `games/panjat-pinang/queue.ts` | 356 | 644 | +22 baris (ganti `Warga17an-N` → **36 nama natural Indonesia** acak tanpa angka) | ✅ Aman |
| `apps/server/tts-panjat.ts` | 288 | 712 | +18 baris (redam spam TTS `MC_FAIL` untuk bot demo; batasi frekuensi saat hanya bot yang jatuh; default `idleCallSec` aman `24d` saat sepi) | ✅ Aman |
| `apps/renderer-panjat/camera.ts` | 105 | 895 | +24 baris (**Auto-Director 14 detik**: rotasi halus `climberFollow ↔ widePole ↔ orbit360` saat `autoCam` aktif) | ✅ Aman |
| `apps/renderer-panjat/index.ts` | 376 | 624 | +4 baris (teruskan `st?.autoCam ?? true` ke `cameraRig.step(...)`) | ✅ Aman |
| `apps/renderer-panjat/hud.ts` & `menu-book.ts` | 378 & 138 | >620 | ±0 baris (hapus teks *engagement bait* `Follow / Share / Tap Like` dobel; ganti ke teks gameplay natural 17-an) | ✅ Aman |
| `games/panjat-pinang/phrases.ts` | 210 | 790 | +8 baris (terima `"ikut"`, `"mau ikut"`, `"baik"`, `"nail"`, `"aik"`, `"nalk"`, `"kicin"`, `"kapu"`) | ✅ Aman |
| `scripts/eval-report.mjs` | 101 | 899 | +8 baris (hitung `clip_ready` juga agar `Unik` & `Pengulangan %` akurat untuk Panjat Pinang) | ✅ Aman |
| `docs/srs/panjat-pinang/02-*.md`, `04-*.md`, `05-*.md` | <40 | >960 | +25 baris (sinkronisasi SRS wajib) | ✅ Aman |

---

## 3. Arsitektur & Diagram Alur (*Anti-Loop & Integritas TikTok LIVE*)

```mermaid
flowchart TD
    A["Pemicu Penalti Integritas TikTok\n(Audio Loop + Teks Follow/Share + Kamera Diam)"] --> B1["1. Anti-Audio-Loop\n• 60+ kalimat lintas-tone (LRU 12)\n• Nama bot natural (bukan Warga17an-31)\n• Redam TTS saat bot jatuh berulang"]
    A --> B2["2. Anti-Engagement-Bait OCR\n• Hapus teks eksplisit Follow/Share/Tap Like dobel\n• Ganti CTA ke narasi lomba 17-an natural"]
    A --> B3["3. Visual Dinamis (Auto-Director 14 dtk)\n• Rotasi halus Wide 3D <-> Follow <-> Orbit\n• Tidak lagi 100% statis cam=default"]
    A --> B4["4. Parser Alami 98%+\n• Terima ikut, mau ikut, baik, nail, kicin, kapu\n• Kurangi rasa 'tidak direspons'"]

    B1 --> OUT["Siaran LIVE Alami, Dinamis & Patuh Kebijakan\nIntegritas dan Keaslian TikTok LIVE"]
    B2 --> OUT
    B3 --> OUT
    B4 --> OUT
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Pembaruan SRS (Auto-SRS)
- [ ] Perbarui `docs/srs/panjat-pinang/02-parser-chat-angka-emote-cuaca.md`: tambah alias alami (`ikut`, `mau ikut`, `baik`, `nail`, `aik`, `nalk`, `kicin`, `kapu`).
- [ ] Perbarui `docs/srs/panjat-pinang/04-visual-3d-kamera-hud-dan-zona-aman.md`: dokumentasikan **Auto-Director 14 detik** pada `camera.ts` dan aturan **Zero Engagement-Bait** (bebas teks statis `Follow / Share / Tap Like` dobel pada `.pp-book-foot` & `.pp-call`).
- [ ] Perbarui `docs/srs/panjat-pinang/05-dialog-mc-sanjung-dan-audio-tts.md`: dokumentasikan **60+ kalimat lintas-tone (LRU 12)**, nama demo natural (tanpa `Warga17an-N`), dan peredam spam TTS saat bot jatuh berulang.
- [ ] Commit & push pembaruan SRS sebelum menyentuh kode.

### Fase 2: TDD Pre-Flight (Test-First)
- [ ] Tambah unit test di `tests/panjat-standard-sync.test.ts`:
  - [ ] **`PP-ANTI-LOOP-TTS`:** Verifikasi `createPanjatDialogueStore` memiliki `>= 55` kalimat dan 8 panggilan beruntun `pick('MC_FAIL', ..., 'heboh')` menghasilkan **minimal 6 ID unik** (tidak lagi cuma 2 kalimat bolak-balik!).
  - [ ] **`PP-NATURAL-BOT`:** Verifikasi pemanjat demo di `queue.ts` tidak lagi bernama `Warga17an-*` melainkan nama manusia natural Indonesia.
  - [ ] **`PP-NATURAL-TYPO`:** Verifikasi `parsePanjatChatCommand` menerima `'ikut'`, `'mau ikut'`, `'baik'`, `'nail'`, `'aik'`, `'nalk'`, `'kicin'`, `'kapu'`.
  - [ ] **`PP-NO-ENGAGEMENT-BAIT`:** Verifikasi `menu-book.ts` & `pickPanjatCallHint()` tidak menampilkan teks eksplisit `Follow` / `Share` / `Fast-Track` berulang di layar.
  - [ ] **`PP-AUTOCAM-DIRECTOR`:** Verifikasi `createPanjatCameraRig` mengganti sudut kamera secara halus setelah `> 14` detik saat `autoCam: true` (tidak lagi statis 100%).
- [ ] Jalankan tes baru untuk memastikan gagal (*Red*) sebelum implementasi.

### Fase 3: Modifikasi Kode
- [ ] **`games/panjat-pinang/dialogue-store.ts`**:
  - [ ] Ekspansi bank kalimat menjadi **60+ entri** (minimal 8–10 variasi per kategori utama `MC_FAIL`, `MC_CLIMB`, `MC_CLIMB_OIL`, `MC_CLIMB_NEAR`, `WARGA_SORAK`, `SOFT_CTA`), gunakan `LRU 12` & prioritaskan `fresh` lintas-tone agar tidak terjebak di 2 kalimat.
- [ ] **`games/panjat-pinang/queue.ts`**:
  - [ ] Ganti `Warga17an-${demoSeq}` menjadi pool **36 nama natural Indonesia** (teracak tanpa angka belakang) + tetap menandai `id.startsWith('demo-')` agar server TTS tahu mana bot demo vs penonton nyata.
- [ ] **`apps/server/tts-panjat.ts`**:
  - [ ] Saat pemanjat yang jatuh adalah **bot demo (`climber.id.startsWith('demo-')`)**, terapkan cooldown ekstra (`>= 25` detik) pada `MC_FAIL` & `WARGA_SORAK` agar tidak terjadi spam 39× audio jatuh saat belum ada penonton yang antre! Untuk penonton nyata, tetap instan (`2.2` dtk).
- [ ] **`apps/renderer-panjat/camera.ts` & `index.ts`**:
  - [ ] Tambahkan siklus **Auto-Director 14 detik** (berotasi halus `climberFollow` → `widePole` → `orbit360` → `climberFollow` saat `autoCam` aktif dan tidak ada override manual/gift) sehingga frame visual selalu hidup & dinamis.
- [ ] **`apps/renderer-panjat/menu-book.ts` & `hud.ts`**:
  - [ ] Bersihkan teks *engagement bait* (`Follow / Share / Fast-Track`) dari `.pp-book-foot` dan `pickPanjatCallHint`, ganti dengan teks gameplay natural (`🎋 Lomba 17-an Interaktif · Ketik 1–6 atau nama aksi di kolom komentar!`).
- [ ] **`games/panjat-pinang/phrases.ts`**:
  - [ ] Tambah alias alami: `ikut / mau ikut` → `pinang`; `baik / nail / aik / nalk / alnaik` → `naik`; `kicin` → `licin`; `kapu` → `kapur`.
- [ ] **`scripts/eval-report.mjs`**:
  - [ ] Hitung statistik `Unik` & `Pengulangan %` dari `clip_ready` juga ketika `selected === 0` (agar rapor Panjat Pinang 100% akurat).

### Fase 4: Validasi Lintas-Lapisan (`CHANGE-IMPACT-GATE`)
- [ ] Jalankan `npm run check` (`tsc --noEmit`) — 0 error.
- [ ] Jalankan `npm run build` (`node scripts/build.mjs`) — lulus tanpa error.
- [ ] Jalankan seluruh unit test (`tests/panjat-*.test.ts`, `tests/packaging.test.ts`) & `npm run audit:interactions -- panjat-pinang` — lulus 100%.
- [ ] Jalankan `npm run eval:report -- panjat-pinang` untuk memverifikasi metrik `Unik` & `Pengulangan %` tampil akurat.

### Fase 5: Update `STATUS.md`, Commit & Push ke `origin/dev`
- [ ] Perbarui `docs/STATUS.md` dengan hasil verifikasi terbaru.
- [ ] Commit seluruh perubahan ke `dev`, `git push origin dev`, dan verifikasi `git rev-parse HEAD` === `git ls-remote origin refs/heads/dev`.
