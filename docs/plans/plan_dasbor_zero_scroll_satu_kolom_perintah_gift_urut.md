# Plan Detail: Dashboard Zero-Scroll (1 Layar Penuh), 1 Kolom Perintah Terpadu & Gift Berurutan (`#01 → #13`)

## 1. Konteks, Analisa UX & Solusi Zero-Scroll

### A. Akar Masalah Layout Saat Ini (`0300a54`)
1. **Halaman Dashboard masih harus di-scroll ke bawah** karena ada 5 blok vertikal yang menumpuk tinggi di kolom tengah:
   - Header (`66px`) + Judul `h1` (`55px`) + Bar Sesi (`72px`) + Jadwal Durasi & Kill LIVE Studio (`105px`) + 3 Kartu Koin (`64px`) + Form Komentar (`80px`) + Form Gift Cepat (`72px`) + 3 baris tombol cepat (`180px`) + Grid 13 Gift besar (`420px`) + Panel Pelanggan (`100px`) → total tinggi `~1.214px` (melebihi layar laptop/desktop `768px–920px`!).
2. **Input Komentar & Gift masih terpisah di 2 form**, dan tombol acak membuat urutan gift melompat tidak teratur sehingga operator tidak tahu animasi mana saja yang sudah atau belum ditampilkan.

