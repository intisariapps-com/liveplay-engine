# Panjat Pinang — SRS Tombol Ulang Checklist Gift

> **ID:** `PP-GIFT-SEQUENCE-RESET-UI` · **Indeks:** [Peta tombol interaksi](07-tombol-interaksi-dashboard.md)

Tombol **Ulang #01** terlihat bila set gift dicoba tidak kosong. Klik menghapus set `testedGifts` lokal dan mengatur cursor ke indeks nol. Perubahan berlaku untuk tampilan panel saat sesi itu; tidak memodifikasi SQLite, skor, antrean, atau sesi game.

## Kriteria penerimaan

1. Checklist kembali `0/6` dan cursor menunjuk gift #01.
2. Tidak ada request server atau event game saat reset UI.
3. Tombol tersembunyi bila belum ada gift dicoba.
