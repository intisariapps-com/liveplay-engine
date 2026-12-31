# SRS 03 · Dashboard Permanen, Kontrol Siaran LIVE, Alur 1→5 & Koin Hari Ini (`S09`, `S19.6–S19.7`, `S25`, `S26`)

> Bagian dari [Indeks Master SRS](../SRS.md) · Lihat juga [SRS-SYSTEM-BLUEPRINT.md](../SRS-SYSTEM-BLUEPRINT.md)

## Monitor Tampilan & Kendali Host (`Phase 10A–10C`, `S09`)
- `POST /api/display` menerima `DisplayReport` per 2 detik (tanpa token/identitas penonton) untuk memantau kesehatan `game` vs `preview` secara terpisah (`healthy`, `waiting`, `hidden`, `stalled` >= 8 dtk, `stale` >= 8 dtk, `disconnected`).
- `POST /api/host` menerima `{sessionId,requestId,action}` (`cook` atau `clean`, menyimpan 256 `requestId` terakhir).

## Dashboard Evaluasi Simulator & Recorder 9:16 (`Beta 7`)
- Simulator memakai 36 nama sintetis dan 12 variasi pesanan; burst 10 pemain unik menghindari pelanggan aktif dan mencakup reguler/pedas/jumbo.
- Suara pratinjau menerima pesan `liveplay:preview-audio` hanya dari parent *same-origin* dengan koordinasi `BroadcastChannel('liveplay-audio-owner')` agar bebas gema/TTS ganda.
- Rekam Dashboard (`POST /api/recording`) menerima `video/webm` maks 25 MiB (validasi signature EBML, khusus mode `simulator` + loopback, ditolak `403` dari tunnel), menyimpan `latest` dan maks 5 arsip lokal per game di `recordings/` (diabaikan Git).

## Kontrol TikTok LIVE Studio & Siklus LIVE Terjadwal (`S19.6–S19.7`, `S20.1`, Multi-Game)
Seluruh endpoint `/api/live-studio/{status,start,end,stop}` dan `/api/live-cycle/{status,arm,stop}` (`apps/server/live-routes.ts`, loopback + `Bearer`, ditolak `403` dari tunnel) aktif permanen untuk **semua `gameId`**:
- **End-Only Aman:** `start` hanya toggle dari `offline` (`0`) → verifikasi `live` (`2`); `end` hanya toggle dari `live` (`2`) → verifikasi `offline` (`0`). Auto-end setelah sesi tutup (`autoKillLiveStudio`) memanggil `endStream()` (aplikasi LIVE Studio tetap terbuka) untuk semua game.
- **Siklus LIVE Terjadwal Multi-Game Fleksibel (`apps/server/live-cycle.ts`, `apps/server/viewer-watchdog.ts`):** State machine `idle → scheduled → preparing_game → live → closing → ending → scheduled/completed`, terminal `stopped/fault`. Mendukung 2 mode penjadwalan:
  1. **`fixed-clock` (Waktu Tertentu):** 2–12 slot jam lokal komputer (`datetime-local`), total maks 24 jam, horizon 7 hari, sumber `'local-https' | 'tunnel'`, serta **`gameId` opsional per slot**.
  2. **`rest-interval` (Jeda Waktu):** 1–12 sesi dengan pilihan *Mulai langsung* (hitung mundur aman 5 detik) atau jam mulai sesi 1, jeda istirahat per sesi dalam **Jam + Menit (`1–1440` menit)** yang dihitung dari waktu selesai aktual, serta **Jam Buka–Tutup Operasional opsional (`HH:MM`, aksi `stop` / `wait-open`)**.
  - **Auto End LIVE saat Sepi (Opsional di Modal Jadwal · `apps/server/viewer-watchdog.ts`):** Memantau `viewerCount` TikFinity (`roomUser`) dengan *ring buffer*, *stale-data guard* (`> 120` detik menahan End LIVE), dan *recovery guard* (`60` detik). Mendukung 3 tahap pengecekan configurable (preset cepat `5/10/15`, `10/20/30`, `15/30/45` menit maupun angka bebas `Cek 1 < Cek 2 < Cek 3` + ambang minimal penonton): Cek 1 & Cek 2 memutar TTS ajakan share/tap-tap/komentar (bank LRU lolos `isFypSafeText()`), Cek 3 memutar TTS pamit lalu memicu `close-soon` (30 detik) → `closed` → `endLive()` resmi, dengan pilihan aksi `next-after-rest` (mendukung jeda khusus saat sepi) atau `stop-cycle`. Selama siklus aktif, kontrol sesi manual, `/api/game/switch`, dan `/api/config` ditolak (`409 cycle_active`).
