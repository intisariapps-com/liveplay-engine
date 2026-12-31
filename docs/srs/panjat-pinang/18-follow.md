# Panjat Pinang — SRS Tombol Follow

> **ID:** `PP-SIM-FOLLOW` · **Indeks:** [Peta tombol interaksi](07-tombol-interaksi-dashboard.md)

Klik mengirim event sintetis `FOLLOW` untuk identitas terpilih. Pada mode selain `v1-legacy`, runtime memberi 2 poin. Bila pengguna adalah pemanjat aktif, bonus stamina 15% ditambahkan dengan batas runtime; selain itu ia dimasukkan ke antrean fast-track reguler dengan bonus stamina dan dapat mengambil tiang bila kondisi mengizinkan. Hype follow juga diperbarui.

## Kriteria penerimaan

1. Satu klik mengirim satu event FOLLOW simulator.
2. Efek mengikuti apakah pengguna sedang menjadi pemanjat; tidak menjanjikan langsung mendapat giliran.
3. Mode `v1-legacy` mengikuti perilaku abaikan runtime.
