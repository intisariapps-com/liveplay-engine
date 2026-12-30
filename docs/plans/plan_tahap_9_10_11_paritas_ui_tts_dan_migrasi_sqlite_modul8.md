# Rencana Kerja Terpadu — Tahap 9, Tahap 10, dan Tahap 11

> **Status:** Menunggu persetujuan pemilik (*Review Gate*) sebelum modifikasi kode.  
> **Branch Kerja:** `dev` (basis stabil terkini @ `1372349`, sinkron 100% dengan `origin/dev`).  
> **Cakupan:** Menyelesaikan seluruh 3 tahap teknis tersisa di `docs/STATUS.md` secara bertahap dan terukur (Paritas Lintas-Game, Polesan UI/UX Layar 9:16 Warung Bakso, dan Migrasi Database Ucapan Modul 8 ke SQLite).

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline*)

Seluruh pondasi pra-LIVE (Tahap 1–8 + P0.1–P0.4 + Mitigasi 3D 20 Pelanggan) sudah lulus 100% di branch `dev` (`525/525` unit test, `41/41` audit interaksi, `0` error TypeScript/build):
- **Warung Bakso:** Meja panjang 12 kursi kanan-kiri, antrean kiri SQLite sejajar dengan kartu Sultan Bakso (`bottom: 13%`), `#call` 1 baris di bawah Buku Menu, jalur keluar anti-tumpuk, serta multi-gaya menu (`book` / `ticker-compact` / `minimal-fyp`).
- **Tab S.A.N.J.U.N.G. Multi-Game (Tahap 8):** Routing `/api/dialogue` per-`gameId`, komponen `<SanjungBankIo />`, dan tombol **Salin Prompt AI** dengan ekstraksi placeholder dinamis.
- **SOP 5 Langkah Zero Hardcode Speech:** Sudah ditetapkan di `AGENTS.md` (poin 8).

### Akar Masalah / Celah Tersisa yang Akan Diselesaikan
1. **Tahap 9 (Sisa Paritas Lintas-Game):** Dashboard Panjat Pinang belum memiliki tombol `🔄 Reset Kuota Sesi`, karakter 3D Panjat Pinang belum menampilkan badge reputasi/julukan dinamis (`🛢️ Ratu Oli`, `🛡️ Pahlawan Kapur`, `⭐ Setia`), dan Dashboard Warung Bakso belum memiliki Panel Tes SFX di Tab `4. Audio & Cuaca`.
2. **Tahap 10 (Polesan UI/UX Layar 9:16 Warung Bakso):**
   - Teks TTS (`.chef-bubble` & `.spotlight.caption`) masih memiliki kotak latar belakang solid yang menutupi kanopi/koki.
   - Label nama di atas kepala karakter 3D masih terlalu tebal/besar saat ramai 20 pelanggan.
   - Papan nama 3D `WARUNG BAKSO NUSANTARA` di atap kanopi terpotong setengah oleh Buku Menu.
3. **Tahap 11 (Migrasi Ucapan Modul 8 ke SQLite):** 5 kategori ucapan bayar/kabur (`PAY_HONEST`, `DINE_AND_DASH`, `DASH_RESCUE`, `BURONAN_RETURN`, `BURONAN_REDEEM`) masih berupa array hardcode `MOD8_TTS_TEMPLATES` di `games/warung-bakso/payment-policy.ts`, sehingga belum ikut LRU SQLite, belum muncul di Tab `3. Interaksi & S.A.N.J.U.N.G.`, dan belum masuk ke Ekspor JSON / **Salin Prompt AI**.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Tahap | Baris Saat Ini | Kuota Sisa (`< 1000`) | Estimasi Dampak | Strategi Kepatuhan 1.000 Baris |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `apps/dashboard/games/panjat-pinang/workspace.tsx` | 9 | 418 | 582 | `+15` baris | Aman (`~433` baris) |
| `apps/dashboard/games/warung-bakso/workspace.tsx` | 9 | 408 | 592 | `+35` baris | Aman (`~443` baris) |
| `apps/renderer-panjat/hud.ts` | 9 | 378 | 622 | `+25` baris | Aman (`~403` baris) |
| `apps/renderer-panjat/vip-crowd-hud.ts` | 9 | 102 | 898 | `+15` baris | Aman (`~117` baris) |
| `games/panjat-pinang/play.ts` | 9 | 945 | 55 | `+0` s/d `+8` baris | **Waspada:** taruh kalkulasi julukan/badge di helper/renderer agar tetap `< 955` baris |
| `apps/renderer/style.css` | 10 | 122 | 878 | `+45` baris | Aman (`~167` baris); pastikan selektor CSS aman (*Anti-Stretched Input*) |
| `apps/renderer/hud.ts` | 10 | 622 | 378 | `+20` baris | Aman (`~642` baris) |
| `apps/renderer/menu-book.ts` | 10 | 158 | 842 | `+12` baris | Aman (`~170` baris) |
| `apps/renderer/art.ts` | 10 | 293 | 707 | `-10` baris | Aman (`~283` baris) — sembunyikan papan atap 3D terpotong |
| `games/warung-bakso/payment-policy.ts` | 11 | 199 | 801 | `-40` baris | Menyusut (`~159` baris) setelah `MOD8_TTS_TEMPLATES` dipindah ke SQLite |
| `games/warung-bakso/dialogue-seed.ts` | 11 | 221 | 779 | `+55` baris | Aman (`~276` baris) — tambah 5 kategori Modul 8 (masing-masing 4–5 seed FYP-Safe) |
| `games/warung-bakso/dialogue-store.ts` | 11 | 136 | 864 | `+5` baris | Aman (`~141` baris) |
| `games/warung-bakso/play.ts` | 11 | 915 | 85 | `-2` s/d `+3` baris | **Kritis (`< 920` test gate):** pakai `say()` / `dialogueStore` tanpa menambah baris bersih |

