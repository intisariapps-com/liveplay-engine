# Plan Perbaikan Prioritas Tinggi: Anti-Static Panjat Pinang (`PP-ANTISTATIC-V2`)

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline* & RCA)

### Sumber Bukti Nyata
Analisis langsung dari log LIVE TikTok nyata Panjat Pinang 3D (`02:13:54` – `02:31:01`, durasi ~17 menit) pada `Administrator Windows PowerShell.txt` yang terkena blokir **konten statis / berulang (*static/repetitive content*)** sekitar menit ke-15.

### Temuan Akar Masalah (*Root Cause Analysis*)
1. **Loop Visual Metronomik 27 Detik (`52× fail_splash`, `0× WIN_SUMMIT`):**
   - Pada 5 menit pertama (`02:13:54` – `02:19:15`, `antre 0`, `chat 0`), bot NPC memanjat sendirian hanya sampai `0.0m – 1.5m` lalu jatuh ke kolam lumpur dengan interval **hampir identik tiap 26–27 detik** (`11×` berturut-turut di 5 menit awal).
   - Kamera (`apps/renderer-panjat-pinang/camera.ts`) praktis terkunci bolak-balik di pangkal tiang yang sama (`0–1.5m` ↔ `FAIL_SPLASH`), dan saat penonton ramai chat di `02:22` (`20+` chat diterima), pemain manusia tetap gagal di `9.3m` sehingga tidak pernah ada momen klimaks `WIN_SUMMIT` (juara `0`).
2. **Audio TTS Monoton + `NIGHT_CONTEXT` Identik 7×:**
   - **31% dari seluruh audio (22/71 klip)** adalah `MC_FAIL` dengan pengulangan ID yang sama (`pp-fail-10` 4×, `pp-fail-07` 4×, `pp-fail-01` 3×).
   - `apps/server/voice-rule-engine.ts:42` hanya punya **1 kalimat hardcode** untuk `NIGHT_CONTEXT` (*"Halo tim begadang {username}! Mantap masih melek menemani siaran malam ini!"*) tanpa cooldown per-user — sehingga menembak **7 kali identik**, termasuk **4 kali ke akun yang sama (`rifdhan99`)** setiap 3 menit.
3. **AI Local Sidecar (`MC-QA`) Mati Total (`fetch failed` 3× → Circuit `OPEN`):**
   - Proses sidecar (`127.0.0.1:4981`) tidak berjalan saat LIVE (`02:16:54`, `02:19:54`, `02:22:54`), menyebabkan **0 jawaban AI** dan **0 konten hiburan saat sepi** selama 17 menit penuh karena belum ada fallback hiburan lokal SQLite saat sidecar offline.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (< 1.000) | Estimasi Dampak | Strategi Kepatuhan 1.000 Baris |
|---|---:|---:|---:|---|
| `games/panjat-pinang/play.ts` | **963** | **37** | -15 / +10 baris | **WAJIB MODULARISASI:** ekstrak seluruh logika variasi NPC & pacing anti-loop ke berkas baru `npc-pacing.ts` agar `play.ts` tetap `< 965` baris! |
| `games/panjat-pinang/npc-pacing.ts` *(BARU)* | 0 | 1.000 | +85 baris | Modul mandiri untuk profil variasi tinggi/durasi NPC anti-loop & bantu pacing chat aktif. |
| `games/panjat-pinang/dialogue-store.ts` | 372 | 628 | +30 baris | Tambah kategori `MC_ENTERTAIN_IDLE` (SOP 5 Langkah S.A.N.J.U.N.G., 8–10 seed pantun/trivia 17-an FYP-Safe). |
| `apps/renderer-panjat-pinang/camera.ts` | 121 | 879 | +15 baris | Tambah variasi 4 sudut `autoDirectorMode` (termasuk `summitHero` / *aerial sweep*) tiap 12 detik. |
| `apps/server/voice-rule-engine.ts` | 134 | 866 | +35 baris | Multi-variasi `NIGHT_CONTEXT` (LRU anti-repeat) + cooldown per-user (`15` menit / 1× per sesi). |
| `apps/server/mc-qa-orchestrator.ts` | 410 | 590 | +30 baris | Fallback hiburan lokal (`MC_ENTERTAIN_IDLE` / cache) otomatis saat sidecar `fetch failed` atau Circuit `OPEN`. |
| `packaging/stage.ts` | ~115 | ~885 | +1 baris | Daftarkan `games/panjat-pinang/npc-pacing.ts` ke allowlist packaging. |
| `docs/srs/panjat-pinang/` & `docs/srs/14-standar-prioritas-tts-dan-sapaan-join-global.md` | — | — | +15 baris | Sinkronisasi SRS per-game & global. |

