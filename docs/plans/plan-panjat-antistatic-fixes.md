# Plan Terpadu: Anti-Static & Interaksi Responsif Panjat Pinang V2 (`PP-ANTISTATIC-V2`)

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline* & RCA)

### Sumber Bukti Nyata
Analisis langsung log LIVE TikTok nyata Panjat Pinang 3D (`02:13:54` – `02:31:01`, durasi ~17 menit) pada `Administrator Windows PowerShell.txt` (terkena blokir **konten statis / berulang** sekitar menit ke-15) serta audit kode aktual interaksi `LIKE`, `CALLING`, HUD, dan bank dialog SQLite Panjat Pinang.

### Temuan Akar Masalah (*Root Cause Analysis*)
1. **Loop Visual Metronomik 27 Detik (`52× fail_splash`, `0× WIN_SUMMIT`):**
   - Pada 5 menit pertama (`02:13:54` – `02:19:15`, `antre 0`, `chat 0`), bot NPC memanjat hanya sampai `0.0m – 1.5m` lalu jatuh ke lumpur tiap **26–27 detik secara seragam** (`11×` berturut-turut). Kamera terkunci di pangkal tiang, dan saat penonton ramai chat di `02:22` (`20+` chat), pemain tetap gagal di `9.3m` (`juara 0`).
2. **Audio TTS Monoton + `NIGHT_CONTEXT` Identik 7×:**
   - **31% audio (22/71 klip)** adalah `MC_FAIL`; `apps/server/voice-rule-engine.ts:42` hanya memiliki **1 kalimat hardcode** untuk `NIGHT_CONTEXT` tanpa cooldown per-user (menembak 7× identik, 4× ke akun sama `rifdhan99`).
3. **AI Local Sidecar (`MC-QA`) Mati Total (`fetch failed` 3× → Circuit `OPEN`):**
   - Saat sidecar `127.0.0.1:4981` tidak aktif, **0 konten hiburan** keluar karena belum ada fallback lokal SQLite (`MC_ENTERTAIN_IDLE`).
4. **Tap Layar (`LIKE`) Kurang Terasa & Tidak Ada *Self-Tap Boost* maupun *Multi-Helper Feed*:**
   - `like-fuel.ts` membatasi dorongan terlalu kecil (`+0.06m/5 tap`, cap `0.36m/dtk`), belum membedakan tap dari **pemilik avatar yang sedang memanjat (`e.user.id === climber.id`)**, dan `hud.ts` tidak menampilkan `likeFuelPulse` serta hanya punya 1 `banner` tunggal sehingga nama pendorong saling menimpa.
5. **Validasi Kehadiran (`CALLING`) Hanya Menerima Chat & Belum Ada Penjelasan Alur 15 Detik Awal:**
   - `session-control.ts` hanya menerima `COMMENT` (`HADIR`), mengabaikan **tap layar (`LIKE`)** dari peserta yang dipanggil.
   - Belum ada kategori dialog SQLite khusus penjelasan alur main di **15 detik pertama** sesi baru, sehingga penonton di log LIVE baru sadar perintah chat setelah menit ke-5.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (< 1.000) | Estimasi Dampak | Strategi Kepatuhan 1.000 Baris |
