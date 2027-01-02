# Rencana bertahap: jawaban chat di luar trigger Warung Bakso

Status: bank, jalur runtime, dan aturan keyword operator Warung tersedia pada branch `globalttscommentar` dengan sakelar OFF bawaan; verifikasi browser simulator lulus, UAT audio/LIVE belum selesai.

Dokumen ini merangkum lampiran pemilik `plan-database-pusat-chat-luar-trigger.md` tanpa menyalin contoh chat atau log LIVE ke repo. Sasaran tahap pertama: komentar yang benar-benar tidak dikenali Warung Bakso dapat memperoleh jawaban singkat dari bank SQLite Warung, tanpa mengambil giliran ucapan gameplay. Logika classifier dibuat bersama agar game lain kelak bisa memakainya dengan bank sendiri. Angka log di lampiran bukan hasil verifikasi pada branch ini.

## Hasil review terhadap kode saat ini

### Fokus implementasi pertama

Warung Bakso menjadi game pertama. Game lain kelak dapat memakai classifier dan aturan pacing dasar, dengan kategori/kalimat yang sesuai game itu. Pada tahap awal tidak perlu bank `_global`; rencana scope pusat di bawah adalah opsi ekspansi setelah alur Warung terbukti. `mie ayam`, pertanyaan menu, dan hutang sudah ditangani `CHAT_GIMMICK` dan tidak masuk jalur baru. Perintah BAKSO, cuaca, emote, gift, dan penolakan order juga tetap mendahului jawaban chat bebas.

1. Baseline lampiran `77dc0f9` telah tertinggal. Di branch ini `apps/server/index.ts` membuat dua store dialog, sementara `registerDialogueRoutes()` hanya menerima `warung-bakso` dan `panjat-pinang`. `_global` harus menjadi scope bank yang diizinkan eksplisit, bukan `gameId` registry (`isValidGameId()` tidak menerima garis bawah). Jangan memilih `_global` sebagai game aktif.
2. `games/warung-bakso/dialogue-store.ts` dan `games/panjat-pinang/dialogue-store.ts` memakai tabel SQLite `dialogue_entries` yang sama, tetapi kategori, validasi placeholder, dan metode pemilihannya berbeda. Bank pusat sebaiknya berupa modul store sendiri di `packages` atau `apps/server`, dengan migrasi dan validator khusus; jangan menumpangkan seed pusat pada store Warung Bakso. Resolver mengembalikan entri scope game lebih dulu, lalu `_global`, tanpa mengubah atau menghapus entri operator.
3. `explain?.('other')` saat ini menerima alasan ringkas, bukan teks, sumber, ID penonton, maupun hasil klasifikasi. Integrasi perlu dilakukan pada jalur `COMMENT` masing-masing game setelah parser game gagal, tanpa mengubah hasil trigger yang diterima. Tetapkan kontrak yang meneruskan `(gameId, source, userId, username, eventId, text)` secara internal; jangan meneruskan teks mentah ke template ucapan.
4. Plan menyebut tab `3. Interaksi & S.A.N.J.U.N.G.` dan `otherChatHint` di registry. UI saat ini memiliki tab dialog per game; letak kendali bank pusat harus diputuskan setelah memeriksa kedua workspace Dashboard. Petunjuk per game lebih tepat menggunakan metadata registry atau kontrak game, dengan teks sesuai perintah nyata; jangan menetapkan `ketik 1-4`/`PINANG atau NAIK` sebelum memeriksa menu aktif.
5. Klaim `0 ms`, aman 100%, dan variasi `>=90%` tidak bisa dijanjikan oleh SQLite, filter kata, atau fragmen. Ukur latensi dan frekuensi pada simulator. `S28` mensyaratkan bank minimal 40 kalimat untuk **game baru**, sehingga jumlah fragmen kombinatorial tidak otomatis memenuhi jumlah baris kategori pusat. Target variasi untuk bank pusat harus ditetapkan tersendiri.
6. Contoh alias typo pada lampiran adalah kandidat, bukan daftar otomatis. Uji batas kata dan tabrakan dengan kata umum sebelum menambah parser. Khusus Panjat Pinang, `baik` tidak boleh menjadi perintah NAIK. Filter drop tidak boleh menggagalkan trigger valid yang sudah ditangani parser.
7. Fase Hybrid LLM ditunda. Jika kelak dipilih, buat keputusan terpisah untuk penyedia, persetujuan operator, privasi, biaya, timeout, dan jalur fallback. Tidak perlu API key untuk bank SQLite pusat.

## Kontrak yang disarankan

