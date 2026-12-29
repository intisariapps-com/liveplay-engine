# SRS 07 · Bank Dialog S.A.N.J.U.N.G. V5/V6 & Profil Penonton Lokal (`S22`, `S23`, `S24`)

> Bagian dari [Indeks Master SRS](../SRS.md) · Lihat juga [plan V5](../plans/warung-bakso-psikologi-interaksi-dan-database-komentar.md)

## `S22` · Bank Dialog S.A.N.J.U.N.G. V5 (`games/warung-bakso/dialogue-*.ts`)
- `dialogue-seed.ts` menyediakan seed terkurasi lintas kategori termasuk `EGO_SPARK`, `CROWN_COUP`, `SNIPING`, `RANDOM_EVENT`, `IDLE_FUN`, `SOFT_CTA`, `PANTUN`, dan `JOIN_RETURN`, lengkap dengan fragmen slot `A–D` bertag keserasian.
- `createDialogueStore(db)` membuat tabel `dialogue_entries` & `dialogue_fragments` dengan kunci `(game_id, id)`. Entri custom dibatasi bobot `1–100`, hasil substitusi maks `78` karakter (`reply` maks `68`), menolak HTML, karakter kontrol, serta frasa tekanan gift.
- `createDialogueEngine(store)` memilih kalimat dengan bobot, cooldown ulang, memori 50 ID / 20 fragmen dalam RAM, penalti sub-intent berulang, dan filter kata blokir (tes kontrak: 50 ucapan beruntun >= 90% unik).

## `S23` · Integrasi S.A.N.J.U.N.G. V5/V6 Opt-In
- `Preset` Warung Bakso menyediakan `v5Dialogue` (bawaan `false`), `dialogueStyle`, `dramaEnabled`, `joinEnabled`, `duetEnabled`, dan `dramaIntervalSec` (`60–600`, bawaan `70`), semuanya dapat diubah live via `POST /api/live`.
- Director mengatur pacing ruang (`quiet`/`normal`/`hype`), rasio hiburan:ajakan `3:1`, rem ajakan 90 detik saat `overload >= 0.5`, serta micro-challenge komentar gratis 30 detik (`challenges.ts`) dan 6 drama interaktif.
- `POST /api/dialogue` (loopback + `Bearer`) menyediakan `list`, `add`, `toggle`, `import` (maks 30 entri), dan `export`.

## `S24` · Profil Penonton Lokal, Sapaan Kembali & Bukti Playback
- Saat `evalChat` aktif, `settings.db` mencatat `viewer_profiles`, `viewer_events`, dan `viewer_speech` dengan isolasi `(game_id, source, user_id)` (simulator tidak pernah bercampur dengan TikFinity), deduplikasi `(game_id, source, event_id)`, komentar maks 200 kar dengan penyamaran `@mention`, dan retensi 90 hari.
- Penonton yang kembali pada sesi baru memicu kategori `JOIN_RETURN`; alat operator lokal tersedia via `node scripts/viewer-data.mjs {backup|list|show|delete|prune|export}`.
- **Bukti Tampil & Playback CTA (`SOFT_CTA`):** setiap ajakan memiliki `utteranceId` dan mencatat tahap `selected`, `shown`, `playback_started`, dan `playback_finished` (divalidasi sesi & layar aktif, mengabaikan preview/duplikat). Rasio Director 3:1 dihitung dari bukti pertama (`shown` atau `playback_started`).
- **Mitigasi Pacing LIVE:** like & sajian berbagi 1 jatah ucapan rutin per 12 dtk (diringkas sebagai `ROUTINE_SUMMARY`); teguran S08 memotong antrean rutin; kartu HUD `SOFT_CTA` tampil 8 dtk (batas total 20 dtk bila tertahan gift/teguran).
- `logs/speech-eval-warung-bakso.jsonl` & `logs/chat-eval-*.jsonl` dibatasi 5 MB dan diabaikan Git.

## `S27` · Ketetapan Logika Database S.A.N.J.U.N.G. Lintas-Game
1. **Wajib Masuk Database `dialogue_entries` (Per-`game_id`):**
   - **Sosial Universal:** `JOIN`, `JOIN_RETURN`, `LIKE`, `LIKE_STREAK`, `FOLLOW`, `SHARE`.
   - **Ekonomi & Gift 6-Tier:** `GIFT_SMALL` (`T1–T2`), `GIFT_MID` (`T3–T4`), `GIFT_SULTAN` (`T5–T6`), `CROWN_COUP`, `SNIPING`.
   - **Pacing & Pengisi Ruangan:** `IDLE_FUN`, `PANTUN`, `ROUTINE_SUMMARY`, `SOFT_CTA` (rasio 3:1).
   - **Aksi Gameplay Inti:** `ORDER_ACTIVE`, `ORDER_ONE`, `SERVE`, `SERVE_LOYAL` (dan padanan aksi inti game lain).
   - **Trigger Humor / Gimmick Chat (`CHAT_GIMMICK`):** dipisahkan via `subIntent` (mis. `ngutang` di `warung-bakso`, `licin`/`curang` di `panjat-pinang`).
   - **Drama Spontan:** `RANDOM_EVENT`.
2. **Tidak Masuk Database (Tetap di Kode):** aturan regex parser (`phrases.ts`), label status teknis HUD, serta rumus ekonomi/fisika.
3. **Gate Validasi Mutlak:** isolasi `(game_id, id)`, panjang hasil substitusi `<= 78` karakter (`reply <= 68`), bebas HTML/kata tekanan gift (`banned`), metadata lengkap (`speaker`, `tone`, `roomBand`, `weight`, `cooldownSec`, `source: 'seed'|'custom'`).
4. **Status Paritas Multi-Game:** saat ini aktif penuh pada `warung-bakso`; migrasi mesin bersama ke `panjat-pinang` dijadwalkan pada fase berikutnya (saat ini `panjat-pinang` masih memakai array statis di `games/panjat-pinang/phrases.ts`).