- **Prasyarat & Perilaku Operasional Non-Admin (TikTok LIVE Studio & TikFinity Desktop — Tanpa Tombol Peluncur di Dashboard):**
  1. **Tanpa Hak Admin & Tanpa Peluncur di Dashboard:** Operator menjalankan kedua aplikasi secara mandiri di Windows (tidak menyediakan tombol *launcher* `.exe` di Dashboard demi keamanan & kesederhanaan UI):
     - **TikTok LIVE Studio:** `C:\Program Files\TikTok LIVE Studio\TikTok LIVE Studio Launcher.exe` (non-admin; selalu lewat `Launcher.exe` agar tahan auto-update versi).
     - **TikFinity Desktop:** `%LOCALAPPDATA%\Programs\tikfinity\TikFinity.exe` (non-admin; langsung terbuka ke halaman utama & membuka WebSocket lokal `ws://127.0.0.1:21213/`).
  2. **Aktivasi Kanal Stream Deck (`port 28189`):** Saat `TikTok LIVE Studio Launcher.exe` baru dibuka di layar Beranda/Welcome, TCP port `28189` sudah *listen*, namun protokol Stream Deck **belum merespons** (`available: false`, `label: "unknown"`). Status di Dashboard LivePlay baru naik menjadi **`③ Studio: Siap ✓` (`available: true`, `label: "offline"`)** setelah operator mengklik **`Siarkan LIVE →`** 1× untuk masuk ke **Kanvas Studio**.
  3. **Kontinuitas Multi-Sesi Otomatis:** Karena `endStream()` hanya mengakhiri siaran tanpa menutup jendela Kanvas Studio (`Akhiri LIVE saat sesi tutup` tetap menjaga Studio terbuka), operator cukup klik **`Siarkan LIVE →`** **1× saja di awal hari** — seluruh putaran **Siklus LIVE Terjadwal**, **Pindah Game Otomatis**, dan **Auto End LIVE saat Sepi** berikutnya berjalan otomatis.
  4. **Standar Browser Source LIVE Studio:** Pasang 1 sumber Browser Source penuh `1080×1920` (`X:0, Y:0`, tanpa crop/zoom) ke URL dinamis `https://127.0.0.1:3210/game.html` (setelah `npm run setup:https`) agar perpindahan `gameId` otomatis berganti layar tanpa menyentuh konfigurasi Studio.

## `S25` · Dashboard Permanen Multi-Game & Kamera 4-Mode
- **Kontrak `GameDashboardCapabilities` (`games/registry.ts`):** Setiap game mendeklarasikan `closedLabel`, `cameraModes`, `coreLimitField`, dan `ttsRoles`. Game baru tanpa komponen UI khusus otomatis dilayani oleh `GenericGameWorkspace` (`apps/dashboard/games/generic-workspace.tsx`).
- **Pratinjau 9:16 & Kamera 4-Mode Permanen:** Lebar panel kanan dihitung dari tinggi viewport (`clamp(290px, calc((100dvh - 200px) * 9 / 16 + 24px), 460px)`) agar iframe `9:16` pas atas–bawah. Bar kamera 4 mode (`Auto`, `Wide 3D`, `Hero`, `Orbit` via `postMessage({type:'liveplay:camera-mode'})`) tampil permanen di semua game; iframe pratinjau memakai `?preview=1` agar tidak self-reload ganda saat ganti game.
- **Sinkronisasi Seketika (*Zero Polling Lag*):** Mutasi `linkMode` langsung memperbarui state `operator` sehingga tombol `Salin`, `Buka game` (`href={shareUrl}`), dan modal **Jadwal Siklus LIVE** berubah seketika.

