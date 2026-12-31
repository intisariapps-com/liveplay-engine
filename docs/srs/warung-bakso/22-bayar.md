# Warung Bakso — SRS Tombol Bayar

> **ID:** `WB-QUICK-PAY`, `WB-PAY-WALK`, `WB-PAY-DIALOG` · **Indeks:** [Aksi cepat](09-interaksi-penonton-dashboard.md) · [SRS Modul 8](06-payment-dine-dash.md)

## Aksi dan hasil

Button mengirim `COMMENT: bayar` kepada pelanggan yang sedang makan. Perintah yang dikenali mengubah fase ke jalan menuju koki, lalu menutup makan sebagai pembayaran jujur. Pada VIP, bayar saat makan memulai alur bayar; bila VIP sudah tidak dalam fase makan, tindakan dapat mengakhiri akses meja sesuai aturan VIP.

## Animasi dan visual

Animasi jalan pelanggan menuju koki sudah ada dan dirinci pada SRS Modul 8. Tidak memakai animasi kabur jika BAYAR diterima.

## Dialog database

Kategori SQLite `PAY_HONEST` sudah tersedia, termasuk bank dialog bayar yang diperluas. Koki mengucapkan respons pada fase pembayaran/jalan ke koki. Pemilihan dan playback tunduk pada status TTS/V5 yang dicatat di SRS Modul 8.

## Syarat pemicu

Simulator/session berjalan dan harus ada pelanggan nyata target yang sedang makan, kecuali cabang VIP sesuai status akses. Target Dashboard memilih pelanggan bernama bila sedang makan, lalu fallback ke pelanggan yang makan. Tidak ada pelanggan makan berarti aksi diabaikan.

## Kriteria penerimaan

1. Hanya target yang benar masuk fase BAYAR/PAYING; karakter berjalan melalui jalur koki yang ditentukan.
2. `PAY_HONEST` tidak dimainkan sebagai pembayaran sukses sebelum alur membayar benar-benar dimulai.
3. Poin sajian/score mengikuti hasil tersaji aktual, bukan klik tombol itu sendiri.
