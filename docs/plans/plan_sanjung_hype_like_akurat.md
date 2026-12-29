# Plan Detail: Akurasi Jumlah/Total Like & Poin + Integrasi Hype V4.1 ke S.A.N.J.U.N.G. (`warung-bakso`)

> **Target Game:** `warung-bakso` (`v5.0.0-beta.2`) · **Branch Kerja:** `dev`  
> **Prinsip Utama:** *Zero Lost Likes/Points*, *Single Source of Truth* untuk angka yang diucapkan S.A.N.J.U.N.G., dan kepatuhan ketat `< 1.000` baris per berkas.

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline*)

### Apa yang Sudah Selesai Sebelumnya
1. **Sinkronisasi Gift 6-Tier → 13 Adegan 3D (`bbeec80`):** Seluruh 46 gift (`1–44.999` koin) dipetakan deterministik ke 13 visual key 3D aktif (`visualKeyForResolved()`).
2. **SRS Khusus Warung Bakso (`docs/srs/warung-bakso/`):** 5 bagian SRS + indeks master aktif dengan aturan wajib update di `AGENTS.md`.
3. **Penghapusan Overlay `.hype-hud` Kiri-Bawah (`a5a416d`):** Kotak `WAVE 1` kiri-bawah dihapus agar tidak menabrak kartu `👑 Sultan Bakso` & kolom komentar TikTok, sementara mesin backend `hype-tank.ts` tetap aktif 100%.

### Temuan Akar Masalah (RCA) dari Audit Kode Aktual
1. **Total Like Sesi Tidak Pernah Disimpan Utuh:**
   - Di `games/warung-bakso/play.ts`, `likeProgress` selalu di-modulo reset ke `0` setiap kelipatan `500` (`likeProgress %= LIKE_TARGET`), dan `batchLikes` di-reset ke `0` setiap `28` detik (`ROUTINE_MS`).
   - Di `games/warung-bakso/hype-tank.ts`, `likeCount` terus dikurangi (`likeCount -= likeTarget`) setiap mencapai target reward.
   - **Akibat:** Tidak ada angka `totalLikes` kumulatif sesi yang akurat untuk ditampilkan atau diucapkan S.A.N.J.U.N.G.
2. **Like Belum Memberi Poin Akurat ke Papan Skor (`Sultan Bakso`):**
   - `FOLLOW` memberi `+2` poin (`followBowls`), `GIFT` memberi `+2` poin/koin (`coinToBowls`), `BAKSO` memberi `+1` poin saat selesai makan, tetapi **`LIKE` memberi `0` poin** meskipun penonton tap layar ratusan kali.
   - Jika konversi Like → Poin dilakukan naif (`Math.floor(event.count / 50)`), tap kecil-kecil (`15 + 20 + 15 = 50`) akan **hangus**! Wajib menggunakan **akumulator sisa (*carry/remainder*) per penonton**.
3. **4 Momen Hype V4.1 Belum Terhubung ke S.A.N.J.U.N.G.:**
   - Seed `CROWN_COUP` dan `SNIPING` sudah ada di `dialogue-seed.ts`, tetapi **belum pernah dipanggil** di `play.ts`.
   - Ledakan `queueHypeBursts` (`Lv.1 → Lv.5` / Wave Rollover) dan aktivasi `FEVER 2×` hanya menampilkan visual tanpa dialog lisan Koki S.A.N.J.U.N.G.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (<1.000) | Estimasi Dampak | Strategi Modularisasi |
