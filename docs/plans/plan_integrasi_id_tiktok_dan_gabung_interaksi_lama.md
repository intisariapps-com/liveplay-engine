# Plan Detail: Pemetaan Multi-ID TikTok LIVE & Penggabungan Interaksi Lama dengan 13 Gift Berurutan

## 1. Konteks, Analisa Kode Aktual & Desain Penggabungan

### A. Hasil Analisa Interaksi Lama vs 13 Gift Baru di Kode Aktual
1. **Duplikasi Tombol `Hadiah` Lama vs Daftar 13 Gift**:
   - Di [workspace.tsx](file:///d:/liveplay-engine/apps/dashboard/games/warung-bakso/workspace.tsx), tombol **`Hadiah`** lama pada baris chip cepat hanya memanggil `simulate('GIFT', name)` (selalu mengirim `rose` statis), sehingga terasa terpisah dan duplikat dari **Daftar 13 Gift Berurutan (`#01`–`#13`)**.
   - Padahal, seluruh uji E2E (`scripts/browser.mjs`) hanya memverifikasi bahwa tombol `Hadiah` mengirim event `GIFT` yang diterima server. Artinya, tombol **`Hadiah`** lama dapat langsung digabungkan agar memicu **Gift Urutan Aktif (`#01 → #13`)** sekaligus menandai `✓` dan memajukan cursor ke animasi berikutnya!
2. **Penyatuan Penuh Interaksi Lama ke Dalam 1 Kolom Perintah (`resolveUnifiedCommand`)**:
   - Saat ini `resolveUnifiedCommand` di [gift-sequence.ts](file:///d:/liveplay-engine/apps/dashboard/components/gift-sequence.ts) baru mengenali komentar teks dan perintah gift (`#1`–`#13`, `/gift`, nama gift).
   - Dengan menggabungkan interaksi lama ke dalam parser yang sama, operator dapat mengetik **semua jenis interaksi** langsung di 1 kolom perintah:
     - **Interaksi Sosial Lama**: `/like` (Suka ×100), `/follow` (Ikuti), `/share` (Bagikan), `/join` (Gabung), `/burst` (10 pesanan)
     - **Komentar & Emote Lama**: `bakso`, `bakso pedas`, `bakso jumbo`, `joget`, `lompat`, `mantap`, `keluar`, `bersih`, `hujan`, `malam`, `pagi`
     - **13 Gift Baru (Nama, Nomor, maupun ID TikTok)**: `#1`–`#13`, `/gift <nama>`, `petir`, `corgi`, `galaxy`, maupun ID angka TikTok (`5655`, `5827`, `5487`, `6267`, `5269`, `11046`).
3. **Penguatan Multi-ID TikTok LIVE di Backend (`games/warung-bakso/gifts.ts`)**:
   - Menambahkan properti `ids?: readonly string[]` pada `V3_GIFTS` untuk mendukung beberapa ID numerik resmi TikTok LIVE per gift (karena variasi regional/server):
     - `snow` (Ice Cream Cone / Es Krim): `ids: ['5827']`
     - `nightparty` (Finger Heart / Jari Hati): `ids: ['5487']`
     - `corgi` (Corgi): `ids: ['6267']`
     - `rose` (Rose): `simulatorId: '5655'` (tetap)
     - `galaxy` (Galaxy): `simulatorId: '5269'`, `ids: ['11046']` (keduanya langsung memicu `galaxy`!)
   - Memperbarui `byId()` di `games/warung-bakso/gifts.ts` agar mencocokkan `simulatorId`, `key`, **maupun** seluruh elemen di `ids`, sementara pencocokan nama (`giftName`) tetap menjadi jaring pengaman untuk gift yang ID-nya dinamis.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (<1.000) | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| [games/warung-bakso/gifts.ts](file:///d:/liveplay-engine/games/warung-bakso/gifts.ts) | 82 | 918 | +10 baris (~92) | Aman |
| [apps/dashboard/components/gift-sequence.ts](file:///d:/liveplay-engine/apps/dashboard/components/gift-sequence.ts) | 132 | 868 | +25 baris (~157) | Aman |
| [apps/dashboard/games/warung-bakso/workspace.tsx](file:///d:/liveplay-engine/apps/dashboard/games/warung-bakso/workspace.tsx) | 238 | 762 | +15 baris (~253) | Aman |
| [tests/gift-catalog.test.ts](file:///d:/liveplay-engine/tests/gift-catalog.test.ts) | 71 | 929 | +15 baris (~86) | Aman |
| [tests/dashboard-multigame.test.ts](file:///d:/liveplay-engine/tests/dashboard-multigame.test.ts) | 88 | 912 | +20 baris (~108) | Aman |

---

## 3. Diagram Alur Penggabungan 1 Kolom Perintah & Multi-ID Backend

```mermaid
flowchart TD
  In["1 Kolom Perintah & Chip Terpadu (Dashboard)\n• Sosial: /like, /follow, /share, /join, /burst\n• Komentar/Emote: bakso, pedas, jumbo, joget, bersih, hujan\n• Gift Urut: tombol Hadiah / ⏭ #01..#13 / ketik #1..#13 / ID 5827..11046"] --> Parser["resolveUnifiedCommand()\ngift-sequence.ts"]
  Parser -->|social| EvS["simulate('LIKE'|'FOLLOW'|'SHARE'|'JOIN') / burst()"]
  Parser -->|comment| EvC["simulate('COMMENT', text)"]
  Parser -->|gift| EvG["sendGiftAtIndex(idx) -> simulateGift() + ✓ + cursor+1"]
  EvG --> Resolver["games/warung-bakso/gifts.ts\nresolveGift(giftId, giftName)\nCek simulatorId + multi-ids (5655, 5827, 5487, 6267, 5269, 11046) + aliases"]
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1 · Sinkronisasi Dokumentasi (`docs/SRS.md`)
- [ ] Perbarui `docs/SRS.md` untuk mencatat dukungan multi-ID TikTok (`5827`, `5487`, `6267`, `11046`) pada `gifts.ts` serta penggabungan interaksi lama (`/like`, `/follow`, `/share`, `/join`, tombol `Hadiah` → gift urutan aktif) ke dalam 1 alur *Interaksi penonton*.
- [ ] Auto-commit pembaruan `docs/SRS.md`.

### Fase 2 · TDD Pre-Flight (Red)
- [ ] Tambahkan unit test di `tests/gift-catalog.test.ts`:
  - Verifikasi `resolveGift('5827')` → `snow`, `resolveGift('5487')` → `nightparty`, `resolveGift('6267')` → `corgi`, dan `resolveGift('11046')` → `galaxy` (sekaligus `resolveGift('5269')` → `galaxy`).
- [ ] Tambahkan unit test di `tests/dashboard-multigame.test.ts`:
  - Verifikasi `resolveUnifiedCommand` mengenali perintah interaksi lama (`/like`, `/follow`, `/share`, `/join`, `/burst`) serta ID angka TikTok (`5827`, `11046`) sebagai `{kind: 'gift', giftKey}`.
- [ ] Jalankan test terkait dan konfirmasi gagal (RED).

### Fase 3 · Implementasi Multi-ID TikTok & Penggabungan Interaksi Lama
- [ ] Perbarui `games/warung-bakso/gifts.ts`: tambahkan `ids?: readonly string[]` (`5827`, `5487`, `6267`, `11046`) dan perluas pencocokan `byId()`.
- [ ] Perbarui `apps/dashboard/components/gift-sequence.ts`: perluas `resolveUnifiedCommand` agar mendukung perintah interaksi sosial lama (`/like`, `/follow`, `/share`, `/join`, `/burst`) dan pencocokan ID TikTok dari katalog gift.
- [ ] Perbarui `apps/dashboard/games/warung-bakso/workspace.tsx`:
  - Sambungkan tombol **`Hadiah`** lama pada chip cepat agar langsung memicu `sendGiftAtIndex(nextGiftIdx)` (mengirim gift sesuai urutan `#01 → #13`, bukan lagi `rose` statis!).
  - Hubungkan hasil `resolveUnifiedCommand` untuk tipe `'social'` dan `'burst'` langsung ke `send(...)`.
  - Jaga tinggi zero-scroll `100dvh` agar tetap 0px scroll di `1440×900` dan `1366×768`.

### Fase 4 · Validasi Penuh
- [ ] Jalankan `npm run check`, `npm test`, `npm run build`, `npm run e2e`, dan `node scripts/check-ui-symmetry.mjs`.

### Fase 5 · Final Commit, Push & Serah Terima
- [ ] Perbarui `docs/STATUS.md` dengan bukti pengujian lengkap.
- [ ] Commit & push ke `origin/refactor/kurangi-overcoding` dan verifikasi hash `HEAD` == `git ls-remote origin refactor/kurangi-overcoding`.
