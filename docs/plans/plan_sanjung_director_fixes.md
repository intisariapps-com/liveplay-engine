# Plan Perbaikan S.A.N.J.U.N.G. V5 Director & Kontrol Dashboard

## 1. Konteks & Akar Masalah (Baseline)
Hasil analisa `games/warung-bakso/director.ts` menemukan 3 celah operasional:
1. **Cooldown `JOIN` di-hardcode `20.000 ms` (`20 dtk`)** di `director.ts:56` sehingga operator tidak dapat menyesuaikannya dari Dashboard.
2. **Kepadatan TTS (`ttsDense`) hanya menghitung jumlah ucapan (`> 8/menit`)** di `director.ts:25`, bukan **total durasi audio TTS aktual (detik/menit)**.
3. **Ambang `SOFT_CTA` (`gift`) terlalu ketat di ruang sepi (`quiet`)** karena syarat `entertainmentCount >= 3 * (giftCtaCount + pending + 1)` menuntut 3 ucapan hiburan dulu bahkan ketika baru ada sedikit event.

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| `games/warung-bakso/director.ts` | 62 | 938 | +25 baris (~87) | Aman |
| `games/warung-bakso/preset.ts` | 67 | 933 | +8 baris (~75) | Aman |
| `apps/dashboard/games/warung-bakso/sanjung-panel.tsx` | 89 | 911 | +18 baris (~107) | Aman |
| `tests/sanjung-v5.test.ts` | 252 | 748 | +45 baris (~297) | Aman |

## 3. Arsitektur & Alur Logika
```mermaid
flowchart LR
  Dash["Dashboard: sanjung-panel.tsx<br/>(joinCooldownSec: 5..120 dtk)"] --> Preset["preset.ts<br/>(validasi & default 20 dtk)"]
  Preset --> Dir["director.ts"]
  Dir --> JoinCheck["canJoin(now, giftBusy, cooldownMs)"]
  Dir --> TtsCheck["ttsDense: durasiMs/60s > 25 dtk<br/>(fallback > 8 ucapan/mnt)"]
  Dir --> CtaCheck["canGiftCta(now):<br/>quiet >= 1 hiburan saat cta=0<br/>normal/hype >= 3*(cta+pending+1)"]
```

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Spesifikasi & Persetujuan Plan
- [x] Inventarisasi celah di `director.ts` & metrik berkas target.
- [x] Terbitkan artefak plan ini dan arsipkan ke `docs/plans/`.
- [x] Review & persetujuan pemilik sebelum modifikasi kode.

### Fase 2: TDD Pre-Flight (`tests/sanjung-v5.test.ts`)
- [x] Tambah tes `canJoin` menghormati `joinCooldownSec` kustom (mis. `5 dtk`).
- [x] Tambah tes `ttsDense` terpicu oleh total durasi audio > `25 dtk/menit` meski jumlah ucapan ≤ `8`.
- [x] Tambah tes `canGiftCta` di ruang `quiet` mengizinkan `gift` pertama setelah minimal `1` ucapan hiburan, namun tetap menjaga rasio `3:1` untuk CTA berikutnya dan ruang `normal`/`hype`.

### Fase 3: Implementasi Inti & Dashboard
- [x] **`games/warung-bakso/preset.ts`**: tambah `joinCooldownSec` opsional (rentang valid `5–120`, bawaan `20`).
- [x] **`games/warung-bakso/director.ts`**: terima `cooldownMs` pada `canJoin`, tambah `durationMs` pada `speech` untuk `ttsDense`, dan sesuaikan `canGiftCta` pada mode `quiet`.
- [x] **`apps/dashboard/games/warung-bakso/sanjung-panel.tsx`**: tambah kontrol input angka **Cooldown JOIN (dtk)** (`min=5`, `max=120`).

### Fase 4: Validasi & Pengujian Lokal
- [x] Jalankan `node --test tests/sanjung-v5.test.ts` (**14/14 lulus**).
- [x] Jalankan `npm run check` (**0 error**).
- [x] Jalankan `npm run build` (**berhasil**).

### Fase 5: Final Commit & Push
- [x] Tinjau `git diff --stat` dan pastikan tidak ada perubahan di luar cakupan.
- [x] Commit & push ke `origin/feat/warung-bakso-psikologi-v5-dialogue` (`bdaa05f`).
