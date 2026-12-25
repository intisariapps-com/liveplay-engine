# Rencana Kerja: Fitur S11 — Tumpukan Mangkuk, Meja Berantakan & Bersih Meja

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya
- **Baseline proyek (`antigravity` @ `5cd1d0a`)**:
  - Beta 5 telah memiliki 4 meja (`0–3`), 1 loket, `games/warung-bakso/activity.ts` (kendali koki `cook`/`clean`), NPC saat sepi (`D4–D5`), aturan live tanpa reset (`POST /api/live` untuk `cooldown` & `npc`), dan suasana warung sinkron (Audio + Visual 3D).
  - Seluruh **71/71** unit test, `tsc --noEmit`, `build`, `scripts/browser.mjs`, dan `scripts/check-sound.mjs` lulus.
- **Kebutuhan Fitur Baru (`S11`)**:
  - Mangkuk kotor menumpuk di setiap meja setiap kali pelanggan selesai makan.
  - Tinggi maksimal tumpukan mangkuk (`maxBowls`, misal `0` = mati, `1–15` aktif) dapat diatur di Dashboard secara langsung (*live* tanpa Reset).
  - Saat tumpukan mencapai batas, mangkuk tumpah / meja berantakan, antrean ke kursi berhenti, dan koki (pemilik warung) keluar berjalan menuju meja berantakan untuk membersihkannya.
  - Aksi bersih meja dipicu melalui **3 jalur**: komentar penonton (`bersih`), tombol host (`Bersihkan meja`), atau **auto-bersihkan** setelah batas waktu tunggu (membeku saat `Jeda`).

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| `games/warung-bakso/preset.ts` | 19 | 981 | +10 baris | Aman |
| `games/warung-bakso/activity.ts` | 38 | 962 | +25 baris | Aman |
| `games/warung-bakso/play.ts` | 133 | 867 | +45 baris | Aman |
| `apps/renderer/layout.ts` | 17 | 983 | +5 baris | Aman |
| `apps/renderer/chef.ts` | 77 | 923 | +45 baris | Aman |
| `apps/renderer/index.ts` | 236 | 764 | +45 baris | Aman |
| `apps/dashboard/config.ts` | 30 | 970 | +10 baris | Aman |
| `apps/dashboard/settings.tsx` | 153 | 847 | +15 baris | Aman |
| `apps/server/index.ts` | 241 | 759 | +5 baris | Aman |
| `docs/SRS.md` | 119 | 881 | +18 baris | Aman |

> **Catatan modularisasi**: Jika logika tumpukan mangkuk & visual tumpah di meja bertambah, pisahkan helper ke `apps/renderer/tables.ts` agar `apps/renderer/index.ts` tetap ramping (< 300 baris).

---

## 3. Arsitektur & Diagram Alur

```mermaid
flowchart TD
  E["Pelanggan selesai makan<br/>(EATING → LEAVING di meja i)"] --> B["bowls[i] += 1"]
  B --> C{"maxBowls > 0 &&<br/>bowls[i] >= maxBowls?"}
  C -- Tidak --> N["Meja i tetap bersih / bertumpuk"]
  C -- Ya --> S["spilled[i] = true<br/>Antrean ke kursi berhenti"]
  S --> T{"Pemicu Bersih Meja"}
  T -- "1. Komentar 'bersih'" --> K["Koki keluar berjalan ke meja i"]
  T -- "2. Tombol Host 'Bersihkan meja'" --> K
  T -- "3. Auto-bersihkan (timeout simulasi)" --> K
  K --> D["Animasi bersih (~3.5 detik)<br/>bowls[i] = 0, spilled[i] = false"]
  D --> R["Koki kembali ke gerobak<br/>Antrean berjalan kembali"]
```

### Aturan Kunci yang Ditetapkan
1. **Aturan Antrean Berhenti**: Begitu ada minimal 1 meja tumpah (`spilled.some(Boolean)`), pelanggan di `RECEIVING` menahan diri di loket (tidak mengambil kursi) sampai meja berantakan dibersihkan.
2. **Pemicu Komentar `bersih`**:
   - Komentar `bersih` (case-insensitive, trim) memicu koki membersihkan meja berantakan pertama **tanpa menambah skor** dan tidak dihitung sebagai pesanan bakso (diabaikan dengan aman jika tidak ada meja berantakan atau koki sedang sibuk).
3. **Auto-Bersihkan (`autoCleanSec`)**:
   - Timer berjalan memakai jam simulasi (`tick(ms)`), sehingga otomatis **membeku saat `Jeda`** dan reset saat `Reset`. Default misal `15` detik (dapat diatur `0` = mati, atau `5–60` detik).
