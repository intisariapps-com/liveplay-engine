# Panjat Pinang — SRS Tombol Hadiah Berikutnya

> **ID:** `PP-GIFT-SEQUENCE-NEXT` · **Indeks:** [Peta tombol interaksi](07-tombol-interaksi-dashboard.md)

Tombol **Hadiah** mengirim satu item pada cursor `nextGiftIdx`. Setelah pengiriman selesai, cursor maju melingkar menggunakan ukuran katalog. Tombol dinonaktifkan bila runner aktif, simulator tidak bisa berjalan, atau item tidak tersedia.

## Kriteria penerimaan

1. Satu klik menghasilkan paling banyak satu event gift.
2. Urutan cursor maju satu posisi dan kembali ke awal setelah akhir.
3. Klik saat runner berjalan atau sesi tidak valid tidak mengirim gift.
