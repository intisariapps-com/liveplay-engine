# SRS 01 · Inti Engine, Batas Komponen, Kontrak Event/Sesi (`S01–S04`) & Target `U09`

> Bagian dari [Indeks Master SRS](../SRS.md) · Lihat juga [SRS-SYSTEM-BLUEPRINT.md](../SRS-SYSTEM-BLUEPRINT.md)

## Batas Komponen
Modular monolith TypeScript dalam workspace pnpm. Satu proses Node.js lokal memegang kebenaran sesi. Browser boleh terputus tanpa mengulang pesanan.

```text
Simulator / TikFinity → adapter → validasi → deduplikasi → kebijakan beban
                                       ↓
Dashboard React → Fastify → sesi → plugin aktif → snapshot → WebSocket → renderer
                              ↓                                          ↓
                         node:sqlite                             OBS / LIVE Studio
```

- `apps/server` merangkai modul melalui katalog multi-game `games/registry.ts` berbasis `gameId` unik (default `'warung-bakso'`). Hanya adapter mengetahui format vendor. Simulator memakai jalur validasi yang sama. Dashboard React mengirim perintah operator. Renderer Three.js hanya menampilkan state, memakai geometri/GLB lokal.
- `packages/game-sdk` mendefinisikan tipe bersama. `packages/core` bergantung pada SDK. `games/*` hanya memakai SDK dan layanan yang disuntikkan. Larang impor game konkret dari `core`. Daftar plugin tepercaya saat build. Jangan memuat kode dari komentar atau URL pengguna.

## Kontrak Event dan Sesi (`S01–S03`)
`S01` (P01–02) Contoh masukan internal:

```json
{"id":"e1","type":"COMMENT","source":"simulator","user":{"id":"42","username":"Budi"},"data":{"message":"bakso 1"},"timestamp":1780000000000}
```

Waktu Unix milidetik. ID event dan pemain wajib stabil dalam sumber. Adapter menetapkan `source`. Nama hanya untuk tampilan. Batas awal dalam unit UTF-16 adalah 128 untuk ID, 64 untuk nama dan 280 untuk pesan. Validasi sebelum mencatat ID. Kunci deduplikasi adalah pasangan sumber dan ID event dalam satu sesi untuk 4096 event valid terakhir. Deduplikasi pesanan memakai sumber dan ID pemain. Antrean FIFO awal 30 tempat. Tolak bila penuh dan laporkan alasannya.

`S02` (P04, P06, P17) Union mencakup `LIKE {count}`, `FOLLOW {}`, `GIFT {giftId,giftName?,count,streakId,final}`, `JOIN {}` dan `SHARE {}`. `giftName` opsional, tidak kosong, maksimal 40 unit UTF-16; core menolak tipe/nilai salah sebelum deduplikasi. Hitungan bilangan bulat positif. Untuk streak kumulatif hitung sekali saat `final` dengan kunci sumber, pemain, streak dan gift dalam sesi (4096 kunci terakhir). Adapter TikFinity memetakan `chat`, `like`, `follow`, `share`, `member`→`JOIN`, dan `gift`. Pisahkan sesi simulator dan LIVE. Snapshot tetap `version:1`; tambahan field opsional kompatibel dengan konsumen lama.

`S03` (P03, P05, P08) Siklus `initialize → start → pause/resume → reset` atau `destroy`. Saat `pause` bekukan waktu simulasi dan tolak masukan baru. `reset` membuat sesi baru dengan UUID baru dan `seq` 0, mempertahankan preset. `destroy` bersifat final dengan `state: null` serta melepas listener, timer, mesh dan tekstur.

```text
SPAWN → WALK_TO_QUEUE → WAITING → ORDERING → RECEIVING
  → WALK_TO_SEAT → EATING → LEAVING → DESPAWN
```

Reservasi kursi sebelum berjalan, bebaskan saat meninggalkan meja. Beri poin sekali per `orderId` ketika `EATING` selesai. Jam simulasi dikendalikan server (`tick(100)` tiap 100 ms, maksimal 1000 ms per tick) agar FPS tidak mengubah hasil.

