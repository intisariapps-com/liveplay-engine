# SRS Panggung Tanya 10 · Snapshot, API, data, dan isolasi

**Game ID:** `panggung-tanya` · **Kebutuhan:** `P28`, `PT-DATA-01`–`PT-DATA-10` · **Status:** **TARGET**. Belum ada kontrak snapshot atau penyimpanan game ini.

**Sumber saat ini:** `packages/game-sdk/index.ts` mendefinisikan `GamePlugin`, `SessionSnapshot` dan laporan playback; `games/registry.ts` hanya mendaftarkan Warung/Panjat; `apps/server/mc-qa-routes.ts` dan SQLite Panjat khusus Panjat. **Sumber target:** `packages/client/panggung-tanya.ts`, plugin/preset/dialogue store `games/panggung-tanya/`, adaptor/rute server serta penambahan registry/build/packaging.

## Kontrak lintas lapisan TARGET

| Lapisan | Aturan |
| :--- | :--- |
| Registry | Satu `gameId='panggung-tanya'`, versi plugin, preset tervalidasi, peran TTS Bu Guru Nara, dan kapabilitas Dashboard. Tidak mengganti default `warung-bakso`. |
| Snapshot publik | Versi skema, `gameId`, `sessionId`, `seq`, status/fase, `roundId`, waktu tersisa, indeks/total pasangan, teks bersih yang sedang tayang, ID klip aktif, status ringkas sidecar/audio. Tanpa ID internal, cookie, prompt privat, atau komentar mentah. |
| Snapshot operator | Tambahan jumlah kandidat, alasan moderasi, progres synth, konfigurasi aman dan status sidecar. Tetap tidak memuat cookie/token atau respons mentah model. |
| Mutasi | Rute bernama `/api/panggung-tanya/...` untuk konfigurasi, kurasi, pilihan, skip dan reset; setiap mutasi bertoken operator, anti-tunnel, validasi `gameId/sessionId/roundId`, dan idempoten. Gunakan fasilitas server yang ada tanpa menambah hardcode game tunggal ke jalur global. |
| Penyimpanan | Preset/kontrol game pada kunci `<gameId>/v1`; audio pada `<gameId>/audio-v1`; bank kalimat pada `dialogue_entries(game_id='panggung-tanya', id)`. Profil penonton mengikuti `viewer_profiles(game_id, source, user_id)` sesuai S27. |
| Transport | Overlay reconnect menerima snapshot terbaru dan seq naik monoton; hasil lama/dobel tidak menimpa state baru. URL klip dibatasi sesi/TTL. |

Konfigurasi persisten mencakup interval/kapasitas, mode AI, filter, pilihan suara, dan kontrol visual yang aman. Buffer komentar dan klip sementara berada di memori dengan batas kapasitas/umur; tidak perlu menyimpan komentar mentah permanen. Log evaluasi anonim yang sudah tersedia tetap **opt-in**, di `logs/` lokal dan tidak masuk Git. Kebijakan retensi/backup data mengikuti SRS database bersama; jangan membuat tabel global baru tanpa migrasi dan tes multi-game.

## Lifecycle dan kompatibilitas

- `ready → running → paused → ended` mengikuti session manager. Reset/ganti game menaikkan generasi, membatalkan timer/fetch/synth/playback, menghapus klip sementara, dan melepas scene/tekstur. `destroy()` aman dipanggil berulang.
- Preset lama atau kunci game yang belum ada menerima default tervalidasi. Migrasi versi memberi hasil deterministik; preset Warung/Panjat dan data penonton lain tidak dimodifikasi.
- Build menghasilkan `dist/game-panggung-tanya.html/js/css`; `/game/panggung-tanya`, iframe Dashboard, staging release, dan paket Windows menunjuk output yang sama. `game.html` default Warung tetap kompatibel.
- Rahasia provider/cookie tinggal di sidecar atau fasilitas kredensial operator lokal. Rute publik, snapshot, arsip eval, dan installer publik tidak memuat cookie. Status health boleh menampilkan indikator ringkas saja.

## Kontrak penerimaan

| ID | Skenario yang wajib lulus |
| :--- | :--- |
| `PT-DATA-01` | Registry dan `/game/panggung-tanya` benar; `/game` default dan `/game/panjat-pinang` tetap berfungsi. |
| `PT-DATA-02` | Snapshot versi/seq valid dan reconnect tidak membuat ronde atau klip ganda. |
| `PT-DATA-03` | Dua sumber dan tiga game terisolasi pada preset, profil, dialog, klip dan log. |
| `PT-DATA-04` | Rute operator menolak tanpa token, dari tunnel, body salah, dan ID sesi/ronde usang. |
| `PT-DATA-05` | Reset/switch/destroy membatalkan hasil async lama dan melepas klip/scene tanpa kebocoran. |
| `PT-DATA-06` | Kunci `<gameId>/v1` dan `<gameId>/audio-v1` dibaca/ditulis tanpa menimpa kunci game lain. |
| `PT-DATA-07` | Snapshot publik dan log biasa tidak memuat cookie, prompt privat, ID internal atau komentar mentah. |
| `PT-DATA-08` | Preset lama memperoleh default aman; migrasi tidak merusak data lama. |
| `PT-DATA-09` | Build, staging dan Setup memuat berkas game baru; tidak menambah sumber rahasia. |
| `PT-DATA-10` | `pnpm check`, build, packaging, tes multi-game dan browser tiga game lulus bersama. |

**Verifikasi TARGET:** unit snapshot/SQLite/migrasi/izin, tes packaging, tes browser tiga rute, audit residu seluruh konsumen UI, dan percobaan reset/reconnect. Tes simulator tidak membuktikan keamanan layanan LIVE nyata.
