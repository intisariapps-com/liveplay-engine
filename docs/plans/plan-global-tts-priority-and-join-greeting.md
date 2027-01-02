# Plan Artefak — Implementasi Standar Global Prioritas TTS, Sapaan Masuk (`JOIN`) & Anti-Pengulangan Lintas Game (`S32`)

> **Status:** Selesai & Terverifikasi (`775/775` unit test + dual-game `audit:interactions`)
> **Branch Kerja:** `dev` (sinkron `origin/dev` pada commit `4593194`)
> **Acuan SRS:** [SRS 14 — Standar Global Prioritas TTS & Sapaan Masuk (`S32`)](../srs/14-standar-prioritas-tts-dan-sapaan-lintas-game.md), [SRS 10](../srs/10-standar-game-baru-anti-static.md), [SRS 13 (`S31-02`)](../srs/13-perbandingan-dan-paritas-multi-game.md)

---

## 1. Konteks & Analisis Akar Masalah (*Contextual Baseline & RCA*)

### Baseline Terverifikasi
- **SRS 14 (`S32`)** telah diterbitkan dan disinkronkan di `4593194`, serta tombol cepat **`👋 Gabung` (`JOIN`)** sudah sejajar 1:1 di tab Simulator Warung Bakso dan Panjat Pinang (`e94a2c1`).
- Dari audit kode aktual dan log terminal LIVE/Simulator, teridentifikasi **4 akar masalah lintas game** yang membuat sapaan penonton masuk (`JOIN`) terasa monoton, lambat, atau sering terlewat:
  1. **1 Kalimat `WELCOME_BACK` Hardcode Tunggal (`apps/server/voice-rule-engine.ts:42`):** selalu menyiarkan `"Halo {username}, asyik banget ketemu lagi di sesi kali ini!"` untuk setiap penonton `visits >= 2` lintas semua game dan menimpa/menduplikasi bank SQLite `JOIN_RETURN`/`JOIN_RETURNING`.
  2. **Bug `joinCooldownSec` Tidak Diteruskan di Warung Bakso (`games/warung-bakso/play.ts:645`):** `director.canJoin(clock, Boolean(giftActive))` tidak mengirim `(activePreset.joinCooldownSec ?? 10) * 1000`, sehingga selalu jatuh ke `20.000 ms` keras dan mengabaikan angka dari Dashboard.
  3. **Default & Prioritas `JOIN` Tidak Seragam + Cooldown Hangus:**
     - Warung Bakso default `joinEnabled: false` dan mensyaratkan `v5Dialogue: true`, sedangkan Panjat Pinang `joinEnabled: true`.
     - Default `joinCooldownSec = 20` dtk (rentang `5–120` dtk) terlalu lambat untuk retensi 3–5 detik pertama TikTok LIVE maupun uji coba Simulator.
     - Di `apps/server/tts-panjat.ts:296`, `JOIN` hanya disintesis bila `jobs.length === 0 && !gift`; jika masuk bersamaan dengan ucapan P2/P3 (`MC_CLIMB` / `SOFT_CTA`), TTS `JOIN` batal dibuat padahal cooldown sudah hangus.
  4. **Scope Audio Memotong `JOIN`:** di `apps/renderer-panjat-pinang/tts.ts:255`, perubahan `sessionControl.phase` (mis. `idle → calling`) memanggil `stopAll()` yang memotong klip `JOIN` yang sedang dibacakan.
  5. **`GIFT_CALLOUT` Panjat Pinang Belum Lewat SQLite (`apps/server/tts-panjat.ts:267`):** satu-satunya ucapan utama Panjat Pinang yang masih langsung memakai `formatPanjatGiftCallout(...)` hardcode, belum terdaftar di bank SQLite S.A.N.J.U.N.G. (`games/panjat-pinang/dialogue-store.ts`).

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (`1.000`) | Estimasi Dampak | Status Kepatuhan |
| :--- | :---: | :---: | :--- | :--- |
| `apps/server/voice-rule-engine.ts` | `135` | `865` | `-3` baris (nonaktifkan/hapus hardcode tunggal `WELCOME_BACK` agar sapaan kembali 100% dari bank SQLite per-game) | Aman (`~132`) |
| `games/warung-bakso/play.ts` | `993` | `7` | **`+0` baris bersih** (edit in-place baris 645: teruskan `cooldownMs` ke `director.canJoin` tanpa menambah baris baru) | **Waspada — Aman (`993`, 0 tambah)** |
| `games/warung-bakso/preset.ts` | `94` | `906` | `+0` baris (ubah default `joinEnabled: true`, `joinCooldownSec: 10`, validasi rentang `3..60`) | Aman (`94`) |
| `games/warung-bakso/director.ts` | `67` | `933` | `+0` baris (ubah default `cooldownMs = 10000`) | Aman (`67`) |
| `games/panjat-pinang/preset.ts` | `253` | `747` | `+0` baris (ubah default `joinCooldownSec: 10`, validasi rentang `3..60`) | Aman (`253`) |
| `games/panjat-pinang/play-social.ts` | `232` | `768` | `+4` baris (anti-hangus cooldown bila `giftActive`/P0 sedang aktif) | Aman (`~236`) |
| `games/panjat-pinang/play.ts` | `961` | `39` | `+2` baris (fallback `joinCooldownSec ?? 10` & kirim flag `isP0Busy` ke `tryGreetJoin`) | Aman (`~963`) |
| `games/panjat-pinang/dialogue-store.ts` | `358` | `642` | `+15` baris (tambah kategori `GIFT_CALLOUT` + `12` seed awal FYP-Safe `{username}` `{gift}` lintas 3 gaya MC) | Aman (`~373`) |
| `apps/server/tts-panjat.ts` | `388` | `612` | `+8` baris (naikkan `JOIN_NEW`/`JOIN_RETURNING` ke prioritas `P1` mengalahkan `P2`/`P3` `SOFT_CTA`/`MC_CLIMB`, serta pindahkan `GIFT_CALLOUT` lewat `pickDbOr('GIFT_CALLOUT', ...)`) | Aman (`~396`) |
| `apps/dashboard/games/warung-bakso/sanjung-panel.tsx` | `85` | `915` | `+0` baris (rentang input `min="3" max="60"`, default `10`) | Aman (`85`) |
| `apps/dashboard/components/panjat-sanjung-panel.tsx` | `89` | `911` | `+0` baris (rentang input `min={3} max={60}`, default `10`) | Aman (`89`) |

