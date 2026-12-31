# SRS 09 · Arsitektur & Skema Database SQLite Lokal (`settings.db`)

> **Warung Bakso `P24` / `WB-VIP-ENERGY`:**
> - Tabel `bakso_order_quota` menyimpan jumlah **order Bakso yang diterima** per `(game_id, source, session_id, user_id)` terpisah dari `viewer_session_quota.free_actions_used`. Event ditolak/duplikat tidak menambah kuota; sesi baru memulai kuota baru tanpa menghapus audit lintas sesi.
> - Tabel **`user_session_energy`** menyimpan saldo energi pribadi penonton per `(game_id, source, session_id, user_id)` (`likes`, `energy`, `vip_unlocks`, `updated_at`). Setiap sesi baru mulai dari `energy = 0`. Saat saldo mencapai `15` energi (`150 like` pribadi), saldo dipotong atomik dan penonton memperoleh akses meja VIP `30 detik`. Enam gift unggulan juga membuka/menambah akses VIP berdasarkan tier; durasi dan cap dijelaskan pada SRS Warung Bakso 07. Tangki Hype bersama Warung Bakso tidak lagi berjalan. Tombol Reset Kuota Sesi mengosongkan `viewer_session_quota`, `bakso_order_quota`, dan `user_session_energy` untuk game/sumber aktif, sementara `viewer_events` tetap menjadi audit. Status follow diambil dari snapshot event, bukan `viewer_profiles.follows` yang menghitung riwayat FOLLOW. Migrasi aditif dan tidak menghapus data operator. Lihat [SRS order follow](warung-bakso/28-follow-gated-order-dan-prioritas.md) dan [SRS VIP](warung-bakso/07-vip-meja-gift-one-coin.md).

> Bagian dari [Indeks Master SRS](../SRS.md) · **Mesin:** `node:sqlite` (`DatabaseSync` bawaan Node.js 24, tanpa ORM eksternal)  
> **Lokasi Berkas Produksi:** `<dataDir>/settings.db` (lokal-only, diabaikan oleh `.gitignore`, dilarang di-commit ke Git)

---

## 1. Gambaran Umum & Prinsip Arsitektur

LivePlay menggunakan satu basis data SQLite lokal (`settings.db`) dengan tabel yang terkelompok dalam **5 domain fungsional**:

```mermaid
erDiagram
  presets {
    TEXT game PK
    TEXT config
  }
  daily_coin_ledger {
    TEXT date_local PK
    TEXT source PK
    TEXT game_id PK
    INTEGER total_coins
    INTEGER verified_coins
    INTEGER gift_count
    INTEGER gift_events
    TEXT top_gift_name
    INTEGER top_gift_coins
    INTEGER updated_at
  }
  daily_coin_events {
    TEXT date_local PK
    TEXT source PK
    TEXT game_id PK
    TEXT event_id PK
    INTEGER recorded_at
  }
  eval_session_summary {
    TEXT session_id PK
    TEXT game_id
    TEXT mode
    INTEGER total_likes_room
    INTEGER total_likes_session
    INTEGER total_chats
    INTEGER joins
    INTEGER follows
    INTEGER gifts
    INTEGER tts_clips
    INTEGER anim_events
    REAL avg_active_sec
  }
  eval_speech_impact {
    INTEGER id PK
    TEXT session_id FK
    TEXT game_id
    TEXT category
    INTEGER emitted_at
    INTEGER likes_20s
    INTEGER chats_20s
    INTEGER follows_20s
  }
  dialogue_entries {
    TEXT game_id PK
    TEXT id PK
    TEXT category
    TEXT sub_intent
    TEXT cta_intent
    TEXT template
    INTEGER enabled
    TEXT source
    INTEGER allow_banned
  }
  dialogue_fragments {
    TEXT game_id PK
    TEXT id PK
    TEXT category
    TEXT slot
    TEXT text
    TEXT compat_tag
  }
  other_chat_keywords {
    INTEGER id PK
    TEXT game_id
    TEXT keyword
    TEXT bucket
    TEXT match_mode
    INTEGER enabled
  }
  viewer_profiles {
    TEXT game_id PK
    TEXT source PK
    TEXT user_id PK
    TEXT username
    INTEGER visits
    INTEGER orders
    INTEGER follows
    INTEGER gifts
    TEXT follow_status
    INTEGER follow_observed_at
  }
  bakso_scores {
    TEXT game_id PK
    TEXT source PK
    TEXT user_id PK
    TEXT username
    INTEGER points
    INTEGER served_orders
    INTEGER updated_at
  }
  eval_session_summary ||--o{ eval_speech_impact : "session_id"
  daily_coin_ledger ||--o{ daily_coin_events : "date_local, source, game_id"
```

