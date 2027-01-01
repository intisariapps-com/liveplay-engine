# TODO LivePlay

Daftar ini berisi pekerjaan yang direncanakan dan belum diterapkan. Progres dan bukti tiap serah terima tetap dicatat di [`STATUS.md`](STATUS.md).

## Installer aplikasi Windows, setup HTTPS Lokal, dan tema Dashboard — P27 / S30

**Status:** BERTAHAP. Tab global Pengaturan Aplikasi dan tema Terang/Gelap tersedia. Installer `.exe` berhasil dikompilasi dengan Inno Setup 6.7.3 dan checksum cocok. Uji install/upgrade/uninstall belum dijalankan. Panel HTTPS tetap placeholder dan helper HTTPS belum tersedia. Lihat [plan aplikasi Windows](plans/plan-aplikasi-windows-pengaturan-https-tema.md), [SRS 12](srs/12-aplikasi-windows-pengaturan-tema-dan-https.md), dan bukti terbaru di [STATUS](STATUS.md).

- [x] Buat `packaging/windows/LivePlay.iss` dan hubungkan perintah `npm run build:setup` ke release pipeline; script memakai payload staged, Node.js 24 x64 portable, shortcut, manifest versi dan batas user-data. Kompilasi `.exe` lulus; UAT install/update/uninstall masih menunggu.
- [ ] Integrasikan `liveplay-icon-pack` pemilik ke ikon Setup/Uninstall, shortcut, dan favicon Dashboard; cek ukuran/alpha, catat asal/lisensi, dan uji di Windows. PNG persegi menjadi kandidat wizard small image setelah preview. Pack belum memiliki panel wizard 164:314; siapkan ilustrasi terpisah atau pertahankan artwork modern bawaan Inno. Rincian ada di [plan aplikasi Windows](plans/plan-aplikasi-windows-pengaturan-https-tema.md).
- [x] Adaptasi pola yang relevan dari `D:\INTISARI_SHORTMOVIE\installer.iss`: mode per-user, metadata versi dari manifest, shortcut, launch post-install, compression dan arsitektur. Payload memakai folder release LivePlay; tidak memasang VC++ redist tanpa bukti kebutuhan dan tidak menghapus user-data saat uninstall. Aset wizard khusus belum diintegrasikan, sehingga Inno Setup memakai artwork bawaan.
- [x] Compile `npm run build:setup` pada Windows x64 dengan Inno Setup 6.7.3; `.exe` dan `SETUP-SHA256.txt` dibuat dan checksum diverifikasi. Pipeline menjalankan check, test, app build, staging, dan portable smoke test sebelum kompilasi.
- [ ] Petakan lalu implementasikan dua mode launcher di dalam satu installer: `LivePlay Dev (Terminal)` untuk stdout/log/prompt CLI; `LivePlay` tanpa terminal untuk operator dengan Dashboard, status startup/error, stop tertib, dan log lokal tanpa rahasia. Target saat ini masih satu Setup `.exe` yang shortcut-nya semua menjalankan `Start LivePlay.cmd`. Tentukan arsitektur launcher/IPC, packaging dua entrypoint, dan uji child-process lifecycle, startup gagal, port sibuk, stop, log, shortcut, install/update/uninstall. **Lulus:** kedua mode bekerja pada Windows x64, mode Operator tidak menampilkan console dan tidak meninggalkan server/child yatim, mode Dev tetap interaktif, satu Setup memasang shortcut yang benar, serta data user tetap terjaga. Detail: [Tahap 1A plan](plans/plan-aplikasi-windows-pengaturan-https-tema.md#tahap-1a--dua-mode-launcher-aplikasi) dan [SRS 12](srs/12-aplikasi-windows-pengaturan-tema-dan-https.md).
- [ ] Uji install/launch/upgrade/uninstall, shortcut, retensi data, dan tampilan DPI installer pada Windows x64 akun standar dan admin; catat ukuran/payload dan hasil manual. Kompilasi sukses saja tidak membuktikan alur pasang.
- [ ] Tentukan bundel/prasyarat `mkcert`, helper UAC allowlisted, trust store akun target, lokasi cert/key aman di `%LOCALAPPDATA%\.liveplay\certs`, validasi sertifikat, serta migrasi sertifikat legacy.
- [ ] Implementasikan setup HTTPS idempotent satu kali; tangani UAC cancel, kegagalan, cert parsial, retry, status `needs-restart`, aktivasi listener setelah restart, dan HTTP fallback.
- [x] Tambahkan tab global Pengaturan Aplikasi yang tampil terlepas dari game aktif. Bagian HTTPS saat ini hanya menjelaskan bahwa status/setup belum tersedia; belum mengklaim transport aktual.
- [x] Tambahkan tema Dashboard Terang/Gelap dengan default Terang, simpan preferensi di localStorage browser, terapkan langsung, pulihkan setelah reload, dan jangan ubah `/game` atau preview 3D.
- [ ] Audit dan seragamkan tipografi kecil, tombol, kontrol, status, notifikasi, modal, fokus, disabled, dan responsive layout pada semua tab/game dalam kedua tema. Ikuti tahapan dan kriteria lulus di [plan audit UI/UX tema](plans/plan-audit-ui-ux-tema-dashboard.md). **Progres:** token tombol Dashboard/disabled, metadata koin/TTS, aksi S.A.N.J.U.N.G., dan tombol modal Setup Azure diperbaiki; sweep tombol semua tab Warung Bakso/Panjat Pinang plus tiga dialog lulus di dua tema; fokus keyboard memenuhi ukuran/kontras pada dua tema; semua tab kedua game lulus pemeriksaan overflow/tombol pada 390 px. **Tersisa:** semua kontrol non-tombol, modal lain/toast/error, ukuran lain/zoom, GenericGameWorkspace, screenshot/UAT.
- [x] Perbarui packaging, SRS 12, WINDOWS, tes installer dan STATUS sesuai source pipeline yang tersedia.
- [ ] Setelah compile dan UAT, sinkronkan SRS 02/03, README, LOCAL, manual testing, hasil visual DPI, dan status HTTPS/installer sesuai bukti aktual.

### Syarat lulus

- Setup `.exe` dapat memasang dan membuka LivePlay di Windows x64 dari shortcut; runtime Node/mkcert dan kegagalan prasyarat tertangani jelas.
- Satu persetujuan UAC memasang CA/cert pada akun yang tepat; penggunaan normal tidak meminta admin. Setup berulang idempotent dan tidak melaporkan HTTPS aktif sebelum server restart.
- Cert/key aman di user-data, tidak disertakan dalam paket, tidak hilang saat upgrade, dan tidak dihapus tanpa pilihan eksplisit saat uninstall.
- Tab Pengaturan tersedia di semua game; tema tersimpan lintas reload/game; seluruh Dashboard dan dialog terbaca dalam dua tema; game 3D tetap konsisten.
- `pnpm check`, `pnpm test`, `pnpm build`, `pnpm e2e`, packaging test dan smoke install/update/uninstall Windows lulus; UAT CEF LIVE Studio membuktikan HTTPS dan WSS tepercaya.

## Panjat Pinang — arena kampung 17 Agustus

- [x] Perkaya arena, tambah siklus langit/cuaca, dan hidupkan kegiatan latar.
- [x] Tambah variasi dialog, rem ucapan berulang, dan ringankan subtitle 9:16.
- [ ] UAT TikTok LIVE Studio dengan perangkat operator. Periksa keterbacaan subtitle, prioritas gift dan vote cuaca, serta kelancaran render saat sepi dan ramai.

## Tanya Jawab MC berbantuan AI — Panjat Pinang

Fitur baru untuk sesi istirahat. Bergantung pada fase istirahat dan pergantian peserta dalam [SRS 08](srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md).

- [ ] Tambahkan mode **Tanya Jawab MC** di Dashboard. Kumpulkan kandidat pertanyaan LIVE dalam jendela 3 menit, saring spam, duplikat, dan perintah game, lalu kirim kandidat beserta sumber jawaban yang disetujui ke AI dari backend.
- [ ] Minta AI memilih maksimal tiga pertanyaan yang bisa dijawab dari sumber tersebut. Hasil untuk setiap pilihan memuat ID komentar asal, pertanyaan yang dirapikan tanpa mengubah maksud, serta jawaban singkat. Validasi hasil di backend sebelum memesan klip TTS.
- [ ] Buat satu klip untuk setiap pasangan pertanyaan dan jawaban melalui jalur TTS yang sudah ada. Renderer menampilkan pertanyaan dan memutar klip satu per satu. Animasi bicara mulai saat audio mulai dan berhenti saat klip selesai, gagal, atau dibatalkan.
- [ ] Putar klip yang siap ketika sesi istirahat dimulai. Setelah klip terakhir atau waktu istirahat habis, panggil peserta teratas melalui alur `HADIR` lalu 3–2–1. Pertahankan pendaftaran dan prioritas antrean selama pemrosesan AI maupun pemutaran.

### Syarat lulus

- [ ] Simulator membuktikan pemrosesan setiap 3 menit berjalan tanpa menahan gameplay, hasil kosong hingga tiga pilihan ditangani, dan klip serta animasi diputar sesuai urutan tanpa tumpang tindih.
- [ ] AI atau TTS gagal, klip datang terlambat, atau LIVE ditutup. Dalam setiap kasus, audio lama tidak ikut diputar pada giliran berikutnya dan antrean mengikuti fase game yang berlaku.

## Jawaban chat di luar trigger Warung Bakso

Tahap pertama dibatasi pada Warung Bakso. Classifier, bank, serta jalur runtime dengan sakelar OFF bawaan tersedia. Rincian tahap ada di [rencana teruji](plans/plan-database-pusat-chat-luar-trigger.md).

- [x] Finalkan lima kategori, template bank, dan default sakelar OFF untuk Warung Bakso. Scope `_global` dan hint game lain ditunda hingga implementasi pertama teruji.
- [x] Bangun bank SQLite Warung, pacing dasar, integrasi setelah parser, dan sakelar Dashboard. Gunakan classifier bersama yang sudah dibuat.
- [x] Tambah aturan keyword aman yang dapat dikelola operator lewat API dan Dashboard.
- [ ] Uji isolasi game/sumber, trigger yang tetap berjalan, urutan prioritas TTS, migrasi database lama, dan browser simulator; sisakan UAT audio/LIVE perangkat pemilik.

### Syarat lulus

- Komentar di luar trigger hanya memperoleh jawaban aman bila fitur aktif dan slot TTS kosong; bank Warung dapat dikelola tanpa memengaruhi bank Panjat Pinang. Semua tes dan audit terkait lulus.

## Kebijakan follow dan jatah order non-follower — Warung Bakso

- [ ] Tambahkan pilihan kebijakan order di **Aturan Gameplay (tanpa reset)**:
  - **0 order bebas:** wajib follow sejak order pertama.
  - **2 order bebas:** aturan saat ini; mulai order ketiga wajib follow.
  - **Tanpa batas:** semua penonton boleh order tanpa syarat follow.
- [ ] Simpan dan terapkan perubahan kebijakan saat sesi berjalan tanpa reset; pertahankan **2 order bebas** sebagai default kompatibel.
- [ ] Pisahkan kebijakan syarat follow dari **prioritas antrean follower**; pengaturan prioritas tetap dapat diatur terpisah dan tidak otomatis berubah saat mode jatah order diganti.
- [ ] Tentukan dan uji dampak pergantian mode terhadap kuota yang sudah terpakai pada sesi berjalan; jangan menghapus riwayat order atau mengubah data pengguna secara diam-diam.
- [ ] Sinkronkan kontrak SRS Warung Bakso, konfigurasi tersimpan, UI, serta versi bila kontrak perilaku berubah.
- [ ] Tambahkan tes perilaku ketiga mode, default kompatibel, perubahan tanpa reset, dan prioritas antrean yang tetap independen.

### Syarat lulus

- Operator dapat memilih dan menyimpan ketiga mode di Gameplay tanpa reset, dan perubahan segera tersinkron ke seluruh konsumen Dashboard.
- Mode **0** menolak order non-follower pertama; mode **2** menerima dua order lalu mensyaratkan follow mulai order ketiga; mode **tanpa batas** menerima order tanpa syarat follow.
- Prioritas antrean follower tetap mengikuti pengaturan tersendiri pada semua mode.
- Tes dan SRS mencakup batas sesi, order yang ditolak, serta pergantian mode ketika sesi sedang berjalan.

## VIP dari enam gift berurutan — Warung Bakso

- [x] Perluas akses VIP ke gift Mawar, Parfum, Donat, Corgi, Galaxy T5, dan TikTok Universe T6 berdasarkan identitas katalog; gift lain di tier sama tidak otomatis mendapat VIP.
- [x] Gunakan satu karakter layanan VIP untuk adegan gift/meja; langsung menuju kursi kosong, menunggu FIFO saat penuh, tidak menggusur pelanggan, dan tidak memberi order/mangkuk gratis.
- [x] Kunci konversi koin → durasi: T1 30 dtk, T2 60 dtk, T3 90 dtk, T4 180 dtk, T5 300 dtk, T6 600 dtk per unit; batas kumulatif 1.800 dtk. Corgi katalog adalah 299 koin.
- [x] Pertahankan timer yang berhenti ketika antre atau sesi dijeda, adegan/receipt/statistik satu kali, batas order follow, serta kebijakan VIP FIFO saat kursi penuh.
- [ ] Petakan ulang hitung mundur di atas kepala karakter menjadi badge VIP `MM:SS` yang rapi, tersinkron dengan saldo authoritative, aman untuk nama panjang/multi-VIP, dan lolos uji overlap safe-zone 9:16.
- [x] Sinkronkan PRD P19, SRS 07 dan enam SRS gift; tes tier, count, cap, deduplikasi, reuse karakter, antrean, timer, dan output event.

**Rencana:** [`plan-vip-enam-gift-warung-bakso.md`](plans/plan-vip-enam-gift-warung-bakso.md). **Fase A/B selesai; Fase C tersisa:** badge timer `MM:SS` di atas karakter dan verifikasi visual 9:16. **Lulus bila:** badge cocok dengan saldo authoritative, mengikuti pause/seat state, dan tidak overlap.

## Tantangan Micro-Challenge Warung Bakso — kontrol live tanpa reset

- [x] Tambahkan sakelar tantangan mandiri di **Aturan Gameplay (tanpa reset)** agar operator dapat mematikan tantangan tanpa mematikan dialog V5 S.A.N.J.U.N.G. atau drama.
- [x] Tambahkan pengaturan **Jarak minimum antar pembukaan tantangan**, default 120 detik dan rentang 60–600 detik; kondisi yang belum layak atau sesi sibuk dapat memperpanjang jeda aktual.
- [x] Pertahankan tantangan aktif secara bawaan dan terapkan pengaturan live tanpa reset; Dashboard operator langsung disinkronkan setelah server menerima perubahan.
- [x] OFF membatalkan tantangan aktif dan membersihkan banner/status tanpa ucapan hasil palsu atau efek bersih tertunda; dialog V5, drama, pesanan, dan sesi tetap berjalan.
- [x] ON kembali tidak memulihkan tantangan yang dibatalkan dan menunggu interval penuh sebelum pembukaan selanjutnya.
- [x] Sinkronkan SRS `WB-SANJUNG-CHALLENGE` untuk kelima jenis termasuk `challenge-weather`.
- [x] Tes default, validasi interval, perubahan interval live, pembatalan, dan jadwal minimum start-to-start. Audit cabang OFF agar tidak membuka tantangan baru.

### Catatan perilaku saat ini

- Dashboard kini menyediakan sakelar mandiri dan jarak minimum; kontrol hanya mengatur challenge, sementara V5/drama tetap independen.
- Ada 5 jenis: `challenge-joget`, `challenge-pedas`, `challenge-clean`, `challenge-weather`, dan `challenge-tap-wake`.
- Default interval minimum start-to-start 120 detik; tantangan aktif 30 detik dan fase hasil 5 detik tercakup dalam interval tersebut.
- Log LIVE 30 menit yang dievaluasi mencatat 14 aktivasi tantangan. Angka itu menjadi konteks evaluasi, bukan target perilaku yang dijamin.

## Gaya Koki Custom Dinamis S.A.N.J.U.N.G.

- [x] Izinkan slug gaya custom tervalidasi, simpan tone impor di SQLite, dan pilih entri yang tone-nya cocok dengan gaya aktif.
- [x] Tampilkan tone yang tersedia dari bank pada dropdown, sediakan kontrol untuk menambah/mengaktifkan gaya custom, dan sinkronkan SRS.
- [x] Uji round-trip impor → daftar tone → pemilihan engine; gaya bawaan tetap kompatibel.

### Syarat lulus

- Sakelar ON/OFF dan jarak minimum bisa disimpan tanpa reset serta langsung terlihat di seluruh Dashboard.
- OFF membatalkan tantangan aktif dengan bersih tanpa klaim kemenangan/kedaluwarsa palsu; fitur S.A.N.J.U.N.G. lain tetap berjalan.
- ON hanya memulai tantangan yang memenuhi syarat dan tidak melanggar jarak minimum pembukaan-ke-pembukaan.
- Tipe tantangan, interval, label, serta efek pembatalan sesuai antara kode, tes, dan SRS Warung Bakso.
