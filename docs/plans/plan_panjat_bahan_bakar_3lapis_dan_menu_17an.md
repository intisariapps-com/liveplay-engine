# Plan Detail: Panjat Pinang 3D — Formula 3-Lapis Bahan Bakar & Papan Buku Menu 2-Kolom 17-an (Multi-Gaya)

> **Status:** Menunggu Persetujuan Pemilik (*Review Gate*)  
> **Branch Aktif:** `dev` (basis `e18dae5`)  
> **Target Game:** `panjat-pinang` (`games/panjat-pinang/`, `apps/renderer-panjat/`, `packages/client/panjat-pinang.ts`, `apps/dashboard/`)

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya

### Contextual Baseline
- Pada commit `d3b0390`, fitur **VIP Bundaran Bersorak + Gelembung Komentar Live**, **Batas Waktu Giliran `60` Detik**, dan **100% Tema 17-an Non-Makanan** telah lulus 54/54 unit test + 15/15 `audit:interactions` + verifikasi 1 frame 9:16.
- Pada commit `db0337e`, rencana standarisasi menu `2. Gameplay` (`Aturan Gameplay (tanpa reset)`) + pemisahan tab `3. Interaksi & S.A.N.J.U.N.G.` telah diarsipkan.
- Pada commit `e18dae5`, 4 temuan log terminal (Database S.A.N.J.U.N.G. Panjat Pinang, perbaikan simulator `Parfum`, log 15 dtk multi-game, dan gaya daftar gift) telah dicatat di `docs/STATUS.md`.
- Berdasarkan riset algoritma TikTok LIVE & psikologi manusia (*Endowment Effect*, *Agency*, *Tribal Rivalry*, *Veblen Status*, *Zeigarnik Near-Miss*), disepakati **2 peningkatan inti Panjat Pinang**:
  1. **Formula 3-Lapis Bahan Bakar (*Everyone Plays Instantly — Zero Waiting*)**:
     - **❤️ Tap Like (Bahan Bakar Mikro Instan):** Tidak lagi menunggu 50 like baru karakter bergerak! Setiap batch tap kecil (`>= 5` like) langsung memberikan **dorongan mikro (`+0.06m`) + percikan kapur tipis** (dengan batas anti-spam per detik agar tetap jauh di bawah Komentar & Gift), sementara milestone `50` like tetap memberikan bonus besar (`+25⚡` & `-8%` oli).
     - **💬 Komentar (Bahan Bakar Menengah Dua Sisi):** `NAIK`/`KAPUR` (`+0.65m`) vs `LICIN` (`-0.45m` & `+5%` oli) + `PINANG` (daftar antre).
     - **🎁 Gift (Bahan Bakar Turbo + Status VIP):** Dominasi instan (`+2m` s/d `15m` / Oli `+35%` Cliffhanger) + karakter VIP bermahkota & gelembung komentar di bundaran.
  2. **Arsitektur Multi-Gaya Daftar Menu (`giftBoardStyle`) dengan Default Gaya A — Papan Buku Menu 2-Kolom 17-an**:
     - Penonton baru langsung paham cara main & daftar gift dalam 2 detik lewat **Papan Buku Menu 2-Kolom 17-an** (Kiri: `AKSI GRATIS 1–6`, Kanan: `MENU GIFT 17-AN` 6-Tier non-makanan).
     - Dirancang **modular multi-gaya** agar ke depan host bisa mengganti gaya menu secara live (tanpa reset) dari Dashboard:
       - `book-17an` (**Gaya A — Default**): Papan Buku Menu 2-Kolom 17-an (Merah-Putih/Emas), aman Safe Zone HP `9:19.5` (`left: 6%; right: 6%`).
       - `ticker-compact` (**Gaya B**): Pita kartu 3-gift bergilir ringkas di bawah bar oli (panggung 3D lebih luas).
       - `minimal-fyp` (**Gaya C**): Hanya bar Hype `WAVE 1` + `Lv.1..Lv.5` (tanpa papan gift).

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (<1000) | Estimasi Dampak | Strategi Modularisasi & Kepatuhan |
| :--- | :---: | :---: | :---: | :--- |
| **`games/panjat-pinang/play.ts`** | **894** | **106** | **+14 baris (→ ~908 baris)** | ⚠️ `>= 850` baris — **Modularisasi Proaktif**: seluruh logika akumulator & anti-spam *Like Micro-Fuel* ditaruh di modul baru `games/panjat-pinang/like-fuel.ts` sehingga `play.ts` tetap ramping `< 915` baris! |
| `games/panjat-pinang/like-fuel.ts` *(Baru)* | 0 | 1000 | ~65 baris | ✅ Modul murni *Like Micro-Fuel* (batch `5` like → `+0.06m`, cap maks `+0.36m/detik`, zero side-effect, 100% unit-testable) |
| `games/panjat-pinang/preset.ts` | 145 | 855 | +12 baris | ✅ Tambah `giftBoardStyle?: 'book-17an' | 'ticker-compact' | 'minimal-fyp'` (default `'book-17an'`) di `PanjatPreset` & `PanjatLiveRules` |
| `packages/client/panjat-pinang.ts` | 186 | 814 | +10 baris | ✅ Tambah `PanjatGiftBoardStyle`, `giftBoardStyle`, dan `likeFuelPulse?: {id: string; username: string; boostM: number}` di `PanjatState` |
| `apps/renderer-panjat/menu-book.ts` *(Baru)* | 0 | 1000 | ~130 baris | ✅ Modul terpisah khusus merender **Multi-Gaya Daftar Menu** (`book-17an` 2-Kolom 17-an, `ticker-compact`, `minimal-fyp`) agar `hud.ts` tidak membengkak! |
| `apps/renderer-panjat/hud.ts` | 374 | 626 | +15 baris | ✅ Integrasikan `createPanjatMenuBook(stage)` & sesuaikan visibilitas berdasarkan `st.giftBoardStyle` |
| `apps/renderer-panjat/index.ts` | 370 | 630 | +10 baris | ✅ Trigger percikan partikel kapur halus (`6` partikel putih) saat `st.likeFuelPulse` masuk agar tap Like langsung terasa hidup! |
| `apps/renderer-panjat/style.css` | 148 | 852 | +55 baris | ✅ Styling **Papan Buku Menu 2-Kolom 17-an** (`.pp-book-17an`, header merah-putih/emas, 2 kolom rapi, safe-margin `6%`) & gaya `.pp-ticker-compact` |
| `docs/srs/panjat-pinang/03-*.md` & `04-*.md` | 32 & 28 | >960 | +35 baris | ✅ Sinkronisasi SRS wajib (`CHANGE-IMPACT-GATE` #6) |

---

## 3. Arsitektur & Diagram Alur

### A. Formula 3-Lapis Bahan Bakar (`Like → Komentar → Gift`)

```mermaid
flowchart LR
    L["❤️ Tap Like (Gratis, 0 Usaha)\nBatch >= 5 tap"] --> LF["like-fuel.ts\nDorongan Mikro +0.06m\n(Cap maks +0.36m/dtk)\n+ Percikan Kapur Halus"]
    L --> LM["Milestone 50× Like\n+25⚡ Hype & -8% Oli"]

    C["💬 Komentar (Gratis, Aktif)\nNAIK / LICIN / KAPUR"] --> CM["Perang 2 Kubu Menengah\nNAIK +0.65m | LICIN -0.45m & +5% Oli"]

    G["🎁 Gift (Berbayar, T1–T6)"] --> GM["Turbo Penentu Nasib\n+2m s/d 15m / Oli +35% Cliffhanger\n+ VIP Bundaran Bermahkota & Bubble"]

    LF --> POLE["Tiang Pinang 15m\n(Timer 60d + Sudden Death 10d)"]
    LM --> POLE
    CM --> POLE
    GM --> POLE
```

### B. Tata Letak Papan Buku Menu 2-Kolom 17-an (`Gaya A: book-17an` — Safe Zone HP `9:19.5`)

```
┌──────────────────────────────────────────────────────────┐  top: 13.6% (aman bar HP)
│             Fase 1 · Pemanasan FYP · ⏱ 59:59            │
├──────────────────────────────────────────────────────────┤  left: 6%, right: 6%
│   🎋 AKSI GRATIS (1–6)     │     🎁 MENU GIFT 17-AN     │
│ 1. 🎋 PINANG  (Antre)      │ 🪙 Nusantara Coin  Dorong  │
│ 2. ⬆️ NAIK    (Dorong)     │ 🍾 Botol Harapan   👑 VIP  │
│ 3. 🛢️ LICIN   (Oli +5%)    │ 🧢 Topi            Oli+35% │
│ 4. 🤍 KAPUR   (Lap Oli)    │ 🎉 Konfeti         Chaos   │
│ 5. 💃 JOGET   (Sorak)      │ 🎆 Kembang Api     🚀 Roket│
│ 6. 🌦️ HUJAN   (Vote Cuaca) │ 🏛️ Bundaran HI   🏆 Juara│
├──────────────────────────────────────────────────────────┤
│   ❤️ Tap Layar = Bahan Bakar Naik · ➕ Follow = Fast!   │
└──────────────────────────────────────────────────────────┘
              [ Kadar Oli Tiang: 15% (Kesat) ]
```

- **Opsi Gaya yang Siap Dipilih Live di Dashboard (`giftBoardStyle`):**
  1. **`book-17an` (Default — Gaya A):** Papan Buku Menu 2-Kolom 17-an (Merah-Putih/Emas) seperti ilustrasi di atas.
  2. **`ticker-compact` (Gaya B):** Bar `WAVE 1` + pita 3 kartu gift bergilir tiap 5 detik (panggung 3D lebih lapang).
  3. **`minimal-fyp` (Gaya C):** Hanya bar `WAVE 1` + `Lv.1..Lv.5` (mode minimalis tanpa daftar gift).

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Pembaruan SRS & Kontrak (Auto-SRS)
- [ ] Perbarui `docs/srs/panjat-pinang/03-gift-6tier-hype-dan-animasi-3d.md`: dokumentasikan **Formula 3-Lapis Bahan Bakar** (`Like` mikro `+0.06m` per 5 tap, cap `+0.36m/dtk` + milestone `50×`; `Komentar` menengah dua kubu; `Gift` turbo penentu nasib).
- [ ] Perbarui `docs/srs/panjat-pinang/04-visual-3d-kamera-hud-dan-zona-aman.md`: dokumentasikan **Arsitektur Multi-Gaya Daftar Menu (`giftBoardStyle`)** dengan 3 mode (`book-17an` default, `ticker-compact`, `minimal-fyp`) serta tata letak Safe Zone `9:19.5`.
- [ ] Commit & push pembaruan SRS (`docs(srs): tambah formula 3-lapis bahan bakar & multi-gaya menu 17-an panjat pinang`) sebelum menyentuh kode.

### Fase 2: TDD Pre-Flight (Test-First)
- [ ] Tambah unit test di `tests/panjat-standard-sync.test.ts`:
  - [ ] Verifikasi `createPanjatLikeFuel()` (batch `5` like → `+0.06m`, tap `2 + 3 = 5` terakumulasi, cap per detik `<= 0.36m` agar anti-spam, dan tetap jauh di bawah `NAIK` `+0.65m`).
  - [ ] Verifikasi `play.ts` menaikkan `heightM` secara mikro & memancarkan `likeFuelPulse` saat event `LIKE` (`count: 10`) diterima selama `CLIMBING`.
  - [ ] Verifikasi `isPanjatLiveRules` & `configure()` mendukung pergantian `giftBoardStyle` (`'book-17an' | 'ticker-compact' | 'minimal-fyp'`) secara live tanpa reset.
  - [ ] Verifikasi `menu-book.ts` merender 2 kolom (`AKSI GRATIS 1–6` & `MENU GIFT 17-AN` 6 item non-makanan) pada mode `book-17an` dan berganti rapi pada `ticker-compact` / `minimal-fyp`.
- [ ] Jalankan tes baru untuk memastikan gagal (*Red*) sebelum implementasi.

### Fase 3: Modifikasi Kode (Like-Fuel, Kontrak, Multi-Gaya Menu 17-an & Visual)
- [ ] **Modul Like Micro-Fuel (`games/panjat-pinang/like-fuel.ts`)**:
  - [ ] Implementasi akumulator tap like mikro (`LIKES_PER_PULSE = 5`, `BOOST_PER_PULSE_M = 0.06`, `MAX_BOOST_PER_SEC_M = 0.36`, jendela reset 1 detik).
- [ ] **Kontrak & Backend (`packages/client/panjat-pinang.ts`, `games/panjat-pinang/preset.ts`, `games/panjat-pinang/play.ts`)**:
  - [ ] Tambah `giftBoardStyle` (default `'book-17an'`) & `likeFuelPulse` pada state & live rules.
  - [ ] Integrasikan `likeFuel.consume(count, nowMs)` pada event `LIKE` di `play.ts` saat `runState === 'CLIMBING'` & `climber !== null` (jaga `play.ts` `< 915` baris).
- [ ] **Renderer Multi-Gaya Menu & Efek Like (`apps/renderer-panjat/menu-book.ts`, `hud.ts`, `index.ts`, `style.css`)**:
  - [ ] Buat `menu-book.ts` yang merender **Gaya A (`book-17an`)**, **Gaya B (`ticker-compact`)**, dan **Gaya C (`minimal-fyp`)** secara dinamis mengikuti `st.giftBoardStyle` tanpa reload.
  - [ ] Integrasikan dengan `hud.ts` (geser posisi `.pp-oil` dan `.pp-banner` secara otomatis sesuai gaya menu aktif agar 0% overlap!).
  - [ ] Di `index.ts`: tampilkan percikan partikel kapur halus (`6` partikel) saat `st.likeFuelPulse` berubah sehingga tap Like terasa langsung responsif.
- [ ] **Dropdown Gaya Menu di Dashboard**:
  - [ ] Pastikan opsi `🎨 Gaya Daftar Menu` (`Buku Menu 2-Kolom 17-an` / `Pita Ringkas` / `Minimal FYP`) tersedia live tanpa reset (selaras dengan Plan `plan_dashboard_gameplay_dan_tab_sanjung.md`).

### Fase 4: Validasi, Pengujian & Capture 1 Frame Visual Ulang
- [ ] Jalankan `npm run check` (`tsc --noEmit`) — 0 error.
- [ ] Jalankan `npm run build` (`node scripts/build.mjs`) — lulus tanpa error.
- [ ] Jalankan seluruh unit test (`tests/panjat-*.test.ts`, `tests/packaging.test.ts`) & `npm run audit:interactions -- panjat-pinang` — lulus 100%.
- [ ] Tangkap ulang **1 frame 9:16** (`recordings/panjat-pinang/eval-1frame.png`) untuk memverifikasi secara visual **Papan Buku Menu 2-Kolom 17-an (Gaya A)** tidak menimpa gapura/pemanjat/VIP bundaran/timer `60d`, dan seluruh teks terbaca tajam di zona aman HP `9:19.5`.

### Fase 5: Update `STATUS.md`, Commit & Push ke `origin/dev`
- [ ] Perbarui `docs/STATUS.md` dengan hasil verifikasi terbaru.
- [ ] Commit seluruh perubahan ke `dev`, `git push origin dev`, dan verifikasi `git rev-parse HEAD` === `git ls-remote origin refs/heads/dev`.
