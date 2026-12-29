# Plan Detail: Standarisasi Panjat Pinang 3D (`panjat-pinang`) Mengikuti Standar Permanen LivePlay

> **Target Game:** `panjat-pinang` (`v3.2.0`) · **Branch Kerja:** `dev`  
> **Prinsip Utama:** Logika permainan tetap 100% unik khas **Lomba Panjat Pinang 17-an** (tiang oli 15m, kubu Helper vs Troll, cliffhanger, 4 fase lomba), namun **struktur SRS, akurasi metrik, sinkronisasi 6-Tier Gift → 3D, Safe Zone HP `9:19.5` (`1080×1920`), S.A.N.J.U.N.G., dan gerbang verifikasi** diseragamkan mengikuti standar permanen LivePlay yang telah teruji penuh pada `warung-bakso`.

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline*)

### Standar Emas yang Sudah Terbukti pada `warung-bakso`
1. **Folder SRS Khusus Per-Game (`docs/srs/<gameId>/`):** Terpecah rapi dalam `README.md` + `01`–`05`, wajib diperbarui di setiap perubahan (`AGENTS.md` — `CHANGE-IMPACT-GATE` #6).
2. **Sinkronisasi 46 Gift 6-Tier → Animasi 3D Aktif:** Tidak ada gift T1–T6 (`1–44.999` koin) yang jatuh ke animasi mati.
3. **Standar Kanvas TikTok LIVE Studio (`1080×1920` · Non-Admin) & Safe Zone HP `9:19.5`:** Margin samping `6%`, atas `13.5%`, bawah `12%`, kiri-bawah `100%` kosong untuk kolom chat TikTok, kartu kanan-bawah dipatok permanen, dan dukungan `?safezone=1`.
4. **Akurasi `totalLikes` Kumulatif & Carry Poin + S.A.N.J.U.N.G.:** *Zero lost likes/points* (`50` like = `+1` poin, `×2` saat bonus) dan 4 pemicu S.A.N.J.U.N.G. (`CROWN_COUP`, `SNIPING`, `HYPE_BURST`, `FEVER/GOLDEN`).
5. **Sinkronisasi Kamera LIVE Studio (`POST /api/camera`) & Log Terminal `[Animasi]` + `anim=<id>`:** Sudah aktif lintas-game (`70dfc7e`).

### Temuan Audit Awal Celah pada `panjat-pinang`
1. **Belum Ada Folder SRS Modular (`docs/srs/panjat-pinang/`):** Spesifikasi masih menyatu di 1 berkas lama `docs/SRS-PANJAT-PINANG.md`.
2. **Terlalu ATM Warung Bakso pada Nama & Efek Gift (`games/panjat-pinang/gifts.ts`):** Daftar gift unggulan Panjat Pinang masih menjiplak nama/tema Warung Bakso (`Cabai`, `Donat`, `Corgi`, `Parfum`, `Kacamata`, `Es Krim`). **WAJIB diganti total menjadi identitas 100% NON-MAKANAN & orisinal Lomba 17-an** memakai gift resmi dari Katalog 46 Gift TikTok: **T1 `🪙 Nusantara Coin` (Kapur Tangan & Antre)**, **T2 `🍾 Botol Harapan` (Jalur VIP #1–#2 + Perisai)**, **T3 `🧢 Topi` (Topan & Ember Oli)**, **T4 `🎉 Konfeti` / `🔥 Api Unggun` (Panggung 17-an 360° & Obor Bakar Oli)**, **T5 `🎆 Kembang Api` / `🏆 Juara` (Tangga Bambu & Roket Puncak)**, **T6 `🏛️ Bundaran HI` (Pesta Kemerdekaan Puncak!)**, sambil tetap menerima seluruh 46 gift berdasarkan tier koin (*zero lost coins*).
3. **Safe Zone HP `9:19.5` Belum Terkalibrasi (`apps/renderer-panjat/style.css`):**
   - Margin kiri-kanan masih `2%–2.4%` (rawan terpotong crop `6%` di layar HP panjang `9:19.5` / `9:20`).
   - `.pp-queue` berada di `bottom: 8.6%; right: 2.4%` (terlalu rendah, tertabrak bar `Ketik...` & tombol Gift bawah HP `0%–12%`).
   - `.pp-phase` di `top: 12.8%` menempel bar `Peringkat Harian / Galeri` HP (`0%–13.5%`).
4. **Belum Ada Papan Panduan 2-Kolom + Perintah Angka `1–6` Khas 17-an:** Penonton di HP perlu panduan super cepat (`1=PINANG`, `2=NAIK`, `3=LICIN`, `4=KAPUR`, `5=JOGET`, `6=HUJAN` + gimmick lucu `CURANG/PROTES`) berdampingan dengan ringkasan 6-Tier Gift Helper vs Troll.
5. **`totalLikes` & Akurasi Carry Poin + Integrasi S.A.N.J.U.N.G. `S27`:** Belum ada `totalLikes` kumulatif utuh, *carry* poin Like, dan jembatan database S.A.N.J.U.N.G. lintas-game (MC Panjat Pinang + Warga Desa).
6. **Batas Baris `games/panjat-pinang/play.ts` (`851` baris):** Sudah melewati ambang modularisasi `>= 850` baris — setiap penambahan logika baru **WAJIB** diekstrak ke modul terpisah (`hype-speech.ts`).

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (<1.000) | Estimasi Dampak | Strategi Modularisasi |
| :--- | :---: | :---: | :---: | :--- |
| `games/panjat-pinang/play.ts` | **851** | **149** | **+15 s/d +25** (target ≤ 880) | **MODULARISASI PROAKTIF:** Ekstrak akumulator Like/Poin + jembatan S.A.N.J.U.N.G. ke `games/panjat-pinang/hype-speech.ts`. |
| `games/panjat-pinang/hype-speech.ts` *(Baru)* | 0 | 1.000 | **+90 s/d +120** | Akumulator `totalLikes` + *carry* poin per penonton + orkestrator dialog MC/Warga untuk `CROWN_COUP`, `SNIPING`, `HYPE_BURST`, `GOLDEN/FEVER`, dan gimmick `PROTES/CURANG`. |
| `games/panjat-pinang/gifts.ts` | 120 | 880 | **+25** | Tambahkan `visualKeyForPanjatResolved()` memetakan seluruh 46 gift 6-Tier (`T1`–`T6`) ke 14 visual key 3D aktif (`PANJAT_GIFTS`). |
| `games/panjat-pinang/phrases.ts` | 188 | 812 | **+30** | Tambahkan parser angka cepat `1–6` (`parsePanjatMenuNumber`) & deteksi gimmick 17-an (`PROTES/CURANG/LICIK`). |
| `apps/renderer-panjat/style.css` | 135 | 865 | **+25** | Kalibrasi penuh ke `TIKTOK_STUDIO_STANDARD` (atas `>= 13.8%`, margin samping `6%`, `.pp-queue` kanan-bawah `bottom: 13%; right: 6%`, kiri-bawah 100% kosong). |
| `apps/renderer-panjat/hud.ts` | 346 | 654 | **+15** | Sinkronisasi status Papan Panduan 17-an & guard zona aman. |
| `docs/srs/panjat-pinang/` *(6 berkas baru)* | 0 | — | **6 berkas** | `README.md` + `01`–`05` mengikuti struktur standar identik dengan `docs/srs/warung-bakso/`. |
| `tests/panjat-standard-sync.test.ts` *(Baru)* | 0 | 1.000 | **+120** | Suite TDD untuk gift 6-Tier → 3D, menu angka `1–6`, `totalLikes`/carry poin, dan Safe Zone HP `9:19.5`. |

---

## 3. Arsitektur & Diagram Alur Standarisasi Panjat Pinang

```mermaid
flowchart TD
  STD["Standar Permanen LivePlay\n(packages/game-sdk)"] --> Z["tiktok-safe-zone.ts\n1080x1920 · margin 6% · top 13.5% · bottom 12%"]
  STD --> G["gift-catalog.ts\n46 Gift 6-Tier (1-44.999 koin)"]
  STD --> D["SRS Template 5 Bagian\ndocs/srs/<gameId>/"]

  G --> PG["games/panjat-pinang/gifts.ts\nvisualKeyForPanjatResolved() -> 14 Adegan 3D"]
  Z --> PR["apps/renderer-panjat/style.css & hud.ts\nSafe Zone HP 9:19.5 + Papan Lomba 17-an"]
  D --> PS["docs/srs/panjat-pinang/\nREADME + 01..05 (terindeks di docs/SRS.md)"]

  EV["Event Panjat Pinang\n(1-6 / PINANG / NAIK / LICIN / LIKE / FOLLOW / GIFT)"] --> HS["games/panjat-pinang/hype-speech.ts\ntotalLikes + carry poin + SANJUNG 17-an"]
  HS --> TTS["TTS 2-Peran (MC + Warga Desa)\n+ Log Terminal [Animasi] & anim=<id>"]
```

### Peta 5 Bagian SRS Khusus Panjat Pinang (`docs/srs/panjat-pinang/`)
1. `README.md` — Indeks Master + peta lengkap seluruh berkas `games/panjat-pinang/` (9+ berkas) & `apps/renderer-panjat/` (16 berkas).
2. `01-gameplay-tiang-oli-antrean-fase.md` — Fisika tiang 15m (`physics.ts`), kadar oli, cliffhanger 1 tangan, antrean 8 slot reguler/VIP (`queue.ts`), 4 fase lomba 17-an (`pacing.ts`), dan penutupan sesi.
3. `02-parser-chat-angka-emote-cuaca.md` — Normalisasi teks Unicode, parser `PINANG/NAIK/LICIN/KAPUR/KELUAR`, pintasan angka `1–6`, gimmick `PROTES/CURANG`, emote penonton, dan vote cuaca.
4. `03-gift-6tier-hype-dan-animasi-3d.md` — Pemetaan 46 gift 6-Tier → 14 adegan 3D (`Helper` vs `Troll`), Tangki Hype V3 (`Wave`, `overflowBank`, `sniping`, 3 Signature Bypass), akurasi `totalLikes` + *carry* poin, dan `Poin Gift` tunggal.
5. `04-visual-3d-kamera-hud-dan-zona-aman.md` — Arena 17-an 3D (`arena.ts`, `pole.ts`, `climber.ts`, `comedy-props.ts`), 4 mode kamera sinkron LIVE Studio (`POST /api/camera`), HUD `1080×1920`, Safe Zone HP `9:19.5`, dan `?safezone=1`.
6. `05-dialog-mc-sanjung-dan-audio-tts.md` — Komentator MC + Warga Desa 2-peran (`tts-panjat.ts`), integrasi S.A.N.J.U.N.G. lintas-game (`S27`), Ambience sinkron (`/angin.mp3`, `/hujan.mp3`), dan SFX 17-an.

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi Standar SRS Panjat Pinang (`docs/srs/panjat-pinang/`)
- [x] Arsipkan berkas rencana kerja ke `docs/plans/plan_standarisasi_panjat_pinang.md` dan commit ke `origin/dev`.
- [ ] Buat folder `docs/srs/panjat-pinang/` berisi `README.md` dan 5 berkas SRS (`01`–`05`) berdasarkan audit kode aktual Panjat Pinang.
- [ ] Perbarui `docs/SRS.md` agar mengindeks `docs/srs/panjat-pinang/README.md` sejajar dengan `docs/srs/warung-bakso/README.md`.
- [ ] Commit pembaruan SRS (`docs(srs): buat SRS khusus 5 bagian panjat-pinang`) sebelum menyentuh kode aplikasi.

### Fase 2: TDD Pre-Flight (Tulis Tes Gagal Dahulu)
- [ ] Buat `tests/panjat-standard-sync.test.ts` yang menguji:
  - [ ] Pemetaan 46 gift 6-Tier (`nasi-uduk`, `es-teh`, `tumpeng`, `jet`, `bundaran-hi`, `universe`) → 14 visual key 3D aktif di `resolvePanjatGift()`.
  - [ ] Parser angka cepat `1–6` (`PINANG`, `NAIK`, `LICIN`, `KAPUR`, `JOGET`, `HUJAN`) & gimmick `PROTES/CURANG`.
  - [ ] Akurasi `totalLikes` kumulatif utuh + *carry* poin Like per penonton (`15 + 20 + 15 = 50` → `+1` poin).
  - [ ] Guard CSS Safe Zone HP `9:19.5` di `apps/renderer-panjat/style.css` (margin samping `>= 6%`, `.pp-queue` di `bottom >= 12%` kanan-bawah, `.pp-phase` di `top >= 13.5%`, kiri-bawah 100% kosong).
- [ ] Jalankan tes baru dan amati kegagalan (Red phase TDD).

### Fase 3: Implementasi Modular (< 1.000 Baris)
- [ ] Perbarui `games/panjat-pinang/gifts.ts` dengan `visualKeyForPanjatResolved()` untuk sinkronisasi penuh 46 gift → 14 adegan 3D.
- [ ] Perbarui `games/panjat-pinang/phrases.ts` dengan parser angka `1–6` dan gimmick `PROTES/CURANG`.
- [ ] Buat `games/panjat-pinang/hype-speech.ts` (akumulator `totalLikes` + *carry* poin + jembatan momen MC/Warga) dan integrasikan ke `games/panjat-pinang/play.ts` (jaga `play.ts` ≤ 880 baris) + daftarkan di `packaging/stage.ts`.
- [ ] Kalibrasi `apps/renderer-panjat/style.css` & `apps/renderer-panjat/hud.ts` ke `TIKTOK_STUDIO_STANDARD` (`1080×1920`, Safe Zone HP `9:19.5`, kiri-bawah 100% kosong untuk chat TikTok, kanan-bawah rapi di `bottom: 13%; right: 6%`).

### Fase 4: Validasi, Tes Regresi & Evaluasi Visual (`CHANGE-IMPACT-GATE`)
- [ ] Verifikasi metrik seluruh berkas Panjat Pinang `< 1.000` baris.
- [ ] Jalankan `tsc --noEmit` (`0` error) dan `node scripts/build.mjs` (`EXIT 0`).
- [ ] Jalankan seluruh tes Panjat Pinang (`npm run test:panjat` + `tests/panjat-standard-sync.test.ts` + `tests/camera-sync.test.ts` + `tests/packaging.test.ts`).
- [ ] Jalankan rekaman evaluasi visual + verifikasi TTS MP3 & `[Animasi]` untuk `panjat-pinang` (`recordings/panjat-pinang/`).

### Fase 5: Final Commit, Push & Verifikasi Remote
- [ ] Commit seluruh perubahan kode, tes, dan pembaruan SRS ke branch `dev`.
- [ ] Push ke `origin/dev`, cocokkan `git rev-parse HEAD` dengan `git ls-remote origin refs/heads/dev`, dan pastikan `git status -sb` bersih.
