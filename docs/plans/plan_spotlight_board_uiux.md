# Plan Penyempurnaan Papan Ucapan, Spotlight 2D & Proporsi UI/UX 9:16

## 1. Konteks & Analisa Akar Masalah (RCA) dari Screenshot Aktual
Berdasarkan tangkapan layar pratinjau `9:16` terbaru (`2026-12-25 21:05 WIB`), ditemukan **3 masalah UX & psikologi kreator**:
1. **Papan 3D terlalu kecil & mepet ke tepi atas layar (`0%–8%`)**:
   - Karena perspektif 3D miring dan posisinya sangat tinggi (mendekati zona notch/profil host TikTok LIVE), teks ucapan (`MAKASIH BIMA! / 3x ROSE`) dan teguran (`YUK SELESAIKAN!`) di papan 3D terasa **terlalu kecil dan kurang mencolok** di layar HP.
   - Dari sisi **psikologi kreator & *Hero Moment***: pemberi Gift/Follow ingin melihat namanya tampil **besar, tajam, dan meriah** (bukan teks tipis di pojok atas yang tertutup profil host).
2. **Identitas Warung Hilang saat Ucapan Tampil**:
   - Penonton baru yang *scroll* masuk ke LIVE saat papan berubah warna kehilangan identitas brand `WARUNG BAKSO NUSANTARA`. Lebih ideal jika papan 3D tetap memancarkan warna tema/identitas yang kuat, sementara **pesan ucapan detail tampil besar lewat Kartu Spotlight 2D sementara**.
3. **2 Papan Bawah (`.boards`) Sedikit Menyentuh Meja 3 & Meja 4**:
   - Pada tangkapan layar, tepi atas kotak `BERIKUTNYA` dan `PORSI TERBANYAK` menyentuh bibir bawah kursi meja belakang.

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (< 1.000) | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| `apps/renderer/board.ts` | 93 | 907 | +10 / -6 | Aman (< 110 baris) |
| `apps/renderer/hud.ts` | 119 | 881 | +32 / -4 | Aman (< 160 baris) |
| `apps/renderer/style.css` | 20 | 980 | +12 / -3 | Aman (< 35 baris) |
| `apps/renderer/index.ts` | 243 | 757 | +3 / -3 | Aman (< 250 baris) |
| `tests/hud.test.ts` | 78 | 922 | +14 | Aman (< 100 baris) |
| `docs/UI-UX.md` | 64 | 936 | +8 / -3 | Aman (< 75 baris) |
| `docs/STATUS.md` | 241 | 759 | +6 | Aman (< 255 baris) |

---

## 3. Arsitektur & Desain UI/UX Ideal (*Dual-Feedback 3D + Spotlight 2D*)

```mermaid
flowchart TD
  EV["Event Masuk: GIFT / FOLLOW / LIKE / SHARE / Teguran 8d / Meja Penuh"] --> B3D["Papan 3D Atap (board.ts): Berpendar Warna Tema & Ukuran 5.85 x 1.48 + Margin Atas Aman"]
  EV --> SP2D["Kartu Spotlight 2D (.spotlight di hud.ts): Pop-in Besar & Tajam (bottom: 43%, 3.5–4 detik)"]
  EV --> FX3D["Animasi Partikel 3D (gifts3d.ts) + TTS 10 Variasi (tts.ts)"]
  SP2D -->|"Otomatis hilang setelah selesai"| CLEAN["Layar Kembali Bersih: 4 Meja & Koki Terlihat Penuh"]
```

### Rincian Desain Berbasis Psikologi Penonton & Aspek Kreator
1. **Margin Atas Aman + Papan 3D Lebih Tegas (`index.ts` & `board.ts`)**:
   - Turunkan sedikit `lookAt.z` dari `2.75` ke `2.35` (`position.z` `29.35` → `28.95`) dan frustum `4.6` agar di atas atap warung tersedia ruang aman ~`4%` (bebas dari notch & pill profil host TikTok LIVE), sekaligus memperbesar papan 3D menjadi `5.85 × 1.48`.
   - Papan 3D tetap memancarkan warna tema (merah marun normal, hijau-emas saat `thanks`, amber saat `warn`, merah terang saat `spilled`) dengan tipografi lebih besar (`font 104px / 70px`).
