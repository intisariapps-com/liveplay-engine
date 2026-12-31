# Warung Bakso — SRS Tombol Ikuti

> **ID:** `WB-QUICK-FOLLOW` · **Indeks:** [Aksi cepat](09-interaksi-penonton-dashboard.md)

## Aksi dan hasil

Satu klik mengirim satu `FOLLOW` dari penonton yang dipilih. Game mencatat status follow untuk profil penonton, menampilkan notifikasi sosial, menyalakan efek lampu selama 10 detik, dan menambah energi Hype sesuai aturan Follow.

## Animasi dan visual

Ada perubahan lampu panggung dan kartu/notifikasi sosial FOLLOW di HUD. Tidak ada animasi karakter khusus atau cutscene 3D terpisah untuk follow.

## Dialog database

Kategori `FOLLOW` tersedia dalam bank seed S.A.N.J.U.N.G. dan disimpan lewat SQLite. Ucapan dipanggil hanya ketika V5 Dialogue aktif; tanpa V5, event visual/Hype tetap diproses tanpa TTS.

## Syarat pemicu

Simulator dan sesi berjalan; nama penonton tidak boleh kosong. Hype berlaku bila mode gift aktif bukan `v3-legacy`; ucapan juga tunduk pada Director, cooldown, V5, dan pengaturan suara.

## Kriteria penerimaan

1. Satu klik mengirim satu event FOLLOW dengan identitas terpilih.
2. Lampu dan HUD mengikuti event yang diterima; tidak membuat pelanggan/order.
3. TTS hanya keluar bila dialog/V5 mengizinkan dan memilih kategori FOLLOW.
