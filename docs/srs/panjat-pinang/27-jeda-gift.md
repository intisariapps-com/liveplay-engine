# Panjat Pinang — SRS Pilihan Jeda Gift

> **ID:** `PP-GIFT-SEQUENCE-INTERVAL` · **Indeks:** [Peta tombol interaksi](07-tombol-interaksi-dashboard.md)

Dropdown jeda menyimpan salah satu interval runner: 3.000, 4.500 (default), atau 6.000 milidetik. Nilai hanya memengaruhi jarak timer Auto; tidak mengubah panjang animasi, cooldown gameplay, atau waktu gift LIVE. Dropdown nonaktif selama runner berjalan atau sesi simulator tidak dapat dipakai.

## Kriteria penerimaan

1. Hanya tiga nilai yang diizinkan muncul.
2. Runner memakai nilai terpilih antar pengiriman.
3. Perubahan tidak mengirim event game.