> **Audit Radius Dampak (`CHANGE-IMPACT-GATE`):** `apps/server/index.ts` (`996` baris) **tidak disentuh sama sekali**. Seluruh kontrak WebSocket, tabel SQLite, `/game`, dan pratinjau `9:16` tetap kompatibel mundur 100%.

---

## 3. Arsitektur & Diagram Alur Prioritas TTS (`S32`)

```mermaid
flowchart TD
  EV["Event Masuk: JOIN / COMMENT / GIFT / STATE"] --> CHK{"Apakah P0 aktif?<br/>(Gift Sultan / Juara / HADIR / break-qa)"}
  CHK -->|"Ya (P0 Menang)"| P0["Putar P0 segera<br/>(JOIN TIDAK hanguskan cooldown!)"]
  CHK -->|"Tidak"| JOIN{"Apakah event JOIN<br/>&amp; joinEnabled=true<br/>&amp; lewat cooldown (default 10d)?"}
  JOIN -->|"Ya (P1 Menang)"| P1["Ambil dari Bank SQLite Per-Game<br/>JOIN_NEW / JOIN_RETURNING (LRU &gt;=12 variasi)<br/>Mengalahkan P2 (narasi rutin) &amp; P3 (SOFT_CTA/filler)"]
  JOIN -->|"Tidak"| P23["Jalankan P2 (Narasi Gameplay)<br/>atau P3 (SOFT_CTA / Ambient)"]
```

---

## 4. Checklist Eksekusi Detail Bertingkat (*TODO*)

### Fase 1: Verifikasi Baseline & Sinkronisasi SRS
- [x] `docs/srs/14-standar-prioritas-tts-dan-sapaan-lintas-game.md` (`S32`) diterbitkan & ditautkan di `docs/SRS.md` (`4593194`).
- [ ] Pastikan `games/warung-bakso/dialogue-seed.ts` sudah memiliki variasi unik `JOIN` & `JOIN_RETURN` memadai (`>= 12` variasi unik masing-masing) — jika kurang, lengkapi sesuai SOP 5 Langkah S.A.N.J.U.N.G.

