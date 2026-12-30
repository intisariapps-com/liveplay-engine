# Plan Detail: Mitigasi 3D & HUD Warung Bakso — Meja Panjang Kanan-Kiri (12 Kursi), Antrean Kiri Berbasis SQLite, Jalur Keluar Anti-Tumpuk & Uji Visual 20 Pelanggan

> **Status:** Menunggu Persetujuan Pemilik (*Review Gate*)  
> **Branch Aktif:** `dev` (basis `f9caf03`)  
> **SRS Referensi:** `docs/srs/warung-bakso/01-gameplay-alur-antrean-meja.md`, `04-visual-3d-kamera-hud-dan-zona-aman.md`, `06-payment-dine-dash.md`, `docs/srs/09-database-sqlite.md`

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya

### A. 6 Temuan Visual dari Tangkapan Layar 9:16
1. **Badan Karakter Duduk Menembus Daun Meja Panjang:** Di `longTableUnit()` & `projectSeat()`, kursi berada di sumbu `Z` di bawah daun meja menerus, sehingga karakter baris ke-2 & ke-3 tenggelam di dalam meja.
2. **`.queue-pill` Menabrak Atas `#call`:** Pil antrean menindih baris pertama banner `#call` (`Selesai makan? Ketik BAYAR…`) yang membungkus jadi 3 baris.
3. **Label Nama Karakter di Antrean Tengah Menumpuk:** 4 label nama di depan gerobak saling tumpang tindih karena pill terlalu lebar dan jarak horizontal rapat.
4. **Teks Buku Menu Kiri Bawah Terpotong (`KELUAR = Ka...`):** Melebihi lebar kolom kiri Buku Menu.
5. **Teks Kartu Tantangan Terpotong (`efek ekst...`):** Kalimat pembuka `challenges.ts` terlalu panjang sehingga terpotong elipsis dan menutupi kanopi.
6. **Kotak `👑 Sultan Bakso` Kosong Terlalu Tinggi:** Memakan ruang lantai di kanan bawah saat belum ada skor.

### B. 6 Permintaan Tambahan Pemilik yang Digabungkan ke Plan Ini
1. **Karakter Mengisi Kanan & Kiri Meja Panjang:** Kedua sisi (sisi kiri & sisi kanan) dari 2 meja panjang terisi penuh (**12 kursi = 2 Meja Panjang × 6 kursi: 3 sisi luar + 3 sisi dalam**, saling berhadapan di meja panjang, badan 100% di luar daun meja!).
2. **Pindahkan Teks `Selesai makan? Ketik BAYAR / KELUAR!` (`#call`) ke Bawah Daftar Menu:** Ditaruh tepat di bawah Buku Menu (`top: 34.4%`, ramping 1 baris) sehingga area bawah layar 100% bebas tumpang tindih.
3. **Daftar Antrean Baru di Kiri Terhubung Database SQLite (`viewer_profiles`):** Menampilkan daftar pengantre di **sisi kiri** beserta status riwayat SQLite (`Baru` / `Order ke-N` / `⭐ Teladan` / `🚨 BURONAN`) sehingga saat penonton masuk, UI/UX maupun narasi/ucapan TTS otomatis mengetahui sudah berapa kali dia membeli lintas sesi.
4. **Antrean Memanjang Tidak Menumpuk (Keluar Frame Kiri → Kanan):** Barisan antrean tersusun rapi memanjang dari tepi kiri ke kanan menuju loket tanpa menumpuk di satu titik tengah; pelanggan berlebih menunggu tertib di luar tepi kiri frame.
5. **Animasi & Jalur Keluar (`LEAVING` / `PAYING` / `DINE_AND_DASH`) Tidak Bertumpuk:** Jalur keluar dipisahkan per sisi & per baris `z` (sisi luar keluar ke tepi kiri/kanan luar, sisi dalam keluar lewat lorong bawah `z = +8.8` dengan offset jalur per kursi), sehingga karakter keluar tidak pernah bertabrakan dengan antrean masuk.
6. **Verifikasi Wajib Ekstrak 1 Frame Saat Ada 20 Pelanggan Aktif:** Membuat skrip/uji Playwright 9:16 yang memunculkan **20 pelanggan aktif serentak** (12 duduk di kanan-kiri 2 meja panjang + 8 berbaris di antrean), lalu menyimpan `recordings/warung-bakso/eval-20-customers.png` untuk inspeksi visual langsung.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (<1000) | Estimasi Dampak | Strategi Kepatuhan |
| :--- | :---: | :---: | :---: | :--- |
| `games/warung-bakso/play.ts` | 918 | 82 | +14 baris (→ ~932): `SEAT_COUNT = 12`, ekspos `lifetimeOrders` & `viewerSegment` dari SQLite `viewerStore` ke `customers[]` | ✅ Aman (`< 950`) |
| `games/warung-bakso/types.ts` | 60 | 940 | +4 baris (`lifetimeOrders?: number`, `viewerSegment?: 'new'\|'returning'\|'regular'\|'sultan'`) | ✅ Aman (~64) |
| `games/warung-bakso/challenges.ts` | 193 | 807 | 0 baris (ringkaskan string pembuka agar tidak terpotong `...`) | ✅ Aman (~193) |
| `packages/client/index.ts` | 100 | 900 | +3 baris (`lifetimeOrders`, `viewerSegment`, `reputationBadge` pada `State['customers']`) | ✅ Aman (~103) |
| `apps/renderer/layout.ts` | 26 | 974 | +38 baris: 12 kursi kanan-kiri 2 meja panjang, fungsi `seatFacing(seat)`, antrean memanjang kiri→kanan, & jalur keluar anti-tumpuk `leaveTarget(seat)` | ✅ Aman (~64) |
| `apps/renderer/art.ts` | 291 | 709 | +15 baris: `longTableUnit()` ramping (`width=0.92`) dengan 3 bangku sisi kiri + 3 bangku sisi kanan (total 6 bangku/meja) | ✅ Aman (~306) |
| `apps/renderer/tables.ts` | 79 | 921 | +8 baris: 12 slot tumpukan mangkuk di atas tepi kiri & kanan daun meja panjang | ✅ Aman (~87) |
| `apps/renderer/index.ts` | 515 | 485 | +22 baris: orientasi hadap karakter di kursi kanan/kiri (`seatFacing`), jalur keluar anti-tumpuk, & label nama kompak | ✅ Aman (~537) |
| `apps/renderer/hud.ts` | 586 | 414 | +28 baris: panel Daftar Antrean kiri (`#queue-card`) dengan badge `Order ke-N` / `Baru` dari SQLite + teks `#call` ringkas 1 baris | ✅ Aman (~614) |
| `apps/renderer/menu-book.ts` | 158 | 842 | +1 baris: `💳 BAYAR = Sopan · 🏃 KELUAR = Kabur!` (bebas elipsis `...`) | ✅ Aman (~159) |
| `apps/renderer/style.css` | 116 | 884 | +18 baris: pindahkan `#call` ke bawah Buku Menu (`top: 34.4%`), gaya `#queue-card` kiri, label `.label` lebih ramping, & `.card.rank` auto-height | ✅ Aman (~134) |

