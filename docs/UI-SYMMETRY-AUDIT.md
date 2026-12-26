# Analisis komposisi layar dan teks ucapan

**Hasil implementasi setelah audit:** opsi A diterapkan pada versi `0.9.0-beta.7.1`. Jalankan `node scripts/check-ui-symmetry.mjs` sesudah build untuk sepuluh tangkapan layar simulator 270/1080 px di `recordings/ui-symmetry/index.html`. Menu, porsi dan satu bidang ucapan telah diuji secara lokal; validasi video LIVE asli masih terbuka. Rincian di bawah adalah dasar keputusan sebelum implementasi.

26 Desember 2026 · baseline `db7056d` · versi runtime `0.9.0-beta.7`.

## Keputusan prioritas (baseline sebelum implementasi)

Arahan terbaru pemilik: rapikan UI/UX yang simetris, menu teks dan penempatan ucapan sebelum menambah animasi atau mekanik gift. Rekomendasi utama adalah **nama warung tetap → satu bidang ucapan terpusat → panggung → dua papan daftar sejajar**. Ini analisis/desain, belum perubahan renderer atau kelulusan tampilan LIVE.

“Menu” di sini terutama menu gift sesuai konteks tujuan saweran. Menu main gratis tetap disediakan secara ringkas. Bila yang dimaksud daftar makanan, gunakan komponen daftar yang sama untuk Bakso, Bakso Pedas, Bakso Jumbo; jangan menambahkan panel ketiga dengan ukuran kecil. Nama toko dan tokoh koki dibahas terpisah karena keduanya dapat dimaksud oleh usulan memperbesar nama/tokoh.

## 1. Temuan aktual

| Elemen | Bukti | Masalah |
|---|---|---|
| Nama warung | `apps/renderer/board.ts:9`: WARUNG BAKSO / N U S A N T A R A; mesh 5,85 × 1,48 pada `:37` | Identitas sudah tetap dan besar. Membesarkan seluruh papan mengurangi ruang untuk ucapan dan panggung |
| Spotlight | `apps/renderer/style.css:18`, atas 30%, lebar 84% ditambah padding/border | Di screenshot Galaxy, kartu menyentuh bagian bawah papan nama. Lebar aktual juga lebih besar dari angka width karena box model |
| Balon koki | CSS atas 40,5%, kanan 4,8%, lebar maksimum 40% | Berat visual ke kanan, jauh dari garis tengah; dapat terlihat bersamaan dengan spotlight yang menyampaikan pesan berbeda |
| Status memasak | CSS atas 34,5%, kiri 4,5% | Menambah pusat perhatian kiri, bukan pasangan simetris dari balon kanan; tinggi dan waktu tampil berbeda |
| Daftar bawah | `.boards` dua kolom, lebar 90%, jarak 2cqw | Struktur yang tepat untuk dipakai ulang, tetapi sekarang kiri antrean dan kanan porsi; menu belum ada |
| Teks kecil | `.chef-bubble` 2,15cqw, `.card-body` 2,25cqw, judul kartu 2,35cqw | Pada lebar game 270 px masing-masing hanya 5,81 / 6,08 / 6,35 CSS px; secara ukuran berisiko sulit dibaca |
| Ucapan dan suara | `apps/renderer/hud.ts:304` menahan teks sajian 3 detik berdasarkan state/waktu renderer; `apps/server/tts.ts:27` mengirim klip id/url/role tanpa teks | Teks bukan subtitle dari klip yang benar-benar sedang diputar; pemindahan posisi saja tidak menyelesaikan kecocokan isi/waktu |

Ukuran piksel di atas adalah perhitungan langsung dari CSS (`cqw` terhadap lebar container), bukan hasil uji baca pengguna. Pada lebar 540 px nilainya dua kali lipat. Video yang ditampilkan kecil dan dikompresi tidak boleh dinilai hanya dari monitor besar.

Screenshot `recordings/gift-audit/Galaxy.png` dari audit simulator sebelumnya telah diperiksa ulang: spotlight gift, balon ajakan koki, papan antrean, papan porsi dan CTA tampil bersamaan. Ini bukti kepadatan dan perbedaan posisi pesan, bukan bukti bahwa audio pada momen tersebut salah; audit ini tidak mendengarkan audio.

