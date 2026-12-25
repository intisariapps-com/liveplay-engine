---
name: git-workflow
description: Gunakan untuk perubahan apa pun pada repo LivePlay, mulai pemeriksaan branch hingga verifikasi commit dan push.
---

## Sebelum menulis
Periksa git status -sb dan branch aktif. Pastikan origin mengarah ke repo privat yang benar tanpa menyalin URL berkredensial. Lindungi perubahan pengguna. Jika ragu tentang kepemilikan, pisahkan pekerjaan.

## Setiap perubahan
1. Tinjau git diff dan berkas baru, uji sesuai cakupan. Stage hanya path tugas dengan git add -- diikuti daftar path. Tinjau git diff --cached --check dan isi yang akan dikirim.
2. Commit dengan pesan spesifik dan segera push branch kerja ke origin. Jangan menumpuk pekerjaan di lokal. Hindari force push, reset destruktif dan pembersihan branch asing.
3. Ambil nama branch lewat git branch --show-current. Bandingkan git rev-parse HEAD dengan kolom SHA git ls-remote origin refs/heads/NAMA_BRANCH. Periksa git status -sb termasuk berkas baru.
4. Jika remote berubah, tinjau selisih dan integrasikan secara aman, uji dan coba lagi. Periksa CI untuk SHA yang sama. Laporkan hambatan secara eksplisit bila sinkronisasi gagal.
