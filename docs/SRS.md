# LivePlay • SRS dan blueprint v0.9.0-beta.7.4
Bagian I mendeskripsikan kontrak implementasi terintegrasi; Bagian II menyimpan target mendatang. Status aktif tidak berarti UAT lulus. Lihat [STATUS.md](STATUS.md) untuk bukti pengujian aktual.

### Revisi UI Beta 7.4 (P09–P10)

Dashboard simulator memakai `V3_GIFTS` yang sama dengan resolver untuk 13 tombol uji; label panel menegaskan aksi khusus V3 dan harga LIVE belum terverifikasi. Overlay menampilkan paling banyak tiga baris menu per halaman. Halaman berganti tiap 8 detik waktu renderer hanya saat sesi berjalan tanpa gift/ucapan aktif, antrean gift atau subtitle; halaman berhenti saat adegan aktif. Bidang spotlight gift menampilkan jumlah `giftQueue.pending` tanpa membuat panel ketiga. Dua kartu menu–porsi tetap sejajar pada 270×480 dan 1080×1920. Mode TikFinity memakai label generik `Gift LIVE · Reaksi warung`, bukan klaim semua gift menghasilkan hujan bakso. Bentuk snapshot tidak berubah dari Beta 7.3; katalog gift akun/harga tetap belum lulus verifikasi.

### Revisi antrean Beta 7.3 (P10)

`state.thanks.eventId?` menandai gift final yang sedang ditampilkan agar dua gift identik dari pengirim sama tetap menghasilkan dua adegan dan dua ucapan TTS. `state.giftReceipt?` berisi `{eventId,username,giftName,count,status}` untuk gift terakhir yang diterima, dengan status `playing|queued|compact|completed`. Status `compact`/`completed` kedaluwarsa setelah 5 detik waktu sesi. `state.giftQueue?` berisi jumlah `pending` (maksimum 20) dan akumulasi `compact` pada sesi ini. Field ini opsional sehingga pembaca snapshot v1 lama tetap kompatibel; envelope v1 tidak berubah. Hanya gift final yang lolos validasi, moderasi, filter preset dan deduplikasi core masuk antrean. Gift ke-22 dan seterusnya saat penuh tetap diterima tetapi diringkas, bukan dijanjikan adegan individual. Durasi tiap adegan 3,5–10 detik menurut jumlah gift; gift baru tidak memotong adegan aktif. Follow/like/share tetap memicu mekaniknya, tetapi ucapan sosial terbaru menunggu sampai antrean gift selesai. Jeda membekukan timer; reset membuat antrean baru; snapshot reconnect memuat status aktif/pending. Tampilan status ringkas pada HUD serta katalog gift LIVE masih target task berikutnya.

### Revisi katalog Beta 7.2 (P09)

`games/warung-bakso/gifts.ts` adalah satu sumber 13 konsep gift V3 untuk simulator dan resolver. Pencocokan ID/alias persis setelah normalisasi spasi dan huruf; ID yang dikenal mendahului nama yang bertentangan. Alias kategori lama dan Doughnut tetap diterima; gift tidak dikenal memakai `rain`/Hujan bakso. Konsep V3 yang belum mempunyai koreografi khusus sementara memakai salah satu empat efek aktual; label konsep tersebut belum masuk menu overlay. Snapshot `state.giftMenu?` tetap bentuk v1. Pada mode simulator menu menunjukkan tiga efek aktual atau filter preset; pada mode TikFinity menu memakai label generik `Gift LIVE → Reaksi warung` sejak Beta 7.4, tanpa nama/ID/harga akun yang belum diverifikasi. Mode diberikan ke plugin game melalui argumen `create(..., mode?)`; plugin lain boleh mengabaikannya. Katalog LIVE dan harga belum lulus verifikasi.

### Revisi UI Beta 7.1 (P04–P05, P07, P09 sebagian)

`state.giftMenu?` adalah daftar `{gift,action}` opsional dari game aktif. Warung Bakso menampilkan Rose/Bunga, Coffee/Pusaran, Galaxy/Konfeti; jika preset `giftId` terisi, hanya gift itu dengan kategori efek yang diselesaikan resolver lama. Ini **contoh reaksi efek aktif**, belum katalog gift/ID/harga LIVE terverifikasi. Renderer memakai `textContent`, menempatkan menu dan tiga porsi teratas dalam dua kartu sejajar; status antrean rinci tidak lagi tampil pada overlay. Event dan snapshot envelope tetap versi 1 karena field baru opsional.

`ttsClip.text?` menambahkan teks ucapan yang sudah dinormalisasi pada klip Neural. Renderer hanya menampilkan subtitle klip saat pemutaran dimulai, lalu menghapusnya pada akhir/error/jeda/reset. Saat TTS mati, pesan koki dari state tetap tampil pada bidang yang sama. Satu bidang pesan terpusat memprioritaskan subtitle yang sedang diputar, kemudian gift, alert permainan, baru status masak. Ini belum menyelesaikan antrean apresiasi gift saat event beruntun (target Beta 8 P10). Paket sumber/portabel naik ke `0.9.0-beta.7.1`; kontrak ini diuji oleh `tests/ui-symmetry.test.ts`, tes HUD/TTS, dan render Chromium sintetis.

Arahan produk terbaru (26 Desember 2026): [audit gift dan rencana Beta 8 → Beta 9 → RC1](GIFT-UX-AUDIT.md), terkait P04, P07, P09–P11. Menu gift, antrean apresiasi dan delapan koreografi dalam laporan masih target, bukan kontrak aktif. Implementasi harus memperbarui skema/versi/tes bila kontrak berubah. Catatan selisih: pemetaan aktif masih empat kategori berbasis substring, preset `giftId` adalah filter satu ID; belum merupakan katalog pemetaan yang dapat diedit.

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
| | `S12` · Ucapan terima kasih & 4 kategori animasi gift | Aktif; UAT gift nyata belum lengkap |
| | `S06` sebagian · TTS Web Speech API opsional | Aktif; suara perangkat perlu UAT |
| | `S13` · Papan menu, status antrean dan peringkat ([SRS-HUD-WARUNG.md](SRS-HUD-WARUNG.md)) | Aktif pada `/game` (1 menu bakso) |
| | `S15` · Koreografi animasi hidup, balon bicara & lampu milestone ([SRS-ANIMASI-HIDUP.md](SRS-ANIMASI-HIDUP.md)) | Aktif terintegrasi (`S15.0–S15.7`); perlu UAT LIVE |
| **Bagian II · Mendatang (Belum Diimplementasikan)** | `S10` · Pemetaan event TikFinity tambahan ([SRS-TIKFINITY.md](SRS-TIKFINITY.md)) | Riset; adapter saat ini empat jenis event |
| | `S08` · Antrean 10 posisi & perintah `keluar` ([SRS-ANTREAN.md](SRS-ANTREAN.md)) | Terkunci (`U01–U10`) |
| | `S05` (Penuh) · Skema Prisma & histori lintas sesi | Rencana |
| | `S06` (Penuh) · Moderasi lanjut & Neural TTS backend | Rencana |
| | `S07` · Hiburan penonton ([GDD-BACKLOG.md](GDD-BACKLOG.md)) & `P08` | Ditunda |
| | `S14` · Suasana hidup, audio tenang dan bersih otomatis ([SRS-SUASANA-OTOMATIS.md](SRS-SUASANA-OTOMATIS.md)) | Sebagian aktif; tahap verifikasi UAT |

---

# Bagian I · Spesifikasi Aktif (Sudah Diimplementasikan)

## Batas komponen
Modular monolith TypeScript dalam workspace pnpm. Satu proses Node.js lokal memegang kebenaran sesi. Browser boleh terputus tanpa mengulang pesanan.

    Simulator / TikFinity → adapter → validasi → deduplikasi → kebijakan beban
                                           ↓
    Dashboard React → Fastify → sesi → plugin aktif → snapshot → WebSocket → renderer
                                  ↓                                          ↓
                             node:sqlite                             OBS / LIVE Studio

