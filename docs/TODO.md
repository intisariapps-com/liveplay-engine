# TODO LivePlay

Daftar ini berisi pekerjaan yang direncanakan dan belum diterapkan. Progres dan bukti tiap serah terima tetap dicatat di [`STATUS.md`](STATUS.md).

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

## VIP dari enam gift berurutan — Warung Bakso

- [ ] Perluas akses VIP agar semua gift Mawar, Parfum, Donat, Corgi, Galaxy T5, dan TikTok Universe T6 memberi atau menambah akses bagi pengirim yang tervalidasi.
- [ ] Gunakan karakter layanan VIP yang sama untuk adegan gift dan meja; hindari duplikasi dengan guest presentasi sementara. VIP bergerak ke kursi kosong lewat jalur prioritas, tanpa teleportasi atau mengusir pelanggan.
- [ ] Tetapkan konversi koin → durasi dan batas saldo sebelum implementasi. Jadwal awal yang diusulkan, masih menunggu keputusan kontrak: T1 30 dtk, T2 60 dtk, T3 90 dtk, T4 180 dtk, T5 300 dtk, T6 600 dtk per unit; batas akumulasi 1.800 dtk.
- [ ] Pertahankan timer yang berhenti ketika antre atau sesi dijeda, adegan/receipt/statistik satu kali, batas order follow, serta kebijakan VIP FIFO saat kursi penuh.
- [ ] Petakan ulang hitung mundur di atas kepala karakter menjadi badge VIP `MM:SS` yang rapi, tersinkron dengan saldo authoritative, aman untuk nama panjang/multi-VIP, dan lolos uji overlap safe-zone 9:16.
- [ ] Sinkronkan PRD P19, SRS 07 dan enam SRS gift bila diperlukan; tambah tes tier, count, cap, deduplikasi, reuse karakter, antrean, timer, dan output event.

**Rencana:** [`plan-vip-enam-gift-warung-bakso.md`](plans/plan-vip-enam-gift-warung-bakso.md). **Lulus bila:** enam gift memiliki akses terukur dari nilai katalog, satu karakter VIP yang bergerak menuju kursi prioritas, tidak menggusur pelanggan, seluruh gate simulator lulus, dan UAT LIVE dicatat terpisah.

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
