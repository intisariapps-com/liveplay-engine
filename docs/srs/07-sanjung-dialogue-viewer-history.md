# SRS 07 · Bank Dialog S.A.N.J.U.N.G. V5/V6 & Profil Penonton Lokal (`S22`, `S23`, `S24`)

> **Warung Bakso `P24`:** Bank `BAKSO_FOLLOW_REQUIRED` dan `VIP_ACCESS_EXPLAIN` masing-masing memiliki 100 kalimat utuh unik aktif, seed aditif, dan dapat dikelola melalui antarmuka bank dinamis. Riwayat FOLLOW di profil bukan bukti status follow saat ini. Lihat [SRS order follow](warung-bakso/28-follow-gated-order-dan-prioritas.md).

> Bagian dari [Indeks Master SRS](../SRS.md) · Lihat juga [plan V5](../plans/warung-bakso-psikologi-interaksi-dan-database-komentar.md)

## `S22` · Bank Dialog S.A.N.J.U.N.G. V5 (`games/warung-bakso/dialogue-*.ts`)
- `dialogue-seed.ts` menyediakan seed terkurasi lintas kategori termasuk `EGO_SPARK`, `CROWN_COUP`, `SNIPING`, `RANDOM_EVENT`, `IDLE_FUN`, `SOFT_CTA`, `PANTUN`, dan `JOIN_RETURN`, lengkap dengan fragmen slot `A–D` bertag keserasian.
- `createDialogueStore(db)` membuat tabel `dialogue_entries` & `dialogue_fragments` dengan kunci `(game_id, id)`. Entri custom dibatasi bobot `1–100`, hasil substitusi maks `78` karakter (`reply` maks `68`), menolak HTML, karakter kontrol, serta frasa tekanan gift.
- `createDialogueEngine(store)` memilih kalimat dengan bobot, cooldown ulang, memori 50 ID / 20 fragmen dalam RAM, penalti sub-intent berulang, dan filter kata blokir (tes kontrak: 50 ucapan beruntun >= 90% unik).

## `S23` · Integrasi S.A.N.J.U.N.G. V5/V6 Opt-In
- `Preset` Warung Bakso menyediakan `v5Dialogue` (bawaan `false`), `dialogueStyle`, `dramaEnabled`, `joinEnabled`, `duetEnabled`, dan `dramaIntervalSec` (`60–600`, bawaan `70`), semuanya dapat diubah live via `POST /api/live`.
- Director mengatur pacing ruang (`quiet`/`normal`/`hype`), rasio hiburan:ajakan `3:1`, rem ajakan 90 detik saat `overload >= 0.5`, serta micro-challenge komentar gratis 30 detik (`challenges.ts`) dan 6 drama interaktif.
- `POST /api/dialogue` (loopback + `Bearer`) menyediakan `list`, `add`, `toggle`, `import` (maks `500` entri per impor dan body `512 KB`, memetakan `speaker` & `tone`, **impor sebagian**: entri valid langsung masuk sementara entri gagal dikembalikan dalam `rejected: [{id, reason}]`, serta opsi eksplisit `allowBanned: true` atas izin pengguna untuk melewati filter kata terlarang), `export`, dan `clear` (`Kosongkan Bank`). Dashboard meminta izin saat menemukan entri dengan alasan kata terlarang, lalu mengirim ulang hanya entri itu bila operator menyetujui. Penolakan lain tetap ditampilkan dan tidak dilewati oleh izin ini. `replaceSeed: true` secara opsional menonaktifkan seed bawaan hanya pada kategori yang memiliki setidaknya satu entri impor berhasil; baris seed tidak dihapus, kategori invalid/kosong tidak mengubah apa pun, dan seed kategori lain tetap aktif. Respons melaporkan jumlah `disabledSeeds`; tanpa opsi ini perilaku aditif tidak berubah. Batas body impor dipisahkan dari batas umum server `8 KB`; respons `413` ditampilkan sebagai pesan ukuran file.
- **UI/UX Tab `4. Dialog & Reaksi` & Prompt AI Dinamis Per Kategori (`TARGET`):**
  1. **Alur 3 Blok Atas → Bawah:** (1) Pengaturan Suasana (`v5Dialogue`, `dramaEnabled`, `joinEnabled`, `duetEnabled`, `Gaya koki`, jeda), (2) Pilih **Kategori** dulu (dengan kartu info momen & placeholder khusus kategori itu) → **Salin Prompt AI** dinamis & **Impor JSON** bersih (tombol file tanpa teks `Choose file` mentah, format teknis di `<details>`), (3) Daftar Kalimat berbadge `speaker` (`Koki`/`Tamu`) + `tone`, tombol aktif/nonaktif semua per kategori, tambah manual, dan utilitas Ekspor/Kosongkan Bank di bawah.
  2. **Prompt AI Dinamis (`buildAiDialoguePrompt`):** otomatis terkunci ke **1 kategori terpilih**, hanya mencantumkan **placeholder yang benar-benar dikirim runtime** untuk kategori tersebut, menyertakan **Gaya koki** aktif, batas `<= 68` karakter mentah (`warung-bakso`), dan jumlah kalimat pilihan (`15`/`30`/`50`).
  3. **Standar popup Dashboard:** konfirmasi tindakan memakai komponen bersama `apps/dashboard/components/dashboard-confirm-dialog.tsx`, bukan `window.alert/confirm/prompt`. Popup memakai tampilan Dashboard, judul/deskripsi yang terhubung aksesibel, fokus awal pada tombol aman, siklus fokus Tab, Escape/batal, dan aksi konfirmasi eksplisit. Bank dialog memakainya untuk izin kata terblokir dan pengosongan bank; entri lain sebaiknya menggunakan komponen yang sama.

