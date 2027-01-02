# LivePlay v0.9.0-beta.6 • Uji penerimaan Windows x64

Mulai dari WINDOWS.md. Lakukan pengujian lokal dahulu. Jangan gunakan gift berbayar untuk pengujian. Jangan merekam terminal atau URL dashboard. Nama penonton terlihat pada layar game. Gunakan akun uji dan data fiktif.

| ID | Langkah | Hasil yang diharapkan |
|---|---|---|
| U01 | Ekstrak ke folder baru, jalankan Start LivePlay.cmd, buka tautan DASHBOARD PRIBADI yang otomatis muncul di Chrome atau Edge | Status terhubung, simulator lokal, warung tampil tanpa memerlukan TikTok |
| U02 | Mulai, kirim bakso 1 dua kali sebagai Budi, lalu kirim halo | Hanya satu Budi. Kiriman kedua saat aktif ditolak, halo diabaikan |
| U03 | Kirim 10 pesanan, perhatikan sekitar satu menit | Antrean maju berurutan. Pelanggan menerima mangkuk, duduk, makan dan keluar. Satu poin per pesanan. Pesan lagi setelah keluar |
| U04 | Coba Suka, Ikuti, Hadiah, Bagikan dan Gabung di simulator dengan preset bawaan | Uap bertambah, lampu berubah, gift memicu kategori efek dan ucapan sementara. Bagikan memberi ucapan; Gabung diabaikan. Adapter TikFinity belum memetakan Bagikan |
| U05 | Jeda saat makan, tunggu 10 detik, buka /game di tab lain, lanjutkan, reset | Selama jeda skor dan tahap tetap. Setelah lanjut skor masuk sekali. Reset mengosongkan pelanggan dan skor di kedua tampilan |
| U06 | Saat Siap, set batas 1, jeda 60, blokir tes, pilih kualitas rendah. Simpan dan jalankan ulang aplikasi | Preset tetap ada. Nama Tes ditolak dan pelanggan ke-2 tidak masuk saat penuh. Kembalikan batas 30, jeda 0 dan blokir kosong |
| U07 | Masukkan `/game` ke LIVE Studio: via `Tambah tautan` dengan URL `https://.../game` dari `npm run start:tunnel` (atau Browser Source OBS `http://127.0.0.1:3210/game` + Virtual Camera) pada ukuran `1080 × 1920`, lalu klik Terapkan & Fit | URL berakhir `/game`, penuh vertikal 9:16, nama & instruksi terbaca tanpa menutupi papan warung, tidak ada panel operator, token, atau layar hitam |
| U08 | Opsional dengan TikFinity Desktop di PC yang sama dan lingkungan uji yang diizinkan. Pilih TikFinity saat Siap, simpan, mulai, coba komentar sintetis lalu putus dan sambungkan kembali Desktop | Status lokal berubah dan pulih. Tombol simulasi nonaktif. Cek pesanan dan duplikasi. Jika payload tidak cocok, kembali ke simulator dan catat versi. Jangan memulai siaran publik untuk uji ini |
| U09 | Jalankan 60 menit bersama pratinjau LIVE Studio. Catat CPU, GPU, RAM, FPS tiap 10 menit dan saat pesanan ramai | Target 30 FPS, RAM stabil, kontrol responsif, tidak ada crash. Catat penolakan saat kapasitas penuh |
| U10 | Hentikan dengan Ctrl+C, jalankan salinan baru dan buka tautan operator baru | Mode kembali ke simulator, preset tersimpan, antrean dan skor lama hilang sesuai desain |
| U15 | Pada Setup Windows kandidat, buka Pengaturan Aplikasi → Siapkan HTTPS Lokal, tunggu status `Siap — perlu mulai ulang`, tutup/buka LivePlay, lalu periksa transport dan `https://127.0.0.1:3210/game.html` | Sertifikat loopback tersimpan di user-data, server baru melaporkan HTTPS, Dashboard dan `/game.html` terbuka tanpa error sertifikat pada akun operator. Uji juga Browser Source LIVE Studio/CEF dan WSS, catat hasil sebagai UAT terpisah; tidak ada bukti CEF dari tes simulator. |

## U16 — Jendela Dashboard LivePlay (Windows x64)