## Kontrak Server, Operator & Penyimpanan Lokal (`S04`)
Fastify mengikat loopback `127.0.0.1`. Operator memakai URL terminal dengan fragmen token acak (30 byte `base64url` agar muat dalam 80 kolom). Browser memindahkannya ke `sessionStorage`. Semua `POST` kontrol memakai `Bearer` dan JSON (maksimal 100 `POST/detik`, batas payload 8192 byte). Pengecualian `POST /api/display` tanpa token: JSON maksimal 512 byte, wajib origin sesuai host, maksimum 32 laporan/detik. Kode `400` payload salah, `401` token salah, `403` host/origin asing, `409` transisi tidak sah, `429` pembatasan laju.

| Endpoint | Body | Dampak |
|---|---|---|
| `GET /health` | — | Status server `{result:'ok'}` |
| `GET /game`, `GET /game.html`, `GET /game/:gameId`, `GET /dashboard` | — | Halaman overlay game aktif/spesifik (`Cache-Control: no-store`) & kontrol operator |
| `WS /ws` | — | Snapshot `{version:1,sessionId,seq,gameId,status,state}` |
| `POST /api/operator` | `{}` | Mengembalikan `gameId`, `gameTitle`, `games`, `mode`, `connection`, `preset`, `sessionId`, `displays`, `linkMode`, `dailyCoins` |
| `POST /api/config` | `{mode,tikPort?,preset}` | Hanya `ready` (ditolak `409` saat Siklus LIVE aktif). Ganti sumber (`simulator`/`tikfinity`), simpan preset, buat ulang sesi |
| `POST /api/game/switch` | `{gameId,force?}` | Ganti game aktif tanpa restart (ditolak `409` saat Siklus LIVE aktif atau `running` tanpa `force`) |
| `POST /api/session/{start,pause,resume,reset,close}` | `{}` | Transisi lifecycle sesi |
| `POST /api/simulate` | `{sessionId,event}` | Hanya mode dan sumber `simulator` |
| `POST /api/simulate/tikfinity-frame` | `{sessionId,frame}` | Hanya mode simulator; memvalidasi frame flat TikFinity v1 melalui mapper produksi, lalu mengirim event berlabel sumber `simulator` ke dispatch game yang sama |
| `POST /api/recording` | Binary `video/webm` (`<= 25 MB`) | Hanya loopback + `Bearer` + mode `simulator`; simpan ke `recordings/<gameId>/latest-eval.webm` |
| `GET /tts/:id.mp3` | — | Klip audio MP3 TTS hasil sintesis server (`^[a-f0-9-]{36}$`, *read-only*, diizinkan di tunnel) |

`SQLite` bawaan Node 24 (`node:sqlite`) menyimpan preset per-`gameId` (`<gameId>/v1` dan `<gameId>/audio-v1`) termasuk aturan live/TTS dan audio. Skor, pelanggan dan ucapan hanya di memori sesi; koin harian tersimpan permanen di `daily_coin_ledger`. Mode bawaan tanpa flag eksplisit kembali ke simulator setelah restart.

## Target Pengujian Penerimaan Penuh (`U09` 60 Menit & Beban)
Uji 60 menit penuh bersama TikTok LIVE Studio (`U09`: pantau RAM dan FPS, target minimal 30 FPS pada PC target). Batas saat ini 30 pelanggan nyata + sampai 15 NPC; kualitas tidak menaikkan kapasitas. Target High 60 FPS dengan 40–60 karakter adalah aspirasi, belum bukti kemampuan beta. `E1` mengukur p95 < 250 ms pada 100/500/1000 kiriman dalam 60 detik, bukan pelanggan atau koneksi serentak; penolakan `full` tetap dicatat. Lihat [PERFORMANCE.md](../PERFORMANCE.md). Bukti U09 lama 37 menit belum meluluskan kandidat integrasi.
