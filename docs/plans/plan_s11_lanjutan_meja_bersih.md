# Rencana Kerja: S11.2 — Sebaran Meja Merata, Tombol Bersih & Inspeksi Meja Kosong

## 1. Konteks & Analisa Logika Masalah
- **Baseline proyek (`antigravity` @ `03904fd`)**:
  - S11 tahap awal (tumpukan mangkuk, `spilled`, `bersih`, `autoCleanSec`) dan NPC (`npcCount` `0–3` dengan kursi acak) sudah terimplementasi dan lulus **76/76** unit test + `scripts/browser.mjs`.
- **Temuan & Kebutuhan Baru**:
  1. **Meja kanan bawah (`seat 3`) jarang terisi saat ramai**:
     - Waktu loket (`ORDERING 2d + RECEIVING 1d = 3 dtk`) lebih cepat daripada waktu makan (`WALK_TO_SEAT 2d + EATING 5d = 7 dtk`). Pelanggan #4 selesai di detik ke-12 saat Meja `0` sudah kosong di detik ke-10, dan karena pelanggan nyata selalu mengambil `free[0]`, Meja `0–2` terus berputar sementara Meja `3` kosong.
     - **Perbaikan**: Seluruh pelanggan (penonton & NPC) memilih kursi kosong secara acak / memprioritaskan meja dengan tumpukan mangkuk paling sedikit agar keempat meja terisi merata.
  2. **Perluasan Menu "Interaksi penonton" (`apps/dashboard/index.tsx`)**:
     - Tambahkan tombol cepat **`Bersih`** di panel *Interaksi penonton* untuk mengirim komentar simulasi `bersih` dalam 1 klik.
  3. **Perluasan Logika Komentar `bersih` (`play.ts` + `activity.ts` + `chef.ts`)**:
     - **Jika ada meja bermangkuk (`bowls > 0` atau `spilled`)**: Koki keluar membersihkan meja yang paling penuh / berantakan (`bowls` terbanyak).
     - **Jika TIDAK ada meja bermangkuk (`semua bowls === 0`)**:
       - Koki tetap keluar **memeriksa meja satu demi satu** (`0 → 1 → 2 → 3`) selama ~4–6 detik.
       - Selama inspeksi berlangsung, **antrean ke kursi dihentikan sementara** (`RECEIVING` ditahan) agar terasa efek "gangguan iseng" di warung.
       - Di layar `/game` tampil **kata gerutu / umpatan jenaka yang aman untuk TikTok LIVE** (bebas kata kasar/SARA agar tidak melanggar Pedoman Komunitas TikTok), misalnya:
         - *"Waduh, bersih semua kok! Siapa nih yang jail?!"*
         - *"Mejanya kinclong semua! Awas ya yang iseng ketik BERSIH!"*
         - *"Capek-capek dicek, nggak ada mangkuk sama sekali!"*
     - **Mitigasi agar tidak bisa di-spam**: Komentar `bersih` ditolak/diabaikan jika koki sedang tidak `idle` (sedang `cook`, `clean`, `inspect`, atau `done`), sehingga tidak bisa menumpuk inspeksi berulang tanpa henti.

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| `games/warung-bakso/activity.ts` | 48 | 952 | +25 baris | Aman |
| `games/warung-bakso/play.ts` | 177 | 823 | +30 baris | Aman |
| `apps/renderer/chef.ts` | 97 | 903 | +25 baris | Aman |
| `apps/renderer/tables.ts` | 56 | 944 | +20 baris | Aman |
| `apps/renderer/index.ts` | 239 | 761 | +10 baris | Aman |
| `apps/dashboard/index.tsx` | 181 | 819 | +5 baris | Aman |
| `docs/SRS.md` | 123 | 877 | +10 baris | Aman |

---

## 3. Arsitektur & Diagram Alur

