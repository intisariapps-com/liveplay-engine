# Rencana Kerja: Migrasi `flash-mission` (Misi Kilat) dari Drama V5 ke Micro-Challenge Warung Bakso

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline* & RCA)

### Latar Belakang Masalah
Saat ini **Misi Kilat** (`flash-mission`, sebelumnya bertuliskan *"Tap dan follow untuk pesta lampu!"*) masih berada di modul **Drama V5** (`games/warung-bakso/random-events.ts`), bukan di modul **Micro-Challenge** (`games/warung-bakso/challenges.ts`). Akibatnya:
1. **Salah kategori kontrol operator**: Misi Kilat ikut hidup/mati bersama sakelar `dramaEnabled` (Drama V5) alih-alih sakelar `microChallengesEnabled` dan jeda `microChallengeIntervalSec` (60–600 dtk).
2. **Tidak punya mekanik progres target nyata**: Di `random-events.ts:48-51`, satu kali `LIKE`/`FOLLOW`/`GIFT`/`COMMENT` langsung memangkas sisa waktu ke `1000ms` dan menganggap misi selesai, tanpa tampilan progres `progress / goal` di banner Micro-Challenge.
3. **Potensi pelanggaran FYP-Safe (`S28`)**: Teks lama `"Tap dan follow untuk pesta lampu!"` mengandung frasa eksplisit *"Tap dan follow"* (engagement-bait).
4. **Preseden arsitektur sudah ada**: Sebelumnya `sultan-rivalry` sudah berhasil dimigrasikan dari `random-events.ts` ke `challenges.ts` (`challenge-sultan`) sesuai `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md` — termasuk pensiun otomatis seed lama `DRAMA_EVENT/sultan_rivalry_*` di SQLite tanpa menyentuh entri kustom operator.

### Rekam Jejak Pekerjaan Terakhir
- Commit terakhir pada branch `dev`: `9dbf5de` (tersinkron dengan `origin/dev`, `779/779` unit test lulus, dual-game `audit:interactions` lulus).
- Seluruh 6 kontradiksi logika audit `d7bfb5a` telah tuntas diselesaikan.

---

## 2. User Review Required

> [!IMPORTANT]
> **Keputusan Desain untuk Disetujui:**
> 1. **Penyelarasan Teks FYP-Safe (`S28`)**: Teks lama `"Tap dan follow untuk pesta lampu!"` akan diganti menjadi teks netral tanpa engagement-bait eksplisit: *"Misi kilat 30 detik! Ramaikan warung lewat obrolan atau dukungan untuk nyalakan pesta lampu!"* (tetap menerima `LIKE`, `FOLLOW`, `GIFT`, `COMMENT`, dan `ORDER`).
> 2. **Target Progres `goal = 3`**: Misi Kilat menjadi tantangan nyata dengan target `3` interaksi dalam `30` detik (tiap event `LIKE`/`FOLLOW`/`GIFT`/`COMMENT`/`ORDER` menambah `+1` progres) dan hadiah visual `effects.lamp` (`6s`) + `effects.party` (`6s`) + `effects.cheer` (`4s`).
> 3. **Tetap Mengikuti Kontrak SRS §4.1**: `challenges.ts` tetap mandiri dari `dramaEnabled`, diatur oleh `microChallengesEnabled` + `microChallengeIntervalSec`, dan aktif saat V5 aktif sesuai kontrak `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md`.

---

## 3. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (< 1.000) | Estimasi Dampak | Estimasi Akhir | Status |
|---|---:|---:|---:|---:|---|
| `games/warung-bakso/random-events.ts` | 59 | 941 | -5 | ~54 | Aman |
| `games/warung-bakso/challenges.ts` | 228 | 772 | +22 | ~250 | Aman |
| `games/warung-bakso/play.ts` | **994** | **6** | **+2** (-1 hapus drama, +3 hook challenge) | **~996** | Ketat (< 1.000) |
| `games/warung-bakso/dialogue-seed.ts` | 440 | 560 | +4 | ~444 | Aman |
| `games/warung-bakso/dialogue-store.ts` | 215 | 785 | +2 | ~217 | Aman |
| `apps/renderer-warung-bakso/random-events-visual.ts` | 53 | 947 | -5 | ~48 | Aman |
| `tests/challenges.test.ts` | 159 | 841 | +28 | ~187 | Aman |
| `tests/sanjung-v5.test.ts` | 337 | 663 | +10 | ~347 | Aman |