---

## 3. Arsitektur & Diagram Alur Perbaikan (`PP-ANTISTATIC-V2`)

```mermaid
flowchart TD
  subgraph P1["Pilar 1: Pecah Loop 27 Detik & Variasi Kamera"]
    A["NPC Saat Sepi (antre = 0)"] --> B["npc-pacing.ts\nProfil acak anti-repeat:\n3.5m / 7.5m / 11.5m / Demo 13.8m"]
    B --> C["Variasi durasi & gaya panjat\n(bukan loop 27 dtk identik)"]
    D["Penonton Aktif Chat"] --> E["Pacing Oli & Boost Ramah\nMemungkinkan WIN_SUMMIT 15m"]
    C --> F["camera.ts\nRotasi 4 sudut tiap 12 dtk:\nclimberFollow / widePole / closeupHero / summitHero"]
  end

  subgraph P2["Pilar 2: VoiceRule NIGHT_CONTEXT Anti-Repeat"]
    G["Event WIB 23:00–04:00"] --> H{"Sudah disapa\ndalam 15 menit / sesi ini?"}
    H -- "Ya" --> I["Lewati (Anti-Spam Akun Sama)"]
    H -- "Belum" --> J["Pilih variasi LRU\n(8 template FYP-Safe)"]
  end

  subgraph P3["Pilar 3: MC-QA Offline Fallback (SOP S.A.N.J.U.N.G.)"]
    K["Siklus MC-QA (tiap 3 menit)"] --> L{"Sidecar 127.0.0.1:4981\nAktif?"}
    L -- "Ya" --> M["Kurasi Gemini WebAPI\n+ simpan ke Cache"]
    L -- "Gagal / OPEN" --> N["Fallback Lokal SQLite:\nAmbil 1 klip MC_ENTERTAIN_IDLE\n(Pantun / Trivia 17-an FYP-Safe)"]
  end
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi & Sinkronisasi SRS (Auto-SRS & Auto-Commit)
- [ ] Perbarui SRS Panjat Pinang (`docs/srs/panjat-pinang/`) untuk mendokumentasikan:
  - Profil variasi NPC anti-loop (`npc-pacing.ts`), keseimbangan pacing agar chat aktif dapat mencapai `WIN_SUMMIT`, dan rotasi 4 sudut `autoDirectorMode` (termasuk `summitHero`).
  - Kategori bank dialog SQLite baru `MC_ENTERTAIN_IDLE` (SOP 5 Langkah S.A.N.J.U.N.G.) sebagai fallback hiburan lokal saat AI Sidecar offline.
- [ ] Perbarui SRS Global (`docs/srs/14-standar-prioritas-tts-dan-sapaan-join-global.md` / dokumen VoiceRule terkait) untuk mencatat multi-variasi LRU & cooldown per-user pada `NIGHT_CONTEXT`.
- [ ] Commit perubahan SRS (`docs(srs): tambah standar anti-static panjat pinang v2, variasi night-context, dan fallback mc-qa lokal`) sebelum mengedit kode aplikasi.

### Fase 2: TDD Pre-Flight (Tulis Tes Gagal Terlebih Dahulu)
- [ ] Buat / perbarui unit test untuk Pilar 1 (`tests/panjat-antistatic-v2.test.ts` atau perluas `tests/panjat-renderer.test.ts`):
  - [ ] Verifikasi profil NPC anti-loop tidak menghasilkan ketinggian/durasi identik berulang (variasi target tinggi `>= 3` rentang berbeda termasuk `>= 7m` dan tidak jatuh tiap 27 detik seragam).
  - [ ] Verifikasi rotasi kamera `autoDirectorMode` mencakup 4 sudut termasuk `summitHero` dalam interval `<= 15` detik.
- [ ] Tambah unit test untuk Pilar 2 (`tests/voice-rule-engine.test.ts` / `tests/global-tts-join-s32.test.ts`):
  - [ ] Verifikasi `NIGHT_CONTEXT` menghasilkan minimal 2 kalimat berbeda pada 2 pengguna berbeda (tidak lagi 1 kalimat hardcode).
  - [ ] Verifikasi akun yang sama (`rifdhan99`) tidak menerima `NIGHT_CONTEXT` berulang dalam sesi/window 15 menit.
- [ ] Tambah unit test untuk Pilar 3 (`tests/mc-qa-orchestrator.test.ts` & `tests/dialogue-multigame-io.test.ts`):
  - [ ] Verifikasi kategori `MC_ENTERTAIN_IDLE` terdaftar di `dialogue-store.ts` Panjat Pinang (`>= 8` seed FYP-Safe, otomatis ikut ekspor/impor JSON & Prompt AI).
  - [ ] Verifikasi saat sidecar `fetch failed` / Circuit `OPEN` dan `entertainWhenQuiet = true`, `mc-qa-orchestrator` otomatis memicu callback fallback hiburan lokal alih-alih diam total.
- [ ] Jalankan tes baru untuk mengamati kegagalan (*Red*) sebelum implementasi kode.

### Fase 3: Modifikasi Kode (Modular & `< 1.000` Baris)
- [ ] **Pilar 1 — NPC Anti-Loop & Kamera:**
  - [ ] Buat `games/panjat-pinang/npc-pacing.ts` (`< 100` baris) untuk variasi profil target ketinggian & ritme NPC saat `antre === 0`, serta tuning respons chat aktif menuju `WIN_SUMMIT`.
  - [ ] Integrasikan `npc-pacing.ts` ke `games/panjat-pinang/play.ts` (jaga `play.ts < 970` baris!).
  - [ ] Daftarkan `games/panjat-pinang/npc-pacing.ts` di `packaging/stage.ts`.
  - [ ] Perbarui `apps/renderer-panjat-pinang/camera.ts` agar `autoDirectorMode` merotasi 4 sudut (`climberFollow`, `widePole`, `closeupHero`, `summitHero`) setiap `12` detik.
- [ ] **Pilar 2 — `NIGHT_CONTEXT` Multi-Variasi & Anti-Spam Per-User:**
  - [ ] Perbarui `apps/server/voice-rule-engine.ts` dengan array 8 variasi kalimat FYP-Safe untuk `NIGHT_CONTEXT` (pilihan anti-repeat) dan pelacakan cooldown per-user (`15` menit / reset saat sesi baru).
- [ ] **Pilar 3 — Fallback Hiburan Lokal `MC_ENTERTAIN_IDLE`:**
  - [ ] Tambahkan kategori `MC_ENTERTAIN_IDLE` (8–10 seed pantun 17-an, trivia seru, & sapaan ringan FYP-Safe) di `games/panjat-pinang/dialogue-store.ts` mengikuti SOP 5 Langkah S.A.N.J.U.N.G.
  - [ ] Hubungkan fallback lokal di `apps/server/mc-qa-orchestrator.ts` & `apps/server/index.ts` agar saat sidecar offline (`fetch failed` / `OPEN`), klip hiburan lokal tetap diputar lewat Azure/Edge TTS tanpa menyela P0.

### Fase 4: Validasi, Build & Audit Interaksi End-to-End
- [ ] Jalankan `npm run check` (`tsc --noEmit`) — pastikan `0` error.
- [ ] Jalankan `npm run build` (`node scripts/build.mjs`) — pastikan bundle Panjat Pinang & server bersih.
- [ ] Jalankan full test suite (`$env:NODE_OPTIONS='--use-system-ca'; npm test`) — pastikan 100% lulus termasuk `tests/packaging.test.ts`, `tests/dialogue-multigame-io.test.ts`, dan `tests/anti-static-gate.test.ts`.
- [ ] Jalankan `npm run audit:interactions -- panjat-pinang --json` — pastikan Anti-Static Gate lulus (`diffRatio > 0`, `pageErrors = 0`).

### Fase 5: Final Commit, Push & Serah Terima
- [ ] Perbarui `docs/STATUS.md` dengan bukti tes, metrik berkas, dan panduan UAT LIVE 15 menit berikutnya (termasuk pengingat menyalakan sidecar atau menguji fallback offline).
- [ ] Commit seluruh perubahan ke branch `dev`, push ke `origin/dev`, dan verifikasi `git rev-parse HEAD === git ls-remote origin refs/heads/dev`.
