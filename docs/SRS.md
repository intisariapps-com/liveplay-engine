# LivePlay • SRS dan blueprint v0.9.0-beta.5
Spesifikasi target. Lihat [STATUS.md](STATUS.md) untuk bukti pengujian aktual.

## Peta Status SRS

| Kelompok | Bagian | Status |
|---|---|---|
| **Bagian I · Aktif (Sudah Diimplementasikan)** | Arsitektur & batas komponen | Aktif |
| | Kontrak event, sesi & beta (`S01–S04`, `1A`) | Aktif |
| | Monitor terminal & akses operator (`Beta 4`) | Aktif |
| | Suasana warung sinkron (`Beta 3` + visual 3D) | Aktif |
| | Monitor tampilan (`Phase 10A` / `S09`) & Kendali koki (`10B–10C`) | Aktif |
| | Aturan live (`POST /api/live`), NPC bebas (`0–15`) & kata `bakso`/`baso` | Aktif |
| | Tumpukan mangkuk, meja tumpah & inspeksi (`S11`, `S11.2`) | Aktif |
| | Zona aman 9:16 ([UI-UX.md](UI-UX.md)) & Tunnel (`--tunnel`) | Aktif |
| **Bagian II · Mendatang (Belum Diimplementasikan)** | `S12` · Ucapan terima kasih spesifik & 4 animasi 3D gift | Usulan |
| | `S08` · Antrean 10 posisi & perintah `keluar` ([SRS-ANTREAN.md](SRS-ANTREAN.md)) | Terkunci (`U01–U10`) |
| | `S05` (Penuh) · Skema Prisma & histori lintas sesi | Rencana |
| | `S06` (Penuh) · Moderasi lanjut & TTS | Rencana |
| | `S07` · Hiburan penonton ([GDD-BACKLOG.md](GDD-BACKLOG.md)) & `P08` | Ditunda |

---

# Bagian I · Spesifikasi Aktif (Sudah Diimplementasikan)

## Batas komponen
Modular monolith TypeScript dalam workspace pnpm. Satu proses Node.js lokal memegang kebenaran sesi. Browser boleh terputus tanpa mengulang pesanan.

    Simulator / TikFinity → adapter → validasi → deduplikasi → kebijakan beban
                                           ↓
    Dashboard React → Fastify → sesi → plugin aktif → snapshot → WebSocket → renderer
                                  ↓                                          ↓
                             node:sqlite                             OBS / LIVE Studio

- `apps/server` merangkai modul. Hanya adapter mengetahui format vendor. Simulator memakai jalur validasi yang sama. Dashboard React mengirim perintah operator. Renderer Three.js hanya menampilkan state, memakai geometri/GLB lokal.
- `packages/game-sdk` mendefinisikan tipe bersama. `packages/core` bergantung pada SDK. `games/*` hanya memakai SDK dan layanan yang disuntikkan. Larang impor game konkret dari `core`. Daftar plugin tepercaya saat build. Jangan memuat kode dari komentar atau URL pengguna.

## Kontrak event dan sesi (`S01–S03`)
`S01` (P01–02) Contoh masukan internal:

    {"id":"e1","type":"COMMENT","source":"simulator","user":{"id":"42","username":"Budi"},"data":{"message":"bakso 1"},"timestamp":1780000000000}

Waktu Unix milidetik. ID event dan pemain wajib stabil dalam sumber. Adapter menetapkan `source`. Nama hanya untuk tampilan. Batas awal dalam unit UTF-16 adalah 128 untuk ID, 64 untuk nama dan 280 untuk pesan. Validasi sebelum mencatat ID. Kunci deduplikasi adalah pasangan sumber dan ID event dalam satu sesi untuk 4096 event valid terakhir. Deduplikasi pesanan memakai sumber dan ID pemain. Antrean FIFO awal 30 tempat. Tolak bila penuh dan laporkan alasannya.

`S02` (P04, P06) Union mencakup `LIKE {count}`, `FOLLOW {}`, `GIFT {giftId,count,streakId,final}`, `JOIN` dan `SHARE`. Hitungan bilangan bulat positif. Untuk streak kumulatif hitung sekali saat `final` dengan kunci sesi, pemain dan streak. Pisahkan sesi simulator dan LIVE.