> Seluruh berkas target berada jauh di bawah batas mutlak 1.000 baris, dengan pengawasan ketat pada `games/warung-bakso/play.ts` (`<= 919` baris) dan `games/panjat-pinang/play.ts` (`<= 955` baris).

---

## 3. Arsitektur & Diagram Alur Perubahan

```mermaid
flowchart TD
    subgraph T10["Tahap 10 · UI/UX 9:16 Warung Bakso"]
        A1["Header Permanen 🍲 WARUNG BAKSO NUSANTARA (top 12.8%-15.5%)"] --> A2["Sembunyikan Papan 3D Atap Kanopi Terpotong"]
        A3["Subtitle TTS (.chef-bubble & .spotlight.caption)"] --> A4["Latar Transparan + Outline Gelap (Kanopi & Koki Utuh)"]
        A5["Label Kepala Karakter 3D"] --> A6["Pil Tipis Polos: Tamu Baru 1 Baris (🍜 Nama) & Gelar Mini ~1.0cqw"]
    end

    subgraph T11["Tahap 11 · Migrasi Modul 8 ke SQLite (SOP 5 Langkah)"]
        B1["5 Kategori Modul 8 (PAY_HONEST, DINE_AND_DASH, DASH_RESCUE, BURONAN_RETURN, BURONAN_REDEEM)"] --> B2["dialogue-seed.ts -> SQLite dialogue_entries"]
        B2 --> B3["Warung Bakso play.ts -> dialogueStore.pick() (LRU + Cooldown + utteranceId)"]
        B2 --> B4["Otomatis Muncul di Tab 3 SANJUNG, Ekspor JSON & Salin Prompt AI"]
    end

    subgraph T9["Tahap 9 · Paritas Lintas-Game"]
        C1["Panjat Pinang Dashboard: Tombol 🔄 Reset Kuota Sesi"]
        C2["Panjat Pinang 3D HUD: Badge Julukan (🛢️ Ratu Oli, 🛡️ Pahlawan Kapur, ⭐ Setia)"]
        C3["Warung Bakso Dashboard: Panel Tes SFX di Tab 4 Audio & Cuaca"]
    end
```

---

## 4. Checklist Eksekusi Detail Bertingkat (TODO)

### Fase 1 — Sinkronisasi Dokumentasi SRS (Sebelum Edit Kode)
- [ ] Perbarui `docs/srs/warung-bakso/` (spesifikasi subtitle TTS transparan, label kepala ringkas, papan nama di atas Buku Menu, panel Tes SFX, serta 5 kategori Modul 8 di `dialogue_entries` SQLite).
- [ ] Perbarui `docs/srs/panjat-pinang/` (spesifikasi tombol `🔄 Reset Kuota Sesi` dan badge julukan 3D `🛢️ Ratu Oli` / `🛡️ Pahlawan Kapur` / `⭐ Setia`).
- [ ] Commit & push pembaruan SRS ke `origin/dev` (`docs(srs): ...`).

### Fase 2 — TDD Pre-Flight (Tulis Tes Perilaku Dahulu)
- [ ] Tambah tes unit untuk **Tahap 11** (`tests/dialogue-multigame-io.test.ts` & `tests/modul8-payment-policy.test.ts`):
  - Pastikan 5 kategori Modul 8 (`PAY_HONEST`, `DINE_AND_DASH`, `DASH_RESCUE`, `BURONAN_RETURN`, `BURONAN_REDEEM`) ter-seed di SQLite `warung-bakso`, masuk hasil ekspor `/api/dialogue/export`, dan terdeteksi placeholder-nya secara dinamis.
  - Pastikan `play.ts` memilih ucapan Modul 8 lewat engine SQLite (mewarisi LRU & mencatat `utteranceId`).
- [ ] Tambah tes unit untuk **Tahap 10** (`tests/hud.test.ts` / `tests/ui-symmetry.test.ts`):
  - Verifikasi `.chef-bubble` & `.spotlight.caption` memakai latar transparan + text-shadow kontras.
  - Verifikasi header permanen `WARUNG BAKSO NUSANTARA` hadir di atas Buku Menu dan label `Tamu Baru` tampil 1 baris ringkas.
