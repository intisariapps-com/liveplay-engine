# Plan Detail: Menurunkan Kartu `Porsi Terbanyak` di Bawah `#call` & Mengaktifkan Rotasi Teks Ajakan Interaktif

## 1. Konteks, Jawaban Analisa Kode Aktual & Desain Tata Letak Baru

### A. Jawaban Jujur Berdasarkan Kode Aktual (`apps/renderer/hud.ts`)
- **Apakah teks `Ketik BAKSO` (`#call`) saat ini sudah berubah-ubah mengarahkan user berinteraksi?**
  - **BELUM aktif di layar saat ini.** Fungsi rotasinya (`pickCallHint(timeSec, queueS08)`) sebenarnya **sudah ada** di [apps/renderer/hud.ts](file:///d:/liveplay-engine/apps/renderer/hud.ts#L131-L137), tetapi pada pembaruan Beta 7.1 bagian `syncSpotlight()` mengunci teks `#call` menjadi statis `'Main gratis: ketik <b>BAKSO</b>'` sehingga `pickCallHint()` tidak lagi dipanggil.
- **Posisi Kartu `Porsi terbanyak` Saat Ini (`apps/renderer/style.css`)**:
  - `.boards` (`Porsi terbanyak`) saat ini berada di **`bottom: 24.5%`** (di **atas** `#call` yang berada di `bottom: 18.8%`), sehingga masih sedikit menutupi meja kanan depan.

### B. Rancangan Baru (4 Meja 100% Terbuka + Rotasi Ajakan Interaktif)
1. **Tukar & Turunkan Posisi Vertikal (`#call` di Atas, `Porsi terbanyak` di Bawah Kanan)**:
   - **`#call` (Teks Ajakan Interaktif)** ditempatkan di **`bottom: 24.5%`** (tengah horizontal, melayang rapi di tepi depan lantai teras, sangat mudah dibaca penonton).
   - **`.boards` (`Porsi terbanyak`, 1 kartu ramping di kanan bawah)** diturunkan ke **`bottom: 11.2%`, `right: 3.5%`, `width: 45%`, `height: 21.5cqw`** — tepat **di bawah `#call`** dan tetap **di atas zona bar tombol bawah TikTok LIVE (`0%–10%`)**, serta di sisi kanan sehingga tidak tertabrak aliran komentar chat TikTok di sisi kiri bawah!
   - **Dampak Visual 3D**: Keempat meja bundar (`tables 0–3`) dan seluruh area teras 3D kini **100% terbuka bersih** tanpa tertutup kartu HUD!
2. **Aktifkan Kembali Rotasi Teks Interaktif pada `#call` (`pickCallHint` Diperkaya)**:
   - Saat sesi `running` & `online`, `#call` berputar otomatis tiap **6 detik** mengarahkan seluruh interaksi gratis yang aktif di warung:
     1. `Main gratis: ketik <b>BAKSO</b>!`
     2. `Coba: <b>BAKSO PEDAS</b> 🌶️ / <b>JUMBO</b>!`
     3. `Lagi antre? Ketik <b>JOGET</b> / <b>LOMPAT</b> / <b>MANTAP</b>!`
     4. `Ubah cuaca: 3× ketik <b>HUJAN</b> / <b>MALAM</b> / <b>PAGI</b>!`
     5. *(Tambahan otomatis bila `queueS08` aktif)*: `Sudah selesai? Ketik <b>KELUAR</b>!`
     6. *(Prioritas otomatis bila ada meja penuh/tumpah)*: `Meja penuh! Ketik <b>BERSIH</b> bantu koki!`
   - Saat sesi `paused`, `ready`, atau putus koneksi, `#call` tetap menampilkan status peringatan yang jelas (`Sesi dijeda` / `Menunggu mulai` / `Koneksi terputus`).

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (<1.000) | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| [apps/renderer/hud.ts](file:///d:/liveplay-engine/apps/renderer/hud.ts) | 448 | 552 | +10 baris (~458) | Aman |
| [apps/renderer/style.css](file:///d:/liveplay-engine/apps/renderer/style.css) | 71 | 929 | +2 baris (~73) | Aman |
| [scripts/check-ui-symmetry.mjs](file:///d:/liveplay-engine/scripts/check-ui-symmetry.mjs) | 94 | 906 | +4 baris (~98) | Aman |
| [tests/hud.test.ts](file:///d:/liveplay-engine/tests/hud.test.ts) | 460 | 540 | +12 baris (~472) | Aman |
| [docs/UI-UX.md](file:///d:/liveplay-engine/docs/UI-UX.md) & [docs/SRS.md](file:///d:/liveplay-engine/docs/SRS.md) | 73 / 195 | >800 | +4 baris | Aman |

---

## 3. Diagram Zona Vertikal Baru (9:16 HP TikTok LIVE)

```mermaid
flowchart TD
  Z1["0% – 13.5% · Zona Aman Atas TikTok + Awan 3D & Timer LIVE"] --> Z2["13.8% – 22% · Marquee 2 Baris 13 Gift Berjalan ke Kiri"]
  Z2 --> Z3["22.8% – 30% · Spotlight / Balon Ucapan Sementara (Atas Atap)"]
  Z3 --> Z4["30% – 72% · Warung Bakso, LED 3D, Koki & SELURUH 4 MEJA 100% BEBAS!"]
  Z4 --> Z5["bottom: 24.5% · #call (Teks Ajakan Interaktif Berubah-ubah Tiap 6 dtk)"]
  Z5 --> Z6["bottom: 11.2% (Kanan) · Kartu Porsi Terbanyak (Ramping, Bebas Chat Kiri)"]
  Z6 --> Z7["bottom: 0% – 10% · Zona Aman Bar Tombol Bawah TikTok LIVE"]
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1 · Sinkronisasi Dokumentasi (`docs/UI-UX.md` & `docs/SRS.md`)
- [ ] Perbarui koordinat HUD bawah pada `docs/UI-UX.md` dan `docs/SRS.md`: `#call` di `bottom: 24.5%` (rotasi ajakan interaktif 6 detik) dan `.boards` (`Porsi terbanyak`) di bawah `#call` pada `bottom: 11.2%`, `right: 3.5%`, `height: 21.5cqw`.
- [ ] Auto-commit pembaruan dokumen SRS & UI-UX.

### Fase 2 · TDD Pre-Flight (Red)
- [ ] Perbarui unit test di `tests/hud.test.ts`:
  - Verifikasi `pickCallHint()` berputar melewati seluruh ajakan interaktif (`BAKSO`, `PEDAS/JUMBO`, `JOGET/LOMPAT/MANTAP`, `HUJAN/MALAM/PAGI`, `KELUAR`, serta prioritas `BERSIH` saat meja penuh).
  - Verifikasi `createHud` benar-benar memperbarui teks `#call` saat `tick()` berjalan (tidak lagi statis!).
  - Verifikasi CSS menempatkan `#call` di `bottom: 24.5%` dan `.boards` di bawahnya pada `bottom: 11.2%`.
- [ ] Jalankan `node --test tests/hud.test.ts` dan konfirmasi gagal (RED).

### Fase 3 · Implementasi Rotasi `#call` & Penurunan Kartu `Porsi Terbanyak`
- [ ] Perbarui `apps/renderer/hud.ts`:
  - Perkaya `pickCallHint(timeSec, queueS08, spilled)` dengan ajakan interaktif lengkap dan panggil kembali di `syncSpotlight()` agar `#call` berputar halus setiap 6 detik via `tick(sec)`.
- [ ] Perbarui `apps/renderer/style.css`:
  - Pindahkan `#call` ke `bottom: 24.5%`.
  - Turunkan `.boards` ke `bottom: 11.2%; right: 3.5%; width: 45%;` dengan `.card` ramping (`height: 21.5cqw`, `padding: .9cqw 1.4cqw`) agar 3 baris Top Porsi tetap tajam tanpa *overflow* dan tetap di atas zona tombol bawah TikTok (`0%–10%`).
- [ ] Sesuaikan `scripts/check-ui-symmetry.mjs` agar memverifikasi `#call` berada **di atas** `.card.rank` (`metric.cta.bottom < metric.cards[0].y`), tanpa tumpang tindih dan tanpa *overflow*.

### Fase 4 · Validasi Penuh & Verifikasi Visual 1080px
- [ ] Jalankan `npm run check`, `npm test`, `npm run build`, `npm run e2e`, dan `node scripts/check-ui-symmetry.mjs`.
- [ ] Lampirkan screenshot 1080px terbaru yang membuktikan ke-4 meja terbuka penuh, `#call` di atas kartu `Porsi terbanyak`, dan teks `#call` berubah-ubah.

### Fase 5 · Final Commit, Push & Serah Terima
- [ ] Perbarui `docs/STATUS.md` dengan bukti pengujian lengkap.
- [ ] Commit & push ke `origin/refactor/kurangi-overcoding` dan verifikasi hash `HEAD` == `git ls-remote origin refactor/kurangi-overcoding`.
