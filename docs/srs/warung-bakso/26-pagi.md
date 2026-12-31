# Warung Bakso — SRS Tombol Pagi 3×

> **ID:** `WB-QUICK-WEATHER-MORNING` · **Indeks:** [Aksi cepat](09-interaksi-penonton-dashboard.md) · [Parser cuaca](02-parser-chat-interaksi-cuaca.md)

## Aksi dan hasil

Satu klik simulator mengirim tiga komentar `pagi` dari tiga voter simulasi berbeda. Di LIVE, quorum menghitung user unik; vote kedua user yang sama mengganti pilihannya alih-alih menambah voter.

## Animasi dan visual

Scene pagi memakai siklus langit, cahaya, dan ambience 3D yang tersedia. Override berjalan selama 30 detik lalu kontrol kembali ke siklus. Tidak ada animasi karakter khusus tombol Pagi.

## Dialog database

Kategori SQLite `INTERACTION_RESULT/weather_changed` tersedia dan hanya dipanggil saat pagi aktif. TTS tetap tunduk pada V5, suara aktif, prioritas Director, dan cooldown.

## Syarat pemicu

Mode cuaca harus `auto`, cooldown cuaca 45 detik selesai, serta tiga voter unik memilih pagi (atau tantangan cuaca aktif). VIP aktif dapat mengaktifkan cuaca langsung sesuai aturan VIP.

## Kriteria penerimaan

1. Vote tidak mengubah scene sebelum quorum/jalur VIP/tantangan valid.
2. Aktivasi pagi memulai override 30 detik dan kemudian kembali ke siklus scene.
3. Dialog hasil tidak diputar untuk vote yang belum berhasil.