---

## 3. Arsitektur & Diagram Alur (Tata Letak 3D & HUD 9:16 — 20 Pelanggan)

```mermaid
flowchart TD
    subgraph HUD["Zona HUD 9:16 (0% tabrakan)"]
        M["Buku Menu 2-Halaman (top: 15.8%)\n💳 BAYAR = Sopan · 🏃 KELUAR = Kabur!"]
        C["#call Pita Petunjuk (top: 34.4%)\nTepat di bawah Buku Menu · 1 baris ramping"]
        S["Slot Tunggal Spotlight / Tantangan (top: 40.5%)\nTeks ringkas bebas elipsis '...'"]
        Q["Panel Daftar Antrean Kiri (.queue-card)\nIsi dari SQLite viewer_profiles:\n#1 @Raka (Baru) · #2 @Sari (3x) · #3 @Budi (5x⭐)"]
        R["Kartu Sultan Bakso Kanan-Bawah (.rank)\nAuto-height ringkas saat kosong"]
    end

    subgraph ARENA["Arena 3D (20 Pelanggan Aktif)"]
        IN["Antrean Memanjang Kiri -> Kanan\n(z=0.55..1.15, x=-5.8..-0.8 + keluar frame kiri)"]
        ML["Meja Panjang Kiri (x=-2.95)\n3 Kursi Sisi Kiri (x=-3.85, hadap +X)\n3 Kursi Sisi Kanan (x=-2.05, hadap -X)"]
        MR["Meja Panjang Kanan (x=+2.95)\n3 Kursi Sisi Kiri (x=+2.05, hadap +X)\n3 Kursi Sisi Kanan (x=+3.85, hadap -X)"]
        OUT["Jalur Keluar Anti-Tumpuk (leaveTarget)\nSisi Luar -> Keluar Kiri/Kanan (x=±6.6, laneZ unik)\nSisi Dalam -> Lorong Tengah Bawah (x=±0.55, z=+8.8)"]
    end

    IN --> ML & MR
    ML & MR --> OUT
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Pembaruan SRS & Kontrak (Auto-SRS)
- [ ] Perbarui `docs/srs/warung-bakso/01-gameplay-alur-antrean-meja.md` (`SEAT_COUNT = 12`, 2 meja panjang × 6 kursi kanan-kiri, antrean memanjang kiri→kanan, jalur keluar terpisah anti-tumpuk).
- [ ] Perbarui `docs/srs/warung-bakso/04-visual-3d-kamera-hud-dan-zona-aman.md` (posisi `#call` tepat di bawah Buku Menu, Panel Daftar Antrean kiri berbasis SQLite `viewer_profiles`, label `.label` ramping, `.card.rank` auto-height).
- [ ] Commit `docs(srs): ...` sebelum menyentuh kode aplikasi.

