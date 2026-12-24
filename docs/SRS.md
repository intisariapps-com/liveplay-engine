# LivePlay • SRS dan blueprint v0.1.1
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

Reset dari sesi aktif termasuk ready dan paused memanggil destroy lalu membuat sesi ready baru. Operator perlu memulai ulang dengan start agar game tidak langsung berjalan setelah reset. Destroy eksplisit bersifat final dengan state null. Saat berganti game panggil destroy lalu buat pengendali baru. Belum ada jam simulasi atau pemuatan preset dari disk.
