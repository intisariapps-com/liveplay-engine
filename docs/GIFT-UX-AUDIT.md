# Audit gift, animasi dan arah rilis LivePlay

Tanggal: 26 Desember 2026. Baseline kode: `936ef0005495ecf0ed8cb2d6934567cfb347916d`, versi `0.9.0-beta.7`, branch `refactor/kurangi-overcoding`. Laporan ini menetapkan arah produk dan rencana kerja, bukan menyatakan implementasi baru selesai.

## Keputusan utama

**Prioritas terbaru:** [analisis komposisi dan teks ucapan](UI-SYMMETRY-AUDIT.md) mendahulukan desain layout/HUD (bagian desain paket 3) sebelum fitur gift lain. Rekomendasi menu teks tetap berdampingan dengan Porsi Terbanyak menggantikan usulan strip menu berotasi di bagian 6 laporan ini. Bagian 6 dipertahankan sebagai rancangan awal, bukan keputusan layout terbaru. Integrasi data menu tetap bergantung pada paket 1; target versi dan 10 paket kerja tidak berubah.

Tujuan LivePlay adalah membantu streamer memperoleh dukungan sukarela melalui gift dengan pertunjukan interaktif yang menghibur. Komentar gratis membawa penonton masuk ke permainan; gift memberi momen apresiasi yang jelas dan bisa dipahami penonton lain. Menu, respons gift, dan adegan hiburan harus menjadi prioritas sebelum penambahan suasana atau subsistem lain.

**Target wajib: menu gift dan respons yang dapat diandalkan pada `0.9.0-beta.8`; delapan aksi visual pada `0.9.0-beta.9`; kandidat siaran terintegrasi pada `0.9.0-rc.1`.** Ada **10 paket perubahan**, dibagi 4 + 4 + 2. Ini hitungan lingkup kerja, bukan janji jumlah commit atau estimasi hari. Versi sumber saat audit tetap Beta 7.

Masalah utama sekarang bukan ketiadaan efek sama sekali. Produk belum menghubungkan empat hal secara konsisten: **pilihan gift → aksi yang dijanjikan → pengakuan pengirim → tontonan yang menyenangkan**. Tidak ada bukti bahwa menambah efek otomatis menaikkan pendapatan; hasil bisnis harus diukur setelah pengalaman dasarnya berfungsi.

## 1. Metode dan batas bukti

- Membaca alur adapter TikFinity → core → game → snapshot → renderer/HUD, simulator, preset dan tes terkait.
- Menjalankan build dan 37 tes terarah, serta probe sintetis untuk tabrakan event, durasi dan pencocokan ID.
- Menjalankan Chromium simulator 540 × 960, mengirim Rose, Coffee, Galaxy dan Doughnut satu per satu, memeriksa tangkapan layar dan teks spotlight; tidak ditemukan `pageerror`.
- Screenshot lokal berada di `recordings/gift-audit/{Rose,Coffee,Galaxy,Doughnut}.png`, diabaikan Git. Tidak memakai data penonton nyata.
- Audit visual ini menggunakan satu frame per efek sekitar 700 ms setelah pengiriman, disertai pembacaan rumus animasi. Belum merupakan evaluasi video penuh, tes suara, uji layar ponsel dengan overlay TikTok, atau UAT LIVE.
- Riset internet memakai dokumentasi TikTok/TikFinity, prinsip UX NN/g, dan penelitian primer. Katalog gift akun Indonesia, harga Coin, seluruh ID resmi, dan kelayakan monetisasi akun belum diverifikasi.

## 2. Kemampuan aktual dan kesenjangan

