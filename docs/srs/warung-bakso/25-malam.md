# Warung Bakso — SRS Tombol Malam 3×

> **ID:** `WB-QUICK-WEATHER-NIGHT` · **Indeks:** [Aksi cepat](09-interaksi-penonton-dashboard.md) · [Parser cuaca](02-parser-chat-interaksi-cuaca.md)

## Aksi dan hasil

Satu klik simulator mengirim tiga komentar `malam` dari tiga voter simulasi berbeda. Di LIVE, satu pengguna dihitung satu kali pada quorum aktif dan vote berikutnya dari pengguna itu memperbarui pilihannya.

## Animasi dan visual

Scene malam memakai sistem ambience/langit/lampu 3D yang sudah ada. Override berlangsung 30 detik; tidak ada animasi karakter khusus untuk tombol Malam.

## Dialog database

Kategori `INTERACTION_RESULT/weather_changed` SQLite digunakan sesudah pilihan malam aktif. Vote yang belum memenuhi quorum tidak mendapat dialog seolah scene sudah berubah.

## Syarat pemicu

Mode cuaca `auto`, cooldown 45 detik selesai, dan quorum tiga voter unik memilih malam (atau tantangan cuaca aktif). VIP aktif mendapat jalur langsung sesuai SRS VIP.

## Kriteria penerimaan

1. Ketiga komentar simulasi berasal dari identitas unik.
2. Scene/ambience malam berubah hanya setelah jalur pemicu sah dan kembali ke siklus setelah 30 detik.
3. `weather_changed` hanya diucapkan sesudah aktivasi aktual.
