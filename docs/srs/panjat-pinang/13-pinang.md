# Panjat Pinang — SRS Tombol PINANG

> **ID:** `PP-CHAT-PINANG` · **Indeks:** [Peta tombol interaksi](07-tombol-interaksi-dashboard.md) · [Parser](02-parser-chat-angka-emote-cuaca.md)

Klik mengirim satu `COMMENT` berisi `PINANG` atas nama identitas simulator. Parser menjalankan aksi daftar antrean reguler: konfigurasi V3 memberi 6 energi dan 1 poin pada event yang diterima; antrean dapat menolak atau menahan pengguna sesuai kapasitas dan kondisi ronde.

## Batas dan visual

Tombol hanya aktif pada simulator yang dapat mengirim. Animasi pemanjat/antrean muncul hanya bila runtime menerima event dan penugasan dapat terjadi. Ucapan mengikuti pemicu game yang tersedia; tidak dijamin satu TTS per klik.

## Kriteria penerimaan

1. Tepat satu komentar sintetis `PINANG` dikirim.
2. Hasil antrean mengikuti kapasitas/prioritas runtime, bukan dijanjikan selalu langsung memanjat.
3. Mode LIVE tidak menerima event dari tombol simulator.
