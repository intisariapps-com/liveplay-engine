# Panjat Pinang — SRS Tombol KAPUR

> **ID:** `PP-CHAT-KAPUR` · **Indeks:** [Peta tombol interaksi](07-tombol-interaksi-dashboard.md) · [Parser](02-parser-chat-angka-emote-cuaca.md)

Klik mengirim satu `COMMENT KAPUR`. Runtime menerima aksi bila cooldown kapur selesai, mengatur cooldown 2 detik, dan mengurangi kadar oli 4% dengan batas nilai oli runtime. Saat cooldown masih aktif, komentar diabaikan oleh aksi kapur.

## Kriteria penerimaan

1. Event berisi komentar sintetis `KAPUR`.
2. Oli tidak turun lebih dari 4 poin persentase akibat satu aksi dan tidak melewati batas clamp.
3. Cooldown mencegah pemrosesan aksi berulang sebelum 2 detik.