- `apps/server` merangkai modul melalui katalog multi-game `games/registry.ts` berbasis `gameId` unik (default `'warung-bakso'`). Hanya adapter mengetahui format vendor. Simulator memakai jalur validasi yang sama. Dashboard React mengirim perintah operator. Renderer Three.js hanya menampilkan state, memakai geometri/GLB lokal.
- `packages/game-sdk` mendefinisikan tipe bersama. `packages/core` bergantung pada SDK. `games/*` hanya memakai SDK dan layanan yang disuntikkan. Larang impor game konkret dari `core`. Daftar plugin tepercaya saat build. Jangan memuat kode dari komentar atau URL pengguna.

## Kontrak event dan sesi (`S01–S03`)
`S01` (P01–02) Contoh masukan internal:

    {"id":"e1","type":"COMMENT","source":"simulator","user":{"id":"42","username":"Budi"},"data":{"message":"bakso 1"},"timestamp":1780000000000}

Waktu Unix milidetik. ID event dan pemain wajib stabil dalam sumber. Adapter menetapkan `source`. Nama hanya untuk tampilan. Batas awal dalam unit UTF-16 adalah 128 untuk ID, 64 untuk nama dan 280 untuk pesan. Validasi sebelum mencatat ID. Kunci deduplikasi adalah pasangan sumber dan ID event dalam satu sesi untuk 4096 event valid terakhir. Deduplikasi pesanan memakai sumber dan ID pemain. Antrean FIFO awal 30 tempat. Tolak bila penuh dan laporkan alasannya.

`S02` (P04, P06) Union mencakup `LIKE {count}`, `FOLLOW {}`, `GIFT {giftId,giftName?,count,streakId,final}`, `JOIN {}` dan `SHARE {}`. `giftName` opsional, tidak kosong, maksimal 40 unit UTF-16; core menolak tipe/nilai salah sebelum deduplikasi. Hitungan bilangan bulat positif. Untuk streak kumulatif hitung sekali saat `final` dengan kunci sumber, pemain, streak dan gift dalam sesi (4096 kunci terakhir). Adapter TikFinity memetakan `chat`, `like`, `follow`, `gift`; `JOIN`/`SHARE` tersedia di simulator tetapi belum dipetakan adapter. Pisahkan sesi simulator dan LIVE. Snapshot tetap `version:1`; tambahan field opsional kompatibel dengan konsumen lama.

`S03` (P03, P05, P08) Siklus `initialize → start → pause/resume → reset` atau `destroy`. Saat `pause` bekukan waktu simulasi dan tolak masukan baru. `reset` membuat sesi baru dengan UUID baru dan `seq` 0, mempertahankan preset. `destroy` bersifat final dengan `state: null` serta melepas listener, timer, mesh dan tekstur.

    SPAWN → WALK_TO_QUEUE → WAITING → ORDERING → RECEIVING
      → WALK_TO_SEAT → EATING → LEAVING → DESPAWN

Reservasi kursi sebelum berjalan, bebaskan saat meninggalkan meja. Beri poin sekali per `orderId` ketika `EATING` selesai. Jam simulasi dikendalikan server (`tick(100)` tiap 100 ms, maksimal 1000 ms per tick) agar FPS tidak mengubah hasil.

## Kontrak server, operator & penyimpanan lokal (`S04`)
Fastify mengikat loopback `127.0.0.1`. Operator memakai URL terminal dengan fragmen token acak (30 byte `base64url` agar muat dalam 80 kolom). Browser memindahkannya ke `sessionStorage`. Semua `POST` kontrol memakai `Bearer` dan JSON (maksimal 100 `POST/detik`, batas payload 8192 byte). Pengecualian `POST /api/display` tanpa token: JSON maksimal 512 byte, wajib origin sesuai host, maksimum 32 laporan/detik. Kode `400` payload salah, `401` token salah, `403` host/origin asing, `409` transisi tidak sah, `429` pembatasan laju.

| Endpoint | Body | Dampak |
|---|---|---|
| `GET /health` | — | Status server `{result:'ok'}` |
| `GET /game`, `GET /game/:gameId`, `GET /dashboard` | — | Halaman overlay game aktif/spesifik & kontrol operator |
| `WS /ws` | — | Snapshot `{version:1,sessionId,seq,gameId,status,state}` |
| `POST /api/operator` | `{}` | Mengembalikan `gameId`, `gameTitle`, `games`, `mode`, `connection`, `preset`, `sessionId`, `displays` |
| `POST /api/config` | `{mode,preset}` | Hanya `ready`. Ganti sumber (`simulator`/`tikfinity`), simpan preset, buat ulang sesi |
| `POST /api/session/{start,pause,resume,reset}` | `{}` | Transisi lifecycle sesi |
| `POST /api/simulate` | `{sessionId,event}` | Hanya mode dan sumber `simulator` |
| `POST /api/recording` | Binary `video/webm` (`<= 25 MB`) | Hanya loopback + `Bearer` + mode `simulator`; simpan ke `recordings/<gameId>/latest-eval.webm` |
| `GET /tts/:id.mp3` | — | Klip audio MP3 TTS hasil sintesis server (`^[a-f0-9-]{36}$`, *read-only*, diizinkan di tunnel) |

`SQLite` bawaan Node 24 (`node:sqlite`) menyimpan preset per-`gameId` (`<gameId>/v1` dan `<gameId>/audio-v1`) termasuk aturan live/TTS dan audio. Skor, pelanggan dan ucapan hanya di memori sesi. `LIKE` memperpanjang uap hingga 8 detik, `FOLLOW` mengaktifkan lampu 10 detik, `GIFT` final memicu kategori efek S12 maksimal 10 detik. `SHARE` memicu ucapan, `JOIN` diabaikan. Mode bawaan tanpa flag eksplisit kembali ke simulator setelah restart.

## Monitor terminal, otomasi CLI & akses operator (`Beta 4` + Multi-Game CLI)
### Dashboard evaluasi simulator (Beta 7, P07 / S04, S06, S09)
- Simulator memakai 36 nama sintetis dan 12 variasi pesanan; burst 10 pemain unik menghindari pelanggan aktif dan mencakup reguler/pedas/jumbo. Form awal tetap Budi / bakso 1. Auto-ganti dapat dimatikan; aksi emote/keluar mempertahankan sasaran.
- Suara pratinjau menerima pesan hanya dari parent dengan origin yang sama. Tab mandiri meminta status pemilik suara saat dibuka; setiap pratinjau melepaskan klaimnya ketika dimatikan/ditutup normal. Koordinasi hanya untuk origin dan profil browser yang sama, bukan OBS/LIVE Studio atau origin tunnel. Gunakan satu pratinjau bersuara; pemulihan setelah proses browser crash belum dijamin.
- Rekam Dashboard meminta izin berbagi tab, termasuk audio bila tersedia, dan wajib berhasil memotong iframe melalui Region Capture. Kegagalan crop membatalkan capture; tidak ada fallback rekaman seluruh tab. Maksimum 20 detik; Stop menyimpan, pembatalan/unmount/pergantian ke LIVE membuang hasil. Dukungan rekaman suara Web Speech bergantung browser dan perlu UAT.
- Pengecualian body JSON: `POST /api/recording` menerima `video/webm` maksimal 25 MiB, memeriksa panjang dan signature EBML (bukan validasi decode penuh), menolak header proxy, token salah dan mode LIVE. Menyimpan latest serta paling banyak lima arsip lokal per game; Git mengabaikan `recordings/`. Kegagalan simpan menyediakan unduhan lokal.