### B. Desain Baru: 1 Layar Penuh Tanpa Scroll (`100dvh`) + 1 Kolom Perintah + Urutan Gift `#01 → #13`
1. **Zero-Scroll Single-Viewport di Desktop (`>= 1120px`)**:
   - Mengunci tinggi shell desktop ke `height: 100dvh; overflow: hidden;` (responsif scroll normal otomatis pada layar kecil `< 1120px`).
   - **Budget Tinggi Vertikal Presisi (Target `<= 820px` — pas bahkan di laptop `1366×768` / `1440×900`)**:
     - **Header tipis**: `48px` (judul game aktif masuk ke header / baris ringkas tanpa `h1` raksasa!).
     - **Bar Kontrol Sesi + Durasi + Kill LIVE Studio + Koin (Dipadatkan jadi 2 baris kompak)**: `~104px` total!
     - **Panel Interaksi Penonton (1 Kolom Perintah Terpadu)**: `~540px` total (semua muat tanpa scroll!):
       1. **1 Kolom Perintah Tunggal (Unified Command Bar)**:
          - `[Nama penonton]` + **`[1 Kolom Perintah: ketik komentar ATAU klik ⏭ Gift #01/13]`** + **`[Kirim]`** + **`[⏭ Gift #01/13]`** + **`[▶ Auto 1→13]`**.
          - Mendukung ketik komentar biasa (`bakso pedas`, `joget`, `hujan`) **MAUPUN** perintah gift langsung (`/gift 1`, `petir`, `galaxy`, dll.) dalam **1 kolom yang sama**!
       2. **Baris Pill Aksi Ringkas (1–2 baris padat, tinggi `30px`/tombol)**:
          - Aksi sosial & pesanan inti (`Suka ×100`, `Ikuti`, `Hadiah`, `Bagikan`, `Gabung`, `Bersih`, `10 pesanan`, `Pedas`, `Jumbo`, `Joget`, `Lompat`, `Mantap`, `Keluar`, `Hujan`, `Malam`, `Pagi`) ditampilkan sebagai **chip mini ultra-padat** (`height: 30px`, `font-size: 11.5px`) sehingga hanya memakan ~`72px`!
       3. **Grid Padat 13 Gift Berurutan (`4 kolom × 4 baris`, tinggi `38px`/chip)**:
          - Menampilkan seluruh **`#01 ⚡ Petir` s/d `#13 🌌 Galaxy`** sekaligus dalam ~`180px`!
          - **Bukan Acak — 100% Berurutan (`#01 → #02 → … → #13`)**:
            - Dilengkapi **Cursor Aktif (`nextIndex: 0..12`)** dan **Pelacak Animasi Dicoba (`testedKeys: Set<string>`, lencana `Sudah dicoba: X/13 ✓`)**.
            - Tombol **`⏭ Kirim Gift #01`** mengirim `#01 Petir`, menandainya **`✓`**, lalu otomatis memajukan cursor ke **`#02 Salju`** (dan seterusnya hingga `#13 Galaxy` lalu kembali ke `#01`).
            - Tombol **`▶ Auto 1→13`** memutar otomatis seluruh 13 animasi berurutan dari `#01` sampai `#13` (dengan jeda `3 / 4,5 / 6 dtk` & tombol `⏹ Hentikan`).
            - Jika operator mengklik langsung chip mana pun (mis. `#05 Cabai Mercon`), gift dikirim, ditandai `✓`, dan cursor otomatis pindah ke nomor berikutnya (`#06 Bakso Jumbo`)!
       4. **Ringkasan Pelanggan Aktif & Top 3 Skor**: ditempatkan pada **1 baris footer kompak** di dasar panel (atau sub-tab mini di sidebar kiri `👥 Pelanggan (N)`) agar 0% menambah tinggi scroll!
     - **Panel Pratinjau 9:16 Kanan**: menggunakan `flex: 1; min-height: 0;` sehingga `iframe` 9:16 otomatis menyesuaikan sisa tinggi layar (`calc(100dvh - 200px)`) dan seluruh tombol alat + 4 tombol kamera selalu terlihat tanpa scroll!

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (<1.000) | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| [apps/dashboard/components/gift-sequence.ts](file:///d:/liveplay-engine/apps/dashboard/components/gift-sequence.ts) | 78 | 922 | +35 baris (~113) | Aman |
| [apps/dashboard/components/gift-sequence-panel.tsx](file:///d:/liveplay-engine/apps/dashboard/components/gift-sequence-panel.tsx) | 128 | 872 | +15 baris (~143) | Aman |
| [apps/dashboard/games/warung-bakso/workspace.tsx](file:///d:/liveplay-engine/apps/dashboard/games/warung-bakso/workspace.tsx) | 240 | 760 | -20 baris (~220) | Aman |
| [apps/dashboard/index.tsx](file:///d:/liveplay-engine/apps/dashboard/index.tsx) | 486 | 514 | -15 baris (~471) | Aman |
| [apps/dashboard/theme.css](file:///d:/liveplay-engine/apps/dashboard/theme.css) | 220 | 780 | +35 baris (~255) | Aman |

---

## 3. Arsitektur Zero-Scroll & Alur 1 Kolom Perintah

```mermaid
flowchart LR
  subgraph L["Sidebar Kiri (210px)"]
    G["Katalog Game\n• 🍜 Warung Bakso\n• ➕ Slot Game Lain"]
    M["Menu Game\n• 🎮 Utama\n• ⚙️ Aturan Live\n• 🌦️ Suasana\n• 🔌 Sumber\n• 👥 Pelanggan & Skor"]
  end

  subgraph C["Area Tengah (1fr · Pas 100dvh Tanpa Scroll)"]
    S["Header Sesi + Durasi + Kill LIVE Studio + 3 Pil Koin (Kompak)"]
    U["1 Kolom Perintah Terpadu\n[Nama] [Input Komentar / #1-13 Gift] [Kirim] [⏭ Gift #01/13] [▶ Auto 1→13]"]
    Q["Chip Aksi Cepat Padat (2 Baris Ringkas)"]
    G13["Grid Padat 13 Gift (4×4 · #01..#13)\nPenanda ✓ Sudah Dicoba + Sorotan Next #N"]
  end

  subgraph R["Pratinjau 9:16 Kanan (Fit 100dvh)"]
    P["iframe 9:16 (auto-fit tinggi layar) + Alat + 4 Kamera"]
  end

  L --> C --> R
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1 · Sinkronisasi Dokumentasi (`docs/SRS.md`)
- [ ] Perbarui ringkasan Dashboard pada `docs/SRS.md` untuk tata letak **Zero-Scroll 1 layar (`100dvh`)**, **1 Kolom Perintah Terpadu (komentar + gift)**, dan **pengiriman Gift berurutan `#01→#13` dengan pelacak animasi (`tested/13`)**.
- [ ] Auto-commit pembaruan `docs/SRS.md`.

### Fase 2 · TDD Pre-Flight (Red)
- [ ] Tambahkan unit test di `tests/dashboard-multigame.test.ts`:
  - Verifikasi `resolveUnifiedCommand(input, catalog)`:
    - Input `#1`..`#13` atau `/gift petir` atau nama gift exact (`galaxy`, `corgi`) dikenali sebagai perintah `{kind: 'gift', giftKey}`!
    - Input teks biasa (`bakso pedas`, `joget`, `bakso 1`) dikenali sebagai `{kind: 'comment', text}`!
  - Verifikasi `advanceGiftCursor(index, total)` selalu berurutan `0 → 1 → … → 12 → 0` (tidak pernah acak) dan `markGiftTested(set, key)` mencatat progres `1/13` hingga `13/13`.
  - Verifikasi CSS `apps/dashboard/theme.css` menerapkan zero-scroll desktop (`height: 100dvh` / `overflow: hidden` pada `@media(min-width:1120px)`).
- [ ] Jalankan `node --test tests/dashboard-multigame.test.ts` dan konfirmasi gagal (RED).

### Fase 3 · Implementasi Zero-Scroll, 1 Kolom Perintah & Gift Berurutan `#01 → #13`
- [ ] Tambahkan `resolveUnifiedCommand`, `advanceGiftCursor`, dan tipe pelacak urutan pada `apps/dashboard/components/gift-sequence.ts`.
- [ ] Perbarui `apps/dashboard/components/gift-sequence-panel.tsx`:
  - Tata letak **grid padat 4 kolom** (`#01 ⚡ Petir` s/d `#13 🌌 Galaxy`, tinggi kompak) dengan lencana progres **`Dicoba: X/13 ✓`**, tanda centang hijau `✓` pada gift yang sudah dikirim, sorotan emas pada gift berikutnya (`nextIndex`), tombol **`⏭ Kirim #01`** (kirim 1 per 1 berurutan), dan **`▶ Auto 1→13`** (putar semua berurutan).
  - Tetap mempertahankan selektor `.gift-catalog` & `.gift-grid button` (`13` tombol) agar `scripts/check-ui-symmetry.mjs` 100% lulus.
- [ ] Perbarui `apps/dashboard/games/warung-bakso/workspace.tsx`:
  - Hapus baris form kedua (`Pilih Gift Baru` terpisah) — satukan ke **1 Kolom Perintah** (`Nama penonton` + `Perintah (komentar atau #1–#13 gift)` + `Kirim` + `⏭ Gift #N`).
  - Padatkan tombol aksi cepat (`Suka ×100`, `Ikuti`, `Hadiah`, `Bagikan`, `Gabung`, `Bersih`, `10 pesanan`, `Pedas`, `Jumbo`, `Joget`, `Lompat`, `Mantap`, `Keluar`, `Vote Hujan/Malam/Pagi`) menjadi chip ringkas agar seluruh tab `Utama` muat dalam 1 layar tanpa scroll.
  - Pindahkan daftar lengkap `Pelanggan aktif & Skor` ke tab sidebar **`👥 Pelanggan (N)`** (plus indikator ringkas jumlah pelanggan & Top #1 tetap terlihat di bar atas).
- [ ] Perbarui `apps/dashboard/index.tsx` & `apps/dashboard/theme.css`:
  - Padatkan Header (`48px`), satukan status sesi + durasi + kill LIVE Studio + 3 pil koin menjadi blok kompak, dan kunci layout desktop `>= 1120px` agar pas `100dvh` tanpa scrollbar halaman (`scrollHeight <= innerHeight` terverifikasi di Playwright!).

### Fase 4 · Validasi Penuh & Pembuktian Zero-Scroll di Playwright
- [ ] Jalankan `npm run check`, `npm test`, `npm run build`, `npm run e2e`, dan `node scripts/check-ui-symmetry.mjs`.
- [ ] Verifikasi di Playwright (`1440×900` dan `1366×768`) bahwa **`document.documentElement.scrollHeight <= window.innerHeight`** (benar-benar 0 scroll!) dan tombol `⏭ Kirim #01` → `#02` → `#03` berjalan berurutan dengan tanda `✓`, lalu lampirkan screenshot 1 layar penuh!

### Fase 5 · Final Commit, Push & Serah Terima
- [ ] Perbarui `docs/STATUS.md` dengan bukti pengujian lengkap.
- [ ] Commit & push ke `origin/refactor/kurangi-overcoding` dan verifikasi hash `HEAD` == `git ls-remote origin refactor/kurangi-overcoding`.
