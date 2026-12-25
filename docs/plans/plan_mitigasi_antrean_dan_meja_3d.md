# Plan Mitigasi Tabrakan 3D & Tata Letak Ideal Antrean Kiri ke Kanan

## 1. Konteks & Analisa Akar Masalah Tabrakan 3D Aktual
Berdasarkan audit geometri kode aktual pada [apps/renderer/art.ts](file:///d:/liveplay-engine/apps/renderer/art.ts), [apps/renderer/layout.ts](file:///d:/liveplay-engine/apps/renderer/layout.ts), dan [apps/renderer/chef.ts](file:///d:/liveplay-engine/apps/renderer/chef.ts), antrean kiri-ke-kanan saat ini (`67b3470`) memiliki **4 potensi tabrakan fisik & visual 3D**:

1. **Tabrakan Pagar & Pot Tanaman saat `SPAWN` dan `LEAVING`**:
   - Pagar kayu + semak berada di **`x = ±5.24`** (`z = -4 .. +10`), dan pot tanaman berada di **`x = ±4.18`** (`z = -4, 0.17, 4.64, 9.33`, radius `0.53`).
   - Saat ini `SPAWN` di `[-6.2, 0.45]` memaksa karakter berjalan **menembus pagar kiri (`x = -5.24`) dan pot kaktus (`x = -4.18, z = 0.17`)**.
   - `LEAVING` di `[±7, z+2]` juga membuat karakter menembus pagar samping & pot tanaman.
2. **Tabrakan Baris Antrean dengan Meja Depan (`Meja 0 & 1`)**:
   - Meja 0 & 1 berada di `[-2.85, 1.85]` dan `[2.8, 1.85]` (radius meja ~`1.0`, kursi di `z = 2.87`).
   - Baris 1 (`[-2.6, 0.45]`) hanya berjarak `1.4` unit dari Meja 0, dan Baris 2 (`[-2.2, 4.05]` & `[2.2, 4.05]`) sangat dekat dengan kursi Meja 0/1 (`z = 2.87`) sehingga model dan label nama saling menumpuk secara perspektif.
3. **Alur Jalan Melawan Arus**:
   - Karakter datang dari kiri (`x = -6.2`), tetapi `index 0` berada di kanan (`x = +1.8`) lalu melangkah balik ke kiri menuju loket `[0, -0.64]`.
4. **Ruang Plaza Depan Loket Terlalu Sempit**:
   - Jarak antara loket (`z = -0.64`) dan Meja 0/1 (`z = 1.85`) hanya `2.49` unit, terlalu sempit untuk menampung barisan horizontal + lintasan koki + pelanggan yang duduk.
5. **Koki Menembus Meja Loket & Antrean saat Keluar Membersihkan Meja (`chef.ts`)**:
   - Saat ini `chef.ts` memakai `lerp` lurus dari `(-0.56, 0.96, -2.46)` langsung ke `(tx, 0, tz + 0.55)`. Akibatnya koki melayang **menembus meja loket (`x = -3.55..+3.55, z = -2.25`), panci bakso, botol saus, pelanggan di loket, dan Baris 1 antrean**.

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (< 1.000) | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| `apps/renderer/layout.ts` | 20 | 980 | +12 / -6 | Aman (< 35 baris) |
| `apps/renderer/art.ts` | 184 | 816 | +8 / -4 | Aman (< 200 baris) |
| `apps/renderer/chef.ts` | 107 | 893 | +28 / -10 | Aman (< 140 baris) |
| `apps/renderer/index.ts` | 243 | 757 | +2 / -2 | Aman (< 250 baris) |
| `tests/renderer.test.ts` | 31 | 969 | +14 | Aman (< 50 baris) |
| `docs/UI-UX.md` | 65 | 935 | +6 / -2 | Aman (< 75 baris) |
| `docs/STATUS.md` | 258 | 742 | +6 | Aman (< 270 baris) |

---

## 3. Arsitektur Geometri 3D Bebas Tabrakan (Solusi Ideal di Mata)

```mermaid
flowchart LR
  GATE_L["Gerbang Masuk Kiri (celah pagar x=-5.24, z=0.4..1.8)"] --> SPAWN["SPAWN (-5.8, 0.9)"]
  SPAWN --> Q1["Baris 1 Plaza (idx 0..4, z=0.65, x=-2.8..+1.6, kiri -> kanan)"]
  SPAWN --> Q2["Baris 2 Lorong Tengah (idx 5..9, x=±0.65, z=2.35..5.35)"]
  Q1 --> LOKET["Loket (0, -0.64)"]
  LOKET --> MEJA["4 Meja Digeser Rapi: x=±2.95, z=2.85 & z=6.15"]
  MEJA --> GATE_R["Gerbang Keluar Kiri/Kanan (celah pagar z=4.5..6.5)"]
```

### Rincian Mitigasi Geometri 3D
1. **Buka Plaza Depan Loket dengan Menggeser 4 Meja (`layout.ts`)**:
   - `tables`: ubah dari `[[-2.85, 1.85], [2.8, 1.85], [-2.85, 6.2], [2.8, 6.2]]` menjadi **`[[-2.95, 2.85], [2.95, 2.85], [-2.95, 6.15], [2.95, 6.15]]`**.
   - **Dampak**:
     * Terbuka plaza lega di depan loket (`z = -0.64` s/d `z = 2.85` = `3.49` unit penuh!).
     * Terbuka lorong tengah lebar antara kolom meja kiri (`x = -2.95`) dan kolom meja kanan (`x = +2.95`), yaitu selebar **`3.9` unit bersih** (`x = -1.95 .. +1.95`).
     * Meja 2 & 3 tetap di `z = 6.15` (tidak turun ke `.boards`).
   - Karena `art.ts`, `tables.ts`, `chef.ts`, dan `index.ts` semuanya membaca `tables` dari `layout.ts`, memindahkan `tables` di satu sumber otomatis menyinkronkan meja 3D, kursi, mangkuk, dan animasi lap koki!
2. **Buka Celah Gerbang di Pagar & Pindahkan Pot yang Menghalangi (`art.ts` & `index.ts`)**:
   - Di `art.ts`: berikan celah pintu masuk alami pada pagar kiri (`i = 4..5`, yaitu `z = 0..1`) dan celah pintu keluar di sisi kanan/kiri (`i = 9..10`, yaitu `z = 5..6`), serta geser pot tanaman `z = 0.17` keluar dari lintasan masuk (misal ke `z = -1.3` di dekat gerobak) agar karakter **tidak pernah menembus pagar maupun pot kaktus**.
3. **Antrean 2 Zona Bebas Tabrakan (`layout.ts`)**:
   - **`SPAWN`**: `[-5.8, 0.75]` (tepat di luar celah gerbang masuk kiri).
   - **Baris 1 (`index 0..4`, horizontal kiri → kanan di plaza depan loket `z = 0.65`)**:
     `x = 1.6 - index * 1.1` → `(1.6, 0.5, -0.6, -1.7, -2.8)` — jarak aman `>= 2.2` unit dari Meja 0/1 (`z = 2.85`)!
   - **Baris 2 (`index 5..9`, lorong tengah selang-seling `x = ±0.65`)**:
     `z = 2.35 + (index - 5) * 0.75` (`2.35, 3.10, 3.85, 4.60, 5.35`) dengan `x = (index % 2 === 0 ? 0.65 : -0.65)` — jarak aman `>= 1.3` unit dari ke-4 meja (`x = ±2.95`) dan **selalu berhenti di atas `.boards`** (`z <= 5.35`)!
   - **`LEAVING`**: keluar lurus lewat celah gerbang sisi meja asalnya (`[Math.sign(seatX) * 6.4, 5.5]`), tidak lagi menembus pagar!
4. **Animasi Jalur Keluar Koki Memutar Samping Gerobak (`chef.ts`)**:
   - Ekstrak fungsi murni `chefCleanPath(seat)` (bisa diuji unit di Node!) yang memilih sisi sesuai meja target (`side = tx < 0 ? -1 : 1` → Meja 1 & 3 lewat samping kiri `x = -3.85`, Meja 2 & 4 lewat samping kanan `x = +3.85`).
   - **5 Segmen Waypoint Realistis**:
     1. `p = 0.00 → 0.14`: Bergeser ke samping belakang gerobak `(side * 3.85, 0.2, -2.65)` (keluar dari belakang loket, tidak menembus meja loket!).
     2. `p = 0.14 → 0.24`: Berjalan lurus menyusuri lorong samping luar `(side * 3.85, 0, tz - 0.1)` (di antara pagar dan meja, 100% menghindari loket & antrean Baris 1/2!).
     3. `p = 0.24 → 0.30`: Merapat ke sisi luar meja target `(tx + side * 0.85, 0, tz + 0.15)` dan menghadap ke meja.
     4. `p = 0.30 → 0.70`: Berdiri tegak (`y = 0`), membungkuk halus, mengelap permukaan meja dengan kain lap (`cloth`).
     5. `p = 0.70 → 1.00`: Berjalan pulang menyusuri rute samping yang sama kembali ke `(-0.56, 0.96, -2.46)` sambil mengayunkan langkah (`Math.abs(Math.sin(p * 36)) * 0.08`) dan arah hadap `yaw` mengikuti arah jalan.
5. **Verifikasi Jarak Aman Matematis (Unit Test Anti-Tabrakan)**:
   - Tambahkan tes jarak Euclidean di `tests/renderer.test.ts` yang memastikan **setiap titik antrean (`0..9`) berjarak `>= 1.35` unit dari pusat 4 meja dan `>= 1.25` unit dari 4 kursi**, tidak ada 2 titik antrean terlalu rapat (`>= 0.9` unit), dan **jalur keluar koki tidak pernah melewati kotak gerobak (`|x| < 3.55` saat `z > -2.35 && z < -1.55`)**.

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi & Peta UI/UX
- [ ] Perbarui `docs/UI-UX.md` untuk mencatat koordinat meja baru (`x = ±2.95, z = 2.85 & 6.15`), celah gerbang masuk/keluar, dan pola antrean plaza + lorong tengah bebas tabrakan.
- [ ] Commit perubahan `docs/UI-UX.md`.

### Fase 2: TDD Pre-Flight (Tes Anti-Tabrakan Geometri)
- [ ] Tambahkan asersi geometri anti-tabrakan pada `tests/renderer.test.ts` (jarak Euclidean minimal antara setiap titik antrean `0..9` terhadap 4 meja, 4 kursi, dan antar-titik antrean, serta batas `z <= 5.5`).
- [ ] Jalankan `node --test tests/renderer.test.ts` untuk mengamati kegagalan awal pada koordinat lama.

### Fase 3: Modifikasi Kode 3D
- [ ] Perbarui `apps/renderer/layout.ts`: geser `tables` ke `x = ±2.95, z = 2.85 & 6.15`, perbarui `SPAWN`, Baris 1 horizontal plaza (`z = 0.65`), Baris 2 lorong tengah (`x = ±0.65, z = 2.35..5.35`), dan `LEAVING` menuju celah gerbang (`z = 5.5`).
- [ ] Perbarui `apps/renderer/art.ts` & `apps/renderer/index.ts`: buka celah gerbang alami di pagar (`z = 0..1` kiri & `z = 5..6` kanan/kiri) dan geser posisi pot tanaman animasi (`z = 0.17` → `z = -3.6`) agar jalur masuk/keluar & lorong samping koki bersih 100%.
- [ ] Perbarui `apps/renderer/chef.ts`: implementasikan jalur waypoint memutar samping gerobak (`x = ±3.85`) dengan arah hadap `yaw` dan ayunan langkah berjalan untuk fase `clean` (`targetSeat`).

### Fase 4: Validasi & Pengujian
- [ ] Jalankan `corepack pnpm check` (`tsc --noEmit`).
- [ ] Jalankan `corepack pnpm test` (seluruh unit test termasuk uji jarak anti-tabrakan lulus 100%).
- [ ] Jalankan `corepack pnpm build`.
- [ ] Jalankan `node scripts/browser.mjs` (verifikasi Playwright Chromium).

### Fase 5: Final Commit & Push
- [ ] Perbarui `docs/STATUS.md` dengan catatan mitigasi tabrakan 3D & tata letak meja/gerbang baru.
- [ ] Commit seluruh berkas terkait, push ke `origin/main`, dan verifikasi `git rev-parse HEAD` cocok dengan `git ls-remote origin main`.
