# 04 · Arena, kamera, HUD dan zona aman (P19)

## Aktif dan gap

Renderer Three.js prosedural sudah memiliki tiang, pemanjat, Corgi, prop komedi, pool partikel, cuaca, dan kamera mengikuti/close-up/orbit/summit. Sejak `3.2.1`, `.pp-phase top:17%`, `.pp-gifts/.pp-hype-hud left/right:6%`, `.pp-queue bottom:13%; right:6%`, dan timer `top:13.8%`. `?safezone=1` menggambar batas crop putus-putus tanpa mengubah state. Posisi CSS dan tes statis sudah ada; keterbacaan pada LIVE Studio/panjang ponsel belum terbukti lewat UAT visual.

## Target komposisi

Kanvas 1080×1920 tetap sumber 9:16; evaluasi juga menguji crop perangkat 9:19.5/9:20. Sisakan sisi ≥6%, atas ≥13.5%, bawah ≥12%; antrian di kanan-bawah tepat di atas kontrol chat/gift; kiri-bawah kosong bagi chat LIVE. Tiang, karakter, dan aksi utama berada di pusat. Dalam satu pandangan: **tinggi/oli → pemanjat saat ini → perintah gratis → antrean → hasil gift**. Hindari lebih dari satu papan instruksi utama dan teks yang mengulang informasi.

`?safezone=1` hanya memberi garis bantu overlay, tidak mengubah gameplay atau tersimpan di preset. Uji screenshot simulator untuk 1080×1920 dan crop ponsel; cek tidak ada CTA, subtitle, papan, atau kamera yang menutup pemanjat/puncak pada momen gift dan cliffhanger. Perubahan CSS wajib memeriksa semua panel, pratinjau Dashboard, dan game Warung secara terpisah.

## Tata menu cabang `panjat-pinang`

Overlay bawaan menyembunyikan grid 14 gift (`?showGiftGrid=1` hanya membuka grid pada mode `v1-legacy`), menghapus papan opsi gift 3×3 yang sudah tersembunyi, dan menyisakan bar energi/Like/PINANG ringkas. Kartu bawah kanan menampilkan pemanjat sekarang, jumlah slot aktif/pool, lalu dua lajur **Jalur VIP** dan **Reguler** masing-masing maksimum dua nama plus sisa. Kosong VIP bertuliskan “Belum ada”, kosong reguler mengajak “Ketik PINANG”. Ini tidak mengubah antrean server. Panel Dashboard membuat daftar dua kubu terpisah dengan label efek mode aktif; warna kapur/hijau bambu untuk bantu, merah untuk gimik/ganggu, emas untuk VIP. Tidak ada harga resmi akun ditampilkan. Frame simulator 540×960 telah ditinjau; crop 9:19.5, kualitas suara dan perangkat pemilik belum dibuktikan.
