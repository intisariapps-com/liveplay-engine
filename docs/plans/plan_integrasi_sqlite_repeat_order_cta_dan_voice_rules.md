# Plan Detail: Integrasi Penuh SQLite Lintas-Sesi (`S27`), Tangga Konversi Repeat Order → Soft CTA Gift (FYP-Safe), Voice Rule Runtime & Sinkronisasi 3D Modul 8

> **Status:** Disetujui Pemilik untuk Eksekusi Langsung (SRS & Plan di-commit terlebih dahulu)  
> **Branch Aktif:** `dev-clone`  
> **SRS Referensi:** `docs/srs/09-database-sqlite.md`, `docs/srs/warung-bakso/06-payment-dine-dash.md`, `docs/srs/panjat-pinang/05-dialog-mc-sanjung-dan-audio-tts.md`

---

## 1. Konteks & Akar Masalah (Temuan Audit Runtime)

1. **Warung Bakso belum menghidrasi `orders`/`gifts`/`coins` dari SQLite ke `ego`:** `egoFor(id)` di `games/warung-bakso/play.ts` mulai dari `0` tiap sesi/restart sehingga pelanggan yang sudah sering beli tidak dikenali lintas sesi dan tidak ada tangga konversi *repeat order → Soft CTA Gift personal*.
2. **Panjat Pinang `viewerSession` masih di RAM (`Map`):** riwayat `attempts` hilang saat server restart sehingga penonton lama diperlakukan seperti percobaan pertama.
3. **`voiceRuleEngine.evaluate()` & `viewer_session_quota` belum tersambung di runtime:** aturan `COMEBACK`, `NIGHT_CONTEXT`, `TROLL_TAG` dan pencatatan kuota aksi gratis per sesi belum aktif saat event masuk, serta belum ada tombol Reset Kuota Sesi di Dashboard.
4. **Sinkronisasi 3D Modul 8 belum menyalin `dashAnim` & `reputationBadge` ke renderer:** `apps/renderer/index.ts` belum menyalin `p.dashAnim` ke objek karakter `v` dan belum menempelkan `formatReputationBadgeLabel(v.reputationBadge)` pada nameplate `v.label`.

---

## 2. Arsitektur Tangga Konversi Repeat Order → Soft CTA Gift (100% FYP-Safe)

```mermaid
flowchart TD
    IN["Event Penonton Masuk\n(Warung Bakso / Panjat Pinang)"] --> HYDRATE["Hidrasi Profil SQLite\nviewer_profiles(orders, visits, gifts, total_coins, last_cta_at)"]
    HYDRATE --> SEG{"classifyViewerSegment()"}
    SEG -- "new (orders <= 1)" --> NEW["Pelayanan Cepat (SERVE)\n0 CTA Gift (Foot-in-the-Door)"]
    SEG -- "orders == 2, gifts == 0" --> LOYAL["Sapaan Personal SERVE_LOYAL\n(Tanpa Tekanan Gift)"]
    SEG -- "orders >= 3, gifts == 0" --> CHECK{"director.canGiftCta (3:1)\n& cooldown last_cta_at >= 90d?"}
    CHECK -- "Ya" --> CTA["SOFT_CTA Personal ({name}, {orders})\n100% FYP-Safe + Update last_cta_at"]
    CHECK -- "Belum" --> LOYAL
    SEG -- "sultan (gifts >= 1 / coins >= 10)" --> SULTAN["Pengakuan Sultan / Apresiasi\n0 Spam CTA Gift"]
```

---

## 3. Analisis Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Estimasi Setelah Edit | Kepatuhan |
| :--- | :---: | :---: | :--- |
| `games/warung-bakso/play.ts` | 916 | ~918 (`< 920` via helper di `payment-policy.ts`) | ✅ Aman |
| `games/warung-bakso/payment-policy.ts` | 157 | ~185 | ✅ Aman |
| `games/warung-bakso/viewer-store.ts` | 332 | ~345 | ✅ Aman |
| `games/panjat-pinang/play.ts` | ~920 | ~932 | ✅ Aman |
| `apps/renderer/index.ts` | 512 | ~522 | ✅ Aman |
| `apps/server/index.ts` | 976 | ~986 (`< 1.000`) | ✅ Aman |
| `apps/server/live-routes.ts` | 176 | ~192 | ✅ Aman |

---

## 4. Checklist Eksekusi

### Fase 1: SRS & Plan (Commit Dulu)
- [x] Arsipkan Plan di `docs/plans/plan_integrasi_sqlite_repeat_order_cta_dan_voice_rules.md`.
- [x] Perbarui `docs/srs/09-database-sqlite.md`, `docs/srs/warung-bakso/06-payment-dine-dash.md`, dan `docs/srs/panjat-pinang/05-dialog-mc-sanjung-dan-audio-tts.md`.
- [x] Commit & push SRS + Plan ke `origin/dev-clone`.

### Fase 2: TDD Pre-Flight (*Red*)
- [ ] Buat `tests/sqlite-repeat-order-cta.test.ts` menguji 5 skenario integrasi runtime + batas baris `< 1.000` / `< 920`.
- [ ] Jalankan tes dan amati kegagalan (*Red*).

### Fase 3: Implementasi Kode
- [ ] `games/warung-bakso/viewer-store.ts`: tambah `markViewerCtaAt(gameId, source, userId, nowMs)`.
- [ ] `games/warung-bakso/payment-policy.ts` & `games/warung-bakso/play.ts`: hidrasi `ego` dari SQLite lintas sesi, catat `touchSessionQuota`, dan pasang tangga konversi Repeat Order (`>= 3`, `gifts === 0`, cooldown `>= 90d`) → Personal `SOFT_CTA` (`intent: 'gift'`, FYP-Safe).
- [ ] `games/panjat-pinang/play.ts` & `games/registry.ts`: sambungkan `viewerStore` opsional untuk hidrasi `attempts` lintas restart dari SQLite `viewer_profiles`.
- [ ] `apps/renderer/index.ts`: salin `p.dashAnim` & `p.reputationBadge` ke objek `v` dan tampilkan badge `⭐ Teladan` / `🚨 BURONAN` di nameplate `v.label`.
- [ ] `apps/server/index.ts`, `apps/server/live-routes.ts`, & `apps/dashboard/games/warung-bakso/workspace.tsx`: sambungkan `voiceRuleEngine.evaluate()` di runtime dispatch, tambah `POST /api/viewer/quota/reset` (loopback + Bearer), dan tombol Reset Kuota Sesi di Dashboard.

### Fase 4: Validasi, Update `STATUS.md`, Commit & Push
- [ ] Jalankan `pnpm check`, `node scripts/build.mjs`, `tests/sqlite-repeat-order-cta.test.ts`, dan suite regresi penuh (`warung`, `panjat`, `s27`, `dashboard`, `packaging`).
- [ ] Perbarui `docs/STATUS.md`, commit, push ke `origin/dev-clone`, dan verifikasi hash `HEAD === origin/dev-clone`.
