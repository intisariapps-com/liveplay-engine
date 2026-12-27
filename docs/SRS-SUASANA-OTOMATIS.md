# S14 · Rancangan suasana hidup dan bersih otomatis

Status: **rancangan, belum diterapkan ke Beta 6**. Masukan pemilik pada 25 Desember 2026: hujan, malam dan aktivitas lain terasa monoton; audio terasa berisik; aksi bersih terlalu rumit untuk dioperasikan. Tujuan S14 ialah membuat warung tetap hidup dan rapi tanpa mengharuskan penonton atau host mengatur angka teknis.

## Perilaku yang ada dan masalahnya

| Bagian | Perilaku Beta 6 | Dampak yang terlihat |
|---|---|---|
| Suasana otomatis | Siklus tetap 200 detik: warung 60, angin 30, hujan 30, petir 20, malam 30, pagi 30. Pilihan dan volume disimpan. | Urutan berulang sama; hujan/malam terutama mengubah langit, lampu dan tetes hujan. Belum ada aksi karakter yang mengikuti cuaca. |
| Audio | Tiga klip: `warung`, `angin`, `hujan`; malam memakai `angin`, petir memakai `hujan` + guntur Web Audio. Volume bawaan 30% dan satu penggeser untuk semua klip; TTS punya volume terpisah. | Pilihan suara tidak membedakan malam dari angin. Petir dapat menambah puncak suara. Uji browser hanya membuktikan pemutaran, bukan kenyamanan dengar. |
| Mangkuk | `maxBowls=0` bawaan berarti tumpukan dan tumpahan mati. Saat aktif, satu meja tumpah menahan semua penempatan kursi baru. | Pengaturan harus dipahami dahulu; tumpahan di satu meja bisa menghentikan layanan seluruh warung. |
| Bersih manual | Komentar `bersih` saat ada mangkuk membersihkan meja; saat semua bersih memicu inspeksi 4,8 detik yang menahan penempatan kursi. Tombol host `Bersihkan meja` saat kosong tetap menjalankan aksi bersih 6 detik tanpa target. | Aksi sama menghasilkan akibat berbeda. Orang dapat menghentikan alur tanpa ada pekerjaan bersih. |
| Bersih otomatis | Hanya meja `spilled` yang masuk timer `autoCleanSec` (bawaan 15 detik), dan hanya saat koki idle. Mangkuk yang belum tumpah tidak pernah dibersihkan otomatis. | Disebut otomatis, tetapi masih menunggu tumpah dan dapat tertunda oleh aksi koki lain. |

Pengukuran lokal `ffmpeg volumedetect` terhadap klip yang sudah ada: puncak `warung -2,3 dBFS`, `angin -7,3 dBFS`, `hujan -1,4 dBFS`; rerata masing-masing `-22,1`, `-23,4`, `-24,6 dB`. Ini menunjukkan rentang puncak antar-klip, **bukan** pengukuran kenyamanan di OBS/LIVE Studio atau bukti bahwa puncak itu satu-satunya penyebab keluhan. Jangan memasukkan suara baru tanpa uji dengar dan izin aset.

## Pengalaman yang dituju

Penonton cukup mengetik `bakso`. Koki melayani, membersihkan meja yang perlu, dan sesekali melakukan gerak kecil saat sepi. Host cukup melihat **Suasana visual: Otomatis** dan memilih **Suara: Tenang / Mati** serta **Bersih otomatis: Aktif / Mati**; pengaturan angka lama tetap dapat dibaca untuk migrasi tetapi tidak perlu ditampilkan pada alur utama. Host tetap punya tombol **Bersihkan sekarang** untuk keadaan darurat. Perintah penonton `bersih` tetap boleh memicu pembersihan nyata, tetapi saat tak ada yang perlu dibersihkan ia diabaikan tanpa inspeksi, gerutu, atau jeda layanan.

### Aturan bersih otomatis yang diusulkan

