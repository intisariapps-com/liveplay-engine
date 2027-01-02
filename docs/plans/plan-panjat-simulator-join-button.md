# Plan Artefak — Penambahan Tombol `Gabung` (`JOIN`) di Tab Simulator Panjat Pinang

> **Status:** Selesai & Terverifikasi (`771/771` unit test + standar 6 komponen wajib tab Simulator di SRS 10)
> **Branch Kerja:** `dev` (sinkron `origin/dev` pada commit `893005e`)
> **Acuan SRS:** [SRS 13 — Perbandingan & Paritas Multi-Game (`S31-02`)](../srs/13-perbandingan-dan-paritas-multi-game.md), [SRS 08 Panjat Pinang](../srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md)

---

## 1. Konteks & Analisis Akar Masalah (*Contextual Baseline & RCA*)

### Baseline Terverifikasi
- Pada commit `2e269fc`, backend **Panjat Pinang 3D** sudah mendukung penuh **Mode Sapaan Penonton Masuk (`JOIN`)**:
  - Handler `JOIN` di `games/panjat-pinang/play-social.ts` (`joinEnabled: true` default ON, `joinCooldownSec: 20`).
  - Bank kalimat SQLite `JOIN_NEW` (`12` kalimat) & `JOIN_RETURNING` (`12` kalimat) di `games/panjat-pinang/dialogue-store.ts`.
  - Sintesis TTS prioritas rendah di `apps/server/tts-panjat.ts` dan sakelar **`Sambut penonton masuk (JOIN)`** di `apps/dashboard/components/panjat-sanjung-panel.tsx`.
  - `apps/dashboard/simulator.ts` sudah menyediakan `simulate('JOIN', name)` dan `resolveUnifiedCommand('/join')` di `apps/dashboard/components/gift-sequence.ts`.
- **Celah UI (Paritas Simulator):**
  - Pada tab **`6. Simulator & Pantau` Warung Bakso** (`apps/dashboard/games/warung-bakso/workspace.tsx:27`), `chip-strip` aksi cepat sudah memiliki tombol **`Gabung`** (`simulate('JOIN', name)`).
  - Pada tab **`6. Simulator & Pantau` Panjat Pinang** (`apps/dashboard/games/panjat-pinang/workspace.tsx:210-219`), `chip-strip` baru berisi `HADIR`, `💬 PINANG`, `⬆️ NAIK`, `🛢️ LICIN`, `🧽 KAPUR`, `❤️ Like +100`, `➕ Follow`, `↗️ Share` — **belum ada tombol cepat `👋 Gabung`** sehingga operator harus mengetik `/join` secara manual untuk menguji sapaan penonton masuk di Mode Simulator.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (`1.000`) | Estimasi Dampak | Status Kepatuhan |
| :--- | :---: | :---: | :---: | :--- |
| `apps/dashboard/games/panjat-pinang/workspace.tsx` | `457` | `543` | `+1` baris (tambah tombol `👋 Gabung` pada `.chip-strip` memanggil `send([simulate('JOIN', name.trim())], autoRandom)`) | Aman (`458`) |
| `tests/dashboard-multigame.test.ts` | `289` | `711` | `+6` baris (unit test paritas tombol `Gabung` / `JOIN` pada Simulator Panjat Pinang) | Aman (`295`) |
| `docs/srs/13-perbandingan-dan-paritas-multi-game.md` | `~140` | `860` | `+2` baris (catat paritas tombol `Gabung` Simulator Panjat Pinang = Warung Bakso) | Aman |

> **Audit Radius Dampak (`CHANGE-IMPACT-GATE`):** Tidak menyentuh `apps/server/index.ts` (`996` baris), protokol WebSocket, SQLite, CSS, `/game`, maupun pratinjau `9:16`. Event `simulate('JOIN', name.trim())` langsung masuk melalui jalur `POST /api/simulate` → `play-social.ts` → `tts-panjat.ts` yang sudah teruji penuh.

---

## 3. Arsitektur & Diagram Alur

```mermaid
flowchart LR
  UI["Tab 6. Simulator &amp; Pantau<br/>(Panjat Pinang · .chip-strip)"] -->|"Klik tombol 👋 Gabung"| SIM["simulate('JOIN', name.trim())<br/>+ rotateViewer = autoRandom"]
  SIM -->|"POST /api/simulate"| SRV["apps/server/index.ts"]
  SRV -->|"dispatch(JOIN)"| PLAY["games/panjat-pinang/play-social.ts<br/>(cek joinEnabled &amp; joinCooldownSec)"]
  PLAY -->|"JOIN_NEW / JOIN_RETURNING"| DB["SQLite dialogue-store.ts<br/>(24 kalimat sapaan)"]
  DB -->|"Utterance"| TTS["apps/server/tts-panjat.ts<br/>(TTS prioritas rendah + broadcast)"]
```

---

## 4. Checklist Eksekusi Detail Bertingkat (*TODO*)

### Fase 1: Sinkronisasi SRS (`docs/srs/`)
- [ ] Perbarui `docs/srs/13-perbandingan-dan-paritas-multi-game.md` pada bagian `S31-02` untuk mencatat paritas tombol cepat **`Gabung` (`JOIN`)** di tab Simulator Panjat Pinang sejajar dengan Warung Bakso.
- [ ] Commit perubahan SRS (`docs(srs): ...`) sebelum menyentuh kode aplikasi.

### Fase 2: TDD Pre-Flight (*Red First*)
- [ ] Tambahkan unit test di `tests/dashboard-multigame.test.ts`:
  - [ ] Memastikan `apps/dashboard/games/panjat-pinang/workspace.tsx` menyediakan tombol cepat **`Gabung`** yang memicu `simulate('JOIN', ...)`.
- [ ] Jalankan `node --test tests/dashboard-multigame.test.ts` dan amati kegagalan (*Red*).

### Fase 3: Modifikasi Kode Dashboard
- [ ] **`apps/dashboard/games/panjat-pinang/workspace.tsx`:**
  - [ ] Tambahkan tombol `<button type="button" className="mini-chip" disabled={empty} onClick={() => void send([simulate('JOIN', name.trim())], autoRandom)}>👋 Gabung</button>` di dalam `.chip-strip` sejajar dengan `➕ Follow` dan `↗️ Share` (mengikuti perilaku `autoRandom` agar mudah menguji beberapa penonton baru & kembali secara beruntun).

### Fase 4: Validasi & Pengujian
- [ ] Jalankan `npm run check` (`tsc --noEmit`) — wajib 0 error.
- [ ] Jalankan `node --test tests/dashboard-multigame.test.ts tests/panjat-join-greeting.test.ts` — wajib lulus 100% (*Green*).
- [ ] Jalankan `npm run build` — wajib lulus.
- [ ] Jalankan full suite `$env:NODE_OPTIONS='--use-system-ca'; npm test` — wajib 0 gagal, 0 skip.

### Fase 5: Dokumentasi Akhir, Commit & Push
- [ ] Perbarui `docs/STATUS.md` dan ubah status plan di `docs/plans/plan-panjat-simulator-join-button.md` menjadi Selesai & Terverifikasi.
- [ ] Jalankan `git diff --check`, commit ke branch `dev`, push ke `origin/dev`, dan verifikasi `git rev-parse HEAD === git ls-remote origin refs/heads/dev`.
