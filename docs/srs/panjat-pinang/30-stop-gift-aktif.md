# Panjat Pinang — SRS Tombol Stop Gift Aktif

> **ID:** `PP-GIFT-QUEUE-STOP` · **Indeks:** [Peta tombol interaksi](07-tombol-interaksi-dashboard.md)

Tombol **Stop Gift (n)** muncul ketika `pendingQueueCount > 0`. Handler yang sama menghentikan timer runner bila ada, lalu parent meminta `gift/sequence/stop` kepada server untuk menghentikan adegan aktif dan membersihkan antrean tertunda. Ini berbeda dari menghentikan timer UI saja.

## Kriteria penerimaan

1. Tombol hanya tersedia ketika ada gift pending dan callback terpasang.
2. Request penghentian menghapus adegan/antrean sesuai kontrak server.
3. Gift yang sudah selesai tidak diklaim sebagai rollback.