### Riwayat papan ucapan dan perbaikan LIVE

Commit `66e0e8d` benar-benar pernah membuat papan nama menampilkan ucapan gift/follow, teguran dan meja penuh. Pada kode sekarang `resolveBoardMessage` hanya mengubah warna; nama warung tidak berganti. Riwayat `e3df084` mencatat pemisahan identitas papan dan spotlight.

STATUS bagian `IMG_3359.MP4` mencatat kamera diturunkan, spotlight ke area tenda, balon ke 40,5%, serta antrean dibuat zig-zag. Jadi perbaikan sebelumnya sudah ada dalam kode dan tidak boleh dibatalkan tanpa alasan. Tetapi catatan itu sendiri masih menyisakan verifikasi pada layar HP TikTok LIVE. Berkas asli IMG_3359.MP4 tidak ditemukan dalam berkas proyek/rekaman lokal yang ditelusuri; tidak ada lampiran video asli dalam permintaan ini. Rekaman simulator `.webm` lokal bukan pengganti bukti video LIVE tersebut dan tidak dianalisis sebagai LIVE.

Kesimpulan: **perbaikan posisi sebelumnya adalah mitigasi tabrakan, belum pembuktian komposisi akhir yang nyaman dilihat**. Jangan mengembalikan teks penting ke langit paling atas yang sebelumnya berisiko tertutup UI aplikasi.

## 2. Tiga pilihan komposisi

| Opsi | Bentuk | Kelebihan | Kekurangan | Penilaian |
|---|---|---|---|---|
| A | Nama toko tetap, bidang ucapan terpisah tepat di bawahnya, dua papan daftar sejajar di bawah panggung | Identitas konsisten; teks 2D mudah dibaca; posisi ucapan tidak berpindah | Perlu mengatur jarak nama–ucapan–kepala koki dan menyatukan pesan | **Pilihan utama** |
| B | Papan toko menjadi papan dua tingkat: judul tetap dan pita ucapan di bagian bawah | Terasa sebagai satu bagian warung; tampilan rapi | Papan lebih tinggi dapat menutup atap/koki; jika seluruhnya tekstur 3D, subtitle lebih sulit dikendalikan | Alternatif bila ingin ucapan menyatu dengan toko; pita tetap dapat memakai overlay 2D |
| C | Papan besar mengganti nama toko dengan teks ucapan setiap event | Mengurangi jumlah elemen terpisah; mudah menarik perhatian | Nama toko hilang, panjang ucapan berubah, banyak redraw/rotasi pesan, kejadian ramai tidak punya identitas tetap | Tidak direkomendasikan |

Jika “diperbesar” berarti **nama toko**, besarkan keterbacaan NUSANTARA di dalam bidang yang ada: kurangi spasi antarhuruf berlebihan dan tetapkan dua baris yang konsisten. Uji ini sebelum memperbesar mesh atau mengubah kamera. Jika berarti **tokoh koki**, perbesaran skala kecil baru dipertimbangkan setelah wajah mendapat ruang kosong; membesarkan koki sekarang dapat memperparah tabrakan balon/topi/kanopi.

## 3. Wireframe opsi A

Skema berikut menjelaskan susunan, bukan hasil render baru. Gift/nama pengirim di contoh adalah data simulator; nama/harga katalog LIVE tetap memerlukan verifikasi.

```text
┌──────────────────────────────────────┐
│ Cadangan UI TikTok atas               │
│ Langit dan suasana, tanpa teks padat  │
│                                      │
│        WARUNG BAKSO NUSANTARA         │
│  ┌────────────────────────────────┐  │
│  │ Koki: Makasih, Budi!            │  │
│  │       Tiga Rose dari kamu.     │  │
│  └────────────────────────────────┘  │
│                                      │
│            KOKI DAN LOKET            │
│       pelanggan, meja, animasi        │
│                                      │
│  ┌────────────────┬───────────────┐   │
│  │ Menu gift      │ Porsi        │   │
│  │ Rose: bunga    │ 1. Budi   8  │   │
│  │ Coffee: pusar  │ 2. Sari   6  │   │
│  │ Galaxy: pesta │ 3. Rian   4  │   │
│  └────────────────┴───────────────┘   │
│       Main gratis: ketik BAKSO        │
│ Cadangan chat/tombol TikTok bawah     │
└──────────────────────────────────────┘
```

