# Panduan melanjutkan LivePlay
Baca README.md, docs/STATUS.md, docs/PRD.md dan docs/SRS.md. Tidak perlu riwayat chat. Instruksi terbaru pemilik menentukan tujuan. PRD menyatakan kebutuhan, SRS menyatakan desain dan STATUS mencatat progres. Periksa kode dan tes untuk kemampuan aktual. Catat selisih sebelum memperbarui klaim.

Kerjakan pekerjaan berikutnya dari STATUS sesuai urutan dependensi. Pertahankan perubahan pengguna. Pisahkan logika game dari core dan format vendor dari SDK. Gunakan simulator untuk pengujian lokal. Jangan masukkan kredensial, data penonton nyata atau media referensi ke repositori.

Setiap serah terima harus memperbarui STATUS dengan bagian yang selesai, ID kebutuhan terkait, file utama, perintah dan hasil tes, keterbatasan dan satu langkah berikutnya beserta syarat lulus. Catat alasan dan dampak keputusan baru. Jika kontrak berubah, perbarui SRS, versi dan tes terkait. Jika tujuan berubah, sinkronkan PRD. Jangan tandai target selesai tanpa bukti. Buat ulang paket saat membagikan versi baru.

## Wajib commit dan push setiap perubahan
Pemilik mengizinkan commit dan push rutin ke repo privat intisariapps-com/liveplay-engine. Segera setelah setiap perubahan proyek oleh agen, sekecil apa pun, termasuk dokumentasi, konfigurasi dan tes, tinjau diff, jalankan pemeriksaan yang relevan, commit berkas terkait dan push ke branch kerja di origin. Jangan menunggu akhir sesi atau milestone. Jangan sertakan rahasia atau perubahan pengguna yang tidak terkait.

Setelah setiap push, cocokkan git rev-parse HEAD dengan git ls-remote origin pada branch tersebut. Periksa git status termasuk berkas baru sebelum serah terima. Laporkan branch dan hash terverifikasi. Jika gagal, perbaiki dan coba lagi tanpa force push. Jika tetap terblokir, jelaskan penyebab, hash dan perubahan yang masih lokal. Jangan menyatakan sinkron sebelum terverifikasi.