| :--- | :---: | :---: | :---: | :--- |
| `games/warung-bakso/play.ts` | **989** | **11** | **-15 s/d +5** (target ≤ 985) | **WAJIB MODULARISASI:** Ekstrak logika dialog Hype/Crown/Fever & akumulator Like/Poin ke berkas baru `hype-speech.ts` agar `play.ts` tetap aman < 1.000 baris. |
| `games/warung-bakso/hype-speech.ts` *(Baru)* | 0 | 1.000 | **+95 s/d +130** | Modul khusus: (1) penghitung Like & konversi Poin berbasis *carry* akurat, (2) pemicu S.A.N.J.U.N.G. untuk `CROWN_COUP`, `SNIPING`, `Hype Burst`, `FEVER 2×` dengan cooldown anti-spam. |
| `games/warung-bakso/hype-tank.ts` | 235 | 765 | **+5** | Tambah konstanta `likePerPoint: 50` (atau ekspor di `HYPE_RULES_V41`) agar satu sumber kebenaran dengan `play.ts`. |
| `games/warung-bakso/types.ts` | 53 | 947 | **+2** | Tambah field `totalLikes?: number` pada snapshot `Restaurant`. |
| `games/warung-bakso/dialogue-seed.ts` | 200 | 800 | **+15** | Tambah seed ringan khusus `HYPE_BURST` / `FEVER_ACTIVE` (atau subIntent di `RANDOM_EVENT`/`EGO_SPARK`) + pastikan template `LIKE_STREAK`/`ROUTINE_SUMMARY` mendukung angka akurat. |
| `games/warung-bakso/dialogue-engine.ts` | 98 | 902 | **+5** | Pastikan variabel `{totalLikes}`, `{userLikes}`, `{points}`, `{level}`, `{wave}` terinterpolasi rapi dengan pemisah ribuan Indonesia (`id-ID`). |
| `tests/warung-hype-sanjung-accuracy.test.ts` *(Baru)* | 0 | 1.000 | **+120** | Suite TDD khusus verifikasi akurasi `totalLikes`, *carry* poin Like (`15+20+15 = 50 -> +1 poin`, FEVER `2×`), dan 4 pemicu S.A.N.J.U.N.G. |

---

## 3. Arsitektur & Diagram Alur Akurasi Like/Poin + S.A.N.J.U.N.G.

```mermaid
flowchart TD
  EV["Event Masuk\n(LIKE / FOLLOW / CHAT / GIFT)"] --> ACC["Akumulator Like & Poin\n(hype-speech.ts)"]
  
  subgraph AKURASI["1. Single Source of Truth (Zero Lost Likes)"]
    ACC --> TL["totalLikes += count\n(kumulatif sesi, tak pernah di-modulo)"]
    ACC --> UL["userLikes[id] += count\nlikeCarry[id] += count"]
    UL --> CONV{"likeCarry >= 50?"}
    CONV -- Ya --> PTS["awarded = floor(carry / 50)\nlikeCarry %= 50\naddScore(id, user, awarded)"]
    CONV -- Tidak --> WAIT["Simpan sisa carry\n(tidak hangus)"]
  end

  EV --> HT["Tangki Hype V4.1\n(hype-tank.ts)"]
  PTS --> CC{"Pemimpin #1\nberubah?"}
  CC -- Ya --> SAY_CC["S.A.N.J.U.N.G.\nsay('CROWN_COUP', {name, points})"]

  HT --> SNIP{"Masuk zona\nsniping >=85%?"}
  SNIP -- "Ya (cooldown 35d)" --> SAY_SN["S.A.N.J.U.N.G.\nsay('SNIPING', {name, level, wave})"]

  HT --> BURST{"Ada HypeBurst\nLv.1..Lv.5?"}
  BURST -- Ya --> SAY_HB["S.A.N.J.U.N.G.\nUmumkan Penentu Ledakan\n& Wave Rollover"]
  BURST -- "Lv.5 Finale" --> FEV["FEVER 2x Aktif\n-> S.A.N.J.U.N.G. FEVER"]
```

### Rumus Akurasi yang Ditetapkan (`HYPE_RULES_V41`)
1. **Total Like Sesi (`totalLikes`):** Setiap `LIKE` (`count > 0`) menambah `totalLikes += Math.floor(count)` secara utuh, diekspos di `snapshot.totalLikes`.
2. **Poin Like per Penonton (`likePerPoint = 50`):**
   - Setiap `50` like terakumulasi dari penonton yang sama (lintas banyak tap kecil, mis. `15 + 20 + 15`) → menghasilkan `+1` poin dasar ke papan **👑 Sultan Bakso** (`addScore`).
   - Saat **FEVER 2×** aktif, `addScore` otomatis menggandakan menjadi `+2` poin per `50` like.
   - Menghormati toggle tunggal `activePreset.giftPoints` / aturan skor agar tidak bisa di-exploit spam 1 tap = 1 poin.
3. **4 Pemicu S.A.N.J.U.N.G. dengan Cooldown Anti-Spam:**
   - **`CROWN_COUP`:** Dipicu saat `#1 Sultan Bakso` berganti (`addScore`) dengan cooldown `15` detik.
   - **`SNIPING`:** Dipicu 1× per level (atau cooldown `35` detik) saat `hype.snapshot().sniping` berubah dari `false → true`.
   - **`HYPE_BURST` (Lv.1–Lv.5 / Wave Finale):** Dipicu di `queueHypeBursts` untuk burst tertinggi pada batch tersebut (agar tidak menumpuk suara saat *chain reaction* 3 level sekaligus).
   - **`FEVER 2×`:** Dipicu 1× saat `feverRemainingMs` bertransisi dari `0 → 15.000 ms`.