| Area | Perilaku kode sekarang | Dampak untuk tujuan saweran |
|---|---|---|
| Menu penonton | `apps/renderer/hud.ts:131` merotasi petunjuk BAKSO, PEDAS/JUMBO dan KELUAR; `:184` membuat papan antrean dan porsi. Tidak membuat katalog gift → aksi | Pengunjung baru tidak dapat memilih reaksi dari layar |
| Menu makanan | Reguler, pedas dan jumbo tersedia lewat parser dan petunjuk; belum berupa daftar menu tetap | Pernyataan “tidak ada menu” tepat untuk menu gift; makanan sudah punya perintah, tetapi penemuannya lemah |
| Pemetaan | `games/warung-bakso/gifts.ts:5` memakai substring nama/ID, dengan prioritas flower → coffee → party → rain | Tidak memiliki katalog persis, harga, status verifikasi, atau aksi unik per gift |
| Pengaturan | `preset.ts:3` menyimpan satu `giftId`; `play.ts:328` mengabaikan ID lain bila filter diisi | Ini filter satu gift, bukan editor pemetaan sebagaimana dapat disimpulkan dari PRD lama |
| Respons gift | `play.ts:329` mengisi satu timer kategori dan satu `thanks`, tanpa antrean presentasi | Dua gift dapat berbagi efek; pengirim pertama dapat kehilangan sorotan |
| Durasi | `min(10000, 2000 + 500 × count)`; 1 gift = 2,5 detik, 16+ = 10 detik | Kuantitas hanya memperpanjang timer; tidak menambah alur atau intensitas yang bermakna |
| Durasi tertimpa | Probe Galaxy ×16 lalu Galaxy ×1: timer berubah **10000 → 2500 ms** tanpa tick | Gift berikutnya justru memendekkan efek yang sedang berlangsung |
| Pengakuan | `thanks` hidup 3,5 detik, ditimpa gift/follow/share berikutnya; like dapat menimpa ketika cooldown mengizinkan | Identitas pengirim tidak punya jatah tampil yang terjamin |
| Prioritas HUD | `hud.ts:148` memprioritaskan pesta like, meja tumpah, inspeksi, dan reminder sebelum gift | Gift dapat tidak mendapat spotlight selama masa hidup ucapan |
| Streak | `packages/connectors/tikfinity/index.ts:40` hanya meneruskan akhir streak; core menghitung sekali | Proteksi duplikasi baik; pengirim belum mendapat feedback saat combo masih berjalan |
| Nilai gift | Adapter meneruskan ID/nama/count/streak; tidak meneruskan nilai Coin | Tidak bisa mengklaim sistem sudah membedakan gift berdasarkan harga |
| Ranking | `hud.ts:37` menampilkan porsi, bukan dukungan gift | Kompetisi makan tidak menjelaskan apresiasi gift; jangan melabelinya sebagai top gifter |
| Batas sumber | Adapter mendukung chat/like/follow/gift; SHARE hanya simulator | Jangan menjanjikan aksi SHARE LIVE sebelum adapter dan bukti uji tersedia |

### Apa yang benar-benar terlihat

| Kategori | Implementasi visual | Penilaian dari screenshot dan kode |
|---|---|---|
| `flower` | 28 bidang merah lima sisi jatuh dan berputar, `gifts3d.ts:7` | Terbaca sebagai kelopak/confetti; belum ada bunga yang diterima koki atau pose khusus |
| `coffee` | 22 bentuk cokelat mengorbit sambil naik, `gifts3d.ts:12` | Sulit dikenali sebagai kopi tanpa teks; tidak terlihat cangkir atau aksi minum |
| `party` | 36 kotak kuning memancar dan jatuh, `gifts3d.ts:17` | Galaxy, Lion, Car dan lainnya terlihat sebagai pesta yang sama |
| `rain` | 34 bola bakso jatuh, `index.ts:138` dan `:329` | Lebih konkret, tetapi Doughnut tidak menampilkan donat; nama dan tontonan berbeda |
| Reaksi bersama | `effects.cheer` 2,5 detik; pelanggan melompat dan kucing memantul (`index.ts:349`, `stage-life.ts:220`) | Gerak tambahan sudah ada. Tidak berarti koki memiliki koreografi khusus untuk setiap gift |

Saat warung sepi, reaksi pelanggan tidak terlihat karena tidak ada pelanggan. Tokoh koki harus menjadi pusat reaksi yang selalu tersedia. Screenshot memperlihatkan papan antrean kosong dan peringkat kosong tetap mengambil ruang besar, sementara menu gift belum ada. Spotlight terbaca pada ukuran audit, tetapi ukuran 270 × 480 dan lapisan aplikasi belum diluluskan.

