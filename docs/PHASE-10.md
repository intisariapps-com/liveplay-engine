# Phase 10 · Pembagian tugas LivePlay

**Status perencanaan.** Semua tugas masih menunggu keputusan mulai. Pembagian ini tidak mengaktifkan fitur. Baseline Beta 4, [SRS S03–S09](SRS.md), [rincian S08](SRS-ANTREAN.md) dan [U01–U12](MANUAL_TESTING.md). Prioritas pertama tetap stabilitas beta. Fase 9 katalog game dan S07 tetap ditunda.

## Cara membagi pekerjaan

Koordinator memegang kontrak, integrasi, versi, packaging/stage.ts dan dokumentasi bersama. Peran lain memegang berkas pada tabel dan tes unit bernama sesuai tugas di tests/. Lokasi baru merupakan usulan. QA memegang tes lintas komponen dan scripts/ untuk pengujian. Jika berkas yang sama diperlukan dua peran, kerjakan berurutan atau kirim perubahan antarmuka melalui koordinator.

Gunakan satu koordinator dan maksimal tiga pekerja sekaligus pada konfigurasi saat ini. Backend, renderer dan dashboard dapat berjalan bersama setelah kontrak tersedia. Saat satu pekerja selesai, alihkan ke QA, audio atau NPC sesuai dependensi. Nama peran menunjukkan tanggung jawab, bukan agen yang sedang aktif.

## 10A · Fondasi dan diagnosis (P05–P06, S09)

| ID | Pemilik dan berkas | Setelah | Tugas dan bukti lulus |
|---|---|---|---|
| A1 | Koordinator · packages/game-sdk, packages/client | Keputusan mulai | Tetapkan tipe, contoh data, jalur laporan renderer dan kompatibilitas. Uji pembacaan snapshot Beta 4 dan snapshot baru. |
| A2 | Backend · apps/server, games/warung-bakso/play.ts | A1 | Hitung aktivitas dari jam simulasi. Catat kesehatan tiap tampilan secara terpisah. Jeda membekukan game, reset membuang laporan sesi lama, klien hilang dibersihkan. |
| A3 | Renderer · apps/renderer/index.ts | A1 | Laporkan kemajuan frame, jenis tampilan dan status koneksi. Uji tab tersembunyi, frame terhenti dan pemulihan tanpa menampilkan diagnostik di overlay. |
| A4 | Dashboard · apps/dashboard | A1 | Tampilkan status sesi, koneksi dan renderer secara terpisah. Pratinjau aktif tidak boleh membuat tampilan game yang terputus terlihat sehat. Tampilkan langkah pemulihan. |
| A5 | QA · scripts/browser.mjs, tests/health.test.ts | A2, A3, A4 | Simulasikan sepi, jeda, putus dan sambung ulang dua tampilan. Buktikan sesi sepi tetap sehat, laporan lama diabaikan dan akses operator tetap dilindungi. |

**Kontrak awal untuk A1.** Usulkan aktivitas dengan sessionId, seq, jenis, waktu mulai simulasi dan durasi. Laporan tampilan memuat ID sementara, jenis preview atau game dan penghitung frame. Server mencatat waktu penerimaan dengan jam yang terus berjalan saat jeda. Batasi frekuensi dan ukuran laporan. Pertahankan /ws baca saja, pisahkan laporan dari kontrol operator dan jangan kirim token ke /game. Laporan klien hanya petunjuk diagnostik. Kemajuan frame tidak menjamin gambar OBS atau kualitas LIVE. Ambang peringatan diuji lewat simulasi gangguan, tanpa klaim ambang TikTok.

## 10B · Aktivitas warung (P03–P05, S09)

| ID | Pemilik dan berkas | Setelah | Tugas dan bukti lulus |
|---|---|---|---|
| B1 | Backend · games/warung-bakso/activity.ts | A5 | Buat siklus persiapan, memasak dan selesai yang dapat diuji dengan jam simulasi. Pesanan penonton tidak macet dan tidak ada skor dari pekerjaan koki. |
| B2 | Renderer · apps/renderer/art.ts, index.ts | A5 | Gunakan contoh A1 untuk animasi koki, panci dan lingkungan sesuai kualitas. Uji jeda, lanjut, kamera vertikal dan pembersihan objek saat reset. |
| B3 | Audio · apps/renderer/ambience.ts | A5 | Sinkronkan klip yang tersedia dengan sesi. Pratinjau tetap senyap, volume nol dipatuhi dan sambung ulang tidak menggandakan suara. |
| B4 | QA · tests/activity.test.ts dan scripts/check-sound.mjs | B1, B2, B3 | Bandingkan progres server dengan gambar dan audio pada sesi kosong lalu ramai. Catat FPS serta penggunaan memori terhadap beta. |

## 10C · Kendali host (P05–P07, S04, S09)

