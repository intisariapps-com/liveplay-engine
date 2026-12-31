# Warung Bakso — SRS Tombol Bagikan

> **ID:** `WB-QUICK-SHARE` · **Indeks:** [Aksi cepat](09-interaksi-penonton-dashboard.md)

## Aksi dan hasil

Satu klik mengirim satu event `SHARE` atas nama penonton yang dipilih. Game menampilkan pengakuan sosial pada HUD. Aksi ini tidak menambah pelanggan, pesanan bakso, atau kursi VIP.

## Animasi dan visual

Notifikasi SHARE di HUD sudah tersedia. Tidak ada animasi karakter atau efek 3D khusus SHARE yang terpisah.

## Dialog database

Kategori `SHARE` tersedia pada bank S.A.N.J.U.N.G. berbasis SQLite. Pemutaran tunduk pada V5/TTS, Director, dan cooldown dialog.

## Syarat pemicu

Simulator aktif, sesi berjalan, serta nama terisi. Efek dan dialog diproses untuk event SHARE yang diterima; pengakuan di HUD bukan bukti bahwa platform TikTok benar-benar membagikan LIVE.

## Kriteria penerimaan

1. Satu klik mengirim tepat satu SHARE ke identitas terpilih.
2. HUD membedakan SHARE dari LIKE/FOLLOW dan tidak membuat efek order.
3. Dialog diambil dari kategori SHARE bila V5/TTS mengizinkan.
