# Plan Detail: Mitigasi UI/UX (`IMG_3359.MP4`) — Tahap 1 Tata Letak & Tahap 2 Animasi

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya
- **Baseline Terkini**: Branch `main` & `antigravity` di `c2ab249` (`npm run check`, `npm test` **177/177**, `npm run build` lulus).
- **Temuan Audit Video LIVE TikTok Asli ([IMG_3359.MP4](file:///C:/Users/ripal/Downloads/IMG_3359.MP4)) & Masukan Pemilik**:
  1. **Zona Atas (`0% – 13.5%`) Tertabrak UI TikTok LIVE**:
     - Profil host + badge ranking (`0 / 5rb`) di kiri atas dan penonton + tombol `X` di kanan atas menutupi `.spotlight` (`top: 5.5%`) dan mepet dengan `.lamp-goal` (`top: 10.6%`).
  2. **Masukan Pemilik yang Disepakati**:
     - **Turunkan lagi posisi toko 3D ke bawah** (memanfaatkan area hijau bawah yang masih kosong) agar **ruang langit atas lebih lega untuk mengatur dan menikmati suasana** (pagi, malam, hujan, petir).
     - **Masukkan banner teks ucapan (`.spotlight`) ke dalam area tenda/kanopi** (ramping dan tampil sementara 3,5 detik, tidak memakan langit atas).
     - **Pertahankan `#call`** (*"Ketik BAKSO untuk main!"* / *"Sudah selesai? Ketik KELUAR!"*) **di tempat yang sama (`bottom: 18.8%`)**.
  3. **Urutan Eksekusi Disepakati**:
     - **Tahap 1**: Kunci posisi toko 3D, kamera, dan seluruh zona HUD agar koordinat proyeksi 3D→2D stabil.
     - **Tahap 2**: Fokus memoles animasi karakter, efek suasana langit atas yang sudah lega, dan anti-tumpuk label antrean.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (<1.000) | Estimasi Dampak | Status Kepatuhan |
|---|---:|---:|---:|---|
| [apps/renderer/index.ts](file:///d:/liveplay-engine/apps/renderer/index.ts) | 398 | 602 | ±5 baris (~403) | Aman |
| [apps/renderer/style.css](file:///d:/liveplay-engine/apps/renderer/style.css) | 44 | 956 | +10 baris (~54) | Aman |
| [apps/renderer/hud.ts](file:///d:/liveplay-engine/apps/renderer/hud.ts) | 428 | 572 | +15 baris (~443) | Aman |
| [apps/renderer/layout.ts](file:///d:/liveplay-engine/apps/renderer/layout.ts) | 20 | 980 | +4 baris (~24) | Aman |
| [apps/renderer/weather.ts](file:///d:/liveplay-engine/apps/renderer/weather.ts) *(Tahap 2)* | ~150 | ~850 | +25 baris (~175) | Aman |
| [docs/UI-UX.md](file:///d:/liveplay-engine/docs/UI-UX.md) | 69 | 931 | +18 baris (~87) | Aman |
| [docs/SRS.md](file:///d:/liveplay-engine/docs/SRS.md) | 169 | 831 | +6 baris (~175) | Aman |
| [tests/hud.test.ts](file:///d:/liveplay-engine/tests/hud.test.ts) | 441 | 559 | +30 baris (~471) | Aman |

---

## 3. Arsitektur 2 Tahap & Peta Zona Baru (9:16)

```mermaid
flowchart TB
  Z1["0% - 13.5%: UI TikTok Atas (Profil Host, 0/5rb, Penonton, X) -> KOSONG"]
  Z2["13.5% - 26%: Langit Suasana Lega (Pagi, Malam, Kunang-kunang, Hujan, Petir) + .lamp-goal"]
  Z3["26% - 42%: Toko 3D Diturunkan (Papan Nama + Kanopi Tenda + .spotlight masuk area tenda)"]
  Z4["42% - 66%: Loket, Koki, Antrean, & 4 Meja Pelanggan"]
  Z5["66% - 81%: .boards (bottom: 24.4%–25%) & #call TETAP di bottom: 18.8%"]
  Z6["81% - 100%: Chat & Tombol TikTok Bawah -> KOSONG"]
  Z1 --> Z2 --> Z3 --> Z4 --> Z5 --> Z6
```

### Tahap 1 · Panggung & Tata Letak Zona
1. **Turunkan Proyeksi Toko 3D (`apps/renderer/index.ts`)**:
   - Atur ulang `OrthographicCamera` (`lookAt.y` dinaikkan dari `0.95` ke posisi yang menurunkan warung ~`8%–10%` ke bawah memanfaatkan area hijau bawah) sehingga ruang langit atas (`13.5%–26%`) terbuka luas untuk efek suasana.
2. **Banner `.spotlight` Masuk ke Area Tenda (`apps/renderer/style.css`)**:
   - Pindahkan `.spotlight` dari `top: 5.5%` ke dalam area kanopi/tenda warung (sekitar `top: 30%–34%`, dibuat lebih ringkas agar tidak menutup 4 meja di bawahnya dan tetap tampil sementara 3,5 detik).
3. **Pertahankan `#call` di `bottom: 18.8%`**:
   - Posisi `#call` tidak diubah (`bottom: 18.8%`); `.boards` tetap aman di atas `#call` (`bottom: 24.4%` atau margin tipis bila diperlukan).
4. **Sinkronisasi `.lamp-goal`, `.cook-pill`, `.chef-bubble`**:
   - `.lamp-goal` diletakkan di zona aman di bawah UI TikTok atas (`top: ~22%–24%`, tepat di atas atap warung baru).
   - `.cook-pill` dan `.chef-bubble` diturunkan proporsional mengikuti loket baru.

### Tahap 2 · Fokus Animasi & Keterbacaan
1. **Animasi Suasana di Langit Atas (`apps/renderer/weather.ts`)**:
   - Manfaatkan ruang langit atas (`13.5%–26%`) yang kini lega agar transisi pagi/malam/hujan/petir dan partikel kunang-kunang/bintang terlihat lebih hidup.
2. **Animasi Karakter & Anti-Tumpuk Label (`apps/renderer/hud.ts`, `layout.ts`, `actors`)**:
   - Beri jarak horizontal lebih lega dan *stagger* vertikal tipis pada `.label` pelanggan yang mengantre di depan loket agar nama tidak bertumpuk.
   - Poles kehalusan transisi gerak antrean, emote (`joget`, `lompat`, `mantap`), dan ekspresi/aksi koki.

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi & Kontrak (`docs/UI-UX.md` & `docs/SRS.md`)
- [ ] Perbarui peta koordinat zona `docs/UI-UX.md` dan kontrak `S13`/`S11.2` di `docs/SRS.md` (toko turun, langit suasana lega, `.spotlight` di area tenda, `#call` tetap di `bottom: 18.8%`).
- [ ] Commit pembaruan dokumen (`docs(srs): ...`) sebelum menyentuh kode aplikasi.

### Fase 2: TDD Pre-Flight (Tahap 1 & Tahap 2)
- [ ] Tambahkan assertion di `tests/hud.test.ts` untuk memverifikasi posisi baru `.spotlight` (area tenda), `#call` (`bottom: 18.8%`), `.lamp-goal` bebas UI TikTok atas (`>= 14%`), dan anti-tumpuk label antrean.
- [ ] Jalankan `node --test tests/hud.test.ts` dan amati kegagalan TDD.

### Fase 3: Implementasi Tahap 1 (Tata Letak & Kamera)
- [ ] Sesuaikan kamera di `apps/renderer/index.ts` agar toko turun dan ruang langit atas terbuka luas.
- [ ] Sesuaikan `apps/renderer/style.css` (`.spotlight` di area tenda, `.lamp-goal`, `.cook-pill`, `.chef-bubble`, dan `#call` tetap `bottom: 18.8%`).
- [ ] Verifikasi visual Tahap 1 via `npm run record:eval` / browser sebelum masuk Tahap 2.

### Fase 4: Implementasi Tahap 2 (Animasi & Anti-Tumpuk Label)
- [ ] Terapkan anti-tumpuk label antrean di `apps/renderer/hud.ts` & `layout.ts`.
- [ ] Poles animasi suasana langit atas (`weather.ts`) dan kehalusan animasi karakter/koki.

### Fase 5: Validasi, Dokumentasi & Sinkronisasi
- [ ] Jalankan `npm run check`, `npm test`, `npm run build`, dan `node scripts/browser.mjs`.
- [ ] Perbarui `docs/STATUS.md`, commit ke `antigravity`, push ke `origin/antigravity`, dan verifikasi hash `HEAD`.
