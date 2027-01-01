# Rencana implementasi SRS 08 Panjat Pinang

Acuan [SRS 08](../srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md). Branch kerja `feature/panjat-pinang-dev`. Tanya Jawab AI memiliki [TODO terpisah](../TODO.md).

## 1. Fondasi transisi dan waktu

- [x] Tambahkan `games/panjat-pinang/session-control.ts` dengan waktu simulasi dari tick server, konfirmasi ID akun, batas 15 detik, dan countdown 3 detik.
- [x] Tambahkan interval 1–10 giliran nyata, tap minimal 1.000 dengan kenaikan, komentar pengganti per akun, timeout dan reset.
- [x] Tambahkan tes transisi, batas waktu, mode dan aksi operator kedaluwarsa.
- [ ] Hubungkan modul ke entry point game pada tahap 2. Modul tahap 1 belum mengubah perilaku game yang sedang berjalan.

## 2. Integrasi tiket dan runtime

- [ ] `games/panjat-pinang/queue.ts` mencadangkan tiket dan menyimpan metadata paid/source/coins/bonus untuk satu panggilan ulang gift/VIP. Catat tiket yang menunggu saat timeout agar pendaftar baru tidak menunda panggilan ulang tanpa batas.
- [ ] `games/panjat-pinang/play.ts` mengarahkan seluruh jalur assignNextClimber, termasuk PINANG, gift, follow/share, tiang kosong/demo, KELUAR, hasil, dan tick ke kontrol sesi.
- [ ] Kaitkan penyelesaian giliran tepat sekali, freeze fisika dan timer giliran selama panggilan/istirahat, penerimaan tiket, dan buffer gift. Tutup/reset sesi membersihkan reservasi.
- [ ] Moderasi dan deduplikasi event sebelum menghitung tap/komentar. Parser juga mengecualikan alias perintah dan angka cepat dari komentar pengganti.
- [ ] Tes runtime mencakup seluruh entry point, tiket berbayar, timeout kedua, ID sama dengan nama berubah, reconnect, penutupan LIVE dan bonus hadiah bersamaan.

## 3. Kontrak, preset dan kontrol Dashboard

- [ ] `packages/client/panjat-pinang.ts` menambah snapshot publik untuk panggilan, countdown, dan istirahat. ID akun internal disaring sebelum overlay.
- [ ] `games/panjat-pinang/preset.ts` menambah konfigurasi tervalidasi dan default kompatibel bagi preset lama. Perubahan konfigurasi aktif diterapkan di batas fase.
- [ ] `apps/dashboard/games/panjat-pinang/workspace.tsx` menambah panel interval, mode, target, kenaikan, timeout dan progres.
- [ ] Hubungkan aksi lanjut/perpanjang dan pilihan komentar melalui hostAction/transport operator yang sudah ada, dengan ID istirahat dan otorisasi. Tes validasi dan klik ganda.

## 4. Overlay dan audio

- [ ] `apps/renderer-panjat/hud.ts` menampilkan panggilan, countdown, progres tap/komentar dan ajakan follow dari snapshot server.
- [ ] Tinjau `climber.ts`, `index.ts`, `camera.ts` agar animasi dan kamera sesuai fase baru.
- [ ] `apps/server/tts-panjat.ts` dan `apps/renderer-panjat/tts.ts` memberi prioritas panggilan dan countdown, pembacaan komentar pilihan, serta membatalkan audio lama setelah istirahat.
- [ ] Sinkronkan animasi bicara dengan playback aktual, tangani TTS OFF/gagal, dan uji overlay tersambung ulang.

## 5. Integrasi dan serah terima

- [ ] Periksa staging packaging apabila runtime tambahan perlu disertakan.
- [ ] Sinkronkan SRS 01–06, SRS 08, indeks dan versi kontrak bila berubah, serta STATUS dengan implementasi aktual.
- [ ] Jalankan tes Panjat Pinang, pemeriksaan tipe, seluruh tes, build, browser dan packaging sesuai radius perubahan. Catat batas Linux/Windows serta UAT LIVE aktual.
- [ ] Commit/push setiap tahap dan cocokkan SHA lokal dengan remote.

## Dampak yang harus diaudit

Pengurutan tiket, anti-duplikasi, manfaat VIP/gift, pergantian peserta, fisika dan timer giliran, durasi LIVE, event COMMENT/LIKE/FOLLOW, hostAction, penyimpanan preset, snapshot WS, HUD/kamera/animasi, prioritas audio, simulator, packaging dan tes. Gunakan aturan khusus Panjat Pinang pada seluruh penambahan.

## Hasil tahap pertama

Modul kontrol domain dan tes tersedia. Integrasi tiket/runtime, UI Dashboard, overlay dan audio masih menunggu tahap 2–4. SRS 08 tetap berstatus rancangan sampai seluruh alur entry point dan matriks penerimaannya lulus.
