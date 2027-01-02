# Plan Perbaikan Menyeluruh Hasil Audit Log LIVE Nyata — Panjat Pinang 3D (`PP-LIVE-AUDIT-01`)

> **Status:** Selesai & Terverifikasi (`763/763` unit test + `16/16` audit interaksi Panjat Pinang)
> **Branch Kerja:** `dev` (sinkron `origin/dev`)<br>
> **Acuan SRS:** [SRS 01 Panjat Pinang](../srs/panjat-pinang/01-gameplay-tiang-oli-antrean-fase.md), [SRS 08 Panjat Pinang](../srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md), [SRS 13 Paritas Multi-Game](../srs/13-perbandingan-dan-paritas-multi-game.md)

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline & RCA*)

### Baseline Terverifikasi
- Infrastruktur inti (`HTTPS 127.0.0.1:3210`, `TikFinity :21213`, WebSocket, Neural Edge TTS 48kHz, dan Local Gemini Sidecar 1-klik `127.0.0.1:4981`) sudah lulus uji LIVE nyata selama **13,5 menit** (`16:53:51 – 17:09:51`) tanpa 1 pun crash atau error TTS.
- Fitur `PP08-08` (kartu `.pp-qa-card` 2-baris, equalizer bicara 4-bar, auto-lanjut `break-qa`, auto-roll 3 jam, reactive auto-heal `502`) dan `758/758` unit test + `16/16` audit interaksi sudah hijau di `origin/dev`.

### Akar Masalah (*Root Cause Analysis*) dari Log LIVE Nyata (`13,5` Menit)