### Prinsip Wajib Database LivePlay
1. **Isolasi Mutlak `tikfinity` vs `simulator`:** Seluruh tabel metrik, koin, evaluasi, dan penonton memiliki kolom `source` atau `mode` sehingga uji coba simulator tidak pernah mencemari angka LIVE nyata.
2. **Privasi & Anonimitas Ketat:** Tabel `daily_coin_*`, `eval_*`, `automatic_cta*`, serta seluruh log JSONL di `logs/` **100% bebas `user_id` dan `username` penonton**. Data identitas ringan hanya hidup lokal di `viewer_*` dan agregat leaderboard `bakso_scores` (tidak pernah diunggah/di-commit).
3. **Multi-Game Ready (`game_id`):** Semua tabel data bisnis memakai kunci `game_id` (`warung-bakso`, `panjat-pinang`, dan game ke-3+ mendatang).
4. **Migrasi Non-Destruktif (`CREATE TABLE IF NOT EXISTS`):** Seluruh modul menginisialisasi tabel & indeks secara idempoten saat startup, serta menjaga data kustom operator saat pembaruan seed.

---

## 2. Rincian Skema 13 Tabel SQLite

### Domain A — Konfigurasi & Preset (`apps/server/index.ts`)

| Tabel | Primary Key | Kolom | Kegunaan & Kunci Konvensi |
| :--- | :--- | :--- | :--- |
| **`presets`** | `game` | `game TEXT`, `config TEXT NOT NULL` | Menyimpan JSON konfigurasi per kunci: `<gameId>/v1` (preset gameplay), `<gameId>/audio-v1` (profil suara TTS 2-peran & volume), serta konfigurasi tunnel/linkMode. |

---

### Domain B — Koin Harian (`S26` · `apps/server/daily-coins.ts`)

- **Retensi:** `30` hari (auto-pruning berdasarkan `date_local` / `recorded_at`).
- **Sifat:** `100%` anonim, tahan Reset sesi, Switch Game, ganti ronde Siklus LIVE, dan restart server.

| Tabel | Primary Key | Kolom Utama | Kegunaan |
| :--- | :--- | :--- | :--- |
| **`daily_coin_ledger`** | `(date_local, source, game_id)` | `total_coins`, `verified_coins`, `gift_count`, `gift_events`, `top_gift_name`, `top_gift_coins`, `updated_at` | Akumulasi koin & gift harian berdasarkan tanggal lokal komputer (`YYYY-MM-DD`). Ditampilkan pada `.coin-banner-top` dan pil header Dashboard. |
| **`daily_coin_events`** | `(date_local, source, game_id, event_id)` | `recorded_at` | Deduplikasi `INSERT OR IGNORE` per `event_id` agar 1 gift tidak pernah terhitung ganda saat reconnect. |

---

### Domain C — Evaluasi Sesi & Dampak Konten (`apps/server/eval-store.ts`)

- **Retensi:** `30` hari (auto-pruning setiap 6 jam).
- **Sifat:** `100%` anonim (`userId` untuk hitung durasi aktif hanya disimpan sementara di RAM sesi).
- **Indeks:** `eval_summary_game_mode(game_id, mode, updated_at)` dan `eval_impact_session(session_id, category)`.

