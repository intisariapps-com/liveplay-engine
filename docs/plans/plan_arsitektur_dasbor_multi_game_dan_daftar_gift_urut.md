# Plan Detail: Arsitektur Dashboard Multi-Game (Menu 1 Shell + Workspace Modular) & Daftar Gift Terstruktur Berurutan

## 1. Konteks, Analisa Kode Aktual & Desain Ideal Multi-Game

### A. Temuan dari Analisa Kode Aktual (`apps/dashboard/index.tsx` & `games/registry.ts`)
1. **Backend sudah siap Multi-Game (`gameId`), tetapi UI Dashboard masih monolitik**:
   - Di backend, [games/registry.ts](file:///d:/liveplay-engine/games/registry.ts) sudah mengembalikan daftar `games: {gameId, title}[]` lewat `POST /api/operator`, dan setiap game memiliki URL `/game/<gameId>` serta kunci SQLite terpisah (`<gameId>/v1`).
   - Sebaliknya, [apps/dashboard/index.tsx](file:///d:/liveplay-engine/apps/dashboard/index.tsx) (saat ini **522 baris**) masih menggabungkan seluruh kontrol spesifik *Warung Bakso Nusantara* (komentar `Bakso Pedas / Jumbo`, `Joget / Lompat`, `Vote Hujan`, `V3_GIFTS`, `Aturan Live`, `Suasana`) langsung di dalam berkas utama. Jika kelak kita menambah game ke-2 dengan layout yang sama sekali berbeda, berkas ini akan cepat membesar (>1.000 baris) dan rawan merusak game pertama.
2. **Daftar Gift di Dashboard saat ini masih terpecah & belum bisa dikirim berurutan**:
   - Tombol `Hadiah`, `Gift Donat 🍩`, dan kotak `Uji 13 konsep gift V3` masih tersebar di beberapa tempat.
   - Belum ada **Daftar Gift Terstruktur** bernomor urut (`#01`–`#13`) yang seragam dan bisa dijalankan **otomatis berurutan (`▶ Kirim Semua 1→13`)** maupun dipilih sebagian untuk uji/showcase.
3. **Rekomendasi Arsitektur Ideal untuk Menambah Game Baru di Masa Depan**:
   Pisahkan Dashboard menjadi **2 Lapisan Tegas**:
   - **Lapis 1 — Dashboard Shell Umum (Berlaku untuk Semua Game)**:
     - **Menu Katalog Game (Sidebar / Top Game Switcher)**: menampilkan daftar game terdaftar (saat ini **1. 🍜 Warung Bakso Nusantara** aktif, plus tab/slot **"+ Game Lainnya (Slot Kosong)"** yang siap menampung game ke-2, ke-3, dst. tanpa memaksakan layout Warung Bakso).
     - **Bar Kontrol Sesi Universal**: Status sesi, `Mulai / Jeda / Tutup 30d / Reset`, `⏱ Durasi Sesi Live`, `🛑 Auto-tutup TikTok LIVE Studio (+5 dtk)`, `Matikan LIVE Studio`, dan **Strip 3 Kartu Koin Sesi** (`🪙 Koin Sesi`, `🎁 Gift Masuk`, `🏆 Gift Terbesar`).
     - **Panel Pratinjau 9:16 & Koneksi (Kanan)**: iframe `/game/<gameId>`, tombol salin URL/Tunnel, Suara, Rekam (AI), serta tab **Sumber & Pengaturan** (Simulator/TikFinity & Tunnel).
   - **Lapis 2 — Workspace Per-Game Modular (`apps/dashboard/games/<gameId>/`)**:
     - Registrasi UI berbasis `gameId` di `apps/dashboard/games/registry.tsx`:
       - `'warung-bakso'` → memuat `WarungBaksoWorkspace` (tab Utama, **Daftar 13 Gift + Kirim Berurutan**, Aturan Live, Suasana).
       - **Game Lain / Slot Kosong (`empty-slot` atau `gameId` baru yang belum punya UI khusus)** → menampilkan **Empty Workspace bersih** (*"Slot Game Baru — Layout, aturan, dan daftar gift game ini terpisah penuh dari Warung Bakso"* + panduan ringkas 3 langkah mendaftarkan game baru di `games/registry.ts` & `apps/dashboard/games/`).
     - **Komponen Reusable `GiftSequencePanel`** (`apps/dashboard/components/gift-sequence-panel.tsx`):
       - Bersifat **100% Data-Driven** menerima `catalog: GiftCatalogEntry[]` (`{index, key, icon, label, triggerName, fxShort, estimateCoins}`).
       - Menampilkan daftar gift bernomor urut **`#01` s/d `#13`** dengan tombol kirim satuan (`Kirim`) **DAN** kendali antrean berurutan:
         - **`▶ Kirim Berurutan (1→13)`** (dengan pengaturan jeda antar gift, mis. `4,5 dtk`, indikator progres `Menjalankan 4/13 · 🌪️ Donat Topan`, dan tombol **`⏹ Hentikan`**).
         - Otomatis berhenti aman bila sesi dijeda (`paused`), ditutup (`closed`), di-reset, atau mode bukan Simulator.
       - Saat kelak menambah **Game ke-2**, cukup sediakan array katalog gift milik game tersebut — komponen **Daftar Gift & Kirim Berurutan** langsung bisa dipakai ulang tanpa menulis ulang logika antreannya!

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (<1.000) | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| [apps/dashboard/index.tsx](file:///d:/liveplay-engine/apps/dashboard/index.tsx) | 522 | 478 | **-220 baris (~302)** *(lebih ramping!)* | Sangat Aman |
| `apps/dashboard/games/registry.tsx` *(Baru)* | 0 | 1.000 | +65 baris (~65) | Aman |
| `apps/dashboard/games/warung-bakso/workspace.tsx` *(Baru)* | 0 | 1.000 | +180 baris (~180) | Aman |
| `apps/dashboard/games/empty-workspace.tsx` *(Baru)* | 0 | 1.000 | +45 baris (~45) | Aman |
| `apps/dashboard/components/gift-sequence-panel.tsx` *(Baru)* | 0 | 1.000 | +145 baris (~145) | Aman |
| [apps/dashboard/theme.css](file:///d:/liveplay-engine/apps/dashboard/theme.css) | 167 | 833 | +45 baris (~212) | Aman |
| [games/warung-bakso/gifts.ts](file:///d:/liveplay-engine/games/warung-bakso/gifts.ts) | 82 | 918 | +5 baris (~87) | Aman |

> **Keuntungan Modularisasi**: Pemecahan ini sekaligus menurunkan `apps/dashboard/index.tsx` dari `522` baris menjadi ~`302` baris sehingga sangat nyaman dikembangkan untuk banyak game ke depan.

---

## 3. Arsitektur & Diagram Alur Multi-Game Dashboard

```mermaid
flowchart TD
  Shell["Dashboard Shell (apps/dashboard/index.tsx)\nHeader · Menu Game · Kontrol Sesi · Timer · Koin · Pratinjau 9:16"] --> Switcher["Menu Katalog Game (Sidebar / Tab Game)"]
  Switcher --> G1["🍜 Warung Bakso Nusantara (gameId: warung-bakso)"]
  Switcher --> G2["➕ Slot Game Baru / Game Lain (Kosong & Terisolasi)"]

  G1 --> W1["apps/dashboard/games/warung-bakso/workspace.tsx\nInteraksi Bakso · Aturan Live · Suasana"]
  W1 --> GiftPanel["Reusable GiftSequencePanel (Data-Driven)\nDaftar #01-#13 + Tombol Kirim Satuan + ▶ Kirim Berurutan (1→13)"]
  GiftPanel -->|"POST /api/simulate (terjadwal 1→N)"| Server["apps/server/index.ts"]

  G2 --> WEmpty["apps/dashboard/games/empty-workspace.tsx\nWorkspace Kosong Siap Layout Khusus Game Baru"]
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1 · Sinkronisasi Dokumentasi (`docs/SRS.md` & `docs/UI-UX.md`)
- [ ] Dokumentasikan arsitektur **Dashboard Shell Multi-Game + Workspace Modular per-`gameId`** serta fitur **Daftar Gift Terstruktur & Kirim Berurutan (`1→N`)** pada `docs/SRS.md`.
- [ ] Auto-commit pembaruan SRS sebelum mengubah kode aplikasi.

### Fase 2 · TDD Pre-Flight (Red)
- [ ] Buat unit test `tests/dashboard-multigame.test.ts`:
  - Verifikasi `resolveGameWorkspace(gameId)` mengembalikan workspace `warung-bakso` untuk `'warung-bakso'` dan fallback `empty` (workspace kosong) untuk `gameId` lain/baru.
  - Verifikasi helper antrean `createGiftSequenceRunner()` (atau state machine urutan gift): mengirim seluruh 13 item `V3_GIFTS` secara berurutan `0 → 12` dengan indeks & progres akurat, berhenti otomatis saat `stop()` dipanggil atau sesi tidak lagi `running`, dan tidak pernah memicu duplikasi pengiriman.
- [ ] Jalankan `node --test tests/dashboard-multigame.test.ts` dan konfirmasi gagal (RED).

### Fase 3 · Implementasi Modular Dashboard Multi-Game & Daftar 13 Gift Berurutan
- [ ] Buat `apps/dashboard/components/gift-sequence-panel.tsx`:
  - Daftar 13 Gift terstruktur (nomor `#01`–`#13`, ikon, nama gift TikTok, label efek, estimasi koin simulasi, tombol `Kirim` satuan).
  - Fitur **`▶ Kirim Semua Berurutan (1→13)`**, pemilih jeda (mis. `3 dtk` / `4,5 dtk` / `6 dtk`), bar progres live (`4/13 · 🌪️ Donat Topan`), dan tombol **`⏹ Hentikan`**.
  - Menjaga atribut/selektor `.gift-catalog` dan `.gift-grid button` (`13` tombol) agar kompatibel penuh dengan uji E2E `scripts/check-ui-symmetry.mjs`!
- [ ] Buat `apps/dashboard/games/warung-bakso/workspace.tsx` (mengekstrak panel interaksi Warung Bakso + mengintegrasikan `GiftSequencePanel` + menghapus tombol duplikat `Gift Donat 🍩` yang kini sudah terpadu rapi di Daftar 13 Gift).
- [ ] Buat `apps/dashboard/games/empty-workspace.tsx` (tampilan kosong bersih untuk slot game baru / game lain yang belum memiliki layout khusus).
- [ ] Buat `apps/dashboard/games/registry.tsx` sebagai peta modular `gameId → Workspace`.
- [ ] Refactor `apps/dashboard/index.tsx` menjadi **Dashboard Shell Multi-Game** dengan **Menu Daftar Game** (`🍜 Warung Bakso Nusantara` aktif + `+ Slot Game Lain` kosong untuk pratinjau struktur multi-game), sambil menjaga seluruh kontrol sesi, koin, pratinjau 9:16, dan tab `Sumber & pengaturan`.
- [ ] Perbarui `apps/dashboard/theme.css` untuk tampilan Menu Game, Daftar Gift bernomor `#01–#13`, dan bar progres pengiriman berurutan agar rapi di desktop maupun layar sempit.

### Fase 4 · Validasi Penuh & Audit Screenshot Dashboard
- [ ] Jalankan `npm run check`, `npm test`, `npm run build`, `npm run e2e`, dan `node scripts/check-ui-symmetry.mjs`.
- [ ] Ambil 2 screenshot verifikasi Dashboard:
  1. Tampilan Menu Game `Warung Bakso Nusantara` dengan **Daftar 13 Gift terstruktur + tombol `▶ Kirim Berurutan`**.
  2. Tampilan Menu **`+ Slot Game Lain`** (kosong & bersih, siap menerima layout game ke-2).

### Fase 5 · Final Commit, Push & Serah Terima
- [ ] Perbarui `docs/STATUS.md` dengan bukti pengujian lengkap.
- [ ] Commit & push ke `origin/refactor/kurangi-overcoding` dan verifikasi hash `HEAD` == `git ls-remote origin refactor/kurangi-overcoding`.