1. Bawaan baru: tumpukan mangkuk aktif dengan batas visual yang aman; satu meja menerima mangkuk setelah pelanggan meninggalkannya. Koki memilih **meja kosong paling kotor** ketika sedang tidak melayani aksi lain. Pembersihan berjalan setelah jeda singkat yang terlihat, sebelum meja tumpah. Angka pasti ditetapkan lewat uji simulator agar animasi sempat tampak tetapi tidak menahan antrean.
2. Meja yang sedang dipakai atau sudah dipesan tidak boleh dibersihkan. Koki hanya menghapus mangkuk pada meja target saat animasi bersih selesai. Jika pesanan datang, pelanggan nyata mendapat prioritas layanan; pembersihan menunggu titik aman. Penonton tidak perlu tahu `maxBowls` atau `autoCleanSec`.
3. Meja penuh hanya menutup **meja itu**, bukan semua kursi. Pelanggan tetap bisa duduk di meja lain. Bila seluruh meja tidak tersedia, pelanggan menunggu sesuai aturan sesi yang ada; jangan menjanjikan kapasitas lebih dari 30 pemain. Setelah satu meja bersih, pelayanan lanjut otomatis.
4. Tombol host dan komentar `bersih` meminta pembersihan meja kosong paling kotor. Bila semua bersih, respons singkat “Sudah bersih” hanya di dashboard/hasil simulasi; tidak memulai animasi atau menghentikan antrean. Klik/komentar berulang saat koki bekerja tidak membuat pekerjaan ganda. Inspeksi lucu dapat menjadi animasi sepi **otomatis dan kosmetik**, tanpa memblokir kursi, setelah waktu sepi yang dibuktikan aman.
5. Jeda membekukan timer dan animasi; reset mengosongkan timer/mangkuk; perubahan pengaturan saat berjalan tidak menghapus pesanan atau skor. Aturan lama dipertahankan untuk preset yang sudah tersimpan sampai migrasi teruji. Perubahan perilaku ini membutuhkan versi dan tes baru.

### Suasana visual dan audio yang diusulkan

1. **Hujan:** variasikan intensitas tetes secara pelan, tambah genangan/refleksi sederhana dan reaksi koki menutup atau mengelap area loket. **Malam:** lampu warung hangat, gerak kecil koki dan perubahan warna bertahap; pertahankan kontras papan menu, pelanggan dan CTA. Gerak harus mengikuti jam sesi, membeku saat jeda dan berhenti saat koneksi putus. Utamakan animasi pendek yang terlihat meski tidak ada chat, tanpa NPC/score palsu.
2. **Suara tenang** menjadi pengalaman awal: volume efektif klip dibatasi dan diratakan per suasana; petir visual jarang dan guntur lebih lembut atau senyap secara bawaan. Saat TTS berbicara, suasana merendah sementara lalu pulih halus. Host tetap dapat mematikan suara satu langkah. Jangan mengubah volume TTS secara diam-diam.
3. Penggeser volume dan pilihan cuaca rinci boleh tetap di bagian lanjutan untuk operator yang memerlukannya. Label UI membedakan **suasana visual** dari **suara**; pilihan Mati harus benar-benar senyap. Pratinjau dashboard tetap tanpa audio, `/game` mandiri menjadi satu sumber audio untuk OBS/LIVE Studio.
4. Untuk tahap pertama, pakai ulang klip lokal dan seimbangkan level pemutaran; jangan menambah musik atau rekaman referensi. Uji dengar di perangkat target diperlukan karena angka dB berkas tidak menggantikan hasil mixer siaran.

## Urutan implementasi dan syarat lulus

1. **A · Keselamatan alur bersih:** tes simulator untuk satu meja kotor saat tiga meja tersedia, semua meja penuh, pelanggan nyata datang saat koki bekerja, komentar/tombol saat kosong, spam, jeda, reset dan preset lama. Implementasi lulus bila tidak ada kursi/score ganda, tidak ada penghentian seluruh antrean karena satu meja, dan host tidak perlu menekan bersih agar sesi terus berjalan.
2. **B · Audio tenang:** uji klip yang ada, level relatif, transisi, mode Mati dan TTS. Lulus bila puncak guntur tidak mengejutkan pada level bawaan dan percakapan/ucapan tetap jelas pada rekaman lokal OBS atau LIVE Studio. Angka target level ditetapkan setelah sampel perangkat, bukan dari `volumedetect` saja.
3. **C · Variasi hujan/malam:** buat prototipe visual dengan render rendah/sedang/tinggi. Lulus bila ada perubahan bermakna saat sepi tanpa menutupi HUD S13, tanpa skor buatan, dan FPS/memori tidak memburuk di PC target. U12 dan U14 diulang.
4. Setelah tiap tahap, perbarui SRS aktif, UI/UX, tes, versi dan STATUS. Jalankan tes dan build folder rilis pada Windows lokal bila membagikan kandidat. U09 60 menit dan uji audio LIVE tetap syarat penerimaan, bukan dianggap lulus dari tes lokal.

## Batas keputusan

S14 mengubah perilaku S11 dan preset bawaan, sehingga baru dapat diaktifkan sesudah tes kompatibilitas dan UAT kandidat. S13 papan menu/antrean/peringkat memakai ruang layar yang sama; prototipe S13 dan S14 harus diuji bersama sebelum mengubah kamera atau HUD permanen. S08 antrean sepuluh posisi tetap mengikuti syarat stabilisasi yang sudah tertulis.