## `S24` · Profil Penonton Lokal, Sapaan Kembali & Bukti Playback
- Saat `evalChat` aktif, `settings.db` mencatat `viewer_profiles`, `viewer_events`, dan `viewer_speech` dengan isolasi `(game_id, source, user_id)` (simulator tidak pernah bercampur dengan TikFinity), deduplikasi `(game_id, source, event_id)`, komentar maks 200 kar dengan penyamaran `@mention`, dan tanpa penghapusan otomatis berdasarkan umur.
- Penonton yang kembali pada sesi baru memicu kategori `JOIN_RETURN`; alat operator lokal tersedia via `node scripts/viewer-data.mjs {backup|list|show|delete|prune|export}`. `prune` adalah no-op; penghapusan profil/riwayat hanya terjadi lewat perintah `delete` eksplisit.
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
3. **Gate Validasi:** isolasi `(game_id, id)`, panjang hasil substitusi `<= 78` karakter (`reply <= 68`), bebas HTML, metadata lengkap (`speaker`, `tone`, `roomBand`, `weight`, `cooldownSec`, `source: 'seed'|'custom'`). Kata tekanan gift diblokir secara bawaan; operator dapat memberi izin eksplisit untuk entri impor yang terdeteksi.
4. **Status Paritas Multi-Game:** saat ini aktif penuh pada `warung-bakso`; migrasi mesin bersama ke `panjat-pinang` dijadwalkan pada fase berikutnya (saat ini `panjat-pinang` masih memakai array statis di `games/panjat-pinang/phrases.ts`).

---

## TODO Peningkatan Mendatang — `S28` Opsional LLM API Key untuk S.A.N.J.U.N.G. (Lintas-Game)
- [ ] **Mode Mesin Dialog Opsional di Dashboard (`S.A.N.J.U.N.G.`):**
  - `Database Lokal (Default · 0 ms)` — tanpa API key.
  - `Hybrid: LLM Spontan + Fallback DB` — LLM menjawab chat bebas (`other`), `GIFT_SULTAN`, `CROWN_COUP`, dan `IDLE` dengan timeout keras `1.800 ms` + otomatis jatuh ke Database jika lambat/`429`.
  - `LLM Auto-Refill Bank Harian` — LLM menyusun 20–40 kalimat segar secara berkala di background dari tren `chat-eval` lalu menyimpannya ke SQLite S.A.N.J.U.N.G.
- [ ] **Dukungan Provider API Key Gratis/OpenAI-Compatible:** Groq (tercepat), Google Gemini API, OpenRouter (`:free`), dan Custom Endpoint.
- [ ] **Keamanan & Guardrail FYP:** Simpan API Key di secret store lokal terenkripsi (serupa Azure TTS, dilarang masuk Git), batas budget RPM/menit, dan seluruh output LLM wajib lolos `isSafeDialogueText()` (`<= 78` karakter, bebas kata blokir) sebelum masuk TTS.
