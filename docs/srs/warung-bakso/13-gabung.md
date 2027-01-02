# Warung Bakso — SRS Tombol Gabung

> **ID:** `WB-QUICK-JOIN` · **Indeks:** [Aksi cepat](09-interaksi-penonton-dashboard.md)

## Aksi dan hasil

Satu klik mengirim event `JOIN`. Jika disetujui, game mencatat pengunjung dan memilih sambutan awal atau sambutan returning viewer. JOIN sendiri tidak membuat karakter pelanggan yang memesan bakso.

## Animasi dan visual

Belum ada animasi 3D khusus JOIN atau spawn pelanggan karena JOIN tidak membuat order. Pemberitahuan utamanya berupa respons sambutan/TTS.

## Dialog database

Kategori SQLite `JOIN` dan `JOIN_RETURN` sudah tersedia di bank S.A.N.J.U.N.G. Ucapan dipilih menurut riwayat kunjungan bila sambutan diizinkan.

## Syarat pemicu

V5 Dialogue dan `joinEnabled` harus aktif, Director harus memberi slot bicara, dan adegan gift tidak sedang memblokir JOIN. Jika syarat gagal, event dapat berstatus ignored dan tidak ada sambutan.

## Kriteria penerimaan

1. JOIN yang disetujui mendapat kategori JOIN/JOIN_RETURN sesuai status viewer.
2. JOIN tidak membuat order, meja, atau mangkuk.
3. JOIN yang ditolak tidak menampilkan ucapan seolah sambutan berhasil.