| Tabel | Primary Key | Kolom Utama | Kegunaan |
| :--- | :--- | :--- | :--- |
| **`eval_session_summary`** | `session_id` | `game_id`, `mode`, `started_at`, `updated_at`, `total_likes_room`, `total_likes_session`, `total_chats`, `accepted_chats`, `other_chats`, `joins`, `follows`, `shares`, `gifts`, `tts_clips`, `anim_events`, `avg_active_sec` | Ringkasan utuh per sesi LIVE. Memisahkan `total_likes_room` (monotonik `MAX()` resmi dari `totalLikeCount` TikFinity) vs `total_likes_session` (penjumlahan `likeCount` per penonton), serta menyimpan rerata durasi aktif penonton (`avg_active_sec`). |
| **`eval_speech_impact`** | `id` *(AUTOINCREMENT)* | `session_id`, `game_id`, `category`, `emitted_at`, `likes_20s`, `chats_20s`, `follows_20s` | Mengukur otomatis lonjakan interaksi penonton dalam jendela **`+20` detik** pasca setiap klip TTS `clip_ready` untuk ranking efektivitas kategori ucapan di `npm run eval:report`. |

---

### Domain D — Bank Dialog S.A.N.J.U.N.G. (`S22–S23`, `S27` · `games/warung-bakso/dialogue-store.ts`)

- **Retensi:** Permanen (seed default disinkronkan aman tanpa menimpa teks/toggle kustom operator).
- **Indeks:** `dialogue_entries_category(game_id, category, enabled)` dan `dialogue_fragments_category(game_id, category, enabled)`.

| Tabel | Primary Key | Kolom Utama | Kegunaan |
| :--- | :--- | :--- | :--- |
| **`dialogue_entries`** | `(game_id, id)` | `category`, `sub_intent`, `cta_intent`, `speaker`, `tone`, `room_band`, `template`, `reply_template`, `weight`, `cooldown_sec`, `enabled`, `source` (`'seed'\|'custom'`), `allow_banned` (`0` bawaan) | Menyimpan template dialog termasuk `CHAT_GIMMICK`, `EGO_SPARK` untuk FEVER, `CROWN_COUP`, dan `SOFT_CTA`. Entri lama `SNIPING`/`hype_burst` tetap tersimpan agar data operator tidak terhapus, tetapi tidak dipicu oleh Warung Bakso. Kata diblokir tetap ditolak kecuali operator memberi izin eksplisit per entri impor. |
| **`dialogue_fragments`** | `(game_id, id)` | `category`, `slot` (`A/B/C/D`), `text`, `compat_tag`, `enabled` | Fragmen 4-slot untuk kombinasi kalimat dinamis anti-repetisi. |
| **`other_chat_keywords`** | `id` *(AUTOINCREMENT)*, unik `(game_id, keyword, match_mode)` | `game_id`, `keyword`, `bucket`, `match_mode`, `enabled` | Aturan Warung untuk klasifikasi komentar setelah parser. Migrasi `CREATE TABLE IF NOT EXISTS` menjaga bank dan aturan operator lama. Maksimal 100 per game, tanpa teks chat penonton. |

---

### Domain E — Riwayat Penonton & Bukti CTA (`S24` · `games/warung-bakso/viewer-store.ts`)

- **Retensi:** tidak ada penghapusan otomatis berdasarkan umur pada profil, riwayat, skor, atau log SQLite.
- **Indeks:** `automatic_cta_export(game_id, source, occurred_at)`, `viewer_events_user(game_id, source, user_id, occurred_at)`, `viewer_speech_user(game_id, source, user_id, occurred_at)`, `viewer_profiles_seen(last_seen)`.

