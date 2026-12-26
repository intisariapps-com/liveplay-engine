# Peta integrasi prototipe Warung Bakso V3 ke LivePlay

Status: **task 0–5 selesai; task 6 berikutnya** · 26 Desember 2026 · branch kerja `refactor/kurangi-overcoding`. Bukti dan batas aktual ada di `docs/STATUS.md`.

Sumber analisis adalah HTML lampiran pemilik `Warung_Bakso_Nusantara_V3___Game_Live_TikTok_3D_Chaos___Hybrid_Camera__Three.js_.html` (SHA-256 `EBA340BE326A02A83C1EC41943CEB7F3675E91EB2157A2BC8FC089CC21F78BE0`). Berkas sumber tidak dimasukkan ke repo. Ini referensi perilaku dan visual, bukan modul yang langsung dijalankan di produk.

## Keputusan batas sistem

**Tetap gunakan `gameId=warung-bakso` dan backend yang ada.** Prototipe V3 masih warung, komentar BAKSO, penonton dan gift; mendaftarkannya sebagai game baru akan memecah preset, skor sesi dan jalur LIVE tanpa aturan permainan baru. `games/warung-bakso` memiliki aturan dan katalog; `packages/core` tetap mengurus validasi, deduplikasi, pause/reset; `packages/connectors/tikfinity` tetap mengubah format vendor; `apps/server` hanya melayani sesi, konfigurasi dan snapshot; `apps/renderer` hanya menampilkan adegan/kamera/HUD; `apps/dashboard` menyediakan tombol uji operator. Jangan menyalin state, angka penonton, skor, timer atau `triggerGift()` milik HTML ke klien sebagai sumber kebenaran.

HTML memakai Three.js r128 + Tailwind CDN, sedangkan repo memakai modul Three.js dan build lokal. Panel kontrol, ticker dan drawer di dalam panggung HTML dapat diklik oleh operator, tetapi penonton TikTok melihat video, bukan tombol di overlay. Karena itu panel uji masuk Dashboard; overlay hanya menjelaskan aksi gift yang benar-benar tersedia melalui menu TikTok. Angka Coin, ID gift, dan klaim psikologi di HTML adalah data prototipe, **bukan katalog/harga LIVE terverifikasi**. `autoLive` yang mengirim gift otomatis hanya boleh hidup di simulator, bukan sesi LIVE.

Kontrak yang akan dirancang pada langkah pertama harus menghubungkan **ID gift persis → label menu → aksi/varian → pengakuan → beat visual** dari satu data game. Jangan mengubah `LiveEvent` atau snapshot v1 tanpa tes kompatibilitas, pembaruan SRS dan versi. Skor porsi tetap berasal dari pesanan selesai; gift tidak menambah porsi, mangkuk atau pelanggan secara otomatis seperti dalam HTML. Jika kelak ada statistik dukungan, namanya, sumber dan satuannya harus terpisah dari porsi dan dari nilai Coin.

## Karakter penonton: pertahankan milik game saat ini

**Ya, karakter dan animasi pelanggan LivePlay tetap dipakai.** `apps/renderer/art.ts` membuat `actorRig` dengan lima variasi kostum dan rig NPC. `apps/renderer/index.ts` mengikatnya berdasarkan ID pelanggan dari snapshot `games/warung-bakso/play.ts`, lalu menjalankan gerak jalan, antre, menerima mangkuk, makan, emote dan keluar. Label nama DOM mengikuti karakter, dan peringkat memberi badge. Ini sudah terhubung ke kursi, pesanan, jeda/reset dan skor server.

Sebaliknya, `spawnCustomer()` HTML membuat tubuh silinder/kepala bola acak, memotong jumlah di empat, dan menghapus karakter setelah ±8,5 detik tanpa fase pesanan. HTML juga memunculkan pelanggan serta mangkuk baru pada setiap gift, mengubah skor/penonton di browser, dan membuat dua tekstur sprite nama yang berkedip untuk setiap tokoh. Memindahkan mekanisme itu akan menciptakan pelanggan palsu, memutus sinkronisasi server dan menumpuk label di layar 270 px.

| Pertahankan/adaptasi | Tidak dipindahkan dari HTML | Alasan dan aturan implementasi |
|---|---|---|
| `actorRig`, lima kostum, NPC dan animasi fase pelanggan yang ada | Model silinder/bola acak, `spawnCustomer()` HTML, batas empat tokoh dan umur 8,5 detik | Satu ID pelanggan tetap satu karakter dari snapshot sampai fase keluar; gift tidak membuat atau menghapus pelanggan. |
| Emote/gerak kecil pelanggan sebagai aksen saat gift | Timer/posisi pelanggan independen, pelanggan melayang bebas saat Anti-Gravitasi | Reaksi visual boleh menumpang pada rig yang sudah ada dan pulih; posisi antre, kursi, mangkuk dan fase dari backend tidak berubah. Jika adegan menuntut gerak besar, gunakan prop terpisah. |
| Label DOM dan badge peringkat yang ada | Sprite nama berkedip dua tekstur per karakter, hologram nama raksasa permanen | Nama tetap terbaca dan mengikuti posisi aktor; pengakuan gift memakai slot pesan terpusat/antrean, bukan label tambahan yang menutup wajah/HUD. |
| Koki LivePlay sebagai pusat reaksi ketika warung sepi | Koki dan seluruh warung dibangun ulang dari HTML | Aksi gift tidak bergantung pada hadirnya pelanggan; tambah pose/prop pada sistem `chef.ts`/renderer saat langkah terkait. |