Server mencetak `gameId`/judul game, sumber, status sesi, koneksi Desktop, serta ringkasan per 15 detik tanpa nama, isi chat atau ID (maksimal 12 baris rincian per interval). URL pribadi tidak dicetak jika `stdin`/`stdout` dialihkan.
- **Argumen CLI (`apps/server/cli-args.ts`)**: menerima `[gameId]` atau `--game=<id>`, `startGame` / `--autostart` (mulai sesi otomatis), `open` / `--open` (buka URL dashboard pribadi pada TTY interaktif), `copy` / `--copy` (salin URL tunnel `/game` ke clipboard Windows), `--tunnel`, serta `tikfinity` / `--mode=tikfinity` (opsional eksplisit).
- **Perintah terminal interaktif**: `mulai`, `jeda`, `lanjut`, `reset`, `link`, `status`, `bersih`, `tunnel`, `bantuan`, `Ctrl+C`. Saat token ditolak, dashboard mengunci panel *Sumber & pengaturan* dan memulihkan akses saat fragmen token baru dibuka di tab yang sama.
- **Rekaman evaluasi visual AI (`npm run record:eval [gameId]`)**: `scripts/record-eval.mjs` merekam tampilan `9:16` (WebGL 3D + DOM HUD) pada sesi simulator lokal ke `recordings/<gameId>/latest-eval.webm` (diabaikan Git).

## Suasana warung sinkron (`Beta 3` + Visual 3D)
`POST /api/ambience` dilindungi token operator dan menerima `{mode,volume}`. Mode `auto`, `pagi`, `warung`, `angin`, `malam`, `hujan`, `petir` atau `off`. Volume bilangan bulat `0–100` (bawaan `auto` dan `30`). Jam server memutar siklus 60 detik `warung`, 30 detik `angin`, 30 detik `hujan`, 20 detik `petir`, 30 detik `malam`, 30 detik `pagi`. `Pause` membekukan jam; `Reset` mengembalikan jam ke nol tanpa menghapus pilihan.

Browser `/game` menyelaraskan pencahayaan 3D, warna langit, lampu warung otomatis (`malam`/`hujan`/`petir`), rintik hujan, dan kilat singkat dengan `state.ambience.scene` sambil memutar klip audio lokal dengan transisi 1,2 detik. Pemetaan klip tetap: `pagi`/`warung` → `warung.mp3`, `angin`/`malam` → `angin.mp3`, `hujan`/`petir` → `hujan.mp3`; petir menambahkan efek Web Audio yang mematuhi volume dan jeda. Pratinjau iframe dibisukan secara bawaan (`data-playing="preview"`), namun dapat dinyalakan secara *opt-in* lokal dari tombol **Suara** di bawah Pratinjau Dashboard (`postMessage` *same-origin*) dengan koordinasi `BroadcastChannel('liveplay-audio-owner')` yang otomatis membisukan sementara tab `/game` mandiri di browser yang sama agar bebas gema dan bebas TTS ganda.

## Monitor tampilan & kendali host (`Phase 10A–10C`, `S09`)
- `POST /api/display` menerima `DisplayReport` per 2 detik (tanpa token/identitas penonton) untuk memantau kesehatan `game` vs `preview` secara terpisah (`healthy`, `waiting`, `hidden`, `stalled` >= 8 dtk, `stale` >= 8 dtk, `disconnected`).
- `state.activity` (`idle` / `serving`) dihitung dari pelanggan nyata.
- `POST /api/host` menerima `{sessionId,requestId,action}` (`cook` atau `clean`, menyimpan 256 `requestId` terakhir). Memasak: 2 dtk persiapan + 5 dtk masak + 2 dtk selesai; membersihkan loket/meja: 4 dtk + 2 dtk selesai.

## Aturan live, NPC bebas & perluasan kata (`POST /api/live`)
`POST /api/live` dilindungi token operator dan dapat dipanggil saat sesi `ready`, `running`, maupun `paused` tanpa mereset sesi/skor, menerima:
- `cooldown` wajib (bilangan bulat `0–120` detik); field lain opsional: `npc` (boolean), `npcCount` (bilangan bulat `0–15`), `maxBowls` (bilangan bulat `0–15`, `0` = mati), `autoCleanSec` (bilangan bulat `0–60`, `0` = manual), `tts` (boolean, bawaan `false`), `ttsEngine` (`'neural-edge' | 'browser'`, bawaan `'neural-edge'`), `queueS08` (boolean, bawaan `false`). Field asing ditolak. Perubahan disimpan ke SQLite, dikirim langsung ke klien termasuk saat jeda, dan dipertahankan setelah reset/restart.
- Kompatibilitas NPC: perubahan `npc` tanpa `npcCount` menetapkan jumlah `1` atau `0`. Jumlah efektif adalah `npcCount || (npc ? 1 : 0)`; untuk mematikan kirim `npc:false,npcCount:0` seperti dashboard. Menurunkan jumlah menghentikan kedatangan baru; NPC yang sudah ada tetap menyelesaikan alurnya.
- **Prioritas NPC**: `npcCount` `0–15` (jeda kedatangan `1,5 detik`) boleh mengisi kekosongan selama pelanggan nyata `< 3` dan tidak ada meja tumpah; pelanggan nyata selalu didahulukan di loket (`WAITING → ORDERING`), tidak pernah ditolak `full` karena NPC, dan NPC tidak mendapat skor atau identitas penonton.
- **Pencocokan komentar pesanan (`phrases.ts`)**: komentar yang mengandung variasi `bakso` atau `baso` beserta imbuhannya (misal `beli bakso`, `mau baso`, `baksonya`, `ngebakso`, `baksooo`, `pesan baso 1`) diterima sebagai pesanan. Penolakan kuantitas terbatas pada angka setelah kata utuh dan spasi, selain `1` (misal `bakso 2`); ini bukan parser kuantitas umum. Kata diblokir dan perintah `bersih` diperiksa lebih dahulu.

## Tumpukan mangkuk, meja berantakan & zona aman 9:16 (`S11`, `S11.2`)
- Setiap meja (`0–3`) mencatat `{bowls,spilled}` di `state.tables`. Ketika `maxBowls > 0`, setiap pelanggan selesai makan di meja `i` menambah `bowls[i]`; saat mencapai `maxBowls`, `spilled[i]` menjadi `true` dan penempatan kursi berhenti sampai meja dibersihkan.
- Pemilihan kursi untuk semua pelanggan memprioritaskan meja kosong tidak tumpah dengan `bowls` paling sedikit (bergiliran *round-robin*) agar keempat meja terpakai merata.
- Komentar tepat `bersih` (tanpa poin) atau tombol host *Bersihkan meja*: mendahulukan meja tumpah pertama menurut indeks; bila tidak ada, pilih meja bermangkuk terbanyak. Saat semua meja bersih, hanya komentar memicu `inspect` (4,8 dtk) memeriksa meja `0–3`, menahan penempatan kursi dan menampilkan gerutu dari `phrases.ts`; tombol host tetap menjalankan `clean` tanpa target (4 dtk + 2 dtk selesai). Aksi baru ditolak saat koki sibuk.
- `autoCleanSec` menghitung waktu simulasi hanya ketika koki idle untuk meja tumpah pertama, lalu memulai `clean`. Mangkuk dihapus setelah fase bersih 4 detik, dilanjut fase selesai 2 detik. Satu meja tumpah menahan seluruh penempatan kursi baru; pelanggan yang sudah duduk tetap makan. `maxBowls:0` mengosongkan seluruh mangkuk/tumpahan.
- **Zona aman 9:16 TikTok LIVE ([UI-UX.md](UI-UX.md))**: papan 3D warung di `10%–19%`, `#score` di `top: 3.5%`, `#call` di `bottom: 19%`, `.table-alert` di `top: 34%`, `.label`/`.label.npc` mengikuti karakter, `#enable-sound` di `bottom: 2%`.