| ID | Pemilik dan berkas | Setelah | Tugas dan bukti lulus |
|---|---|---|---|
| C1 | Koordinator · packages/game-sdk dan SRS.md | B4 | Tetapkan aksi awal masak dan bersihkan, hasil terlihat, syarat status, respons sibuk dan kunci duplikasi. Pisahkan stok dan bantuan pelayanan sebagai perluasan. |
| C2 | Backend · apps/server/index.ts dan activity.ts milik warung | C1 | Verifikasi operator dan sesi untuk tiap aksi. Tolak token salah, aksi saat jeda dan permintaan sesi lama. Klik ganda menghasilkan satu perubahan. |
| C3 | Dashboard · apps/dashboard | C1 | Tombol aksi, progres dan alasan penolakan. Saat akses terkunci atau koneksi putus, kontrol nonaktif dan operator dapat pulih tanpa reset. |
| C4 | Renderer · apps/renderer | C1 | Tampilkan hasil aksi sesuai state server. Klien yang baru tersambung melihat progres yang benar tanpa mengulang aksi selesai. |
| C5 | QA · scripts/browser.mjs | C2, C3, C4 | Jalankan U12. Host dapat menyelesaikan aktivitas tanpa komentar, kemudian melayani satu pesanan dengan satu skor. Uji aksi bersamaan dengan pesanan. |

## 10D · Antrean dan NPC (P01–P07, S08)

**Syarat tambahan sebelum D1.** Catat hasil stabilisasi U01–U10 sesuai S08 termasuk uji 60 menit di PC target dan selesaikan kegagalan kritis. Jika tertahan, lanjutkan pengujian modul yang sudah tersedia. Pertahankan fitur eksperimen mati secara bawaan.

| ID | Pemilik dan berkas | Setelah | Tugas dan bukti lulus |
|---|---|---|---|
| D1 | Backend · games/warung-bakso/play.ts | C5 dan stabilisasi | Uji FIFO, batas aktif preset 1–30, empat reservasi unik dan urutan tersisa. Satu pesanan aktif per pemain, tanpa prioritas Gift. |
| D2 | Renderer · apps/renderer/layout.ts, index.ts | D1 | Tampilkan maksimal 10 orang termasuk loket, indikator sisa dan empat bangku. Uji 0, 1, 10, 11 dan 30 pelanggan. |
| D3 | Backend · games/warung-bakso/play.ts | D2 | Uji keluar, pengingat teks, batas waktu simulasi dan pemulangan otomatis sesuai S08. Kursi dilepas sekali, poin tidak ganda dan jeda menghentikan waktu. |
| D4 | NPC · games/warung-bakso/npc.ts | D1 | Buat NPC berlabel terpisah tanpa identitas penonton, event TikTok atau skor. Hentikan kedatangan NPC saat muncul pesanan nyata. Uji kapasitas penuh. |
| D5 | Renderer · apps/renderer/art.ts, index.ts | D3, D4 | Bedakan NPC secara visual, tampilkan pengingat dan animasi keluar. Pesanan asli tidak tertunda oleh NPC. |
| D6 | QA · tests/queue.test.ts, tests/tikfinity.test.ts | D5 | Uji simulator, putus-sambung dan pemilihan aturan beta kembali. TTS tetap terpisah sampai moderasi, komentar Windows dan jalur audio tervalidasi. |

## 10E · Integrasi dan penerimaan

| ID | Pemilik dan berkas | Setelah | Tugas dan bukti lulus |
|---|---|---|---|
| E1 | QA · scripts/load.mjs dan docs/PERFORMANCE.md | D6 | Ulangi beban 100, 500, 1000 pemain dan reset berulang. Laporkan p95, penolakan, FPS, RAM dan perbandingan beta. Pisahkan hasil cloud dari PC target. |
| E2 | Koordinator · packaging, package.json, docs/STATUS.md | E1 | Verifikasi CI Windows dan Linux, isi ZIP, versi, hash, tes paket dan prosedur kembali ke Beta 4. |
| E3 | Pemilik dan QA · docs/MANUAL_TESTING.md | E2 | UAT kandidat terpadu U01–U12. Catat lulus, gagal atau belum diuji per skenario. Kegagalan kritis kembali ke pemilik tugas sebelum rilis. |

## Pelaksanaan setelah disetujui

1. Ambil satu ID yang dependensinya lulus. Catat agen, branch, commit dasar dan berkas yang akan disentuh. Gunakan worktree terpisah untuk pekerjaan paralel dan branch sementara seperti feature/10a-a2.
2. Tulis tes perilaku, rekam kegagalan awal, implementasikan dan uji ulang. Pakai data sintetis. Ikuti [AGENTS.md](../AGENTS.md) untuk review, commit, push dan pencocokan hash setiap perubahan.
3. Serahkan ID, berkas, tes beserta hasil, batasan dan SHA remote. Koordinator menguji integrasi dengan pnpm check, pnpm build, pnpm test, pnpm run e2e dan node scripts/check-sound.mjs sesuai cakupan. Periksa CI pada PR dan main. Bersihkan hanya branch tugas yang sudah tergabung setelah CI lulus.
4. Perbarui STATUS dan dokumen kontrak saat perilaku berubah. Jangan menganggap simulasi sebagai bukti LIVE. UAT pengguna dilakukan pada paket terpadu. Uji stabilitas beta sebelum S08 tetap berlaku.
