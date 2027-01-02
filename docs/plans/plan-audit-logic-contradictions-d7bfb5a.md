# Implementation Plan — Perbaikan 6 Kontradiksi Logika Terkonfirmasi (`dev @ d7bfb5a`)

> **Status:** Selesai & Terverifikasi (`779/779` unit test + dual-game `audit:interactions`)
> **Branch Kerja:** `dev` (sinkron `origin/dev` pada commit `d7bfb5a`)
> **Acuan SRS:** [SRS 14 (`S32`)](../srs/14-standar-prioritas-tts-dan-sapaan-lintas-game.md), [SRS 08 Panjat Pinang](../srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md), [SRS 06 Modul 8 Warung Bakso](../srs/warung-bakso/06-payment-dine-dash.md)

---

## 1. Goal Description & Verifikasi Faktual Terhadap 8 Temuan Audit (`d7bfb5a`)

Audit kode langsung terhadap seluruh 8 poin pada `dev @ d7bfb5a` mengonfirmasi **6 bug logika nyata** yang akan diperbaiki dalam plan ini, serta memisahkan **2 poin yang bukan bug / sudah selesai** agar tidak terjadi regresi kontrak:

| # | Temuan Audit | Verifikasi Aktual (`d7bfb5a`) | Keputusan Plan |
| :-: | :--- | :---: | :--- |
| **1** | `joinCooldownSec` Warung Bakso tidak disalin di `setLiveRules` (`games/warung-bakso/play.ts:910–932`) | **CONFIRMED BUG** | **Fix:** tambahkan `joinCooldownSec` ke merge `activePreset` di `setLiveRules`. |
| **2** | `v5Dialogue: false` mengunci `joinEnabled: true` di default Warung Bakso (`play.ts:82, 645`) | **CONFIRMED BUG** | **Fix:** izinkan `JOIN` & `JOIN_RETURN` di `say()` (sama seperti pengecualian `PAY_HONEST`) dan lepas `case 'JOIN'` dari syarat `v5Dialogue` agar `joinEnabled: true` langsung aktif di preset bawaan tanpa merusak tes V5. |
| **3** | Klip `JOIN` Panjat Pinang terpotong saat transisi `sessionControl.phase` + label `5–120` (`apps/renderer-panjat-pinang/tts.ts:255–257`, `panjat-sanjung-panel.tsx:66`) | **CONFIRMED BUG** | **Fix:** beri tag `category` pada `PanjatTtsClip` agar transisi reguler (`idle ↔ calling`) tidak membatalkan klip `JOIN_NEW`/`JOIN_RETURNING` yang sedang diputar (hanya batal saat pause/closed/reset/`break-*`), dan ubah label teks ke `(detik, 3–60)`. |
| **4** | Aturan `COMEBACK` mati total karena `recordEvent()` menimpa `last_seen` sebelum `evaluate()` (`apps/server/index.ts:235–240`) | **CONFIRMED BUG** | **Fix:** baca `prevLastSeen` dari `viewerStore.find(...)` *sebelum* `viewerBridge.recordEvent(...)` agar `daysSinceLastVisit` mencerminkan kunjungan sebelumnya. |
| **5** | Double-counting `evalStore.recordSpeech()` untuk Panjat Pinang (`apps/server/index.ts:544` & `566–568`) | **CONFIRMED BUG** | **Fix:** hapus panggilan duplikat baris `566–568` dan gunakan `clipCategory` di satu titik pencatatan baris `544` (sekaligus mengurangi ukuran `index.ts`). |
| **6** | Dua timer durasi Panjat Pinang tidak sinkron saat `liveCycle` ubah `sessionDurationSec` (`games/panjat-pinang/play.ts:719–724`) | **CONFIRMED BUG** | **Fix:** saat `sessionDurationSec > 0`, selaraskan `sessionCfg = buildSessionConfig(Math.max(4, Math.round(sessionDurationSec / 60)))` agar kurva 4 fase & oli mengikuti durasi ronde `liveCycle`. |
| **7** | Modul 8 Warung Bakso: `KELUAR` saat `EATING` belum bayar memicu `DINE_AND_DASH` (`play.ts:672–678`) | **BY DESIGN (Sesuai SRS Modul 8)** | **Dipertahankan:** `payment-policy.ts:47` (`formatMod8Reminder`) & unit test `WB-MOD8-DASH` secara eksplisit menetapkan `KELUAR/KABUR` sebelum bayar = kabur. Tidak diubah kecuali pemilik eksplisit meminta perubahan kontrak SRS Modul 8. |
| **8** | Deduplikasi `packages/core/index.ts` & Transaksi Atomik `apps/server/daily-coins.ts` | **SUDAH SELESAI (`AUDIT-F02` & `AUDIT-F03`)** | **Verified OK:** `packages/core/index.ts:49–56` sudah memanggil `seen.add(key)` *setelah* `game.onEvent(input)`, dan `apps/server/daily-coins.ts:102–120` sudah membungkus `insertEvent` + `upsertLedger` dalam 1 transaksi `BEGIN ... COMMIT / ROLLBACK`. |

---