> [!WARNING]
> `games/warung-bakso/play.ts` saat ini berada di **994 baris** (sisa 6 baris). Perubahan di berkas ini dijaga ketat maksimal `+2` baris netto (`~996` baris) sehingga tetap mematuhi batas mutlak `< 1.000` baris. Fitur Warung Bakso berikutnya yang menyentuh `play.ts` wajib mendahulukan ekstraksi modul (`S31-08`).

---

## 4. Arsitektur & Diagram Alur (Peta Dampak 6 Lapisan)

```mermaid
flowchart TD
    subgraph L1["1. Drama V5 (random-events.ts)"]
        D1["Hapus 'flash-mission'<br/>Tersisa 3 drama naratif:<br/>chef-sleepy, treat-warung, broth-fortune"]
    end

    subgraph L2["2. Micro-Challenge (challenges.ts)"]
        C1["Tambah 'challenge-flash-mission'<br/>Urutan kandidat ke-7 (quiet/normal)<br/>goal = 3 · durasi = 30 dtk"]
        C2["Terima event:<br/>LIKE · FOLLOW · GIFT · COMMENT · ORDER<br/>(+1 progres per interaksi)"]
        C1 --> C2
    end

    subgraph L3["3. Engine & Payoff (play.ts)"]
        P1["Teruskan FOLLOW, GIFT, COMMENT non-order<br/>ke onChallenge()"]
        P2["Payoff menang challenge-flash-mission:<br/>effects.lamp (6s) + effects.party (6s) + effects.cheer (4s)"]
        C2 --> P1 --> P2
    end

    subgraph L4["4. SQLite S.A.N.J.U.N.G. (dialogue-seed.ts & dialogue-store.ts)"]
        S1["Pensiunkan seed lama:<br/>DRAMA_EVENT / flash_mission_* (enabled=0)<br/>Entri custom operator tetap utuh"]
        S2["Seed baru FYP-Safe:<br/>MICRO_CHALLENGE / flash_mission_{open,progress,won,expired}"]
    end

    subgraph L5["5. Renderer 3D (random-events-visual.ts)"]
        R1["Hapus prop torus statis 'mission' (sanjung-drama-3)<br/>Payoff memakai lampu & pesta panggung 3D bawaan"]
    end

    D1 -.-> S1
    C1 -.-> S2
    P2 -.-> R1
```

### Audit Dampak 6 Lapisan (`CHANGE-IMPACT-GATE`)
1. **Kontrak/Tipe**: `ChallengeKind` & `ChallengeEvent` di `games/warung-bakso/challenges.ts`, `DramaKind` di `games/warung-bakso/random-events.ts`. Tidak ada perubahan kontrak WS/API publik atau skema SQLite.
2. **Server & Persistensi**: `games/warung-bakso/dialogue-store.ts` menonaktifkan seed lama `DRAMA_EVENT/flash_mission_*` saat dibuka (idempoten, aman untuk DB operator lama).
3. **Klien/Transport**: Tidak berubah (`state.challenge` sudah membawa `ChallengeSnapshot` secara otomatis ke renderer & HUD).
4. **Konsumen UI Dashboard**: Tidak ada hardcode `flash-mission` di Dashboard; `<SanjungBankIo />` otomatis mengekspor sub-intent baru `MICRO_CHALLENGE/flash_mission_*` secara dinamis.
5. **Paritas Multi-Game**: Khusus Warung Bakso; tidak berdampak pada Panjat Pinang atau `GenericGameWorkspace`.
6. **Renderer 3D & Tes & Dokumen**: `apps/renderer-warung-bakso/random-events-visual.ts`, `tests/challenges.test.ts`, `tests/sanjung-v5.test.ts`, `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md`, dan `docs/STATUS.md`.

