# LivePlay untuk Windows x64

1. Pada clone sumber di Windows x64 dengan Node.js 24 dan pnpm 11.25.0, jalankan `pnpm install --frozen-lockfile`, `pnpm check`, `pnpm build`, `pnpm test`, dan `pnpm run e2e` dari PowerShell. Lalu jalankan `npm run build:release` untuk membuat folder rilis lokal di `releases/`. Periksa `RELEASE-MANIFEST.json` dan `VERSI.txt` di folder tersebut.
   Untuk membuat installer Inno Setup, pasang Inno Setup 6/7 dan .NET SDK, lalu jalankan `npm run build:setup` (atau `pnpm build:setup`). Perintah ini mengulang pemeriksaan, test, dan build aplikasi, kemudian menghasilkan satu Setup dengan launcher Dashboard WebView2, shortcut Dev terminal, ikon LivePlay, favicon Dashboard, dan `SETUP-SHA256.txt` di folder rilis. PC target memerlukan .NET Framework 4.6.2 atau lebih baru. Setup membawa bootstrapper WebView2 bertanda tangan Microsoft dan memasang runtime per-user jika belum ada; pada mesin tersebut Setup memerlukan internet. Jika `ISCC.exe` berada di lokasi khusus, atur `$env:INNO_SETUP_COMPILER` ke path lengkapnya sebelum menjalankan perintah.
2. Setelah dipasang, klik shortcut **LivePlay** untuk membuka Dashboard langsung di jendela aplikasi. Menutup jendela menghentikan server dengan tertib. Shortcut **LivePlay Dev (Terminal)** membuka mode CLI interaktif; biarkan jendela terminal terbuka. Folder rilis tanpa Setup tetap dijalankan melalui `Start LivePlay.cmd`.
3. Untuk HTTPS pada akun Windows yang menjalankan LivePlay, buka tab **Pengaturan Aplikasi** → **Siapkan HTTPS Lokal**. Tombol memakai mkcert bawaan Setup dan menyiapkan trust CA/cert di akun yang sama; proses ini tidak otomatis meminta UAC. Setelah status menunjukkan **Siap — perlu mulai ulang**, tutup lalu buka kembali LivePlay. Pastikan transport menunjukkan HTTPS, lalu uji Dashboard, `https://127.0.0.1:3210/game.html`, dan LIVE Studio/CEF. Trust di akun Windows lain belum dijamin; status HTTPS server saja belum membuktikan CEF menerima sertifikat.
3. Pada mode Dev, salin seluruh baris di bawah DASHBOARD PRIBADI termasuk #token= ke Edge atau Chrome pada PC yang sama. Token hilang dari bilah alamat setelah dibaca. Ketik link lalu Enter di terminal untuk melihat tautan itu lagi. Jangan bagikan tautan, tangkapan terminal atau rekaman layar yang menampilkan token.
4. Tekan Mulai lalu Kirim untuk menguji pesanan. Uji Jeda, Lanjutkan, dan Reset. Reset menghapus antrean dan skor sesi aktif.
5. Gunakan Salin URL untuk tampilan game vertikal. Hanya tautan /game ini yang boleh digunakan sebagai sumber browser. Uji lokal dengan ukuran 1080 × 1920. Adaptor TikFinity eksperimental dapat dipilih saat Siap melalui Sumber & pengaturan. Baca MANUAL_TESTING.md sebelum mencoba.
6. Untuk berhenti pada mode aplikasi, tutup jendela Dashboard LivePlay. Pada mode Dev, tekan Ctrl+C di terminal. Setiap peluncuran memerlukan tautan operator baru.

Jika server gagal, pastikan tidak ada sesi lain yang menggunakan port 3210. Pastikan folder rilis lengkap dan browser mendukung WebGL. Paket ini belum ditandatangani. Verifikasi commit dan manifest build lokal sebelum menjalankannya. Jika diblokir, ikuti kebijakan keamanan perangkat.

Untuk pembaruan, buat folder rilis baru dari commit yang diuji. Simpan versi sebelumnya untuk pemulihan. Hentikan server sebelum mengganti versi.