## Dukungan Cloudflare Tunnel (`--tunnel`), Auto-Open App & Sinkronisasi Dashboard
Opsi `--tunnel` (`npm run start:tunnel` atau perintah `tunnel`) menjalankan `cloudflared`. Melalui header `x-forwarded-proto: https`, server hanya mengizinkan path baca-saja `/game`, `/game.js`, `/game.css`, `/warung.mp3`, `/angin.mp3`, `/hujan.mp3`, `/tts/:id.mp3`, `/ws`, serta `POST /api/display` (origin HTTPS sama); `/dashboard` dan seluruh API kontrol tetap `403 Forbidden`. Untuk URL permanen gunakan Named Tunnel (`CLOUDFLARED_TOKEN` & `LIVEPLAY_TUNNEL_URL`); untuk pengembangan tanpa mengganti URL LIVE Studio, jalankan `cloudflared` di proses terpisah dari `cli.ts` (`node --watch` hanya untuk dev, bukan LIVE nyata).

`cloudflared` adalah prasyarat eksternal, tidak dibundel dalam paket. CLI mencari `CLOUDFLARED_PATH`, lalu `%LOCALAPPDATA%/cloudflared/cloudflared.exe`, lalu PATH. `Ctrl+C` menghentikan proses tunnel yang dibuat CLI. Belum ada supervisor/restart otomatis tunnel. Pembatasan proxy berlaku berdasarkan header dan host, bukan hanya ketika flag `--tunnel` digunakan; konfigurasi Named Tunnel harus mempertahankan host publik agar API kontrol tetap ditolak.

- **Auto-Open Dashboard (`--open` / `--no-open`)**: `npm run start:tunnel` tidak membuka browser secara otomatis agar hemat CPU/GPU saat siaran LIVE Studio; tambahkan `open` (atau gunakan `npm run start:live`) bila ingin membuka `http://127.0.0.1:<port>/dashboard#token=...` dalam mode jendela aplikasi mandiri (`msedge.exe` / `chrome.exe` dengan `--app=`, *fallback* ke `openInBrowser`). Dapat juga dimatikan eksplisit dengan `--no-open`.
- **Sinkronisasi Tunnel ke Dashboard (`POST /api/operator` & `POST /api/tunnel`)**:
  - `POST /api/operator` menyertakan `tunnel?: { status: 'off'|'connecting'|'ready'|'error', url?: string, error?: string }`.
  - `POST /api/tunnel` (butuh `Bearer <token>` & host loopback, body `{ action: 'start'|'stop' }`) memungkinkan operator menyalakan/mematikan tunnel langsung dari tab **`Sumber & pengaturan`**.
- **Tata Letak Tab Dashboard**: Tab **`Utama`** fokus pada **Interaksi penonton** (mode `simulator`) / ringkasan koneksi TikFinity & tautan siaran (mode `tikfinity`) serta **Pelanggan aktif & Skor tertinggi**; kartu `Kendali koki` dan `Monitor tampilan` (OBS) tidak lagi dirender di tab **`Utama`** (pelaporan `/api/display` tetap berjalan untuk anti-gema TTS dan ditampilkan ringkas pada header & kartu **`Tautan Siaran (LIVE Studio) & Tunnel`** di tab **`Sumber & pengaturan`**). Panel pratinjau kanan menyediakan tombol **`Sembunyikan`** / **`Tampilkan`** untuk menonaktifkan `<iframe>` WebGL 3D saat hemat CPU serta memprioritaskan URL Tunnel pada tombol salin bila `tunnel.status === 'ready'`.
- **Evaluasi Komentar Anonim (`apps/server/chat-eval.ts`)**: setiap komentar (`COMMENT`) diagregasi di memori secara anonim (tanpa `user.id`/`username`, dengan penyamaran `@mention` menjadi `@penonton`) untuk menghitung Top kata/frasa pada `other` (*Bukan perintah bakso*) dan `accepted`. Penulisan berkas lokal `logs/chat-eval-<gameId>.jsonl` (maks 5 MB, diabaikan oleh Git) aktif secara bawaan di CLI (dapat dimatikan dengan `--no-eval-chat` atau perintah terminal `eval off`, dan dinyalakan kembali lewat `--eval-chat` / `eval on` / `LIVEPLAY_EVAL_CHAT=1`). Hasil dapat dibaca melalui perintah `eval` atau `POST /api/eval-chat` (butuh `Bearer <token>` & host loopback; ditolak `403` dari tunnel).

---

## `S12` · Ucapan terima kasih & 4 kategori animasi gift (Aktif)
Ucapan ditampilkan melalui `state.thanks` opsional (`{kind: 'FOLLOW'|'GIFT'|'LIKE'|'SHARE', username: string, giftName?: string, count?: number, eventId?: string}`), diformat di `phrases.ts`, ditulis sebagai teks DOM dan membeku saat jeda. Gift mendapat adegan 3,5–10 detik dan antrean FIFO; ucapan sosial terbaru menunggu antrean gift kosong. Cooldown `LIKE` global sesi 6 detik. Filter moderasi substring tanpa membedakan kapital memeriksa nama pemain, pesan komentar dan nama gift sebelum efek/ucapan. Spotlight tunggal berada di area tenda di atas kartu menu–porsi.

Adapter TikFinity meneruskan `giftName` setelah trim dan pemotongan 40 unit UTF-16. `gifts.ts` mencocokkan ID atau alias persis setelah normalisasi kapital dan spasi; ID dikenal menang atas nama yang bertentangan, lalu fallback `rain`. Filter `preset.giftId` tetap berlaku sebelum pemetaan. Durasi adegan = `max(3500, min(10000, 2000 + 500 × count))` ms; event berikutnya mengantre tanpa memotong adegan aktif. Snapshot opsional `state.giftScene` (`{eventId, key, kind}`) menggerakkan prop 3D (`gift-rose-bouquet`, `gift-coffee-cup`, `gift-fallback-bowl`) dan pose reaksi koki saat `idle` (tanpa menambah porsi, mangkuk, atau pelanggan).
1. `flower` (`rose`, `mawar`, `flower`, `heart`, `love`, `5655`): 28 partikel merah muda jatuh + prop buket mawar + pose hormat koki.
2. `coffee` (`coffee`, `kopi`, `tea`, `teh`, `ice cream`): 22 partikel cokelat berputar naik + prop cangkir kopi + pose angkat cangkir koki.
3. `party` (`galaxy`, `universe`, `lion`, `car`, `unicorn`, `swan`, `fireworks`, `5269`, `5879`, `6064`): 36 partikel konfeti kuning + pose sorak koki; koreografi khusus masih pada tahap berikutnya.
4. `rain`: hujan bakso standar + prop mangkuk penghargaan (`gift-fallback-bowl`) + pose sorak koki untuk semua gift yang tidak cocok kategori sebelumnya.
- **SFX Web Audio per Gift (`apps/renderer/gift-sfx.ts`)**: memainkan nada/efek suara prosedural singkat (gain puncak tenang `<= 0.16`) sekali per `giftScene.eventId` untuk 13 konsep gift dan fallback; otomatis tunduk pada `previewMuted`, status `running && online`, *cooldown* anti-spam (`400 ms`), dan *audio ducking* saat TTS aktif.