```mermaid
flowchart TD
  C["Komentar 'bersih' (Penonton / Tombol Quick 'Bersih')"] --> I{"Koki sedang idle?"}
  I -- Tidak --> IG["Abaikan (anti-spam)"]
  I -- Ya --> M{"Ada meja dengan<br/>bowls > 0 / spilled?"}
  M -- Ya --> CL["Koki keluar ke meja paling penuh<br/>(phase: clean, targetSeat: i)<br/>Bersihkan mangkuk & lanjut antrean"]
  M -- Tidak --> IN["Koki keluar periksa meja 0 → 1 → 2 → 3<br/>(phase: inspect)<br/>Antrean kursi berhenti sementara<br/>Tampilkan gerutu lucu aman LIVE"]
  IN --> R["Selesai inspeksi → Koki kembali<br/>Antrean berjalan normal kembali"]
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Spesifikasi Kontrak (`docs/SRS.md`)
- [ ] Perbarui bagian `S11` di `docs/SRS.md`:
  - [ ] Pemilihan kursi merata/acak untuk semua pelanggan (memprioritaskan meja tidak tumpah dengan `bowls` paling sedikit).
  - [ ] Perluasan `chef.phase` dengan `'inspect'` (inspeksi meja `0–3` berurutan saat tidak ada mangkuk kotor, menahan penempatan kursi sementara, dan menampilkan pesan gerutu aman siaran).
- [ ] Commit `docs/SRS.md` (`docs(srs): perluas kontrak S11 sebaran meja dan inspeksi kosong`).

### Fase 2: TDD Pre-Flight (`tests/tables.test.ts`)
- [ ] Perbarui/tambah test di `tests/tables.test.ts`:
  - [ ] Uji 4+ pelanggan berurutan tersebar merata ke 4 meja (tidak meninggalkan meja 3 kosong).
  - [ ] Uji komentar `bersih` saat `bowls > 0` (belum `spilled`) tetap membersihkan meja bermangkuk terbanyak.
  - [ ] Uji komentar `bersih` saat semua meja `bowls === 0` memicu `chef.phase === 'inspect'`, menahan `RECEIVING → WALK_TO_SEAT` selama inspeksi, dan menolak spam `bersih` kedua saat masih inspeksi.
  - [ ] Uji `pause` membekukan progres `inspect` dan `reset` mengembalikan ke `idle`.
- [ ] Jalankan `node --test tests/tables.test.ts` untuk mengamati kegagalan awal (TDD).

### Fase 3: Modifikasi Kode (Backend, Renderer 3D, Dashboard)
- [ ] **Backend (`games/warung-bakso/activity.ts` & `play.ts`)**:
  - [ ] Tambah fase `'inspect'` (`duration: 4800 ms` = 1.2 detik per meja × 4 meja) di `activity.ts`, serta `targetSeat` dinamis `0..3` selama `inspect` (atau dihitung dari `elapsedMs`).
  - [ ] Ubah pemilihan kursi di `play.ts` agar memilih acak dari kursi kosong dengan `bowls` paling sedikit (tersebar merata di 4 meja).
  - [ ] Perluas handler komentar `bersih`: jika ada meja `bowls > 0`, bersihkan meja dengan `bowls` terbanyak (`spilled` diprioritaskan); jika semua meja bersih (`bowls === 0`), jalankan `chef.start('inspect')`.
  - [ ] Tahan `RECEIVING → WALK_TO_SEAT` jika `tables.some(t => t.spilled)` **atau** `chef.snapshot().phase === 'inspect'`.
- [ ] **Renderer 3D (`apps/renderer/chef.ts`, `tables.ts`, `index.ts`)**:
  - [ ] Pada `apps/renderer/chef.ts`: animasikan koki berjalan berkeliling mengecek meja `0 → 1 → 2 → 3` satu per satu saat `phase === 'inspect'`.
  - [ ] Pada `apps/renderer/tables.ts`: tampilkan banner gerutu ramah siaran (rotasi acak/berurutan dari daftar teks aman) saat `chef.phase === 'inspect'`.
- [ ] **Dashboard (`apps/dashboard/index.tsx`)**:
  - [ ] Tambahkan tombol cepat **`Bersih`** pada daftar `quick` (atau tombol aksi cepat) di panel *Interaksi penonton* untuk mengirim komentar `'bersih'` dengan 1 klik.

### Fase 4: Validasi & Pengujian
- [ ] Jalankan `corepack pnpm check` (`tsc --noEmit`).
- [ ] Jalankan `corepack pnpm test` (seluruh unit test lulus 100%).
- [ ] Jalankan `corepack pnpm build`.
- [ ] Jalankan `node scripts/browser.mjs` dan `node scripts/check-sound.mjs`.

### Fase 5: Dokumentasi & Final Commit
- [ ] Perbarui `docs/STATUS.md` dengan hasil pengujian `S11.2`.
- [ ] Commit dan push ke `origin/antigravity`, lalu verifikasi `git rev-parse HEAD` == `git ls-remote origin antigravity`.
