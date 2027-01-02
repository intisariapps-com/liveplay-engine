# LivePlay Engine v0.9.0-beta.7.43

Beta 7.43 memperbaiki kamera Hero saat penyajian: mode Hero mengikuti Koki dan pembeli, sementara avatar pelanggan yang antre disembunyikan dari shot. Jeda reguler kini hanya membatasi pelanggan nyata; NPC tetap terserialisasi dengan satu shot layanan dan tidak menggeser acuan jeda. Lihat [SRS Warung Bakso](docs/srs/warung-bakso/29-jeda-penyajian-dan-ucapan-pesanan.md).

Beta 7.41 menampilkan Dashboard langsung di jendela LivePlay melalui WebView2. Menutup jendela menghentikan server dengan tertib; Setup memeriksa WebView2 Runtime dan membawakan bootstrapper Microsoft untuk mesin yang belum memilikinya. Build Setup lulus; instalasi dan UAT perangkat masih perlu diuji.

Beta 7.40 menambahkan setup HTTPS lokal dari tab Pengaturan Aplikasi. Setup membundel mkcert v1.4.4 yang diverifikasi dengan hash, membuat CA serta sertifikat loopback di user-data, dan menyimpan pasangan sertifikat dengan ACL akun Windows. Setelah setup, tutup lalu buka kembali LivePlay agar HTTPS aktif. UAT browser/CEF dan install/update/uninstall tetap perlu diuji.

Beta 7.38 membatasi **Jeda antar penyajian reguler (detik)** `0–120` di Gameplay Warung Bakso pada sajian reguler/NPC. VIP duduk tetap dilayani dalam 4 detik tanpa jeda tambahan, dan sajiannya tidak menunda reguler. Akses Mawar 30 detik dapat memuat order VIP berurutan selama gate follow dan antrean mengizinkan. `0` mempertahankan pacing reguler lama. Lihat [SRS penyajian](docs/srs/warung-bakso/29-jeda-penyajian-dan-ucapan-pesanan.md).

Beta 7.36 menambahkan shot kamera Auto saat mangkuk Warung Bakso berhasil disajikan. Snapshot layanan yang sama memicu ucapan sajian fallback, sehingga pelanggan yang masih tertahan di counter belum diumumkan selesai. Mode kamera manual, Auto-Cam OFF, dan adegan gift tetap didahulukan. Lihat [SRS penyajian](docs/srs/warung-bakso/29-jeda-penyajian-dan-ucapan-pesanan.md).

Beta 7.33 menambahkan pilihan jatah order non-follower Warung Bakso: wajib follow dari order pertama, dua order bebas (default), atau tanpa batas. Prioritas antrean VIP → follower → lainnya tetap terpisah. Lihat [SRS order follow](docs/srs/warung-bakso/28-follow-gated-order-dan-prioritas.md).

Beta 7.29 menambahkan aturan keyword chat luar perintah Warung Bakso di SQLite dan Dashboard. Operator dapat menambah, menonaktifkan, atau menghapus aturan; aturan berlaku pada komentar berikutnya tanpa reset. Fitur jawaban tetap OFF secara bawaan. Lihat [SRS dialog](docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md) dan [STATUS](docs/STATUS.md).

Beta 7.34 mengintegrasikan balasan chat berbasis keyword yang opt-in dan pembaruan visual serta suasana kampung Panjat Pinang 17-an ke branch `dev`.

Beta 7.35 menghubungkan pemicu VoiceRule ke antrean TTS, mendukung engine browser dan server, serta mencatat kegagalan sintesis di terminal.

Beta 7.26 menghapus Tangki Hype bersama khusus Warung Bakso. Gift tetap memicu adegan langsung, poin Sultan, FEVER, dan akses VIP; like pribadi tetap membuka VIP melalui energi SQLite. Hype Panjat Pinang tidak berubah.

Beta 7.25 menaikkan batas payload khusus impor Bank Dialog menjadi 64 KB agar satu file JSON berisi 50 kalimat dapat diunggah langsung; respons ukuran berlebih kini dijelaskan di Dashboard.

Beta 7.24 memperbaiki impor JSON bank S.A.N.J.U.N.G.: entri yang valid langsung masuk, penolakan ditampilkan per ID, dan Dashboard meminta izin sebelum mengimpor ulang entri yang memuat kata diblokir.

Beta 7.23 membuat tombol Ikuti di simulator tersimpan sebagai status follow sintetis pengguna untuk prioritas antrean dan order berikutnya. LIVE tetap memakai status dari payload TikFinity terbaru. Lihat [SRS order follow](docs/srs/warung-bakso/28-follow-gated-order-dan-prioritas.md).

Beta 7.22 menaruh tab Profil dan Leaderboard di atas panel Database Penonton, merapikan tiga tombol pengelolaan sumber, dan menyembunyikan hitungan tabel teknis dari tampilan. Lihat [STATUS](docs/STATUS.md).

Beta 7.21 menambah ekspor, impor, dan hapus data penonton per game/sumber di Dashboard. Impor/hapus hanya saat sesi siap dan membuat backup SQLite lokal sebelum perubahan; baca [STATUS](docs/STATUS.md) dan [SRS database](docs/srs/09-database-sqlite.md).