## `S06` · TTS Browser & Backend Neural TTS Modular (Aktif)
`state.tts` (bawaan `false`) dan `state.ttsEngine` (`'neural-edge' | 'browser'`, bawaan `'neural-edge'`) mengikuti preset dan dapat diubah langsung tanpa reset.
- **Mode `'neural-edge'` (Bawaan · `apps/server/tts.ts` & `apps/server/tts-edge.ts`)**: koordinator server menyintesis dialog terstruktur (`P1/P2/P3`) melalui interface `TtsProvider` modular (**Koki** `id-ID-ArdiNeural`, **Pelanggan** `id-ID-GadisNeural` dengan prosodi natural tanpa pergeseran *pitch* DSP) dan menormalisasi keluaran ke **`48.000 Hz, Stereo, 128 kbps` MP3** via `ffmpeg` bila tersedia (identik dengan format `warung.mp3` agar bebas artefak *resampling* CEF OBS/LIVE Studio; *fallback* ke MP3 asli bila `ffmpeg` tidak terpasang). Dilengkapi *timeout* `10.000 ms` (*fail-soft*), LRU cache frasa statis (maks 64 entri), serta store klip memori `/tts/<uuid>.mp3` (maks 32 klip, dibersihkan saat `reset`/`onClose`). Bila terdapat `>= 2` layar `game` mandiri aktif di `displays`, server menetapkan satu `ownerDisplayId` pada `ttsClip?: {id, url, role, ownerDisplayId?}` untuk mencegah *comb-filtering* lintas browser/tunnel.
- **Mode `'browser'` (Opsional · `apps/renderer/tts.ts`)**: menjalankan dialog Web Speech API dua peran di `/game` mandiri atau pratinjau yang dinyalakan operator ketika sesi berjalan dan terhubung; bergantung pada ketersediaan voice `id-ID` di OS/browser. Saat beralih ke `'neural-edge'`, antrean Web Speech API langsung dihentikan agar tidak pernah berbunyi ganda.

## `S13` · Papan informasi Warung Bakso & Spotlight 2D Area Tenda (Aktif)
[Lampiran S13](SRS-HUD-WARUNG.md) diterapkan pada `/game` dengan pembagian zona vertikal 9:16:
- **Zona Langit Suasana (`top: 13.5%–25%`)**: Bebas dari UI atas TikTok (`0%–13.5%`) untuk efek suasana pagi/malam/hujan/petir serta indikator `.lamp-goal` (`top: 20.5%`).
- **Daftar 13 Gift Berbaris Statis 3 Baris (`top: 13.6%`), Bar FEVER 2× (`top: 22.3%`), Spotlight (`top: 24.8%`) & Papan 3D**: Kamera `PerspectiveCamera(40, 9/16, 0.1, 120)` pada posisi default `(1.4, 10.8, 26.2)` → `lookAt(0, 1.65, 1.45)` dengan **Auto-Director 3-lapis** (rotasi halus tiap 13 detik `Front Hero → Dolly Sway → Soft Isometric` saat idle + *event auto-cut* + kontrol manual `Auto/Iso 3D/Koki/Orbit`), awan 3D siang / bintang malam, serta papan LED 3D bawah kanopi. `state.giftMenu` mengirim 13 trigger terpetakan (`{key, icon, gift, action, row}`) selaras Blueprint V3 yang dirender sebagai **Daftar 13 Gift Berbaris Statis 3 Baris Rapi** (`.gift-board.menu`: Baris 1 Cuaca 4 kolom, Baris 2 Lucu 4 kolom, Baris 3 Sultan 5 kolom — seluruh 13 gift terbaca utuh 100% sekaligus tanpa animasi geser horizontal, lengkap dengan sorotan emas `.is-active` pada gift yang sedang berjalan) di `top: 13.6%` (di bawah zona aman UI atas TikTok `0%–13.5%`). Bar **`.fever-bar`** duduk ramping di `top: 22.3%`, sementara Kartu Spotlight 2D (`.spotlight`) tampil sementara di `top: 24.8%` dengan badge khusus `🎥 SUTRADARA 360°` & `🐶 MALING BAKSO!`.
- **CTA Rotasi Interaktif (`bottom: 24.5%`) & 1 Kartu Peringkat Bawah Kanan (`bottom: 11.2%`)**: `#call` berputar tiap 6 detik mengarahkan interaksi penonton (`BAKSO`, `PEDAS/JUMBO`, `JOGET/LOMPAT/MANTAP`, `HUJAN/MALAM/PAGI`, `BERSIH`/`KELUAR`), sedangkan `.boards` menampilkan 1 kartu **`👑 Sultan Bakso`** ramping tepat di bawah `#call` pada kanan bawah (`bottom: 11.2%`, `right: 3.5%`, `width: 45%`, `height: 22.4cqw`, maks 3 peringkat) sehingga seluruh 4 meja 3D terbuka 100% bebas di atas zona tombol bawah TikTok (`0%–10%`).
- **Mekanik Psikologi Blueprint V3 Penuh (`play.ts`, `gifts.ts`, `hologram.ts`, `camera.ts`, `chef.ts`, `hud.ts`)**:
  - **Bar `🔥 FEVER 2×` ("Jam Ramai")**: `state.fever: {pct, active, remainingSec}` dikelola server-authoritative (`BAKSO` `+6%`, gift `+8%/+18%/+35%` sesuai tier, `Galaxy` langsung `100%`). Saat mencapai `100%`, **FEVER 2×** aktif selama `15` detik (membeku saat `paused`, kembali `0%` saat `reset`): semua porsi selesai & poin gift mendapat pengali **`2×`**, uap dandang berubah keemasan, 2 lampu sorot panggung volumetrik menyala, dan bar `.fever-bar` tampil ramping tepat di bawah marquee tanpa menutupi papan nama warung.
  - **Durasi Khusus 13 Gift, Coffee Turbo 2× & Poin Gift (`👑 Sultan Bakso`)**: durasi minimum per gift disesuaikan Blueprint V3 (`antigrav` 6 dtk, `drone` 8 dtk, `galaxy` 7 dtk, `moneygun` 6 dtk, `corgi` 5,5 dtk, `coffee` 5 dtk dengan `effects.turbo` mempercepat memasak & uap `2×`). Opsi `preset.giftPoints` (bawaan `true`, dapat diubah live via `POST /api/live`) menambahkan poin resmi Blueprint (`+2..+150`, dikali `2×` saat FEVER) ke `scores`.
  - **Dramatisasi 3D, Hologram Langit & Reaksi Koki**: `apps/renderer/hologram.ts` merender **Hologram Username 3D `THREE.Sprite`** berkedip 2-fase di langit saat gift aktif, **2 lampu sorot panggung volumetrik** (`drone`, `moneygun`, `galaxy`, `FEVER 2×`), badge sprite **`🐶 MALING BAKSO!`** menempel di atas Corgi 3D, dan **Mahkota Emas 3D** di atas kepala avatar peringkat #1. `gift-weather.ts`/`gift-comedy.ts`/`gift-premium.ts`/`gifts3d.ts` memenuhi kepadatan Blueprint (85 hujan + kedip lampu Petir, 80 salju + wajah koki kebiruan, 42 objek topan + bendera, wajah koki merah + close-up Cabai, 26 pecahan Bakso Jumbo, Anti-Gravitasi mengangkat 4 meja & pelanggan asli, koin emas Money Gun, 95 konfeti + koki salto 360° Galaxy).
  - **Sakelar Kamera Hybrid Lapis 3 (`preset.autoCam`)**: bawaan `true`, dapat diubah live dari Dashboard (`Aturan Live`) melalui `POST /api/live`; saat `false`, *Auto-Director* 13 detik dikunci tenang di *Front Hero* sementara *event auto-cut* tetap aman.
