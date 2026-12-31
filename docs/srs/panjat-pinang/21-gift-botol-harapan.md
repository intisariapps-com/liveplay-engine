# Panjat Pinang — SRS Baris Gift Botol Harapan

> **ID:** `PP-GIFT-SEQUENCE-02` · **Indeks:** [Peta tombol interaksi](07-tombol-interaksi-dashboard.md)

Baris #02 memakai simulator key `botol-harapan`, nama pemicu `Botol Harapan`, nilai tampilan 9 koin dan label panel **Aura VIP + perisai**. Satu klik mengirim gift simulator count 1. Katalog menampilkan action VIP, tetapi `vipMinCoins=10`; nilai 9 koin berada di bawah ambang runtime VIP. Ini ketidaksesuaian katalog yang harus dipertahankan sebagai temuan sampai kode/katalog diselaraskan.

## Kriteria penerimaan

1. Pengiriman event menggunakan gift key Botol Harapan dan count 1.
2. Tes runtime mengonfirmasi 9 koin tidak memperoleh status VIP berdasarkan ambang 10.
3. Dokumen dan UI tidak menyatakan VIP runtime berhasil hanya berdasarkan label katalog.
