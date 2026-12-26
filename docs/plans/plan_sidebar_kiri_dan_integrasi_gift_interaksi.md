# Plan Ulang: Perluasan Sidebar Menu Kiri & Integrasi 13 Gift ke Panel Interaksi Penonton

## 1. Konteks, Rekam Jejak & Analisis Perubahan yang Diminta

### A. Kondisi Aktual (`4c1c39b`)
- **Sudah selesai**: Dashboard sudah modular per-`gameId` (`WarungBaksoWorkspace`, `EmptyGameWorkspace`, `GiftSequencePanel`), 222/222 unit test lulus, `e2e` dan `check-ui-symmetry` (12/12) lulus.
- **Hal yang masih perlu dirapikan sesuai masukan pemilik**:
  1. **Layout masih 2 kolom sempit di tengah (`max-width: 1020px`)** dengan menu Katalog Game & Tab Menu bertumpuk di atas area kerja, sehingga halaman jadi memanjang ke bawah.
  2. **Daftar 13 Gift masih terasa seperti kotak terpisah di bagian paling bawah** panel *Interaksi penonton*, belum menyatu langsung dengan alur **Acak & Kirim** di bagian atas *Interaksi penonton* (dan tombol `Hadiah` lama masih terpisah dari 13 Gift baru).

### B. Rancangan Baru yang Lebih Lapang & Efisien
1. **Perluasan Layout ke Kiri — Sidebar Menu Kiri (`~230px`) + Area Kerja Tengah (`1fr`) + Pratinjau 9:16 Kanan (`360px`)**:
   - Memperlebar container utama Dashboard dari `1020px` menjadi **`min(1380px, 96%)`** dengan grid **3 kolom** di desktop (`230px minmax(0, 1fr) clamp(320px, 38vh, 390px)`), dan otomatis responsif bertumpuk rapi di layar sempit/HP (`<= 1024px`).
   - **Sidebar Kiri (`.sidebar-nav`)** menyatukan navigasi secara bersih:
     - **Bagian 1 — Katalog Game**: `🍜 Warung Bakso Nusantara` (aktif) & `➕ Slot Game Lain` (*Kosong*, terisolasi penuh untuk game baru).
     - **Bagian 2 — Menu Game Aktif (Tab Vertikal)**: `Utama`, `Aturan Live`, `Suasana`, `Sumber & pengaturan` — langsung pindah ke sidebar kiri sehingga tab horizontal di atas area kerja bisa dihapus dan area tengah jauh lebih ringkas!
