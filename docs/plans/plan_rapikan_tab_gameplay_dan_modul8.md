# Plan Detail: Rapikan Tab `3. Gameplay` — Hapus Kartu Terpisah `Modul 8` (Opsi A)

> **Status:** Menunggu tinjauan & persetujuan pemilik sebelum perubahan kode.
> **Branch target:** `dev` (lanjutan dari `d0be002`).
> **Cakupan:** UI Dashboard Warung Bakso & Panel Database Penonton (tidak mengubah logika gameplay, skema SQLite, atau kontrak API server).

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline*)

- Sebelumnya pada Tab `3. Gameplay` Warung Bakso, terdapat dua kartu terpisah:
  1. **`Aturan Gameplay (tanpa reset)`** (`LiveRulesPanel` di `apps/dashboard/settings.tsx`) — seluruh perubahan disimpan melalui satu tombol **`Simpan aturan gameplay`**.
  2. **`Modul 8 · BAYAR / KELUAR & 6 Animasi Kabur`** (`apps/dashboard/games/warung-bakso/workspace.tsx`) — langsung memanggil `applyLive(...)` pada `onChange` tanpa tombol simpan.
- **Temuan RCA (mengapa perlu dirapikan):**
  - "Modul 8" adalah label fase pengerjaan internal, bukan nama fitur untuk operator.
  - Dua dari empat kontrol di dalamnya (`Gaya Papan Menu 9:16` dan `Reset Kuota Sesi Penonton`) sama sekali tidak terkait dengan `BAYAR / KELUAR`.
  - Perilaku simpan inkonsisten (tombol submit vs auto-save `onChange`) di tab yang sama.
- **Kesepakatan Opsi A:**
  - Hapus kartu terpisah `Modul 8`.
  - Pindahkan `autoTimeoutMode`, `menuStyle`, dan `dashAnimsEnabled` ke dalam **`Aturan Gameplay (tanpa reset)`** dengan mekanisme simpan seragam (`Simpan aturan gameplay`).
  - Pindahkan tombol **`🔄 Reset Kuota Sesi Penonton`** (`POST /api/viewer/quota/reset`) ke panel **Database Penonton** (`apps/dashboard/database-panel.tsx`), menggunakan prop `request` yang sudah ada (tidak perlu menambah prop di `apps/dashboard/index.tsx`).

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (< 1.000) | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| `apps/dashboard/games/warung-bakso/workspace.tsx` | 420 | 580 | `-46` baris | Aman (~374) |
| `apps/dashboard/settings.tsx` | 464 | 536 | `+40` baris | Aman (~504) |
| `apps/dashboard/database-panel.tsx` | 133 | 867 | `+15` baris | Aman (~148) |
| `apps/dashboard/config.ts` | *(dicek saat implementasi)* | — | `+8` baris (`readLive`) | Aman |
| `apps/dashboard/index.tsx` | 898 | 102 | `0` baris (tidak disentuh) | Aman (terjaga) |
| `tests/dashboard-multigame.test.ts` | 195 | 805 | `+20` baris | Aman (~215) |
| `tests/database-dashboard.test.ts` | 137 | 863 | `+10` baris | Aman (~147) |

---

## 3. Arsitektur & Diagram Alur Perubahan

```mermaid
flowchart LR
  subgraph Before["Sebelum (2 Kartu & Inkonsisten)"]
    B1["Aturan Gameplay (submit button)"]
    B2["Modul 8 (auto-save onChange): autoTimeoutMode, menuStyle, dashAnimsEnabled, Reset Kuota"]
  end
  subgraph After["Sesudah (Opsi A — Seragam & Rapi)"]
    A1["Tab 3. Gameplay · Aturan Gameplay (1 tombol Simpan): + autoTimeoutMode, menuStyle, dashAnimsEnabled"]
    A2["Tab Database Penonton: + tombol Reset Kuota Sesi Penonton"]
  end
  Before --> After
```

