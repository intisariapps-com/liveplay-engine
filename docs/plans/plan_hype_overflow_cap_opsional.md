# Plan Detail: Proteksi Opsional `⚡ Batas Overflow Hype` (`cap-1-wave` / `no-overflow` / `unlimited`) untuk LIVE Nyata

> **Status:** Menunggu Persetujuan Pemilik (*Review Gate*)  
> **Branch Aktif:** `dev` (basis `148c85c`)  
> **Cakupan:** Lintas-Game (`panjat-pinang` & `warung-bakso` + Dashboard `2. Gameplay`)

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (RCA)

### Contextual Baseline & Temuan Kritis dari Log Live (`22:14:14 – 22:16:51`)
- Pada pengujian terminal live `panjat-pinang`, pengiriman 1× **`Bundaran HI` (`16.999` koin)** memicu `16.999 × 15 = 254.985⚡` masuk ke `overflowBank` tanpa batas atas.
- Dengan laju kuras `160⚡/detik`, cadangan tersebut memicu ledakan Wave beruntun selama **26,5 menit nonstop** (dan `TikTok Universe` `44.999` koin = **70 menit nonstop!**), yang berdampak fatal di LIVE nyata:
  1. **Gameplay Rusak (*Perma-Chaos*):** Setiap 10–15 detik arena otomatis meledak (`Oli` / `Chaos`), membuat pemanjat baru langsung jatuh tanpa sempat bermain.
  2. **Spam Audio & Boros Kuota TTS Azure:** TTS terus memanggil API puluhan kali berturut-turut.
  3. **Mematikan Insentif Saweran:** Penonton lain tidak lagi termotivasi mengirim gift/like karena bar terus penuh sendiri.
- **Keputusan Desain:** Menambahkan kontrol live **`⚡ Batas Overflow Hype` (`hypeOverflowCap`)** yang bersifat **opsional tanpa reset** di tab `2. Gameplay` pada kedua game (`panjat-pinang` & `warung-bakso`), dengan default aman **`cap-1-wave`** — sambil tetap menjamin **100% koin & skor Sultan tercatat utuh** (*Zero Lost Coins* di skor & SQLite `daily_coin_ledger`).

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (<1000) | Estimasi Dampak | Kepatuhan `< 1.000` Baris |
| :--- | :---: | :---: | :---: | :--- |
| `games/panjat-pinang/hype-tank.ts` | 260 | 740 | +18 baris (`HypeOverflowCapMode`, `setOverflowMode()`, clamp `overflowBank`) | ✅ Aman |
| `games/panjat-pinang/preset.ts` | 207 | 793 | +6 baris (`hypeOverflowCap` di preset, live rules & validator) | ✅ Aman |
| **`games/panjat-pinang/play.ts`** | **932** | **68** | **+3 baris** (hanya meneruskan `hype.setOverflowMode(...)`) | ⚠️ `>= 850` baris — **Hanya +3 baris (→ 935)**, seluruh logika di `hype-tank.ts` |
| `games/warung-bakso/hype-tank.ts` | 236 | 764 | +18 baris (`HypeOverflowCapMode`, `setOverflowMode()`, clamp `overflowBank`) | ✅ Aman |
| `games/warung-bakso/preset.ts` | 68 | 932 | +6 baris (`hypeOverflowCap` di preset & validator) | ✅ Aman |
| **`games/warung-bakso/play.ts`** | **980** | **20** | **+3 baris** (hanya meneruskan `hype.setOverflowMode(...)`) | ⚠️ `>= 850` baris — **Hanya +3 baris (→ 983)**, dilarang tambah logika lain di `play.ts`! |
| `apps/dashboard/games/panjat-pinang/workspace.tsx` | 407 | 593 | +10 baris (dropdown `⚡ Batas Overflow Hype` di `2. Gameplay`) | ✅ Aman |
| `apps/dashboard/settings.tsx` | 457 | 543 | +10 baris (dropdown `⚡ Batas Overflow Hype` di `2. Gameplay` Warung Bakso) | ✅ Aman |
| `docs/srs/04-gift-economy-6tier.md` & `docs/srs/panjat-pinang/03-*.md` | 34 & 36 | >960 | Sudah diperbarui (Fase 1) | ✅ Aman |

---

## 3. Arsitektur & Diagram Alur

