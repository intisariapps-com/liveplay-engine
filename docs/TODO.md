# TODO LivePlay

Daftar ini berisi pekerjaan yang direncanakan dan belum diterapkan. Progres dan bukti tiap serah terima tetap dicatat di [`STATUS.md`](STATUS.md).

## Panjat Pinang — arena kampung 17 Agustus

- [x] Perkaya arena, tambah siklus langit/cuaca, dan hidupkan kegiatan latar.
- [x] Tambah variasi dialog, rem ucapan berulang, dan ringankan subtitle 9:16.
- [ ] UAT TikTok LIVE Studio dengan perangkat operator. Periksa keterbacaan subtitle, prioritas gift dan vote cuaca, serta kelancaran render saat sepi dan ramai.

## Jawaban chat di luar trigger Warung Bakso

Tahap pertama dibatasi pada Warung Bakso. Classifier, bank, serta jalur runtime dengan sakelar OFF bawaan tersedia. Rincian tahap ada di [rencana teruji](plans/plan-database-pusat-chat-luar-trigger.md).

- [x] Finalkan lima kategori, template bank, dan default sakelar OFF untuk Warung Bakso. Scope `_global` dan hint game lain ditunda hingga implementasi pertama teruji.
- [x] Bangun bank SQLite Warung, pacing dasar, integrasi setelah parser, dan sakelar Dashboard. Gunakan classifier bersama yang sudah dibuat.
- [x] Tambah aturan keyword aman yang dapat dikelola operator lewat API dan Dashboard.
- [ ] Uji isolasi game/sumber, trigger yang tetap berjalan, urutan prioritas TTS, migrasi database lama, dan browser simulator; sisakan UAT audio/LIVE perangkat pemilik.

### Syarat lulus

- Komentar di luar trigger hanya memperoleh jawaban aman bila fitur aktif dan slot TTS kosong; bank Warung dapat dikelola tanpa memengaruhi bank Panjat Pinang. Semua tes dan audit terkait lulus.

## Kebijakan follow dan jatah order non-follower — Warung Bakso

- [ ] Tambahkan pilihan kebijakan order di **Aturan Gameplay (tanpa reset)**:
  - **0 order bebas:** wajib follow sejak order pertama.
  - **2 order bebas:** aturan saat ini; mulai order ketiga wajib follow.
  - **Tanpa batas:** semua penonton boleh order tanpa syarat follow.
- [ ] Simpan dan terapkan perubahan kebijakan saat sesi berjalan tanpa reset; pertahankan **2 order bebas** sebagai default kompatibel.
- [ ] Pisahkan kebijakan syarat follow dari **prioritas antrean follower**; pengaturan prioritas tetap dapat diatur terpisah dan tidak otomatis berubah saat mode jatah order diganti.
- [ ] Tentukan dan uji dampak pergantian mode terhadap kuota yang sudah terpakai pada sesi berjalan; jangan menghapus riwayat order atau mengubah data pengguna secara diam-diam.
- [ ] Sinkronkan kontrak SRS Warung Bakso, konfigurasi tersimpan, UI, serta versi bila kontrak perilaku berubah.
- [ ] Tambahkan tes perilaku ketiga mode, default kompatibel, perubahan tanpa reset, dan prioritas antrean yang tetap independen.

### Syarat lulus

- Operator dapat memilih dan menyimpan ketiga mode di Gameplay tanpa reset, dan perubahan segera tersinkron ke seluruh konsumen Dashboard.
- Mode **0** menolak order non-follower pertama; mode **2** menerima dua order lalu mensyaratkan follow mulai order ketiga; mode **tanpa batas** menerima order tanpa syarat follow.
- Prioritas antrean follower tetap mengikuti pengaturan tersendiri pada semua mode.
- Tes dan SRS mencakup batas sesi, order yang ditolak, serta pergantian mode ketika sesi sedang berjalan.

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