Beta 7.20 menambahkan kuota dua order Bakso diterima per sesi sebelum status follow diperlukan, termasuk untuk VIP; layanan menunggu mendahulukan VIP lalu follower, dengan FIFO per kelompok. Simulator menyediakan pilihan status follow sintetis. Dua kategori dialog SQLite baru masing-masing berisi 100 kalimat aktif. Hasil pengujian lokal dan batas UAT tercatat di [STATUS](docs/STATUS.md).

Beta 7.19 memisahkan leaderboard Sultan dari aktivitas chat: skor bakso lintas sesi bertambah +1 hanya setelah mangkok tersaji dan +2 per koin gift (gift digandakan saat FEVER bila Poin Gift aktif). Angka tiap pemain dan jumlah sajian disimpan di SQLite terpisah dari profil historis; sumber Simulator dan TikFinity memiliki papan sendiri. Reset awal mengosongkan profil/skor/kuota lama dan mempertahankan preset, bank dialog, serta semua tabel log. Log SQLite tidak dipangkas otomatis berdasarkan umur.

Beta 7.18 menambah catatan kegagalan pemutaran TTS (`playback_failed` dengan alasan terbatas), ringkasan bukti audio browser pada `npm run eval:report`, dan delapan variasi ajakan gift Warung Bakso. Frekuensi ajakan tetap. Bukti audio sampai penonton tetap memerlukan rekaman dari perangkat kedua; lihat [UAT audio](docs/MANUAL_TESTING.md).

Beta 7.17 tidak lagi menganggap Quick Tunnel siap hanya karena `cloudflared` mencetak URL. Dashboard menunggu halaman `/game` publik benar-benar merespons dengan HTML LivePlay (propagasi DNS dapat memakan beberapa menit); bila DNS/HTTP tetap gagal, status menjadi gagal tanpa menawarkan URL yang belum bisa dipakai. Cek URL tunnel aktif di Dashboard sebelum memasukkannya ke LIVE Studio.

Riwayat penonton Warung Bakso lokal (P16): saat evaluasi aktif, username TikFinity dan komentar terkait tersimpan di SQLite untuk sapaan kembali pada V5. Jalankan `node scripts/viewer-data.mjs backup` untuk backup privat; baca [petunjuk Windows](docs/WINDOWS.md). Sapaan ulang memerlukan V5 dan sambutan JOIN aktif.
Pratinjau opt-in S.A.N.J.U.N.G. V5 Warung Bakso ada di Dashboard → Aturan Live: aktifkan dialog, pilih gaya, sambutan JOIN, drama, duet, dan kelola Bank Komentar. Mode lama tetap bawaan. Pengujian akhir menggunakan Windows lokal; sesi TikFinity/LIVE nyata memerlukan UAT pemilik.
Rekam contoh visual V5 30 detik dengan `pnpm record:eval warung-bakso --mock-tikfinity --sanjung-v5 --duration=30`; hasil lokal `recordings/warung-bakso/latest-sanjung-v5.webm` berisi video tanpa audio.
Fondasi game interaktif TikTok LIVE lokal. Game pertama Warung Bakso Nusantara. Dashboard React mengendalikan simulator, warung Three.js dan adaptor TikFinity Desktop eksperimental.

Beta 7.10 membatasi teks overlay Warung Bakso selebar proyeksi toko + 16 px, merapikan banner dan menyediakan rekaman 30 detik dari Mock TikFinity lokal. Jalankan `pnpm record:eval warung-bakso --mock-tikfinity --duration=30` dengan `ffmpeg` dan `ffprobe` pada `PATH`; hasilnya ada di `recordings/warung-bakso/latest-mock-tikfinity.webm` (lokal, tidak disimpan ke Git).

Pada Dashboard Warung Bakso, tab **Interaksi penonton** kini menyediakan **Daftar 6 Gift Berurutan** tanpa tombol tes manual per animasi. Ketiga belas efek visual 3D tetap menjadi katalog runtime game.

Beta 7.4 menaruh 13 tombol konsep gift di Dashboard simulator, menjaga menu teks tiga baris per halaman hanya berganti saat tidak ada gift/ucapan aktif, dan menampilkan jumlah gift yang antre di ucapan gift. Beta 7.3 mengantrekan adegan gift satu per satu (maksimal 20 menunggu), menyediakan status penerimaan/kelebihan ringkas di snapshot, dan membedakan gift identik untuk TTS. Beta 7.2 memetakan 13 konsep gift V3 di simulator dengan ID/alias persis, mempertahankan gift lama, dan menyembunyikan nama konsep simulator pada menu mode LIVE sampai katalog akun terverifikasi. Aksi visual V3 belum tersedia; menu overlay masih menunjukkan tiga efek aktual.

