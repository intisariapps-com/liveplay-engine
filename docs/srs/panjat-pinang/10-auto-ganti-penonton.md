# Panjat Pinang — SRS Auto-ganti Penonton

> **ID:** `PP-SIM-IDENTITY` · **Indeks:** [Peta tombol interaksi](07-tombol-interaksi-dashboard.md)

Checkbox **Auto-ganti penonton** meneruskan nilai `autoRandom` ke pengiriman aksi simulator. Bila aktif, Dashboard meminta pergantian identitas selepas event; bila mati, aksi berikut memakai nama yang sama. Checkbox hanya mengubah perilaku rotasi UI, bukan event yang telah dikirim atau identitas penonton LIVE.

## Kondisi dan batas

Simulasi harus tersedia untuk aksi kirim. Perubahan checkbox dapat dilakukan tanpa mengirim event. Nama yang dipilih menentukan `user.id` sintetis; aksi beruntun dengan rotasi mati dianggap dari identitas sama.

## Kriteria penerimaan

1. Toggle tidak membuat event permainan.
2. Toggle aktif meneruskan opsi rotasi pada pengiriman; toggle mati mempertahankan identitas terpilih.
3. Tidak mengubah sumber event simulator menjadi TikFinity LIVE.
