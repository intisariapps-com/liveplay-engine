# Rencana implementasi SRS 08 Panjat Pinang

Acuan [SRS 08](../srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md). Implementasi kamera BREAK dilanjutkan di branch aktif `feature/warung-handoff-mangkuk-kamera-layanan-s08`. Tanya Jawab AI memiliki [TODO terpisah](../TODO.md).

## 1. Fondasi transisi dan waktu

- [x] Tambahkan `games/panjat-pinang/session-control.ts` dengan waktu simulasi dari tick server, konfirmasi ID akun, batas 15 detik, dan countdown 3 detik.
- [x] Tambahkan interval 1–10 giliran nyata, tap minimal 1.000 dengan kenaikan, komentar pengganti per akun, timeout dan reset.
- [x] Tambahkan tes transisi, batas waktu, mode dan aksi operator kedaluwarsa.
- [x] Hubungkan modul ke entry point game pada tahap 2. Modul terhubung ke entry point game pada tahap 2.

## 2. Integrasi tiket dan runtime

- [x] `games/panjat-pinang/queue.ts` mencadangkan tiket dan menyimpan metadata paid/source/coins/bonus untuk satu panggilan ulang gift/VIP. Catat tiket yang menunggu saat timeout agar pendaftar baru tidak menunda panggilan ulang tanpa batas.
- [x] `games/panjat-pinang/play.ts` mengarahkan seluruh jalur assignNextClimber, termasuk PINANG, gift, follow/share, tiang kosong/demo, KELUAR, hasil, dan tick ke kontrol sesi.
- [x] Kaitkan penyelesaian giliran tepat sekali, freeze fisika dan timer giliran selama panggilan/istirahat, penerimaan tiket, dan buffer gift. Tutup/reset sesi membersihkan reservasi.
- [x] Moderasi dan deduplikasi event sebelum menghitung tap/komentar. Parser juga mengecualikan alias perintah dan angka cepat dari komentar pengganti.
- [x] Tes runtime mencakup seluruh entry point, tiket berbayar, timeout kedua, ID sama dengan nama berubah, reconnect, penutupan LIVE dan bonus hadiah bersamaan.

## 3. Kontrak, preset dan kontrol Dashboard

- [x] `packages/client/panjat-pinang.ts` menambah snapshot publik untuk panggilan, countdown, dan istirahat. ID akun internal disaring sebelum overlay.
- [x] `games/panjat-pinang/preset.ts` menambah konfigurasi tervalidasi dan default kompatibel bagi preset lama. Perubahan konfigurasi aktif diterapkan di batas fase.
- [x] `apps/dashboard/games/panjat-pinang/workspace.tsx` menambah panel interval, mode, target, kenaikan, timeout dan progres.
- [x] Hubungkan aksi lanjut/perpanjang dan pilihan komentar melalui hostAction/transport operator yang sudah ada, dengan ID istirahat dan otorisasi. Tes validasi dan klik ganda.

## 4. Overlay dan audio

- [x] `apps/renderer-panjat/hud.ts` menampilkan panggilan, countdown, progres tap/komentar dan ajakan follow dari snapshot server.
- [x] Tinjau `climber.ts`, `index.ts`, `camera.ts` agar animasi dan kamera sesuai fase baru.
- [x] Saat BREAK, arahkan Auto-Cam ke warga sisi kiri/kanan bergantian 12 detik memakai waktu sesi server; override manual/gift tetap diutamakan.
- [x] `apps/server/tts-panjat.ts` dan `apps/renderer-panjat/tts.ts` memberi prioritas panggilan dan countdown, pembacaan komentar pilihan, serta membatalkan audio lama setelah istirahat.
- [x] Sinkronkan animasi bicara dengan playback aktual, tangani TTS OFF/gagal, dan uji overlay tersambung ulang.

## 5. Integrasi dan serah terima

- [x] Periksa staging packaging apabila runtime tambahan perlu disertakan.
- [x] Sinkronkan SRS 01–06, SRS 08, indeks dan versi kontrak bila berubah, serta STATUS dengan implementasi aktual.
- [x] Jalankan tes Panjat Pinang, pemeriksaan tipe, seluruh tes, build, browser dan packaging sesuai radius perubahan. Catat batas pengujian Linux dan pekerjaan UAT Windows/LIVE aktual.
- [x] Commit/push setiap tahap dan cocokkan SHA lokal dengan remote.

## Dampak yang harus diaudit

Pengurutan tiket, anti-duplikasi, manfaat VIP/gift, pergantian peserta, fisika dan timer giliran, durasi LIVE, event COMMENT/LIKE/FOLLOW, hostAction, penyimpanan preset, snapshot WS, HUD/kamera/animasi, prioritas audio, simulator, packaging dan tes. Gunakan aturan khusus Panjat Pinang pada seluruh penambahan.

## Hasil integrasi

Runtime, Dashboard, snapshot, overlay dan TTS telah dihubungkan. Build, tes, browser dan audit menggunakan lingkungan Linux serta data sintetis. UAT Windows dan event LIVE aktual tetap terbuka untuk memeriksa latensi, batching like dan audio perangkat operator.

Shot warga kiri/kanan BREAK diimplementasikan di renderer dengan slot 12 detik dari `liveSession.elapsedSec`. Tes renderer memvalidasi target sisi berbeda dan prioritas manual/gift. Detail kontrak visual ada di SRS 04 dan PP08-07; ini tidak mengubah state atau pacing giliran.

- [ ] UAT Windows dan LIVE aktual pada perangkat operator.
