# LivePlay Engine • PRD v0.2
Nama kerja. Produk pertama adalah Warung Bakso Nusantara. Acuan ide berasal dari tutorial Instagram DhT217ZyE3e yang diunggah pengguna. Rujukan itu menjelaskan alur interaksi. Aset, karakter dan kode akan dibuat sendiri atau memakai lisensi yang sesuai.

## Tujuan dan pengguna
Streamer Windows dapat menguji lalu menayangkan game vertikal dari satu komputer tanpa VPS. Penonton ikut bermain lewat komentar gratis. Pengembang dapat memasang game kedua tanpa mengubah integrasi TikTok. Satu sesi menjalankan satu game. Bahasa antarmuka awal Indonesia.

Arahan pemilik 26 Desember 2026: tujuan utama game LIVE adalah dukungan sukarela penonton melalui gift/saweran dengan pertunjukan interaktif yang menghibur. Menu gift harus menjelaskan reaksi, setiap gift valid mendapat pengakuan yang jelas, dan animasi memberi momen tontonan bersama. Permainan melalui komentar tetap gratis. [Audit dan rencana versi](GIFT-UX-AUDIT.md) menetapkan prioritas ini; implementasi saat ini masih Beta 7.

## Perjalanan pengguna dan kriteria penerimaan
|ID|Prioritas|Hasil yang dapat diuji|
|---|---|---|
|P01|Demo lokal|Operator memilih simulator, menekan mulai dan mengirim komentar. Tanpa akun TikTok, nama penonton tampil di antrean sesuai urutan masuk.|
|P02|Demo lokal|Penonton mengetik BAKSO, bakso 1 atau variasi bakso/baso sesuai SRS. Satu ID pemain hanya punya satu pesanan aktif. Perintah bersih memicu kegiatan koki tanpa poin; komentar lain diabaikan. Setelah keluar pemain bisa kembali.|
|P03|Demo lokal|Karakter muncul, berjalan, antre, memesan, menerima mangkuk, mencari kursi, makan dan keluar. Poin bertambah sekali setelah makan. Jika semua kursi penuh, karakter menunggu.|
|P04|Demo lokal|Like meningkatkan uap, follow menyalakan lampu dan gift memicu salah satu dari empat kategori efek. Like, follow, gift dan share memberi ucapan personal; event yang didukung dapat diuji di simulator dan melalui konektor LIVE. Efek sementara berakhir dan tidak menghalangi instruksi bermain.|
|P05|Demo lokal|Operator dapat menjeda, melanjutkan, mereset sesi dan menyalin URL tampilan. Tampilan 1080 × 1920 hanya memuat game, instruksi dan papan peringkat.|
|P06|Uji LIVE|Operator melihat status koneksi dan kegagalan. Setelah tersambung ulang, pengiriman ulang event yang sama tidak menggandakan hadiah dalam jendela deduplikasi.|
|P07|Uji LIVE|Operator mengatur pemetaan gift, batas antrean, cooldown, kualitas dan TTS. Teks yang diblokir tidak tampil atau dibacakan. Preset tetap ada setelah restart.|
|P08|Ekspansi|Operator mengganti game dari katalog. Game lama berhenti, statistik terpisah dan konektor tetap berfungsi.|
|P09|Target Beta 8|Penonton melihat menu gift terverifikasi → aksi, serta menu perintah gratis; data menu dan resolver sama. Gift tak dikenal mendapat apresiasi umum.|
|P10|Target Beta 8|Gift valid mendapat pengakuan dan status adegan tanpa tertimpa event lain; streak tidak dihitung ganda, antrean dibatasi dan mode ringkas dinyatakan jujur.|
|P11|Target Beta 9 / RC1|Delapan keluarga aksi gift dapat dikenali tanpa suara, termasuk saat warung sepi; Beta 9 diuji pemahamannya, RC1 memerlukan validasi Windows/LIVE Studio dan sesi 60 menit.|
|P12|Usulan pengalaman Warung Bakso|Pelanggan yang sedang duduk dapat menampilkan satu komentar singkat di dekat nama dan memilih keluar lewat komentar `keluar`. Saat kursi dibutuhkan antrean, pengingat meningkat bertahap; pelanggan yang tetap diam keluar melalui adegan komedi koki dengan batas waktu pasti. Detail mode, waktu dan tampilan ditetapkan bertahap dalam [rencana interaksi pelanggan](plans/warung-bakso-interaksi-pelanggan.md).|
|P13|Target tata teks Warung Bakso|Teks game yang tampil di atas video tetap terbaca tanpa mendominasi toko: setiap bidang teks global dibatasi selebar proyeksi kanopi toko ditambah tepat 16 piksel CSS, kalimat koki yang diucapkan cocok dengan subtitle aktif, dan label/pesan tidak terpotong atau menutup aksi utama. [Rencana audit teks](plans/warung-bakso-teks-selebar-toko.md) menetapkan cakupan dan bukti visual sebelum implementasi.|
|P14|Build Windows lokal|Pengembang menjalankan check, build, tes, E2E, dan pembuatan folder rilis di Windows lokal. Push/PR GitHub hanya menyimpan sumber; kandidat rilis berasal dari commit yang diuji lokal dan memuat manifest versi/hash. UAT perangkat tetap terpisah.|
|P15|Target interaksi S.A.N.J.U.N.G. Warung Bakso V5|Ucapan koki bervariasi, hangat, singkat, aman dari desakan gift, dan dapat disesuaikan operator. Mode V5 opt-in menambah pengarah interaksi, JOIN opsional, enam drama terjadwal, gelar sesi, duet, bank dialog, serta metrik anonim. [Plan enam fase](plans/warung-bakso-psikologi-interaksi-dan-database-komentar.md) tetap menjadi acuan; kelulusan UAT LIVE dan dampak KPI memerlukan sesi penonton nyata yang diputuskan pemilik.|
|P16|Riwayat penonton lokal untuk sapaan ulang|Saat evaluasi aktif, identitas TikFinity dan simulator disimpan terpisah di SQLite lokal bersama riwayat interaksi terbatas. Koki dapat menyapa penonton yang kembali pada mode V5. Operator dapat membuat backup, membaca dan menghapus profil lokal. Data identitas dan backup tidak masuk Git; UAT LIVE tetap diperlukan.|
|P17|Paritas simulator–LIVE|Pengembang dapat memvalidasi payload sintetis berformat TikFinity melalui mapper produksi dan dispatch game yang sama, tanpa menyambungkan atau menulis data ke sumber LIVE.|
|P18|Siklus LIVE Warung Bakso berbasis slot jam mulai|Dengan loop finite yang secara eksplisit di-arm operator, pemilik mengatur 2–12 slot jam mulai lokal, durasi LIVE dan jeda minimum agar waktu tayang mengunci jam ramai akun. Game menampilkan closing/farewell, LIVE diakhiri dan offline diverifikasi; sebelum slot berikutnya game reset/start dan tunnel/URL `/game` yang sama diverifikasi. Slot terlewat, status unknown atau kegagalan tidak memicu LIVE terlambat/ulang. Gift mapping dan pergantian game tetap ditunda sampai peta/allowlist tersedia. Popup jadwal default disarmed; UAT Practice Mode dan LIVE pemilik tetap wajib sebelum pemakaian rutin. Rincian ada di [rencana siklus LIVE dan pergantian game](plans/warung-bakso-live-cycle-dan-game-switch.md).|