## `S26` · Alur Setup Dashboard 1→6, Tab Khusus S.A.N.J.U.N.G. & Koin Hari Ini (*Daily Coin Ledger*)
- **Urutan Alur Sidebar (`Atas → Bawah = Setup → Siaran`):**
  1. **Pilih Game:** nama ringkas (`Warung Bakso`, `Panjat Pinang`, + game baru) tanpa terpotong.
  2. **Persiapan:** `1. Koneksi & Link` (`●`), `2. Siaran LIVE` (badge `LIVE`/`LOOP`/`OFF` + Bar Preflight 3 Langkah interaktif `① Sumber · ② Tautan · ③ Studio`), `3. Gameplay` (judul kartu seragam **`Aturan Gameplay (tanpa reset)`** di semua `gameId`; untuk **Warung Bakso**, seluruh pengaturan live — termasuk `autoTimeoutMode`, `menuStyle`, dan `dashAnimsEnabled` — disatukan di dalam form ini dengan satu tombol **`Simpan aturan gameplay`**, tanpa kartu terpisah `Modul 8`; untuk **Panjat Pinang**, menampilkan 9 opsi live Panjat Pinang), `4. Interaksi & S.A.N.J.U.N.G.` (tab khusus dialog host/MC, drama acak, sambut penonton, **Bank Komentar SQLite per-`gameId` dengan Impor/Ekspor JSON + Tempel JSON + Tombol "Salin Prompt AI (Gemini/ChatGPT)"** melalui `POST /api/dialogue` multi-game berisolasi `gameId`, validasi atomik + rollback + filter FYP-Safe), dan `5. Audio & Cuaca` (`●`).
  3. **Operasional:** `6. Simulator & Pantau`.
- **Penyimpanan Permanen Koin Hari Ini (`apps/server/daily-coins.ts` → `settings.db`):**
  - Tabel SQLite `daily_coin_ledger(date_local, source, game_id, ...)` dan deduplikasi `daily_coin_events`; log event dipertahankan tanpa penghapusan otomatis berdasarkan umur.
  - Memakai tanggal lokal komputer (`YYYY-MM-DD`); memisahkan mutlak `tikfinity` (LIVE nyata) vs `simulator`; 100% anonim; tahan `Reset`, `switchGame`, ganti ronde Siklus LIVE, dan restart server.
- **Posisi Tampil Koin (Permanen di Semua Tab):**
  - **Posisi Utama — Di Atas Bar Kontrol Sesi (`Mulai / Jeda / Tutup 30d / Reset`):** kartu `.coin-banner-top` menampilkan **Koin Sesi Ini** (koin, gift, top sesi) sekaligus **Total Koin Hari Ini (SQLite · `YYYY-MM-DD`)** beserta rincian per game secara permanen di semua tab `1→5`.
  - **Header Navigasi Atas:** pil emas `🪙 Hari ini: X koin` (LIVE) atau `🪙 Simulasi hari ini: Y koin` (Simulator) sebagai indikator cepat global; klik langsung menuju `2. Siaran LIVE`.

## `S29` · Tab Database Penonton Lokal
- **Tempat:** sidebar Dashboard → bagian `Data` → tab `Database Penonton`, tersedia untuk semua game terdaftar.
- **Navigasi dalam panel:** tab **Profil penonton** dan, untuk Warung Bakso, **Leaderboard Poin Bakso · Simulator/TikFinity** berada tepat di bawah judul. Hanya tabel tab aktif yang tampil. Perubahan sumber memperbarui label leaderboard dan hasil tabel; game lain hanya menampilkan Profil.
- **Profil:** `POST /api/database/inspect` menerima `gameId`, `source` (`simulator|tikfinity`), pencarian nama, dan offset halaman. Hasil memuat maksimum 50 profil per halaman, total sesuai filter, nama, **status follow** (`Follower` / `Non-follower` / `Belum diketahui` dari snapshot `follow_status` beserta `followObservedAt` dan `follows`), waktu terakhir terlihat, kunjungan, komentar, pesanan, gift, likes, dan koin. ID internal dan isi komentar tidak dikirim ke UI.
- **Header panel:** `.database-heading` wajib memakai latar transparan (tidak mewarisi latar gelap global `header` navbar) agar judul `Database Penonton` dan subjudul nama game selalu kontras terbaca.
- **Leaderboard:** untuk `warung-bakso`, tampilkan 30 skor tertinggi per sumber dengan poin dan pesanan tersaji. Papan Simulator dan TikFinity tidak digabung. Game lain tidak menampilkan leaderboard Bakso.
- **Tampilan ringkas:** sembunyikan chip hitungan tabel teknis dan penjelasan panjang. Tiga tombol ekspor JSON, impor JSON, dan hapus data memiliki ukuran sejajar pada satu baris di panel desktop. Tombol **Unduh Backup SQLite** di header sama lebar dan tinggi dengan tombol kolom kanan di baris pengelolaan sumber. Catatan singkat tetap menjelaskan privasi file serta syarat sesi siap.
- **Ekspor:** `POST /api/database/export` membuat backup konsisten dari SQLite aktif lewat `node:sqlite.backup`, lalu mengunduh berkas `.sqlite` lokal. Backup mencakup semua tabel, termasuk preset, profil, skor, dan log; UI mengingatkan bahwa salinan tersebut privat.
- **Kelola sumber & kuota:** tombol ekspor JSON, impor JSON, dan hapus data berlaku hanya untuk `(game_id,source)` terpilih. Impor/hapus ditolak kecuali sesi `ready`, menampilkan konfirmasi, dan membuat backup SQLite penuh lokal sebelum transaksi. Preset, bank dialog, serta game/sumber lain tidak berubah. *(Target Opsi A)* Tombol **`🔄 Reset Kuota Sesi Penonton`** (`POST /api/viewer/quota/reset`) ditempatkan di panel **Database Penonton** agar terpisah dari pengaturan aturan gameplay. Detail format, tabel, dan batas ada di [SRS SQLite](09-database-sqlite.md).
- **Akses & preservasi:** route memerlukan bearer token Dashboard dan hanya boleh diakses loopback tanpa header proxy/tunnel. Tidak ada pengiriman ke layanan eksternal. File sementara ekspor SQLite penuh dihapus setelah respons selesai dikirim.
- **Verifikasi:** tes mencakup pencarian, isolasi sumber, validasi game, blokir forwarded request, unduhan SQLite, round-trip ekspor/hapus/impor JSON, penolakan sesi aktif/jeda, dan keberadaan kontrol UI.