- **Timer Sesi Live & Penutupan Warung 30 Detik Terakhir (Server-Authoritative)**: `preset.sessionDurationSec` (`0` = tanpa batas, hingga `43200` dtk / 12 jam; preset cepat Dashboard: `45 dtk`, `30 mnt`, `1 jam`, `2 jam`, `3 jam`) mengatur durasi siaran di `games/warung-bakso/play.ts` melalui `state.liveSession: {durationSec, elapsedSec, remainingSec, phase: 'open' | 'closing' | 'closed'}`. Waktu membeku saat `paused` dan pulih saat `reset`. Operator juga dapat memicu penutupan lebih awal via `POST /api/session/close` (langsung masuk 30 detik terakhir). Pada `remainingSec <= 30` (`closing`), suasana beralih ke malam, LED 3D menampilkan hitung mundur, banner `WARUNG SEGERA TUTUP` muncul, dan pada 10 detik terakhir **Rolling Shutter 2D/3D** turun mulus hingga menutup layar penuh saat `closed` dengan kartu rekap sesi (**Total Porsi** & **Top 3 Sultan Bakso**) sambil mengunci pesanan/gift baru.
- **Pelaporan Koin Sesi Live & Kontrol Tutup TikTok LIVE Studio (Operator Lokal)**:
  - **Koin Sesi (`state.coinStats`)**: `packages/connectors/tikfinity/index.ts` membaca `diamondCount` asli dari frame gift TikFinity (`coins`) untuk diakumulasi pada `state.coinStats: {totalCoins, verifiedCoins, giftCount, giftEvents, topGift?}` di `play.ts` (sementara mode simulator memakai referensi simulasi lokal dan dilabeli jujur sebagai *Simulasi*). Data koin hanya ditampilkan di **Dashboard operator** (tidak ditampilkan ke layar publik `/game`) dan direset bersih saat sesi baru.
  - **Kontrol Tutup TikTok LIVE Studio (`apps/server/live-studio.ts`)**: berjalan eksklusif pada Windows lokal (whitelist keras `TikTok LIVE Studio.exe` via `execFile('taskkill.exe')`, ditolak `403` dari tunnel HTTPS, wajib `Bearer token` + `{confirm: true}` pada `POST /api/live-studio/stop`). Opsi `preset.autoKillLiveStudio` (bawaan `false`, *opt-in*) menjadwalkan penutupan otomatis aplikasi TikTok LIVE Studio 5 detik setelah `liveSession.phase === 'closed'` (otomatis dibatalkan bila operator menekan `Reset`).
- **Arsitektur Dashboard Multi-Game & Daftar Gift Terstruktur Berurutan (`apps/dashboard/`)**:
  - **Dashboard Shell Universal 3-Kolom Zero-Scroll (`apps/dashboard/index.tsx`)**: memperluas tata letak ke kiri (`min(1380px, 96%)`) dan mengunci tinggi desktop (`>= 1120px`, `100dvh`, tanpa scroll vertikal halaman) dengan **Sidebar Menu Kiri (`.sidebar-nav`)** berisi Katalog Game (`🍜 Warung Bakso Nusantara` aktif + slot kosong `➕ Slot Game Lain`) dan Tab Menu Vertikal (`Utama`, `Aturan Live`, `Suasana`, `Pelanggan & Skor`, `Sumber & pengaturan`), area tengah kompak, serta panel kanan pratinjau 9:16 *auto-fit*.
  - **Workspace Modular per-`gameId`** (`apps/dashboard/games/registry.tsx`): memetakan `warung-bakso` ke `WarungBaksoWorkspace` dengan **1 Kolom Perintah Terpadu** (komentar teks, perintah interaksi lama `/like`, `/follow`, `/share`, `/join`, `/burst`, maupun perintah gift `#1–#13` / `/gift` / ID TikTok `5655`, `5827`, `5487`, `6267`, `5269`, `11046`), tombol `Hadiah` & `⏭` terhubung ke **pengiriman Gift 100% berurutan `#01 → #13`** beserta pelacak animasi dicoba (`✓ X/13`), memetakan `panjat-pinang` ke `PanjatPinangWorkspace` (14 Gift berurutan), serta memetakan `gameId` lain/baru ke `EmptyGameWorkspace` (kosong dan terisolasi).
  - **Global 1 Perintah & Hot-Swap Game Switcher (`POST /api/game/switch`)**: satu perintah global (`npm start` / `npm run start:tunnel`) cukup untuk menjalankan semua game terdaftar. `POST /api/game/switch` (khusus loopback + `Bearer <token>`, ditolak `403` dari tunnel HTTPS, payload `{gameId, force?: boolean}`) mengganti sesi aktif tanpa mematikan server: menolak `409 busy` bila sesi sedang `running` tanpa `force: true`, menghentikan timer/TTS/bridge lama, memuat preset & audio `<gameId>` terisolasi dari SQLite, membuat `Session` baru, serta menyiarkan snapshot dengan `gameId` baru ke `/ws`. Seluruh aset bundle game terdaftar (`game.*`, `game-panjat-pinang.*`) masuk `overlayPaths` tunnel, dan klien overlay (`/game`) yang menerima snapshot dengan `gameId` berbeda dari bundle lokal otomatis memanggil `location.reload()` agar **1 URL OBS/LIVE Studio (`/game`)** selalu mengikuti game aktif di Dashboard.
  - **Komponen Reusable `GiftSequencePanel`** (`apps/dashboard/components/gift-sequence-panel.tsx` & `gift-sequence.ts`): daftar gift *data-driven* bernomor `#01..#N` dengan tombol kirim satuan serta fitur **`▶ Kirim Berurutan (1→N)`** berjeda teratur (otomatis berhenti saat sesi dijeda, ditutup, atau di-reset).

---

# Bagian II · Spesifikasi Mendatang & Ditunda (Belum Diimplementasikan)

## `S14` · Suasana dan bersih otomatis (Sebagian Aktif · Tahap Verifikasi UAT)
[Lampiran S14](SRS-SUASANA-OTOMATIS.md) memetakan ulang aturan bersih yang saat ini dapat menghentikan layanan dan alur suasana hujan/malam yang berulang, lalu mengusulkan mode sederhana bagi host. Nilai bawaan, perilaku meja dan audio Beta 6 di Bagian I masih berlaku sampai perubahan diuji, diberi versi baru dan diterima. S14 tidak membuka kunci S08.

## `S08` · Antrean 10 posisi & perintah `keluar` (Terkunci hingga `U01–U10` lulus)
[Lampiran S08](SRS-ANTREAN.md) merinci batas sepuluh orang yang terlihat mengantre, reservasi empat bangku, jam makan (8 dtk teguran, 15 dtk keluar otomatis), perintah `keluar`, serta pengingat pemilik kedai. Tetap nonaktif secara bawaan sampai stabilisasi beta (`U01–U10` termasuk `U09` 60 menit) lulus.

## `S05` & `S06` Penuh · Prisma, histori lintas sesi & TTS (Rencana jangka panjang)
- `S05`: Migrasi ke skema Prisma penuh (`players`, `games`, `sessions`, `orders`, `player_game_stats`, `rewards`) untuk ranking dan histori lintas sesi.
- `S06`: Moderasi lanjut, kebijakan retensi log 7 hari, dan peningkatan Text-to-Speech (TTS):
  - *Status saat ini*: `apps/renderer/tts.ts` memakai Web Speech API browser (`window.speechSynthesis`, `id-ID`, toggle opsional `tts` di aturan langsung).
  - *Pertimbangan arsitektur*: Komunikasi TikFinity → LivePlay bersifat satu arah (LivePlay tidak mengirim teks layar balik ke TikFinity), sehingga TTS eksternal TikFinity tidak mengetahui teks internal game maupun status `Jeda`/`Kata diblokir`. Untuk suara yang lebih natural dan bervariasi/acak (misalnya bergantian antar suara neural Bahasa Indonesia) sambil tetap satu jalur audio `/game`, `S06` penuh dapat menambahkan generator **Neural TTS di backend**.