### Fase 2: TDD Pre-Flight (*Red First*)
- [ ] Buat / perluas unit test di `tests/global-tts-join-s32.test.ts` (dan sesuaikan ekspektasi default `10` dtk di `tests/panjat-join-greeting.test.ts`):
  - [ ] **S32-03 Zero Hardcode `WELCOME_BACK`:** `voice-rule-engine.ts` tidak lagi mengeluarkan kalimat hardcode tunggal `"Halo {username}, asyik banget ketemu lagi di sesi kali ini!"`.
  - [ ] **S32-02 Warung Bakso `joinCooldownSec`:** preset default `joinEnabled === true`, `joinCooldownSec === 10`, menerima rentang `3..60`, dan `play.ts` benar-benar menghormati `joinCooldownSec: 3` (tidak terkunci di `20` dtk!).
  - [ ] **S32-01 & S32-02 Panjat Pinang `P1` & Anti-Hangus:** default `joinCooldownSec === 10` (rentang `3..60`), `JOIN` saat `giftActive` tidak menghanguskan cooldown, dan di `tts-panjat.ts` sapaan `JOIN` menang atas `P2`/`P3` (`SOFT_CTA` / `MC_CLIMB`).
  - [ ] **S32-03 `GIFT_CALLOUT` Panjat Pinang SQLite:** `dialogue-store.ts` memiliki kategori `GIFT_CALLOUT` dengan `>= 12` variasi unik FYP-Safe lintas 3 gaya MC (`{username}`, `{gift}`) dan `tts-panjat.ts` memanggilnya via `pickDbOr('GIFT_CALLOUT', ...)` (serta otomatis muncul di `dialogue-multigame-io.test.ts`).
- [ ] Jalankan tes target dan amati kegagalan (*Red*) sebelum mengubah kode.

### Fase 3: Modifikasi Kode Lintas Game
- [ ] **`apps/server/voice-rule-engine.ts`:** nonaktifkan/hapus aturan hardcode tunggal `WELCOME_BACK` agar tidak menduplikasi bank SQLite per-game (jaga rule lain seperti `FIRST_GIFT` / `STREAK` tetap utuh).
- [ ] **Warung Bakso (`preset.ts`, `director.ts`, `play.ts`, `sanjung-panel.tsx`):**
  - [ ] Default `joinEnabled: true`, `joinCooldownSec: 10`, validasi `3..60` dtk.
  - [ ] Teruskan `(activePreset.joinCooldownSec ?? 10) * 1000` ke `director.canJoin(...)` di `play.ts:645` (tanpa menambah jumlah baris `play.ts` agar tetap `993 < 1.000`).
  - [ ] Perbarui input Dashboard `min="3" max="60"` default `10`.
- [ ] **Panjat Pinang (`preset.ts`, `play-social.ts`, `play.ts`, `tts-panjat.ts`, `panjat-sanjung-panel.tsx`):**
  - [ ] Default `joinCooldownSec: 10`, validasi `3..60` dtk, input Dashboard `min={3} max={60}`.
  - [ ] Anti-hangus cooldown di `play-social.ts` bila `P0` (Gift aktif / Win / Break) sedang berjalan.
  - [ ] Naikkan `JOIN_NEW`/`JOIN_RETURNING` ke prioritas **`P1`** di `tts-panjat.ts` (mengalahkan `P2`/`P3` seperti `SOFT_CTA` / `MC_CLIMB`, hanya mengalah ke `P0`: Gift, Win, Fail, Call).
  - [ ] **SOP 5 Langkah `GIFT_CALLOUT` Panjat Pinang (`dialogue-store.ts` + `tts-panjat.ts`):** daftarkan kategori `GIFT_CALLOUT` dengan `12` kalimat seed FYP-Safe (`{username}`, `{gift}`) lintas 3 gaya MC di `dialogue-store.ts`, lalu arahkan `tts-panjat.ts:267` ke `pickDbOr('GIFT_CALLOUT', {username: gift.username, gift: gift.giftName}, mcStyle, ...)` agar otomatis muncul di Dashboard & Salin Prompt AI.

### Fase 4: Validasi & Pengujian Menyeluruh
- [ ] Jalankan `npm run check` (`tsc --noEmit`) — wajib 0 error.
- [ ] Jalankan unit test terarah (`tests/global-tts-join-s32.test.ts`, `tests/panjat-join-greeting.test.ts`, `tests/sanjung-v5.test.ts`, `tests/auto-clean.test.ts`, `tests/dashboard-multigame.test.ts`) — wajib 100% *Green*.
- [ ] Jalankan `npm run build` — wajib lulus.
- [ ] Jalankan full suite `$env:NODE_OPTIONS='--use-system-ca'; npm test` — wajib 0 gagal, 0 skip.
- [ ] Jalankan `npm run audit:interactions -- --json` (kedua game) — wajib lulus 100% (`wbPageErrors=0`, `ppPageErrors=0`).

### Fase 5: Dokumentasi Akhir, Commit & Push
- [ ] Perbarui status `docs/srs/14-standar-prioritas-tts-dan-sapaan-lintas-game.md` (centang kriteria penerimaan yang lulus), `docs/STATUS.md`, dan status plan di `docs/plans/plan-global-tts-priority-and-join-greeting.md`.
- [ ] Jalankan `git diff --check`, commit ke branch `dev`, push ke `origin/dev`, dan verifikasi `git rev-parse HEAD === git ls-remote origin refs/heads/dev`.