4. **Sapaan Like Akurat:**
   - `LIKE` / `LIKE_STREAK` / `ROUTINE_SUMMARY` menerima `{count, totalLikes, userLikes, points}` sehingga ucapan Koki akurat sesuai jumlah tap & total like sesi.

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Pembaruan Spesifikasi (SRS) & Arsip Plan
- [x] Arsipkan berkas rencana kerja ke `docs/plans/plan_sanjung_hype_like_akurat.md` dan commit ke `origin/dev`.
- [ ] Perbarui `docs/srs/warung-bakso/03-gift-6tier-hype-dan-animasi-3d.md` dengan rumus `likePerPoint = 50` (berbasis *carry* per penonton) dan `totalLikes` sesi.
- [ ] Perbarui `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md` dengan peta 4 pemicu S.A.N.J.U.N.G. (`CROWN_COUP`, `SNIPING`, `HYPE_BURST`, `FEVER 2×`) beserta cooldown dan variabel numerik akurat.
- [ ] Commit pembaruan SRS (`docs(srs): ...`) sebelum menyentuh kode aplikasi.

### Fase 2: TDD Pre-Flight (Tulis Tes Gagal Dahulu)
- [ ] Buat `tests/warung-hype-sanjung-accuracy.test.ts` berisi pengujian terisolasi (SQLite `:memory:`):
  - [ ] Uji akumulasi `totalLikes` lintas `> 500` like tidak pernah ter-reset oleh modulo `LIKE_TARGET`.
  - [ ] Uji *carry/remainder* konversi Like → Poin: tap `15 + 20 + 15` dari user sama menghasilkan tepat `+1` poin (`+2` saat `FEVER 2×`), tanpa hangus.
  - [ ] Uji pemicu S.A.N.J.U.N.G. `CROWN_COUP` saat `#1 Sultan Bakso` direbut user lain.
  - [ ] Uji pemicu S.A.N.J.U.N.G. `SNIPING` saat energi Hype menembus `≥ 85%` (dan tidak spam pada tap berikutnya).
  - [ ] Uji pemicu S.A.N.J.U.N.G. `HYPE_BURST` (pemicu dari Like/Follow/Gift) dan `FEVER 2×` saat aktif pertama kali.
- [ ] Jalankan tes baru dan amati kegagalan (Red phase TDD).

### Fase 3: Implementasi Modular (< 1.000 Baris)
- [ ] Tambahkan `likePerPoint: 50` di `HYPE_RULES_V41` (`games/warung-bakso/hype-tank.ts`) dan `totalLikes?: number` di `games/warung-bakso/types.ts`.
- [ ] Buat modul baru `games/warung-bakso/hype-speech.ts` (penghitung `totalLikes` + *carry* poin per user + orkestrator pemicu S.A.N.J.U.N.G. untuk `CROWN_COUP`, `SNIPING`, `HYPE_BURST`, `FEVER 2×`).
- [ ] Tambahkan dukungan interpolasi `{totalLikes}`, `{userLikes}`, `{points}`, `{level}`, `{wave}` di `games/warung-bakso/dialogue-engine.ts` dan seed kalimat `HYPE_BURST` / `FEVER` di `games/warung-bakso/dialogue-seed.ts`.
- [ ] Integrasikan `hype-speech.ts` ke `games/warung-bakso/play.ts` sambil menjaga total baris `play.ts` **≤ 985 baris** (`< 1.000`).

### Fase 4: Validasi & Pengujian Menyeluruh (`CHANGE-IMPACT-GATE`)
- [ ] Verifikasi jumlah baris seluruh file yang disentuh `< 1.000` baris.
- [ ] Jalankan `tsc --noEmit` (target: `0` error).
- [ ] Jalankan `node scripts/build.mjs` (target: `EXIT 0`).
- [ ] Jalankan unit test: `warung-hype-sanjung-accuracy.test.ts`, `hype-tank.test.ts`, `warung-v41-hud.test.ts`, `warung-menu-book.test.ts`, `hud.test.ts`, `cta-regression.test.ts`, `packaging.test.ts` (target: 100% lulus).

### Fase 5: Final Commit, Push & Verifikasi Remote
- [ ] Commit seluruh perubahan kode & tes ke branch `dev`.
- [ ] Push ke `origin/dev`, cocokkan `git rev-parse HEAD` dengan `git ls-remote origin refs/heads/dev`, dan cek `git status -sb` bersih.