- Masukan hanya komentar yang lolos jalur parser game dan belum menghasilkan aksi. Keluaran classifier: `DROP_SILENT` atau salah satu `OTHER_OFF_MENU`, `OTHER_HOW_TO`, `OTHER_GREET_BYE`, `OTHER_PRAISE`, `OTHER_RANDOM_SAFE`. Aturan keyword dibatasi ukuran, dinormalisasi, dan mencocokkan kata penuh secara default; aturan `substring` memerlukan pratinjau hasil agar tidak memicu kata lain.
- Filter teks aman meliputi panjang, karakter, URL, dan daftar kata yang dapat dikelola. Pemfilteran dilakukan sebelum memilih jawaban; nama pengguna juga melewati sanitasi yang sudah dipakai TTS. Template hanya menerima `{name}` dan `{gameHint}` pada tahap pertama. Hindari `{topic}` dari teks bebas. Validasi panjang setelah placeholder diperluas dan gunakan pemeriksaan FYP yang sudah ada.
- Tahap pertama memakai bank `dialogue_entries` dengan `game_id='warung-bakso'`. Migrasi aditif dan seed `INSERT OR IGNORE`; seed tidak mengaktifkan ulang baris yang sengaja dinonaktifkan operator. Tabel `other_chat_keywords` baru dapat menyimpan aturan operator, diisolasi per scope. Scope `_global` dan fallback ke sana merupakan perluasan tersendiri setelah tahap Warung lulus.
- Jadwal ucapan paling rendah: tolak saat gift, dialog prioritas, tantangan, reminder, atau penutupan aktif. Default fitur **OFF** sampai verifikasi simulator dan kendali operator tersedia, agar upgrade tidak mendadak menambah TTS pada sesi lama. Cooldown global dan per `(source,userId)` memakai jam sesi; reset membersihkan state. Ketika slot sibuk, buang respons kategori ini, tanpa antrean yang dapat menyalip gift. Catat metrik terpilih/ditahan tanpa menyimpan teks asli baru.
- Endpoint pengelolaan tetap melalui autentikasi operator `/api/dialogue` yang sudah ada, dibatasi ke bank Warung pada tahap pertama. Validasi kategori, keyword, jumlah entri, ukuran payload, dan izin impor. Konfirmasi penghapusan memakai dialog Dashboard bersama. Perubahan preset `POST /api/live` harus langsung menyinkronkan state operator dan mempertahankan preset lama.

## Urutan pemasangan

1. Kunci kontrak dan tes Warung: fixture sintetis untuk lima kategori, drop, trigger yang harus tetap bekerja, dan batas keyword. Putuskan teks hint dari menu aktif serta nilai default sakelar. Perbarui PRD/SRS sebelum mengubah perilaku runtime.
2. Tambah kategori bank Warung dan migrasi SQLite jika diperlukan; uji seed idempoten, migrasi database lama, disable, dan isolasi scope. Daftarkan berkas runtime baru di `packaging/stage.ts`.
3. Gunakan classifier bersama dan tambah pacing tanpa dependensi jaringan. Integrasikan setelah parser Warung, dengan tes gift, drama, sesi jeda/reset, penonton berulang, dan suara prioritas. Alias typo dikerjakan terpisah dengan tes parser agar tidak meluaskan trigger tak sengaja.
4. Tambah API dan Dashboard Warung untuk list, tambah, aktif/nonaktif, impor/ekspor, keyword, serta sakelar. Gunakan dialog konfirmasi bersama; verifikasi autentikasi dan sinkronisasi operator.
5. Jalankan `pnpm check`, `pnpm build`, `pnpm test`, `node --test tests/packaging.test.ts`, audit interaksi Warung, dan tes browser simulator. Pada Windows pemilik, dengarkan TTS bersama adegan gift/komentar cepat. Baru setelah itu pertimbangkan default ON dan adaptasi Panjat Pinang. Tidak ada instalasi layanan database terpisah: bank memakai `settings.db` lokal yang sudah ada. Backup SQLite lebih dahulu sebelum UAT pada data operator.

### Progres tahap awal

- [x] Petakan prioritas parser Warung dan tes regresi `BAKSO`, `CHAT_GIMMICK`, serta dua komentar yang saat ini menjadi `other`.
- [x] Buat classifier murni `packages/game-sdk/other-chat-router.ts` dan tes sintetis untuk lima intent, drop dasar, serta keyword terkonfigurasi. Runtime Warung kini memanggilnya setelah parser.
- [x] Tentukan bank dialog Warung dan pacing, lalu hubungkan classifier ke cabang `other` dengan sakelar operator OFF bawaan. Classifier belum mengklaim mendeteksi seluruh konten sensitif.
- [x] Tambah kendali keyword operator dengan SQLite, API, dan Dashboard Warung.
- [x] Verifikasi browser Dashboard dan audit interaksi Warung dengan data sintetis.
- [ ] UAT audio/LIVE perangkat pemilik, baru rancang adaptasi game berikutnya.

## Syarat lulus

- Trigger valid Warung tetap menjalankan aksi yang sama; komentar tidak dikenal tidak memicu aksi palsu.
- Bank Warung dapat dikelola operator tanpa merusak bank Panjat Pinang atau data lama.
- Jawaban tidak mengutip chat mentah, tidak diputar saat prioritas gameplay aktif, dan cooldown menahan pengulangan.
- Tes migrasi, isolasi, keamanan input, packaging, dan simulator lulus. UAT audio dan LIVE dicatat terpisah; rencana ini sendiri belum membuktikan implementasi.
