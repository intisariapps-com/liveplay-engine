# LivePlay untuk Windows x64

1. Unduh artefak LivePlay-Windows-x64 dari proses GitHub Actions yang berhasil. Ekstrak seluruh ZIP ke folder baru dengan jalur pendek, misalnya C:\LivePlay.
2. Jalankan Start LivePlay.cmd. Node.js sudah disertakan. Biarkan jendela terminal terbuka.
3. Ketik link lalu tekan Enter di terminal. Salin tautan Dashboard pribadi lengkap termasuk #token= dari terminal ke Edge atau Chrome pada PC yang sama. Jangan bagikan tautan, tangkapan terminal atau rekaman layar yang menampilkan token.
4. Tekan Mulai lalu Kirim untuk menguji pesanan. Uji Jeda, Lanjutkan, dan Reset. Reset menghapus antrean dan skor sesi aktif.
5. Gunakan Salin URL untuk tampilan game vertikal. Hanya tautan /game ini yang boleh digunakan sebagai sumber browser. Uji lokal dengan ukuran 1080 × 1920. Adaptor TikFinity eksperimental dapat dipilih saat Siap melalui Sumber & pengaturan. Baca MANUAL_TESTING.md sebelum mencoba.
6. Untuk berhenti tekan Ctrl+C di terminal. Setiap peluncuran memerlukan tautan operator baru.

Jika server gagal, pastikan tidak ada sesi lain yang menggunakan port 3210. Pastikan file diekstrak lengkap dan browser mendukung WebGL. Paket ini belum ditandatangani. Verifikasi asal artefak sebelum menjalankannya. Jika diblokir, ikuti kebijakan keamanan perangkat.

Untuk pembaruan, ekstrak ZIP ke folder baru. Simpan versi sebelumnya untuk pemulihan. Hentikan server sebelum mengganti versi.

Preset berada di %LOCALAPPDATA%\.liveplay\settings.db. Tutup server sebelum membuat salinan cadangan. Untuk mengembalikan nilai bawaan, pindahkan settings.db ke folder cadangan dan buka kembali. Reset sesi mempertahankan preset. Berkas aplikasi tidak menyimpan skor atau riwayat chat di disk.