- [ ] Tambah tes unit untuk **Tahap 9** (`tests/dashboard-multigame.test.ts` & `tests/panjat-renderer.test.ts`):
  - Verifikasi tombol `Reset Kuota Sesi` ada di workspace Panjat Pinang, Panel Tes SFX ada di workspace Warung Bakso, dan badge julukan 3D Panjat Pinang merender sesuai aksi/reputasi penonton.

### Fase 3 — Implementasi Kode Bertahap (Commit & Push per Tahap)
- [ ] **Tahap 10 (UI/UX 9:16 Warung Bakso):**
  - [ ] Ubah `.chef-bubble` & `.spotlight.caption` di `apps/renderer/style.css` menjadi latar transparan dengan outline/shadow gelap agar kanopi & koki terlihat jelas (pertahankan kartu solid untuk Gift/Tantangan/Vote).
  - [ ] Sederhanakan label karakter di atas kepala pada `apps/renderer/hud.ts` & `apps/renderer/style.css` (pil tipis polos tanpa glow neon besar; `Tamu Baru` 1 baris `🍜 Nama`; gelar Sultan/Reputasi ukuran mini `~1.0cqw`; ringkas di barisan antrean).
  - [ ] Tambahkan header judul `🍲 WARUNG BAKSO NUSANTARA` tepat di atas Buku Menu (`apps/renderer/menu-book.ts` & `style.css`, `top: ~12.8%–15.5%`) dan sembunyikan papan 3D atap kanopi yang terpotong di `apps/renderer/art.ts`.
- [ ] **Tahap 11 (Migrasi Ucapan Modul 8 ke SQLite — SOP 5 Langkah):**
  - [ ] Daftarkan 5 kategori Modul 8 (`PAY_HONEST`, `DINE_AND_DASH`, `DASH_RESCUE`, `BURONAN_RETURN`, `BURONAN_REDEEM`) dengan 4–5 kalimat seed FYP-Safe per kategori di `games/warung-bakso/dialogue-seed.ts`.
  - [ ] Hubungkan `games/warung-bakso/play.ts` (menjaga `< 920` baris) agar memanggil ucapan Modul 8 lewat `dialogueStore` / engine SQLite dengan fallback aman, serta bersihkan array hardcode `MOD8_TTS_TEMPLATES` di `games/warung-bakso/payment-policy.ts`.
  - [ ] Pastikan `apps/server/dialogue-routes.ts` & `<SanjungBankIo />` mengekspor 5 kategori baru + placeholder-nya secara otomatis tanpa edit UI manual.
- [ ] **Tahap 9 (Sisa Paritas Lintas-Game):**
  - [ ] Tambah tombol `🔄 Reset Kuota Sesi` (`/api/viewer/quota/reset`) di `apps/dashboard/games/panjat-pinang/workspace.tsx` (setara Warung Bakso).
  - [ ] Tambah Panel Tes SFX di Tab `4. Audio & Cuaca` pada `apps/dashboard/games/warung-bakso/workspace.tsx` (memicu event uji SFX lokal via simulator/preview).
  - [ ] Tambah Badge Reputasi & Julukan 3D (`🛢️ Ratu Oli`, `🛡️ Pahlawan Kapur`, `⭐ Setia`) di `apps/renderer-panjat/hud.ts` & `vip-crowd-hud.ts`.

### Fase 4 — Validasi Menyeluruh & Verifikasi Visual 1 Frame
- [ ] Jalankan `tsc --noEmit` (0 error) dan `node scripts/build.mjs` (EXIT 0).
- [ ] Jalankan seluruh unit test (`node --experimental-strip-types --test tests/*.test.ts` — lulus 100%, termasuk `tests/packaging.test.ts` & `tests/dashboard-multigame.test.ts`).
- [ ] Jalankan `npm run audit:interactions -- warung-bakso` dan `npm run audit:interactions -- panjat-pinang` (Anti-Static Gate + 0 `pageErrors`).
- [ ] Ambil 1 frame evaluasi 9:16 Warung Bakso (`recordings/warung-bakso/eval-tahap10.png`) dan inspeksi visual langsung untuk memverifikasi subtitle transparan, label kepala ringkas, dan papan nama `WARUNG BAKSO NUSANTARA` bebas tumpuk.

### Fase 5 — Finalisasi, Dokumentasi & Sinkronisasi
- [ ] Perbarui `docs/STATUS.md` (centang Tahap 9, 10, dan 11 beserta bukti tes aktual).
- [ ] Commit & push ke `origin/dev`, verifikasi `git rev-parse HEAD` == `git ls-remote origin refs/heads/dev`.
- [ ] (Opsional) Jalankan incremental `sync.mjs` (`/gdrive-ai-sync`) agar mirror Google Drive langsung sinkron dengan commit terbaru.