### Temuan prioritas

1. **P1 — Respons dapat tertimpa:** pisahkan status penerimaan gift dari antrean adegan. Gift berikutnya tidak boleh menghapus kredit pengirim sebelumnya. Pertahankan deduplikasi core.
2. **P1 — Tidak ada menu gift publik:** tampilkan nama gift yang terverifikasi, ilustrasi aksi, dan label aksi; menu harus berasal dari data yang sama dengan dispatcher.
3. **P1 — Salah klasifikasi substring:** probe ID sintetis `156550` menjadi `flower` karena mengandung `5655`; `Heart Car` menjadi flower karena prioritas `heart`. Ganti ID dengan pencocokan persis. Alias nama hanya fallback persis yang diuji.
4. **P2 — Efek tidak membedakan makna gift:** pertahankan partikel sebagai aksen, tambahkan aksi koki/properti dengan awal dan akhir yang jelas.
5. **P2 — Konflik prioritas:** pesan meja tetap perlu ada, tetapi tidak boleh merebut slot pengakuan gift. Pesta 500 like saat ini bahkan memberi `party` 15 detik, lebih panjang dari maksimum gift 10 detik; durasi saja bukan pembeda hadiah.
6. **P2 — Dokumen tidak sinkron:** PRD sebelumnya menunda monetisasi; SRS menyebut menu satu item walau parser memiliki varian; UI-UX mencampur koordinat lama dan baru. Rencana di bawah menggantikan prioritas produk, bukan menyatakan seluruh selisih tersebut sudah diperbaiki.

## 3. Data internet dan psikologi penonton

### Yang didukung sumber