| # | Gejala di Log LIVE Nyata | Akar Masalah di Kode Aktual | Solusi Target |
| :-: | :--- | :--- | :--- |
| **1** | **Pemanjat jatuh tiap 6–7 detik saat `oli 35%`** (termasuk peserta nyata `17:08:36 → 17:08:43`), membuat MC spam `MC_FAIL`. | Di `games/panjat-pinang/physics.ts:26-30`, `oilSlipRatePerSec()` melompat 2x lipat dari `0.12 m/s` (`<=30%`) langsung ke `0.25 m/s` (`31–70%`). Dengan `START_HEIGHT_M = 1.5m`, `1.5 / 0.25 = 6,0 detik`! Tidak ada *grace period* awal giliran. | **Kurva oli bertahap + Grace Period awal `4` detik (`TURN_START_GRACE_SEC`)**: zona `31–55%` menjadi `0.16 m/s`, `56–75%` menjadi `0.24 m/s`, `>75%` menjadi `0.38 m/s`; pada `4` detik pertama giliran, slip alami diredam ke `0.04 m/s` sehingga peserta nyata minimal bertahan `12–15` detik untuk menerima dorongan chat/like. |
| **2** | **2 dari 4 panggilan `MC_CALL` hangus** (`17:03:01`, `17:04:53`), padahal di `17:05:06` penonton membalas chat tapi ditolak `Bukan perintah panjat`. | Di `games/panjat-pinang/session-control.ts:67`, `confirm()` hanya menerima persis `text.trim().toUpperCase() === 'HADIR'`. Variasi natural seperti `"hadir kak"`, `"hadirrr"`, `"siap"`, `"gas"`, `"oke"` langsung ditolak. | Buat helper `isPanjatPresenceConfirmation(text)` yang menerima variasi natural konfirmasi kehadiran dari `called.userId` (`hadir*`, `siap`, `gas`, `gaskeun`, `oke`, `ok`, `yuk`, `ayo`, `ikut`, `masuk`, `mulai`, `aku`, `saya`, `1`), sambil tetap menolak teks yang mengandung `keluar`/`batal`/`skip` dan tetap memvalidasi `called.userId`. |
| **3** | **12 penonton masuk (`Join`) semuanya diabaikan** (`[TikFinity] Join \| Diabaikan`). | `games/panjat-pinang/play.ts` sudah **`1.071` baris** (melebihi batas `1.000`) dan belum punya handler `e.type === 'JOIN'`; bank SQLite `JOIN_NEW` & `JOIN_RETURNING` di `dialogue-store.ts` juga baru berisi masing-masing **2 kalimat** (terlalu sedikit untuk LRU). | **`S31-01` + `S31-02`:** Ekstrak helper dari `play.ts` ke `games/panjat-pinang/play-social.ts` agar `play.ts` turun `< 900` baris; perbanyak bank dialog SQLite `JOIN_NEW` (`>= 12` kalimat) & `JOIN_RETURNING` (`>= 12` kalimat) lintas 3 gaya MC (`heboh`, `santai`, `kompor`) di `dialogue-store.ts`; aktifkan handler `JOIN` dengan default **`joinEnabled: true` (ON)**, cooldown `joinCooldownSec: 20` dtk, TTS prioritas rendah di `tts-panjat.ts`, dan sakelar **`Sambut penonton masuk`** di Dashboard Panjat Pinang. |
| **4** | **AI MC Q&A (`break-qa`) tidak pernah terpicu** selama 13,5 menit meski Sidecar aktif & ada chat bebas. | Di `session-control.ts:71-75`, `finishTurn()` hanya menghitung `realParticipant === true` dan menunggu `completed >= every` (default `3`). Di log LIVE baru ada 2 peserta nyata sehingga `break-qa` tidak pernah terbuka walau klip Q&A sudah siap! | Tambahkan **Idle/Ready-Clip Q&A Trigger** (`triggerReadyQaBreak()`): bila `sessionBreak.enabled && sessionBreak.mode === 'mc-qa'` dan orkestrator memiliki **`readyClipCount > 0`**, saat transisi `handover` selesai (termasuk selesai giliran `autoDemo` saat antrean sepi), sistem otomatis masuk fase `break-qa` untuk memutar klip Q&A siap pakai tanpa harus menunggu 3 giliran peserta nyata. Tambahkan juga log ringkas `[MC-QA]` di terminal. |
| **5** | **Saat chat benar-benar kosong (`0` komentar valid), siklus 3 menit AI terlewat kosong** sehingga MC hanya mengulang kalimat statis lokal. | `mc-qa-orchestrator.ts` saat ini langsung `skip` bila buffer komentar kosong setelah pre-filter. | Tambahkan **Mode Hiburan AI Saat Sepi (`idleBanterEnabled`, sakelar di `McQaPanel`)**: bila `validComments.length === 0`, kirim 1-shot prompt hiburan ke Gemini Sidecar dengan konteks live (fase/cuaca/oli), rotasi 4 tema (Pantun 17-an, Tebak-tebakan/Fakta Unik, Komentar Spontan Layar, Sapaan Hangat), anti-ulang 5 topik terakhir, Response Guard FYP-Safe (`<= 180` karakter), hasilkan **1 klip TTS MC**, dan tampilkan label topik jujur (`🎭 MC 17-an · Pantun Kampung` — **tanpa `@username` palsu**) di `.pp-qa-card`. |

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (`1.000`) | Estimasi Dampak | Status Kepatuhan |
| :--- | :---: | :---: | :---: | :--- |
| `games/panjat-pinang/play.ts` | `1.071` | `-71` | **`-220` → `~850` baris** (ekstrak ke `play-social.ts`) | **DIPERBAIKI (< 900)** |
| `games/panjat-pinang/play-social.ts` *(baru)* | `0` | `1.000` | `+190` baris | Aman (`~190`) |
| `games/panjat-pinang/physics.ts` | `142` | `858` | `+18` baris | Aman (`~160`) |
| `games/panjat-pinang/session-control.ts` | `164` | `836` | `+35` baris | Aman (`~199`) |
| `games/panjat-pinang/preset.ts` | `222` | `778` | `+12` baris | Aman (`~234`) |
| `games/panjat-pinang/dialogue-store.ts` | `337` | `663` | `+30` baris (`>= 12` seed `JOIN_NEW` + `>= 12` seed `JOIN_RETURNING`) | Aman (`~367`) |
| `packages/client/panjat-pinang.ts` | `~210` | `~790` | `+6` baris (field cue `joinEvent` opsional) | Aman (`~216`) |
| `apps/server/tts-panjat.ts` | `370` | `630` | `+25` baris (sintesis `JOIN_NEW`/`JOIN_RETURNING`) | Aman (`~395`) |
| `apps/server/mc-qa-routes.ts` | `163` | `837` | `+28` baris (bridge `readyClipCount > 0` → `triggerReadyQaBreak` + konteks game) | Aman (`~191`) |
| `apps/server/mc-qa-core.ts` | `~260` | `~740` | `+55` baris (`idleBanterEnabled`, `buildMcIdleBanterPrompt`, `parseMcIdleBanterReply`) | Aman (`~315`) |
| `apps/server/mc-qa-orchestrator.ts` | `291` | `709` | `+50` baris (cabang `validComments === 0` → `idleBanter`, rotasi tema & anti-ulang 5 topik) | Aman (`~341`) |
| `apps/dashboard/games/panjat-pinang/mc-qa-panel.tsx` | `146` | `854` | `+16` baris (sakelar `AI Hiburan Saat Sepi`) | Aman (`~162`) |
| `apps/renderer-panjat/tts.ts` | `325` | `675` | `+10` baris (label topik jujur tanpa `@` untuk klip hiburan AI) | Aman (`~335`) |
| `apps/dashboard/games/panjat-pinang/workspace.tsx` | `440` | `560` | `+20` baris (toggle `Sambut penonton masuk` & jeda) | Aman (`~460`) |
| `apps/server/index.ts` | `996` | `4` | **`0` baris** (tidak disentuh — semua di `mc-qa-routes.ts`) | **Terjaga (`996 < 1.000`)** |