Preset dan riwayat profil penonton saat evaluasi aktif berada di `%LOCALAPPDATA%\.liveplay\settings.db`. Jalankan `node scripts/viewer-data.mjs backup` dari folder proyek untuk membuat backup SQLite konsisten di `%LOCALAPPDATA%\.liveplay\backups\`. Tutup server sebelum memulihkan backup: salin berkas backup ke `settings.db` setelah menyimpan salinan DB lama. Reset sesi mempertahankan profil; `eval off` menghentikan penulisan riwayat baru. Backup berisi ID, username dan komentar penonton, jadi simpan privat dan jangan unggah ke Git.

Untuk melihat 20 profil LIVE terbaru dan ID penonton, jalankan `node scripts/viewer-data.mjs list tikfinity`. Untuk evaluasi profil tertentu, jalankan `node scripts/viewer-data.mjs show tikfinity USER_ID`. Untuk menghapus profil dan riwayat terkait di SQLite secara eksplisit, jalankan `node scripts/viewer-data.mjs delete tikfinity USER_ID`. Log dan profil tidak dipangkas otomatis berdasarkan umur; perintah `prune` kini hanya memberi tahu bahwa penghapusan otomatis nonaktif. Gunakan ID penonton dari TikFinity, bukan username; pergantian username tetap merujuk profil yang sama. Penghapusan profil tidak menghapus backup lama dan log JSONL umum yang mungkin menyebut nama; tinjau dan hapus salinan itu secara terpisah bila diperlukan.

Ekspor untuk evaluasi lintas penonton melalui PowerShell:

```powershell
node scripts/viewer-data.mjs export tikfinity | Set-Content -Encoding utf8 evaluasi-komentar.jsonl
node scripts/viewer-data.mjs export tikfinity 2026-12-26 2026-12-27 | Set-Content -Encoding utf8 evaluasi-komentar.jsonl
```

Tanggal memakai UTC dan kedua tanggal ikut dihitung. Ganti `tikfinity` dengan `simulator` untuk data uji. Satu baris memuat event, outcome, komentar, kode profil yang berlaku dalam satu ekspor, dan kategori serta tahap dialog terkait bila ada. Periksa isi komentar sebelum membagikan file karena orang dapat mengetik nama atau informasi pribadi di dalamnya.

Ajakan otomatis yang tercatat dengan versi baru ikut diekspor sebagai `event: "speech"` dengan ID ucapan, jenis ajakan, konteks, teks, dan tahap. Cocokkan `utterance_id` antara baris `selected` dan `shown` untuk melihat pilihan yang kemudian dilaporkan oleh layar game. Tahap `shown` mengikuti laporan berkala dari layar. Untuk audio, cocokkan ID yang sama dengan `playback_started` dan `playback_finished`. Jika pemutaran dibatalkan atau gagal, tahap selesai tidak ditulis.



## Beta 6 • Monitor dan suasana
Saat sesi lama selesai, hentikan server lama sebelum membuka folder baru. Skor dan antrean sesi lama akan hilang. Periksa baris LivePlay 0.9.0-beta.6 dan tanda Beta 6 di dashboard. Jika Sumber & pengaturan terkunci karena tautan lama, buka URL pribadi yang baru di tab yang sama. Server lama yang masih memakai port 3210 harus dihentikan. Buka kembali URL operator dari terminal baru.

Perintah bersih membersihkan tampilan terminal. Hindari merekam jendela ini karena sebagian terminal bisa menyimpan riwayat. Ketik bantuan untuk melihat perintah. Ketik status lalu Enter kapan saja. WS menunjukkan jumlah koneksi browser, termasuk pratinjau dan dashboard, bukan jumlah penonton. Kursi termasuk reservasi. Selesai dihitung sejak awal sesi. Ringkasan 15 detik muncul jika ada data, interaksi atau rincian yang diringkas. Perintah status membaca penghitung interval berjalan. Baris Suasana menunjukkan perintah pemutaran, bukan konfirmasi perangkat mengeluarkan suara.

Pilih Suasana warung, atur mode dan volume, lalu klik Simpan suara. Otomatis memutar warung ramai 60 detik, angin 30 detik dan hujan 30 detik, berulang mulai saat sesi berjalan. Gunakan mode manual untuk mencoba setiap suara. Pilih Mati untuk senyap. Mode dan volume disimpan. Mengubahnya tidak memerlukan reset.

Gunakan Buka game atau sumber browser OBS dengan URL /game. Pratinjau di dashboard selalu senyap. Jika perlu, klik Aktifkan suara di halaman game. Di OBS gunakan Interact bila tombol ini terlihat. Untuk pemisahan audio, aktifkan Control audio via OBS pada Browser Source lalu periksa Audio Mixer dan trek siaran. Hindari dua halaman game bersuara sekaligus. Periksa dengan rekaman lokal singkat sebelum LIVE.

## Monitor tampilan
Setelah membuka dashboard, lihat baris Pratinjau dan Game mandiri. Tekan Buka game untuk menguji layar kedua. Tunggu dua laporan dan pembaruan dashboard. Game mandiri mencakup tab /game biasa dan browser source yang melapor sebagai halaman mandiri. Tutup tab yang tidak diperlukan. Laporan layar lama bisa tersisa sampai satu menit.

Frame aktif berarti penghitung gambar maju. Jeda membekukan permainan tetapi layar dapat tetap menggambar. Frame berhenti berarti laporan masuk namun penghitung berhenti. Laporan terhenti berarti server tidak menerima kabar selama 8 detik. Periksa gambar di OBS, koneksi, tab tersembunyi dan sumber browser sebelum memuat ulang halaman bermasalah. Monitor tidak mengukur keluaran akhir OBS atau status TikTok.

## Aktivitas koki

## LIVE Studio tanpa OBS (`--tunnel`)
TikTok LIVE Studio menu **Tambah tautan** menolak `http://127.0.0.1:3210/game` karena mewajibkan `https://` berdomain. Untuk LIVE langsung tanpa OBS (membutuhkan `cloudflared`):

