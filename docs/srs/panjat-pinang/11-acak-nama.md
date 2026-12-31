# Panjat Pinang — SRS Tombol Acak Nama

> **ID:** `PP-SIM-IDENTITY` · **Indeks:** [Peta tombol interaksi](07-tombol-interaksi-dashboard.md)

Tombol **Acak nama** menjalankan `rollViewer()` untuk mengganti kolom identitas dengan penonton simulator. Tombol tidak memanggil `send()` dan tidak menghasilkan komentar, like, follow, share, maupun gift.

## Kondisi dan batas

Dinonaktifkan saat server sibuk, simulator tidak tersedia, atau game tidak dapat digunakan. Pemilihan nama bukan reservasi slot antrean dan tidak menjamin identitas itu sedang tidak aktif kecuali pemilih nama memang menerapkan pengecualian.

## Kriteria penerimaan

1. Klik mengubah target UI tanpa menambah aktivitas game.
2. Event berikutnya memakai nama baru setelah penggantian selesai.
3. Tombol tetap dinonaktifkan pada kondisi unavailable/busy.
