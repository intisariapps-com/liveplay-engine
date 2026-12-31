# Warung Bakso — SRS Tombol Hujan 3×

> **ID:** `WB-QUICK-WEATHER-RAIN` · **Indeks:** [Aksi cepat](09-interaksi-penonton-dashboard.md) · [Parser cuaca](02-parser-chat-interaksi-cuaca.md)

## Aksi dan hasil

Satu klik simulator mengirim tiga komentar `hujan` dari tiga identitas voter berbeda. Dalam LIVE, vote dihitung menurut identitas user unik dan dapat mengganti vote user yang sama; tiga nama unik harus memilih hujan untuk quorum normal. VIP yang masih duduk dapat meminta cuaca langsung sesuai aturan VIP.

## Animasi dan visual

Siklus hujan/awan/efek cuaca 3D sudah ada. Perubahan cuaca aktif selama 30 detik; tombol tidak memiliki animasi karakter atau cutscene miliknya sendiri.

## Dialog database

Kategori SQLite `INTERACTION_RESULT/weather_changed` tersedia. Ucapan hanya saat cuaca benar-benar berubah, tidak pada vote satu per satu sebelum quorum; tunduk pada V5/TTS/Director.

## Syarat pemicu

Mode cuaca harus `auto`; cooldown cuaca 45 detik harus selesai. Jalur normal butuh tiga voter unik untuk pilihan hujan, atau tantangan cuaca aktif; VIP aktif dapat memintas quorum sesuai aturan yang ada.

## Kriteria penerimaan

1. Vote yang belum memenuhi quorum menampilkan progres, tidak mengaktifkan hujan dan tidak menyebut berhasil.
2. Quorum/VIP yang sah mengubah scene dan memulai override 30 detik.
3. Pengguna yang sama tidak dihitung sebagai voter unik kedua.