| Tabel | Primary Key | Kolom Utama | Kegunaan |
| :--- | :--- | :--- | :--- |
| **`viewer_profiles`** | `(game_id, source, user_id)` | `username`, `first_seen`, `last_seen`, `last_visit_session`, `visits`, `comments`, `orders`, `follows`, `gifts`, `follow_status`, `follow_observed_at` | Mengenali *returning viewer* lintas sesi, menghitung tingkatan gelar ego penonton, dan menyimpan snapshot status follow terbaru (`following` / `not_following` / `unknown`) terpisah dari hitungan event `FOLLOW` historis (`follows`). |
| **`bakso_scores`** | `(game_id, source, user_id)` | `username`, `points`, `served_orders`, `updated_at` | Agregat leaderboard Bakso lintas sesi; gift menambah poin dan pesanan hanya bertambah saat mangkok tersaji. Tanpa teks event mentah; tidak dipangkas otomatis. |
| **`viewer_events`** | `(game_id, source, event_id)` | `user_id`, `occurred_at`, `kind`, `outcome`, `comment_text` *(tersanitasi)* | Riwayat interaksi terdeduplikasi per penonton. |
| **`viewer_speech`** | `(game_id, source, event_id, stage)` | `user_id`, `occurred_at`, `text`, `category` | Menghubungkan ucapan Koki ke event penonton pemicunya. |
| **`automatic_cta`** | `(game_id, source, utterance_id)` | `occurred_at`, `intent`, `context`, `text`, `shown_at` | Catatan semua CTA otomatis (`follow`/`free`/`gift`) dan waktu penayangannya. |
| **`automatic_cta_playback`** | `(game_id, source, utterance_id, stage)` | `occurred_at` | Bukti pemutaran audio CTA (`playback_started`, `playback_finished`) untuk audit disiplin rasio CTA 3:1. |

---

## 3. Hubungan SQLite dengan Log Evaluasi JSONL (`logs/`)

| Jenis Data | Penyimpanan | Format & Tujuan |
| :--- | :--- | :--- |
| **Agregat, Deduplikasi, Konfigurasi & Query Cepat** | `settings.db` (SQLite) | Dipakai runtime server, Dashboard, `npm run eval:report`, dan `npm run viewer:data`. |
| **Jejak Kronologis Per-Event (Anonim)** | `logs/chat-eval-<gameId>.jsonl`, `logs/speech-eval-<gameId>.jsonl`, `logs/anim-eval-<gameId>.jsonl` | Append-only JSONL bertanda `sessionId` (maks 5 MiB/berkas) untuk audit mendalam & pencocokan audio pasca-LIVE. |

---

## 4. Perintah Operasional, Backup & Pengujian

- **Rapor Evaluasi Sesi Terakhir (SQLite + JSONL):**
  - `npm run eval:report [gameId]` *(sesi terakhir)* · `npm run eval:report [gameId] --all` *(seluruh riwayat)*
- **Manajemen & Backup Data Penonton Lokal:**
  - `npm run viewer:data` (mendukung daftar, ekspor, backup SQLite via `backup(db, path)`, dan penghapusan per penonton).
- **Unit Test Terisolasi (SQLite `:memory:` — Tanpa Menyentuh DB Produksi):**
  - `tests/daily-coins.test.ts` · `tests/eval-store-accuracy.test.ts` · `tests/warung-menu-book.test.ts` · `tests/cta-regression.test.ts`.

---

## 5. Standar Wajib Pengelolaan Database SQLite Multi-Game (`S27`)

Mulai `S27`, **setiap `gameId` yang terdaftar di `games/registry.ts`** (`warung-bakso`, `panjat-pinang`, dan setiap game baru mendatang) **WAJIB** mematuhi 5 pilar pengelolaan SQLite berikut:

