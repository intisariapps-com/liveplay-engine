# Plan Detail: Rombak Logika Gift Menjadi Poin Akumulasi Energi (Warung Bakso Nusantara V4.1)

> [!IMPORTANT]
> **Branch Baru Aktif**: `feat/warung-bakso-v41-poin-akumulasi` (dicabangkan bersih dari `feat/panjat-pinang-3d` @ `7d179b5`).
> **Fokus Khusus (Track 1)**: **Hanya Game 1 — Warung Bakso Nusantara (`warung-bakso`)**. Game 2 (**Panjat Pinang 3D**) sengaja tidak disentuh di branch ini (`0` perubahan pada `games/panjat-pinang/` & `apps/renderer-panjat/`) agar pengerjaan terisolasi, tidak overcode, dan aman di-debug.
> **Protokol Jeda Review**: Tidak ada kode aplikasi yang diubah sebelum rencana ini disetujui.

---

## 1. Konteks, Rekam Jejak & Analisa Mendalam Blueprint ZIP V4.1 vs Kode Aktual

### Sumber Blueprint yang Dianalisa (dari `paket_lengkap_warung_bakso_v4_1_dan_panjat_pinang.zip`)
1. `blueprint_warung_bakso_v4_akumulasi_hype.md` — Mesin Akumulasi Energi (*Like + Follow + Komentar BAKSO + Gift Koin Apa Saja*) & Tangga Eskalasi 5 Level.
2. `blueprint_rombak_daftar_gift_v4_warung_bakso.md` — Perombakan Papan 13 Gift V3 menjadi **2 Baris Ramping** (*Tangki 5 Level* + *Strip Kontribusi*), **4 Tier Dampak Koin**, dan **3 Signature Bypass**.
3. `blueprint_warung_bakso_v4_1_boundary_dan_rollover.md` — 6 Kondisi Batas (*Clean Wave Rollover*, *Zero Lost Coins `overflowBank`*, *Aksi saat `FINALE_LOCK`*, *Adaptive Like & Level Scaling*, *Idle Decay 60 dtk*, dan *`SESSION_SUMMARY`*).
4. Referensi visual: `warung_bakso_tiktok_live_v4.html` *(hanya dibaca di scratch, tidak di-commit ke Git)*.

### Perbandingan Kode Aktual (`V3`) vs Arsitektur Target (`V4.1`)