1. Jalankan `npm run start:tunnel` (atau ketik `tunnel` di terminal `LivePlay > `).
2. Salin tautan `https://....trycloudflare.com/game` yang muncul di terminal (hanya `/game` dan `/ws` yang dapat diakses lewat tunnel; `/dashboard` tetap terkunci lokal).
3. Di TikTok LIVE Studio, pilih **Tambahkan sumber** → **Tambah tautan**, tempel URL tersebut, aktifkan **Resolusi khusus** ke `1080 × 1920`, klik **Terapkan**, lalu klik ikon **Penuhi layar / Fit** pada toolbar kanvas.
4. Untuk URL tetap (tidak acak setiap sesi), gunakan Named Tunnel dengan variabel lingkungan `CLOUDFLARED_TOKEN` dan `LIVEPLAY_TUNNEL_URL`. Jangan gunakan `node --watch` saat sesi LIVE nyata agar skor, antrean, dan token operator tidak ter-reset.
Tekan Mulai lalu Masak bakso atau Bersihkan meja. Perintah hanya dapat berjalan satu per satu. Saat memasak, koki menyiapkan mangkuk lalu mengaduk panci. Saat membersihkan, koki mengelap meja loket. Pesanan tetap dilayani selama aktivitas ini. Jeda menghentikan jam permainan. Reset menghapus hasil kerja koki beserta antrean dan skor. Aksi tidak menggunakan stok atau memberi poin penonton.


Untuk uji S08 dan ajakan setelah sinkronisasi, bangun ulang dengan `pnpm build` dan muat ulang sumber browser OBS/LIVE Studio pada URL `/game`. Aktifkan V5, S08, TTS, dan `eval on`. Uji lima profil di simulator dengan NPC mati. Saat empat bangku terisi dan satu penonton mengantre, periksa teguran pada sekitar 8 detik sejak mulai makan dan keluar otomatis pada sekitar 15 detik. Pada sesi LIVE, lampirkan ekspor TikFinity, log ucapan, dan jam uji. Jika dialog terlihat tetapi tidak ada `shown`, catat status HTTP `POST /api/display` dari halaman game serta SHA lokal. Pratinjau Dashboard tidak mengirim bukti ini sebagai layar siaran.