|---|---:|---:|---:|---|
| `games/panjat-pinang/play.ts` | **963** | **37** | -15 / +18 baris | **WAJIB MODULARISASI:** ekstrak `npc-pacing.ts` & `boost-feed.ts` agar `play.ts` tetap **`<= 970` baris**! |
| `games/panjat-pinang/npc-pacing.ts` *(BARU)* | 0 | 1.000 | +85 baris | Variasi profil NPC anti-loop (`3.5m / 7.5m / 11.5m / 13.8m`) & tuning pacing `WIN_SUMMIT`. |
| `games/panjat-pinang/boost-feed.ts` *(BARU)* | 0 | 1.000 | +70 baris | Ring-buffer 4 pil pendorong simultan (`boostFeed`) dengan *coalescing* tap per-user & TTL `3.5 dtk`. |
| `games/panjat-pinang/like-fuel.ts` | 45 | 955 | +25 baris | Pisahkan bucket *Self-Tap Boost* (`+0.15m/5 tap`, cap `0.75m/dtk`) vs *Supporter Tap* (`+0.08m/5 tap`, cap `0.48m/dtk`). |
| `games/panjat-pinang/session-control.ts` | 192 | 808 | +8 baris | Tambah `confirmByLike(userId)` untuk validasi kehadiran `CALLING` via tap layar (`LIKE`). |
| `games/panjat-pinang/dialogue-store.ts` | 372 | 628 | +45 baris | Tambah 2 kategori SQLite baru: `MC_ENTERTAIN_IDLE` (8–10 seed) & `MC_INTRO_RULES` (6–8 seed), plus perbarui seed `MC_CALL` menyebut *"ketik hadir atau tap layar"*. |
| `packages/client/panjat-pinang.ts` | 229 | 771 | +10 baris | Tambah tipe opsional `boostFeed?: PanjatBoostFeedItem[]` pada `PanjatState`. |
| `apps/renderer-panjat-pinang/camera.ts` | 121 | 879 | +12 baris | Rotasi 4 sudut `autoDirectorMode` (`climberFollow`, `widePole`, `closeupHero`, `summitHero`) tiap `12` detik. |
| `apps/renderer-panjat-pinang/hud.ts` | 419 | 581 | +38 baris | Render Feed Multi-Pendorong (`boostFeed`, maks 4 pil simultan) & teks banner `CALLING` (*"ketik HADIR atau TAP LAYAR"*). |
| `apps/renderer-panjat-pinang/style.css` | 187 | 813 | +28 baris | Styling pil ringan `.pp-boost-feed` (FYP-Safe, semi-transparan, tidak menutupi tiang). |
| `apps/server/voice-rule-engine.ts` | 134 | 866 | +35 baris | 8 variasi `NIGHT_CONTEXT` (anti-repeat) + cooldown per-user `15` menit / 1× per sesi. |
| `apps/server/mc-qa-orchestrator.ts` | 410 | 590 | +28 baris | Fallback otomatis ke `MC_ENTERTAIN_IDLE` / cache lokal saat sidecar `fetch failed` atau Circuit `OPEN`. |
| `packaging/stage.ts` | ~115 | ~885 | +2 baris | Daftarkan `games/panjat-pinang/npc-pacing.ts` & `games/panjat-pinang/boost-feed.ts`. |

---

## 3. Arsitektur & Diagram Alur Terpadu (`PP-ANTISTATIC-V2`)

