# Analisis mendalam branch `dev`

Tanggal: 29 Desember 2026
Branch/commit yang ditinjau: `dev` / `e291b90cf5b7c42c01ae3e0d6b11283c90320b12`
Metode: pembacaan statis lintas implementasi, kontrak SRS/PRD, dan tes yang tersedia. Tes tidak dijalankan pada audit ini; laporan tidak menyatakan kelulusan build, simulator, perangkat Windows, TikFinity, atau LIVE Studio.

## Ringkasan

Branch ini memiliki cakupan fitur luas dan tes khusus di banyak domain. Dua hal runtime yang perlu ditangani lebih dulu berkaitan dengan integritas gift/koin: hitungan gift yang tidak dibatasi dapat menghasilkan nilai di luar rentang SQLite dan membuat dispatch gagal; pencatatan ledger memakai dua operasi yang tidak atomik sehingga kegagalan operasi kedua meninggalkan ID event yang sudah dianggap tercatat. Satu risiko ketahanan tambahan adalah pengecualian plugin yang lolos dari dispatch event.

Temuan di bawah adalah hasil inspeksi kode dan skenario yang diturunkan dari kontrak aktual. Tidak ada klaim bahwa skenario ekstrem tersebut pernah dijumpai pada sesi LIVE.

## Temuan

### F-01 — `count` gift tak memiliki batas atas dan dapat merusak jalur dispatch

**Dampak: Sedang (P2)** · **Keyakinan: Tinggi untuk jalur kegagalan, belum direproduksi dengan tes**

- **Lokasi:** [packages/core/index.ts:18](../../packages/core/index.ts) validasi `GIFT`; [packages/connectors/tikfinity/index.ts:48](../../packages/connectors/tikfinity/index.ts) mapper gift; [apps/server/index.ts:247](../../apps/server/index.ts) pencatatan ledger; `games/warung-bakso/play.ts:835` dan `games/panjat-pinang/play.ts:550` perhitungan `unitCoins * count`.
- **Sebab:** Core dan mapper hanya memastikan `count` integer positif. Mapper membatasi `diamondCount`, tetapi tidak membatasi `repeatCount`. Kedua game mengalikan nilai koin unit dengan count. Server lalu meneruskan hasilnya ke `dailyCoins.record()` tanpa pemeriksaan rentang atau penanganan error.
- **Akibat:** Payload dengan `repeatCount` sangat besar dapat membuat perkalian melewati integer aman JS/INTEGER SQLite. Pencatatan SQLite dapat melempar; pemanggil TikFinity tidak menangkap pengecualian callback tersebut. Event dapat sudah mengubah state game tetapi tidak tercatat di ledger, dan proses dapat mengalami uncaught exception.
- **Perbaikan:** Tetapkan batas count berdasarkan kontrak payload yang disetujui; validasi di mapper dan core. Sebelum memperbarui state/ledger, validasi `Number.isSafeInteger(unitCoins * count)` dan batas INTEGER SQLite. Tangani penolakan sebagai event invalid/ditolak dengan diagnostik anonim. Tambahkan tes batas bawah, batas maksimum, dan satu di atas maksimum untuk mapper, kedua game, dan ledger.
- **Kebutuhan terkait:** `S01–S02`, `P06`, `P17`, `S26`.

### F-02 — Event deduplikasi ditandai sebelum handler berhasil

**Dampak: Sedang (P2)** · **Keyakinan: Tinggi pada perilaku kode, pemicu bergantung pengecualian plugin**

- **Lokasi:** [packages/core/index.ts](../../packages/core/index.ts), fungsi `session().dispatch()`.
- **Sebab:** Event valid dimasukkan ke `seen` sebelum `game.onEvent(input)` dipanggil. Tidak ada rollback atau isolasi exception pada batas tersebut.
- **Akibat:** Bila handler melempar sebelum menyelesaikan event, retry dengan ID sama langsung dikembalikan sebagai `duplicate`; event yang belum selesai tidak dapat dicoba ulang selama key masih berada dalam jendela deduplikasi. Dari konektor WebSocket, callback `onEvent` juga tidak membungkus dispatch dengan penanganan exception lokal.
- **Perbaikan:** Tentukan semantik gagal yang diinginkan. Untuk retry, catat ID sesudah handler berhasil; untuk semantik at-most-once, simpan status `processing/failed` dan sediakan jalur recovery. Bungkus dispatch di batas konektor agar satu event gagal tercatat diagnostiknya tanpa menghentikan proses. Tes handler yang melempar lalu retry ID yang sama.
- **Kebutuhan terkait:** `S02`, `S04`, `P06`, `P17`.

### F-03 — Penulisan ledger tidak atomik terhadap deduplikasi event

**Dampak: Sedang (P2)** · **Keyakinan: Tinggi pada celah transaksi**