| Aspek | Kode Aktual Saat Ini (`V3`) | Target Baru (`V4.1`) | Keuntungan & Dampak |
|---|---|---|---|
| **Pemicu Animasi 3D** | 13 Gift dipetakan kaku 1-ke-1 (`Petir`, `Salju`, ..., `Galaxy`). Jika tidak ada yang kirim gift spesifik, animasi jarang muncul. | **Universal Akumulasi Energi (`⚡`)**: `❤️ Like` (`+25⚡`/target), `➕ Follow` (`+40⚡`), `💬 BAKSO` (`+6⚡`), **`🎁 Gift Apa Saja` (`1 koin = +15⚡`)** mengisi **Tangki 5 Level**. | Semua animasi 3D V3 yang sudah ada (**Petir, Salju, Malam, Topan, Bakso Jumbo, Anti-Gravitasi, Corgi, Drone 360°, Money Gun, Galaxy**) tetap dipakai ulang 100% dan jauh lebih sering keluar! |
| **Daftar Menu di Layar 9:16** | Papan statis 3 baris penuh (13 kartu gift) memakan ruang langit atas. | **2 Baris Ultra-Ramping**: Baris 1 = **Tangki Eskalasi 5 Level + Wave + Cadangan `overflowBank`**; Baris 2 = **Strip Kontribusi** (`Like X/Y · Follow +40⚡ · Gift 1k=+15⚡`). | Terbaca `< 1,5 detik`, langit atas lebih lega, ramah penonton FYP baru. |
| **Gift Ikonik Langsung** | Semua 13 gift punya pemicu masing-masing. | **4 Tier Koin** (*Receh 1–9k*, *Lompat Level 10–49k*, *Chain Reaction 50–299k*, *Sultan Overdrive 300–1000k*) + **3 Signature Bypass** (`🌶️ Cabai 1k`, `🎥 Kacamata 199k`, `🐶 Corgi 299k`) yang memicu efek instan **sekaligus** mengisi tangki! | Komedi & kontrol sutradara instan tetap hidup tanpa daftar panjang. |
| **Saat Tembus Batas Maksimal** | Bar `FEVER 2×` (`0–100%`) reset mentah tanpa cadangan sisa koin; `likeGoal` statis `500`. | **Wave Rollover + `FINALE_LOCK` (6 dtk) + `overflowBank` (`160⚡/dtk`) + Adaptive Scaling (`×1,45` Like maks `1.000`, `+12%` ambang level maks `2×`) + Idle Decay (`-20%` per 60 dtk)**. | **Zero Lost Coins** untuk Sultan (sisa koin mengalir jadi *Chain Reaction* di Wave berikutnya), skor & Takhta `#1` **TIDAK reset** antar-Wave! |
| **Kudeta Takhta & Sniping** | Mahkota emas 3D di `#1`, belum ada efek khusus zona 85%–99% & banner kudeta. | **Zona Sniping 85%–99%** (bar berkedip kuning-merah `🔥 TINGGAL DIKIT LAGI!`), kredit **`⚡ Penentu Ledakan` (*Last-Hit*)**, dan banner **`👑 TAKHTA BARU!`** saat peringkat `#1` berganti. | Mendorong saweran receh 1–5 koin di detik kritis & persaingan Sultan. |
| **Penutupan Sesi (`SESSION_SUMMARY`)** | Sudah ada **Rolling Shutter 30 dtk** (`apps/renderer/closing.ts`) + Auto-Kill LIVE Studio. | Diperkaya menampilkan **Total Wave**, **Total Porsi**, & **MVP Sultan Bakso #1** di Plakat Tutup yang sudah ada. | Konsisten 100% dengan tirai penutup yang sudah teruji! |

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

Seluruh logika inti V4.1 diekstrak ke modul baru **`games/warung-bakso/hype-tank.ts`** dan **`apps/renderer/hype-hud.ts`** agar berkas yang sudah ada (`play.ts` 525 baris, `hud.ts` 495 baris) tetap ramping jauh di bawah **1.000 baris**:

| Berkas Target | Status | Baris Saat Ini | Sisa Kuota (<1.000) | Estimasi Dampak | Estimasi Akhir |
|---|---|---:|---:|---:|---:|
| `games/warung-bakso/hype-tank.ts` | **Baru (Core V4.1)** | 0 | 1.000 | +230 | ~230 |
| `games/warung-bakso/gifts.ts` | Modifikasi | 105 | 895 | +45 / -5 | ~145 |
| `games/warung-bakso/preset.ts` | Modifikasi | 52 | 948 | +8 / -2 | ~58 |
| `games/warung-bakso/play.ts` | Modifikasi | 525 | 475 | +95 / -20 | ~600 |
| `packages/client/index.ts` | Modifikasi | 80 | 920 | +28 / -0 | ~108 |
| `apps/renderer/hype-hud.ts` | **Baru (HUD V4.1)** | 0 | 1.000 | +180 | ~180 |
| `apps/renderer/hud.ts` | Modifikasi | 495 | 505 | +25 / -10 | ~510 |
| `apps/renderer/index.ts` | Modifikasi | 479 | 521 | +18 / -4 | ~493 |
| `apps/renderer/closing.ts` | Modifikasi | 168 | 832 | +10 / -2 | ~176 |
| `apps/renderer/style.css` | Modifikasi | 80 | 920 | +42 / -0 | ~122 |
| `apps/dashboard/games/warung-bakso/workspace.tsx` | Modifikasi | 271 | 729 | +55 / -20 | ~306 |
| `packaging/stage.ts` | Modifikasi | 29 | 971 | +1 / -0 | 30 |
| `tests/hype-tank.test.ts` | **Baru (TDD)** | 0 | 1.000 | +180 | ~180 |
| `tests/warung-v41-hud.test.ts` | **Baru (TDD)** | 0 | 1.000 | +120 | ~120 |

