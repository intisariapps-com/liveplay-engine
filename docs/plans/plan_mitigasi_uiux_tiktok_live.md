# Plan Detail: Mitigasi Tata Letak UI/UX 9:16 Berdasarkan LIVE TikTok Aktual (`IMG_3359.MP4`)

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya
- **Baseline Terkini**: Branch `main` & `antigravity` di `c2ab249` (`npm run check`, `npm test` **177/177**, `npm run build` lulus).
- **Temuan Audit Video LIVE TikTok Asli ([IMG_3359.MP4](file:///C:/Users/ripal/Downloads/IMG_3359.MP4))**:
  1. **Zona Atas (`0% – 13.5%`) Tertabrak UI TikTok LIVE**:
     - UI TikTok di HP menempatkan pill profil host + badge ranking (`0 / 5rb`) di kiri atas (`0%–13%`) serta jumlah penonton + tombol tutup `X` di kanan atas (`0%–8%`).
     - Posisi `.spotlight` saat ini (`top: 5.5%`) dan `.lamp-goal` (`top: 10.6%`) tertutup sebagian oleh UI atas TikTok karena ruang langit di atas atap warung (`~14%`) terlalu sempit.
  2. **Zona Bawah (`bottom: 18.8%` & `24.4%`) Relatif Aman, Hanya Perlu Margin Kiri Bawah**:
     - `#call` dan `.boards` aman di atas bar tombol komentar/Gift/Like TikTok (`0%–12%` dari bawah), namun chat komentar TikTok kiri bawah saat ramai naik mendekati tepi bawah kartu `BERIKUTNYA`.
  3. **Tumpukan Label Nama di Antrean Loket & Sinkronisasi `.cook-pill` / `.chef-bubble`**:
     - Saat 3–5 pelanggan mengantre berdempetan di depan loket, `.label` saling menumpuk. Selain itu, bila posisi toko 3D diturunkan, `.cook-pill` (`top: 24.8%`) dan `.chef-bubble` (`top: 31.2%`) wajib ikut bergeser agar tidak menutupi papan nama `WARUNG BAKSO NUSANTARA`.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (<1.000) | Estimasi Dampak | Status Kepatuhan |
|---|---:|---:|---:|---|
| [apps/renderer/index.ts](file:///d:/liveplay-engine/apps/renderer/index.ts) | 398 | 602 | ±2 baris (~398) | Aman |
| [apps/renderer/style.css](file:///d:/liveplay-engine/apps/renderer/style.css) | 44 | 956 | +8 baris (~52) | Aman |
| [apps/renderer/hud.ts](file:///d:/liveplay-engine/apps/renderer/hud.ts) | 428 | 572 | +12 baris (~440) | Aman |
| [apps/renderer/layout.ts](file:///d:/liveplay-engine/apps/renderer/layout.ts) | 20 | 980 | +4 baris (~24) | Aman |
| [docs/UI-UX.md](file:///d:/liveplay-engine/docs/UI-UX.md) | 69 | 931 | +15 baris (~84) | Aman |
| [docs/SRS.md](file:///d:/liveplay-engine/docs/SRS.md) | 169 | 831 | +5 baris (~174) | Aman |
| [tests/hud.test.ts](file:///d:/liveplay-engine/tests/hud.test.ts) | 441 | 559 | +25 baris (~466) | Aman |

---

## 3. Arsitektur & Peta Zona Baru (9:16)

```mermaid
flowchart TB
  Z1["0% - 12.5%: Zona UI TikTok Atas (Profil Host, 0/5rb, Penonton, X) -> KOSONGKAN"]
  Z2["12.5% - 20.5%: Zona Langit Bersih (.spotlight di top: 13%, .lamp-goal di top: 18.8%)"]
  Z3["21% - 30%: Papan Nama 3D WARUNG BAKSO NUSANTARA (Diturunkan oleh Kamera)"]
  Z4["30% - 63%: Kanopi, Koki, Loket (.cook-pill & .chef-bubble), Antrean & 4 Meja"]
  Z5["63% - 81%: .boards (bottom: 25.5%) & #call (bottom: 19.5%)"]
  Z6["81% - 100%: Zona Chat & Tombol TikTok Bawah -> KOSONGKAN"]
  Z1 --> Z2 --> Z3 --> Z4 --> Z5 --> Z6
```

### Rincian Perubahan Teknis:
1. **Penurunan Proyeksi Warung 3D (`apps/renderer/index.ts`)**:
   - Sesuaikan `view.lookAt(0, y, 1.45)` / `view.position` (mis. menaikkan target `y` dari `0.95` ke `~1.75–1.95`) sehingga atap & papan nama `WARUNG BAKSO NUSANTARA` turun ~`6%–7%` ke `21%–30%`.
2. **Relokasi Elemen HUD (`apps/renderer/style.css`)**:
   - `.spotlight`: `top: 5.5%` → **`top: 13%`** (bebas dari UI profil host & tombol `X` TikTok, di atas atap warung).
   - `.lamp-goal`: `top: 10.6%` → **`top: 18.8%`** (tepat di atas atap warung, bebas dari badge `0 / 5rb`).
   - `.cook-pill`: `top: 24.8%` → **`top: 30.8%`** (mengikuti posisi loket baru agar tidak menutup papan nama 3D).
   - `.chef-bubble`: `top: 31.2%` → **`top: 36.8%`**.
   - `.boards`: `bottom: 24.4%` → **`bottom: 25.5%`** (sedikit lebih tinggi agar aman dari lonjakan chat TikTok kiri bawah) & `#call`: `bottom: 18.8%` → **`bottom: 19.5%`**.
3. **Anti-Tumpuk Label Antrean (`apps/renderer/hud.ts` & `layout.ts`)**:
   - Beri jarak horizontal lebih lega pada slot antrean dan *stagger* vertikal tipis pada `.label` pelanggan yang sedang mengantre agar nama penonton tidak saling menimpa.
4. **Ruang Terbuka untuk Masukan Pemilik**:
   - Bagian ini siap menerima masukan tambahan dari pemilik (misalnya ukuran font, posisi elemen tertentu, warna/kontras saat malam/hujan, atau elemen tambahan yang ingin dihapus/dipindahkan) sebelum eksekusi dimulai.

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi & Kontrak (`docs/UI-UX.md` & `docs/SRS.md`)
- [ ] Catat seluruh masukan tambahan dari pemilik ke dalam peta zona & tabel kontrak.
- [ ] Perbarui koordinat zona `docs/UI-UX.md` dan ringkasan `S13`/`S11.2` di `docs/SRS.md`.
- [ ] Commit pembaruan dokumen (`docs(srs): ...`) sebelum menyentuh kode aplikasi.

### Fase 2: TDD Pre-Flight (Tes Gagal Lebih Dulu)
- [ ] Tambahkan assertion di `tests/hud.test.ts` untuk memastikan koordinat aman (`.spotlight` ≥ `12.5%`, `.lamp-goal` di bawah `.spotlight`, serta anti-tumpuk label antrean).
- [ ] Jalankan `node --test tests/hud.test.ts` dan amati kegagalan TDD.

### Fase 3: Implementasi Kode
- [ ] Sesuaikan kamera di `apps/renderer/index.ts` agar toko 3D turun ke zona target.
- [ ] Sesuaikan CSS di `apps/renderer/style.css` (`.spotlight`, `.lamp-goal`, `.cook-pill`, `.chef-bubble`, `.boards`, `#call`).
- [ ] Terapkan jarak/stagger label antrean di `apps/renderer/hud.ts` / `layout.ts` dan terapkan masukan tambahan pemilik.

### Fase 4: Validasi Visual & Pengujian Otomatis
- [ ] Jalankan `npm run check`, `npm test`, `npm run build`, dan `node scripts/browser.mjs`.
- [ ] Rekam evaluasi 9:16 (`npm run record:eval` / tombol `Rekam (AI)`) untuk memeriksa visual aktual semua zona (kosong, antre ramai, malam/hujan, spotlight).

### Fase 5: Finalisasi & Sinkronisasi
- [ ] Perbarui `docs/STATUS.md`, commit ke `antigravity`, push ke `origin/antigravity`, dan verifikasi hash `HEAD`.