## `S07` & Fase 9 · Hiburan penonton & katalog game kedua
[Lampiran GDD](GDD-BACKLOG.md) menyimpan usulan hiburan penonton Warung Bakso. Untuk game kedua resmi (**Panjat Pinang 3D**, `gameId: 'panjat-pinang'`), spesifikasi penuh `v0.0.0-beta → v1.0.0` ditetapkan di [SRS-PANJAT-PINANG.md](SRS-PANJAT-PINANG.md) dan dikembangkan secara terisolasi pada branch `feat/panjat-pinang-3d`.

## `S15` · Koreografi animasi hidup, balon bicara & lampu milestone (Aktif Terintegrasi)
[Lampiran S15](SRS-ANIMASI-HIDUP.md) mengimplementasikan koreksi panggung 3D beserta tujuh lapisan animasi hidup dengan tetap mempertahankan gaya visual *low-poly* serta 4 meja bundar **Warung Bakso Nusantara**: (0) penurunan sudut *pitch* kamera ke `(0.9, 11.2, 28.05)` → `lookAt(0, 0.95, 1.45)` agar wajah & topi koki terbuka penuh di bawah kanopi, pemindahan kursi ke belakang meja menghadap kamera (`z - 0.92`), dan pemisahan sub-mesh mata/tangan `actorRig` (`S15.0`), (1) kedipan mata prosedural, *happy squint*, gerak tangan menyuap & *pop-in* kilau mangkuk baru (`S15.1`), (2) reaksi otomatis koki & centong panci pada fase `ORDERING`/`RECEIVING` (`S15.2`), (3) pil status loket `.cook-pill` (`Sedang diracik` → `Baru matang ✓`) & balon bicara lokal koki `.chef-bubble` dengan *hold* visual sajian 3 detik yang tersambung ke `tts.chefSay` (`S15.3`), (4) karakter asisten penonton di samping kanan gerobak (`x = 4.52`) saat mengirim `LIKE` selama 7 detik (`<nama> bantu kipas!`) tanpa memakan kuota kursi/skor (`S15.4`), (5) progres 5 bohlam kanopi & indikator `.lamp-goal` per porsi pelanggan nyata tersaji (`S15.5`), (6) maskot kucing warung *low-poly* berekor goyang di tepi halaman depan kanan (`S15.6`), serta (7) SFX denting saji Web Audio tenang `ding()` (`cooldown` 2,5 dtk), dialog TTS dua peran Koki–Pelanggan berprioritas `P1/P2/P3`, normalisasi kata kapital, dan *real-time audio ducking* ke `ambience.ts` (`S15.7`).

## `S16` · Warung Bakso V4.1 — Akumulasi Energi, Wave Rollover, Overflow Bank & 4 Tier Koin (Aktif di `feat/warung-bakso-v41-poin-akumulasi`)
Merombak logika pemicu gift Warung Bakso dari pemetaan 13 gift kaku (V3) menjadi **Tangki Akumulasi Energi Bersama (V4.1)** dengan opsi `preset.giftMode: 'v4-hype' | 'v3-legacy'` (bawaan `'v4-hype'`):
- **Konversi Energi Universal (`games/warung-bakso/hype-tank.ts`)**: `❤️ Tap Like` → `+25⚡` tiap target adaptif tercapai (`round(50 × 1,45^(wave-1))`, maks `1.000`, turun `-20%` tiap `60 dtk` sepi dengan lantai `50`), `➕ Follow` → `+40⚡` & `+2🍜`, `💬 Komentar BAKSO` → `+6⚡` & `+1🍜`, **`🎁 Gift Apa Saja`** (`N` koin) → `N × 15⚡` & `N × 2🍜` (`×2` saat FEVER).
- **Tangga Eskalasi 5 Level & Wave Scaling**: ambang dasar `100 / 300 / 700 / 1.500 / 3.000 ⚡` naik `+12%` per Wave (batas atas `2×` dasar). Menembus level memicu animasi 3D V3 yang sesuai (**Lv.1** Chaos Ringan `chili`/`lightning`/`coffee`, **Lv.2** Suasana & Komedi `snow`/`nightparty`/`giantbakso`, **Lv.3** `tornado`, **Lv.4** `antigrav`+`corgi`+`drone`, **Lv.5** Grand Finale `galaxy`+`moneygun`+FEVER `2×` 15 dtk) dan mengkreditkan pengirim terakhir sebagai **`⚡ Penentu Ledakan` (*Last-Hit*)**. Zona **`85%–99%`** menandai status `sniping: true`.
- **Zero Lost Coins (`FINALE_LOCK` 6 dtk & `overflowBank`)**: saat tembus Lv.5, tangki masuk `FINALE_LOCK` selama `6,0 detik`; kelebihan energi maupun aksi selama `FINALE_LOCK` disimpan di `overflowBank`, lalu setelah `Wave +1` dimulai mengalir bertahap **`160 ⚡/detik`** memicu *Chain Reaction* beruntun tanpa mereset **`scores` (`👑 Sultan Bakso`)** maupun `servedTotal`. Pergantian pemegang peringkat `#1` memicu banner **`👑 TAKHTA BARU!`**.
- **4 Tier Dampak Koin & 3 Signature Bypass**: *Booster Receh* (`1–9k`), *Lompat Level* (`10–49k`), *Chain Reaction* (`50–299k`), *Sultan Overdrive* (`300–1000+k`) ditambah 3 efek instan (`🌶️ Cabai`, `🎥 Kacamata 360°`, `🐶 Corgi`) yang tetap menyetor energi penuh ke tangki.
- **HUD 9:16 2 Baris Ramping (`apps/renderer/hype-hud.ts`)**: menggantikan papan 13 gift lama dengan Baris 1 (**Tangki 5 Level + Wave + Cadangan Overflow + Zona Sniping**) dan Baris 2 (**Strip Kontribusi Like/Follow/Gift 1k=+15⚡**), serta Plakat Tutup (`apps/renderer/closing.ts`) yang menyertakan **Total Wave** & **MVP Sultan Bakso #1**.

## `S17` · URL Dasbor Tetap, Persistent Local Token & Auto-Sync Loopback
Menghilangkan kebutuhan menyalin ulang URL `#token=...` setiap kali server dimulai ulang sambil tetap mempertahankan otorisasi `Bearer` dan isolasi Cloudflare Tunnel (`S04`):
- **Persistent Local Token (`apps/server/operator-token.ts`)**: CLI (`apps/server/cli.ts`) membuat token acak 240-bit sekali saja dan menyimpannya pada berkas profil pengguna lokal (`%LOCALAPPDATA%\.liveplay\operator.token`, izin `0o600`, di luar repositori Git). Restart server memakai kembali token yang sama kecuali operator meminta rotasi via flag `--rotate-token` atau perintah terminal **`rotasi-token`**.
- **Auto-Sync Loopback Same-Origin (`POST /api/auth/sync`)**: Aktif pada runtime CLI melalui opsi `autoLocalAuth: true` (`buildServer()` tetap memakai bawaan `false` untuk menjaga uji keamanan ketat, dan CLI menyediakan flag `--strict-token` untuk mematikannya). Endpoint hanya mengembalikan `{token}` bila seluruh 5 guard terpenuhi: `autoLocalAuth === true`, `Host` loopback (`127.0.0.1:<port>` atau `localhost:<port>`), tanpa `x-forwarded-proto` (menolak Cloudflare Tunnel `403`), `Origin === 'http://' + host`, dan header browser `Sec-Fetch-Site: same-origin`.
- **URL Tetap & Pemulihan Tab Lama (`apps/dashboard/access.ts`, `settings.tsx`, `index.tsx`)**: Dasbor dapat dibuka langsung lewat bookmark tetap **`http://127.0.0.1:3210/dashboard`** (token disimpan di `localStorage` + `sessionStorage`). Saat tab baru dibuka tanpa `#token` atau tab lama menerima `401` setelah server restart/rotasi token, klien otomatis memanggil `POST /api/auth/sync`, menyimpan token terbaru, dan melanjutkan polling tanpa mengunci tab atau me-reload manual.