- **Lokasi:** [apps/server/daily-coins.ts](../../apps/server/daily-coins.ts), `record()`.
- **Sebab:** `daily_coin_events` di-insert terlebih dahulu, lalu `daily_coin_ledger` di-upsert pada statement terpisah tanpa transaksi.
- **Akibat:** Jika upsert gagal (misalnya nilai di luar jangkauan, disk penuh, atau kegagalan SQLite), ID event tetap tersimpan. Pengiriman ulang di hari yang sama ditolak oleh primary key sebagai duplikat, sehingga agregat tidak pernah menerima gift itu. F-01 meningkatkan peluang masuk ke jalur ini.
- **Perbaikan:** Jadikan insert dedupe dan upsert ledger satu transaksi. Jika ledger update gagal, rollback juga insert event. Tambahkan tes injeksi kegagalan antara kedua statement dan pastikan retry berhasil tepat sekali.
- **Kebutuhan terkait:** `S26`, `P06`.

## Peta fitur dan cakupan audit

| Domain | Fitur yang terpetakan | Area kode utama | Kontrak/tes yang ditinjau |
|---|---|---|---|
| Engine dan multi-game | Registry game, lifecycle sesi, validasi event, deduplikasi, snapshot | `packages/core`, `packages/game-sdk`, `games/registry.ts` | `S01–S04`; tes core, registry, switcher, session, contract |
| Server dan akses operator | Fastify, token operator, limiter, host/origin check, API, WS | `apps/server/index.ts`, `operator-token.ts`, `apps/dashboard/access.ts` | `S04`; server, operator-token, dashboard-access |
| TikFinity dan simulator | Mapper chat/like/follow/share/member/gift, reconnect, diagnostik, payload sintetis | `packages/connectors/tikfinity`, server bridge | `S02`, `P17`; tikfinity, audit interaksi |
| Dashboard dan kontrol LIVE | Shell multi-game, kontrol sesi, switcher, settings, tunnel, Live Studio | `apps/dashboard/**`, `apps/server/live-routes.ts` | `S25–S26`; dashboard, multigame, live-studio, live-cycle |
| Koin harian dan evaluasi | Ledger SQLite per tanggal/sumber/game; evaluasi komentar anonim | `apps/server/daily-coins.ts`, `chat-eval.ts` | `S26`; daily-coins, chat-eval |
| Game Warung Bakso | Antrean/meja, parser interaksi, gift/hype, drama/dialog, profil penonton | `games/warung-bakso/**` | `S08`, `S11–S24`; gameplay, gift, dialogue, viewer, V5 |
| Game Panjat Pinang | Fisika, antrean helper/troll, hype, gift, closing, audio | `games/panjat-pinang/**`, `apps/renderer-panjat/**` | Lampiran SRS Panjat; panjat physics/queue/render/audio |
| Renderer dan audio | Three.js, HUD/safe zone, ambience, SFX, TTS multi-provider | `apps/renderer/**`, `apps/renderer-panjat/**`, `apps/server/tts*` | `S06`, `S18`, `S21`; renderer, audio, TTS, safe-zone |
| Tunnel, HTTPS, packaging | Quick/Named Tunnel, mkcert fallback, staging/release | `apps/server/tunnel*`, `local-https.ts`, `packaging/**` | `S17`, `S19.8`, `S20`; tunnel, HTTPS, packaging |
| Rekaman dan utilitas developer | Rekaman evaluasi, terminal CLI, pemeriksaan/diagnostik | `apps/server/recording.ts`, `cli.ts`, `scripts/**` | `P14`; recorder, CLI, release-folder |

## Gap spesifikasi dan bukti

1. [docs/srs/08-roadmap-and-revisions.md](../srs/08-roadmap-and-revisions.md) menandai pemisahan `totalLikesRoom` dari `totalLikesSession` sebagai backlog. Saat ini server menerima `totalLikeCount` untuk diagnostik, sedangkan agregat `totalLikes` game berasal dari event like sesi. Angka resmi room belum menjadi metrik UI persisten. Ini gap yang telah diketahui, bukan regresi baru.
2. Dokumen produk/status menunggu UAT pada Windows dengan TikTok LIVE Studio dan TikFinity Desktop. Unit test/simulator tidak membuktikan kompatibilitas koneksi nyata, trust store CEF, jadwal LIVE Practice Mode, atau kestabilan 60 menit.
3. Katalog gift dan resolusi harga memiliki tes; jumlah koin katalog tetap data versi tertentu. Audit ini tidak memverifikasi ulang harga live TikTok.
4. Status menyebut `pnpm check`, build, dan suite tes sebelumnya lulus. Audit ini tidak menjalankan ulang perintah tersebut sehingga hasil lama bukan bukti untuk commit yang ditinjau.

## Prioritas perbaikan

1. **P2:** Batasi `count` dan cek overflow sebelum mutasi gameplay, kemudian amankan callback dispatch agar event vendor malformed tidak menjatuhkan proses.
2. **P2:** Bungkus pencatatan event ledger dalam transaksi atomik dan uji rollback/retry.
3. **P2:** Tegaskan perilaku deduplikasi saat handler gagal dan tambah tes retry.
4. **Rencana:** Selesaikan kontrak `totalLikesRoom` vs `totalLikesSession` terpisah dari tiga bug runtime di atas.

## Langkah berikutnya

Kerjakan F-01 terlebih dahulu dengan tes perilaku untuk batas count dan overflow; syarat lulus: payload di luar batas ditolak tanpa perubahan skor/ledger, payload maksimum yang sah tercatat sekali, callback tetap hidup, lalu `pnpm check`, tes terkait, dan audit interaksi berjalan lulus di Windows.
