# LivePlay • SRS dan blueprint v0.9.0-beta.5
Spesifikasi target. Lihat STATUS.md untuk cakupan yang sudah berjalan.

## Batas komponen
Modular monolith TypeScript dalam workspace pnpm. Satu proses Node.js lokal memegang kebenaran sesi. Browser boleh terputus tanpa mengulang pesanan.

    Simulator / TikFinity → adapter → validasi → deduplikasi → kebijakan beban
                                           ↓
    Dashboard React → Fastify → sesi → plugin aktif → snapshot → WebSocket → renderer
                                  ↓                                          ↓
                           SQLite / Prisma                           TikTok LIVE Studio

- apps/server merangkai modul. Hanya adapter mengetahui format vendor. Simulator memakai jalur validasi yang sama. Dashboard React dan Tailwind mengirim perintah operator. Renderer Three.js hanya menampilkan state, memakai GLB/glTF dari Blender. PixiJS opsi 2D.
- packages/game-sdk mendefinisikan tipe bersama. packages/core bergantung pada SDK. games/* hanya memakai SDK dan layanan yang disuntikkan. Larang impor game konkret dari core. Daftar plugin tepercaya saat build. Jangan memuat kode dari komentar atau URL pengguna.
- packages/systems menyediakan ranking, moderasi, audio dan ekonomi ketika diperlukan. packages/engine-3d mengelola kamera, pencahayaan, animasi dan pelepasan aset. Folder target dibuat saat ada implementasi.

## Kontrak event dan sesi
S01 (P01–02) Contoh masukan internal versi awal

    {"id":"e1","type":"COMMENT","source":"simulator","user":{"id":"42","username":"Budi"},"data":{"message":"bakso 1"},"timestamp":1780000000000}

Waktu Unix milidetik. ID event dan pemain wajib stabil dalam sumber. Adapter menetapkan source. Nama hanya untuk tampilan. Batas awal dalam unit UTF-16 adalah 128 untuk ID, 64 untuk nama dan 280 untuk pesan. Pesan dipangkas, huruf diabaikan, angka 1 opsional. Validasi sebelum mencatat ID. Kunci deduplikasi adalah pasangan sumber dan ID event dalam satu sesi untuk 4096 event valid terakhir. Deduplikasi pesanan memakai sumber dan ID pemain. Antrean FIFO awal 30 tempat. Tolak bila penuh dan laporkan alasannya.

S02 (P04, P06) Perluas union dengan LIKE {count}, FOLLOW {}, GIFT {giftId,count,streakId,final}, JOIN dan SHARE jika tersedia. Hitungan bilangan bulat positif. Gabungkan like per interval. Untuk streak kumulatif hitung sekali saat final dengan kunci sesi, pemain dan streak. Verifikasi semantik versi TikFinity sebelum implementasi. Jangan menebak port atau nama field. Pisahkan sesi simulator dan LIVE.

S03 (P03, P05, P08) SDK awal onEvent dan snapshot. Target manifest memuat id, name, version, sdkVersion, engine, orientation dan capabilities. Tolak versi tidak kompatibel. Siklus initialize → start → pause/resume → reset atau destroy. Saat pause bekukan waktu simulasi dan tolak masukan baru. Reset membuat sesi baru, mempertahankan preset. Destroy melepas listener, timer, mesh dan tekstur. Pergantian game wajib memanggil destroy.

    SPAWN → WALK_TO_QUEUE → WAITING → ORDERING → RECEIVING
      → WALK_TO_SEAT → EATING → LEAVING → DESPAWN

Reservasi kursi sebelum berjalan, bebaskan saat meninggalkan meja. Beri poin sekali per orderId ketika EATING selesai. Jam simulasi dikendalikan server agar FPS tidak mengubah hasil.

## Antarmuka dan penyimpanan yang direncanakan
S04 (P05–07) Fastify hanya di loopback. GET /health, GET /game untuk browser source, GET /dashboard, POST /api/session/{start,pause,resume,reset}, POST /api/simulate khusus simulasi. Respons 400 payload salah, 409 transisi tidak sah, 429 jika dibatasi. Lindungi kontrol dengan token lokal dan validasi Origin serta Host. Jangan letakkan rahasia di URL overlay. WS /ws mengirim {version,sessionId,seq,gameId,status,state} saat tersambung dan setelah perubahan. Abaikan seq lama di sesi sama. Saat reconnect ambil snapshot lengkap. Uji penerimaan URL lokal dan audio di LIVE Studio.

S05 (P06–08) SQLite melalui Prisma. players unik (source,externalId), games(id), sessions(id,gameId,startedAt,endedAt), orders(id,sessionId,playerId,status), player_game_stats unik (playerId,gameId), rewards unik (sessionId,dedupeKey), presets(gameId,version,config). Transaksi atomik untuk reward dan statistik. Ranking dari statistik. Simpan snapshot dengan versi skema. Uji migrasi dan pemulihan dari backup. PostgreSQL jika layanan multiuser dibutuhkan.

S06 (P07) Render nama sebagai teks biasa. Moderasi sebelum ditampilkan atau dibacakan. TTS awal mati. Jangan simpan komentar mentah, token atau kredensial di log. Rekomendasi awal log diagnostik 7 hari. Putuskan retensi identitas dan mekanisme hapus sebelum LIVE.

## Pengujian penerimaan
- S01 kirim ulang event, nama sama dengan ID berbeda, pemain sama dengan ID event baru, komentar salah dan antrean penuh. Uji plugin kedua minimal tanpa dependensi bakso.
- S02–03 replay streak, pause saat makan, kursi penuh, putus koneksi, reset dan ganti game. Pastikan tidak ada bonus ganda atau listener tersisa.
- S04–06 uji dengan Playwright dan Windows nyata. Simulasikan 100, 500 dan 1000 pemain unik selama 60 detik per skenario. Catat penolakan dan p95 dari penerimaan hingga perubahan state, target awal di bawah 250 ms untuk event diterima. Uji 60 menit bersama LIVE Studio, pantau RAM dan FPS. Target Low 30 FPS dengan 10–15 karakter, Medium 30–60 dengan 20–30, High 60 dengan 40–60. Pisahkan kapasitas antrean dan karakter terlihat saat menaikkan kapasitas. Catat spesifikasi PC. Semua target belum dibuktikan.

## Kontrak S03 fase 1A
Gunakan createSession({gameId, create}) untuk aplikasi. Fungsi session(plugin) lama hanya memproses event tanpa lifecycle. Factory create harus menghasilkan instance baru dengan preset yang sama. Hook start, pause, resume dan destroy bersifat opsional dan sinkron. Plugin wajib menghentikan timer sendiri saat pause dan melepas sumber daya saat destroy.

Snapshot versi 1 dimulai pada ready dengan UUID baru dan seq 0. start hanya dari ready, pause dari running dan resume dari paused. Transisi sah mengembalikan true, transisi salah false. seq naik sekali per transisi sah atau event accepted. Hasil lain tidak boleh mengubah state game. dispatch(event, sessionId) menolak ID lama dengan stale dan mengembalikan status bila sesi tidak berjalan sebelum menyentuh cache event.

Reset dari sesi aktif termasuk ready dan paused memanggil destroy lalu membuat sesi ready baru. Operator perlu memulai ulang dengan start agar game tidak langsung berjalan setelah reset. Destroy eksplisit bersifat final dengan state null. Saat berganti game panggil destroy lalu buat pengendali baru. Fase berikutnya menambahkan jam dan penyimpanan preset di bawah.

## Kontrak implementasi beta • S01–06
Bagian ini memperinci baseline 1A. Target yang lebih luas tetap ada di atas. Pengendali sesi menerima maksimal 1000 ms per tick, server memanggil tick(100) tiap 100 ms waktu proses. Ketika proses terbebani waktu simulasi dapat melambat. Waktu bermain berhenti selama pause. seq bertambah saat ada perubahan yang terlihat. Snapshot WS versi 1 memuat state berupa customers (id, source, username, phase, seat), scores (id, username, points, maksimal 30), quality dan effects (lamp, rain, steam dalam ms). Jangan paparkan server ke jaringan. Setiap klien lokal /ws bisa melihat ID dan nama yang ikut bermain.

Operator memakai URL terminal dengan fragmen token acak. Browser memindahkannya ke sessionStorage. Semua POST memakai Bearer dan JSON. URL utama /dashboard dan /game, WS /ws, status GET /health. Host 127.0.0.1 atau localhost dengan port aktual, Origin browser wajib sama. Maksimal 100 POST/detik bersama, batas payload 8192 byte. Kode 401 untuk token salah dan 403 untuk host atau origin asing.

| POST | Body | Dampak |
|---|---|---|
| /api/operator | {} | Mengembalikan mode, connection dan preset |
| /api/config | {mode,preset} | Hanya ready. Ganti sumber, simpan preset, buat ulang sesi |
| /api/session/start, pause, resume, reset di prefiks yang sama | {} | Transisi, reset mengganti ID dan soket TikFinity |
| /api/simulate | {sessionId,event} | Hanya mode dan sumber simulator |

Mode simulator atau tikfinity, koneksi stopped, connecting, connected atau retrying. Preset berisi limit 1–30, cooldown 0–120 detik sejak pesanan diterima, blocked daftar substring dipisah koma maksimal 500 karakter, giftId kosong atau satu ID dan quality low, medium atau high. SQLite bawaan Node 24 menyimpan satu preset warung versi 1. Mode tidak disimpan. Node SQLite dipilih untuk memudahkan distribusi tanpa komponen native tambahan. Skor, antrean dan cache hanya selama sesi, belum ada migrasi Prisma.

Event adapter mengikuti TIKFINITY.md. JOIN dan SHARE simulator diabaikan oleh warung. LIKE memperpanjang uap hingga 8 detik, FOLLOW mengaktifkan lampu 10 detik, GIFT final memicu hujan maksimal 10 detik. Dua cache per sesi menyimpan 4096 kunci event dan 4096 streak final terakhir. Satu sumber per sesi. Snapshot baru dikirim setelah event diterima. Belum ada agregasi like lintas event atau antrean tunggu terpisah.

## Monitor terminal beta 4 · P05–P07

Server mencetak sumber, status sesi dan koneksi Desktop, hasil pemrosesan komentar, serta ringkasan per 15 detik bila ada frame, interaksi atau rincian yang dilewati. Log tampil tanpa nama, isi chat atau ID. Maksimal 12 baris rincian per interval. Angka dihitung ulang pada pergantian sumber dan reset. Jumlah data mencakup semua frame dari Desktop, termasuk event selain chat. Koneksi Desktop tidak membuktikan siaran TikTok sudah terhubung. URL pribadi muncul saat mulai di terminal interaktif dan melalui perintah link. Tautan memakai 30 byte acak dalam base64url agar muat dalam 80 kolom. Tampilkan pada baris terpisah dari URL game. Jangan cetak tautan pribadi jika stdin atau stdout dialihkan. Perintah bersih membersihkan layar dan meminta terminal menghapus riwayat gulir. Perintah status tidak mereset penghitung.

Saat token tidak ada atau ditolak, dashboard menampilkan panel Sumber & pengaturan terkunci dengan cara memperoleh URL baru. Perubahan fragmen token pada tab terbuka mengganti akses dan memulai ulang pemeriksaan operator tanpa reset game. Gangguan jaringan dicoba ulang. Server membatasi petunjuk 401 untuk /api/operator menjadi satu kali per menit.

## Beta 3 · P05–P07 · aktivitas dan audio suasana

Terminal mencetak versi dan menerima status. WS menghitung klien lokal. Log kursi mencakup reservasi dan jumlah selesai berasal dari transisi LEAVING. Ringkasan berkala juga mencakup like, follow, gift.

POST /api/ambience dilindungi token operator dan menerima {mode,volume}. Mode auto, pagi, warung, angin, malam, hujan, petir atau off. Volume bilangan bulat 0–100. Bawaan auto dan 30. SQLite menyimpan setelan audio terpisah dari aturan antrean. Perubahan langsung memperbarui seq, tanpa mengubah ID sesi. Snapshot versi 1 menambah state.ambience dengan mode, volume dan scene. Jam server memutar siklus 30 detik pagi, 60 detik warung, 30 detik angin, 30 detik malam, 30 detik hujan dan 20 detik petir. Pause membekukan jam. Reset mengembalikan jam ke nol tanpa menghapus pilihan.

POST /api/live dilindungi token operator dan menerima {cooldown,npc} (cooldown bilangan bulat 0–120, npc boolean opsional). Dapat dipanggil saat sesi ready, running maupun paused tanpa mereset sesi atau skor, memperbarui preset SQLite dan meneruskannya ke plugin aktif melalui configure. Untuk S11, POST /api/live juga menerima opsional maxBowls (0–15, 0 berarti mati), autoCleanSec (0–60, 0 berarti manual saja), dan npcCount (0–15, jumlah maksimal NPC aktif).

Aturan prioritas NPC (usulan perluasan D4, siap implementasi): npcCount 0–15 dapat diubah secara live tanpa reset dengan jeda kedatangan lebih cepat (1,5 detik per NPC). NPC tetap boleh mengisi kekosongan selama antrean pelanggan nyata masih sedikit (< 3 pelanggan nyata aktif dan tidak ada meja tumpah), namun pelanggan nyata selalu diprioritaskan di loket/kursi, tidak pernah ditolak `full` karena NPC (`preset.limit` hanya menghitung pelanggan nyata), serta NPC tidak pernah mendapat skor atau identitas penonton.

Pencocokan pesanan komentar (siap implementasi): seluruh komentar yang mengandung variasi `bakso` atau `baso` beserta imbuhannya (misal `beli bakso`, `mau baso`, `baksonya`, `ngebakso`, `baksooo`, `pesan bakso 1`) diterima sebagai pesanan, kecuali bila disertai angka selain `1` (misal `bakso 2`). Kata diblokir dan perintah `bersih` tetap diperiksa lebih dahulu.

Dukungan opsional `--tunnel` (`npm run start:tunnel` atau perintah terminal `tunnel`) menjalankan Cloudflare Tunnel (`cloudflared`) dari CLI lokal. Saat diakses melalui header `x-forwarded-proto: https`, server hanya mengizinkan path baca-saja tampilan game (`/game`, `/game.js`, `/game.css`, `/warung.mp3`, `/angin.mp3`, `/hujan.mp3`, `/ws`) serta `POST /api/display` dari origin HTTPS yang sama; `/dashboard` dan seluruh API kontrol operator tetap wajib mengembalikan `403 Forbidden`.

Ketentuan jangka panjang tunnel & pembaruan server: Quick Tunnel menghasilkan URL acak tiap kali `cloudflared` dimulai ulang; untuk URL tetap gunakan Named Tunnel via variabel lingkungan (`CLOUDFLARED_TOKEN` & `LIVEPLAY_TUNNEL_URL`). Saat pengembangan yang membutuhkan restart server berulang tanpa mengganti URL di LIVE Studio, jalankan `cloudflared` di proses terpisah dari `node apps/server/cli.ts` (`node --watch` hanya untuk pengembangan, bukan sesi LIVE nyata karena restart memori menghapus antrean/skor aktif dan memperbarui token operator).

## S11 · Tumpukan mangkuk, meja berantakan dan bersih meja

Setiap meja (0–3) mencatat {bowls,spilled} di snapshot state.tables (opsional). Ketika maxBowls > 0, setiap pelanggan yang selesai makan (EATING ke LEAVING) di meja i menambah bowls[i]; saat mencapai maxBowls, spilled[i] menjadi true dan penempatan ke kursi berhenti sampai meja berantakan dibersihkan. Pemilihan kursi untuk semua pelanggan memprioritaskan meja kosong tidak tumpah dengan bowls paling sedikit (acak di antara yang seri) agar keempat meja terpakai merata. Pembersihan dapat dipicu oleh komentar penonton `bersih` (tanpa poin), tombol host Bersihkan meja, atau timer autoCleanSec yang mengikuti jam simulasi (membeku saat jeda). Saat komentar `bersih` dikirim ketika ada meja dengan bowls > 0, koki membersihkan meja bermangkuk terbanyak; bila semua meja bersih (bowls === 0), koki masuk ke fase `inspect` (4,8 detik) memeriksa meja 0–3 satu per satu, menahan penempatan kursi sementara, dan menampilkan pesan gerutu ramah siaran. Saat membersihkan meja berantakan, state.chef.targetSeat memuat indeks meja target.

Browser /game menyelaraskan pencahayaan 3D, warna langit, lampu warung, hujan, dan kilat singkat dengan state.ambience.scene sambil memutar klip suasana lokal dari Sound dengan transisi 1,2 detik (fallback ke klip terdekat bila aset opsional belum tersedia, serta efek petir Web Audio yang mematuhi volume dan jeda). Pengulangan klip dilakukan di perangkat. Begitu sesi dijeda, terputus atau volume nol, pemutaran berhenti. Pratinjau iframe dibisukan. Kegagalan audio tidak boleh menghambat permainan. Tidak ada TTS atau perubahan antrean. Peta koordinat zona aman 9:16 TikTok LIVE dan katalog lengkap seluruh teks layar (`/game`) mengacu pada [UI-UX.md](UI-UX.md): papan 3D warung berada di zona `10%–19%`, `#score` direkomendasikan di `top: 3.5%`, `#call` (*Ketik BAKSO untuk main!*) di `bottom: 19%`, `.table-alert` (peringatan meja penuh/gerutu inspeksi yang ramah siaran) di `top: 34%`, `.label`/`.label.npc` mengikuti karakter, serta `#enable-sound` di `bottom: 2%`.

## S12 · Ucapan terima kasih spesifik & animasi 3D gift (usulan, belum diimplementasikan)

Untuk menghindari ketergantungan injeksi komentar ke chat TikTok LIVE (jalur TikFinity bersifat baca-saja satu arah), ucapan terima kasih spesifik ditampilkan langsung pada layar `/game` melalui snapshot opsional `state.thanks` (`{kind: 'FOLLOW'|'GIFT'|'LIKE'|'SHARE', username: string, giftName?: string, count?: number}`). Template teks dikelola terpusat di `games/warung-bakso/phrases.ts`, mengikuti kata diblokir agar nama yang diblokir tidak tampil, memiliki durasi tampil sementara (~3–4 detik, membeku saat jeda, hilang saat reset) serta pembatasan frekuensi (*cooldown*) untuk `LIKE` agar tidak spam, dan ditempatkan di zona aman 9:16 [UI-UX.md](UI-UX.md) (tidak menutupi papan 3D warung maupun bilah bawah TikTok LIVE).

Pemetaan animasi 3D gift tanpa perlu modal gift berbayar: adaptor `packages/connectors/tikfinity` meneruskan `giftName` opsional (sanitasi <= 40 karakter) di samping `giftId` (karena ID numerik TikTok seperti `5655` dapat berbeda antar region/katalog), dan diuji secara gratis lewat fitur simulasi TikFinity Desktop atau simulator lokal. `games/warung-bakso/gifts.ts` memetakan `giftName`/`giftId` ke 4 kategori animasi 3D:
1. `flower` (`rose`, `mawar`, `flower`, `heart`, `love`, `5655`): hujan kelopak/hati merah muda dan pendar hangat singkat di warung.
2. `coffee` (`coffee`, `kopi`, `tea`, `teh`, `ice cream`): uap panci mengepul deras dan gerakan koki lebih bersemangat sementara.
3. `party` (`galaxy`, `universe`, `lion`, `car`, `unicorn`, `swan`, `fireworks`, `5269`, `5879`, `6064`): lampu warung berkedip warna-warni pesta, hujan bakso perayaan, dan ekspresi gembira koki sementara.
4. `rain` (`doughnut`, `donat`, `gg`, `tiktok`, serta *fallback* bawaan untuk semua gift lain): hujan bakso 3D standar agar tidak ada gift penonton yang terabaikan.

## S08 · Usulan setelah stabilisasi — belum aktif

[Lampiran S08](SRS-ANTREAN.md) merinci batas sepuluh orang yang terlihat mengantre, reservasi empat bangku, perintah keluar, pengingat pemilik kedai dan animasi keluar otomatis. Dahulukan stabilitas beta dan validasi U01–U10. Uji bertahap di simulator sebelum LIVE, mulai dari antrean dan teks. TTS bersifat opsional. Durasi usulan perlu diuji terhadap laju pelayanan. Kontrak beta saat ini tetap berlaku.

## S07 · Tugas terakhir setelah fase 9 — ditunda

[Lampiran GDD tentang hiburan penonton](GDD-BACKLOG.md) menyimpan usulan antrean virtual, menu, emote, progres pemain, interaksi sosial, acara komunitas, mini-game dan perubahan dunia. Setelah fase 9, tinjau manfaat dan kompleksitasnya berdasarkan hasil UAT. Catat keputusan untuk mengarsipkan atau memisahkan satu ide menjadi tugas baru. Tidak ada perubahan kontrak beta, syarat UAT atau jadwal rilis. Agen tidak menjalankan implementasi lampiran ini secara otomatis.

## S09 · Kualitas siaran LIVE saat sepi · P05–P06

Pertimbangan untuk semua game sebelum uji LIVE. Pemilik melaporkan peringatan konten statis. Penyebab spesifik belum terkonfirmasi. Bedakan dua kebijakan berikut.

- [Panduan Monetisasi LIVE TikTok](https://www.tiktok.com/live/creators/en-US/rules_and_guidance/live_monetization_guidelines) menyebut layar statis berkepanjangan yang memberi sedikit manfaat bagi penonton, siaran pasif atau tanpa pengawasan. TikTok dapat memberi peringatan dalam aplikasi atau membatasi fitur monetisasi.
- [Panduan Komunitas Indonesia, Akun dan Fitur](https://www.tiktok.com/community-guidelines/id/accounts-features), bagian TikTok LIVE, mencantumkan tindakan berulang tanpa tujuan jelas atau tanpa interaksi langsung yang menarik serta layar hitam, kosong atau buram sebagai risiko ketidaklayakan rekomendasi FYF.

Panduan tersebut tidak menetapkan durasi aman atau persentase perubahan gambar. Periksa ulang sumber sebelum rilis. Animasi kecil, audio berulang dan FPS tinggi tidak membuktikan kualitas siaran.

**Kriteria desain untuk ditinjau.** Saat pesanan kosong, host tetap dapat memainkan dan menjelaskan aktivitas yang punya tujuan dan hasil terlihat, misalnya menyiapkan satu batch bakso lalu membuka layanan. Pesanan asli tetap diprioritaskan. Jangan membuat penonton, interaksi atau skor palsu. Hindari ketergantungan pada hadiah dan putaran otomatis tanpa pengawasan. Sediakan cara bagi operator untuk mengenali gambar beku atau sumber terputus. Pertahankan pembekuan simulasi saat jeda. Lihat U12 sebelum menguji siaran. Fitur baru ini belum diimplementasikan.

## Phase 10A · Kontrak A1 · S09

Snapshot v1 mempertahankan sessionId dan seq. state.activity opsional memuat kind (idle atau serving), startedAtMs waktu simulasi dan durationMs null untuk durasi terbuka. Klien menerima Beta 4 tanpa atribut itu. Contoh di tests/contract.test.ts.

POST /api/display memakai JSON DisplayReport (packages/game-sdk/index.ts) dari origin lokal yang sama tiap 2 detik, tanpa token atau identitas penonton. ID layar sementara per dokumen. Balasan 204 jika diterima dan 409 bila sesi lama. Batasi ukuran, laju dan jumlah entri terpisah dari kontrol operator. Jangan ubah state game atau /ws. POST /api/operator tetap memerlukan token, menambah sessionId dan displays berupa DisplayHealth[] per sesi. Pada layar aktif, 8 detik tanpa laporan berarti stale, laporan berlanjut tanpa kemajuan frame berarti stalled setelah 8 detik. waiting menunggu bukti kemajuan. hidden dan disconnected dilaporkan terpisah. Nilai waktu adalah pilihan diagnosis lokal. Pratinjau dan game mandiri dibedakan. Data ini tidak memverifikasi OBS atau kelayakan siaran.

## Phase 10B · Aktivitas koki

Snapshot state.chef bersifat opsional di klien. phase mencakup idle, prepare, cook, clean dan done. elapsedMs dan durationMs mengikuti jam simulasi. Memasak membutuhkan 2 detik persiapan dan 5 detik memasak. Membersihkan meja loket membutuhkan 4 detik. Setelah itu hasil terlihat 2 detik. batches atau cleanups bertambah sekali saat memasuki done. Jeda membekukan waktu, reset menghapus progres dan hasil. Kegiatan koki tidak mengubah skor, waktu layanan atau batas pesanan. Belum ada inventori bahan. Audio memakai klip suasana yang sudah tersedia.

## Phase 10C · Perintah host

POST /api/host memakai JSON {sessionId,requestId,action}, Bearer operator dan pembatasan POST yang sama dengan /api/session/start. requestId adalah ID perintah unik 1–64 karakter ASCII huruf, angka, garis bawah atau tanda hubung. Untuk warung, action menerima cook atau clean. Tolak format salah dengan 400, token salah 401, sesi lama, status tidak berjalan, duplicate atau busy dengan 409. Sukses 200 dengan result accepted, menaikkan seq dan menyiarkan snapshot baru. Simpan 256 ID perintah sukses terakhir per sesi. Klik berikutnya selama koki sibuk tidak memulai tugas baru. Hanya host yang bisa memulai. Poin tetap khusus pelanggan. Tidak ada perulangan otomatis.

## S10 · Interaksi TikFinity dan perilaku per akun · P01–P07

[Laporan dan spesifikasi S10](SRS-TIKFINITY.md) membedakan event Desktop, contoh field konektor, pemicu Actions & Events, implementasi Beta 5 dan metrik turunan. Gunakan T01–T08 untuk validasi format. Keheningan akun tidak membuktikan akun keluar dari LIVE. Tidak ada perubahan kontrak runtime.
