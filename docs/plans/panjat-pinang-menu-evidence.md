# Panjat Pinang 3D — dasar keputusan menu, gift, dan jalur VIP (P19)

## Bukti eksternal dan batas inferensi

| Bukti primer | Temuan yang dipakai | Keputusan lokal; bukan klaim kausal TikTok LIVE game |
|---|---|---|
| [TikTok Help: Gifts](https://support.tiktok.com/es/live-gifts-wallet/gifts/gifts?lang=es) | Gift adalah barang virtual berbayar dengan nilai koin yang ditampilkan di aplikasi; akses dibatasi umur dan ketersediaan wilayah. | Daftar di Dashboard adalah **konsep simulator**, bukan katalog/harga resmi akun. Overlay tidak mendorong pembelian atau menjanjikan hadiah nyata. |
| [TikTok Help: LIVE Match](https://support.tiktok.com/en/live-gifts-wallet/tiktok-live/live-match) | Like dan gift merupakan dua bentuk partisipasi yang dikenali pada LIVE Match resmi. | Jalur gratis (chat/Like/Follow/Share) harus jelas sebelum jalur gift; Panjat Pinang bukan LIVE Match resmi. |
| [Hsu dkk., 2025, survei 665 penonton LIVE TikTok Indonesia](https://onlinelibrary.wiley.com/doi/10.1155/hbe2/2126356) | Interaksi, identifikasi, sinkronisasi dan ekspresi tidak langsung berkaitan dengan pola *stickiness* pada sampel penonton dewasa yang sangat aktif. | Tampilkan nama pemanjat, antrean dan akibat aksi secara segera. Sampel purposif/observasional tidak membuktikan peningkatan retensi dari desain ini. |
| [Eksperimen antarmuka livestream e-commerce 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12108799/) | Beban kognitif dari patch informasi mengganggu *flow*; gambar plus teks ringkas lebih mudah diproses daripada teks padat dalam konteks studi. | Kurangi chip/opsi pada overlay 9:16, pertahankan adegan 3D sebagai fokus. Studi belanja, bukan uji game Panjat Pinang. |
| [TikTok Shop: panduan giveaway](https://seller-us.tiktok.com/university/essay?knowledge_id=7927889548216071) | Untuk konten **TikTok Shop**, hadiah berbayar-untuk-kesempatan menang dan klaim hadiah menyesatkan dilarang. | Sebagai kehati-hatian, game tidak menjanjikan hadiah barang/uang karena gift atau VIP. Sumber ini tidak otomatis menetapkan aturan semua LIVE non-Shop; perlu pemeriksaan kebijakan akun saat UAT. |

## Keputusan produk dan peta UI

- Identitas: papan lomba rakyat, bukan menu Warung Bakso. Warna dasar hijau bambu `#123b2f`, kapur `#f6f0d9`, emas hadiah fiktif `#f4c84b`, merah gangguan `#b43b32`, biru langit `#64bbda`. Tipografi sistem tebal, angka dan kata kerja paling terbaca. Satu sorotan gerak untuk momen cliffhanger/hasil; gerak lain mengikuti aksi.
- Overlay 9:16: di atas layar satu bar progres/energi; kolom tengah tetap untuk tiang; kartu bawah menampilkan pemanjat sekarang serta dua jalur antrean **VIP** dan **Reguler** secara ringkas. CTA berganti untuk aksi gratis/penyelamatan. Tidak ada grid 14 gift yang menutup adegan. `?showGiftGrid=1` hanya mengaktifkan grid pada mode `v1-legacy` sebagai debug operator; mode bawaan `v2-hype` tetap menyembunyikannya.
- Dashboard simulator: tombol komentar/Like/Follow/Share bebas biaya dikelompokkan sebagai **Aksi gratis**; 14 konsep gift dikelompokkan menjadi **Bantu (6)** dan **Ganggu (8)**. Jalur VIP dijelaskan sebagai aturan antrean dari total koin per event, bukan jenis gift atau jaminan juara. Tampilkan deskripsi efek game, tanpa angka harga gift yang belum diverifikasi. Panel urutan otomatis tetap ada sebagai alat tes, tetapi bukan menu utama.
- Status dan aturan: `v2-hype` tetap efek langsung + energi bersama, `v1-legacy` tetap dapat dipilih. Tidak mengubah ID/alias, angka fisika, prioritas, kapasitas, peluang menang, atau parser. Threshold VIP yang aktif di kode ialah **10 koin per event**, **2 slot VIP** dari 8 slot aktif, dan pool maksimum 25; nominal koin contoh di simulator bukan harga TikTok. Fast-track gratis tetap antrean reguler berprioritas, bukan VIP.
- Keterbatasan: tidak ada data eksperimen A/B untuk UI Panjat Pinang, verifikasi katalog/harga akun pemilik, LIVE nyata, atau tes crop perangkat. Karena itu dokumen ini mendasari hipotesis desain, bukan menjanjikan lift retensi/pendapatan.

## Syarat lulus perubahan menu

1. Operator dapat menemukan semua 14 gift dan mengirim masing-masing dari kelompok Bantu/Ganggu; tes berurutan tetap bekerja.
2. Overlay default menjelaskan jalur gratis, status pemanjat, serta VIP/Reguler tanpa menutup tiang atau area chat; VIP ditampilkan sebagai prioritas antrean, bukan menang otomatis.
3. Tes DOM/CSS, build, audit interaksi dan rekaman simulator membuktikan menu serta animasi tetap hidup. Crop 9:19.5 dan UAT perangkat tetap pekerjaan terpisah.
