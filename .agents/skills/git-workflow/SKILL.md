---
name: git-workflow
description: Gunakan untuk perubahan apa pun pada repo LivePlay, mulai pemeriksaan branch hingga verifikasi commit dan push.
---

## Sebelum menulis
Periksa git status -sb dan branch aktif. Jalankan git fetch origin untuk memastikan basis kerja selalu mutakhir terhadap origin/main. Pastikan origin mengarah ke repo privat yang benar tanpa menyalin URL berkredensial. Lindungi perubahan pengguna. Jika ragu tentang kepemilikan, pisahkan pekerjaan.

## Pembuatan branch baru (wajib dari origin/main terbaru)
- Gunakan `main` sebagai branch dasar utama yang stabil.
- Setiap kali membuat branch kerja untuk fitur baru atau refactor (`feat/<topik>`, `fix/<topik>`, `refactor/<topik>`), WAJIB mulai langsung dari `origin/main` terbaru: `git fetch origin` lalu `git checkout -b <nama-branch> origin/main`.
- DILARANG membuat branch baru dari branch fitur lain atau `HEAD` yang tertinggal dari `origin/main`. Pastikan `git rev-parse HEAD` sama dengan `git rev-parse origin/main` sebelum mulai mengedit.
- **DILARANG langsung merge ke `main` dan DILARANG menghapus branch kerja (lokal maupun remote) secara otomatis.** Pemilik dapat sedang mengerjakan tugas/fitur lain pada branch berbeda yang berbasis `main`. Setelah seluruh tes lulus, simpan dan push commit di `origin/<nama-branch>`; merge ke `main` maupun penghapusan branch hanya boleh dijalankan setelah semuanya dipastikan stabil, telah diuji coba pemilik (UAT), dan ada perintah eksplisit dari pemilik.

## Setiap perubahan
1. Tinjau git diff dan berkas baru, uji sesuai cakupan. Stage hanya path tugas dengan git add -- diikuti daftar path. Tinjau git diff --cached --check dan isi yang akan dikirim.
2. Commit dengan pesan spesifik dan segera push branch kerja ke origin. Jangan menumpuk pekerjaan di lokal. Hindari force push, reset destruktif dan pembersihan branch asing.
3. Ambil nama branch lewat git branch --show-current. Bandingkan git rev-parse HEAD dengan kolom SHA git ls-remote origin refs/heads/NAMA_BRANCH. Periksa git status -sb termasuk berkas baru.
4. Jika remote berubah, tinjau selisih dan integrasikan secara aman, uji Windows lokal dan coba lagi. Cocokkan SHA remote dengan commit yang diuji lokal. Laporkan hambatan secara eksplisit bila sinkronisasi gagal.
