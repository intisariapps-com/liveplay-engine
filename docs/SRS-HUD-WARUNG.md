# S13 · Rancangan papan menu, antrean dan peringkat Warung Bakso

Status: **rancangan, belum diimplementasikan**. Acuan visualnya adalah gambar yang diberikan pemilik pada 25 Desember 2026: warung vertikal dengan menu bernomor, area bermain, papan antrean, dan papan pelanggan teratas. Gambar dipakai untuk memahami fungsi dan hierarki informasi; berkas gambar, gambar dagang, teks menu, warna, karakter dan komposisi persisnya tidak dimasukkan ke repositori.

## Temuan sebelum rancangan

| Kebutuhan tampilan | Beta 6 saat ini | Selisih |
|---|---|---|
| Papan menu yang menjelaskan cara pesan | `#call` hanya menulis “Ketik BAKSO untuk main!”; pesanan bakso/baso satu jenis | Belum ada menu visual dan nomor menu. |
| Status antrean | Model karakter menunggu, tanpa ringkasan urutan atau jumlah | Penonton sulit melihat apakah pesanan masuk. Batas 10 model terlihat dari S08 belum aktif. |
| Peringkat porsi | `#score` menampilkan maksimal tiga skor tertinggi dalam satu baris | Belum ada panel peringkat yang terbaca sebagai daftar. Poin per sesi sudah tersedia. |
| Ruang layar | Papan nama 10–19%, koki 19–36%, meja dan antrean 36–72%, CTA 72–82% | Panel besar dapat menutupi aksi, nama pemain atau UI TikTok. Lihat [peta UI/UX](UI-UX.md). |

## Tujuan desain pertama (P01–P05)

1. Tampilkan identitas warung dan **satu menu aktif**: “Bakso · ketik BAKSO”. Contoh menu bernomor dalam referensi adalah pola tampilan, bukan izin menambah varian, harga, inventori atau aturan skor. Jangan tampilkan harga yang tidak memiliki aturan produk.
2. Tampilkan status antrean berdasarkan snapshot sesi: kosong → “Belum ada antrean”; ada pelanggan `WAITING`, `SPAWN` atau `WALK_TO_QUEUE` → “Berikutnya: <nama>” dan “+N menunggu” bila ruang tidak cukup. Nama dipotong secara aman; NPC diberi label tamu dan tidak dihitung sebagai pemain/poin. Status `ready`, `paused` dan putus koneksi harus dibedakan agar pesan “pesan langsung masuk” tidak muncul ketika input ditolak.
3. Tampilkan papan **Porsi terbanyak sesi ini** dari `state.scores` yang sudah diurutkan server. Maksimal tiga baris pada versi awal, nama dipotong dan teks ditulis aman sebagai teks DOM. Saat kosong: “Belum ada porsi selesai”. Papan tidak menampilkan identitas nyata, histori lintas sesi atau skor NPC.
4. Tetap utamakan karakter dan empat meja. Panel informasi tidak menghalangi label pemain, koki, alert tumpahan, ucapan gift, atau tombol TikTok LIVE. Saat layar sempit, ringkas teks atau gunakan panel bergantian; jangan sembunyikan keadaan jeda/putus.
5. Pertahankan sumber data di snapshot server. Renderer hanya mengubah presentasi. Jangan menambah event, skor, endpoint, atau kontrak snapshot untuk tahap visual pertama. S08 (sepuluh posisi antre dan perintah `keluar`) tetap menunggu syarat stabilisasi U01–U10 termasuk U09 60 menit.

## Sketsa informasi, belum ukuran final

```text
┌──────────────────────── 9:16 ────────────────────────┐
│ Ruang status atas / skor ringkas saat perlu           │
│          papan nama Warung Bakso Nusantara            │
│     menu Bakso · KETIK BAKSO (di bawah papan nama)    │
│                koki dan loket                         │
│         pelanggan, antrean dan empat meja             │
│      status “Berikutnya” / “Belum ada antrean”        │
│       Porsi terbanyak sesi ini (maks. tiga nama)      │
│          CTA dan status sesi yang terbaca             │
└───────────────────────────────────────────────────────┘
```

Sketsa menunjukkan urutan baca, **bukan posisi CSS yang disetujui**. Uji posisi pada tangkapan layar game asli 1080 × 1920, pratinjau 270 × 480, serta pratinjau LIVE Studio dengan lapisan UI aktif. Area 10–19% tetap milik papan nama; 36–72% tetap area bermain; area bawah 82–100% rawan tertutup kontrol/chat platform. Papan besar seperti referensi tidak boleh langsung ditempel ke koordinat Beta 6 tanpa menata ulang kamera atau panggung.

## Keputusan produk sebelum tahap menu banyak

Jika pemilik ingin beberapa menu atau pesanan memakai angka, tentukan dulu nama menu Warung Bakso, apakah nomor diketik sebagai pesanan, cara menghitung poin, cara mengenali komentar ambigu, dan perilaku pelanggan aktif yang mengganti menu. Setelah disetujui, perbarui PRD P02/P03/P05, SRS kontrak komentar dan state, versi, tes simulator, baru buat UI. Rancangan S13 ini tidak mengaktifkan aturan tersebut.

## Urutan pembuktian

1. Buat mockup statis pada desain warung sendiri dan periksa empat keadaan: kosong, antrean ramai, meja penuh, jeda/putus; sertakan overlay chat dan tombol LIVE pada ukuran ponsel. Lulus bila papan nama, menu, empat meja, karakter, label, peringatan, CTA dan tiga baris peringkat terbaca tanpa tumpang tindih.
2. Setelah tata letak lulus, implementasikan panel dari snapshot dan tes render untuk 0/1/10/30 pelanggan, nama panjang, NPC, skor kosong/terisi, jeda, reset dan reconnect. Lulus bila urutan skor dan antrean sesuai state server serta tidak ada perubahan skor atau penerimaan pesanan.
3. Jalankan tes browser dan UAT visual di PC target. Hasil screenshot sendiri serta observasi operator dicatat di STATUS; gambar referensi tidak digunakan sebagai aset aplikasi.
