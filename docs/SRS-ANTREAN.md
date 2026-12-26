# S08 · Antrean, empat bangku dan perintah keluar

**Usulan pascastabilisasi · Belum diimplementasikan · P01–P05, P06, P07**

Pemilik menginginkan maksimal sepuluh orang terlihat mengantre, duduk otomatis, komentar `keluar`, teguran pemilik warung dan animasi keluar otomatis. Waktu, gaya dialog dan perlakuan poin di bawah adalah usulan untuk diuji. Kontrak [beta pertama](SRS.md) tetap berlaku sampai usulan ini diaktifkan.

## 1. Prioritas dan syarat mulai

1. **Sekarang** pertahankan beta. Jalankan [U01–U10](MANUAL_TESTING.md), termasuk uji 60 menit di PC target. Dokumentasikan hasil dan selesaikan dahulu masalah kritis seperti crash, antrean macet, kursi ganda, skor ganda, kegagalan kontrol dan koneksi ulang. Jangan menganggap langkah yang belum diuji sudah lulus.
2. **Sesudah alur dasar stabil** uji batas tampilan sepuluh orang dan FIFO dengan waktu makan beta. Lanjutkan ke uji perintah keluar, pengingat teks, batas waktu dan animasi di simulator. Gunakan pengaturan eksperimental terpisah yang mati secara bawaan.
3. **Terakhir untuk S08** validasi komentar dari TikFinity pada Windows, lalu coba TTS opsional. Aktifkan di LIVE hanya sesudah pengiriman komentar, moderasi nama dan jalur audio terbukti bekerja. Operator harus bisa mematikan suara segera. Untuk kembali ke aturan beta, ganti preset saat sesi siap agar pesanan aktif tidak berubah di tengah jalan.

S08 tidak mengaktifkan katalog ide S07. Tinjauan S07 tetap paling akhir.

## 2. Perilaku yang sudah ada

Pada commit 7433716, [logika warung](../games/warung-bakso/play.ts) memiliki satu loket dan empat ID bangku 0–3. [Tata letak](../apps/renderer/layout.ts) dan [model 3D](../apps/renderer/art.ts) menyediakan empat meja dengan satu bangku per meja. Batas bawaan 30 mencakup seluruh pelanggan aktif dari muncul sampai hilang. Belum ada batas eksplisit sepuluh orang dalam tampilan antrean.

Tanpa menunggu, alur beta memerlukan sekitar 15 detik waktu simulasi. Muncul 1 detik, berjalan ke antrean 2, memesan 2, menerima 1, berjalan menuju bangku 2, makan 5 dan keluar 2. Karakter mendapat satu poin dan melepas bangku ketika mulai keluar. Saat ini hanya komentar pesanan yang diproses. Adaptor TikFinity sudah memetakan chat ke COMMENT. Belum ada pengingat suara.

## 3. Antrean dan bangku

- Server mengurutkan pesanan valid menurut urutan penerimaan. Gunakan satu pesanan aktif per kombinasi sesi, sumber dan ID pemain. Nama tampilan tidak menentukan identitas. Pesanan berulang tidak mengubah posisi. Like, gift dan follow tidak memberi prioritas.
- **Batas tampilan 10** mencakup SPAWN, WALK_TO_QUEUE, WAITING, ORDERING dan RECEIVING termasuk orang di loket. WALK_TO_SEAT, EATING dan LEAVING di luar hitungan barisan. Tidak perlu mengisi sepuluh posisi jika pemain lebih sedikit.
- **Batas aktif** tetap mengikuti preset 1–30, termasuk yang tidak terlihat. Nomor 11 dan seterusnya yang sudah diterima tetap berada di FIFO. Tampilkan satu indikator seperti “+6 menunggu”. Saat kepala antrean berangkat ke meja, tampilkan urutan berikutnya. Saat kapasitas aktif penuh, kembalikan full dan tampilkan pemberitahuan singkat tanpa menjanjikan posisi. Jangan membuat daftar tunggu tanpa batas.
- Renderer menghitung posisi dari urutan server, menampilkan maksimal sepuluh model antre beserta nama. Susun barisan berbelok bila perlu. Jangan sekadar memotong sepuluh pelanggan pertama dari seluruh daftar karena pelanggan yang duduk dan keluar juga perlu digambar. Tinjau posisi terhadap meja, tulisan dan area komentar di 1080 × 1920.
- Pertahankan satu loket, layanan 2 + 1 detik per pesanan. Jika semua bangku penuh, pelanggan terdepan tetap di RECEIVING tanpa menahan pemrosesan komentar atau jam. Ketika bangku tersedia, server mencadangkannya untuk satu pesanan sebelum pelanggan berjalan. Pemesanan berikutnya boleh maju setelah loket kosong.
- Setiap bangku paling banyak satu pemilik. Simpan lokasi asal untuk animasi keluar terpisah dari kepemilikan bangku agar pelanggan dari sisi kanan tidak berpindah mendadak ke kiri. Satu pelanggan tidak boleh kembali antre sampai animasi keluar selesai.