## 2. User Review Required

> [!IMPORTANT]
> **Konfirmasi Poin #7 (Modul 8 `KELUAR` vs `KABUR`):** Sesuai SRS Modul 8 & tes `WB-MOD8-DASH`, `KELUAR` saat `EATING` belum bayar memang didesain memicu animasi kabur (*Dine & Dash*). Plan ini **tidak mengubah perilaku Modul 8 tersebut**. Bila Anda ingin memisahkan `KELUAR` (keluar sopan/netral) dari `KABUR` (dine-and-dash), mohon beri catatan sebelum menyetujui agar SRS Modul 8 ikut disesuaikan.

---

## 3. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (`1.000`) | Estimasi Dampak | Status Kepatuhan |
| :--- | :---: | :---: | :--- | :--- |
| `games/warung-bakso/play.ts` | `993` | `7` | `+1` baris (tambah `joinCooldownSec` di `setLiveRules`; edit in-place `say()` & `case 'JOIN'`) | **Aman (`994 < 1.000`)** |
| `apps/server/index.ts` | `996` | `4` | **`-2` baris bersih** (hapus duplikat `recordSpeech` `-3`, tambah baca `prevLastSeen` `+1`) | **Lebih Ramping (`994 < 1.000`)** |
| `apps/renderer-panjat-pinang/tts.ts` | `346` | `654` | `+8` baris (simpan `currentCategory` klip aktif & jangan `stopAll()` saat transisi `idle ↔ calling` bila sedang memutar `JOIN_NEW`/`JOIN_RETURNING`) | Aman (`~354`) |
| `apps/dashboard/components/panjat-sanjung-panel.tsx` | `89` | `911` | `+0` baris (ubah teks label `5–120` → `3–60`) | Aman (`89`) |
| `games/panjat-pinang/play.ts` | `962` | `38` | `+2` baris (sinkronisasi `buildSessionConfig` saat `sessionDurationSec > 0`) | Aman (`~964`) |
| `tests/global-tts-join-s32.test.ts` | `118` | `882` | `+55` baris (tes regresi TDD untuk ke-6 bug terkonfirmasi) | Aman (`~173`) |

---

## 4. Arsitektur & Diagram Alur Perbaikan

```mermaid
flowchart LR
  subgraph WB["Warung Bakso (play.ts)"]
    WB1["Dashboard live({joinCooldownSec: 4})"] --> WB2["setLiveRules -> activePreset.joinCooldownSec"]
    WB2 --> WB3["case 'JOIN' (bebas kunci v5Dialogue) -> director.canJoin(..., 4000)"]
    WB3 --> WB4["say('JOIN' / 'JOIN_RETURN') -> Bank SQLite"]
  end
  subgraph SRV["Server Core (apps/server/index.ts)"]
    S1["1. Baca prevLastSeen dari viewerStore"] --> S2["2. viewerBridge.recordEvent (tulis last_seen baru)"]
    S2 --> S3["3. voiceRuleEngine.evaluate(daysSinceLastVisit dari prevLastSeen) -> COMEBACK hidup!"]
    S4["emitTtsClip -> 1x evalStore.recordSpeech(..., clipCategory)"]
  end
  subgraph PP["Panjat Pinang (tts.ts &amp; play.ts)"]
    P1["Klip JOIN_NEW/JOIN_RETURNING aktif"] -->|"Transisi idle <-> calling"| P2["Tetap selesai diputar (tidak di-stopAll)"]
    P1 -->|"Pause / Closed / break-*"| P3["stopAll() normal"]
    P4["liveCycle sessionDurationSec > 0"] --> P5["Sinkronkan buildSessionConfig(durasiRonde)"]
  end
```

---

## 5. Proposed Changes

### Komponen 1 — Warung Bakso `JOIN` Live & Default (`games/warung-bakso/play.ts`)
#### [MODIFY] `games/warung-bakso/play.ts`
- Baris `82`: ubah `if((!activePreset.v5Dialogue&&category!=='PAY_HONEST') || !dialogueEngine)` menjadi `if((!activePreset.v5Dialogue&&category!=='PAY_HONEST'&&category!=='JOIN'&&category!=='JOIN_RETURN') || !dialogueEngine)`.
- Baris `645`: ubah `if(!activePreset.v5Dialogue || !activePreset.joinEnabled || ...)` menjadi `if(!activePreset.joinEnabled || !director.canJoin(clock,Boolean(giftActive),(activePreset.joinCooldownSec??10)*1000))`.
- Baris `928`: tambahkan `...(value.joinCooldownSec!==undefined?{joinCooldownSec:value.joinCooldownSec}:{}),` di `setLiveRules`.

