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

## Kebijakan Follow-Gate dan Prioritas Antrean Bakso

- [ ] Tambahkan kontrol **Jatah order non-follower** ke **Aturan Gameplay (tanpa reset)** dengan tiga pilihan: `0` (wajib follow sejak order pertama), `2` (dua order diterima bebas lalu follow wajib, perilaku sekarang), dan `Tanpa batas` (tidak ada gate follow).
- [ ] Tambahkan kontrol terpisah **Prioritas follower di antrean**. Bila aktif, pertahankan urutan VIP → follower terverifikasi non-VIP → penonton lain; bila mati, pertahankan prioritas VIP dan gunakan FIFO untuk kelompok non-VIP.
- [ ] Terapkan perubahan langsung tanpa reset. Jangan menghapus atau mengurangi jumlah order yang sudah diterima dalam sesi saat kebijakan berubah; gunakan jumlah itu ketika gate aktif kembali.
- [ ] Dalam mode gate, hanya status `following` terverifikasi yang memenuhi syarat. `unknown`, status hilang, dan nilai tidak dikenal tetap ditolak; mode tanpa batas menerima order tanpa memerlukan bukti follow.
- [ ] Penolakan gate tidak menghabiskan jatah dan tetap dapat mengirim ajakan follow sesuai cooldown ucapan yang ada. Prioritas hanya mengubah pilihan order yang masih menunggu, tidak menyela layanan berjalan.
- [ ] Selaraskan PRD `P24` dan SRS order follow setelah kontrak opsi disepakati. Pertahankan isolasi game/sumber/sesi/pengguna serta aturan VIP.
- [ ] Tambahkan tes perilaku untuk ketiga mode, penggantian mode saat sesi aktif, kuota yang sudah terpakai, FIFO/prioritas toggle, VIP, status `unknown`, cooldown, dan isolasi Simulator/TikFinity.

### Syarat lulus

- Ketiga pilihan jatah bekerja sesuai angka order yang diterima, bukan percobaan yang ditolak.
- Perubahan kebijakan dan prioritas aktif tanpa reset; state Dashboard tersinkron seketika.
- Prioritas OFF tetap menghormati layanan yang sedang berjalan dan prioritas VIP; prioritas ON menempatkan follower terverifikasi sebelum non-follower dengan FIFO stabil.
- Tes, PRD, SRS, UI, SQLite, dan kontrak runtime menyepakati perlakuan `unknown` dan perubahan kebijakan selama sesi.
