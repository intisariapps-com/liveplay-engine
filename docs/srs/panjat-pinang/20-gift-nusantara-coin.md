# Panjat Pinang — SRS Baris Gift Nusantara Coin

> **ID:** `PP-GIFT-SEQUENCE-01` · **Indeks:** [Peta tombol interaksi](07-tombol-interaksi-dashboard.md)

Baris #01 memakai key urutan `rose`, simulator key `nusantara-coin`, nama pemicu `Nusantara Coin`, nilai tampilan 1 koin dan animasi panel **Kapur putih + tiket antre**. Klik mengirim satu gift simulator count 1; bukan kiriman gift LIVE. Sesudah promise `send()` selesai, baris ditandai dicoba dan cursor menuju indeks berikutnya.

## Kriteria penerimaan

1. Metadata row berasal dari `panjatGiftSequenceCatalog()`.
2. Satu klik mengirim gift yang tepat sebanyak satu.
3. Label animasi tidak menjamin penempatan antrean bila runtime menolak event.
