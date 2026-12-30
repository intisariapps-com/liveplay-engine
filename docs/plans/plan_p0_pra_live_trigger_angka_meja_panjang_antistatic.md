# Plan Detail (Prioritas P0 Pra-LIVE): Trigger Angka `1–6` Lintas-Game, UI `BAYAR/KELUAR` & Antrean, Meja Panjang 6 Kursi, & Anti-Static Gate Warung Bakso

> **Status:** Menunggu Persetujuan Pemilik (*Review Gate*)  
> **Branch Aktif:** `dev` (basis `f8bd2b0`)  
> **Mode Eksekusi:** **1 demi 1 dengan commit & push terverifikasi di setiap sub-tahap** (`P0.1 → P0.2 → P0.3 → P0.4`)  
> **SRS Referensi (Sudah Disinkronkan):**  
> - `docs/srs/10-standar-game-baru-anti-static.md`  
> - `docs/srs/panjat-pinang/02-parser-chat-angka-emote-cuaca.md`  
> - `docs/srs/warung-bakso/01-gameplay-alur-antrean-meja.md`  
> - `docs/srs/warung-bakso/04-visual-3d-kamera-hud-dan-zona-aman.md`

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya

### Contextual Baseline
- Seluruh fitur fondasi (`Tahap 1–6`, audit `F-01–F-03`, dan `feat/live-cycle-flexible-watchdog` Auto End LIVE saat Sepi) sudah tergabung bersih di `dev` (`512/512` unit test lulus, `0` error).
- Dari audit kode aktual & analisis **799 komentar TikFinity LIVE nyata** (`logs/chat-eval-warung-bakso.jsonl`), ditemukan **4 celah P0** yang langsung memengaruhi kenyamanan penonton & kestabilan LIVE:
  1. **Parser angka `1–6` masih kaku & terpisah per game:** baik `warung-bakso` maupun `panjat-pinang` hanya menerima 1 karakter tepat `/^[1-6]$/`, sehingga `"1."`, `"no 1"`, `"nomor 2"`, `"pesan 3"`, `"pilih 4"`, `"1 bang"` gagal terbaca.
  2. **UI/UX Modul 8 belum sinkron di layar 9:16:** Buku Menu & pita banner berganti Warung Bakso masih hanya menyuruh ketik `KELUAR` (tanpa info `BAYAR`), belum ada **Pill Daftar Antrean Makan (`#1, #2, #3`)**, dan Simulator Dashboard belum punya tombol **`Bayar`**.
  3. **Kapasitas 4 meja terlalu cepat macet untuk Modul 8:** penonton cepat terkena teguran `queueS08` sebelum sempat memilih `BAYAR` atau `KELUAR` (`DINE_AND_DASH`); mengubahnya menjadi **2 Meja Panjang × 3 Kursi (`SEAT_COUNT = 6`)** menaikkan kapasitas `+50%` dengan label nama & badge tetap lega di layar 9:16.
  4. **Paritas Anti-Static Warung Bakso:** `audit:interactions` baru menjalankan **Anti-Static Gate** (`3D Diff + FYP-Safe HUD`) di Panjat Pinang, dan Warung Bakso belum punya opsi **Multi-Gaya Menu (`book` / `ticker-compact` / `minimal-fyp`)**.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Sub-Tahap | Berkas Target | Baris Saat Ini | Sisa Kuota (<1000) | Estimasi Dampak | Status Kepatuhan |