**Catatan proteksi CSS form:**
- Checkbox `dashAnimsEnabled` wajib memakai kelas `.sim-toggle` dan terlindungi oleh selektor `.settings input:not([type=checkbox])` agar tidak melebar penuh (*anti-stretched input*).

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi SRS & Arsip Plan
- [x] Perbarui `docs/srs/03-dashboard-live-cycle-coins.md` (aturan penyatuan Tab `3. Gameplay` tanpa kartu `Modul 8` dan penempatan `Reset Kuota Sesi Penonton` di `Database Penonton`).
- [x] Perbarui `docs/srs/09-database-sqlite.md` (rujukan penempatan `Reset Kuota Sesi Penonton`).
- [x] Arsipkan berkas rencana ke `docs/plans/plan_rapikan_tab_gameplay_dan_modul8.md`.
- [x] Commit & push SRS + plan ke `origin/dev` sebelum mengubah kode aplikasi.

### Fase 2: TDD Pre-Flight (Tulis Tes Sebelum/Bersamaan Perubahan)
- [ ] Tambahkan tes di `tests/dashboard-multigame.test.ts`:
  - `workspace.tsx` Warung Bakso **tidak lagi** memuat judul kartu `Modul 8`.
  - `LiveRulesPanel` (`settings.tsx`) memuat field `autoTimeoutMode`, `menuStyle`, dan `dashAnimsEnabled`.
  - `readLive()` (`config.ts`) memparsing ketiga field baru dengan validasi nilai aman.
- [ ] Tambahkan tes di `tests/database-dashboard.test.ts`:
  - `database-panel.tsx` memuat tombol **`Reset Kuota Sesi Penonton`** dan memanggil `viewer/quota/reset`.
- [ ] Jalankan tes untuk mengamati status **RED** sebelum implementasi.

### Fase 3: Modifikasi Kode UI
- [ ] Perbarui `readLive()` di `apps/dashboard/config.ts` agar membaca & memvalidasi `autoTimeoutMode`, `menuStyle`, dan `dashAnimsEnabled`.
- [ ] Perbarui `LiveRulesPanel` di `apps/dashboard/settings.tsx`:
  - Tambahkan dropdown `Mode Waktu Makan Habis (15d)` (`name="autoTimeoutMode"`).
  - Tambahkan dropdown `Gaya Papan Menu 9:16 (Anti-Static)` (`name="menuStyle"`).
  - Tambahkan checkbox `.sim-toggle` `Aktifkan 6 Animasi 3D Komedi DINE_AND_DASH` (`name="dashAnimsEnabled"`).
  - Pastikan semua ikut disimpan lewat tombol **`Simpan aturan gameplay`**.
- [ ] Hapus seluruh kartu `Modul 8 · BAYAR / KELUAR & 6 Animasi Kabur` dari `apps/dashboard/games/warung-bakso/workspace.tsx` (tetap pertahankan `<LiveRulesPanel .../>`).
- [ ] Tambahkan tombol **`🔄 Reset Kuota Sesi Penonton`** pada `apps/dashboard/database-panel.tsx` yang memanggil `request('viewer/quota/reset', {})`, menampilkan konfirmasi & pesan status di `note` (tanpa mengubah `apps/dashboard/index.tsx`).

### Fase 4: Validasi & Pengujian
- [ ] Jalankan `node node_modules/typescript/bin/tsc --noEmit` (0 error).
- [ ] Jalankan `node scripts/build.mjs` (lulus).
- [ ] Jalankan `NODE_OPTIONS=--use-system-ca node --test tests/dashboard-multigame.test.ts tests/database-dashboard.test.ts tests/dashboard.test.ts tests/packaging.test.ts` (lulus 100%).
- [ ] Periksa `git diff --check` dan batas `< 1.000` baris seluruh berkas yang disentuh.
- [ ] Perbarui `docs/STATUS.md` dengan ringkasan serah terima dan keterbatasan (belum UAT visual manual di browser pemilik).

### Fase 5: Final Commit & Push
- [ ] Tinjau diff akhir, stage hanya berkas terkait.
- [ ] Commit ke `dev` dengan pesan deskriptif, push ke `origin/dev`, dan verifikasi `git rev-parse HEAD === git ls-remote origin refs/heads/dev`.
