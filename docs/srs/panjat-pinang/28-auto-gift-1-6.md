# Panjat Pinang — SRS Tombol Auto 1→6

> **ID:** `PP-GIFT-SEQUENCE-AUTO` · **Indeks:** [Peta tombol interaksi](07-tombol-interaksi-dashboard.md)

Tombol **Auto 1→6** membuat runner lokal atas enam item katalog dalam urutan, dengan jeda dropdown. Progress menampilkan indeks, label, dan persentase. Runner berhenti setelah daftar selesai atau saat `canRunSequence` berubah false; cleanup komponen juga menghentikan timer.

## Kriteria penerimaan

1. Urutan keenam gift konsisten dengan catalog.
2. Jeda yang terpilih dipakai antar aksi dan progress melaporkan item yang dikirim.
3. Perubahan sesi, game mismatch, atau simulator unavailable menghentikan runner.
4. Runner tidak mengirim gift LIVE.