2. **Kartu Spotlight 2D Besar & Animasi *Pop-In* (`.spotlight` di `hud.ts` & `style.css`)**:
   - Hanya muncul sementara (`3,5–4 detik`) ketika ada `thanks` (`GIFT`, `FOLLOW`, `LIKE`, `SHARE`), `reminder` (teguran 8d), atau `spilled` (meja penuh).
   - Diposisikan di **`bottom: 43.5%`** (di atas 2 papan `.boards` dan di bawah kepala koki/loket), lebar `86%`, dengan:
     * **Ikon visual besar** (`🎁` / `❤️` / `⭐` / `📢` / `⚠️` / `🍽️`),
     * **Judul besar & tajam (`4.2cqw`)** untuk nama penonton (*Hero Moment* terbaca jelas di layar HP kecil),
     * **Subteks jelas (`2.8cqw`)** + animasi CSS `@keyframes spotlightPop` halus (tanpa beban JS/FPS).
   - Mendukung 3 gaya tema: `.spotlight.thanks` (hijau-emas pendar), `.spotlight.warn` (kuning amber), `.spotlight.spilled` (merah terang).
3. **Proporsi 2 Papan Bawah Lebih Ramping (`.boards` di `style.css`)**:
   - Turunkan sedikit posisi `.boards` ke `bottom: 24.4%` dengan `min-height: 15.2cqw` dan `padding: 1.2cqw 1.8cqw` agar ada jarak napas bersih antara kursi Meja 3/4 dan tepi atas papan `BERIKUTNYA` / `PORSI TERBANYAK`, sementara `#call` tetap aman di `bottom: 18.8%` (di atas zona chat TikTok `0%–18%`).

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi & Peta UI/UX
- [ ] Perbarui `docs/UI-UX.md` untuk mencatat kamera baru (`-4.6..4.6`, `lookAt(0, 0, 2.35)`), papan 3D (`5.85 × 1.48`), Kartu Spotlight 2D (`.spotlight` di `bottom: 43.5%`), dan proporsi ramping `.boards` (`bottom: 24.4%`).
- [ ] Commit perubahan `docs/UI-UX.md`.

### Fase 2: TDD Pre-Flight
- [ ] Tambahkan unit test di `tests/hud.test.ts` untuk helper `resolveSpotlight(snapshot, inspecting)` (memverifikasi `null` saat normal, tema `thanks`/`warn`/`spilled`, ikon, judul, subteks) serta aturan CSS `.spotlight` (`bottom:43.5%`) dan `.boards` (`bottom:24.4%`).
- [ ] Jalankan `node --test tests/hud.test.ts` untuk mengamati kegagalan awal sebelum implementasi.

### Fase 3: Modifikasi Kode
- [ ] Perbarui `apps/renderer/board.ts`: perbesar ukuran mesh papan 3D (`5.85 × 1.48`) dan tipografi `104px / 70px`.
- [ ] Perbarui `apps/renderer/hud.ts`: tambahkan `resolveSpotlight` dan elemen `.spotlight` sementara (otomatis attach saat ada event, detach saat normal/reset/dispose).
- [ ] Perbarui `apps/renderer/index.ts`: sesuaikan kamera (`-4.6..4.6`, `lookAt(0, 0, 2.35)`) dan teruskan status `inspecting` ke `hud.update(s, online, action?.phase === 'inspect')`.
- [ ] Perbarui `apps/renderer/style.css`: tambahkan gaya & animasi `@keyframes spotlightPop` untuk `.spotlight` (`bottom: 43.5%`) serta rapikan `.boards` (`bottom: 24.4%`, `min-height: 15.2cqw`).

### Fase 4: Validasi & Pengujian
- [ ] Jalankan `corepack pnpm check` (`tsc --noEmit`).
- [ ] Jalankan `corepack pnpm test` (seluruh unit test lulus 100%).
- [ ] Jalankan `corepack pnpm build`.
- [ ] Jalankan `node scripts/browser.mjs` (verifikasi Playwright Chromium).

### Fase 5: Final Commit & Push
- [ ] Perbarui `docs/STATUS.md` dengan catatan penyempurnaan Spotlight 2D & proporsi papan.
- [ ] Commit seluruh berkas terkait, push ke `origin/main`, dan verifikasi `git rev-parse HEAD` cocok dengan `git ls-remote origin main`.
