# Panduan melanjutkan LivePlay
Mulai dari README.md dan bagian terbaru docs/STATUS.md. Baca bagian terkait di docs/PRD.md dan docs/SRS.md sesuai tugas. Tidak perlu riwayat chat. Instruksi terbaru pemilik menentukan tujuan. PRD menyatakan kebutuhan, SRS menyatakan desain dan STATUS mencatat progres. Periksa kode dan tes untuk kemampuan aktual. Catat selisih sebelum memperbarui klaim.

Kerjakan pekerjaan berikutnya dari STATUS sesuai urutan dependensi. Pertahankan perubahan pengguna. Pisahkan logika game dari core dan format vendor dari SDK. Gunakan simulator untuk pengujian lokal. Jangan masukkan kredensial, data penonton nyata atau media referensi ke repositori.

Setiap serah terima harus memperbarui STATUS dengan bagian yang selesai, ID kebutuhan terkait, file utama, perintah dan hasil tes, keterbatasan dan satu langkah berikutnya beserta syarat lulus. Catat alasan dan dampak keputusan baru. Jika kontrak berubah, perbarui SRS, versi dan tes terkait. Jika tujuan berubah, sinkronkan PRD. Jangan tandai target selesai tanpa bukti. Buat ulang paket saat membagikan versi baru.

## Skill wajib sesuai pekerjaan
Gunakan petunjuk di .agents/skills/<nama>/SKILL.md sesuai cakupan berikut. Bila klien tidak mendeteksi skill, baca berkas yang relevan langsung. Jangan memuat semua skill tanpa kebutuhan.

- token-efficiency untuk setiap tugas. Pilih konteks minimum, simpan hasil tes ringkas dan perluas hanya saat perlu.
- coding-standards dan test-driven-development saat mengubah kode atau perilaku.
- git-workflow dan code-review untuk setiap perubahan sebelum commit dan saat integrasi.
- multi-agent-workflow untuk koordinasi paralel bila tugas independen dan delegasi diizinkan.

Untuk pindah komputer atau cek prasyarat, lihat docs/LOCAL.md. Periksa branch di awal. Jangan gabungkan pekerjaan lokal lain secara otomatis.

## Wajib commit dan push setiap perubahan
Pemilik mengizinkan commit dan push rutin ke repo privat intisariapps-com/liveplay-engine. Segera setelah setiap perubahan proyek oleh agen, sekecil apa pun, termasuk dokumentasi, konfigurasi dan tes, tinjau diff, jalankan pemeriksaan yang relevan, commit berkas terkait dan push ke branch kerja di origin. Jangan menunggu akhir sesi atau milestone. Jangan sertakan rahasia atau perubahan pengguna yang tidak terkait.

Setelah setiap push, cocokkan git rev-parse HEAD dengan git ls-remote origin pada branch tersebut. Periksa git status termasuk berkas baru sebelum serah terima. Laporkan branch dan hash terverifikasi. Jika gagal, perbaiki dan coba lagi tanpa force push. Jika tetap terblokir, jelaskan penyebab, hash dan perubahan yang masih lokal. Jangan menyatakan sinkron sebelum terverifikasi.

## Multi-agent, TDD, CI dan UAT
Koordinator menetapkan kontrak dan area berkas tiap agen. Gunakan main sebagai satu-satunya branch permanen. Untuk tugas paralel, gunakan worktree dan branch sementara jika perlu. Tulis tes perilaku dahulu, amati kegagalan, implementasikan lalu uji ulang. Koordinator menguji integrasi sebelum push ke main. Bersihkan branch sementara milik agen setelah seluruh commit tercakup di main, CI lulus dan worktree bersih. Periksa hasil CI di GitHub dan bedakan hasil lokal dari CI. Jika CI terblokir, tetap jalankan pemeriksaan lokal dan laporkan kendala.

Lanjutkan fase yang dependensinya siap tanpa meminta izin rutin. Koordinator memperbarui STATUS saat serah terima. Sisakan UAT pengguna untuk kandidat rilis terintegrasi dengan daftar uji manual. Jangan menyatakan koneksi LIVE atau kompatibilitas Windows lulus tanpa bukti.