| :---: | :--- | :---: | :---: | :---: | :---: |
| **P0.1** | `packages/game-sdk/index.ts` | 100 | 900 | +22 baris (`parseMenuSlotNumber`) | ✅ Aman (~122) |
| **P0.1** | `games/warung-bakso/phrases.ts` | 332 | 668 | +4 baris (delegasi ke `parseMenuSlotNumber`) | ✅ Aman (~336) |
| **P0.1** | `games/panjat-pinang/phrases.ts` | 210 | 790 | +4 baris (delegasi ke `parseMenuSlotNumber`) | ✅ Aman (~214) |
| **P0.2** | `apps/renderer/menu-book.ts` | 155 | 845 | +25 baris (teks `BAYAR/KELUAR` + multi-gaya) | ✅ Aman (~180) |
| **P0.2** | `apps/renderer/hud.ts` | 565 | 435 | +25 baris (`pickCallHint` 2-langkah + `#queue-pill`) | ✅ Aman (~590) |
| **P0.2** | `apps/dashboard/games/warung-bakso/workspace.tsx` | 395 | 605 | +15 baris (tombol Simulator `Bayar` + dropdown `menuStyle`) | ✅ Aman (~410) |
| **P0.3** | `games/warung-bakso/play.ts` | 912 | 88 | +6 baris (`SEAT_COUNT = 6`, ganti hardcode `[0,1,2,3]`) | ✅ Aman (~918 < 950) |
| **P0.3** | `apps/renderer/layout.ts` | 20 | 980 | +8 baris (6 koordinat kursi kiri & kanan) | ✅ Aman (~28) |
| **P0.3** | `apps/renderer/tables.ts` & `art.ts` | 79 / 267 | 921 / 733 | +35 / +30 baris (2 meja panjang + bangku panjang 3D) | ✅ Aman (~114 / ~297) |
| **P0.4** | `games/warung-bakso/preset.ts` | 79 | 921 | +8 baris (`menuStyle?: 'book'\|'ticker-compact'\|'minimal-fyp'`) | ✅ Aman (~87) |
| **P0.4** | `scripts/audit-interactions.mjs` | 386 | 614 | +18 baris (aktifkan Anti-Static Gate untuk `warung-bakso`) | ✅ Aman (~404) |

---

## 3. Arsitektur & Diagram Alur (`P0.1 → P0.4`)

```mermaid
flowchart TD
    CHAT["Komentar Penonton (1 / 1. / no 1 / pesan 2 / BAKSO / PINANG)"] --> SDK["P0.1: packages/game-sdk/index.ts\nparseMenuSlotNumber(text, 6)"]
    SDK --> WB["Warung Bakso\n1-4 Pesan · 5 Bersih · 6 Joget"]
    SDK --> PP["Panjat Pinang\n1 Pinang · 2 Naik · 3 Licin · 4 Kapur · 5 Joget · 6 Hujan"]

    WB --> SEAT["P0.3: 2 Meja Panjang x 3 Kursi\n(SEAT_COUNT = 6 · Kiri & Kanan)"]
    SEAT --> UI["P0.2: HUD 9:16 Anti-Bingung\nBuku Menu BAYAR/KELUAR + Banner 2-Langkah + Pill Antrean #1-#3"]
    UI --> GATE["P0.4: Multi-Gaya Menu (book/ticker-compact/minimal-fyp)\n+ Anti-Static Gate di audit:interactions warung-bakso"]
```

---

## 4. TODO / Checklist Detail Bertingkat (Eksekusi 1 Demi 1 + Commit per Sub-Tahap)

### Fase 1: Sinkronisasi SRS & Arsip Plan (Auto-SRS)
- [x] Perbarui SRS `docs/srs/10-standar-game-baru-anti-static.md`, `docs/srs/panjat-pinang/02-parser-chat-angka-emote-cuaca.md`, `docs/srs/warung-bakso/01-gameplay-alur-antrean-meja.md`, dan `docs/srs/warung-bakso/04-visual-3d-kamera-hud-dan-zona-aman.md`.
- [x] Arsipkan Plan di `docs/plans/plan_p0_pra_live_trigger_angka_meja_panjang_antistatic.md`, commit & push ke `origin/dev`.

### Sub-Tahap P0.1: Standar Trigger Angka `1–6` Fleksibel Lintas-Game *(Commit #1)*
- [ ] **TDD:** Buat unit test `tests/menu-slot-number.test.ts` yang menguji `parseMenuSlotNumber` (`"1"`, `"1."`, `"no 1"`, `"nomor 2"`, `"pesan 3"`, `"pilih 4"`, `"menu 5"`, `"6 bang"`, font Unicode `"𝟐"`, dan menolak `"bakso 10"` / `"halo 123"` / `"7"`), serta integrasi pada `warung-bakso` & `panjat-pinang`.
- [ ] **Implementasi:** Tambah `parseMenuSlotNumber(message, maxSlot = 6)` di `packages/game-sdk/index.ts`, lalu sambungkan ke `games/warung-bakso/phrases.ts` & `games/panjat-pinang/phrases.ts`.
- [ ] **Validasi & Commit #1:** `npm run check`, `npm test`, commit & push ke `origin/dev`.

