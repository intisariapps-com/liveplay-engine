# LivePlay v0.9.0-beta.2 • Serah terima

Kandidat uji lokal Windows x64 di develop. Main tetap pada rilis stabil sebelumnya selama proses UAT. Mulai dari README.md, AGENTS.md dan MANUAL_TESTING.md. Versi ini belum divalidasi untuk siaran publik.

| Tahap | Bukti dan batasan |
|---|---|
| 0–1B | packages/core, game-sdk dan apps/server. Lifecycle, server loopback, REST serta sinkronisasi dua klien dan reconnect teruji. |
| 2–4 · P01–04 | Simulator React, Three.js, empat meja, skor per sesi, efek sementara. Satu loket dan maksimal 30 pelanggan aktif. Lihat PERFORMANCE.md untuk batas kapasitas. |
| 5 · P05, P07 sebagian | Dashboard, preset SQLite, filter substring, pemetaan satu gift dan kualitas. Tanpa TTS, inventori atau histori. |
| 6 · P06 sebagian | TikFinity opsional dengan koneksi ulang. Tes fixture dan WebSocket tiruan sampai overlay. Belum diuji pada Desktop asli. |
| 7 | Uji beban REST/WS selama 60 detik per skenario dan uji Chromium. Perlu sesi 60 menit di PC target dengan LIVE Studio. |
| 8 | Paket portabel x64 dengan Node 24 dan launcher. Tanpa installer atau tanda tangan. Verifikasi artefak dari CI commit yang diuji. |
| 9 · P08 | Ditunda hingga validasi beta game pertama. Belum ada katalog atau game kedua. |

## Bukti dan langkah berikutnya
Linux Node 24, pnpm 11.25.0. TypeScript lulus. node --test tests/*.test.ts lulus 24/24 pada 368b58f. pnpm build dan uji Playwright lokal melewati pesanan sampai reset. node scripts/load.mjs lulus 3 skenario. Periksa run GitHub Actions pada HEAD sebelum membagikan artefak. Workflow memeriksa Linux dan Windows, menjalankan Chromium di Linux serta smoke test paket di Windows. Ini tidak menguji GPU, TTS atau akses akun pemilik.

Berikutnya jalankan U01–U10. Catat hasil dan kendala versi Desktop dengan data anonim. Utamakan perbaikan kegagalan isolasi, render, antrean atau skor sebelum rilis stabil. Tinjau pemulihan crash, lisensi distribusi dan kebijakan platform. Jangan mengubah mode bawaan menjadi LIVE. Perubahan harus diuji, di-commit, di-push dan diverifikasi sesuai AGENTS.md.

## Diagnostik UAT · P06

- Beta 2 menambahkan monitor ke terminal utama di apps/server/monitor.ts dan apps/server/cli.ts. Ketik link lalu Enter hanya untuk URL pribadi. Uji tests/tikfinity.test.ts memeriksa koneksi tiruan dan hasil chat anonim. tests/monitor.test.ts memeriksa pembatasan rincian. TypeScript, build dan 26 tes lokal lulus. Verifikasi CI untuk commit terbaru. Langkah berikutnya masih U08 dengan TikFinity Desktop nyata.

- Warung tampil di OBS tetapi komentar belum memunculkan pelanggan di PC pengguna. Ikuti [diagnosis lokal](TIKFINITY.md). scripts/diagnostic.ts dan Cek LivePlay.cmd memantau dua socket loopback selama 30 detik. node --test tests/diagnostic.test.ts dan tsc --noEmit lulus. Selanjutnya cocokkan ringkasan pengguna dengan status mode dan sesi. Penyebab pada PC pengguna belum dikonfirmasi.

## Setelah stabilisasi · S08 belum aktif

- [ ] Prioritas tetap U01–U10 serta perbaikan masalah kritis beta. Setelah stabil, tinjau [S08 antrean dan bangku](SRS-ANTREAN.md) dan uji dahulu apakah 10 posisi antre terlihat tanpa mengganggu empat bangku. Lanjutkan ke perintah keluar dan batas waktu sebelum menguji suara.
- Hanya docs/SRS.md, docs/SRS-ANTREAN.md dan docs/STATUS.md berubah. Verifikasi mencakup referensi berkas, urutan prioritas, angka waktu dan git diff --check. Belum ada perubahan runtime atau pengujian LIVE untuk S08. Tinjauan S07 tetap terakhir.

## Tugas terakhir · S07 ditunda

- [ ] Setelah fase 9, tinjau [ide hiburan penonton](GDD-BACKLOG.md) sesuai [SRS](SRS.md). Pemilik menunda usulan karena kompleksitasnya. UAT U01–U10 tetap menjadi langkah berikutnya. Jangan otomatis mengimplementasikan ide atau menjadikannya penghalang rilis.
- Perubahan dokumentasi saja. Tautan lokal, urutan S07 dan format diff diperiksa. Perilaku beta tetap sama.
