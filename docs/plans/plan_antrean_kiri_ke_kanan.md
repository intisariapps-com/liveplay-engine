# Plan Analisa & Perubahan Jalur Antrean Kiri ke Kanan (`layout.ts`)

## 1. Konteks & Analisa Masalah Aktual
Pada implementasi S13 (`66e0e8d`), 2 papan bawah (`BERIKUTNYA` & `PORSI TERBANYAK` di `bottom: 25.2%`) dan `#call` (`bottom: 19%`) berada di bagian bawah lantai panggung.
Namun pada [apps/renderer/layout.ts](file:///d:/liveplay-engine/apps/renderer/layout.ts), jalur antrean masih memakai lajur vertikal lurus ke bawah:
- `SPAWN`: `[0, 15]` (karakter muncul dari bawah layar menembus `#call` dan papan S13).
- `WAITING` / `WALK_TO_QUEUE`: `[index % 2 === 0 ? -0.39 : 0.39, 1.48 + index * 2.15]` (barisan memanjang ke bawah hingga `z = 20.8`, langsung menabrak dan menutupi 2 papan S13 dan `#call` seperti terlihat pada tangkapan layar aktual `2026-12-25 20:45 WIB`).

### Mengapa Antrean Kiri ke Kanan Lebih Ideal?
1. **Bebas dari Papan Bawah S13 & `#call`**: Dengan memindahkan `SPAWN` ke sisi kiri (`[-6.2, 0.45]`) dan menyusun barisan antrean secara **horizontal dari kiri ke kanan** di depan loket (`z = 0.45`) serta baris kedua di lorong tengah (`z = 4.05`), seluruh 10 karakter antrean terlihat berada di **zona `z <= 4.05`**, jauh di atas papan S13 (`bottom: 25.2%`).
2. **Tidak Menabrak 4 Meja**:
   - Meja 0 & 1 berada di `z = 1.85` (kursi `z = 2.87`), sedangkan Meja 2 & 3 berada di `z = 6.2` (kursi `z = 7.22`).
   - Baris antrean 1 (`z = 0.45`) berada di antara loket (`z = -0.64`) dan meja depan (`z = 1.85`).
   - Baris antrean 2 (`z = 4.05`) berada di antara kursi meja depan (`z = 2.87`) dan meja belakang (`z = 6.2`).
3. **Alur Visual Alami**: Karakter masuk dari sisi kiri warung, berbaris rapi dari kiri ke kanan menuju loket `[0, -0.64]`, lalu berjalan ke kursi meja yang tersedia.

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (< 1.000) | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| `apps/renderer/layout.ts` | 17 | 983 | +14 / -3 | Aman (< 35 baris) |
| `tests/renderer.test.ts` | 27 | 973 | +8 | Aman (< 40 baris) |
| `docs/UI-UX.md` | 64 | 936 | +4 | Aman (< 70 baris) |
| `docs/STATUS.md` | 224 | 776 | +5 | Aman (< 235 baris) |

---

## 3. Arsitektur & Peta Koordinat Jalur Antrean Baru

```mermaid
flowchart LR
  S["SPAWN: (-6.2, 0.45) dari kiri"] --> Q2["Baris 2 (idx 5..9): z=4.05, x=-2.2..+2.2"]
  Q2 --> Q1["Baris 1 (idx 0..4): z=0.45, x=-2.6..+1.8 (kiri ke kanan)"]
  Q1 --> L["LOKET ORDERING/RECEIVING: (0, -0.64)"]
  L --> M["4 MEJA: z=1.85 & z=6.2 (kursi z=2.87 & z=7.22)"]
  M --> B["Zona Aman Bawah: 2 Papan S13 (bottom 25.2%) & #call (bottom 19%)"]
```

Pemetaan titik `position(phase, seat, index)`:
- **`SPAWN`**: `[-6.2, 0.45]`
- **Baris 1 (`index 0..4`)** di depan loket (`z = 0.45`), mengalir kiri → kanan menuju kepala antrean di kanan:
  `x = 1.8 - index * 1.1` → `(1.8, 0.7, -0.4, -1.5, -2.6)`
- **Baris 2 (`index 5..9`)** di lorong tengah (`z = 4.05`):
  `x = 2.2 - (index - 5) * 1.1` → `(2.2, 1.1, 0.0, -1.1, -2.2)`
- **Antrean tersembunyi (`index >= 10`)**: `[-6.2 - (index - 10) * 1.1, 0.45]` (tetap unik 30 titik dan `z > -0.64`).

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi & Peta UI/UX
- [ ] Perbarui `docs/UI-UX.md` untuk mencatat jalur antrean horizontal kiri-ke-kanan (`z = 0.45` dan `z = 4.05`) agar tetap berada di atas zona papan S13.

### Fase 2: TDD Pre-Flight
- [ ] Tambahkan asersi pada `tests/renderer.test.ts` yang memverifikasi seluruh 10 titik antrean terlihat (`index 0..9`) memiliki `z <= 4.1` (tidak turun ke area papan bawah) serta tetap unik (`30` titik) dan `z > -0.64`.
- [ ] Jalankan `node --test tests/renderer.test.ts` untuk mengamati kegagalan awal sebelum implementasi.

### Fase 3: Modifikasi Kode
- [ ] Ubah `apps/renderer/layout.ts` pada fungsi `position()` untuk menerapkan `SPAWN` dari kiri `[-6.2, 0.45]` dan 2 baris antrean horizontal kiri-ke-kanan (`z = 0.45` dan `z = 4.05`).

### Fase 4: Validasi & Pengujian
- [ ] Jalankan `corepack pnpm check` (`tsc --noEmit`).
- [ ] Jalankan `corepack pnpm test` (seluruh unit test lulus 100%).
- [ ] Jalankan `corepack pnpm build`.
- [ ] Jalankan `node scripts/browser.mjs` (verifikasi Playwright Chromium).

### Fase 5: Final Commit & Push
- [ ] Perbarui `docs/STATUS.md` dengan catatan perubahan jalur antrean kiri-ke-kanan.
- [ ] Commit seluruh perubahan terkait, push ke `origin/main`, dan verifikasi `git rev-parse HEAD` cocok dengan `git ls-remote origin main`.