### Sub-Tahap P0.2: Banner & Buku Menu `BAYAR/KELUAR`, Pill Antrean Makan & Simulator `Bayar` *(Commit #2)*
- [ ] **TDD:** Tambah unit test untuk `pickCallHint` (menyebut `BAYAR` & `KELUAR`), teks Buku Menu `BAYAR/KELUAR`, dan format Pill Antrean Makan (`#1, #2, #3`).
- [ ] **Implementasi:**
  - [ ] Perbarui `apps/renderer/menu-book.ts` (baris bawah kiri `💳 BAYAR = Teladan · 🏃 KELUAR = Kabur!`, footer `Ketik 1–4 / BAKSO (Pesan) · BAYAR / KELUAR (Selesai)`).
  - [ ] Perbarui `apps/renderer/hud.ts` (`pickCallHint` rotasi 2-langkah + elemen `#queue-pill` daftar antrean makan ringkas) & `games/warung-bakso/phrases.ts` (`callToActionLines`).
  - [ ] Tambah tombol simulator **`Bayar`** di sebelah **`Keluar`** pada `apps/dashboard/games/warung-bakso/workspace.tsx`.
- [ ] **Validasi & Commit #2:** `npm run check`, `npm run build`, `npm test`, commit & push ke `origin/dev`.

### Sub-Tahap P0.3: Meja Panjang Warung Bakso (`6` Kursi = 2 Meja Panjang × 3) *(Commit #3)*
- [ ] **TDD:** Tambah/perbarui unit test kapasitas 6 kursi (`tables.length === 6`, 6 penonton duduk serentak tanpa tabrakan, antre ke-7 menunggu, tumpah per slot independen, `play.ts < 950` baris).
- [ ] **Implementasi:**
  - [ ] Ganti hardcode `[0,1,2,3]` di `games/warung-bakso/play.ts` menjadi `SEAT_COUNT = 6` (`SEAT_INDICES`).
  - [ ] Perbarui `apps/renderer/layout.ts` (6 koordinat kursi pada 2 meja panjang kiri `x = -2.85` & kanan `x = +2.85` pada `z = 2.2, 4.1, 6.0`).
  - [ ] Perbarui `apps/renderer/art.ts` & `apps/renderer/tables.ts` menjadi **2 meja panjang + bangku panjang 3D** dengan 6 slot mangkuk/tumpahan independen.
- [ ] **Validasi & Commit #3:** `npm run check`, `npm run build`, `npm test`, `npm run audit:interactions -- warung-bakso`, commit & push ke `origin/dev`.

### Sub-Tahap P0.4: Anti-Static Gate + Multi-Gaya Menu Warung Bakso *(Commit #4)*
- [ ] **TDD:** Tambah unit test untuk `menuStyle` (`book | ticker-compact | minimal-fyp`) di preset/live-rules Warung Bakso & renderer `menu-book.ts`.
- [ ] **Implementasi:**
  - [ ] Tambah `menuStyle?: 'book' | 'ticker-compact' | 'minimal-fyp'` pada `games/warung-bakso/preset.ts`, `play.ts`, `apps/renderer/menu-book.ts`, dan dropdown live di `apps/dashboard/games/warung-bakso/workspace.tsx`.
  - [ ] Aktifkan pemeriksaan **Anti-Static Gate** (`3D Diff + FYP-Safe HUD`) untuk `warung-bakso` di `scripts/audit-interactions.mjs`.
- [ ] **Validasi Akhir & Commit #4:** `npm run check`, `npm run build`, `npm test` (100% lulus), `npm run audit:interactions -- warung-bakso` & `panjat-pinang`, perbarui `docs/STATUS.md`, commit & push ke `origin/dev`.