## 4. Jam makan dan perintah

Contoh awal menggunakan detik simulasi sejak pelanggan benar-benar duduk. Gunakan tick server 100 ms dan perbandingan waktu yang telah melewati ambang. Hindari timer per karakter di browser.

| Waktu sejak duduk | Tindakan |
|---|---|
| 0 detik | Masuk EATING. Tampilkan “Ketik KELUAR jika sudah selesai”. Terima perintah sejak duduk. |
| 0 hingga sebelum 8 detik | Jika pemain mengetik keluar, langsung mulai LEAVING dengan animasi sukarela. Batalkan pengingatnya. |
| 8 detik | Jika masih duduk, **tidak ada bangku lain yang kosong** (seluruh bangku layak pakai sudah ditempati penonton nyata), dan jumlah pengantre nyata melebihi jumlah pemakan aktif yang sudah ditegur (`waitingReal > activeWarned`), tampilkan satu teguran pada pemakan terlama (selama belum ada banner teguran lain yang sedang tampil). Ajukan TTS satu kali bila diaktifkan. Bila masih ada kursi kosong, hanya NPC yang mengantre/duduk, atau defisit kursi sudah tercukupi, jangan menegur pemakan lainnya dan bersihkan teguran begitu kursi tersedia. |
| 8 hingga sebelum 15 detik | Tetap terima keluar. Komentar lain tidak memperpanjang waktu atau memicu teguran baru. |
| 15 detik | Bila masih duduk, mulai LEAVING otomatis. Karakter berdiri, pemilik menunjuk pintu dan karakter bergegas pergi. Tidak ada tindakan terhadap akun penonton. |
| 2 detik setelah mulai keluar | Hapus karakter dan label. Pemain boleh memesan lagi sesuai cooldown yang berlaku. |

Perintah adalah satu kata `keluar` sesudah trim dan pencocokan tanpa membedakan kapital. Pesan “jangan keluar”, mention pemain lain dan komentar dari pemain berbeda tidak mengeluarkan target. Sebelum duduk atau sesudah mulai LEAVING, abaikan perintah tanpa menghapus pesanan. Perintah keluar lebih dahulu diperiksa daripada pola pesanan dan cooldown pemesanan.

Gunakan satu fungsi penyelesaian untuk keluar biasa maupun otomatis. Hanya transisi pertama dari EATING yang boleh melepas kursi, menambah satu poin, membatalkan pengingat dan menentukan alasan keluar. Periksa sessionId, orderId dan fase pada tiap efek tertunda. Jika perintah dan waktu habis bertepatan, proses sekali sesuai urutan server. Jangan menunggu audio atau konfirmasi renderer untuk membebaskan kursi. Pertahankan satu poin untuk kedua cara keluar agar pemain tidak dirugikan oleh chat terlambat.

**Contoh Budi.** Jika Budi duduk pada 00:08 dan ada orang menunggu, ingatkan pada 00:16. Jika ia mengetik `keluar` pada 00:18, bangku langsung bebas dan ia hilang pada 00:20. Jika diam, bangku bebas pada 00:23 dan ia hilang pada 00:25.

## 5. Koneksi dan mitigasi

Alur yang diusulkan memakai jalur yang sama untuk simulator dan TikFinity. Adaptor mengirim COMMENT ke validasi dan deduplikasi, lalu sesi aktif meneruskan event ke plugin warung. Server mengirim snapshot berurutan melalui WS ke dashboard dan tampilan game. Tidak perlu akses langsung dari browser ke akun penonton.

