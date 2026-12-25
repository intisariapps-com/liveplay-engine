# LivePlay Engine • PRD v0.1
Nama kerja. Produk pertama adalah Warung Bakso Nusantara. Acuan ide berasal dari tutorial Instagram DhT217ZyE3e yang diunggah pengguna. Rujukan itu menjelaskan alur interaksi. Aset, karakter dan kode akan dibuat sendiri atau memakai lisensi yang sesuai.

## Tujuan dan pengguna
Streamer Windows dapat menguji lalu menayangkan game vertikal dari satu komputer tanpa VPS. Penonton ikut bermain lewat komentar gratis. Pengembang dapat memasang game kedua tanpa mengubah integrasi TikTok. Satu sesi menjalankan satu game. Bahasa antarmuka awal Indonesia.

## Perjalanan pengguna dan kriteria penerimaan
|ID|Prioritas|Hasil yang dapat diuji|
|---|---|---|
|P01|Demo lokal|Operator memilih simulator, menekan mulai dan mengirim komentar. Tanpa akun TikTok, nama penonton tampil di antrean sesuai urutan masuk.|
|P02|Demo lokal|Penonton mengetik BAKSO, bakso 1 atau variasi bakso/baso sesuai SRS. Satu ID pemain hanya punya satu pesanan aktif. Perintah bersih memicu kegiatan koki tanpa poin; komentar lain diabaikan. Setelah keluar pemain bisa kembali.|
|P03|Demo lokal|Karakter muncul, berjalan, antre, memesan, menerima mangkuk, mencari kursi, makan dan keluar. Poin bertambah sekali setelah makan. Jika semua kursi penuh, karakter menunggu.|
|P04|Demo lokal|Like meningkatkan uap, follow menyalakan lampu dan gift memicu salah satu dari empat kategori efek. Like, follow, gift dan share memberi ucapan personal; share baru tersedia melalui simulator. Efek sementara berakhir dan tidak menghalangi instruksi bermain.|
|P05|Demo lokal|Operator dapat menjeda, melanjutkan, mereset sesi dan menyalin URL tampilan. Tampilan 1080 × 1920 hanya memuat game, instruksi dan papan peringkat.|
|P06|Uji LIVE|Operator melihat status koneksi dan kegagalan. Setelah tersambung ulang, pengiriman ulang event yang sama tidak menggandakan hadiah dalam jendela deduplikasi.|
|P07|Uji LIVE|Operator mengatur pemetaan gift, batas antrean, cooldown, kualitas dan TTS. Teks yang diblokir tidak tampil atau dibacakan. Preset tetap ada setelah restart.|
|P08|Ekspansi|Operator mengganti game dari katalog. Game lama berhenti, statistik terpisah dan konektor tetap berfungsi.|

## Batas rilis
Demo mencakup P01–P05. Uji LIVE tertutup membutuhkan P06–P07 serta uji pada Windows dengan LIVE Studio. Distribusi publik menunggu pemeriksaan kebijakan TikTok dan lisensi aset. P08 divalidasi dengan game kedua yang mekaniknya berbeda, misalnya balapan. Inventori, pencapaian, katalog daring, multiuser cloud dan monetisasi ditunda. Koin hanya poin virtual tanpa nilai tunai.

## Arah visual dan evaluasi
Kamera isometrik, bentuk low-poly, warung khas Indonesia, papan nama jelas, meja di sisi antrean, instruksi di area aman. Uji keterbacaan lewat pratinjau ponsel dengan overlay LIVE aktif. Ukur waktu respons, pesanan selesai, event ditolak per alasan, FPS dan penggunaan memori. Target numerik ada di SRS.

Masukan pemilik untuk tahap sesudah Beta 6: suasana hujan/malam harus tetap menarik saat sepi, suara nyaman didengar, dan meja rapi otomatis tanpa operator mengatur ambang teknis. [Rancangan S14](SRS-SUASANA-OTOMATIS.md) menjabarkan usulan serta bukti penerimaannya. Ini belum mengubah kriteria rilis atau perilaku Beta 6.