1. **Pilar Profil Pengunjung Baru vs Lama (`viewer_profiles` — Lintas-Game, Wajib Aktif):**
   - Server inti (`apps/server/index.ts`) wajib mencatat setiap event `JOIN`, `COMMENT`, `LIKE`, `FOLLOW`, `SHARE`, dan `GIFT` dari semua `gameId` ke `viewer_profiles(game_id, source, user_id)` — **tidak lagi eksklusif milik `warung-bakso`**, dan tidak boleh hanya hidup di RAM (`Map` sementara yang hilang saat restart).
   - **Kolom Standar Tambahan (Migrasi Non-Destruktif `ALTER TABLE`):** `total_likes INTEGER DEFAULT 0`, `total_coins INTEGER DEFAULT 0`, `total_wins INTEGER DEFAULT 0`, `last_cta_at INTEGER DEFAULT 0`, serta lapisan reputasi universal Blueprint v2: `visit_days INTEGER DEFAULT 1`, `last_visit_date TEXT`, `rank_title TEXT DEFAULT 'Warga'`, `reputation_status TEXT DEFAULT 'NETRAL'` (`TELADAN|NETRAL|BURONAN`), `helper_count INTEGER DEFAULT 0`, `troll_count INTEGER DEFAULT 0`, `custom_nickname TEXT`.
   - **Tabel Universal Tambahan (`S27` + Blueprint v2):**
     - `viewer_session_quota(game_id, source, session_id, user_id)` — kuota aksi gratis per sesi (`free_actions_used`) dan jendela *Happy Hour* (`unlocked_until`).
     - `voice_rules(game_id, rule_code)` — aturan ambang batas, cooldown, dan prioritas pemicu suara universal (`WELCOME_BACK`, `COMEBACK`, `RANK_UP`, `RIVALRY_ALERT`, `HAPPY_HOUR`, `TROLL_TAG`, `ANTI_SPAM`, `NIGHT_CONTEXT` 23:00–04:00 WIB) yang wajib lulus filter **100% FYP-Safe**.
   - **Tabel Khusus Modul 8 Warung Bakso:** `dash_animations(anim_key PK, weight, enabled, last_played_at)` dan `payment_incidents(id PK, game_id, source, session_id, user_id, incident_type, anim_key, rescuer_user_id, occurred_at)`, serta kolom `honest_pay_count`, `dine_dash_count`, `unpaid_bowls` pada `viewer_profiles`.
   - **Klasifikasi Segmen Otomatis (`classifyViewerSegment`):**
     - **`new` (Pengunjung Baru):** `visits <= 1` dan `orders + comments <= 1` → sambutan orientasi ramah, **0 tekanan gift** (*Foot-in-the-Door*).
     - **`returning` (Pengunjung Kembali):** `visits >= 2` (lintas sesi) atau `orders >= 2` → sapaan personal (*"Wah balik lagi!"*) + ajakan halus manfaat VIP/fitur (cooldown personal `>= 45` dtk).
     - **`regular` (Pemain Setia):** `visits >= 5` atau `comments >= 20` atau `likes >= 200` → pengakuan gelar komunitas & prioritas sapaan.
     - **`sultan` (Donatur / VIP Loyal):** `gifts >= 1` atau `total_coins >= 10` → pengakuan status Sultan lintas sesi tanpa spam CTA.
2. **Pilar Bank Dialog S.A.N.J.U.N.G. Wajib SQLite (`dialogue_entries`):**
   - Seluruh dialog rutin & CTA (termasuk `JOIN_NEW`, `JOIN_RETURNING`, `QUEUE_CUE_2ND`, `QUEUE_CUE_3RD`, `QUEUE_CUE_DUP`, `SOFT_CTA`, dan kategori khusus game) wajib bersumber dari SQLite `dialogue_entries(game_id, id)` dengan anti-jenuh LRU — dilarang mengandalkan array statis hardcoded saja.
3. **Pilar Koin Harian (`daily_coin_ledger` + `daily_coin_events`):**
   - Wajib terisolasi `tikfinity` vs `simulator` & `game_id`, tahan reset/restart, serta dipertahankan tanpa penghapusan otomatis.
4. **Pilar Evaluasi Sesi & Dampak Ucapan (`eval_session_summary` + `eval_speech_impact`):**
   - Wajib mencatat funnel, `total_likes_room` vs `total_likes_session`, serta dampak `+20` detik pasca setiap klip TTS `clip_ready` untuk semua game; rekaman tidak dipangkas otomatis.
5. **Pilar Privasi & Backup Terstandar:**
   - Seluruh data identitas penonton (`viewer_profiles`, `viewer_events`) **wajib tetap lokal di `<dataDir>/settings.db`**, diabaikan `.gitignore`, tidak dipangkas otomatis, dan tetap dapat diekspor atau dihapus per penonton secara eksplisit via `npm run viewer:data`.