`S03` (P03, P05, P08) Siklus `initialize → start → pause/resume → reset` atau `destroy`. Saat `pause` bekukan waktu simulasi dan tolak masukan baru. `reset` membuat sesi baru dengan UUID baru dan `seq` 0, mempertahankan preset. `destroy` bersifat final dengan `state: null` serta melepas listener, timer, mesh dan tekstur.

    SPAWN → WALK_TO_QUEUE → WAITING → ORDERING → RECEIVING
      → WALK_TO_SEAT → EATING → LEAVING → DESPAWN

Reservasi kursi sebelum berjalan, bebaskan saat meninggalkan meja. Beri poin sekali per `orderId` ketika `EATING` selesai. Jam simulasi dikendalikan server (`tick(100)` tiap 100 ms, maksimal 1000 ms per tick) agar FPS tidak mengubah hasil.

## Kontrak server, operator & penyimpanan lokal (`S04`)
Fastify mengikat loopback `127.0.0.1`. Operator memakai URL terminal dengan fragmen token acak (30 byte `base64url` agar muat dalam 80 kolom). Browser memindahkannya ke `sessionStorage`. Semua `POST` memakai `Bearer` dan JSON (maksimal 100 `POST/detik`, batas payload 8192 byte). Kode `400` payload salah, `401` token salah, `403` host/origin asing, `409` transisi tidak sah, `429` pembatasan laju.

| Endpoint | Body | Dampak |
|---|---|---|
| `GET /health` | — | Status server `{result:'ok'}` |
| `GET /game`, `GET /dashboard` | — | Halaman overlay & kontrol operator |
| `WS /ws` | — | Snapshot `{version:1,sessionId,seq,gameId,status,state}` |
| `POST /api/operator` | `{}` | Mengembalikan `mode`, `connection`, `preset`, `sessionId`, `displays` |
| `POST /api/config` | `{mode,preset}` | Hanya `ready`. Ganti sumber (`simulator`/`tikfinity`), simpan preset, buat ulang sesi |
| `POST /api/session/{start,pause,resume,reset}` | `{}` | Transisi lifecycle sesi |
| `POST /api/simulate` | `{sessionId,event}` | Hanya mode dan sumber `simulator` |

`SQLite` bawaan Node 24 (`node:sqlite`) menyimpan preset warung dan audio. `LIKE` memperpanjang uap hingga 8 detik, `FOLLOW` mengaktifkan lampu 10 detik, `GIFT` final memicu hujan maksimal 10 detik. `JOIN` dan `SHARE` diabaikan.

## Monitor terminal & akses operator (`Beta 4`)
Server mencetak sumber, status sesi, koneksi Desktop, serta ringkasan per 15 detik tanpa nama, isi chat atau ID (maksimal 12 baris rincian per interval). URL pribadi tidak dicetak jika `stdin`/`stdout` dialihkan. Perintah terminal interaktif: `link`, `status`, `bersih`, `tunnel`, `bantuan`, `Ctrl+C`. Saat token ditolak, dashboard mengunci panel *Sumber & pengaturan* dan memulihkan akses saat fragmen token baru dibuka di tab yang sama.

## Suasana warung sinkron (`Beta 3` + Visual 3D)
`POST /api/ambience` dilindungi token operator dan menerima `{mode,volume}`. Mode `auto`, `pagi`, `warung`, `angin`, `malam`, `hujan`, `petir` atau `off`. Volume bilangan bulat `0–100` (bawaan `auto` dan `30`). Jam server memutar siklus 60 detik `warung`, 30 detik `angin`, 30 detik `hujan`, 20 detik `petir`, 30 detik `malam`, 30 detik `pagi`. `Pause` membekukan jam; `Reset` mengembalikan jam ke nol tanpa menghapus pilihan.

Browser `/game` menyelaraskan pencahayaan 3D, warna langit, lampu warung otomatis (`malam`/`hujan`/`petir`), rintik hujan, dan kilat singkat dengan `state.ambience.scene` sambil memutar klip audio lokal dengan transisi 1,2 detik (fallback ke klip terdekat bila aset opsional belum tersedia, serta efek petir Web Audio yang mematuhi volume dan jeda). Pratinjau iframe dibisukan.

