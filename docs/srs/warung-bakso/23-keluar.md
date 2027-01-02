# Warung Bakso — SRS Tombol Keluar

> **ID:** `WB-QUICK-LEAVE`, `WB-DINE-DASH-6` · **Indeks:** [Aksi cepat](09-interaksi-penonton-dashboard.md) · [SRS Modul 8](06-payment-dine-dash.md)

## Aksi dan hasil

Button mengirim `COMMENT: keluar` ke pelanggan nyata yang sedang makan. VIP melepas akses/kursi. Pelanggan biasa yang belum bayar memakai DINE_AND_DASH bila animasi kabur aktif; jika sudah bayar atau animasi kabur dimatikan, kunjungan selesai normal.

## Animasi dan visual

Enam varian animasi keluar/komedi sudah didukung oleh Modul 8 saat pelanggan belum bayar dan `dashAnimsEnabled` aktif. Jalur keluar normal juga tersedia; tidak ada cutscene terpisah khusus tombol Dashboard.

## Dialog database

Kategori `DINE_AND_DASH` mempunyai seed SQLite untuk adegan kabur. Keluar normal tidak boleh memakai dialog kabur. VIP mempunyai kategori `VIP_EXIT` saat masa akses berakhir; perintah keluar lebih awal mengikuti logika VIP.

## Syarat pemicu

Simulator/session berjalan dan pelanggan nyata target sedang makan atau merupakan VIP aktif. Kalau pelanggan bukan VIP tetapi belum makan, parser menolak perintah. Animasi kabur bergantung status pembayaran dan pengaturan.

## Kriteria penerimaan

1. Target VIP dilepas sesuai state VIP tanpa menerapkan penalti kabur pelanggan biasa.
2. Belum bayar + animasi aktif memicu salah satu varian DINE_AND_DASH; sudah bayar/animasi mati keluar normal.
3. Dialog menyebut kabur hanya pada hasil kabur, bukan pada keluar normal.
