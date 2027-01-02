# Warung Bakso — SRS Tombol Bersih

> **ID:** `WB-QUICK-CLEAN` · **Indeks:** [Aksi cepat](09-interaksi-penonton-dashboard.md) · [Dialog dan tantangan](05-dialog-sanjung-drama-dan-audio-tts.md)

## Aksi dan hasil

Tombol mengirim komentar `bersih` dari penonton terpilih. Jika meja kotor tersedia, koki memulai aksi membersihkan meja dan pengirim dicatat sebagai pemberi bantuan. Tanpa meja kotor, event diabaikan.

## Animasi dan visual

Sudah ada animasi aksi koki `clean` pada meja target dan perubahan meja/mangkuk setelah cleanup. Tidak ada animasi avatar khusus milik penonton yang menekan tombol.

## Dialog database

Kategori `INTERACTION_RESULT` dengan sub-intent `clean_done` sudah ada di SQLite; ucapan dilakukan setelah cleanup tercatat selesai, bukan saat tombol baru ditekan. Saat tantangan bersih aktif, dialog tantangan memakai kategori `MICRO_CHALLENGE`.

## Syarat pemicu

Simulator/sesi aktif dan terdapat meja kotor yang bisa dibersihkan. Target meja dipilih game. Hasil TTS tunduk pada V5/TTS/Director; tanpa syarat ini aksi tetap dapat berjalan tanpa suara.

## Kriteria penerimaan

1. Meja tanpa kotoran membuat event diabaikan tanpa klaim sukses.
2. Meja kotor memulai animasi koki satu kali; kredit nama tepat.
3. `clean_done` baru diucapkan setelah cleanup selesai dan melalui bank SQLite.