TikTok menjelaskan Gifts sebagai cara berinteraksi dan mengapresiasi konten melalui Coins. Jumlah Coin ditampilkan sebelum penggunaan; aturan Virtual Items membedakan Coins, Gifts dan Diamonds. Karena itu menu LivePlay tidak boleh menyamakan Coin dengan pendapatan bersih streamer atau mengarang konversi rupiah. Lihat [Gifts and Coins](https://support.tiktok.com/en/live-gifts-wallet/gifts/gifts?lang=id) dan [Virtual Items Policy, diperbarui 22 Januari 2026](https://t.tiktok.com/legal/page/row/virtual-items/en).

Penelitian Zhang dan Liu (PLOS ONE, 2024) menemukan hubungan antara daya tarik, keahlian, interaksi parasosial dan niat memberi gift dalam survei penonton di China. Ini mendukung pengujian apresiasi personal dan karakter yang responsif, **bukan bukti kausal kenaikan saweran pada game otomatis Indonesia**. Artikel memiliki perbedaan jumlah responden antara abstrak dan bagian sampel; laporan ini tidak menjadikannya dasar proyeksi pendapatan. [Penelitian primer](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0296908).

NN/g menekankan feedback yang cepat dan status yang terlihat agar pengguna memahami akibat tindakannya. Penerapannya di sini: tampilkan bahwa gift diterima walaupun adegan belum mulai, kemudian bedakan status menunggu dan sedang tampil. Ini adaptasi prinsip UX, bukan hasil eksperimen pada LivePlay. [Visibility of System Status](https://www.nngroup.com/articles/visibility-system-status/).

TikFinity mendokumentasikan pengaitan event dengan action/overlay, termasuk gambar atau animasi. Itu membuktikan pola integrasi tersedia di ekosistem; tidak membuktikan pemetaan atau kelayakan akun LivePlay sudah lulus. [Dokumentasi Interactive Overlays](https://tikfinity.zerody.one/tiktok/obsoverlays).

### Hipotesis desain yang harus diuji

| Kebutuhan penonton | Implementasi yang disarankan | Ukuran keberhasilan |
|---|---|---|
| “Saya paham cara ikut” | Pisahkan menu MAIN GRATIS dan REAKSI GIFT, label aksi konkret | Minimal 4 dari 5 peserta baru dapat menjelaskan satu perintah gratis dan dua reaksi gift setelah melihat 10 detik |
| “Kiriman saya diterima” | Nama + gift + jumlah muncul cepat; status menunggu saat ramai | P95 pengakuan lokal ≤500 ms sejak event valid diterima server, di luar latensi TikTok |
| “Saya membuat sesuatu terjadi” | Adegan koki menanggapi properti gift, bukan partikel acak saja | Minimal 4 dari 5 peserta dapat mencocokkan ≥6 dari 8 aksi setelah demo tanpa suara |
| “Orang lain ikut menikmati” | Klimaks terlihat di tengah panggung, tokoh lain ikut bereaksi ringan | Pengamat dapat menceritakan aksi utama; tidak perlu menjadi pengirim untuk menikmati |
| “Saya dihargai” | Pengirim disebut satu kali per adegan/kelompok, nama termoderasi | Pengakuan tidak hilang saat gift beruntun atau alert meja |
| “Saya bebas memilih” | Perintah gratis tetap aktif; gift sukarela, tidak merusak pesanan | Pemain tanpa gift tetap bisa menyelesaikan permainan |

Angka di atas adalah **target penerimaan usulan**, bukan benchmark ilmiah. Humor berasal dari kejutan gerak yang hasilnya jelas—misalnya koki kaget melihat donat raksasa lalu berhasil menangkapnya. Jangan menjadikan tekanan sosial, rasa bersalah, janji kemenangan, hadiah acak berbayar, atau hubungan personal palsu sebagai mekanik.

Catatan khusus model monetisasi: kebijakan Virtual Items membatasi penggunaan untuk barang/jasa pihak ketiga. Efek di game eksternal tidak otomatis mendapat izin hanya karena TikFinity mendukungnya. Sebelum klaim rilis monetisasi, tinjau ketentuan akun/region dan model interaksi ini; desain sebagai apresiasi hiburan, tanpa janji membeli barang, uang, atau keuntungan permainan. Nama menu bukan jalan pintas mengatasi kebijakan. Tidak ada jaminan lolos moderasi platform.

## 4. Inventaris seluruh pemetaan gift yang ada

Ini daftar **lengkap seluruh token yang dikenali kode saat audit**, bukan katalog lengkap gift TikTok. Nama di bawah mencakup kata umum dan alias buatan pengembang. ID numerik adalah konstanta dalam repo; keberlakuannya pada akun target belum diverifikasi.

| Token nama/ID saat ini | Aksi sekarang | Tujuan pemetaan baru |
|---|---|---|
| `rose`, `mawar`, `flower`, `5655` | flower | A1 Salam Bunga |
| `heart`, `love` | flower | A1 Salam Bunga, varian hati bila gift persis sudah diverifikasi |
| `coffee`, `kopi` | coffee | A2 Ngopi Koki |
| `tea`, `teh` | coffee | A2 varian teh |
| `ice cream` | coffee | A2 varian dingin, hanya setelah prop jelas; bila belum, A8 |
| `galaxy`, `universe` | party | A5 Langit Galaksi |
| `lion`, `unicorn`, `swan` | party | A6 Tamu Istimewa, varian maskot sesuai gift |
| `car` | party | A7 Gerobak Parade |
| `fireworks` | party | A4 Pesta Warung |
| `5269`, `5879`, `6064` | party | Verifikasi nama untuk setiap ID; jangan menganggap ketiganya Galaxy |
| `doughnut` (preset simulator), semua nama/ID lain, atau tanpa nama | rain | Doughnut terverifikasi → A3; selain itu A8 |

**Cakupan semua gift:** setiap event valid harus mendapat respons umum A8 bila tidak memiliki entri terverifikasi. Tidak perlu membuat ratusan animasi. Menu hanya mengiklankan gift yang identitas dan aksinya telah diuji. Gift tidak dikenal tidak boleh diam-diam dianggap mahal atau diarahkan lewat substring.

### Verifikasi katalog sebelum menu LIVE

Sumber kebenaran katalog adalah daftar yang benar-benar tersedia pada akun LIVE target, disandingkan dengan ID/nama dari adapter. Riset kali ini tidak menemukan daftar resmi lengkap yang dapat memastikan semua nama, ID dan harga akun tersebut. Jangan mengimpor daftar blog sebagai kontrak.

Catat per gift: `giftId`, nama tampilan, alias persis bila perlu, Coin opsional, tanggal/region verifikasi, `actionId`, status aktif, dan ilustrasi berlisensi/ilustrasi aksi milik sendiri. Data katalog tidak perlu memuat identitas pengirim. Harga yang belum terverifikasi tidak ditampilkan; jangan menebak bahwa Rose selalu 1 Coin atau nilai tertentu selalu berarti aksi premium. Tiga konstanta numerik party wajib diuji satu per satu.

Untuk demo gunakan katalog berlabel SIMULATOR. Untuk LIVE gunakan hanya entri yang diverifikasi. Semua event lain tetap mendapat apresiasi umum. Menu lengkap operator memuat seluruh entri aktif; overlay menampilkan pilihan utama dan pergantian halaman untuk sisanya.

## 5. Delapan aksi target Beta 9

Durasi berikut adalah rancangan awal untuk satu gift final, sudah termasuk penutup. Seluruh adegan memiliki pengakuan nama, label aksi, dan kembali ke pose aman. Partikel lama dapat dipakai ulang sebagai aksen. Tidak ada tambahan poin makan, perebutan kursi, atau reset karena gift.

| ID / label menu | Gift yang dituju setelah verifikasi | Urutan adegan yang terlihat | Durasi awal |
|---|---|---|---|
| A1 Salam Bunga | Rose/Mawar dan gift bunga/hati yang dipilih | Koki menoleh → menangkap bunga → mengangkat bunga dan membungkuk; kelopak membentuk busur pendek | 3 detik |
| A2 Ngopi Koki | Coffee/Tea; varian Ice Cream bila dibuat | Cangkir masuk → koki menyeruput → mata membesar dan bahu bergoyang → cangkir turun. Prop teh/es dibedakan | 4 detik |
| A3 Donat Kejutan | Doughnut | Donat menggelinding di depan loket → koki kaget → donat ditangkap/berputar di jari → pose bangga | 4 detik |
| A4 Pesta Warung | Fireworks dan pilihan pesta yang diverifikasi | Koki mengangkat sendok → dua langkah joget → konfeti di belakang tokoh → salam bersama | 5 detik |
| A5 Langit Galaksi | Galaxy/Universe | Langit menjadi bintang sementara → cincin cahaya mengitari warung → koki menunjuk bintang → warna pulih | 6 detik |
| A6 Tamu Istimewa | Lion/Unicorn/Swan | Maskot muncul di tepi → koki kaget lalu menyapa → maskot berpose → keluar. Jenis maskot harus cocok dengan nama | 6 detik |
| A7 Gerobak Parade | Car atau kendaraan terpilih | Kendaraan mini lewat jalur depan → berhenti dan memberi sapaan visual → koki melambaikan tangan → kendaraan keluar | 6 detik |
| A8 Hujan Bakso / apresiasi umum | Gift lain/tidak dikenal | Koki mengangkat mangkuk → bakso jatuh dalam area terbatas → koki menangkap satu → nama pengirim mendapat salam | 3 detik |

“Delapan aksi” berarti delapan keluarga koreografi; varian maskot dan properti tetap punya biaya aset/tes. Jika varian belum selesai, gift itu memakai A8 dan tidak diiklankan sebagai maskot tertentu. Hindari janji semua gift memiliki animasi unik.

Aksi besar dibedakan oleh cerita, prop dan komposisi, bukan kilatan berlebihan atau durasi tak terbatas. Count combo ditampilkan `×N`; jangan memutar satu adegan N kali. Tidak diperlukan musik baru untuk tahap ini; aksi wajib dipahami tanpa suara. TTS atau efek suara pendek yang hak pakainya jelas bersifat tambahan.

## 6. UI/UX yang dituju

Overlay penonton adalah gambar siaran, bukan aplikasi yang dapat diklik penonton. Karena itu jangan membuat tombol menu palsu. Penonton memilih gift melalui tombol Gift bawaan TikTok; menu LivePlay menjelaskan reaksinya.

Urutan perhatian: adegan tokoh → pengakuan gift → menu reaksi → cara main gratis → antrean/peringkat. Saat sepi, ringkas antrean/peringkat kosong untuk memberi ruang pada menu. Saat adegan aktif, hentikan rotasi menu agar penonton tidak membaca dua perubahan sekaligus.

| Wilayah rancangan awal | Isi | Aturan |
|---|---|---|
| 0–14% atas dan 82–100% bawah | Cadangan antarmuka TikTok | Tidak menaruh informasi penting |
| 14–25% | Strip menu reaksi, tiga pilihan utama per halaman | Nama gift singkat + ilustrasi aksi + label; bukan delapan kartu kecil sekaligus |
| 25–35% | Identitas warung dan pengakuan sementara | Tata ulang agar kartu tidak menutup nama warung; maksimum dua baris pengakuan |
| 35–65% | Koki, properti dan reaksi | Area utama aksi; hindari panel permanen di atas wajah |
| 65–81% | MAIN GRATIS: BAKSO / PEDAS / JUMBO; ringkasan antrean | Peringkat lebih ringkas; jangan menambah papan baru di atas papan lama |

Koordinat ini **usulan wireframe**, bukan safe area resmi semua perangkat. Sisi kanan memerlukan ruang tombol TikTok dan kiri bawah dapat tertutup chat. Uji di 1080 × 1920 dan 270 × 480 dengan lapisan UI nyata sebelum menetapkan CSS. Halaman menu berganti sekitar 6–8 detik saat idle; ulangi pilihan utama agar penonton baru cepat memahami. Ukuran teks diatur dari hasil uji ponsel, bukan hanya screenshot desktop.

Contoh isi: `Rose → Salam Bunga`, `Coffee → Ngopi Koki`, `Doughnut → Donat Kejutan`; subteks `Reaksi untuk dukungan sukarela • main gratis: ketik BAKSO`. Jangan tampilkan nama/harga yang belum diverifikasi pada mode LIVE.

Dashboard operator cukup memiliki tabel Gift, Aksi, Status verifikasi dan tombol Coba. Jangan membuat editor timeline/node, marketplace efek, atau backend analitik baru. Menu dan tombol Coba harus menggunakan katalog yang sama dengan resolver, sehingga janji di layar tidak berbeda dari tindakan game.

## 7. Aturan respons saat ramai dan interaksi lain

Alur rancangan: event valid → deduplikasi yang sudah ada → pengakuan penerimaan → satu antrean adegan game → renderer. Identitas aksi harus unik per event/streak final, bukan berasal dari kesamaan teks nama/count. Timer memakai jam simulasi; pause membekukan, reset membersihkan, reconnect tidak mengulang adegan lama sebagai event baru.

- Satu adegan utama aktif. Gift baru tidak memotongnya; gift prioritas tinggi tidak boleh membuat gift kecil kelaparan.
- Pengakuan tampil sebelum adegan. Saat antrean panjang, beri status “diterima, menunggu” yang jujur. Pisahkan slot ini dari alert meja.
- Target awal antrean maksimal 20 entri; burst dapat mengelompokkan aksi sejenis dengan hitungan dan daftar kredit berpaginasi. Pada batas kapasitas, berikan apresiasi ringkas dan status mode ringkas—jangan menjanjikan adegan individual yang akan dibuang. Detail pengelompokan dan kapasitas harus diputuskan di paket 2 berdasarkan tes beban.
- Untuk combo aktif, indikator “combo berlangsung” memerlukan perubahan adapter/kontrak; jangan menggandakan aksi final. Tahap pertama boleh tetap final-only asalkan menu menyatakan combo ditampilkan setelah selesai. Jalur progress hanya ditambahkan bila didukung payload yang diuji.
- TTS mengikuti adegan; tidak membacakan puluhan nama sekaligus. Mode ringkas tetap menyampaikan kredit visual. Gagal suara tidak menghilangkan visual.
- Moderasi nama harus tetap berlaku; respons boleh memakai “Penonton” sebagai pengganti nama tak layak. Jangan membocorkan ID atau komentar mentah ke overlay/log.

| Interaksi lain | Sekarang | Arah yang ditetapkan |
|---|---|---|
| BAKSO / PEDAS / JUMBO | Pesanan/varian gratis | Tetap gratis dan tetap berjalan selama efek |
| JOGET / LOMPAT / MANTAP / PEDAS | Emote pelanggan | Tetap skala kecil pada pelanggan; tidak merebut koreografi gift koki |
| LIKE | Uap, progress, pesta 500 like | Apresiasi bersama singkat; tidak menimpa pengakuan gift |
| FOLLOW | Lampu dan ucapan | Sapaan ringkas; menunggu slot ucapan bila gift sedang tampil |
| SHARE | Ucapan simulator | Label simulator sampai adapter LIVE teruji |
| HUJAN / MALAM / PAGI | Vote cuaca | Tetap latar; efek galaksi sementara memulihkan cuaca yang sedang berlaku |
| BERSIH / otomatis bersih | Aktivitas koki dan alert | Jaga fungsi game; koreografi kosmetik tidak boleh membatalkan pekerjaan atau mengubah kursi |
| Gift tidak dikenal | Hujan bakso | A8 + pengakuan nama/count; catat kebutuhan katalog tanpa data pribadi |
| Koneksi terputus / pause | Status sesi | Tampilkan kondisi jujur; jangan mensimulasikan gift nyata |

## 8. Sepuluh paket perubahan menuju RC1

| Paket | Target versi | Hasil konkret | Dependensi / syarat lulus |
|---|---|---|---|
| 1 | Beta 8 | Katalog game tunggal untuk ID persis, alias, label dan aksi; verifikasi daftar aktif | Data katalog akun tersedia untuk mode LIVE; semua token lama dipetakan/migrasikan; unknown punya fallback |
| 2 | Beta 8 | Antrean pengakuan/adegan, identitas event, aturan burst | Setelah 1; uji dua gift identik, dua pengguna, follow/like bersamaan, streak, reset, reconnect; tidak ada kredit hilang dalam kapasitas |
| 3 | Beta 8 | Menu reaksi dan menu main gratis, prioritas HUD yang benar | Setelah 1–2; menu = resolver; keterbacaan 270 × 480 dan tes pemahaman |
| 4 | Beta 8 | Panel Coba semua gift aktif + smoke test integrasi empat efek lama | Setelah 1–3; seluruh entri dapat diuji, fallback jelas, screenshot, tes Windows lokal dan folder rilis Beta 8 baru |
| 5 | Beta 9 | A1, A2, A3, A8: prop dan reaksi koki yang konkret | Setelah 4; berfungsi saat warung kosong maupun ramai, tanpa mengubah alur makan |
| 6 | Beta 9 | A4, A5, A6, A7: adegan pesta, galaksi, maskot, kendaraan | Setelah 5; aset sesuai nama, cleanup, cuaca pulih, batas kualitas |
| 7 | Beta 9 | Penyesuaian combo/count, koordinasi ucapan dan konflik aktivitas | Setelah 5–6; no double-play; visual tetap jelas saat suara mati; TTS tidak menumpuk |
| 8 | Beta 9 | Uji pengenalan delapan aksi dan penyederhanaan HUD | Setelah 7; target 4/5 peserta dan ≥6/8 aksi; tes Windows lokal, beban, folder rilis Beta 9 baru |
| 9 | RC1 | Integrasi Windows/LIVE Studio, kinerja dan katalog akun final | Setelah 8; U01–U14 yang relevan, U09 60 menit, gift nyata representatif atas pilihan pengguna, tanpa duplikasi/crash |
| 10 | RC1 | Validasi pengalaman, data agregat dan dokumen rilis | Setelah 9; kebijakan akun ditinjau, batas diketahui, build/hash/hasil tes lokal/folder rilis cocok; hasil bisnis dilaporkan tanpa klaim sebab-akibat |

Dengan ini **Beta 8 adalah perbaikan produk minimum**, bukan menunggu RC1 baru memiliki menu. **Beta 9 adalah kelengkapan animasi yang diminta.** RC1 hanya diberi label siap diuji siaran terintegrasi setelah bukti; bukan otomatis rilis publik stabil 1.0. Paket dapat memerlukan beberapa commit kecil dengan tes TDD, review dan push tiap perubahan sesuai aturan repo.

## 9. Batas teknik agar tidak menambah overcoding

Gunakan modul game yang ada: katalog di `games/warung-bakso`, logika adegan pada lapisan game, presentasi di `apps/renderer`, adapter tetap mengisolasi format vendor. Jangan menaruh daftar gift Warung Bakso di `apps/server`. Pakai geometri/rig/material yang ada, pooling mesh dan cleanup. Tidak membutuhkan microservice, message broker, inventori, toko virtual, mata uang baru, database histori penonton, maupun game kedua.

Pertahankan `games/registry.ts`, `gameId`, route dan kunci SQLite yang berlaku. Jika snapshot/event/preset berubah saat implementasi, baru ubah SRS, versi, validator dan tes kompatibilitas secara bersamaan. Laporan ini tidak menetapkan field baru sebagai kontrak aktif. Jangan sekaligus menulis ulang core atau sistem TTS; perbaiki hanya jalur yang menghalangi kontrak gift.

## 10. Bukti uji, pengukuran dan langkah berikutnya

Hasil pada baseline:

- `npm run build`: lulus.
- `node --test tests/play.test.ts tests/tikfinity.test.ts tests/hud.test.ts tests/engagement.test.ts tests/tts.test.ts`: 33/33 lulus.
- `node --test tests/s12.test.ts`: 4/4 lulus. Tes membuktikan perilaku kategori lama, bukan kualitas hiburan.
- Probe langsung modul: ID substring salah kategori; timer pesta 10000 → 2500; thanks diganti FOLLOW; spotlight gift kalah terhadap meja tumpah. Semua teramati, belum diperbaiki oleh tugas laporan ini.
- Smoke Chromium lokal: empat gift menghasilkan teks nama/jumlah yang sesuai, empat screenshot diperiksa, `pageerrors=[]`. Tidak menguji audio atau LIVE.
- Tes seluruh suite, UAT perangkat, katalog akun dan sesi 60 menit tidak dijalankan dalam audit ini. CI untuk commit dokumentasi dilaporkan terpisah pada serah terima; workflow push otomatis repo hanya untuk `main`.

Saat implementasi, ukur jumlah gift valid diterima, pengakuan tampil, adegan selesai, mode ringkas, antrean maksimum, latensi dan FPS. Sasaran awal: pengakuan P95 ≤500 ms lokal, tidak ada kehilangan kredit dalam kapasitas, ≥30 FPS pada preset/perangkat target dengan 30 pelanggan dan efek aktif; hasil harus diukur, bukan diasumsikan. Bandingkan beban dengan baseline pada perangkat yang sama.

Untuk dampak bisnis, gunakan statistik agregat yang tersedia dari platform: gift per jam, jumlah pendukung unik, retensi, serta Coins terverifikasi bila tersedia. Pisahkan perubahan audiens/jam siaran/promosi dari perubahan produk. Porsi makan dan jumlah komentar bukan pengganti pendapatan. Jangan menyimpan identitas penonton untuk riset ini atau menjanjikan persentase peningkatan.

**Langkah berikutnya:** kerjakan paket 1 untuk Beta 8. Syarat lulus: katalog simulator lengkap, daftar aktif LIVE bersumber dari akun yang diverifikasi, resolver ID persis, menu memakai katalog yang sama, dan unknown tetap mendapat A8. Bila katalog akun belum tersedia, selesaikan bagian simulator dan tandai pengiklanan menu LIVE belum lulus; jangan menebak ID/harga.
