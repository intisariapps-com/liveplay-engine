# Rencana teruji: jawaban chat di luar trigger lintas-game

Status: rancangan, belum terpasang. Branch kerja: `globalttscommentar` dari `dev` commit `793b999`.

Dokumen ini merangkum lampiran pemilik `plan-database-pusat-chat-luar-trigger.md` tanpa menyalin contoh chat atau log LIVE ke repo. Sasaran: komentar yang benar-benar tidak dikenali game dapat memperoleh jawaban singkat dari bank SQLite bersama, tanpa mengambil giliran ucapan gameplay. Bukti frekuensi dan keamanan dari lampiran perlu diuji lagi dengan fixture sintetis; angka log di lampiran bukan hasil verifikasi pada branch ini.

## Hasil review terhadap kode saat ini

1. Baseline lampiran `77dc0f9` telah tertinggal. Di branch ini `apps/server/index.ts` membuat dua store dialog, sementara `registerDialogueRoutes()` hanya menerima `warung-bakso` dan `panjat-pinang`. `_global` harus menjadi scope bank yang diizinkan eksplisit, bukan `gameId` registry (`isValidGameId()` tidak menerima garis bawah). Jangan memilih `_global` sebagai game aktif.
2. `games/warung-bakso/dialogue-store.ts` dan `games/panjat-pinang/dialogue-store.ts` memakai tabel SQLite `dialogue_entries` yang sama, tetapi kategori, validasi placeholder, dan metode pemilihannya berbeda. Bank pusat sebaiknya berupa modul store sendiri di `packages` atau `apps/server`, dengan migrasi dan validator khusus; jangan menumpangkan seed pusat pada store Warung Bakso. Resolver mengembalikan entri scope game lebih dulu, lalu `_global`, tanpa mengubah atau menghapus entri operator.
3. `explain?.('other')` saat ini menerima alasan ringkas, bukan teks, sumber, ID penonton, maupun hasil klasifikasi. Integrasi perlu dilakukan pada jalur `COMMENT` masing-masing game setelah parser game gagal, tanpa mengubah hasil trigger yang diterima. Tetapkan kontrak yang meneruskan `(gameId, source, userId, username, eventId, text)` secara internal; jangan meneruskan teks mentah ke template ucapan.
4. Plan menyebut tab `3. Interaksi & S.A.N.J.U.N.G.` dan `otherChatHint` di registry. UI saat ini memiliki tab dialog per game; letak kendali bank pusat harus diputuskan setelah memeriksa kedua workspace Dashboard. Petunjuk per game lebih tepat menggunakan metadata registry atau kontrak game, dengan teks sesuai perintah nyata; jangan menetapkan `ketik 1-4`/`PINANG atau NAIK` sebelum memeriksa menu aktif.
5. Klaim `0 ms`, aman 100%, dan variasi `>=90%` tidak bisa dijanjikan oleh SQLite, filter kata, atau fragmen. Ukur latensi dan frekuensi pada simulator. `S28` mensyaratkan bank minimal 40 kalimat untuk **game baru**, sehingga jumlah fragmen kombinatorial tidak otomatis memenuhi jumlah baris kategori pusat. Target variasi untuk bank pusat harus ditetapkan tersendiri.
6. Contoh alias typo pada lampiran adalah kandidat, bukan daftar otomatis. Uji batas kata dan tabrakan dengan kata umum sebelum menambah parser. Khusus Panjat Pinang, `baik` tidak boleh menjadi perintah NAIK. Filter drop tidak boleh menggagalkan trigger valid yang sudah ditangani parser.
7. Fase Hybrid LLM ditunda. Jika kelak dipilih, buat keputusan terpisah untuk penyedia, persetujuan operator, privasi, biaya, timeout, dan jalur fallback. Tidak perlu API key untuk bank SQLite pusat.

## Kontrak yang disarankan