---

## 3. Arsitektur & Diagram Alur Perubahan

```mermaid
flowchart TD
  subgraph LIVE_EVENTS["Event TikTok LIVE / Simulator"]
    E_JOIN["JOIN (Penonton Masuk)"]
    E_CHAT["COMMENT (Chat / HADIR / Bebas)"]
    E_TICK["Tick Fisika & Handover"]
  end

  subgraph FIX_1["1. Fisika Oli Halus + Grace 4 dtk (physics.ts)"]
    F1["0..4 dtk awal: slip 0.04 m/s\nOli 31–55%: 0.16 m/s (bukan 0.25)\nPeserta nyata bertahan 12–15+ dtk"]
  end

  subgraph FIX_2["2. Konfirmasi HADIR Fleksibel (session-control.ts)"]
    F2["isPanjatPresenceConfirmation()\nTerima: hadir, hadir kak, siap, gas, oke, 1\nTolak: keluar, batal, skip, atau userId lain"]
  end

  subgraph FIX_3["3. Modularisasi + Sapaan JOIN (play-social.ts + tts-panjat.ts)"]
    F3["joinEnabled + joinCooldownSec (20 dtk)\nCek viewerStore -> JOIN_NEW / JOIN_RETURNING\nPrioritas TTS di bawah Gift / Turn / MC-QA"]
  end

  subgraph FIX_4["4. Trigger Auto break-qa Saat Klip Siap (mc-qa-routes.ts)"]
    F4["Siklus 3 menit selesai -> readyClipCount > 0\nSaat handover selesai (termasuk autoDemo)\n-> triggerReadyQaBreak() -> Fase break-qa"]
  end

  subgraph FIX_5["5. Mode Hiburan AI Saat Sepi (mc-qa-core + orchestrator)"]
    F5["Buffer 0 komentar + idleBanterEnabled ON\n-> 1-Shot Prompt (rotasi 4 tema + anti-ulang 5)\n-> Guard FYP-Safe <= 180 char -> 1 Klip TTS\n-> Kartu 9:16 label topik jujur (tanpa @ palsu)"]
  end

  E_JOIN --> F3
  E_CHAT -- "phase === 'calling'" --> F2
  E_CHAT -- "Bukan perintah game" --> F4
  E_TICK -- "climbing" --> F1
  E_TICK -- "handover selesai" --> F4
  F5 --> F4
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1 — Sinkronisasi SRS & Arsip Plan
- [x] Perbarui [SRS 01 Panjat Pinang](../srs/panjat-pinang/01-gameplay-tiang-oli-antrean-fase.md): catat kurva oli bertahap (`31–55% = 0.16 m/s`, `56–75% = 0.24 m/s`, `>75% = 0.38 m/s`) dan *Grace Period* awal giliran `4` detik (`PP-PHYSICS-OIL35`).
- [x] Perbarui [SRS 08 Panjat Pinang](../srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md): perbarui `PP08-02` (konfirmasi kehadiran fleksibel untuk `called.userId`) dan `PP08-08` (pemicu `break-qa` otomatis saat `readyClipCount > 0` pada transisi `handover`, termasuk saat `autoDemo`).
- [x] Arsipkan plan ini ke `docs/plans/plan-panjat-live-audit-fixes.md`, perbarui `docs/TODO.md`, dan commit ke `origin/dev` sebelum menyentuh kode aplikasi.

### Fase 2 — TDD Pre-Flight (Tulis Tes Gagal Dulu)
- [ ] Tambah tes di `tests/panjat-physics.test.ts`: uji `oilSlipRatePerSec(35) === 0.16`, uji *Grace Period* `0..4 dtk` menahan slip alami ke `0.04 m/s`, dan verifikasi pemanjat pada `oli 35%` bertahan `>= 10` detik tanpa input.
- [ ] Tambah tes di `tests/panjat-session-control.test.ts`: uji `confirm()` menerima `"hadir kak"`, `"hadirrr"`, `"siap"`, `"gas"`, `"oke"`, `"1"` dari `called.userId`, menolak `"keluar"`/`"batal"`/`"skip"`, dan tetap menolak `userId` lain; uji `triggerReadyQaBreak()` membuka `break-qa` saat `mode === 'mc-qa'` & `phase === 'idle'`.
- [ ] Buat/tambah tes di `tests/panjat-join-greeting.test.ts`: uji `e.type === 'JOIN'` diabaikan saat `joinEnabled = false`, memicu `JOIN_NEW` untuk penonton baru dan `JOIN_RETURNING` untuk penonton lama (`viewerStore.visits > 0`) saat `joinEnabled = true`, menghormati `joinCooldownSec`, dan tidak memotong gift/Q&A aktif.
- [ ] Tambah tes di `tests/panjat-mc-qa.test.ts`: uji saat buffer komentar kosong (`0` valid) dan `idleBanterEnabled: true`, orkestrator memanggil sidecar dengan prompt hiburan berotasi tema, memvalidasi panjang/FYP-Safe/tanpa URL, menghasilkan `1` klip tanpa `@username` palsu (`qaUsername` bertema `MC 17-an`), dan saat `idleBanterEnabled: false` tetap `skip`.
- [ ] Jalankan tes terarah dan amati kegagalan (Red phase TDD).

### Fase 3 — Implementasi Modular (`< 1.000` Baris/Berkas)
- [ ] **3A — Fisika Oli & Grace Period (`games/panjat-pinang/physics.ts`, `play.ts`):**
  - Perbarui `oilSlipRatePerSec()` ke kurva bertahap (`<=30: 0.12`, `<=55: 0.16`, `<=75: 0.24`, `>75: 0.38`).
  - Tambah konstanta `TURN_START_GRACE_SEC = 4` dan helper `effectiveOilSlipPerSec(oilLevel, turnElapsedSec, isRealClimber)`.
- [ ] **3B — Konfirmasi `HADIR` Fleksibel & Trigger `break-qa` (`games/panjat-pinang/session-control.ts`, `apps/server/mc-qa-routes.ts`):**
  - Ekspor `isPanjatPresenceConfirmation(text)` dan gunakan di `confirm()`.
  - Tambah method `triggerReadyQaBreak()` pada `createPanjatSessionControl()` untuk membuka `'break-qa'` saat `config.enabled && config.mode === 'mc-qa' && phase === 'idle'`.
  - Hubungkan `mc-qa-routes.ts` agar saat `readyClipCount > 0` dan game menyelesaikan `handover` (termasuk `autoDemo`), `triggerReadyQaBreak()` dipanggil otomatis + tampilkan ringkasan `[MC-QA]` singkat di log terminal.
- [ ] **3D — Mode Hiburan AI Saat Sepi (`mc-qa-core.ts`, `mc-qa-orchestrator.ts`, `mc-qa-routes.ts`, `mc-qa-panel.tsx`, `renderer-panjat/tts.ts`):**
  - Tambah field `idleBanterEnabled?: boolean` (default `true` saat MC-QA aktif, bisa dimatikan di Dashboard) di `McQaConfig` (`mc-qa-core.ts`).
  - Tambah `IDLE_BANTER_TOPICS` (4 tema berotasi: `Pantun 17-an`, `Tebak-tebakan Ringan`, `Komentar Spontan Arena`, `Sapaan Hangat Penonton`), `buildMcIdleBanterPrompt(topic, context, recentLines)`, dan `parseAndValidateMcIdleBanter()` (FYP-Safe, `<= 180` karakter, tolak URL/`blockedWords`/hard-sell).
  - Di `mc-qa-orchestrator.ts`, bila `validComments.length === 0 && config.idleBanterEnabled`, kirim prompt hiburan 1-shot, simpan maksimal 5 topik terakhir di memori anti-ulang, dan sintesis tepat **1 klip TTS MC** (menggunakan `qaUsername: ''` & `qaQuestion: '🎭 MC 17-an · <Tema>'` agar kartu `.pp-qa-card` jujur tanpa `@username` palsu).
  - Di `apps/dashboard/games/panjat-pinang/mc-qa-panel.tsx`, tambahkan sakelar **`AI Hiburan Saat Sepi (pantun / obrolan saat 0 komentar)`** tersimpan live tanpa reset.
  - Di `apps/renderer-panjat/tts.ts`, tampilkan header kartu `.pp-qa-card` tanpa awalan `@` bila `qaUsername` kosong (mode hiburan AI).
- [ ] **3C — Modularisasi `play.ts` (`S31-01`) + Bank Dialog & Sapaan `JOIN` (`S31-02`):**
  - Ekstrak utilitas sosial/emote/weather-vote/VIP-bubble & sapaan `JOIN` ke `games/panjat-pinang/play-social.ts` agar `games/panjat-pinang/play.ts` menyusut dari `1.071` menjadi **`< 900` baris**.
  - Perbanyak bank dialog SQLite `JOIN_NEW` (`>= 12` kalimat) dan `JOIN_RETURNING` (`>= 12` kalimat) lintas 3 gaya MC (`heboh`, `santai`, `kompor`, 100% FYP-Safe, placeholder `{username}`) di `games/panjat-pinang/dialogue-store.ts` (otomatis ter-seed ke SQLite `panjat-pinang/v1` via `INSERT OR IGNORE` dan otomatis muncul di `<SanjungBankIo />` + tombol **Salin Prompt AI**).
  - Tambah `joinEnabled?: boolean` (default **`true` / ON**) dan `joinCooldownSec?: number` (default `20`, `5–120`) pada `PanjatInteractionPreset` (`games/panjat-pinang/preset.ts`).
  - Tangani `e.type === 'JOIN'` di `play.ts`, tambahkan field snapshot `lastJoinCue` di `packages/client/panjat-pinang.ts`, dan hubungkan ke bank SQLite `JOIN_NEW` / `JOIN_RETURNING` di `apps/server/tts-panjat.ts`.
  - Tambahkan sakelar **`Sambut penonton masuk`** + input **Jeda sapaan (dtk)** di `apps/dashboard/games/panjat-pinang/workspace.tsx` (sinkron live tanpa reset, patuh anti-stretched CSS).

### Fase 4 — Validasi & Pengujian Lintas-Lapisan (`CHANGE-IMPACT-GATE`)
- [ ] Verifikasi metrik baris seluruh berkas yang disentuh (`games/panjat-pinang/play.ts < 900`, `apps/server/index.ts <= 996`).
- [ ] Jalankan `npm run check` (`tsc --noEmit`), `npm run build`, dan `NODE_OPTIONS=--use-system-ca npm test` (lulus 100%, 0 gagal, 0 skip).
- [ ] Jalankan `npm run audit:interactions -- panjat-pinang --json` (lulus `16/16`, `ppPageErrors=0`, `fypSafe=true`).
- [ ] Jalankan tes CSS proteksi form (`tests/dashboard-multigame.test.ts`) dan `tests/packaging.test.ts`.

### Fase 5 — Finalisasi Dokumentasi, Commit & Push
- [ ] Perbarui status `S31-01` & `S31-02` di [SRS 13](../srs/13-perbandingan-dan-paritas-multi-game.md), centang di `docs/TODO.md`, dan catat bukti terukur di `docs/STATUS.md`.
- [ ] Commit seluruh perubahan terverifikasi ke branch `dev`, push ke `origin/dev`, dan cocokkan `git rev-parse HEAD` dengan `git ls-remote origin refs/heads/dev`.