| ID | Langkah | Hasil yang diharapkan |
|---|---|---|
| U16.1 | Pasang Setup kandidat, jalankan **LivePlay**, dan amati proses membuka aplikasi | Satu jendela LivePlay memuat Dashboard; tidak muncul jendela Operator kecil dan tidak membuka browser eksternal. |
| U16.2 | Gunakan Dashboard beberapa menit, termasuk pratinjau game bila diperlukan | Dashboard, API lokal, dan WebSocket tetap tersambung; pengaturan tema lokal tetap dapat dibuka dan dipakai. |
| U16.3 | Tutup jendela LivePlay, tunggu paling lama 10 detik, lalu periksa port 3210/proses Node yang dimiliki aplikasi | Shutdown pipe menghentikan server tanpa child yatim. Tidak ada proses lain yang dihentikan. |
| U16.4 | Jalankan CLI Dev pada port 3210 yang sama, lalu coba jalankan **LivePlay** | Launcher menjelaskan server LivePlay sudah aktif dan tidak mengambil alih atau menghentikan server Dev. |
| U16.5 | Jalankan proses uji lokal yang diketahui memakai port 3210, lalu jalankan **LivePlay** | Launcher memberi tahu port dipakai aplikasi lain, tidak mengirim shutdown ke proses tersebut, dan tidak menunggu 45 detik tanpa penjelasan. |

## U11 · Monitor dan suara Beta 5

Periksa versi, ketik status dan pastikan tidak ada ringkasan nol berulang saat sepi. Ketik bersih lalu link. Tautan pribadi harus muncul kembali di baris terpisah dari /game. Setelah restart, pastikan tab lama menampilkan Sumber & pengaturan terkunci. Buka tautan baru di tab itu dan pastikan kontrol aktif. Uji Like, Follow dan Hadiah dari simulator. Coba ketiga suara secara manual saat sesi berjalan. Periksa mode Mati, jeda dan simpan volume. Di mode Otomatis amati dua menit lebih dari awal sesi. Pastikan halaman game memutar audio, pratinjau senyap dan rekaman OBS terdengar sekali. Hindari merekam tautan pribadi.

## Laporan
### UAT bukti audio siaran (S06)

1. Jalankan branch kandidat dari repo, aktifkan `evalChat` dan TTS, lalu gunakan halaman **`/game` mandiri** sebagai sumber browser LIVE Studio. Jalankan simulator dengan komentar sintetis; periksa audio di mixer LIVE Studio dan pastikan sumber tidak dibisukan.
2. Jalankan `npm run eval:report -- warung-bakso` di folder repo yang memiliki `logs/`. Harapkan `selected`, `clip_ready`, `shown`, `playback_started`, dan `playback_finished` untuk `utteranceId` yang sama. Bila `playback_failed`, catat alasan; bila hanya `clip_ready`, periksa URL sumber, autoplay, dan laporan `/api/display` pada status operator.
3. Rekam keluaran LIVE Studio, kemudian dengarkan dari perangkat atau akun kedua. Cocokkan waktu dan isi satu ucapan dengan `utteranceId` di log. Simpan rekaman dan log di luar Git; samarkan identitas penonton. Tanda lulus audio penonton adalah ucapan yang sama jelas terdengar pada rekaman penerima, bukan sekadar klip siap atau callback browser.
4. Picu enam ajakan gift sintetis dalam simulator; catat teks yang **terdengar** dan pastikan tidak ada dua kalimat sama berurutan. Frekuensi CTA sengaja tidak diubah pada kandidat ini.

Catat versi paket dan Windows, CPU/GPU/RAM, browser, versi TikFinity dan LIVE Studio, ID langkah, lulus/gagal/belum diuji, harapan, hasil nyata dan cara mengulang. Samarkan identitas. Jangan kirim token, berkas database, rekaman chat atau cookie. Jika ada skor ganda, kebocoran identitas, crash atau kontrol tanpa token, hentikan pengujian LIVE.

## Batas beta
Kapasitas 30 pelanggan nyata ditambah sampai 15 NPC opsional. Uji lama 1.000 pesanan per menit menerima 45 dan menolak 955. Ini uji aturan penerimaan dan latensi pada komputer cloud. Grafik 3D dan kecepatan PC pengguna diuji terpisah. TTS browser opsional tersedia; belum ada Neural TTS backend, installer bertanda tangan, pemulihan sesi setelah crash atau game kedua.

