# Panjat Pinang — SRS Tombol Share

> **ID:** `PP-SIM-SHARE` · **Indeks:** [Peta tombol interaksi](07-tombol-interaksi-dashboard.md)

Klik mengirim event sintetis `SHARE`. Di luar mode `v1-legacy`, runtime memberi 2 poin. Pengguna yang memanjat mendapat shield 2 detik; pengguna lain masuk antrean fast-track dengan shield dan dapat mengambil tiang bila kondisi memungkinkan. Hype share diperbarui.

## Kriteria penerimaan

1. Tepat satu event SHARE dikirim dari simulator.
2. Shield/antrean diterapkan sesuai identitas dan state ronde.
3. Tidak menjanjikan perubahan ronde pada kondisi yang tidak memenuhi syarat.