*(0 berkas di `games/panjat-pinang/` maupun `apps/renderer-panjat/` disentuh!)*

---

## 3. Arsitektur & Diagram Alur Mesin Akumulasi Energi V4.1

```mermaid
flowchart TD
    L["❤️ Tap Like (+25⚡/target adaptif)"] --> TANK["games/warung-bakso/hype-tank.ts"]
    F["➕ Follow (+40⚡, +2🍜)"] --> TANK
    C["💬 Komentar BAKSO (+6⚡, +1🍜)"] --> TANK
    G["🎁 Gift Apa Saja (N koin = N×15⚡, N×2🍜)"] --> SIG{"Cek 3 Signature Bypass?"}
    SIG -->|"Cabai / Kacamata / Corgi"| INST["Trigger Efek 3D Instan (Tidak hilang)"]
    INST --> TANK
    SIG -->|"Gift Lainnya"| TANK

    TANK --> LOCK{"Sedang FINALE_LOCK (6 dtk)?"}
    LOCK -->|"Ya"| OVF["Simpan ke overflowBank ⚡ (Zero Lost Coins)"]
    LOCK -->|"Tidak"| ADD["Tambah energy + cek ambang Lv.1..Lv.5"]
    ADD -->|"Tembus Lv.1..Lv.4"| Q["Antrekan Ledakan 3D + Kredit ⚡ Last-Hit"]
    ADD -->|"Tembus Lv.5 (Grand Finale)"| FIN["Masuk FINALE_LOCK 6 dtk + Galaxy + FEVER 2× 15 dtk + Sisa -> overflowBank"]
    FIN -->|"Selesai 6 dtk"| WAVE["Wave +1 -> Reset Tangki Lv.1..5 (Skor Sultan TETAP!) -> Alirkan overflowBank 160⚡/dtk"]
```

---

## 4. Pembagian Pengerjaan Bertahap (5 Bagian Khusus · Fokus Warung Bakso Dulu)

Setiap bagian di-uji TDD (`npm run test:warung` + `npm run test:core`), di-build, lalu **di-commit & di-push terpisah** ke `origin/feat/warung-bakso-v41-poin-akumulasi` agar mudah di-debug!

### 🔹 Bagian 1 — Fondasi SRS V4.1 & Core Domain `hype-tank.ts` (TDD Murni)
- [ ] Perbarui `docs/SRS.md` (Auto-SRS + Auto-Commit) mendokumentasikan spesifikasi `S16 · Warung Bakso V4.1 Akumulasi Energi, Wave Rollover, Overflow Bank & 4 Tier Koin`.
- [ ] Tulis TDD Red di `tests/hype-tank.test.ts` mencakup seluruh 6 kondisi batas V4.1:
  - [ ] Rumus konversi energi (`Like +25⚡`, `Follow +40⚡`, `BAKSO +6⚡`, `Gift N koin × 15⚡`).
  - [ ] Tangga 5 Level (`100 / 300 / 700 / 1.500 / 3.000 ⚡`) + scaling Wave (`+12%`/wave, cap `2×`) + kredit *Last-Hit Finisher* + Zona Sniping (`85%–99%`).
  - [ ] *Clean Wave Rollover* + **`FINALE_LOCK` (6,0 detik)** + **`overflowBank`** (gift besar `500 koin = +7.500⚡` menyimpan sisa tanpa hangus, lalu mengalir `160⚡/detik` di Wave berikutnya memicu *Chain Reaction* beruntun!).
  - [ ] Aksi masuk selama `FINALE_LOCK` masuk `overflowBank` (energi) & langsung dihitung `2×` FEVER (porsi).
  - [ ] *Adaptive Like Scaling* (`round(50 × 1.45^(wave-1))`, maks `1.000`) & *Idle Decay* (`-20%` tiap `60 detik` sepi, lantai `50`).