Label contoh menu mengacu pada keluarga efek sekarang, bukan janji animasi Beta 9. “Porsi” adalah singkatan wireframe; judul produksi tetap “Porsi terbanyak”, boleh dua baris dengan tinggi header yang sama pada kedua kartu. Ejaan/label “Coffee: pusar” perlu diperjelas menjadi “Coffee: pusaran kopi” pada mockup tipografi; bila tidak muat, gunakan dua baris, bukan mengecilkan huruf.

Aturan komposisi:

- Sumbu tengah papan, pita ucapan, koki dan CTA sama. Dua kartu berbagi garis atas/bawah, lebar, padding, tinggi judul dan jarak baris. Isi daftar rata kiri; angka porsi rata kanan.
- Gunakan gaya papan warung yang sudah ada: hijau gelap `#134a43`, krem `#fffbe8`, cokelat `#6e3222`, kuning aksen `#ffe899`, merah tenda sebagai aksen lingkungan. Tidak perlu tema baru.
- Samakan bobot visual dua kartu; sekarang hijau pekat di kiri dan krem terang di kanan memberi penekanan berbeda. Pilihan awal: keduanya krem dengan judul hijau; warna aksi muncul hanya ketika ada event.
- Jangan menambahkan menu sebagai kolom ketiga. Pada ponsel setiap kolom akan terlalu sempit. Ganti peran papan kiri menjadi menu, ringkas antrean menjadi status pendek saat dibutuhkan; jumlah pemain tidak perlu panel kosong permanen.
- Tampilkan tiga entri menu utama dan tiga peringkat pada tahap awal. Jika lima peringkat wajib, tambah tinggi kedua kartu secara seimbang dan uji ruang panggung; jangan mempertahankan lima baris dengan huruf sangat kecil.
- Menu utama tetap, tidak berganti sendiri ketika penonton sedang membaca. Item tambahan dapat muncul pada halaman demonstrasi/penjelasan operator; jangan mengiklankan katalog besar melalui delapan baris mungil.
- Satu strip main gratis tetap menjelaskan BAKSO; PEDAS/JUMBO dapat masuk keterangan kedua yang sudah dialokasikan ruangnya. Menu makanan lengkap, bila diperlukan, merupakan varian isi kartu kiri yang disepakati—bukan overlay tambahan.
- Hapus/serap balon kanan dan status kiri ke satu bidang informasi. Angka like/lampu serta peringatan meja diringkas atau ditampilkan kontekstual, bukan seluruhnya bersamaan.

## 4. Penempatan dan ukuran awal untuk mockup

Ini batas rancangan awal; bukan safe area resmi TikTok, bukan angka CSS final.

| Elemen | Arah awal | Pemeriksaan wajib |
|---|---|---|
| Nama toko | Pertahankan di sekitar area papan saat ini, kurang lebih 23–30% tinggi | Tidak dinaikkan kembali ke UI header; tetap terbaca dan tidak tersentuh pita |
| Bidang ucapan | Sekitar 32–38%, di depan area kanopi, terpusat | Jarak nyata terhadap papan dan kepala koki; tinggi dua baris tetap |
| Panggung | Sekitar 39–63%, wajah koki dan aksi utama bebas panel | Periksa saat pelanggan ramai dan koki berjalan membersihkan meja |
| Dua daftar | Sekitar 64–77%, lebar total awal 86–88% | Area chat/tombol kanan bisa mengurangi lebar aman; simetri di dalam area konten aman |
| Cara main gratis | Sekitar 78–81% | Tidak tertutup chat dan bilah interaksi |

Area aman harus ditentukan dari overlay LIVE target. Jika bagian bawah tertutup chat, pindahkan satu kelompok kartu dan CTA bersama-sama, bukan menggeser satu kartu sendiri. Prioritaskan keterbacaan dan area bebas wajah dibanding simetri terhadap keseluruhan layar yang tertutup tombol aplikasi.

