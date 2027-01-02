# Rencana Kerja: Penyelarasan 1 Master Katalog Gift & Perapian Sisa Kontradiksi (`S34` · Blueprint 02)

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline*)

Blueprint 02 awalnya disusun terhadap acuan lama `dev @ d7bfb5a`. Berdasarkan validasi langsung terhadap basis kode aktual **`dev @ 8b0bd03`**:
- **5 dari 7 kontradiksi §6 Blueprint 02 SUDAH SELESAI & TERUJI** (`784/784` unit test lulus):
  1. `joinCooldownSec` Warung Bakso di `configure()` (`9dbf5de`).
  2. Pelepasan kunci `v5Dialogue: false` dari `JOIN` Warung Bakso (`9dbf5de`).
  3. Proteksi klip `JOIN` Panjat Pinang di `syncScope()` + label UI `3–60` (`9dbf5de`).
  4. Sinkronisasi `sessionDurationSec` ↔ `durationMinutes` Panjat Pinang (`9dbf5de`).
  5. Deduplikasi `seen` (`packages/core/index.ts`) & transaksi atomik `daily-coins.ts` (`AUDIT-F02` & `AUDIT-F03`).
- Oleh karena itu, Plan **`S34`** ini berfokus murni pada bagian Blueprint 02 yang benar-benar belum diimplementasikan.

---

## 2. Keputusan Desain & Cakupan `S34`

1. **1 Master Katalog Gift (`packages/game-sdk/gift-catalog.ts`):**
   - `TIKTOK_GIFT_CATALOG` (46 Gift, `T1`–`T6`) menjadi *Single Source of Truth* untuk `catalogKey`, `ids`, `aliases`, `coins`, dan `tier`.
   - Tambah `portalSafe?: boolean` & helper `resolveCanonicalGift(giftId, giftName, explicitCoins)` agar nilai `eventCoins` 100% identik antara Server (`dailyCoins`), Warung Bakso, dan Panjat Pinang.
   - Hapus field `points` statis mati di `V3_GIFTS` Warung Bakso (skor Sultan runtime konsisten `eventCoins * 2`).
2. **Anti-Bentrok Gift Portal vs Signature Bypass:**
   - `cabai`, `donat`, `kacamata`, dan `corgi` tidak ditandai `portalSafe`; rekomendasi bersih `T4–T5`: `api-unggun` (`388`), `sunset-bali` (`799`), `airdrop-box` (`999`), `champion` (`1500`).
3. **Sisa Perapian:**
   - Deprekasi eksplisit `hypeOverflowCap` di `games/warung-bakso/preset.ts`.
   - *(Opsional, menunggu konfirmasi saat eksekusi)* Pemisahan `KELUAR` (pulang sopan / `NEUTRAL_LEAVE`) vs `KABUR`/`LARI` (`DINE_AND_DASH`) di Modul 8 Warung Bakso (wajib diekstrak ke `payment-policy.ts` agar `play.ts` tetap `< 1.000` baris).

---

## 3. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (< 1.000) | Estimasi Dampak | Estimasi Akhir | Status |
|---|---:|---:|---:|---:|---|
| `packages/game-sdk/gift-catalog.ts` | ~160 | ~840 | +32 | ~192 | Aman |
| `games/warung-bakso/gifts.ts` | 182 | 818 | -8 | ~174 | Aman |
| `games/warung-bakso/preset.ts` | ~105 | ~895 | +2 | ~107 | Aman |
| `games/warung-bakso/play.ts` | **996** | **4** | **0** | **~996** | Ketat (< 1.000) |
| `games/panjat-pinang/gifts.ts` | 160 | 840 | +6 | ~166 | Aman |
| **[NEW]** `tests/master-gift-catalog-s34.test.ts` | 0 | 1.000 | +120 | ~120 | Aman (Modul Baru) |

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi SRS & Auto-Commit
- [ ] Perbarui SRS katalog gift (`S34`) & SRS Modul 8 Warung Bakso (bila `KELUAR` vs `KABUR` dipisahkan), lalu commit.

### Fase 2: TDD Pre-Flight
- [ ] Buat `tests/master-gift-catalog-s34.test.ts` (identitas `eventCoins` 46 Gift lintas Server/WB/PP, aturan `portalSafe` & anti-bentrok Signature Bypass, penghapusan `points` mati, deprekasi `hypeOverflowCap`, dan opsional `KELUAR` vs `KABUR`).

### Fase 3: Implementasi Kode
- [ ] Tambah `portalSafe?: boolean`, `isSignatureBypassCatalogKey()`, dan `resolveCanonicalGift()` di `packages/game-sdk/gift-catalog.ts`.
- [ ] Arahkan `games/warung-bakso/gifts.ts` & `games/panjat-pinang/gifts.ts` agar memakai `resolveCanonicalGift()`, hapus `points` mati di `V3_GIFTS`, dan tandai `hypeOverflowCap` sebagai `@deprecated` di `games/warung-bakso/preset.ts`.
- [ ] *(Bila disetujui)* Pisahkan `KELUAR` vs `KABUR`/`LARI` melalui helper `payment-policy.ts` tanpa menambah baris di `play.ts`.

### Fase 4: Validasi & Pengujian Menyeluruh
- [ ] Verifikasi seluruh berkas `< 1.000` baris, jalankan `npm run check`, `npm run build`, `NODE_OPTIONS=--use-system-ca npm test`, dan `npm run audit:interactions -- --json`.

### Fase 5: Serah Terima, Commit & Push
- [ ] Perbarui `docs/STATUS.md`, `docs/TODO.md`, `walkthrough.md`, lalu commit & push ke `origin/dev`.