## Batas rilis
Demo mencakup P01–P05. Uji LIVE tertutup membutuhkan P06–P07 serta uji pada Windows dengan LIVE Studio. Distribusi publik menunggu pemeriksaan kebijakan TikTok dan lisensi aset. P08 divalidasi dengan game kedua yang mekaniknya berbeda, misalnya balapan. Inventori, pencapaian, katalog daring dan multiuser cloud ditunda. Dukungan gift kini prioritas P09–P11; tidak mencakup pembayaran mandiri, inventori berbayar atau janji hadiah uang. Skor porsi game tidak bernilai tunai dan berbeda dari Coins/Gifts/Diamonds platform. Target versi bukan bukti implementasi atau kelulusan monetisasi.

## P19 · Usulan game Panggung Tanya

Game mandiri `panggung-tanya` menjadi tempat uji interaksi tanya jawab penonton sebelum mesin komentar dipakai oleh Warung Bakso atau Panjat Pinang. Host wanita bergaya anime 3D yang dapat dianimasikan lewat kode membacakan pertanyaan terpilih dan jawaban TTS secara berurutan. Operator tetap memiliki kendali moderasi dan mode simulator. Rancangan awal serta batas implementasi ada di [indeks SRS Panggung Tanya](srs/panggung-tanya/README.md); keberadaan rancangan dan modul karakter prosedural belum berarti game sudah dapat dimainkan.

## Arah visual dan evaluasi

Prioritas pemilik terbaru: selesaikan komposisi simetris, menu teks dan penempatan ucapan sebelum animasi gift tambahan. [Analisis UI](UI-SYMMETRY-AUDIT.md) merekomendasikan nama toko tetap, satu bidang ucapan terpusat, serta menu dan porsi dalam dua papan sejajar. Evaluasi simulator harus diikuti pembandingan dengan lapisan UI/video LIVE; belum dianggap lulus dari tes unit atau catatan perbaikan sebelumnya.

HTML V3 yang diberikan pemilik dipetakan sebagai [13 konsep gift dan kamera hibrida untuk Warung Bakso yang sama](plans/warung-v3-sequential.md), dikerjakan satu task demi satu task pada branch `refactor/kurangi-overcoding`. Ini memperinci kandidat varian visual P11, bukan game/backend kedua atau bukti katalog gift/harga LIVE. Target delapan keluarga aksi pada Beta 9 tetap berlaku sampai varian V3 lolos implementasi dan evaluasi; skor porsi dari komentar tidak boleh bertambah hanya karena gift.

Karakter pelanggan, variasi kostum, gerak antre/makan/keluar dan label nama LivePlay tetap menjadi representasi penonton. Model pelanggan sementara, sprite nama berkedip dan penambahan pelanggan otomatis pada setiap gift dalam HTML V3 tidak diperlukan; reaksi gift boleh menambah emote atau prop visual tanpa mengubah fase, kursi dan skor pelanggan.

Kamera isometrik, bentuk low-poly, warung khas Indonesia, papan nama jelas, meja di sisi antrean, instruksi di area aman. Uji keterbacaan lewat pratinjau ponsel dengan overlay LIVE aktif. Ukur waktu respons, pesanan selesai, event ditolak per alasan, FPS dan penggunaan memori. Target numerik ada di SRS.

Masukan pemilik untuk tahap sesudah Beta 6: suasana hujan/malam harus tetap menarik saat sepi, suara nyaman didengar, dan meja rapi otomatis tanpa operator mengatur ambang teknis. [Rancangan S14](SRS-SUASANA-OTOMATIS.md) menjabarkan usulan serta bukti penerimaannya. Ini belum mengubah kriteria rilis atau perilaku Beta 6.