## U12 · Kualitas tampilan LIVE saat sepi (S09)

Uji di rekaman lokal OBS atau pratinjau LIVE Studio tanpa siaran publik. Periksa keluaran /game saat Siap, Berjalan tanpa komentar, setelah pesanan terakhir, saat Jeda, saat server putus dan setelah pulih. Bandingkan hasil rekaman dengan dashboard. Amati apakah host dapat menunjukkan aktivitas dengan hasil yang jelas saat sepi. Kirim satu pesanan simulator untuk memeriksa respons dan skor.

Lulus jika aktivitas host terlihat dan bermakna, pesanan berjalan normal tanpa skor buatan, gangguan teridentifikasi dan operator dapat beralih ke adegan host atau mengakhiri siaran saat perlu. Catat kekurangan sebagai pekerjaan lanjutan. Uji lokal tidak membuktikan kelayakan rekomendasi atau monetisasi. Bila sudah ada peringatan, catat teks persis, waktunya, kondisi game dan status pembatasan tanpa identitas atau token. Jangan sengaja memancing peringatan.

## U13 · Kendali host dan dua tampilan (Beta 5)

1. Buka dashboard pribadi di PC uji. Tunggu Pratinjau aktif. Buka /game lewat Buka game atau sumber browser OBS. Periksa Game mandiri terpisah dari Pratinjau. Saat tidak membuka /game, status Belum terdeteksi wajar.
2. Mulai di simulator. Tekan Masak bakso satu kali tanpa komentar. Periksa mangkuk, gerakan mengaduk, uap dan hasil satu kali setelah sekitar tujuh detik simulasi. Tidak ada pelanggan atau skor tambahan.
3. Tekan Bersihkan meja dan kirim satu pesanan simulator. Jeda, pastikan kemajuan berhenti, lalu lanjutkan. Hasil bersih dan poin pelanggan masing-masing bertambah satu. Coba klik aksi berulang saat sibuk. Jangan sampai ada aksi ganda.
4. Tutup halaman game mandiri sambil membiarkan pratinjau terbuka. Tunggu sekitar 12 detik dan periksa Laporan terhenti di dashboard. Buka lagi /game. Pastikan baris baru aktif. Baris lama hilang dalam sekitar satu menit. Periksa gambar aktual di OBS.
5. Reset dan pastikan hasil koki, antrean dan skor kembali kosong. Uji U01–U12 termasuk 60 menit dengan pencatatan kinerja sebelum mengaktifkan rancangan S08.

## U14 · Kandidat integrasi Beta 6 (S06, S11, S12)

1. Aktifkan TTS melalui aturan langsung, kirim Follow di simulator dan dengarkan `/game`. Pratinjau harus senyap. Uji jeda/lanjut, putus server, toggle mati, reset dan restart; pilihan TTS bertahan. Catat suara Indonesia dan izin audio di browser target.
2. Uji gift sintetis `5655` (flower), `Coffee`, `5269` (party) dan ID tak dikenal (rain), lalu Like/Follow/Share. Verifikasi banner 3,5 detik, cooldown ucapan Like 6 detik, pembekuan saat jeda, dan CTA tetap terbaca. Untuk nama gift gunakan fixture simulator; penerusan gift nyata TikFinity tetap perlu bukti terpisah.
3. Blokir kata uji, kirim nama pemain/nama gift yang memuatnya; tidak boleh tampil atau dibacakan. Kembalikan filter setelah pengujian.
4. Atur NPC 0 lalu 15; kirim pesanan nyata dan pastikan mendapat prioritas loket, NPC tidak menambah skor. Aktifkan batas mangkuk, tunggu meja tumpah, uji pembersihan manual/otomatis. Saat semua meja bersih, komentar `bersih` memicu inspeksi; tombol host tetap melakukan bersih biasa.
5. Jalankan paket baru dari folder terpisah, uji `/game` lokal dan URL tunnel dengan data sintetis. Dashboard/kontrol harus ditolak lewat host tunnel. Ulangi U09 60 menit pada kandidat ini; catatan versi lama bukan kelulusan Beta 6.