| Kondisi | Tindakan |
|---|---|
| Chat ganda, spam, dua nama sama | Dedup berdasarkan ID event. Cocokkan ID pemain dan pesanan aktif. Abaikan event dari sesi atau koneksi lama. Jangan membolehkan input simulator dalam mode LIVE. |
| Komentar terlambat setelah pesan ulang | Bila ada waktu pengiriman tepercaya, abaikan perintah yang dikirim sebelum waktu duduk pesanan baru. Adaptor beta hanya memiliki waktu terima lokal. Tanpa informasi tambahan, chat lama dengan ID baru tidak bisa dibedakan secara sempurna. Jika replay teramati, nonaktifkan keluar manual untuk LIVE sampai teratasi. |
| TikFinity terputus | Pisahkan status koneksi dari status sesi. Tampilkan peringatan operator, hentikan teguran personal dan gunakan teks netral. Jam tetap berjalan selama sesi running, pelanggan lama keluar otomatis. Setelah tersambung jangan membacakan pengingat tertinggal. |
| Browser putus atau dua layar terbuka | Saat tersambung kembali ambil snapshot lengkap. Abaikan seq lama dalam sesi sama. Render sisa waktu dari server. Gunakan satu pemutar suara yang ditunjuk agar pratinjau dan overlay tidak berbicara bersamaan. |
| Pause, reset dan pergantian sumber | Pause membekukan jam dan menghentikan audio. Resume melanjutkan sisa waktu tanpa mengulang teguran. Reset membuang antrean, pemilik bangku, pengingat dan audio lama. Pergantian sumber hanya saat ready. |
| Server berhenti | Sesi beta ada di memori. Mulai dari sesi baru tanpa menghidupkan ulang pesan atau audio lama. Bedakan dari pemulihan koneksi browser. |

Rancangan snapshot tambahan mencakup orderId, urutan FIFO, posisi duduk, waktu peringatan dan batas selesai dalam jam simulasi, serta alasan keluar manual atau timeout. Jika kompatibilitas berubah, naikkan versi kontrak dan uji kedua klien. Hindari mengirim teks komentar mentah ke overlay.

## 6. Suara pemilik kedai

- Tampilkan teks dahulu. Contoh “Budi, yuk selesaikan baksonya. Teman-teman sudah antre!” atau “Eh, Budi, baksonya enak sampai ketiduran? Ketik keluar kalau sudah selesai.”
- Gunakan hanya templat yang disetujui. Normalisasi nama, batasi panjang, buang karakter kontrol dan markup serta moderasi sebelum tampil dan sebelum dibaca. Gunakan “Kak” jika nama tidak aman atau sulit dibaca. Jangan membacakan isi chat bebas.
- Maksimal satu permintaan suara per pesanan. Satu suara aktif pada satu waktu dengan jarak awal minimal lima detik. Jika sibuk, cukup teks. Buang audio jika pemain sudah keluar, sesi berubah, mode jeda, koneksi bermasalah atau waktu tersisa tidak cukup. Jangan memutar ulang dari snapshot.
- TTS gagal, izin autoplay ditolak, perangkat tanpa audio atau penyedia lambat tidak boleh menghambat loket. Batasi waktu tunggu persiapan audio dua detik. Operator dapat membisukan audio. Utamakan pemrosesan lokal dan hindari mengirim identitas ke layanan eksternal tanpa penilaian privasi.

## 7. Kapasitas dan pengujian sebelum aktivasi

Batas tampilan tidak menaikkan laju pelayanan. Dengan empat bangku yang dicadangkan selama 2 detik berjalan ditambah 15 detik duduk, kapasitas teoretis bila semua diam sekitar 4 × 60 / 17 = 14,1 pelanggan per menit. Loket sendiri mampu paling banyak 60 / 3 = 20 per menit. Ini perkiraan kondisi stabil, bukan hasil pengukuran. Bandingkan dengan [uji beta](PERFORMANCE.md) menggunakan skenario setara. Bedakan pesanan diterima dari pelanggan yang selesai.

| Uji | Bukti yang dibutuhkan |
|---|---|
| A01 · 0, 1, 10, 11, 30 dan 31 pesanan serentak | Maksimal 10 orang di barisan. Saat 30 diterima sebelum ada yang duduk, indikator +20. Pesanan ke-31 ditolak. Tidak ada label tersembunyi yang tertinggal. |
| A02 · Empat bangku terisi | Pemain kelima menunggu, menerima tepat satu bangku yang bebas sesuai FIFO. Tidak ada tabrakan reservasi dan arah keluar benar dari keempat bangku. |
| A03 · Jam tiruan | Uji tepat sebelum dan saat detik 8 dan 15, keluar dini, tanpa antrean, jeda, reset, pesan ganda dan kondisi bersamaan. Skor sekali, pengingat maksimal sekali, tidak ada bangku terkunci. |
| A04 · Koneksi dan audio | Putuskan adaptor dan dua browser, simulasikan audio lambat atau gagal, uji nama terlarang dan replay. Tidak ada suara ganda atau perintah lintas pemain. |
| A05 · Beban | Ulangi skenario 100, 500 dan 1.000 komentar per menit dengan semua diam serta sebagian keluar cepat. Catat waktu tunggu p95, jumlah selesai, penolakan, FPS dan memori. Bila antrean memburuk, pendekkan waktu duduk atau pertahankan aturan beta. |

S08 baru layak dipertimbangkan untuk diaktifkan setelah bukti uji dicatat. Jika konektor atau audio belum andal, pertahankan pengaturan stabil yang terakhir teruji.