## Monitor tampilan & kendali host (`Phase 10A–10C`, `S09`)
- `POST /api/display` menerima `DisplayReport` per 2 detik (tanpa token/identitas penonton) untuk memantau kesehatan `game` vs `preview` secara terpisah (`healthy`, `waiting`, `hidden`, `stalled` >= 8 dtk, `stale` >= 8 dtk, `disconnected`).
- `state.activity` (`idle` / `serving`) dihitung dari pelanggan nyata.
- `POST /api/host` menerima `{sessionId,requestId,action}` (`cook` atau `clean`, menyimpan 256 `requestId` terakhir). Memasak: 2 dtk persiapan + 5 dtk masak + 2 dtk selesai; membersihkan loket/meja: 4 dtk + 2 dtk selesai.

## Aturan live, NPC bebas & perluasan kata (`POST /api/live`)
`POST /api/live` dilindungi token operator dan dapat dipanggil saat sesi `ready`, `running`, maupun `paused` tanpa mereset sesi/skor, menerima:
- `cooldown` (`0–120` detik), `npc` (boolean opsional), `npcCount` (`0–15`), `maxBowls` (`0–15`, `0` = mati), `autoCleanSec` (`0–60`, `0` = manual).
- **Prioritas NPC**: `npcCount` `0–15` (jeda kedatangan `1,5 detik`) boleh mengisi kekosongan selama pelanggan nyata `< 3` dan tidak ada meja tumpah; pelanggan nyata selalu didahulukan di loket (`WAITING → ORDERING`), tidak pernah ditolak `full` karena NPC, dan NPC tidak mendapat skor atau identitas penonton.
- **Pencocokan komentar pesanan (`phrases.ts`)**: seluruh komentar yang mengandung variasi `bakso` atau `baso` beserta imbuhannya (misal `beli bakso`, `mau baso`, `baksonya`, `ngebakso`, `baksooo`, `pesan baso 1`) diterima sebagai pesanan, kecuali bila disertai angka selain `1` (misal `bakso 2`). Kata diblokir dan perintah `bersih` tetap diperiksa lebih dahulu.

## Tumpukan mangkuk, meja berantakan & zona aman 9:16 (`S11`, `S11.2`)
- Setiap meja (`0–3`) mencatat `{bowls,spilled}` di `state.tables`. Ketika `maxBowls > 0`, setiap pelanggan selesai makan di meja `i` menambah `bowls[i]`; saat mencapai `maxBowls`, `spilled[i]` menjadi `true` dan penempatan kursi berhenti sampai meja dibersihkan.
- Pemilihan kursi untuk semua pelanggan memprioritaskan meja kosong tidak tumpah dengan `bowls` paling sedikit (bergiliran *round-robin*) agar keempat meja terpakai merata.
- Komentar `bersih` (tanpa poin) atau tombol host *Bersihkan meja*: membersihkan meja bermangkuk terbanyak; bila semua meja bersih (`bowls === 0`), koki masuk fase `inspect` (4,8 dtk) memeriksa meja `0–3` satu per satu, menahan penempatan kursi sementara, dan menampilkan gerutu jenaka ramah siaran dari `phrases.ts`.
- **Zona aman 9:16 TikTok LIVE ([UI-UX.md](UI-UX.md))**: papan 3D warung di `10%–19%`, `#score` di `top: 3.5%`, `#call` di `bottom: 19%`, `.table-alert` di `top: 34%`, `.label`/`.label.npc` mengikuti karakter, `#enable-sound` di `bottom: 2%`.

## Dukungan Cloudflare Tunnel (`--tunnel`)
Opsi `--tunnel` (`npm run start:tunnel` atau perintah `tunnel`) menjalankan `cloudflared`. Melalui header `x-forwarded-proto: https`, server hanya mengizinkan path baca-saja `/game`, `/game.js`, `/game.css`, `/warung.mp3`, `/angin.mp3`, `/hujan.mp3`, `/ws`, serta `POST /api/display` (origin HTTPS sama); `/dashboard` dan seluruh API kontrol tetap `403 Forbidden`. Untuk URL permanen gunakan Named Tunnel (`CLOUDFLARED_TOKEN` & `LIVEPLAY_TUNNEL_URL`); untuk pengembangan tanpa mengganti URL LIVE Studio, jalankan `cloudflared` di proses terpisah dari `cli.ts` (`node --watch` hanya untuk dev, bukan LIVE nyata).