4. **Mati Secara Bawaan (`maxBowls = 0`)**:
   - Menjaga kompatibilitas penuh dengan seluruh 71 unit test dan perilaku Beta 5 sebelum diaktifkan operator.

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Spesifikasi Kontrak (`docs/SRS.md`)
- [ ] Tambahkan spesifikasi `S11` di `docs/SRS.md` untuk `tables: {bowls: number, spilled: boolean}[]`, `chef.targetSeat?: number | null`, perintah komentar `bersih`, pengaturan live `maxBowls` (`0–15`) & `autoCleanSec` (`0–60`).
- [ ] Commit `docs/SRS.md` (`docs(srs): tambah kontrak S11 tumpukan mangkuk dan bersih meja`) sebelum menyentuh kode aplikasi.

### Fase 2: TDD Pre-Flight (`tests/tables.test.ts`)
- [ ] Buat `tests/tables.test.ts` yang menguji:
  - [ ] `maxBowls = 0` (bawaan) tidak menumpuk mangkuk atau menghentikan antrean.
  - [ ] `maxBowls = 3` menaikkan `bowls[seat]` tiap pelanggan selesai makan hingga `spilled[seat] = true` pada mangkuk ke-3 dan menghentikan penempatan kursi.
  - [ ] Komentar `bersih` memicu koki membersihkan meja berantakan pertama, mereset `bowls[seat] = 0` & `spilled[seat] = false`, lalu antrean kembali jalan (tanpa skor tambahan).
  - [ ] Tombol host `hostAction('clean')` membersihkan meja berantakan bila ada.
  - [ ] Auto-bersihkan memicu pembersihan otomatis setelah `autoCleanSec` detik simulasi, membeku saat `pause`, dan batal saat `reset`.
  - [ ] Perubahan live `maxBowls` & `autoCleanSec` melalui `POST /api/live` langsung berlaku tanpa reset sesi.
- [ ] Jalankan `node --test tests/tables.test.ts` dan amati kegagalan awal (TDD).

### Fase 3: Modifikasi Kode (Backend, Renderer 3D, Dashboard)
- [ ] **Preset & Live Rules (`games/warung-bakso/preset.ts`, `apps/dashboard/config.ts`, `apps/server/index.ts`)**:
  - [ ] Tambah `maxBowls?: number` (`0–15`) dan `autoCleanSec?: number` (`0–60`) ke `Preset` dan `LiveRules`.
- [ ] **Backend Warung (`games/warung-bakso/activity.ts` & `play.ts`)**:
  - [ ] Tambah state `tables` (4 meja: `bowls`, `spilled`, `spilledMs`) dan `targetSeat` pada `chefActivity`.
  - [ ] Saat `EATING → LEAVING`, tambah `bowls[seat]` jika `maxBowls > 0`; tandai `spilled` saat mencapai `maxBowls`.
  - [ ] Tahan `RECEIVING → WALK_TO_SEAT` jika `spilled.some(Boolean)`.
  - [ ] Tangani komentar `bersih`, `hostAction('clean')`, dan timer `autoCleanSec` untuk memulai pembersihan meja berantakan pertama, lalu bersihkan meja saat `clean` selesai.
- [ ] **Renderer 3D (`apps/renderer/tables.ts`, `chef.ts`, `index.ts`)**:
  - [ ] Buat `apps/renderer/tables.ts` untuk menggambar tumpukan mangkuk kotor per meja (`0..maxBowls`), posisi mangkuk tumpah/miring saat `spilled`, serta label peringatan singkat saat ada meja berantakan.
  - [ ] Perbarui `apps/renderer/chef.ts` agar saat `phase === 'clean'` dan `targetSeat != null`, koki berjalan keluar dari gerobak ke posisi meja `targetSeat`, mengelap, lalu kembali ke gerobak.
  - [ ] Pastikan seluruh mesh baru dilepas bersih saat `pagehide` (`disposeAssets`).
- [ ] **Dashboard UI (`apps/dashboard/settings.tsx`)**:
  - [ ] Tambahkan input **`Tinggi mangkuk (0 = mati)`** (`maxBowls`) dan **`Auto-bersih (detik)`** (`autoCleanSec`) ke dalam form **Simpan aturan langsung** agar bisa diatur live saat siaran.

### Fase 4: Validasi & Pengujian
- [ ] Jalankan `corepack pnpm check` (`tsc --noEmit`).
- [ ] Jalankan `corepack pnpm test` (seluruh unit test termasuk `tests/tables.test.ts` lulus 100%).
- [ ] Jalankan `corepack pnpm build`.
- [ ] Jalankan `node scripts/browser.mjs` dan `node scripts/check-sound.mjs`.

### Fase 5: Dokumentasi & Final Commit
- [ ] Perbarui `docs/STATUS.md` dengan bukti pengujian `S11` dan panduan pengaktifan.
- [ ] Commit dan push ke `origin/antigravity`, lalu verifikasi `git rev-parse HEAD` == `git ls-remote origin antigravity`.