Bagian HTML lain yang **tidak diperlukan** untuk port ini: skor awal Budi/Sari/Rian dan angka penonton contoh; `fever` pengali poin porsi; `autoLive` yang mengirim gift otomatis; tombol ticker/drawer/gear/BAKSO yang seolah bisa diklik penonton pada video; orbit kamera manual untuk penonton; sintesis audio demo, CDN Tailwind/Three r128, serta duplikasi scene warung/cuaca yang sudah dimiliki repo. Ambil hanya ide visual yang cocok, lalu uji pada renderer modular dan simulator. `Corgi Pencuri` adalah prop/karakter acara tambahan, **bukan pengganti karakter pelanggan**.

## Peta 13 konsep ke kemampuan aktual

`Ada sebagian` berarti hanya bahan visual/aturan lama yang dapat dipakai ulang, **belum aksi V3 yang dijanjikan**. Semua nama/ID tetap simulator sampai diverifikasi untuk akun LIVE target.

| Konsep HTML | Keadaan repo saat ini | Target adaptasi dan langkah |
|---|---|---|
| Petir | Cuaca hujan/petir ada melalui suasana; gift tidak memilihnya | Badai singkat, kilat terbatas, koki kaget; 6 |
| Salju | Belum ada salju | Salju terbatas dan reaksi menggigil; 6 |
| Jari Hati | Malam/lampion ada, hati tidak | Malam hangat, hati/kunang-kunang dan salam; 6 |
| Donat Topan | Gerak angin ada, topan/donat tidak | Topan properti aman, pulih tanpa meninggalkan objek; 6 |
| Cabai Mercon | Varian pesanan pedas ada; gift/reaksi muka pedas tidak | Reaksi koki pedas tanpa mengubah pesanan; 7 |
| Bakso Jumbo | Varian pesanan jumbo ada; bakso raksasa jatuh tidak | Prop besar jatuh/pecah visual tanpa menambah porsi; 7 |
| Anti-Gravitasi | Belum ada | Properti melayang sementara, posisi kembali; 7 |
| Corgi Pencuri | Kucing panggung ada; corgi/aksi mencuri tidak | Karakter kecil melintas tanpa menyentuh state pelanggan; 7 |
| Rose | Kategori kelopak `flower` ada | Bunga/properti dan pose terima koki yang jelas; 4 |
| Coffee | Kategori partikel `coffee` ada | Cangkir dan reaksi koki, bukan hanya partikel; 4 |
| Sutradara 360° | Kamera ortografik tetap; belum ada kendali gift | Kamera acara 360° yang menjaga HUD dan kembali aman; 5 dan 8 |
| Money Gun | Konfeti `party` generik ada, uang/mahkota tidak | Sorot dan prop/mahkota simbolik tanpa klaim nilai uang; 8 |
| Galaxy | Konfeti `party` generik ada; galaksi/planet/salto tidak | Latar galaksi, prop dan klimaks koki yang terbaca; 8 |

Gift lain/tidak dikenal tetap mendapat apresiasi umum yang jujur. Delapan keluarga aksi dalam `docs/GIFT-UX-AUDIT.md` tetap kerangka koreografi; tabel ini menambah **13 varian konsep V3**, bukan bukti 13 gift TikTok tersedia atau 13 harga benar. Varian yang belum dibuat tidak boleh diiklankan dengan efek V3. Doughnut dalam simulator lama tetap perlu dipertahankan/migrasikan meskipun tidak muncul sebagai entri tersendiri di HTML.

## Task tunggal, satu demi satu

Tidak ada subagen atau kerja paralel. Selesaikan tes, review, commit dan push **hanya** ke `refactor/kurangi-overcoding` pada setiap task sebelum memulai task berikutnya. Jangan merge ke `main` secara otomatis. Setiap task memperbarui STATUS; perubahan kontrak juga SRS/versi/tes. Jalankan simulator dulu; LIVE hanya setelah bukti lokal dan katalog akun tersedia. Tidak membuat ZIP/paket portabel untuk serah terima.