```mermaid
flowchart TD
  subgraph P1["Pilar 1: Anti-Loop NPC & Kamera 4 Sudut"]
    A["NPC Sepi (antre = 0)"] --> B["npc-pacing.ts\nTarget tinggi bervariasi:\n3.5m / 7.5m / 11.5m / 13.8m"]
    B --> C["camera.ts\nRotasi 4 sudut tiap 12 dtk\n(termasuk summitHero)"]
  end

  subgraph P2["Pilar 2 & 3: Audio Anti-Repeat & MC-QA Offline Fallback"]
    D["VoiceRule NIGHT_CONTEXT\n(WIB 23:00–04:00)"] --> E["8 Variasi LRU +\nCooldown 15 mnt / akun"]
    F["MC-QA Siklus 3 Menit"] --> G{"Sidecar 4981\nAktif?"}
    G -- "Ya" --> H["Kurasi Gemini WebAPI"]
    G -- "Gagal / OPEN" --> I["Fallback SQLite:\nMC_ENTERTAIN_IDLE"]
  end

  subgraph P4["Pilar 4: Self-Tap Boost & Multi-Helper Feed"]
    J["Event LIKE / Chat NAIK / LICIN"] --> K{"Pengirim == Pemanjat Aktif?"}
    K -- "Ya (Self-Tap)" --> L["Boost 2x (+0.15m/5 tap)\nCap 0.75m/dtk"]
    K -- "Penonton Lain" --> M["Supporter Boost (+0.08m/5 tap)\n+ kikis oli ringan"]
    L --> N["boost-feed.ts\nTampilkan 3–4 pil nama simultan di HUD"]
    M --> N
  end

  subgraph P5["Pilar 5: CALLING Tap/Chat & Intro 15 Detik"]
    O["Sesi Mulai (0–15 dtk awal)"] --> P["Putar 1x MC_INTRO_RULES\n(SQLite, 6–8 variasi FYP-Safe)"]
    Q["Fase CALLING (15 dtk)"] --> R{"Ketik HADIR ATAU\nTap Layar (LIKE)?"}
    R -- "Ya (User Dipanggil)" --> S["Langsung COUNTDOWN 3 dtk\n-> Mulai Memanjat"]
  end
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi & Sinkronisasi SRS (Auto-SRS & Auto-Commit)
- [ ] Perbarui SRS Panjat Pinang (`docs/srs/panjat-pinang/`) untuk mendokumentasikan:
  - Pilar 1: `npc-pacing.ts` (anti-loop 27 detik + pacing ramah `WIN_SUMMIT`) & rotasi 4 sudut `camera.ts`.
  - Pilar 3 & 5: 2 kategori dialog SQLite baru (`MC_ENTERTAIN_IDLE` untuk fallback sidecar offline, `MC_INTRO_RULES` untuk penjelasan alur main di 15 detik pertama + berkala) serta pembaruan `MC_CALL` (*"ketik hadir atau tap layar"*).
  - Pilar 4: Self-Tap Boost (`+0.15m/5 tap`, cap `0.75m/dtk`), Supporter Tap (`+0.08m/5 tap`, cap `0.48m/dtk`), dan Feed Multi-Pendorong (`boostFeed`, maks 4 pil simultan).
  - Pilar 5: Validasi kehadiran `CALLING` menerima ketik `HADIR` **atau** tap layar (`LIKE`) dari peserta yang dipanggil.
- [ ] Perbarui SRS Global (`docs/srs/14-standar-prioritas-tts-dan-sapaan-join-global.md`) untuk multi-variasi & cooldown per-user `NIGHT_CONTEXT`.
- [ ] Commit perubahan SRS (`docs(srs): perbarui spesifikasi anti-static panjat pinang v2, self-tap boost, calling via tap, dan intro 15 detik`) sebelum menyentuh kode aplikasi.

### Fase 2: TDD Pre-Flight (Tulis Tes Gagal Terlebih Dahulu)
- [ ] **Tes Pilar 1 & 4 & 5 (`tests/panjat-antistatic-v2.test.ts`):**
  - [ ] Verifikasi `npc-pacing.ts` memvariasikan target tinggi NPC (`>= 3` rentang berbeda termasuk `>= 7m`) dan tidak jatuh identik tiap 27 detik.
  - [ ] Verifikasi rotasi kamera `camera.ts` menyertakan 4 sudut termasuk `summitHero` dalam interval `<= 15` detik.
  - [ ] Verifikasi *Self-Tap Boost* memberi dorongan lebih besar dari *Supporter Tap* saat `e.user.id === climber.id`.
  - [ ] Verifikasi `boost-feed.ts` menyimpan hingga 4 pendorong simultan, menggabungkan (*coalesce*) tap dari akun sama, dan kedaluwarsa setelah TTL.
  - [ ] Verifikasi `CALLING` langsung terkonfirmasi menjadi `COUNTDOWN` saat peserta yang dipanggil mengirim event `LIKE` (tap layar), sementara `LIKE` dari akun lain tidak memicu konfirmasi.
  - [ ] Verifikasi `MC_INTRO_RULES` otomatis terpicu 1× pada 15 detik pertama saat sesi baru berjalan.
- [ ] **Tes Pilar 2 (`tests/global-tts-join-s32.test.ts`):**
  - [ ] Verifikasi `NIGHT_CONTEXT` menghasilkan variasi berbeda antar penonton dan memblokir pengulangan ke akun yang sama dalam jendela 15 menit.
- [ ] **Tes Pilar 3 (`tests/mc-qa-orchestrator.test.ts` & `tests/dialogue-multigame-io.test.ts`):**
  - [ ] Verifikasi `MC_ENTERTAIN_IDLE` (`>= 8` seed) dan `MC_INTRO_RULES` (`>= 6` seed) terdaftar di SQLite Panjat Pinang, 100% FYP-Safe, dan otomatis ikut ekspor/impor JSON & Prompt AI.
  - [ ] Verifikasi saat sidecar `fetch failed` / `OPEN`, `mc-qa-orchestrator` memicu callback fallback hiburan lokal.
- [ ] Jalankan tes baru dan amati kegagalan (*Red*) sebelum implementasi.

### Fase 3: Modifikasi Kode (Modular & `< 1.000` Baris)
- [ ] Buat `games/panjat-pinang/npc-pacing.ts` dan `games/panjat-pinang/boost-feed.ts`, lalu daftarkan keduanya di `packaging/stage.ts`.
- [ ] Perbarui `games/panjat-pinang/like-fuel.ts` untuk *Self-Tap Boost* vs *Supporter Tap*.
- [ ] Perbarui `games/panjat-pinang/session-control.ts` dengan `confirmByLike(userId)`.
- [ ] Perbarui `games/panjat-pinang/dialogue-store.ts` dengan kategori `MC_ENTERTAIN_IDLE`, `MC_INTRO_RULES`, dan pembaruan seed `MC_CALL`.
- [ ] Integrasikan semua modul ke `games/panjat-pinang/play.ts` (jaga ketat **`< 975` baris**!) dan perbarui tipe `packages/client/panjat-pinang.ts`.
- [ ] Perbarui `apps/renderer-panjat-pinang/camera.ts` (4 sudut rotasi 12 dtk), `hud.ts` (render `.pp-boost-feed` 4 pil simultan + banner `CALLING` *"ketik HADIR atau TAP LAYAR"*), dan `style.css`.
- [ ] Perbarui `apps/server/voice-rule-engine.ts` (8 variasi `NIGHT_CONTEXT` + cooldown per-user 15 menit) dan `apps/server/mc-qa-orchestrator.ts` + `apps/server/index.ts` (fallback hiburan lokal saat sidecar offline).

### Fase 4: Validasi, Build & Audit Interaksi End-to-End
- [ ] Jalankan `npm run check` (`tsc --noEmit`) — pastikan `0` error.
- [ ] Jalankan `npm run build` (`node scripts/build.mjs`) — pastikan semua bundle terkompilasi bersih.
- [ ] Jalankan full test suite (`$env:NODE_OPTIONS='--use-system-ca'; npm test`) — pastikan 100% lulus termasuk `tests/packaging.test.ts`, `tests/dialogue-multigame-io.test.ts`, dan `tests/anti-static-gate.test.ts`.
- [ ] Jalankan `npm run audit:interactions -- panjat-pinang --json` — pastikan Anti-Static Gate lulus (`diffRatio > 0`, `pageErrors = 0`).

### Fase 5: Final Commit, Push & Serah Terima
- [ ] Perbarui `docs/STATUS.md` dengan bukti tes, metrik berkas, dan panduan UAT LIVE 15 menit berikutnya.
- [ ] Commit seluruh perubahan ke branch `dev`, push ke `origin/dev`, dan verifikasi `git rev-parse HEAD === git ls-remote origin refs/heads/dev`.
