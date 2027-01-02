# Warung Bakso — SRS Tombol Joget

> **ID:** `WB-QUICK-DANCE` · **Indeks:** [Aksi cepat](09-interaksi-penonton-dashboard.md)

## Aksi dan hasil

Tombol mengirim `COMMENT: joget` pada pelanggan aktif yang dipilih; jika nama bukan pelanggan aktif, Dashboard memakai pelanggan nyata aktif pertama. Jika tidak ada target, aksi hanya dapat berkontribusi pada tantangan joget yang sedang berjalan.

## Animasi dan visual

Karakter target memiliki emote `dance` selama 3 detik: goyangan badan dan gerak kecil karakter. Tanpa target, tantangan joget aktif dapat menyalakan cheer ruangan tetapi tidak membuat karakter.

## Dialog database

Tidak ada kategori TTS khusus untuk klik joget. Saat micro-challenge aktif, dialog status tantangan memakai kategori `MICRO_CHALLENGE` dari SQLite; di luar itu animasi tidak otomatis menjamin ucapan.

## Syarat pemicu

Simulator/session berjalan. Untuk emote karakter harus ada pelanggan nyata aktif yang dapat dipilih; alternatif tanpa pelanggan hanya bila tantangan joget aktif. Challenge/dialog tetap mengikuti V5, timer, dan Director.

## Kriteria penerimaan

1. Target yang dipilih menerima emote selama 3 detik tanpa membuat order baru.
2. Tanpa target/challenge, tidak ada klaim bahwa pelanggan berjoget.
3. TTS challenge hanya muncul dari fase challenge yang benar dan bank SQLite.
