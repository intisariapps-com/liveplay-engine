# Warung Bakso — SRS Tombol 10 Pesanan

> **ID:** `WB-QUICK-TEN-ORDERS` · **Indeks:** [Aksi cepat](09-interaksi-penonton-dashboard.md) · [Gameplay dan antrean](01-gameplay-alur-antrean-meja.md)

## Aksi dan hasil

Satu klik mengirim sepuluh COMMENT pesanan dengan sepuluh identitas simulator unik dan variasi pesan yang dikocok. Setiap event dievaluasi mandiri; jumlah sukses bisa kurang dari sepuluh karena kapasitas, cooldown, sesi tutup, atau aturan order aktif.

## Animasi dan visual

Setiap order yang diterima mengikuti alur karakter masuk, antre, duduk, dan dilayani yang sama seperti komentar pesanan biasa. Tombol tidak punya animasi khusus “10 pesanan”.

## Dialog database

Tidak ada kategori dialog khusus tombol ini. Dialog umum yang mungkin digunakan adalah `ORDER_ONE`, `ORDER_ACTIVE`, dan rekap `ROUTINE_SUMMARY`; respons dipengaruhi isi pesan dan waktu Director mengizinkan bicara.

## Syarat pemicu

Simulator aktif dan sesi `running`. Nama yang sedang aktif dikecualikan dari generator nama; tiap pesanan tetap tunduk pada limit pelanggan, cooldown viewer, dan fase live.

## Kriteria penerimaan

1. Satu klik menghasilkan sepuluh event berbeda, bukan sepuluh order paksa yang selalu berhasil.
2. Feedback menunjukkan jumlah yang diterima dari sepuluh.
3. Animasi/score hanya berubah untuk event yang memang diterima; tidak ada dialog khusus yang mengaku semua berhasil bila sebagian ditolak.