| Urutan | Target | Batas kerja dan berkas utama | Syarat lulus sebelum lanjut |
|---|---|---|---|
| **0. Baseline & kontrak** | Rencana ini | Bandingkan HTML, PRD/SRS, `games/registry.ts`, `play.ts`, karakter, HUD dan tes. Tetapkan `warung-bakso`, daftar 13 konsep serta fitur yang ditolak/ditunda. | Peta tertulis, karakter pelanggan LivePlay dipertahankan, tidak ada kode HTML/media referensi dalam Git, branch benar dan bersih. |
| **1. Katalog dan resolver** | Beta 8, P09 | `games/warung-bakso/gifts.ts`, preset, simulator, tes. ID persis dan alias terkendali; satu data menghasilkan menu serta aksi. Migrasikan token lama dan fallback gift tak dikenal. | Tes RED→GREEN untuk semua entri simulator, false match substring, filter operator dan unknown. Mode LIVE hanya menampilkan entri yang ID/nama/harganya terverifikasi; tanpa data akun, status LIVE belum lulus. |
| **2. Penerimaan dan antrean adegan** | Beta 8, P10 | `play.ts` + snapshot opsional; core deduplikasi tetap. Pisahkan pemberitahuan gift diterima dari adegan yang sedang tampil. Batasi burst, expiry dan status ringkas. | Dua pengirim/dua gift identik, streak final/duplikat, follow/like, pause/reset/reconnect diuji; pengakuan tidak hilang dan efek berikutnya tidak memendekkan adegan aktif. |
| **3. Menu & panel uji** | Beta 8, P09–P10 | `hud.ts`, `style.css`, `apps/dashboard` dan tes browser. Gunakan dua kartu simetris Beta 7.1; jika katalog >3, halaman menu hanya berganti saat idle. Tombol uji 13 konsep di Dashboard, bukan overlay. | Pada 270×480 dan 1080×1920: nama warung/CTA/ucapan tetap terbaca, tidak ada tombol palsu atau harga yang belum diverifikasi, tiap tombol simulator memicu resolver yang sama. |
| **4. Rose, Coffee, fallback** | Beta 8 → Beta 9, P11 | `gifts3d.ts`, `chef.ts` dan kontrak beat dari game. Tambahkan prop/pose ringkas pada dua efek yang sudah ada; fallback umum untuk unknown. Karakter pelanggan tetap memakai rig dan fase lama. | Tiga aksi dapat dibedakan tanpa suara saat sepi; tidak menambah skor/pelanggan/mangkuk; pause/reset/dispose melepas semua objek. |
| **5. Kamera hibrida aman** | Beta 9, P05/P11 | Modul kamera renderer terpisah dari aturan game. Pertahankan sudut siaran 9:16 sebagai default, beri override acara terbatas dan pulihkan setelah selesai; drag/manual hanya di pratinjau operator bila diperlukan. | Seluruh empat meja, papan, tokoh dan HUD tetap dalam frame pada 270/1080 px; event beruntun, jeda/reset dan kualitas rendah tidak membuat lompatan atau kamera terjebak. Uji sensitivitas gerak/shake. |
| **6. Empat cuaca** | Beta 9, P11 | Petir, Salju, Jari Hati, Donat Topan dalam modul visual kecil; gunakan `weather.ts` dan reaksi koki, bukan empat sistem cuaca baru. | Keempatnya berbeda jelas tanpa teks/suara; efek berakhir dan cuaca sebelumnya pulih; objek/partikel dibatasi dan `dispose` diuji. |
| **7. Empat komedi** | Beta 9, P11 | Cabai Mercon, Bakso Jumbo, Anti-Gravitasi, Corgi Pencuri sebagai adegan visual. Anti-Gravitasi mengangkat prop, bukan mengubah posisi/fase pelanggan; corgi adalah tokoh acara tambahan. | Empat adegan jelas saat warung kosong/ramai; karakter pelanggan tetap di antrean/kursi yang benar, properti kembali ke posisi, FPS/memori dan cleanup lulus. |
| **8. Tiga premium** | Beta 9, P11 | Sutradara 360°, Money Gun, Galaxy. Hubungkan ke kamera langkah 5 dan orkestrasi langkah 2; jaga TTS satu pemilik. | Tiga adegan berbeda, durasi terbatas, nama pengirim dan status tampil benar, kamera/cuaca/audio pulih, tidak ada kilatan berlebihan atau suara ganda. |
| **9. Integrasi dan UAT** | RC1, P06–P07/P09–P11 | Uji 13 konsep simulator, katalog LIVE terverifikasi, beban, OBS/LIVE Studio, video asli dan ponsel. Perbarui PRD/SRS/STATUS sesuai kemampuan terbukti. | CI SHA sama lulus; tes lokal, sesi 60 menit dan evaluasi pemilik pada overlay LIVE lulus. Jika bukti akun/video belum tersedia, laporkan kandidat dan batasnya, jangan beri label rilis LIVE lulus. |

Langkah berikutnya adalah **task 6**, empat aksi cuaca (Petir, Salju, Jari Hati, Donat Topan) dalam modul visual kecil yang memanfaatkan `weather.ts` dan reaksi koki serta pulih bersih saat selesai/reset/dispose. Katalog LIVE tetap terbatas sampai data gift akun target dapat diperiksa; jangan menebak harga/ID dari HTML. Evaluasi visual pemilik Beta 7.1 tetap diperlukan pada video LIVE asli.