2. **Integrasi Penuh 13 Gift Baru ke Dalam Alur "Interaksi Penonton" (Menyatu dengan Acak & Kirim)**:
   - Di bagian atas panel **Interaksi penonton** (sejajar dengan *Auto-ganti penonton & variasi pesanan*):
     - **Baris Form 1 (Komentar)**: `Nama penonton` + `Komentar` + tombol **`Kirim`** (tetap ada & kompatibel penuh dengan E2E `browser.mjs`).
     - **Baris Form 2 (Kirim Gift Cepat — Terpadu dengan Acak!)**: pemilih **Gift (`#01 ⚡ Petir` s/d `#13 🌌 Galaxy`)** + tombol **`🎲 Acak Gift`** + tombol **`🎁 Kirim Gift`** (jika *Auto-ganti penonton* aktif, setiap kirim/acak otomatis memutar nama penonton & memilih gift berikutnya!).
     - **Grid 13 Gift Baru langsung menyatu di dalam Interaksi Penonton** tepat di bawah aksi cepat (`Suka ×100`, `Ikuti`, `Hadiah`, `Bagikan`, `Gabung`, `Bersih`, `10 pesanan`), tetap menyediakan **`▶ Kirim Berurutan (1→13)`** + pemilih jeda + **`⏹ Hentikan`** serta mempertahankan selektor `.gift-catalog` & `.gift-grid button` (`13` tombol) agar kompatibel 100% dengan `scripts/check-ui-symmetry.mjs`.
     - Menambahkan helper `pickRandomGift(excludeKey?)` di `apps/dashboard/simulator.ts` agar tombol **`Acak sekarang`** sekaligus memutar **Nama Penonton + Komentar + Gift Pilihan** secara serentak!

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (<1.000) | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| [apps/dashboard/index.tsx](file:///d:/liveplay-engine/apps/dashboard/index.tsx) | ~455 | 545 | -10 baris (~445) | Aman |
| [apps/dashboard/games/warung-bakso/workspace.tsx](file:///d:/liveplay-engine/apps/dashboard/games/warung-bakso/workspace.tsx) | 211 | 789 | +30 baris (~241) | Aman |
| [apps/dashboard/components/gift-sequence-panel.tsx](file:///d:/liveplay-engine/apps/dashboard/components/gift-sequence-panel.tsx) | 128 | 872 | +10 baris (~138) | Aman |
| [apps/dashboard/simulator.ts](file:///d:/liveplay-engine/apps/dashboard/simulator.ts) | 111 | 889 | +12 baris (~123) | Aman |
| [apps/dashboard/theme.css](file:///d:/liveplay-engine/apps/dashboard/theme.css) | 202 | 798 | +45 baris (~247) | Aman |

---

## 3. Arsitektur 3-Kolom Baru (Perluasan Sidebar Kiri)

```mermaid
flowchart LR
  subgraph L["Sidebar Kiri (~230px)"]
    G["Katalog Game\n• 🍜 Warung Bakso\n• ➕ Slot Game Lain (Kosong)"]
    M["Tab Menu Vertikal\n• Utama\n• Aturan Live\n• Suasana\n• Sumber & pengaturan"]
  end

  subgraph C["Area Kerja Tengah (1fr)"]
    S["Kontrol Sesi + Durasi Live + Kill LIVE Studio + 3 Kartu Koin"]
    I["Interaksi Penonton Terpadu\n1) Form Komentar + Acak Sekarang\n2) Form Kirim Gift Cepat (Dropdown 13 Gift + Acak Gift + Kirim Gift)\n3) Aksi Cepat + Grid 13 Gift (#01-#13) + ▶ Kirim Berurutan"]
  end

  subgraph R["Pratinjau Kanan (9:16)"]
    P["iframe /game + Salin + Suara + Rekam + 4 Tombol Kamera"]
  end

  L --> C --> R
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1 · Sinkronisasi Dokumentasi (`docs/SRS.md`)
- [ ] Perbarui ringkasan tata letak Dashboard pada `docs/SRS.md` untuk **Sidebar Menu Kiri 3-kolom** (Katalog Game + Tab Vertikal) dan **integrasi Gift + Acak Gift di panel Interaksi Penonton**.
- [ ] Auto-commit pembaruan `docs/SRS.md`.

### Fase 2 · TDD Pre-Flight (Red)
- [ ] Tambahkan unit test di `tests/dashboard-multigame.test.ts`:
  - Verifikasi `pickRandomGift(excludeKey)` di `apps/dashboard/simulator.ts` selalu mengembalikan salah satu dari 13 key `V3_GIFTS` dan menghindari duplikasi beruntun dengan `excludeKey`.
  - Verifikasi CSS `apps/dashboard/theme.css` memiliki layout 3 kolom dengan `.sidebar-nav` di kiri (`.dashboard-shell` / `main` lebar `>= 1300px`).
- [ ] Jalankan `node --test tests/dashboard-multigame.test.ts` dan konfirmasi gagal (RED).

### Fase 3 · Implementasi Sidebar Kiri & Integrasi Gift ke Interaksi Penonton
- [ ] Tambahkan `pickRandomGift(excludeKey?: string)` pada `apps/dashboard/simulator.ts`.
- [ ] Perbarui `apps/dashboard/index.tsx` & `apps/dashboard/theme.css`:
  - Pindahkan **Katalog Game** (`🍜 Warung Bakso Nusantara`, `➕ Slot Game Lain`) dan **Tab Menu** (`Utama`, `Aturan Live`, `Suasana`, `Sumber & pengaturan`) ke **Sidebar Kiri (`.sidebar-nav`)** dengan perluasan lebar `min(1380px, 96%)` (grid 3 kolom: sidebar kiri + konten tengah + pratinjau kanan).
  - Hapus bar atas `.game-switcher-wrap` dan bar `.tabs` horizontal yang sudah pindah ke sidebar kiri agar ruang vertikal jauh lebih lega.
- [ ] Perbarui `apps/dashboard/games/warung-bakso/workspace.tsx` & `apps/dashboard/components/gift-sequence-panel.tsx`:
  - Tambahkan baris **Kirim Gift Cepat** (dropdown 13 Gift `#01–#13` + tombol `🎲 Acak Gift` + tombol `🎁 Kirim Gift`) tepat di bawah form komentar pada panel *Interaksi penonton*, terhubung langsung dengan tombol **`Acak sekarang`** dan checkbox *Auto-ganti penonton*.
  - Rapikan blok 13 Gift agar menyatu mulus di dalam panel *Interaksi penonton* (tetap mempertahankan `.gift-catalog`, `.gift-grid` 13 tombol, dan `▶ Kirim Berurutan`).

### Fase 4 · Validasi Penuh & Verifikasi Visual 2 Screenshot
- [ ] Jalankan `npm run check`, `npm test`, `npm run build`, `npm run e2e`, dan `node scripts/check-ui-symmetry.mjs`.
- [ ] Ambil screenshot Dashboard lebar (`1440×900`) untuk:
  1. **Tampilan 3 Kolom `Warung Bakso Nusantara`** (Sidebar Kiri + Interaksi Penonton dengan Form Gift Cepat & 13 Gift + Pratinjau 9:16 Kanan).
  2. **Tampilan Sidebar Kiri → `➕ Slot Game Lain (Kosong)`**.

### Fase 5 · Final Commit, Push & Serah Terima
- [ ] Perbarui `docs/STATUS.md` dengan bukti pengujian lengkap.
- [ ] Commit & push ke `origin/refactor/kurangi-overcoding` dan verifikasi hash `HEAD` == `git ls-remote origin refactor/kurangi-overcoding`.
