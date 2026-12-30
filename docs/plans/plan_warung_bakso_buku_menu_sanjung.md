# Plan Detail — Ketetapan S.A.N.J.U.N.G. Lintas-Game, Trigger `NGUTANG` & Template Buku Menu 2-Halaman Warung Bakso (`Opsi B`)

> **Branch Aktif:** `dev` (`origin/dev`, hash dasar `bbeec809b30605b491fbac71f2bebefe9574fd87`)  
> **Cakupan Fase Ini:** Fokus penuh pada **`warung-bakso`** + penguncian SRS ketetapan database S.A.N.J.U.N.G. lintas-game (migrasi S.A.N.J.U.N.G. ke `panjat-pinang` dicatat rapi sebagai fase berikutnya setelah Warung Bakso stabil).

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline*)

1. **Sudah Selesai & Terverifikasi (`origin/dev`):**
   - Katalog Gift 6-Tier terpadu (`46` gift `1–44.999` koin, `T1`–`T6`) di `packages/game-sdk/gift-catalog.ts` dan sinkronisasi 100% ke 13 adegan 3D Warung Bakso melalui `visualKeyForResolved()` di `games/warung-bakso/gifts.ts` (`bbeec80`).
   - Folder SRS khusus Warung Bakso 5 bagian di `docs/srs/warung-bakso/` beserta aturan wajib update SRS (`CHANGE-IMPACT-GATE` #6) di `AGENTS.md`.
2. **Temuan Audit UI/UX & Database S.A.N.J.U.N.G.:**
   - **Overlay 9:16 Warung Bakso:** Penonton TikTok membutuhkan tampilan yang langsung terbaca dalam 2 detik — format **Buku Menu 2-Halaman** (*Halaman Kiri: Menu Bakso Bernomor 1–6 + Easter Egg `NGUTANG`*, *Halaman Kanan: 6-Tier Menu Gift + Interaksi Gratis*) dengan **Header Pill Koki** di atas, **Gelembung Dialog Koki** di tengah atas meja, serta **Bar Tangki Hype** (kiri-bawah) berdampingan simetris dengan **👑 Sultan Bakso** (kanan-bawah).
   - **Database S.A.N.J.U.N.G.:** Perlu ketetapan logika resmi mengenai kategori apa yang wajib masuk database `dialogue_entries` (lintas `game_id`) vs yang tetap di kode, serta penambahan kategori **`CHAT_GIMMICK`** (dengan `subIntent: 'ngutang'`) agar trigger `hutang/ngutang/kasbon` punya 12–15 variasi anti-repetisi, dukungan duet 2 suara, filter FYP-Safe, dan bisa diedit dari Dashboard.
   - **4 Celah UI/UX Gift Dashboard:** Catatan lama *"Nama & harga koin LIVE belum diverifikasi"* di `gift-sequence-panel.tsx`, badge koin belum langsung tampil di kartu 6-Tier, belum ada lipatan tes cepat untuk 13 animasi 3D Warung Bakso di simulator, dan sinkronisasi highlight + grid di `hud.ts`.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas Mutlak 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa | Estimasi Dampak | Strategi Kepatuhan `< 1.000` Baris |
| :--- | :---: | :---: | :---: | :--- |
| `games/warung-bakso/play.ts` | **978** | **22** | `+8` / `-15` → `~971` | **Modularisasi Proaktif:** seluruh deteksi menu `1–6` & `ngutang` ditaruh di `phrases.ts`, hanya panggil 1 blok ringkas di `play.ts` (tetap `< 985`). |
| `games/warung-bakso/phrases.ts` | 256 | 744 | `+35` → `~291` | Tambah `parseMenuNumber()` (`1–6`) & `parseDebtCommand()` (`hutang/ngutang/kasbon`). |
| `games/warung-bakso/dialogue-seed.ts` | 183 | 817 | `+35` → `~218` | Tambah kategori `CHAT_GIMMICK` + 12 seed `ngutang` (comedy + duet `replyTemplate`, `<= 78` char, FYP-Safe). |
| `games/warung-bakso/dialogue-store.ts` | 123 | 877 | `+4` → `~127` | Pastikan kategori `CHAT_GIMMICK` ikut ter-seed otomatis (`INSERT OR IGNORE`) tanpa menimpa custom operator. |
| `games/warung-bakso/dialogue-engine.ts` | 95 | 905 | `+6` → `~101` | Dukung filter opsional `subIntent` agar `CHAT_GIMMICK` bisa dipanggil spesifik (`subIntent: 'ngutang'`). |
| `apps/renderer/menu-book.ts` *(BARU)* | 0 | 1000 | `+140` → `~140` | **File Baru Modular:** merender **Buku Menu 2-Halaman Nusantara** + Header Pill Koki + Footer 1 baris. |
| `apps/renderer/hud.ts` | 517 | 483 | `+25` / `-20` → `~522` | Integrasikan `createMenuBook()`, sinkronkan highlight key 6-Tier → 3D, dan rapikan grid. |
| `apps/renderer/hype-hud.ts` | 153 | 847 | `+15` / `-10` → `~158` | Tambahkan mode ramping **Kiri-Bawah** (`⚡ 574/1000 → Lv.3 🌪️`) agar tidak menumpuk dengan Buku Menu atas. |
| `apps/renderer/style.css` | 117 | 883 | `+95` → `~212` | Styling Buku Menu krem-kayu hangat, Header Pill merah marun, Gelembung Koki berbingkai, & Bar Hype kiri-bawah simetris dengan Sultan kanan-bawah. |
| `apps/dashboard/components/gift-sequence-panel.tsx` | 190 | 810 | `+8` / `-4` → `~194` | Ganti catatan lama → keterangan resmi 6-Tier `daftar-gift-tiktok-koin.md` + tampilkan badge koin di kartu. |
| `apps/dashboard/games/warung-bakso/workspace.tsx` | 319 | 681 | `+35` → `~354` | Tambah chip cepat `Ngutang 🗯️` + lipatan `<details>` opsional **Tes 13 Animasi 3D Warung Bakso** di simulator. |

---

## 3. Arsitektur & Diagram Alur

### A. Alur Chat Penonton (`Angka 1–6` & `NGUTANG` → S.A.N.J.U.N.G. DB)

```mermaid
flowchart TD
  CHAT["Chat Penonton Masuk"] --> BLK{"Kata Diblokir?"}
  BLK -- Ya --> DROP["Tolak (blocked)"]
  BLK -- Tidak --> DEBT{"parseDebtCommand?\n(hutang/ngutang/kasbon)"}
  DEBT -- Ya --> CD{"Cooldown NGUTANG\n(>= 8 detik)?"}
  CD -- Siap --> DB["dialogueEngine.next('CHAT_GIMMICK',\n{name}, subIntent: 'ngutang')"]
  DB --> BUBBLE["Gelembung Dialog Koki\n+ TTS 2-Peran (Koki & Gadis)"]
  DEBT -- Tidak --> NUM{"parseMenuNumber?\n(1..6)"}
  NUM -- "1..4" --> ORD["Pesanan Bakso\n(1:Urat, 2:Mercon, 3:Jumbo, 4:Komplit)"]
  NUM -- "5" --> CLN["Perintah Bersih Meja"]
  NUM -- "6" --> JGT["Emote Joget Warung"]
  NUM -- Tidak --> LEG["Parser Eksisting\n(nama bakso, vote cuaca, sorak)"]
```

### B. Tata Letak Overlay 9:16 (*Template Buku Menu Nusantara*)

```mermaid
flowchart TB
  Z0["Zona Atas 0-10%: Kosong (UI TikTok LIVE)"]
  Z1["Header Pill Marun: 🍲 Meracik Bakso Mercon · @Raka | ⏱️ LIVE 59:30"]
  Z2["📖 BUKU MENU (Kiri: 1-6 + NGUTANG)  |  🎁 MENU GIFT (Kanan: T1-T6 + Tap/Follow)"]
  Z3["Footer 1 Baris: Ketik angka 1-6 / nama bakso · 👆 Tap layar isi Hype!"]
  Z4["Panggung 3D Gerobak & 4 Meja + Gelembung Dialog Koki (tengah atas meja)"]
  Z5["Kiri-Bawah: ⚡ Mini-Bar Tangki Hype   ||   Kanan-Bawah: 👑 Sultan Bakso Top 3"]
  Z0 --> Z1 --> Z2 --> Z3 --> Z4 --> Z5
```

---

## 4. Checklist Eksekusi Detail Bertingkat

### Fase 1 — Penguncian Spesifikasi SRS (Auto-SRS & Auto-Commit)
- [ ] Perbarui `docs/srs/07-sanjung-dialogue-viewer-history.md` dengan **Ketetapan Logika Database S.A.N.J.U.N.G. Lintas-Game** (6 kelompok wajib masuk DB, apa yang tidak masuk DB, syarat `safeTemplate`, dan rencana migrasi `panjat-pinang` di fase berikutnya).
- [ ] Perbarui `docs/srs/warung-bakso/02-parser-chat-interaksi-cuaca.md` (menu angka `1–6` + trigger `NGUTANG`).
- [ ] Perbarui `docs/srs/warung-bakso/04-visual-3d-kamera-hud-dan-zona-aman.md` (Template Buku Menu 2-Halaman Nusantara + posisi bar Hype kiri-bawah).
- [ ] Perbarui `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md` (kategori `CHAT_GIMMICK` / `subIntent: 'ngutang'`).
- [ ] Commit SRS lebih dulu (`docs(srs): tetapkan logika S.A.N.J.U.N.G. lintas-game, NGUTANG, dan Buku Menu Warung Bakso`).

### Fase 2 — TDD Pre-Flight (Tulis Tes Perilaku Sebelum Kode)
- [ ] Tambah unit test di `tests/warung-menu-book.test.ts` untuk memverifikasi:
  - `parseMenuNumber('1')` s/d `'6'` memetakan ke varian `biasa`, `pedas`, `jumbo`, `komplit`, `clean`, dan `joget`.
  - `parseDebtCommand()` menangkap `hutang`, `ngutang`, `utang`, `kasbon`, `bon dulu` tanpa salah tangkap kata normal.
  - Database S.A.N.J.U.N.G. memuat kategori `CHAT_GIMMICK` (`subIntent: 'ngutang'`), semua kalimat lolos `<= 78` char & `safeTemplate()`, dan memicu `dialogueNotice` + cooldown anti-spam di `restaurant()`.
  - `createMenuBook()` merender 2 halaman (*Buku Menu* + *Menu Gift 6-Tier*) tanpa menyentuh kata terlarang FYP.

### Fase 3 — Implementasi Kode Modular
- [ ] **Parser (`games/warung-bakso/phrases.ts`):** Tambah `parseMenuNumber()` dan `parseDebtCommand()`.
- [ ] **Database S.A.N.J.U.N.G. (`dialogue-seed.ts`, `dialogue-store.ts`, `dialogue-engine.ts`):**
  - Tambah `'CHAT_GIMMICK'` ke `dialogueCategories`.
  - Tambah 12 seed kalimat `ngutang` kocak (dengan variasi duet `replyTemplate` & `{name}`).
  - Dukung parameter opsional `subIntent` di `dialogueEngine.next()`.
- [ ] **Mesin Permainan (`games/warung-bakso/play.ts`):** Sambungkan `parseDebtCommand` (cooldown 8 dtk → `say('CHAT_GIMMICK', {name}, undefined, undefined, undefined, 'ngutang')`) dan `parseMenuNumber` (`1–6`), jaga total baris `< 985`.
- [ ] **Template Buku Menu 2-Halaman (`apps/renderer/menu-book.ts`, `hud.ts`, `hype-hud.ts`, `style.css`):**
  - Buat komponen `createMenuBook()` (Header Pill Marun + 2 Halaman Krem-Kayu + Footer 1 Baris).
  - Pindahkan bar Tangki Hype V4.1 menjadi mini-bar ramping di **kiri-bawah** (simetris dengan **👑 Sultan Bakso** di **kanan-bawah**).
  - Perbarui gaya Gelembung Dialog Koki agar kontras & rapi di atas meja.
- [ ] **Perapian 4 Celah Gift UI/UX Dashboard (`gift-sequence-panel.tsx`, `warung-bakso/workspace.tsx`):**
  - Ganti catatan lama → keterangan resmi 6-Tier + badge koin pada kartu.
  - [x] Chip cepat `Ngutang 🗯️` tersedia; lipatan tes manual **Tes 13 Animasi 3D** kemudian dihapus sesuai aturan UI terbaru, dengan **Daftar 6 Gift Berurutan** sebagai kontrol gift simulator.

### Fase 4 — Validasi & Pengujian Lintas-Lapisan (`CHANGE-IMPACT-GATE`)
- [ ] Jalankan `.\node_modules\.bin\tsc.cmd --noEmit` (target 0 error).
- [ ] Jalankan `node scripts/build.mjs` (target EXIT 0).
- [ ] Jalankan suite tes: `tests/warung-menu-book.test.ts`, `tests/gift-catalog-v2.test.ts`, `tests/hud.test.ts`, `tests/ui-symmetry.test.ts`, `tests/dashboard-multigame.test.ts`, `tests/packaging.test.ts`, dan `tests/cta-regression.test.ts`.
- [ ] Audit metrik baris akhir: pastikan tidak ada file yang menyentuh/melewati 1.000 baris.

### Fase 5 — Final Commit, Push & Verifikasi Remote
- [ ] Commit perubahan kode & tes ke branch `dev` dengan pesan Conventional Commits.
- [ ] Push ke `origin/dev` dan verifikasi `git rev-parse HEAD` === `git ls-remote origin refs/heads/dev`.
- [ ] Laporkan ringkasan hasil, metrik baris akhir, dan tautan berkas ke pengguna.