### Fase 2: TDD Pre-Flight (Test-First)
- [ ] Perbarui `tests/warung-p03-long-tables.test.ts` & buat `tests/warung-p05-20-customers-layout.test.ts`:
  - [ ] Verifikasi `SEAT_COUNT === 12`, 12 pelanggan duduk serentak di sisi kiri & kanan 2 meja panjang tanpa menembus daun meja (`|cx - tableX| >= 0.78`).
  - [ ] Verifikasi 20 pelanggan aktif serentak: 12 duduk + 8 antre rapi memanjang kiri→kanan tanpa titik koordinat ganda.
  - [ ] Verifikasi `leaveTarget(seat)` menghasilkan jalur keluar terpisah per sisi/baris (tidak bertumpuk di 1 titik).
  - [ ] Verifikasi `customers[]` membawa `lifetimeOrders` & `viewerSegment` dari SQLite `viewer_profiles` dan `formatQueueCard()` menampilkannya (`Baru` / `2×` / `5×`).
  - [ ] Verifikasi `games/warung-bakso/play.ts` tetap `< 950` baris.
- [ ] Jalankan tes untuk memastikan gagal (*Red*) sebelum implementasi.

### Fase 3: Modifikasi Kode (3D, Layout, SQLite Queue, HUD & CSS)
- [ ] **`games/warung-bakso/types.ts`, `packages/client/index.ts`, & `games/warung-bakso/play.ts`:**
  - [ ] Naikkan `SEAT_COUNT = 12` (`SEAT_INDICES = 0..11`).
  - [ ] Hidrasi & ekspos `lifetimeOrders` & `viewerSegment` dari `viewerStore` (SQLite `viewer_profiles`) ke setiap pelanggan di `snapshot().customers`, sehingga UI Daftar Antrean & ucapan S.A.N.J.U.N.G. langsung sadar riwayat beli penonton.
- [ ] **`apps/renderer/layout.ts`, `apps/renderer/art.ts`, `apps/renderer/tables.ts`, & `apps/renderer/index.ts`:**
  - [ ] Buat 2 meja panjang ramping (`width=0.92`) di `x = ±2.95` dengan 3 bangku sisi kiri + 3 bangku sisi kanan (total 12 bangku di luar daun meja).
  - [ ] Atur 12 koordinat kursi `tables[0..11]`, fungsi `seatFacing(seat)` agar karakter menghadap meja (serong ke kamera), antrean memanjang dari luar frame kiri ke kanan depan loket, dan `leaveTarget(seat)` anti-tumpuk (sisi luar → tepi kiri/kanan per `laneZ`, sisi dalam → lorong tengah bawah).
  - [ ] Rampingkan tampilan label nama pelanggan (potong nama maks 10 char).
- [ ] **`apps/renderer/hud.ts`, `apps/renderer/menu-book.ts`, `apps/renderer/style.css`, & `games/warung-bakso/challenges.ts`:**
  - [ ] Pindahkan `#call` ke tepat di bawah Buku Menu (`top: 34.4%`, 1 baris ringkas).
  - [ ] Ganti `.queue-pill` dengan **Panel Daftar Antrean Kiri (`.queue-card`)** yang menampilkan urutan + riwayat SQLite (`#1 @Raka · Baru`, `#2 @Sari · 3×`).
  - [ ] Perbaiki teks `menu-book.ts` (`💳 BAYAR = Sopan · 🏃 KELUAR = Kabur!`), ringkaskan teks `challenges.ts` agar bebas `...`, dan buat `.card.rank` *auto-height*.

### Fase 4: Validasi Penuh & Ekstraksi 1 Frame 20 Pelanggan
- [ ] Jalankan `npm run check`, `npm run build`, `npm test` (100% lulus), dan `npm run audit:interactions -- warung-bakso`.
- [ ] Jalankan skrip Playwright lokal 9:16 untuk memunculkan **20 pelanggan aktif serentak** (12 duduk kanan-kiri 2 meja panjang + 8 antre rapi) dan simpan 1 frame ke `recordings/warung-bakso/eval-20-customers.png`, lalu baca & audit gambarnya langsung sebelum laporan akhir.

### Fase 5: Update `STATUS.md`, Commit & Push ke `origin/dev`
- [ ] Perbarui `docs/STATUS.md` dengan bukti verifikasi visual 20 pelanggan & unit test.
- [ ] Commit ke branch `dev`, `git push origin dev`, dan verifikasi `git rev-parse HEAD` === `git ls-remote origin refs/heads/dev`.
