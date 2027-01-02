# Panjat Pinang — SRS Tombol NAIK

> **ID:** `PP-CHAT-NAIK` · **Indeks:** [Peta tombol interaksi](07-tombol-interaksi-dashboard.md) · [Parser](02-parser-chat-angka-emote-cuaca.md)

Klik mengirim satu `COMMENT NAIK`. Konfigurasi V3 memberi dorongan dasar 0,65 m pada pemanjat sesuai state ronde; bonus pengali dapat berlaku menurut kondisi boost aktif. Aksi juga dapat berkontribusi pada penyelamatan cliffhanger/Hype sesuai runtime.

## Batas dan visual

Event diterima tidak menjamin tinggi berubah: dampak bergantung apakah ada pemanjat dan state ronde. Animasi/dampak visual muncul dari state hasil game; dialog database bersifat kondisional.

## Kriteria penerimaan

1. Event sintetis berisi komentar tepat `NAIK`.
2. Pada ronde tanpa pemanjat, tidak mengarang kenaikan tinggi.
3. Jalur parser dan efek sesuai tes gameplay/helper Panjat.