- [ ] Implementasikan `games/warung-bakso/hype-tank.ts` & perbarui `packaging/stage.ts` agar semua tes `tests/hype-tank.test.ts` lulus 100%.
- [ ] Commit & push Bagian 1 ke `origin/feat/warung-bakso-v41-poin-akumulasi`.

### 🔹 Bagian 2 — Integrasi `play.ts`, 4 Tier Koin, 3 Signature Bypass & Kudeta Takhta
- [ ] Perbarui `games/warung-bakso/gifts.ts` menambahkan konstanta **4 Tier Koin V4** (`V4_TIERS`) & **3 Signature Bypass** (`chili`, `drone`, `corgi`) serta konfigurasi nilai energi/porsi V4.1.
- [ ] Perbarui `packages/client/index.ts` menambahkan kontrak opsional `hype?: { wave, energy, nextThreshold, levelThresholds, unlockedLevels, overflowBank, finaleLockSec, sniping, likeCount, likeTarget, lastFinisher?, crownCoup? }` dan `giftMode?: 'v4-hype' | 'v3-legacy'`.
- [ ] Perbarui `games/warung-bakso/preset.ts` (tambahkan `giftMode?: 'v4-hype' | 'v3-legacy'`, default `'v4-hype'`) & `games/warung-bakso/play.ts`:
  - [ ] Hubungkan `LIKE`, `FOLLOW`, `COMMENT (BAKSO)`, dan `GIFT` (koin asli TikFinity `e.data.coins` atau estimasi simulator) ke `hypeTank`.
  - [ ] Jalankan efek instan **3 Signature Bypass** (`Cabai`, `Kacamata 360°`, `Corgi`) + tetap setor energi ke tangki.
  - [ ] Petakan ledakan **Lv.1 → Lv.5** ke adegan 3D V3 yang sudah ada (Lv.1: `chili`/`lightning`/`coffee` turbo, Lv.2: `snow`/`nightparty`/`giantbakso`, Lv.3: `tornado`, Lv.4: `antigrav`+`corgi`+`drone`, Lv.5: `galaxy`+`moneygun`+FEVER `2×` 15 dtk).
  - [ ] Tambahkan deteksi **Kudeta Takhta (`👑 TAKHTA BARU!`)** saat peringkat `#1` `scores` berubah, dan pastikan `scores` + `servedTotal` **TIDAK reset** saat `Wave +1` (hanya reset saat `Reset Sesi`).
- [ ] Verifikasi seluruh tes `npm run test:warung` + `npm run test:core` lulus (tambahkan tes integrasi di `tests/hype-tank.test.ts`).
- [ ] Commit & push Bagian 2 ke `origin/feat/warung-bakso-v41-poin-akumulasi`.

### 🔹 Bagian 3 — Rombak HUD 9:16 Warung Bakso V4.1 (`apps/renderer/hype-hud.ts`, `hud.ts`, `closing.ts`)
- [ ] Buat modul baru `apps/renderer/hype-hud.ts` (ramping & modular):
  - [ ] **Baris 1 (Tangki Eskalasi 5 Level)**: lencana `WAVE N`, target berikutnya (`Menuju Lv.3 · Donat Topan 540/700 ⚡`), pil **`+X⚡ Cadangan`** (saat `overflowBank > 0`), bar progres gradasi dengan efek kedip kuning-merah **Zona Sniping (85%–99% · `🔥 TINGGAL DIKIT LAGI!`)**, dan 5 indikator milestone `Lv.1..Lv.5`.
  - [ ] **Baris 2 (Strip Kontribusi 1 Baris)**: `❤️ Like 18/50 (+25⚡) · ➕ Follow (+40⚡) · 🎁 Gift 1k = +15⚡`.
  - [ ] Banner Spotlight khusus: **`⚡ @Nama PENENTU LEDAKAN [LEVEL]!`** & **`👑 TAKHTA BARU! @Nama`**.
