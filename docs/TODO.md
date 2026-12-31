# TODO LivePlay

Daftar ini berisi pekerjaan yang direncanakan dan belum diterapkan. Progres dan bukti tiap serah terima tetap dicatat di [`STATUS.md`](STATUS.md).

## Tantangan Micro-Challenge Warung Bakso — kontrol live tanpa reset

- [ ] Tambahkan sakelar tantangan mandiri di **Aturan Gameplay (tanpa reset)** agar operator dapat mematikan tantangan tanpa mematikan dialog V5 S.A.N.J.U.N.G. atau drama.
- [ ] Tambahkan pengaturan **Jarak minimum antar pembukaan tantangan**. Usulan awal: 120 detik; jarak dapat lebih lama bila kondisi tantangan belum terpenuhi atau sesi sedang sibuk.
- [ ] Pertahankan perilaku lama secara bawaan (tantangan aktif) dan terapkan kedua pengaturan langsung saat sesi berjalan tanpa reset.
- [ ] Saat operator mematikan tantangan, batalkan tantangan aktif dan bersihkan banner/statusnya tanpa ucapan hasil palsu; ucapan V5, drama, pesanan, dan sesi tetap berjalan.
- [ ] Saat operator mengaktifkannya kembali, izinkan tantangan baru setelah jeda yang ditetapkan; jangan memulihkan tantangan yang dibatalkan.
- [ ] Sinkronkan SRS `WB-SANJUNG-CHALLENGE` dengan perilaku dan kelima jenis yang ada. SRS saat ini belum mencantumkan `challenge-weather`.
- [ ] Tambahkan tes untuk default kompatibel, perubahan saat sesi berjalan, pembatalan state aktif, batas validasi interval, serta penjadwalan start-to-start. Audit agar tidak ada tantangan baru setelah OFF.

### Catatan perilaku saat ini

- Belum ada sakelar atau interval tantangan mandiri di Dashboard. Tantangan berjalan di cabang V5; menonaktifkan V5 juga mematikan perilaku V5 lain.
- Ada 5 jenis: `challenge-joget`, `challenge-pedas`, `challenge-clean`, `challenge-weather`, dan `challenge-tap-wake`.
- Kode memakai cooldown internal bawaan 65 detik, tantangan aktif 30 detik, dan fase hasil 5 detik. Karena cooldown dihitung setelah tantangan selesai, jarak awal-ke-awal minimum aktual sekitar 100 detik, dan bisa lebih lama karena syarat kelayakan.
- Log LIVE 30 menit yang dievaluasi mencatat 14 aktivasi tantangan. Angka itu menjadi konteks evaluasi, bukan target perilaku yang dijamin.

### Syarat lulus

- Sakelar ON/OFF dan jarak minimum bisa disimpan tanpa reset serta langsung terlihat di seluruh Dashboard.
- OFF membatalkan tantangan aktif dengan bersih tanpa klaim kemenangan/kedaluwarsa palsu; fitur S.A.N.J.U.N.G. lain tetap berjalan.
- ON hanya memulai tantangan yang memenuhi syarat dan tidak melanggar jarak minimum pembukaan-ke-pembukaan.
- Tipe tantangan, interval, label, serta efek pembatalan sesuai antara kode, tes, dan SRS Warung Bakso.