## Akurasi Total Suka Resmi (`totalLikesRoom`) & Database Evaluasi (`apps/server/eval-store.ts`)
- **Pemisahan Sumber Suka:**
  - `totalLikesRoom` (Resmi TikTok): diambil dari `mapTikFinityTotalLikeCount(frame)` (`frame.data.totalLikeCount`, monotonik naik per sesi) agar 100% identik dengan TikTok LIVE Center meski server di-restart di tengah LIVE; diekspos di `POST /api/operator` dan disimpan ke SQLite.
  - `totalLikesSession`: akumulasi `likeCount` per penonton untuk perhitungan *carry* poin Sultan & Tangki Hype.
- **Database Evaluasi Anonim (`settings.db` · Retensi 30 Hari):**
  - `eval_session_summary(session_id, game_id, mode, ...)` — menyimpan funnel `Join/Chat/Follow/Share/Gift`, `total_likes_room`, `total_likes_session`, jumlah klip TTS/animasi, dan **rerata durasi aktif penonton** (agregat anonim dari memori sesi).
  - `eval_speech_impact(session_id, game_id, category, emitted_at, likes_20s, chats_20s, follows_20s)` — menghitung otomatis lonjakan interaksi dalam jendela `+20` detik pasca setiap ucapan TTS.
- **Isolasi Per Sesi pada Log & `npm run eval:report`:** Seluruh berkas `logs/{chat,speech,anim}-eval-<gameId>.jsonl` menyertakan `sessionId`; perintah `npm run eval:report [gameId]` default menampilkan **sesi terakhir** (gunakan `--all` untuk agregat semua sesi).
- **Simpan Permanen Jadwal & Mode Eksekusi Simulator (`POST /api/live-cycle/save`, `executionMode: 'live-studio' | 'simulator'`):**
  - Konfigurasi Siklus LIVE + `Auto End LIVE saat Sepi` (`plan`, `source`, `scheduleMode`, `startImmediately`, `operatingWindow`, `lowViewerPolicy`, `executionMode`) disimpan permanen di SQLite (`presets` key `live-cycle/config-v1`) dan otomatis dikembalikan melalui `savedConfig` pada `POST /api/live-cycle/status`.
  - Pada `executionMode: 'simulator'`, Siklus LIVE & Viewer Watchdog berjalan penuh secara lokal (memulai/mengakhiri sesi game, perpindahan `gameId`, dan TTS Watchdog Cek 1/2/3) **tanpa memanggil TikTok LIVE Studio** maupun memerlukan TikFinity nyata.
  - Modal `Atur jadwal loop...` menyediakan preset uji cepat Simulator (`1 / 2 / 3 mnt`), tombol **`💾 Simpan Jadwal`**, dan Tab `2. Siaran LIVE` menampilkan ringkasan jadwal tersimpan + tombol **`▶ Jalankan Jadwal Tersimpan`** serta panel mini **🧪 Simulasi Penonton (`roomUser`)** (`0` / `3` / `7` / `15` + auto-heartbeat 30 detik) saat `Sumber: Simulator`.
