# Panjat Pinang — SRS Tombol Kirim Perintah

> **ID:** `PP-SIM-COMMAND` · **Indeks:** [Peta tombol interaksi](07-tombol-interaksi-dashboard.md) · [Parser](02-parser-chat-angka-emote-cuaca.md)

Tombol **Kirim** membaca nama dan teks kolom perintah. `resolveUnifiedCommand()` mengirim teks dikenali sebagai komentar sintetis atau nama/alias gift sebagai satu `GIFT` simulator. Komentar masuk parser runtime yang sama dengan event komentar lain.

## Kondisi dan batas

Kolom nama wajib terisi (maks. 24 karakter); perintah wajib terisi (maks. 120 karakter). Submit hanya berjalan ketika `canSimulate` benar: server game cocok, mode simulator aktif, service tersedia, status sesi `running`, dan sesi belum ditutup. Perintah tidak dikenali tidak mengirim event. Feedback berasal dari respons simulator dan tidak memastikan animasi atau suara selesai.

## Kriteria penerimaan

1. Alias komentar yang didukung dikirim sebagai `COMMENT`; gift yang cocok dikirim sekali dengan count 1.
2. Submit kosong/tidak valid tidak mengirim event.
3. Event menggunakan identitas terpilih dan `source=simulator`.