Pada pratinjau **270 × 480**, target tipografi awal isi daftar 11–12 px, ucapan 13–14 px, judul 12–14 px; line-height 1,25–1,35. Angka ini target desain yang perlu diuji, bukan standar universal. Tiga baris pendek lebih masuk akal daripada lima baris rapat. Gunakan satu keluarga sans-serif yang tersedia, dua bobot, dan batasi nama panjang dengan elipsis pada daftar; subtitle boleh dua baris dan tidak dipotong saat kalimat penting belum terbaca.

## 5. Teks yang dibaca harus menjadi satu sumber dengan suara

Bedakan **notifikasi** dan **subtitle**. “Budi · Rose ×3” adalah ringkasan notifikasi; tidak harus sama kata demi kata dengan ucapan. Namun jika bidang diberi peran teks yang sedang dibacakan koki, teks dan waktunya harus mengikuti klip/utterance yang sama.

Saat ini `TtsClip` Neural hanya membawa id, url, role dan ownerDisplayId. HUD menurunkan kalimat sendiri dari snapshot; audio memiliki antrean sendiri. Karena itu belum ada jaminan subtitle menunjukkan kalimat yang sedang terdengar. Timer hold tiga detik juga tidak membuktikan audio selesai dalam tiga detik.

Rancangan minimal berikutnya: satu item ucapan berisi identitas dan teks yang sama untuk visual/audio; bidang tampil saat pemutaran aktual dimulai, selesai saat akhir/error dengan batas waktu yang jelas. Bila suara mati, gunakan durasi baca visual. Pengakuan gift yang menunggu tetap dapat memakai ringkasan kecil, tidak berpura-pura sedang dibacakan. Mode browser dan Neural perlu diuji terpisah. Ini perubahan perilaku/kontrak yang memerlukan TDD dan pembaruan SRS saat diterapkan, bukan bagian yang sudah selesai dalam analisis ini.

## 6. Urutan kerja yang menggantikan prioritas sebelumnya

Target versi Beta 8/Beta 9/RC1 tetap. Jumlah 10 paket roadmap tidak ditambah hanya untuk mengerjakan analisis. **Bagian desain paket 3 (layout/HUD) didahulukan sebagai gerbang visual**, sebelum katalog baru dan koreografi lain. Integrasi katalog ke menu tetap menunggu paket 1 dan keandalan event mengikuti paket 2.

1. Buat mockup opsi A dengan teks nyata pada 270 × 480 dan 1080 × 1920, termasuk nama panjang, dua baris ucapan dan kondisi ramai. Bandingkan opsi B hanya bila A tidak memberi ruang yang memadai.
2. Setelah komposisi terpilih, terapkan perubahan sempit pada HUD/papan/CSS; perbaiki jalur subtitle bila klaimnya mengikuti ucapan. Jangan sekaligus mengubah kamera, posisi semua meja dan efek gift.
3. Uji simulator dengan rekaman visual, lalu bandingkan dengan video LIVE asli/baru pada perangkat sasaran. Baru lanjutkan tahap gift berikutnya.

Syarat lulus UI: nama toko tidak hilang saat gift; menu dan porsi sejajar; daftar/ucapan terbaca di 270 px tanpa zoom; tidak menutup wajah atau label aktif; hanya satu pesan utama; tanpa lompatan layout ketika teks berubah; subtitle mengikuti ucapan aktual bila suara aktif. Skenario: sepi, ramai, gift + serving, gift + meja penuh, pause/reconnect, nama panjang, suara mati, TTS terlambat/gagal. Lapisan UI TikTok wajib diperiksa terpisah dari screenshot browser.

## 7. Bukti dan keterbatasan

- Audit membaca `board.ts`, `style.css`, `hud.ts`, `index.ts`, `tts.ts` renderer/server, riwayat papan, PRD/SRS dan STATUS.
- Screenshot Galaxy lokal dari audit sebelumnya diperiksa ulang. Tidak dibuat klaim evaluasi video/audio baru.
- `node --test tests/hud.test.ts`: **12/12 lulus** pada baseline; tes ini tidak membuktikan estetika atau keterbacaan.
- Tidak ada perubahan runtime, aset atau versi paket pada tugas ini. Analisis disimpan untuk menjadi acuan implementasi berikutnya.
- Video asli IMG_3359.MP4 perlu tersedia untuk verifikasi perbandingan LIVE; analisis kode dan simulator tetap dapat dipakai menyiapkan mockup tanpa menunggu video.