- [ ] Perbarui `apps/renderer/hud.ts`, `index.ts`, & `style.css`: saat `giftMode === 'v4-hype'`, tampilkan HUD 2 baris V4.1 (menggantikan papan 13 gift lama yang padat di langit atas!) sambil menjaga plang warung & wajah koki 100% bersih; tetap kompatibel dengan `v3-legacy` bila operator memilih mode klasik.
- [ ] Perbarui `apps/renderer/closing.ts` agar Plakat Tutup (`SESSION_SUMMARY`) juga menampilkan **Total Wave** & **MVP Sultan Bakso #1**.
- [ ] Tulis & luluskan `tests/warung-v41-hud.test.ts` + periksa `scripts/check-ui-symmetry.mjs`.
- [ ] Commit & push Bagian 3 ke `origin/feat/warung-bakso-v41-poin-akumulasi`.

### 🔹 Bagian 4 — Pembaruan Dashboard Workspace Warung Bakso V4.1 (Zero-Scroll)
- [ ] Perbarui `apps/dashboard/games/warung-bakso/workspace.tsx` (tetap 100% zero-scroll pada `1440×900` & `1366×768`):
  - [ ] Tambahkan strip **Status Tangki V4.1** di workspace (`Wave`, `Energi / Target`, `Cadangan Overflow`, `Like X/Y`).
  - [ ] Tambahkan tombol uji cepat **4 Tier Koin V4.1** (*Receh 1k*, *Lompat Lv 30k*, *Chain 199k*, *Sultan 500k*) & **3 Signature Bypass** (*🌶️ Cabai*, *🎥 Kacamata*, *🐶 Corgi*) + tombol `+50 Like` & `+Follow` untuk simulasi keroyokan penonton!
  - [ ] Pertahankan kompatibilitas `GiftSequencePanel` & 1 kolom perintah (`#1..#13`, `/like`, `/follow`, `bakso`) serta opsi pemilih mode `V4.1 Akumulasi (Bawaan)` / `V3 Klasik 13 Gift` di tab **Aturan Live**.
- [ ] Commit & push Bagian 4 ke `origin/feat/warung-bakso-v41-poin-akumulasi`.

### 🔹 Bagian 5 — Validasi Penuh, Rekaman Video Demo V4.1 & Sign-Off
- [ ] Jalankan seluruh gerbang validasi: `npm run check`, `npm run build`, `npm test` (100% lulus termasuk zero regresi `panjat-pinang` & `game-switcher`), `npm run e2e`, `node scripts/check-ui-symmetry.mjs`, dan audit zero-scroll `1440×900` & `1366×768`.
- [ ] Rekam video demo 9:16 lengkap (**MP4 H.264**) membuktikan seluruh siklus V4.1:
  1. Gotong royong `Like + Follow + BAKSO` mengisi Tangki Lv.1 → Lv.2.
  2. Zona Sniping `85%–99%` + Gift receh merebut *Last-Hit* Lv.3 Topan Bakso.
  3. Signature Bypass (`🌶️ Cabai`, `🐶 Corgi`, `🎥 Kacamata 360°`).
  4. Sultan mengirim `Money Gun 500k (+7.500⚡)` → tembus **Lv.5 Grand Finale Galaxy + FEVER 2× (`FINALE_LOCK 6 dtk`)** + sisa masuk **`overflowBank`** → rollover **Wave 2** dengan *Chain Reaction* otomatis tanpa mereset takhta **👑 Sultan Bakso**!
- [ ] Audit batas `< 1.000` baris seluruh berkas (`0` pelanggaran), perbarui `docs/STATUS.md`, commit & push final ke `origin/feat/warung-bakso-v41-poin-akumulasi`.

---

### 📌 Catatan Track 2 (Setelah Warung Bakso V4.1 Selesai & Teruji)
- Setelah seluruh Bagian 1–5 untuk **Warung Bakso Nusantara** dinyatakan stabil oleh pemilik, barulah kita buka diskusi/plan terpisah untuk menentukan apakah **Panjat Pinang 3D** perlu penyesuaian serupa atau tetap pada sistem 14 Gift Helper vs Troll + Antrian Rose/VIP yang sudah `v1.0.0`.
