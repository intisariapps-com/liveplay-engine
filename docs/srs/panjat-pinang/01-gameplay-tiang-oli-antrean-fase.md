# Panjat Pinang 01 — Gameplay Tiang Oli 15m, Antrean VIP & 4 Fase 17-an

> **Sumber Kode:** `games/panjat-pinang/config.ts`, `play.ts`, `physics.ts`, `queue.ts`, `pacing.ts`, `preset.ts`  
> **ID Spesifikasi:** `TLG-002`, `PP-PHYSICS`, `PP-VIP-QUEUE`, `PP-PACING`

---

## 1. Alur Lomba Single-Spotlight (`CLIMBING → CLIFFHANGER → WIN_SUMMIT / FAIL_SPLASH → HANDOVER`)

```mermaid
flowchart LR
  Q["Antrean Aktif Maks 8\n(VIP diprioritaskan)"] --> CLIMB["CLIMBING\n(Tiang 0m -> 15m)"]
  CLIMB -- "Oli tinggi / Sabotase" --> CLIFF["CLIFFHANGER\n(Bergelantung 1 tangan)"]
  CLIFF -- "NAIK / Kapur / Helper" --> CLIMB
  CLIFF -- "Gagal diselamatkan" --> FAIL["FAIL_SPLASH\n(Jatuh ke kolam lumpur)"]
  CLIMB -- "Tembus 15.0m" --> WIN["WIN_SUMMIT\n(Juara Puncak + Hall of Fame)"]
  FAIL --> HAND["HANDOVER\n(Giliran pemanjat berikutnya)"]
  WIN --> HAND
  HAND --> Q
```

## 2. Sistem Antrean Terbatas & Jalur VIP (`queue.ts`)
- **Kapasitas:** Maksimal **`8` slot aktif** + **`25` Waiting Pool**. VIP disisipkan menurut prioritas sumber; ketika antrean aktif penuh, VIP boleh menggeser peserta gratis terbawah ke Waiting Pool, tetapi peserta berbayar tidak digusur. Runtime tidak membatasi antrean menjadi partisi tetap 2 slot VIP + 6 reguler; `vipSlots`/`regularSlots` di config belum dipakai `queue.ts` untuk membatasi partisi.
- **Hak VIP (`coins >= 10` pada event gift):**
  - Langsung mendapat prioritas di atas peserta reguler.
  - Memulai panjatan dengan **Perisai Anti-Troll `4` detik (`vipShieldSec: 4`)** + bonus kapur cengkeraman.
- **Batasan Waktu Bermain Per Giliran (*Turn Countdown & Anti-Stall*):**
  - **Tujuan:** Mencegah duel ketat (`NAIK` vs `LICIN` atau gift Helper vs Troll) membuat 1 pemanjat bertahan terlalu lama di tiang sehingga antrean VIP & reguler macet.
  - **Batas Waktu Giliran (`turnMaxSec`):** Default **`60` detik** (menggantikan batas lama `120` detik yang terlalu lama; dapat disesuaikan lewat `config.ts`).
  - **Peringatan FOMO (`turnWarningSec: 15` detik tersisa):** HUD menampilkan penghitung mundur kuning/oranye di dekat pemanjat + MC TTS mengumumkan *"15 detik terakhir buat @Nama! Ayo bantu NAIK atau kirim gift sebelum waktu habis!"*.
  - **Sudden Death (`turnSuddenDeathSec: 10` detik tersisa):** Penghitung mundur berkedip merah + kelelahan ekstra (`fatigueExtraSlipPerSec`) meningkat tajam agar duel mencapai klimaks.
  - **Waktu Habis (`remainingSec === 0`):** Pemanjat otomatis masuk `FAIL_SPLASH` dengan alasan `'Waktu Habis'`, melorot `BYUR!` ke kolam lumpur, skor ketinggian tercatat, dan giliran langsung berpindah (`HANDOVER`) ke pemanjat berikutnya (VIP `#1` / antrean terdepan).
  - **Kontrak State (`PanjatState`):** Menyediakan `turnRemainingSec: number`, `turnMaxSec: number`, dan `turnUrgency: 'normal' | 'warning' | 'sudden-death'` untuk HUD 9:16 dan TTS MC.

## 3. Fisika Tiang Oli (`physics.ts`) & 4 Fase Lomba (`pacing.ts`)
- **Tinggi Puncak:** `15.0` meter. Kadar oli `0%–100%` (Kesat → Licin → Ekstrem).
- **4 Fase Lomba 17-an:** `warmup` (Pemanasan FYP) → `rivalry` (Duel Kubu) → `chaos` (Tiang Licin) → `final_push` (Poin Ganda & Penentuan Juara).
- **Penutupan Sesi:** Mendukung durasi LIVE terbatas, transisi `closing`, dan tirai penutupan (`apps/renderer-panjat/closing.ts`) + sinkronisasi `autoKillLiveStudio`.

## Kriteria penerimaan dan verifikasi

1. Antrean menahan maksimal 8 slot aktif dan 25 waiting pool; VIP tidak menggeser peserta berbayar.
2. Giliran mengikuti batas konfigurasi, warning dan sudden-death, lalu berakhir lewat kemenangan, jatuh, atau handover sesuai state.
3. Fase, fisika oli/tinggi, dan penutupan sesi memberi snapshot yang konsisten dengan HUD.

**Tes terkait:** `tests/panjat-v3-queue.test.ts`, `tests/panjat-queue.test.ts`, `tests/panjat-physics.test.ts`, `tests/panjat-pacing.test.ts`, `tests/panjat-closing.test.ts`.
