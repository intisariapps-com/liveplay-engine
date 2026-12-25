# LivePlay v0.9.0-beta.5 • Uji penerimaan Windows x64

Mulai dari WINDOWS.md. Lakukan pengujian lokal dahulu. Jangan gunakan gift berbayar untuk pengujian. Jangan merekam terminal atau URL dashboard. Nama penonton terlihat pada layar game. Gunakan akun uji dan data fiktif.

| ID | Langkah | Hasil yang diharapkan |
|---|---|---|
| U01 | Ekstrak ke folder baru, jalankan Start LivePlay.cmd, buka tautan DASHBOARD PRIBADI yang otomatis muncul di Chrome atau Edge | Status terhubung, simulator lokal, warung tampil tanpa memerlukan TikTok |
| U02 | Mulai, kirim bakso 1 dua kali sebagai Budi, lalu kirim halo | Hanya satu Budi. Kiriman kedua saat aktif ditolak, halo diabaikan |
| U03 | Kirim 10 pesanan, perhatikan sekitar satu menit | Antrean maju berurutan. Pelanggan menerima mangkuk, duduk, makan dan keluar. Satu poin per pesanan. Pesan lagi setelah keluar |
| U04 | Coba Suka, Ikuti, Hadiah dengan preset bawaan | Uap bertambah, lampu berubah dan hujan bakso sementara. Bagikan dan Gabung belum memicu efek |
| U05 | Jeda saat makan, tunggu 10 detik, buka /game di tab lain, lanjutkan, reset | Selama jeda skor dan tahap tetap. Setelah lanjut skor masuk sekali. Reset mengosongkan pelanggan dan skor di kedua tampilan |
| U06 | Saat Siap, set batas 1, jeda 60, blokir tes, pilih kualitas rendah. Simpan dan jalankan ulang aplikasi | Preset tetap ada. Nama Tes ditolak dan pelanggan ke-2 tidak masuk saat penuh. Kembalikan batas 30, jeda 0 dan blokir kosong |
| U07 | Masukkan `/game` ke LIVE Studio: via `Tambah tautan` dengan URL `https://.../game` dari `npm run start:tunnel` (atau Browser Source OBS `http://127.0.0.1:3210/game` + Virtual Camera) pada ukuran `1080 × 1920`, lalu klik Terapkan & Fit | URL berakhir `/game`, penuh vertikal 9:16, nama & instruksi terbaca tanpa menutupi papan warung, tidak ada panel operator, token, atau layar hitam |
| U08 | Opsional dengan TikFinity Desktop di PC yang sama dan lingkungan uji yang diizinkan. Pilih TikFinity saat Siap, simpan, mulai, coba komentar sintetis lalu putus dan sambungkan kembali Desktop | Status lokal berubah dan pulih. Tombol simulasi nonaktif. Cek pesanan dan duplikasi. Jika payload tidak cocok, kembali ke simulator dan catat versi. Jangan memulai siaran publik untuk uji ini |
| U09 | Jalankan 60 menit bersama pratinjau LIVE Studio. Catat CPU, GPU, RAM, FPS tiap 10 menit dan saat pesanan ramai | Target 30 FPS, RAM stabil, kontrol responsif, tidak ada crash. Catat penolakan saat kapasitas penuh |
| U10 | Hentikan dengan Ctrl+C, jalankan salinan baru dan buka tautan operator baru | Mode kembali ke simulator, preset tersimpan, antrean dan skor lama hilang sesuai desain |

## U11 · Monitor dan suara Beta 5

Periksa versi, ketik status dan pastikan tidak ada ringkasan nol berulang saat sepi. Ketik bersih lalu link. Tautan pribadi harus muncul kembali di baris terpisah dari /game. Setelah restart, pastikan tab lama menampilkan Sumber & pengaturan terkunci. Buka tautan baru di tab itu dan pastikan kontrol aktif. Uji Like, Follow dan Hadiah dari simulator. Coba ketiga suara secara manual saat sesi berjalan. Periksa mode Mati, jeda dan simpan volume. Di mode Otomatis amati dua menit lebih dari awal sesi. Pastikan halaman game memutar audio, pratinjau senyap dan rekaman OBS terdengar sekali. Hindari merekam tautan pribadi.

## Laporan
Catat versi paket dan Windows, CPU/GPU/RAM, browser, versi TikFinity dan LIVE Studio, ID langkah, lulus/gagal/belum diuji, harapan, hasil nyata dan cara mengulang. Samarkan identitas. Jangan kirim token, berkas database, rekaman chat atau cookie. Jika ada skor ganda, kebocoran identitas, crash atau kontrol tanpa token, hentikan pengujian LIVE.

## Batas beta
Kapasitas awal 30 pelanggan aktif. Uji 1.000 pesanan per menit menerima 45 dan menolak 955. Ini uji aturan penerimaan dan latensi pada komputer cloud. Grafik 3D dan kecepatan PC pengguna diuji terpisah. Belum ada TTS, installer bertanda tangan, pemulihan sesi setelah crash atau game kedua.

## U12 · Kualitas tampilan LIVE saat sepi (S09)

Uji di rekaman lokal OBS atau pratinjau LIVE Studio tanpa siaran publik. Periksa keluaran /game saat Siap, Berjalan tanpa komentar, setelah pesanan terakhir, saat Jeda, saat server putus dan setelah pulih. Bandingkan hasil rekaman dengan dashboard. Amati apakah host dapat menunjukkan aktivitas dengan hasil yang jelas saat sepi. Kirim satu pesanan simulator untuk memeriksa respons dan skor.

Lulus jika aktivitas host terlihat dan bermakna, pesanan berjalan normal tanpa skor buatan, gangguan teridentifikasi dan operator dapat beralih ke adegan host atau mengakhiri siaran saat perlu. Catat kekurangan sebagai pekerjaan lanjutan. Uji lokal tidak membuktikan kelayakan rekomendasi atau monetisasi. Bila sudah ada peringatan, catat teks persis, waktunya, kondisi game dan status pembatasan tanpa identitas atau token. Jangan sengaja memancing peringatan.

## U13 · Kendali host dan dua tampilan (Beta 5)

1. Buka dashboard pribadi di PC uji. Tunggu Pratinjau aktif. Buka /game lewat Buka game atau sumber browser OBS. Periksa Game mandiri terpisah dari Pratinjau. Saat tidak membuka /game, status Belum terdeteksi wajar.
2. Mulai di simulator. Tekan Masak bakso satu kali tanpa komentar. Periksa mangkuk, gerakan mengaduk, uap dan hasil satu kali setelah sekitar tujuh detik simulasi. Tidak ada pelanggan atau skor tambahan.
3. Tekan Bersihkan meja dan kirim satu pesanan simulator. Jeda, pastikan kemajuan berhenti, lalu lanjutkan. Hasil bersih dan poin pelanggan masing-masing bertambah satu. Coba klik aksi berulang saat sibuk. Jangan sampai ada aksi ganda.
4. Tutup halaman game mandiri sambil membiarkan pratinjau terbuka. Tunggu sekitar 12 detik dan periksa Laporan terhenti di dashboard. Buka lagi /game. Pastikan baris baru aktif. Baris lama hilang dalam sekitar satu menit. Periksa gambar aktual di OBS.
5. Reset dan pastikan hasil koki, antrean dan skor kembali kosong. Uji U01–U12 termasuk 60 menit dengan pencatatan kinerja sebelum mengaktifkan rancangan S08.