## `S18` · Peta Zona Vertikal `9:16` (Anti-Tertutup Header Poin) & Upgrade 13 Animasi Gift "Galaxy-Grade"
Menjamin **0% tumpang tindih** antara Header Poin (`.hype-hud`), banner aksi (`.spotlight`), hologram nama pengirim gift (`hologramSky`), dan label nama pelanggan (`.label`) di seluruh 13 preset kamera gift Warung Bakso Nusantara sekaligus mengangkat kualitas visual 12 animasi gift lainnya ke standar sinematik `Galaxy`:
- **Peta Zona Vertikal Ketat (`apps/renderer/safe-zone.ts`, `style.css`)**:
  - **Zona 0 (`0%–12.2%`)**: Ruang aman UI bawaan TikTok LIVE.
  - **Zona 1 (`12.2%–21.2%`, `z-index: 6`)**: Header Poin `.hype-hud` (atau `.gift-board` pada mode V3) diperamping agar menyisakan ruang panggung lebih lega.
  - **Zona 2 (`22.0%–28.0%`, `z-index: 5`)**: Satu slot tunggal `.spotlight` / `.cook-pill` / `.chef-bubble`; saat `hologramSky` gift aktif, `.spotlight` menampilkan ringkasan aksi/energi kompak tanpa menduplikasi nama raksasa.
  - **Zona 3 (`29.5%–39.5%`)**: **Zona Emas Hologram User 3D (`projectHologramAnchor`)** — posisi 3D `hologramSky` dihitung setiap frame dari unproject kamera (`ndcX = 0`, `topPct ≈ 34.5%`) sehingga `@Username` + judul gift selalu tampil jernih di bawah banner pada seluruh 13 gift & semua sudut kamera (Default, Soft Iso, Medium Close-Up, Track, Orbit 360°, dan Nebula) dengan aksen warna spesifik untuk ke-13 gift.
  - **Zona 4 (`40.0%–72.5%`, `.label z-index: 2`)**: Panggung utama 3D & label pelanggan dengan `projectSafeLabel()` — menyembunyikan otomatis label di belakang kamera (`ndc.z > 1` saat orbit 360°), menahan `topPct >= safeMinTopPct` (30% idle / 39.5% saat hologram aktif), dan *vertical stagger* ringan anti-tabrakan antar label.
  - **Zona 5–6 (`73%–100%`)**: CTA `#call`, Peringkat Sultan Bakso `.boards`, dan ruang aman chat TikTok LIVE.
- **Upgrade Visual & Kamera 13 Gift "Galaxy-Grade"** (`camera.ts`, `gift-weather.ts`, `gift-comedy.ts`, `gift-premium.ts`, `gifts3d.ts`):
  - Kamera `chili` & `rose` bergeser ke *Hero Medium* / *Romantic Sway*, `corgi` memakai *Smooth Track* sudut sedang, dan `moneygun` memakai *Low-Angle Sultan Hero Sway* agar unik dari orbit `drone`.
  - Peningkatan properti 3D per gift: awan badai + petir bercabang (`lightning`), salju 2-ukuran + lapisan es (`snow`), 8 lampion + 36 hati 3D asli (`nightparty`), corong angin tebal + 48 donat berglasir/bakso (`tornado`), semburan 45 bola api koki (`chili`), lingkaran target + bakso `r=1.28` + *shockwave ring* (`giantbakso`), UFO neon + sinar traktor lebar (`antigrav`), Corgi `1.35×` + jejak debu lari (`corgi`), 55 kelopak mawar organik (`rose`), cincin energi + 24 *speed-lines* Turbo 2× (`coffee`), drone ber-strobo + overlay Viewfinder `● REC 360°` di sudut aman bawah-kiri (`drone`), 2 meriam uang/koin Sultan + mahkota besar (`moneygun`), dan cincin aurora kosmik (`galaxy`).

## `S19` · Peningkatan Berbasis Evaluasi LIVE Nyata (Parser Chat Pintar, TTS Tenang, Eval Gift Anonim & Launcher Admin)
Berangkat dari analisis `1.064` komentar LIVE nyata (`logs/chat-eval-*.jsonl`) dan sesi LIVE 106 menit (`npm run start.txt`):
- **Parser Chat Pintar (`games/warung-bakso/phrases.ts`, `play.ts`)**:
  - `normalizeChatText()` menormalkan font Unicode bergaya (*Mathematical Alphanumeric* seperti `𝙗𝙖𝙠𝙨𝙤` → `bakso`) sebelum pencocokan.
  - `isBaksoOrder()` menerima pesanan `bakso`/`baso`/`bakdo` **beserta angka berapa pun** (`bakso 2`, `bakso 5`, `bakso 10 bungkus`, `bakso 30 porsi`) sebagai **1 pesanan adil per giliran** (tanpa spam kursi/skor), serta menerima pesanan singkat varian (`jumbo`, `mercon`, `pedas`) saat penonton belum aktif.
  - Perintah `bersih` (`/\\b(?:bersih|berish)\\b/i`), vote cuaca (`huja+n`/`hujab`, `mala+m`, `pagi+`), dan `parseEmote()` (`joget`/`goyang`/`nari`, `lompat`/`loncat`, `enak`/`mantap`/`jos+`/`bintang 5`, `pedas`/`huhah`) mendukung kalimat alami.
  - Pemain yang sudah `active` dan mengetik `bakso` lagi tetap mengembalikan `'active'` (anti kursi/skor ganda) namun memicu *micro-feedback* emote `'jump'` singkat bila sedang tidak ber-emote.
- **TTS Koki Lebih Tenang (`apps/server/tts.ts`, `apps/renderer/hud.ts`)**: memperpanjang jeda ajakan *idle* koki ke `42 detik` (`IDLE_COOLDOWN_MS = 42000`, siklus balon `42 detik`) dan jeda sajian ke `6 detik` agar suara suasana tetap nyaman dan tidak repetitif.
- **Evaluasi Gift Anonim & Monitor Terminal Bersih (`apps/server/chat-eval.ts`, `apps/server/index.ts`, `apps/server/monitor.ts`)**:
  - `chatEval.recordGift()` mencatat `giftId`, `giftName`, `count`, dan `coins` secara **100% anonim** (tanpa `username`/`userId`) ke `logs/chat-eval-<gameId>.jsonl` dan `insights().topGifts`.
  - Pada mode `TikFinity` LIVE, `monitor.ts` merangkum `LIKE` pada baris `[15 dtk]` tanpa membanjiri terminal per-tap, serta menampilkan nama gift anonim saat `GIFT` diterima.
- **Launcher Administrator Opsional (`packaging/Start LivePlay (Admin).cmd`)**: disertakan bersama `Start LivePlay.cmd` di setiap folder rilis agar operator dapat menjalankan mode Administrator (prompt UAC otomatis) sekali klik saat memakai fitur Auto-Kill TikTok LIVE Studio.

## Target pengujian penerimaan penuh (`U09` 60 menit & beban)
Uji 60 menit penuh bersama TikTok LIVE Studio (`U09`: pantau RAM dan FPS, target minimal 30 FPS pada PC target). Batas saat ini 30 pelanggan nyata + sampai 15 NPC; kualitas tidak menaikkan kapasitas. Target High 60 FPS dengan 40–60 karakter adalah aspirasi, belum bukti kemampuan beta. `E1` mengukur p95 < 250 ms pada 100/500/1000 kiriman dalam 60 detik, bukan pelanggan atau koneksi serentak; penolakan `full` tetap dicatat. Lihat [PERFORMANCE.md](PERFORMANCE.md). Bukti U09 lama 37 menit belum meluluskan kandidat integrasi.
