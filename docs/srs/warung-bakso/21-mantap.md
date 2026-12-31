# Warung Bakso — SRS Tombol Mantap

> **ID:** `WB-QUICK-MANTAP` · **Indeks:** [Aksi cepat](09-interaksi-penonton-dashboard.md)

## Aksi dan hasil

Tombol mengirim `COMMENT: mantap`. Jika nama terpilih cocok dengan pelanggan aktif, parser dapat memberi pelanggan emote `thumb`; jika tidak, komentar diproses sebagai sorak kerumunan dengan cooldown global 5 detik. Bukan order.

## Animasi dan visual

Pose jempol pelanggan aktif dan efek cheer ruangan sudah tersedia. Tidak ada animasi eksklusif tombol Mantap; efek bergantung target dan jalur parser yang diterima.

## Dialog database

Tidak ada kategori TTS khusus Mantap. Bila event ikut tantangan aktif, dialog hasil tantangan memakai kategori `MICRO_CHALLENGE`; jika tidak, efek cheer tidak dengan sendirinya menjamin TTS.

## Syarat pemicu

Simulator/session berjalan. Emote jempol memerlukan pelanggan aktif; sorak umum memerlukan cooldown sudah habis. Jika cooldown sorak belum habis, server mengabaikan event.

## Kriteria penerimaan

1. Pengguna aktif mendapat pose jempol; pengguna nonaktif tidak dibuatkan pelanggan baru.
2. Sorak umum dibatasi cooldown 5 detik dan tidak mencatat order.
3. TTS hanya keluar dari dialog/challenge yang benar-benar tersedia.