### Komponen 2 — Panjat Pinang Scope `JOIN`, Label UI & Sinkronisasi Timer Durasi
#### [MODIFY] `apps/renderer-panjat-pinang/tts.ts`
- Tambahkan `category?: string` pada `PanjatTtsClip` dan simpan `currentClipCategory` saat klip neural mulai diputar.
- Pada `syncScope(snapshot, active)`: bila `scope !== next` hanya karena transisi non-darurat (`idle ↔ calling` pada `sessionId` yang sama, `active === true`, tidak `closed`, TTS/MC aktif) dan `currentClipCategory` adalah `JOIN_NEW` atau `JOIN_RETURNING`, perbarui `scope = next` tanpa memanggil `stopAll()`.
#### [MODIFY] `apps/dashboard/components/panjat-sanjung-panel.tsx`
- Baris `66`: ubah label `Jeda sapaan penonton masuk (detik, 5–120)` → `Jeda sapaan penonton masuk (detik, 3–60)`.
#### [MODIFY] `games/panjat-pinang/play.ts`
- Pada `setLiveRules` (baris `719–724`): bila `sessionDurationMs > 0`, hitung `const effectiveMin = Math.max(4, Math.round(sessionDurationMs / 60_000))` dan gunakan untuk `sessionCfg = buildSessionConfig(effectiveMin)` agar fase & kurva oli selaras dengan durasi ronde `liveCycle`.

### Komponen 3 — Server `COMEBACK` `last_seen` & Fix Double-Counting `recordSpeech`
#### [MODIFY] `apps/server/index.ts`
- Baris `234–241`: ambil `const prevLastSeen = uid ? viewerStore.find(entry.gameId, mode, uid)?.lastSeen : undefined` *sebelum* `viewerBridge.recordEvent(...)`, lalu hitung `daysSinceLastVisit` dari `prevLastSeen` (bila tersedia) sebelum memanggil `voiceRuleEngine.evaluate(...)`.
- Baris `540–569`: hitung `clipCategory` sekali sebelum `evalStore.recordSpeech(current.sessionId, entry.gameId, mode, clipCategory)` di baris `544`, dan hapus blok duplikat baris `566–568`.

---

## 6. Checklist Eksekusi Detail Bertingkat (*TODO*)

### Fase 1: Sinkronisasi SRS
- [ ] Perbarui catatan verifikasi di `docs/srs/14-standar-prioritas-tts-dan-sapaan-lintas-game.md` dan `docs/srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md` bila ada detail kontrak baru (sinkronisasi `sessionDurationSec` → `buildSessionConfig`).
- [ ] Commit perubahan SRS (`docs(srs): ...`) sebelum menyentuh kode aplikasi.

### Fase 2: TDD Pre-Flight (*Red First*)
- [ ] Tambahkan 6 tes regresi di `tests/global-tts-join-s32.test.ts`:
  - [ ] Warung Bakso `setLiveRules({joinCooldownSec: 4})` benar-benar memperbarui cooldown live di engine.
  - [ ] Warung Bakso default preset (`v5Dialogue: false, joinEnabled: true`) menerima `JOIN` dan mengeluarkan dialog SQLite `JOIN`/`JOIN_RETURN`.
  - [ ] Panjat Pinang `createPanjatClientTts`: klip `JOIN_NEW`/`JOIN_RETURNING` tidak dipotong saat `syncScope` berpindah `idle → calling`, tetapi tetap berhenti saat `pause`/`break-qa`.
  - [ ] Server `COMEBACK`: penonton dengan `last_seen` 5 hari lalu memicu `COMEBACK` saat event baru masuk (tidak tertimpa `0` hari).
  - [ ] Server `evalStore.recordSpeech`: 1 klip MC Panjat Pinang tercatat tepat **1 kali** (bukan 2 kali).
  - [ ] Panjat Pinang `setLiveRules({sessionDurationSec: 1800})` menyelaraskan `sessionCfg` (`30` menit) dengan durasi ronde.
- [ ] Jalankan tes target dan amati kegagalan (*Red*).

### Fase 3: Implementasi Kode
- [ ] Terapkan edit pada `games/warung-bakso/play.ts` (pastikan `< 1.000` baris).
- [ ] Terapkan edit pada `apps/renderer-panjat-pinang/tts.ts`, `apps/dashboard/components/panjat-sanjung-panel.tsx`, dan `games/panjat-pinang/play.ts`.
- [ ] Terapkan edit pada `apps/server/index.ts` (pastikan `< 1.000` baris).

### Fase 4: Verification Plan
- [ ] `npm run check` (`tsc --noEmit`) — wajib 0 error.
- [ ] `node --test tests/global-tts-join-s32.test.ts tests/panjat-join-greeting.test.ts tests/sanjung-v5.test.ts tests/panjat-renderer.test.ts` — wajib 100% *Green*.
- [ ] `npm run build` — wajib lulus.
- [ ] `$env:NODE_OPTIONS='--use-system-ca'; npm test` — wajib 0 gagal, 0 skip.
- [ ] `npm run audit:interactions -- --json` — wajib lulus kedua game.

### Fase 5: Dokumentasi Akhir, Commit & Push
- [ ] Perbarui `docs/STATUS.md`, status plan di `docs/plans/plan-audit-logic-contradictions-d7bfb5a.md`, dan buat `walkthrough.md` ringkas.
- [ ] Jalankan `git diff --check`, commit ke branch `dev`, push ke `origin/dev`, dan verifikasi `git rev-parse HEAD === git ls-remote origin refs/heads/dev`.
