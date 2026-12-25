# Plan Perbaikan Koordinat HUD 9:16 (S13 & S08)

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya
Pada implementasi **Fase 11 (`6338cfc`)** dan **Phase 10D (`380ce14`)** di branch `main`, ditambahkan 3 elemen HUD baru di layar `/game`: `#menu-badge`, `#queue-status`, dan `.eat-reminder`.
Berdasarkan verifikasi visual dari dua tangkapan layar aktual pengguna (`2026-12-25 19:31 WIB`) dibandingkan dengan peta zona [docs/UI-UX.md](../UI-UX.md), ditemukan **3 tabrakan tata letak**:
1. `#menu-badge` (`top: 8.2%`) menyentuh bagian atas papan nama 3D `WARUNG BAKSO NUSANTARA` (zona terlarang `10%–19%`).
2. `.eat-reminder` (`top: 27.5%`) menutupi kepala koki di loket (zona `19%–36%`).
3. `#queue-status` (`bottom: 14.2%`) masuk ke zona bawah `82%–100%` (`bottom: 0%–18%`) yang rawan tertutup kolom chat dan tombol bawah TikTok LIVE.

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (< 1.000) | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| `apps/renderer/hud.ts` | 81 | 919 | -15 / +10 | Aman (< 100 baris) |
| `apps/renderer/style.css` | 18 | 982 | -2 / +2 | Aman (< 30 baris) |
| `apps/renderer/index.ts` | 264 | 736 | +2 / -1 | Aman (< 300 baris) |
| `tests/hud.test.ts` | 58 | 942 | +6 / -4 | Aman (< 80 baris) |
| `docs/UI-UX.md` | 67 | 933 | +8 / -2 | Aman (< 90 baris) |
| `docs/STATUS.md` | 207 | 793 | +5 | Aman (< 220 baris) |

---

## 3. Arsitektur & Peta Zona Vertikal Baru (9:16)

```mermaid
flowchart TD
  Z1["0% - 4%: Langit Atas (Status HP / Notch)"]
  Z2["3.5% - 8%: #score (Peringkat 3 Besar)"]
  Z3["10% - 19%: Papan Nama 3D WARUNG BAKSO NUSANTARA (Bebas HUD)"]
  Z4["19% - 33%: Kanopi & Kepala Koki (Bebas HUD)"]
  Z5["34%: .table-alert & .eat-reminder (Alert/Teguran Sementara)"]
  Z6["36% - 70%: 4 Meja Pelanggan & Antrean Tengah"]
  Z7["bottom 30%: .thanks-banner (Ucapan Gift/Follow 3.5d)"]
  Z8["bottom 24.8%: #queue-status (Berikutnya / +N menunggu)"]
  Z9["bottom 19%: #call (Ketik BAKSO untuk main! / Status Jeda & Putus)"]
  Z10["bottom 0% - 18%: Zona Aman UI TikTok LIVE (Chat & Tombol)"]
  Z1 --> Z2 --> Z3 --> Z4 --> Z5 --> Z6 --> Z7 --> Z8 --> Z9 --> Z10
```

Perubahan inti:
- **Menghapus `#menu-badge` terpisah** di `top: 8.2%` agar papan nama 3D (`10%–19%`) bersih 100%.
- **Menyatukan indikator status ke `#call`** (`bottom: 19%`): saat `running && online` tetap menampilkan `Ketik <b>BAKSO</b> untuk main!`; saat `paused` menampilkan `Sesi dijeda`; saat `ready` menampilkan `Menunggu mulai`; saat putus koneksi menampilkan `Koneksi terputus`.
- **Memindahkan `.eat-reminder` ke `top: 34%`** (sejajar `.table-alert`) agar kepala koki (`19%–33%`) tidak tertutup.
- **Menaikkan `#queue-status` ke `bottom: 24.8%`** dan **`.thanks-banner` ke `bottom: 30%`** agar seluruh HUD bawah berada di atas zona chat/tombol TikTok LIVE (`bottom > 18%`).

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi & Peta UI/UX
- [ ] Perbarui `docs/UI-UX.md` bagian 2, 3, dan tabel katalog bagian 5 untuk mencantumkan koordinat aktual `#queue-status` (`bottom: 24.8%`), `.eat-reminder` (`top: 34%`), `.thanks-banner` (`bottom: 30%`), dan peran `#call` (`bottom: 19%`).

### Fase 2: TDD Pre-Flight
- [ ] Perbarui `tests/hud.test.ts` agar menguji helper status `#call` (`formatCallStatus` / `formatMenuStatus`) dan `#queue-status`, serta verifikasi posisi CSS di `apps/renderer/style.css` tidak memakai zona terlarang.
- [ ] Jalankan `node --test tests/hud.test.ts` untuk mengamati kegagalan sebelum implementasi.

### Fase 3: Modifikasi Kode
- [ ] Ubah `apps/renderer/hud.ts`: hapus pembuatan `#menu-badge`, terima elemen `#call` (atau sinkronkan `#call` dari `hud.ts`) agar menampilkan `callToAction` saat `running && online` dan pesan status saat jeda/ready/terputus.
- [ ] Ubah `apps/renderer/index.ts`: teruskan `#call` ke `createHud(stage, callEl)` jika diperlukan, dan pastikan `hud.dispose()` tetap bersih.
- [ ] Ubah `apps/renderer/style.css`: hapus aturan `#menu-badge`, ubah `.eat-reminder` ke `top: 34%`, ubah `#queue-status` ke `bottom: 24.8%`, dan ubah `.thanks-banner` ke `bottom: 30%`.

### Fase 4: Validasi & Pengujian
- [ ] Jalankan `corepack pnpm check` (`tsc --noEmit`).
- [ ] Jalankan `corepack pnpm test` (seluruh unit test lulus 100%).
- [ ] Jalankan `corepack pnpm build`.
- [ ] Jalankan `node scripts/browser.mjs` (verifikasi Playwright Chromium).

### Fase 5: Final Commit & Push
- [ ] Perbarui `docs/STATUS.md` dengan catatan perbaikan tata letak HUD 9:16.
- [ ] Commit seluruh perubahan terkait, push ke `origin/main`, dan verifikasi `git rev-parse HEAD` cocok dengan `git ls-remote origin main`.
