# Panjat Pinang — SRS Tombol Stop Runner

> **ID:** `PP-GIFT-SEQUENCE-STOP` · **Indeks:** [Peta tombol interaksi](07-tombol-interaksi-dashboard.md)

Saat Auto aktif, **Stop (n/6)** menghentikan runner/timer lokal, menghapus progress berjalan dan memanggil callback stop yang disediakan parent. Pada workspace Panjat Pinang, callback meminta penghentian adegan/antrean gift server; rincian ada pada [Stop Gift](30-stop-gift-aktif.md). Tombol bukan rollback untuk gift yang sudah terkirim.

## Kriteria penerimaan

1. Tidak ada item berikutnya dikirim sesudah runner berhenti.
2. Event yang telah dikirim tidak dibatalkan atau dihapus.
3. Callback server tetap dihormati sesuai kondisi pending gift.