---

## 5. Rincian Perubahan yang Diusulkan (*Proposed Changes*)

### 5.1 Dokumentasi SRS (Auto-SRS sebelum Kode)
#### [MODIFY] `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md`
- Perbarui §3 (Drama Warung Acak): catat bahwa `flash-mission` telah dipensiunkan dari Drama V5 (tersisa 3 drama naratif: `chef-sleepy`, `treat-warung`, `broth-fortune`), prop 3D `mission` dihapus, dan baris seed lama `DRAMA_EVENT/flash_mission_*` dinonaktifkan saat store dibuka.
- Perbarui §4.1 (Tabel Micro-Challenge): tambahkan baris urutan ke-7 `challenge-flash-mission` lengkap dengan syarat buka (`roomBand` `quiet`/`normal`), target `3` interaksi (`LIKE`/`FOLLOW`/`GIFT`/`COMMENT`/`ORDER`), teks FYP-Safe, dan efek menang (`lamp` 6 dtk + `party` 6 dtk + `cheer` 4 dtk).

---

### 5.2 Migrasi Logika Game & Bank SQLite
#### [MODIFY] `games/warung-bakso/random-events.ts`
- Hapus `'flash-mission'` dari `dramaKinds`, `stories`, `success`, dan `needed`.

#### [MODIFY] `games/warung-bakso/challenges.ts`
- Tambahkan `'challenge-flash-mission'` ke `ChallengeKind`.
- Tambahkan `{kind: 'FOLLOW'; username: string}` dan `{kind: 'GIFT'; username: string}` ke `ChallengeEvent`.
- Tambahkan entri `specs['challenge-flash-mission']` (`label: 'MISI KILAT'`, `goal: 3`, kalimat FYP-Safe untuk `open`, `progress`, `win`, `expire`).
- Tambahkan kandidat `if (ctx.roomBand === 'quiet' || ctx.roomBand === 'normal') candidates.push('challenge-flash-mission')` pada urutan ke-7 di `pickKind()`.
- Tangani progres `+1` di `react()` saat `active.kind === 'challenge-flash-mission'` untuk event `LIKE`, `FOLLOW`, `GIFT`, `COMMENT`, atau `ORDER`.

#### [MODIFY] `games/warung-bakso/play.ts`
- Hapus cabang `if(drama.kind==='flash-mission') effects.lamp=Math.max(effects.lamp,3000)` pada blok drama (`-1` baris).
- Tambahkan efek menang di `speakChallenge`: `else if(wonKind==='challenge-flash-mission'){effects.lamp=Math.max(effects.lamp,6000);effects.party=Math.max(effects.party,6000);effects.cheer=Math.max(effects.cheer,4000)}` (`+1` baris).
- Perluas penerusan `COMMENT` non-order ke `onChallenge` agar aktif juga untuk `challenge-flash-mission` (`0` baris).
- Tambahkan `onChallenge({kind:'FOLLOW',username:e.user.username})` di `case 'FOLLOW'` (`+1` baris) dan `onChallenge({kind:'GIFT',username:e.user.username})` di `case 'GIFT'` (`+1` baris).

#### [MODIFY] `games/warung-bakso/dialogue-seed.ts` & `games/warung-bakso/dialogue-store.ts`
- Di `dialogue-seed.ts`: hapus baris `['flash-mission', ...]` dari daftar `DRAMA_EVENT`, tambahkan `['flash-mission', 'MISI KILAT']` pada daftar `MICRO_CHALLENGE` (otomatis menghasilkan sub-intent `flash-mission_open/progress/won/expired` yang cocok dengan `speechIntent()`).
- Di `dialogue-store.ts`: tambahkan query pensiun otomatis saat init DB:
  ```ts
  db.prepare("UPDATE dialogue_entries SET enabled=0 WHERE game_id=? AND source='seed' AND category='DRAMA_EVENT' AND sub_intent LIKE 'flash_mission_%' AND enabled=1").run(GAME_ID)
  ```

