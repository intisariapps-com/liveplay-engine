# Plan Detail: Rombakan Visual 3D Inti Menyamai HTML V3 (4 Phase Terpisah)

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya
- **Baseline Terkini**: Branch `refactor/kurangi-overcoding` @ `73f8057` (`0.9.0-beta.7.5`), seluruh **209/209** unit test, `check`, `build`, `e2e`, dan `check-ui-symmetry.mjs` lulus. Video showcase `v3-showcase.mp4` dan rekaman referensi asli `html-v3-ref.mp4` telah dibandingkan secara langsung.
- **Temuan Kritis dari Perbandingan Langsung (`v3-showcase.mp4` vs `html-v3-ref.mp4`)**:
  1. **`OrthographicCamera` terasa datar (2.5D)** dibanding **`PerspectiveCamera`** HTML V3 yang menghasilkan kedalaman 3D sejati (*Iso View*, *Nebula Cam*, *Corgi Track*).
  2. **Langit masih polos gradasi** — belum ada **awan 3D putih low-poly** yang melayang di langit siang dan **taburan bintang penuh** saat langit malam/galaksi.
  3. **Belum ada Papan LED 3D di bawah kanopi** (`★ WARUNG BAKSO NUSANTARA V3 ★` → berubah dinamis menjadi `★ @NAMA · GIFT ★`).
  4. **Dua kartu HUD besar di bawah (`Menu gift` + `Porsi terbanyak`) memakan ruang lantai depan**, sedangkan di HTML V3 menu gift berupa **running ticker 1 baris ramping** dan peringkat hanya **1 kartu di kanan bawah** (sehingga teras, meja, dan karakter terlihat lega dan dekat).
  5. **Kartu pengakuan gift (`.spotlight`)** di HTML V3 melayang **di atas papan nama** (tidak menutupi kanopi/wajah koki), tetap di bawah zona aman UI atas TikTok (`top >= 13.5%`).
- **Yang Tetap Dipertahankan Aman**:
  - Backend `games/warung-bakso/play.ts`, karakter penonton `actorRig`, 4 meja, antrean FIFO, skor jujur, dan zona aman UI TikTok HP (`0%–13.5%` atas, `0%–18%` bawah).
  - Tidak ada tombol klik di overlay `/game` dan tidak ada klaim harga Coin yang belum terverifikasi.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (<1.000) | Estimasi Dampak | Phase | Status |