- Masukan hanya komentar yang lolos jalur parser game dan belum menghasilkan aksi. Keluaran classifier: `drop` atau salah satu `OTHER_OFF_MENU`, `OTHER_HOW_TO`, `OTHER_GREET_BYE`, `OTHER_PRAISE`, `OTHER_RANDOM_SAFE`, dengan subintent opsional. Aturan keyword dibatasi ukuran, dinormalisasi, dan mencocokkan kata penuh secara default; aturan `substring` memerlukan pratinjau hasil agar tidak memicu kata lain.
- Filter teks aman meliputi panjang, karakter, URL, dan daftar kata yang dapat dikelola. Pemfilteran dilakukan sebelum memilih jawaban; nama pengguna juga melewati sanitasi yang sudah dipakai TTS. Template hanya menerima `{name}` dan `{gameHint}` pada tahap pertama. Hindari `{topic}` dari teks bebas. Validasi panjang setelah placeholder diperluas dan gunakan pemeriksaan FYP yang sudah ada.
- Store pusat memakai `dialogue_entries` dengan `game_id='_global'` serta tabel `other_chat_keywords` baru. Migrasi aditif dan seed `INSERT OR IGNORE`; seed tidak mengaktifkan ulang baris yang sengaja dinonaktifkan operator. Query override per game tidak boleh mengambil kategori lain atau baris `enabled=0`. Keputusan apakah fallback boleh terjadi saat override ada tetapi dinonaktifkan harus eksplisit; usulan: fallback hanya jika tidak ada baris aktif yang layak.
- Jadwal ucapan paling rendah: tolak saat gift, dialog prioritas, tantangan, reminder, atau penutupan aktif. Default fitur **OFF** sampai verifikasi simulator dan kendali operator tersedia, agar upgrade tidak mendadak menambah TTS pada sesi lama. Cooldown global dan per `(source,userId)` memakai jam sesi; reset membersihkan state. Ketika slot sibuk, buang respons kategori ini, tanpa antrean yang dapat menyalip gift. Catat metrik terpilih/ditahan tanpa menyimpan teks asli baru.
- Endpoint pengelolaan tetap melalui autentikasi operator `/api/dialogue` yang sudah ada. Tambahkan `_global` pada allowlist store, bukan menerima scope arbitrer dari body. Validasi kategori, keyword, jumlah entri, ukuran payload, dan izin impor. Pisahkan opsi hapus bank pusat dari bank game, dengan konfirmasi Dashboard. Perubahan preset `POST /api/live` harus langsung menyinkronkan state operator dan mempertahankan preset lama.

## Urutan pemasangan

1. Kunci kontrak dan tes: fixture sintetis untuk lima kategori, drop, trigger yang harus tetap bekerja, batas keyword, dan dua sumber/game. Putuskan teks hint dari menu aktif serta nilai default sakelar. Perbarui PRD/SRS jika kontrak disetujui.
2. Tambah store dan migrasi SQLite pusat; uji seed idempoten, migrasi database lama, override/fallback, disable, dan isolasi scope. Daftarkan berkas runtime baru di `packaging/stage.ts`.
3. Tambah classifier/pacing tanpa dependensi jaringan. Integrasikan setelah parser pada kedua game, dengan tes gift, drama, sesi jeda/reset, penonton berulang, dan suara prioritas. Alias typo dikerjakan terpisah dengan tes parser agar tidak meluaskan trigger tak sengaja.
4. Tambah API pengelolaan scope pusat dan Dashboard untuk list, tambah, aktif/nonaktif, impor/ekspor, keyword, serta sakelar per game. Gunakan dialog konfirmasi bersama; verifikasi isolasi, autentikasi, dan sinkronisasi operator.
5. Jalankan `pnpm check`, `pnpm build`, `pnpm test`, `node --test tests/packaging.test.ts`, audit interaksi dua game, dan tes browser simulator. Pada Windows pemilik, dengarkan TTS bersama adegan gift/komentar cepat. Baru setelah itu pertimbangkan default ON. Tidak ada instalasi layanan database terpisah: bank memakai `settings.db` lokal yang sudah ada. Upgrade aplikasi menjalankan migrasi saat server dimulai; backup SQLite lebih dahulu sebelum UAT pada data operator.

## Syarat lulus

- Trigger valid kedua game tetap menjalankan aksi yang sama; komentar tidak dikenal tidak memicu aksi palsu.
- Scope pusat dapat dikelola operator, dan perubahan pada satu game tidak merusak bank game lain atau data lama.
- Jawaban tidak mengutip chat mentah, tidak diputar saat prioritas gameplay aktif, dan cooldown menahan pengulangan.
- Tes migrasi, isolasi, keamanan input, packaging, dan simulator lulus. UAT audio dan LIVE dicatat terpisah; rencana ini sendiri belum membuktikan implementasi.