Beta 7.1 merapikan overlay ponsel: nama warung tetap, menu reaksi gift dan Porsi Terbanyak sejajar, serta satu bidang pesan/ucapan di tengah. Teks klip Neural mengikuti ucapan yang sedang diputar. [Lihat mockup](docs/mockup/ui-symmetry.html) dan render simulator [270 px](docs/mockup/ui-symmetry-final-270.png) / [1080 px](docs/mockup/ui-symmetry-final-1080.png); jalankan `node scripts/check-ui-symmetry.mjs` setelah build untuk melihat semua kondisi lokal di `recordings/ui-symmetry/index.html`. Menu LIVE masih generik karena katalog akun target belum diverifikasi.

Beta 7 menambahkan simulator penonton acak, suara pratinjau opt-in dan tombol Rekam (AI) khusus simulator. Rekam memerlukan izin berbagi tab dan dukungan Region Capture; kualitas audio/TTS hasil tangkapan masih memerlukan UAT perangkat.

Beta 6 mengintegrasikan NPC opsional, mangkuk dan meja tumpah, suasana visual, tunnel LIVE Studio, ucapan gift dan TTS browser dari antigravity. Monitor dua tampilan dan kendali host tetap tersedia. Lihat [uji U13–U14](docs/MANUAL_TESTING.md). Kandidat ini masih memerlukan UAT perangkat dan sesi 60 menit.

## Pindah ke komputer lokal
Buka [panduan pengembangan lokal](docs/LOCAL.md) untuk menyiapkan clone Git, enam skill agen dan pemeriksaan Windows. Klik dua kali **Cek Lingkungan.cmd** di direktori utama clone. Paket game portabel terpisah dari alat pengembangan.

## Mulai
Gunakan Node.js 24 dan pnpm 11 di direktori yang berisi package.json.

Untuk mengembangkan Dashboard dengan rebuild dan reload browser otomatis, jalankan `pnpm dev`, lalu buka `http://127.0.0.1:3211/dashboard`. Perintah ini memakai server simulator sementara dengan database memori dan hanya mendengarkan loopback; hentikan server development sebelum sesi LIVE.

    pnpm install --frozen-lockfile
    pnpm check
    pnpm build
    pnpm test
    pnpm start

Semua build dan tes dijalankan pada Windows lokal. Untuk kandidat rilis berbentuk folder, jalankan `pnpm run e2e` lalu `npm run build:release`; hasilnya berada di `releases/` dengan manifest versi dan hash commit. GitHub digunakan untuk sinkronisasi sumber, tanpa workflow build.

Untuk langsung menyalakan tunnel LIVE Studio, memulai sesi otomatis, membuka dashboard, dan menyalin URL `/game`:

    npm run start:tunnel startGame open copy
    npm run start:live

Untuk urutan lengkap menyiapkan Browser Source, memastikan status offline, menyalakan LIVE dari terminal tanpa menutup Studio, memverifikasi status live, serta mengakhiri LIVE dengan aman, lihat [Panduan TikTok LIVE Studio dari terminal](docs/LIVE_STUDIO_TERMINAL.md).

Untuk merekam video `9:16` otomatis (`recordings/<gameId>/latest-eval.webm`) guna evaluasi visual AI:

    npm run record:eval warung-bakso

Buka URL **DASHBOARD PRIBADI** yang muncul otomatis di terminal interaktif. Ketik `link` lalu Enter untuk melihatnya lagi. Setelah menyalin URL, ketik `bersih` untuk membersihkan tampilan terminal. Rahasiakan bagian #token=. Untuk overlay gunakan hanya http://127.0.0.1:3210/game. [Paket Windows](docs/WINDOWS.md) · [Uji penerimaan](docs/MANUAL_TESTING.md) · [Uji beban](docs/PERFORMANCE.md).

Sejak Beta 3, perintah `status` menampilkan kondisi sesi di terminal. Atur suara lewat **Suasana warung**. Audio tersedia di halaman game mandiri atau pratinjau yang dinyalakan operator ketika sesi berjalan. Gunakan node scripts/check-sound.mjs untuk uji browser setelah build.

Untuk tes browser gunakan pnpm exec playwright install chromium lalu pnpm run e2e. Jalankan node scripts/load.mjs untuk uji beban 60 detik.

Demo juga bisa dijalankan langsung dengan Node 24 tanpa instalasi dependensi.

    node apps/simulator/demo.ts

## Pindah ke model AI lain
Berikan seluruh folder proyek versi terbaru. Untuk model yang hanya menerima teks, kirim AGENTS.md, PRD.md, SRS.md, STATUS.md dan panduan terkait di docs, lalu kode dan tes terkait. Gunakan pesan berikut.

> Lanjutkan LivePlay Engine. Baca AGENTS.md dan dokumen yang dirujuk. Periksa kondisi kode serta hasil tes. Kerjakan tugas berikutnya di docs/STATUS.md sampai syarat lulusnya terpenuhi. Perbarui dokumentasi dan laporkan bukti pengujian serta pekerjaan tersisa dalam bahasa Indonesia.

[Progres](docs/STATUS.md) · [Kebutuhan produk](docs/PRD.md) · [Spesifikasi teknis](docs/SRS.md) · [Panduan AI](AGENTS.md)