|---|---:|---:|---:|---|---|
| [apps/renderer/camera.ts](file:///d:/liveplay-engine/apps/renderer/camera.ts) | 160 | 840 | +45 baris (~205) | Phase 1 | Aman |
| [apps/renderer/index.ts](file:///d:/liveplay-engine/apps/renderer/index.ts) | 430 | 570 | +20 baris (~450) | Phase 1–3 | Aman |
| [apps/renderer/sky-props.ts](file:///d:/liveplay-engine/apps/renderer/sky-props.ts) *(Baru)* | 0 | 1.000 | +110 baris (~110) | Phase 2 | Aman |
| [apps/renderer/weather.ts](file:///d:/liveplay-engine/apps/renderer/weather.ts) | 196 | 804 | +15 baris (~211) | Phase 2 | Aman |
| [apps/renderer/board.ts](file:///d:/liveplay-engine/apps/renderer/board.ts) | 73 | 927 | +60 baris (~133) | Phase 3 | Aman |
| [apps/renderer/hud.ts](file:///d:/liveplay-engine/apps/renderer/hud.ts) | 414 | 586 | +35 baris (~449) | Phase 4 | Aman |
| [apps/renderer/style.css](file:///d:/liveplay-engine/apps/renderer/style.css) | 42 | 958 | +25 baris (~67) | Phase 4 | Aman |

---

## 3. Arsitektur 4 Phase Independen

```mermaid
flowchart LR
  P1["Phase 1: Migrasi PerspectiveCamera Sinematik (Iso View, Nebula Cam, Corgi Track)"] --> P2["Phase 2: Awan 3D Low-Poly & Langit Bintang Nebula"]
  P2 --> P3["Phase 3: Papan LED 3D Berjalan di Bawah Kanopi + Warna Papan Hijau-Emas"]
  P3 --> P4["Phase 4: HUD Ramping (Running Ticker 1 Baris + Kartu Peringkat Kanan Bawah + Spotlight Atas Atap)"]
```

---

## 4. TODO / Checklist Detail Bertingkat per Phase

### Phase 1 · Migrasi `PerspectiveCamera` 3D Sinematik
- [ ] Perbarui `docs/UI-UX.md` & `docs/SRS.md` untuk proyeksi `PerspectiveCamera` (`fov ~36°`, aspect `9/16`) dengan preset sudut: `default` (depan lega menampilkan 4 meja), `iso` (miring 3D sinematik seperti HTML V3), `nebula` (mendongak saat `Galaxy`), `corgiTrack` (rendah mengikuti Corgi), `closeup` (koki), dan `orbit` (360° `Sutradara`).
- [ ] Perbarui unit test TDD `tests/camera-rig.test.ts` untuk `PerspectiveCamera` (transisi mulus antar sudut, pemulihan otomatis, sensitivitas `lowQuality`, dan pembekuan saat `dt === 0`).
- [ ] Migrasi `apps/renderer/camera.ts` dan `apps/renderer/index.ts` dari `OrthographicCamera` ke `PerspectiveCamera` (pastikan proyeksi label nama `.label` tetap presisi melalui `vector.project(view)`).
- [ ] Jalankan `npm run check`, `npm test`, `npm run build`, rekam screenshot verifikasi `Iso View` & `Default`, update `docs/STATUS.md`, lalu **commit & push Phase 1**.

### Phase 2 · Awan 3D Low-Poly & Langit Bintang Nebula
- [ ] Buat unit test TDD `tests/sky-props.test.ts` (verifikasi 3–5 gugus awan 3D putih low-poly mengambang saat siang/pagi, taburan bintang penuh saat malam/`Galaxy`, dan pembersihan total saat `dispose()`).
- [ ] Buat modul `apps/renderer/sky-props.ts` (`createSkyProps`) dan hubungkan ke `apps/renderer/index.ts` & `apps/renderer/weather.ts`.
- [ ] Jalankan `npm run check`, `npm test`, `npm run build`, update `docs/STATUS.md`, lalu **commit & push Phase 2**.

### Phase 3 · Papan LED 3D di Bawah Kanopi & Warna Papan Hijau-Emas
- [ ] Tambahkan unit test TDD di `tests/board.test.ts` / `tests/hud.test.ts` untuk teks LED 3D dinamis (`★ WARUNG BAKSO NUSANTARA ★` saat idle → `★ @NAMA · GIFT ★` saat gift aktif) dan cleanup tekstur kanvas.
- [ ] Perbarui `apps/renderer/board.ts`:
  - Selaraskan tampilan papan atas `WARUNG BAKSO NUSANTARA` (hijau tua + bingkai emas tegas seperti HTML V3).
  - Tambahkan mesh **Papan LED 3D hitam-kuning** tepat di bawah kanopi merah-putih yang menampilkan status/gift aktif secara real-time.
- [ ] Jalankan `npm run check`, `npm test`, `npm run build`, update `docs/STATUS.md`, lalu **commit & push Phase 3**.

### Phase 4 · HUD Ramping (Running Ticker 1 Baris + Kartu Peringkat Kanan Bawah + Spotlight Atas Atap)
- [ ] Perbarui `docs/UI-UX.md` & `tests/ui-symmetry.test.ts` / `tests/hud.test.ts` untuk tata letak baru:
  - **Running Ticker Gift 1 baris ramping** (berada di zona aman atas `top: 14%`, di bawah UI atas TikTok `0%–13.5%`, tidak memakan ruang meja bawah).
  - **Kartu Pengakuan Gift (`.spotlight`)** bergaya gradasi melayang di atas papan nama (`top: 19%`, tidak menutupi wajah koki).
  - **1 Kartu `Porsi Terbanyak` di kanan bawah** (`bottom: 24.5%`, lebar ~44%), sehingga sisi kiri-tengah teras dan seluruh 4 meja terbuka lega!
  - **`#call`** tetap di `bottom: 18.8%`.
- [ ] Implementasikan di `apps/renderer/hud.ts`, `apps/renderer/style.css`, dan sesuaikan `scripts/check-ui-symmetry.mjs`.
- [ ] Jalankan validasi penuh (`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `node scripts/check-ui-symmetry.mjs`).
- [ ] Rekam ulang video showcase 9:16 (`recordings/warung-bakso/v3-showcase-final.mp4`) dan lampirkan screenshot perbandingan langsung terhadap `html-v3-ref.mp4`.
- [ ] Update `docs/STATUS.md`, **commit & push Phase 4** ke `origin/refactor/kurangi-overcoding`, dan verifikasi hash `HEAD`.
