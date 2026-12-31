# Warung Bakso — SRS Tombol Lompat

> **ID:** `WB-QUICK-JUMP` · **Indeks:** [Aksi cepat](09-interaksi-penonton-dashboard.md)

## Aksi dan hasil

Tombol mengirim `COMMENT: lompat` pada pelanggan aktif terpilih, dengan fallback ke pelanggan nyata aktif pertama. Tanpa pelanggan, aksi hanya diterima sebagai progres tantangan joget yang sedang aktif.

## Animasi dan visual

Karakter target memakai emote `jump` selama 3 detik dengan gerak naik-turun. Tanpa target, tantangan aktif dapat memberi cheer global; tidak ada karakter baru.

## Dialog database

Tidak ada kategori dialog khusus LOMPAT. Dialog SQLite hanya terkait pembukaan/progres/hasil micro-challenge bila tantangan joget sedang aktif.

## Syarat pemicu

Simulator/session berjalan dan target aktif atau tantangan joget aktif. Cooldown/Director hanya relevan untuk ucapan/challenge; emote sendiri memerlukan pelanggan yang dikenali.

## Kriteria penerimaan

1. Emote berlangsung pada target yang benar dan tidak menambah pesanan.
2. Tanpa target dan tanpa tantangan joget, tidak membuat animasi atau hasil palsu.
3. Tidak memicu TTS khusus yang tidak ada di bank.