---

# Bagian II · Spesifikasi Mendatang & Ditunda (Belum Diimplementasikan)

## `S12` · Ucapan terima kasih spesifik & 4 animasi 3D gift (Usulan)
Ucapan terima kasih spesifik ditampilkan langsung di layar `/game` melalui `state.thanks` (`{kind: 'FOLLOW'|'GIFT'|'LIKE'|'SHARE', username: string, giftName?: string, count?: number}`), dikelola di `games/warung-bakso/phrases.ts`, mematuhi kata diblokir, tampil 3–4 detik (membeku saat jeda, hilang saat reset), dengan *cooldown* `LIKE` agar tidak spam, dan ditempatkan di zona aman [UI-UX.md](UI-UX.md).

Adaptor `packages/connectors/tikfinity` akan meneruskan `giftName` opsional (`<= 40` karakter) di samping `giftId` (diuji gratis via simulasi TikFinity Desktop tanpa modal gift berbayar). `games/warung-bakso/gifts.ts` memetakan `giftName`/`giftId` ke 4 kategori animasi 3D:
1. `flower` (`rose`, `mawar`, `flower`, `heart`, `love`, `5655`): hujan kelopak/hati merah muda dan pendar hangat singkat.
2. `coffee` (`coffee`, `kopi`, `tea`, `teh`, `ice cream`): uap panci mengepul deras dan koki lebih bersemangat sementara.
3. `party` (`galaxy`, `universe`, `lion`, `car`, `unicorn`, `swan`, `fireworks`, `5269`, `5879`, `6064`): lampu pesta warna-warni, hujan bakso perayaan, dan ekspresi gembira koki.
4. `rain` (`doughnut`, `donat`, `gg`, `tiktok`, serta *fallback* bawaan): hujan bakso 3D standar.

## `S08` · Antrean 10 posisi & perintah `keluar` (Terkunci hingga `U01–U10` lulus)
[Lampiran S08](SRS-ANTREAN.md) merinci batas sepuluh orang yang terlihat mengantre, reservasi empat bangku, jam makan (8 dtk teguran, 15 dtk keluar otomatis), perintah `keluar`, serta pengingat pemilik kedai. Tetap nonaktif secara bawaan sampai stabilisasi beta (`U01–U10` termasuk `U09` 60 menit) lulus.

## `S05` & `S06` Penuh · Prisma, histori lintas sesi & TTS (Rencana jangka panjang)
- `S05`: Migrasi ke skema Prisma penuh (`players`, `games`, `sessions`, `orders`, `player_game_stats`, `rewards`) untuk ranking dan histori lintas sesi.
- `S06`: Moderasi lanjut, kebijakan retensi log 7 hari, dan peningkatan Text-to-Speech (TTS):
  - *Status saat ini*: `apps/renderer/tts.ts` memakai Web Speech API browser (`window.speechSynthesis`, `id-ID`, toggle opsional `tts` di aturan langsung).
  - *Pertimbangan arsitektur*: Komunikasi TikFinity → LivePlay bersifat satu arah (LivePlay tidak mengirim teks layar balik ke TikFinity), sehingga TTS eksternal TikFinity tidak mengetahui teks internal game maupun status `Jeda`/`Kata diblokir`. Untuk suara yang lebih natural dan bervariasi/acak (misalnya bergantian antar suara neural Bahasa Indonesia) sambil tetap satu jalur audio `/game`, `S06` penuh dapat menambahkan generator **Neural TTS di backend**.

## `S07` & Fase 9 · Hiburan penonton & katalog game kedua (Ditunda)
[Lampiran GDD](GDD-BACKLOG.md) menyimpan usulan hiburan penonton (kucing, UFO, dinosaurus, acara komunitas) dan Fase 9 katalog game kedua (`P08`). Ditunda hingga seluruh beta game pertama stabil.

## Target pengujian penerimaan penuh (`U09` 60 menit & beban)
Uji 60 menit penuh bersama TikTok LIVE Studio (`U09`: pantau RAM dan FPS — target Low 30 FPS 10–15 karakter, Medium 30–60 FPS 20–30, High 60 FPS 40–60) serta uji p95 < 250 ms pada 100/500/1000 pemain (`E1`).
