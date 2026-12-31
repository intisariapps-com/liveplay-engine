# Warung Bakso — SRS Tombol Jumbo

> **ID:** `WB-QUICK-JUMBO` · **Indeks:** [Aksi cepat](09-interaksi-penonton-dashboard.md) · [Parser chat](02-parser-chat-interaksi-cuaca.md)

## Aksi dan hasil

Tombol mengirim komentar `bakso jumbo`, yang diparse menjadi order varian `jumbo`. Teks alami seperti “besar”, “komplit”, atau “raksasa” juga dipetakan ke varian jumbo. Untuk pelanggan yang sudah aktif, order mengikuti logika pelanggan aktif atau antrean VIP, bukan selalu membuat karakter baru.

## Animasi dan visual

Varian pelanggan dan papan dapat menampilkan ikon/label jumbo; karakter tetap memakai state machine order dan pelayanan biasa. Tidak ada cutscene/animasi khusus Jumbo yang terpisah.

## Dialog database

Tidak ada kategori khusus `ORDER_JUMBO`. Respons memakai kategori order/layanan umum (`ORDER_ONE`, `ORDER_ACTIVE`, `SERVE`, `SERVE_LOYAL`) dengan nilai menu jika tersedia dan slot Director.

## Syarat pemicu

Simulator dan sesi berjalan, nama terisi, serta limit/cooldown order mengizinkan order baru. Pelanggan aktif VIP dapat menambahkan pesanan ke antrean meja menurut batas antrean VIP.

## Kriteria penerimaan

1. Event yang diterima membawa varian jumbo ke state pelanggan/pesanan.
2. Order penuh, sesi tutup, dan cooldown tidak diumumkan sukses.
3. Animasi generik tidak diberi label sebagai animasi Jumbo khusus.