---

### 5.3 Pembersihan Prop 3D Renderer
#### [MODIFY] `apps/renderer-warung-bakso/random-events-visual.ts`
- Hapus mesh `mission` (`TorusGeometry`, `sanjung-drama-3`) dari `props`, `update()`, dan `step()`. Tersisa 3 prop 3D (`sleepy`, `treat`, `fortune`) sesuai 3 drama aktif.

---

## 6. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi SRS & Auto-Commit
- [ ] Perbarui `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md` (§3 Drama Warung Acak & §4.1 Tabel Micro-Challenge).
- [ ] Commit & push pembaruan SRS (`docs(srs): migrasikan spesifikasi flash-mission dari Drama V5 ke Micro-Challenge`).

### Fase 2: TDD Pre-Flight (Tulis Tes Terlebih Dahulu)
- [ ] Tambah tes `WB-CHALLENGE-FLASH-MISSION` di `tests/challenges.test.ts` (verifikasi pembukaan `challenge-flash-mission`, progres 3 interaksi `LIKE`/`FOLLOW`/`GIFT`/`COMMENT`, kemenangan, dan teks bebas frasa `"tap dan follow"`).
- [ ] Perbarui ekspektasi `dramaKinds` & `createRandomEventsVisual` di `tests/sanjung-v5.test.ts` (3 drama tersisa, pensiun seed SQLite `DRAMA_EVENT/flash_mission_*`, dan integrasi `play.ts` memicu efek `lamp` + `party` saat `challenge-flash-mission` menang).
- [ ] Jalankan tes target dan amati kegagalan (Red phase TDD).

### Fase 3: Implementasi Kode
- [ ] Hapus `flash-mission` dari `games/warung-bakso/random-events.ts`.
- [ ] Tambahkan `challenge-flash-mission` + event `FOLLOW`/`GIFT` di `games/warung-bakso/challenges.ts`.
- [ ] Migrasikan seed `flash-mission` ke `MICRO_CHALLENGE` di `games/warung-bakso/dialogue-seed.ts` dan tambahkan auto-retire seed lama di `games/warung-bakso/dialogue-store.ts`.
- [ ] Pasang hook `FOLLOW`, `GIFT`, `COMMENT`, dan payoff `lamp`+`party`+`cheer` di `games/warung-bakso/play.ts` (verifikasi total baris `< 1.000`).
- [ ] Hapus prop `mission` di `apps/renderer-warung-bakso/random-events-visual.ts`.

### Fase 4: Validasi & Pengujian Menyeluruh
- [ ] Verifikasi metrik baris seluruh berkas target (pastikan `play.ts < 1.000`).
- [ ] Jalankan `npm run check` (`tsc --noEmit`).
- [ ] Jalankan `npm run build` (`node scripts/build.mjs`).
- [ ] Jalankan seluruh unit test (`npm test`, termasuk `challenges.test.ts`, `sanjung-v5.test.ts`, `dialogue-multigame-io.test.ts`, `anti-static-gate.test.ts`).
- [ ] Jalankan `npm run audit:interactions -- warung-bakso` (validasi end-to-end 3D & FYP-Safe).

### Fase 5: Serah Terima, Commit & Push
- [ ] Perbarui `docs/STATUS.md` dengan hasil migrasi, bukti tes, dan langkah berikutnya.
- [ ] Perbarui artefak `walkthrough.md` dengan ringkasan perubahan dan hasil verifikasi.
- [ ] Commit ke branch aktif `dev`, push ke `origin/dev`, dan verifikasi `git rev-parse HEAD === git ls-remote origin refs/heads/dev`.