```mermaid
flowchart LR
    GIFT["🎁 Gift Sultan Masuk\n(mis. Bundaran HI 16.999k)"] --> SCORE["100% Utuh:\n• Sultan Board\n• totalCoins\n• SQLite daily_coin_ledger"]
    GIFT --> ENERGY["Energi Hype (+254.985⚡)"]
    ENERGY --> MODE{"hypeOverflowCap\n(Live Tanpa Reset)"}
    MODE -- "cap-1-wave (Default)" --> C1["Finale Megah 6d +\noverflowBank <= 1× nextWaveCap\n(Maks 1 Wave cadangan)"]
    MODE -- "no-overflow" --> C2["Finale Megah 6d +\noverflowBank = 0\n(Reset bersih 0⚡)"]
    MODE -- "unlimited" --> C3["overflowBank tak terbatas\n(Khusus Demo / Pesta)"]
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Pembaruan SRS (Auto-SRS)
- [x] Perbarui `docs/srs/04-gift-economy-6tier.md`: dokumentasikan 3 mode `hypeOverflowCap` (`cap-1-wave`, `no-overflow`, `unlimited`) dan jaminan 100% akurasi skor & koin SQLite.
- [x] Perbarui `docs/srs/panjat-pinang/03-gift-6tier-hype-dan-animasi-3d.md`: sinkronkan kontrak `hypeOverflowCap` di Panjat Pinang.
- [x] Commit & push SRS + arsip Plan sebelum menyentuh kode.

### Fase 2: TDD Pre-Flight (Test-First)
- [ ] Tambah unit test di `tests/panjat-standard-sync.test.ts` (dan cek `tests/panjat-hype.test.ts` tetap hijau!):
  - [ ] Mode **`cap-1-wave` (default):** kirim gift `16.999` koin → memicu Grand Finale + `overflowBank` ter-clamp `<= 1× nextWaveCap` (tidak > 200.000⚡), sementara `totalCoins === 16999`.
  - [ ] Mode **`no-overflow`:** kirim gift `16.999` koin → memicu Grand Finale + `overflowBank === 0`.
  - [ ] Mode **`unlimited`:** kirim gift `16.999` koin → `overflowBank` menyimpan seluruh sisa energi tanpa cap (kompatibilitas penuh untuk mode pesta/demo & tes lama).
  - [ ] Uji pergantian live `configure({hypeOverflowCap: 'no-overflow'})` tanpa reset sesi di Panjat Pinang & Warung Bakso.
- [ ] Jalankan tes baru untuk memastikan gagal (*Red*) sebelum implementasi.

### Fase 3: Modifikasi Kode (Hype Tank, Preset, Play & Dashboard)
- [ ] **`games/panjat-pinang/hype-tank.ts` & `games/warung-bakso/hype-tank.ts`**:
  - [ ] Tambah tipe `HypeOverflowCapMode = 'cap-1-wave' | 'no-overflow' | 'unlimited'` dan metode `setOverflowMode(mode)` (default `'cap-1-wave'`; tetap pastikan tes lama `panjat-hype.test.ts` yang menguji `overflowBank` langsung pada `createPanjatHypeTank()` lulus tanpa regresi — cek nilai uji tes lama terlebih dahulu!).
  - [ ] Terapkan clamp `overflowBank` sesuai mode aktif saat energi berlebih masuk maupun saat mode diubah live.
- [ ] **`preset.ts` & `play.ts` (kedua game)**:
  - [ ] Tambah `hypeOverflowCap?: HypeOverflowCapMode` (default `'cap-1-wave'`) di `preset.ts` dan teruskan ke `hype.setOverflowMode(...)` di init + `configure()` (`<= +3` baris di masing-masing `play.ts`).
- [ ] **Dashboard (`2. Gameplay` kedua game)**:
  - [ ] Tambahkan dropdown **`⚡ Batas Overflow Hype`** di `apps/dashboard/games/panjat-pinang/workspace.tsx` dan `apps/dashboard/settings.tsx` (`Aman LIVE · Maks 1 Wave` / `Sekali Ledak · Tanpa Overflow` / `Tanpa Batas · Mode Pesta/Demo`).

### Fase 4: Validasi Lintas-Lapisan (`CHANGE-IMPACT-GATE`)
- [ ] Jalankan `npm run check` (`tsc --noEmit`) — 0 error.
- [ ] Jalankan `npm run build` (`node scripts/build.mjs`) — lulus tanpa error.
- [ ] Jalankan seluruh unit test terkait (`tests/panjat-*.test.ts`, `tests/play.test.ts`, `tests/dashboard*.test.ts`, `tests/packaging.test.ts`) — wajib 100% lulus.
- [ ] Verifikasi metrik baris `games/warung-bakso/play.ts` (`< 990`) dan `games/panjat-pinang/play.ts` (`< 940`).

### Fase 5: Update `STATUS.md`, Commit & Push ke `origin/dev`
- [ ] Perbarui `docs/STATUS.md` dengan fitur & bukti validasi terbaru.
- [ ] Commit seluruh perubahan ke `dev`, `git push origin dev`, dan verifikasi `git rev-parse HEAD` === `git ls-remote origin refs/heads/dev`.
