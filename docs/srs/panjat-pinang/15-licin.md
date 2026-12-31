# Panjat Pinang — SRS Tombol LICIN

> **ID:** `PP-CHAT-LICIN` · **Indeks:** [Peta tombol interaksi](07-tombol-interaksi-dashboard.md) · [Parser](02-parser-chat-angka-emote-cuaca.md)

Klik mengirim satu `COMMENT LICIN`. Dengan konfigurasi V3, bila pemanjat aktif sedang memanjat dan tidak memiliki shield, oli naik 5% dan tinggi turun 0,45 m; tinggi yang mencapai 0 memicu jatuh. Peristiwa tetap dapat mengeluarkan cue LICIN ketika tidak ada pemanjat, tetapi tidak menerapkan perubahan oli/tinggi pada kondisi tersebut.

## Kriteria penerimaan

1. Event yang dikirim adalah komentar sintetis `LICIN`.
2. Shield mencegah perubahan oli/tinggi yang ditetapkan aksi ini.
3. Jatuh hanya terjadi bila syarat runtime setelah pengurangan tinggi terpenuhi.
