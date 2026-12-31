# LivePlay di Windows · Pengembangan lokal

Untuk memainkan Beta 6 saja, ikuti [panduan paket Windows](WINDOWS.md). Untuk coding, buka clone Git yang memuat AGENTS.md, .agents, package.json dan folder docs. ZIP artefak game tidak memuat lingkungan coding.

## 1. Pilih folder

**Jika sudah ada clone**, buka PowerShell di folder tersebut. Jalankan `git status -sb` dan `git branch --show-current`. Jika branch adalah main, direktori bersih dan origin benar, jalankan `git pull --ff-only origin main`. Jika ada perubahan, riwayat berbeda atau branch lain seperti antigravity, pertahankan pekerjaan itu. Gunakan folder baru untuk main. Jangan menyalin isi ZIP ke folder kode.

**Untuk clone baru**, pasang Git for Windows dari [git-scm.com](https://git-scm.com/download/win) jika belum tersedia. Login memakai akun yang memiliki akses repo privat saat Git meminta autentikasi. Jalankan di PowerShell dari folder induk yang dapat ditulisi. Pilih nama folder yang belum digunakan.

```powershell
git clone --branch main https://github.com/intisariapps-com/liveplay-engine.git LivePlay-main
Set-Location LivePlay-main
```

Hindari memasukkan token ke perintah, URL atau percakapan. Kredensial Git cloud tidak berpindah ke PC. Jika menggunakan GitHub CLI, `gh auth login` dan `gh auth setup-git` tersedia sebagai opsi. Pastikan Git memakai identitas commit yang diinginkan.

## 2. Periksa sebelum memasang

Klik dua kali **Cek Lingkungan.cmd** di direktori utama. Jendela tetap terbuka agar hasil terbaca. Untuk terminal tanpa jeda gunakan `.\Cek Lingkungan.cmd --no-pause`. Jika Node 24 tersedia, `node scripts/local-check.ts` juga dapat dipakai dari root. Setelah pnpm tersedia, gunakan `pnpm run doctor`.

| Hasil | Makna |
|---|---|
| OK | Pemeriksaan dasar item lulus. |
| CEK | Prasyarat kerja tim belum terdeteksi atau versi tidak sesuai. Exit code 1 jika ada sedikitnya satu item ini. |
| INFO | Alat opsional, branch berbeda dari main atau proses tidak terdeteksi. Tidak menggagalkan pemeriksaan. |

Skrip memeriksa versi alat, clone, bentuk origin, branch, enam berkas skill, keberadaan paket dan berkas Chromium. Nama remote kustom atau alias SSH bisa memerlukan verifikasi manual. Di Windows, pemeriksaan OBS dan TikFinity hanya mengenali beberapa nama proses. Aplikasi yang tertutup atau memakai nama lain bisa tidak terdeteksi. Codex desktop tidak memerlukan Codex CLI.

Skrip tidak memasang dependensi, mengubah pengaturan Git, mengirim push, membuka sesi LIVE atau mengakses komentar. Keluaran tidak memuat URL remote, nama akun, daftar proses atau isi kredensial. Exit code 0 belum membuktikan hak tulis, pemuatan skill oleh model, keberhasilan build atau fungsi OBS.

## 3. Siapkan alat yang diperlukan

Pasang [Node.js 24 x64](https://nodejs.org/en/download) jika belum ada. Gunakan pnpm 11.25.0 sesuai package.json. Jika perlu memasang pnpm dan belum menggunakan pengelola versi lain, jalankan `npm install --global pnpm@11.25.0`. Buka terminal baru bila PATH berubah. Perintah berikut memasang dependensi proyek dan menguji build. Chromium diperlukan untuk tes browser.

```powershell
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm run doctor
pnpm check
pnpm build
pnpm test
pnpm run e2e
node scripts/check-sound.mjs
```

Semua pemeriksaan dan build dijalankan pada Windows lokal. Untuk membuat kandidat rilis berbentuk folder, jalankan `npm run build:release` setelah tes di atas; skrip ini mengulang check, build, test dan smoke test paket. Lihat [panduan Windows](WINDOWS.md). GitHub dipakai untuk menyimpan perubahan sumber, tanpa build otomatis.

Untuk mengembangkan Dashboard dengan rebuild dan reload otomatis, jalankan `pnpm dev` lalu buka `http://127.0.0.1:3211/dashboard`. Server development terisolasi memakai simulator dan database memori; perubahan yang lolos build esbuild akan memuat ulang halaman. Kesalahan build dicetak di terminal dan tidak me-reload halaman. Hentikan dengan `Ctrl+C` sebelum menjalankan sesi LIVE.

Untuk simulator normal, hentikan aplikasi lain yang memakai port 3210 setelah sesi selesai, kemudian jalankan `pnpm start` (atau `npm run start:tunnel startGame open copy` untuk langsung memulai sesi dengan tunnel dan membuka dashboard). Di terminal interaktif tersedia perintah `mulai`, `jeda`, `lanjut`, `reset`, `status`, `link`, `tunnel`, dan `bersih`. Untuk merekam evaluasi visual 9:16 per-`gameId`, jalankan `npm run record:eval warung-bakso`. Gunakan URL dashboard pribadi dari terminal. Hanya `/game` (atau `/game/<gameId>`) untuk OBS/LIVE Studio. Preset lokal dipakai bersama dengan versi portabel pada akun Windows yang sama. Ikuti [U01–U13](MANUAL_TESTING.md) untuk validasi perangkat.

## 4. Buka proyek di Codex lokal

Buka folder LivePlay-main sebagai root proyek dan mulai sesi baru. Periksa daftar skill dengan mengetik `$` di klien Codex yang mendukungnya. Coba `$token-efficiency` atau minta agen membaca AGENTS.md dan melaporkan enam skill yang tersedia. Jika tidak terdaftar, periksa pengaturan skill dan buka ulang sesi. AGENTS.md menyertakan jalur sumber sehingga agen dapat membaca file langsung. Lihat [panduan skill Codex](https://developers.openai.com/codex/skills/).

| Skill di .agents/skills | Kapan digunakan |
|---|---|
| coding-standards | Batas komponen, TypeScript, keamanan dan kompatibilitas |
| token-efficiency | Semua tugas, ringkas konteks dan hasil alat |
| test-driven-development | Tes sebelum implementasi |
| multi-agent-workflow | Pembagian tugas independen bila dijalankan paralel |
| git-workflow | Review berkas, commit, push dan verifikasi SHA |
| code-review | Pemeriksaan risiko dan regresi sebelum integrasi |

Skill proyek berlaku melalui instruksi agen. Tidak ada pengubah konfigurasi global, batas keras token, pengukuran biaya atau jaminan persentase penghematan. Gunakan konteks pendek dan tambahkan detail bila investigasi memerlukan.

Contoh serah terima pertama

> Baca AGENTS.md dan bagian terakhir docs/STATUS.md. Periksa branch, perubahan lokal, skill yang tersedia dan jalankan pemeriksaan lingkungan. Ringkas hambatan. Jangan menggabungkan branch lain. Pertahankan syarat UAT Phase 10D.

## 5. Berpindah antara cloud dan lokal

Selesaikan dan verifikasi push sebelum pindah komputer. Di komputer tujuan, periksa status, branch dan SHA sebelum melanjutkan. Jangan mengerjakan file yang sama pada dua mesin tanpa koordinasi. Dokumentasikan tugas aktif dan batasan di [STATUS.md](STATUS.md). Untuk masalah konfigurasi, bagikan hanya baris CEK yang sudah ditinjau.
