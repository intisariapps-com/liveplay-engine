# Panjat Pinang 01 — Gameplay Tiang Oli 15m, Antrean VIP & 4 Fase 17-an

> **Sumber Kode:** `games/panjat-pinang/config.ts`, `play.ts`, `physics.ts`, `queue.ts`, `pacing.ts`, `preset.ts`  
> **ID Spesifikasi:** `TLG-002`, `PP-PHYSICS`, `PP-VIP-QUEUE`, `PP-PACING`

---

## 1. Alur Lomba Single-Spotlight (`CLIMBING → CLIFFHANGER → WIN_SUMMIT / FAIL_SPLASH → HANDOVER`)

```mermaid
flowchart LR
  Q["Antrean 8 Slot\n(2 VIP #1-#2 + 6 Reguler)"] --> CLIMB["CLIMBING\n(Tiang 0m -> 15m)"]
  CLIMB -- "Oli tinggi / Sabotase" --> CLIFF["CLIFFHANGER\n(Bergelantung 1 tangan)"]
  CLIFF -- "NAIK / Kapur / Helper" --> CLIMB
  CLIFF -- "Gagal diselamatkan" --> FAIL["FAIL_SPLASH\n(Jatuh ke kolam lumpur)"]
  CLIMB -- "Tembus 15.0m" --> WIN["WIN_SUMMIT\n(Juara Puncak + Hall of Fame)"]
  FAIL --> HAND["HANDOVER\n(Giliran pemanjat berikutnya)"]
  WIN --> HAND
  HAND --> Q
```

## 2. Sistem Antrean Terbatas & Jalur VIP (`queue.ts`)
- **Kapasitas Aktif:** Maksimal **`8` slot aktif** (`2` Slot VIP `#1–#2` + `6` Slot Reguler `#3–#8`) + **`25` Waiting Pool**.
- **Hak Eksklusif VIP (`coins >= 10`, mis. `🍾 Botol Harapan` / Tier 2+):**
  - Langsung menyalip ke **Slot `#1–#2`** di atas antrean reguler.
  - Memulai panjatan dengan **Perisai Anti-Troll `4` detik (`vipShieldSec: 4`)** + bonus kapur cengkeraman.
- **Anti-Stall Giliran:** Kelelahan mulai di `60` detik (`turnFatigueStartSec`), batas keras `120` detik (`turnHardCapSec`) agar antrean terus bergerak adil.

## 3. Fisika Tiang Oli (`physics.ts`) & 4 Fase Lomba (`pacing.ts`)
- **Tinggi Puncak:** `15.0` meter. Kadar oli `0%–100%` (Kesat → Licin → Ekstrem).
- **4 Fase Lomba 17-an:** `warmup` (Pemanasan FYP) → `rivalry` (Duel Kubu) → `chaos` (Tiang Licin) → `final_push` (Poin Ganda & Penentuan Juara).
- **Penutupan Sesi:** Mendukung durasi LIVE terbatas, transisi `closing`, dan tirai penutupan (`apps/renderer-panjat/closing.ts`) + sinkronisasi `autoKillLiveStudio`.