### 5.1 Integrasi Runtime Lintas-Sesi & Tangga Konversi Repeat Order → Soft CTA Gift (FYP-Safe)
- **Hidrasi Lintas-Sesi (`warung-bakso` & `panjat-pinang`):** Saat penonton pertama kali muncul di sebuah sesi, plugin game wajib menghidrasi statistik historis (`visits`, `orders`, `gifts`, `totalCoins`, `lastCtaAt`) dari SQLite `viewer_profiles` sehingga riwayat tidak hilang saat server restart.
- **Tangga Konversi Repeat Order → Personal Soft CTA Gift (Warung Bakso):**
  - `orders <= 1` (`new`): fokus pelayanan (`SERVE`), **0 CTA Gift**.
  - `orders === 2` & `gifts === 0`: sapaan loyal personal (`SERVE_LOYAL`), tanpa paksaan gift.
  - `orders >= 3` & `gifts === 0`: memicu `SOFT_CTA` personal dengan `{name}` & `{orders}` hanya bila `director.canGiftCta` lolos disiplin rasio 3:1 dan cooldown personal `last_cta_at >= 90` detik di SQLite (memperbarui `last_cta_at` via `markViewerCtaAt`).
  - `gifts >= 1` / `totalCoins >= 10` (`sultan`): bebas dari CTA Gift personal, dialihkan ke pengakuan gelar Sultan.
- **Evaluasi `voice_rules` & Kuota Sesi Runtime:** Server inti memanggil `voiceRuleEngine.evaluate()` pada event penonton yang diterima (menghormati cooldown per aturan/penonton & filter FYP-Safe), mencatat kuota aksi gratis ke `viewer_session_quota`, dan menyediakan endpoint loopback `POST /api/viewer/quota/reset` bagi operator Dashboard *(target penempatan terpusat di panel **Database Penonton**, bersebelahan dengan pengelolaan data sumber)*.

## 6. Panel Inspeksi Database Dashboard (`S29`)
- UI Dashboard menyediakan tab Profil berhalaman (termasuk kolom **Status Follow**: `Follower` / `Non-follower` / `Belum diketahui`) dan tab Leaderboard Bakso per sumber di bagian atas panel, serta filter `game_id` dan `source`. Hitungan tabel tetap tersedia pada respons inspeksi untuk diagnosis, tetapi tidak ditampilkan sebagai chip teknis di UI.
- Status follow pada `viewer_profiles` disimpan aditif pada kolom `follow_status` (`following` | `not_following` | `unknown`, default `'unknown'`) dan `follow_observed_at` (`INTEGER NOT NULL DEFAULT 0`). Event `FOLLOW` yang diterima atau snapshot eksplisit `event.user.followStatus` memperbarui kolom tersebut tanpa menghapus data profil lama; nilai `unknown` tidak menimpa snapshot terverifikasi sebelumnya.
- API hanya mengirim data agregat/profil yang diperlukan (`followStatus`, `followObservedAt`, `follows`, tanpa `user_id` ataupun isi komentar). Semua akses memakai bearer token operator dan dibatasi ke loopback tanpa forwarded/proxy header.
- Backup `.sqlite` mencakup seluruh DB aktif, bukan hanya profil, dan dibuat lewat SQLite online backup agar konsisten saat server berjalan. File sementara dihapus setelah respons selesai dikirim.
- Tombol **Ekspor sumber JSON** menghasilkan arsip `liveplay-source-v1` berisi hanya baris `(game_id,source)` pada tabel penonton, CTA, kuota, insiden bayar, skor, dan koin harian. Arsip ini tidak memuat preset, bank dialog, atau sumber/game lain. Batas impor 10 MB/100.000 baris; game/sumber pada arsip harus sama dengan pilihan panel, dan nama tabel/kolom serta nilai divalidasi.
- Tombol **Impor sumber JSON** dan **Hapus data sumber** hanya dapat dipakai saat sesi `ready`; sesi `running`, `paused`, atau `destroyed` ditolak. Keduanya menampilkan konfirmasi, membuat backup SQLite penuh ke `<dataDir>/backups/` sebelum perubahan, lalu mengganti/menghapus baris sumber terpilih dalam satu transaksi. Kesalahan impor membatalkan seluruh transaksi. Backup lokal hanya untuk pemulihan manual dan tidak dikirim ke layanan luar.
- Seluruh endpoint `/api/database/*` memerlukan bearer token operator, host loopback, dan menolak header forwarded/proxy. Ekspor SQLite penuh tetap tersedia terpisah dan tidak mengubah data.
