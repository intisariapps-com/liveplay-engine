# Rencana — Akses VIP dari Enam Gift Berurutan Warung Bakso

> **Status:** Fase A dan B diterapkan; Fase C (badge timer visual dan verifikasi visual) masih tertunda. Implementasi simulator; UAT LIVE belum dilakukan.
> **ID kebutuhan usulan:** `P19` (perluasan), `WB-VIP-SEAT-ALL-6-GIFTS`.

## 1. Tujuan

Semua gift pada **Daftar 6 Gift Berurutan** dapat memberi pengirim akses pelanggan VIP. Setelah event gift diterima, karakter yang sama masuk jalur VIP dan menuju kursi yang tersedia dengan prioritas; gift tetap memutar adegan/receipt satu kali. Lama akses ditentukan dari nilai koin gift yang terverifikasi.

Karakter tidak boleh langsung ditempatkan menembus meja atau menggusur pelanggan. “Langsung duduk” berarti mulai bergerak menuju kursi VIP tanpa menunggu antrean reguler, lalu duduk saat kursi sah tersedia. Jika semua kursi penuh, karakter menunggu di depan antrean biasa; waktu tunggu tidak mengurangi saldo akses.

## 2. Baseline saat plan ditulis (sebelum Fase A/B)

- Sebelum perubahan, `games/warung-bakso/vip.ts` hanya membuka VIP bila nilai rata-rata per unit gift tepat satu koin saat sesi LIVE terbuka. Aksesnya 30 detik per unit dan tidak memiliki batas akumulasi.
- Sebelum perubahan, `games/warung-bakso/play.ts` membuat karakter presentasi sementara bagi pengirim gift yang belum menjadi pelanggan. Guest ini tampil untuk adegan gift, lalu bukan pelanggan meja.
- Sebelum perubahan, VIP satu koin masuk jalur antre/order biasa. Timer akses baru berjalan ketika VIP duduk.
- Enam gift dan nilai katalog kanonis: Mawar (1), Parfum (20), Donat (30), Corgi (299), Galaxy T5 (1.000), TikTok Universe T6 (44.999) koin. Resolver katalog tetap menjadi sumber identitas/nilai; Corgi adalah 299 koin (T4), bukan 100.

## 3. Kontrak perilaku yang diusulkan

1. Gift T1–T6 yang lolos resolver, deduplikasi, dan syarat sesi membuka atau memperpanjang akses VIP bagi pasangan `(source, user.id)` pengirim.
2. Durasi dihitung dari nilai koin katalog yang diterima dan `count` event satu kali saja. Perhitungan wajib memakai integer tervalidasi; payload tanpa nilai tepercaya memakai hasil resolver katalog yang sudah ada atau tidak memberi akses VIP jika identitas gift tidak dapat dipastikan.
3. **Kontrak yang dikunci pada Fase A:** T1 30 dtk, T2 60 dtk, T3 90 dtk, T4 180 dtk, T5 300 dtk, T6 600 dtk per unit; `count` mengalikan durasi. Saldo kumulatif per penonton dibatasi 1.800 dtk. Hanya identitas katalog keenam gift unggulan yang membuka VIP; gift lain di tier sama tidak otomatis memenuhi syarat. Resolver memakai kunci katalog dan koin aktual.
4. Saat karakter pelanggan belum ada, buat satu karakter layanan VIP (bukan guest sementara yang hanya untuk presentasi). Bila karakter pengirim sudah ada, tingkatkan karakter itu tanpa duplikasi ID/kursi.
5. Saat kursi bersih tersedia, VIP memperoleh jalur ke kursi prioritas. Saat penuh, antrean VIP FIFO dan tidak menggusur karakter aktif. Gift susulan tidak mengubah posisi antrean.
6. Waktu menunggu kursi tidak mengurangi saldo. Timer hanya berjalan saat duduk dan sesi tidak dijeda; saldo tidak dapat habis selama antrean VIP.
7. Gift menghasilkan statistik koin/gift, poin pribadi, receipt, dan satu adegan gift sesuai perilaku katalog sekarang. Membuka VIP tidak menggandakan event, poin, gift count, efek, ataupun TTS.
8. Pesanan meja VIP, jalur cuaca, `KELUAR`, reset, penutupan sesi, dan batas pesanan follow tetap mengikuti SRS yang berlaku. VIP bukan bypass syarat follow.

## 4. Pemetaan ulang hitung mundur di atas karakter

Nameplate saat ini hanya menambahkan teks `VIP Ns` pada label karakter. Rencana ini merapikan informasinya menjadi satu badge VIP yang mudah dibaca dan stabil saat karakter bergerak:

- **Identitas:** nama penonton tetap menjadi baris utama; badge status berada di baris kedua dengan ikon mahkota dan teks `VIP · MM:SS` (contoh `VIP · 04:32`). Hindari detik mentah yang berubah lebar seperti `VIP 9s` → `VIP 10s`.
- **Sumber timer:** tampilkan saldo akses yang sama dengan `vipRemainingMs` dari snapshot authoritative; format UI membulatkan ke atas ke detik. Jangan membuat timer kedua di renderer atau memakai durasi awal gift.
- **Gerak dan tata letak:** badge mengikuti proyeksi kepala karakter serta sistem safe-zone/nameplate stacking; ukur lebar maksimum untuk nama panjang dan `MM:SS`, cegah overlap antarpelanggan, HUD, dan tepi kanvas 9:16. Ketika ruang tak cukup, gunakan aturan nameplate existing (geser vertikal atau sembunyikan sementara) dan pulihkan saat ruang tersedia.
- **Transisi:** timer berhenti saat VIP antre atau sesi dijeda, berjalan saat duduk, langsung menampilkan saldo baru setelah gift tambahan, lalu badge VIP hilang saat akses selesai/keluar. Perubahan status tidak boleh menggeser anchor nama secara liar.
- **Aksesibilitas visual:** kontras teks/latar memadai pada semua area scene; status tidak dibedakan dengan warna saja. Jangan menambahkan bar progres kecuali ada rancangan aman yang lolos uji ukuran dan overlap.
- **Verifikasi visual:** uji nama pendek/panjang, saldo 9→10 detik, menit berganti, antre/duduk/jeda, penambahan gift, lebih dari satu VIP, resolusi pratinjau 9:16 dan Browser Source 1080×1920. Catat screenshot simulator; UAT siaran tetap terpisah.

## 5. Tahapan kerja

### Fase A — Kunci kontrak nilai dan waktu (**selesai**)

- Cocokkan enam ambang dengan `packages/game-sdk/gift-catalog.ts`, `games/warung-bakso/gifts.ts`, simulator, enam SRS item, dan payload TikFinity.
- Jadwal 30/60/90/180/300/600 detik per unit dan cap 1.800 detik dikunci untuk T1–T6. `count` menambah durasi per unit sampai cap.
- Corgi dikoreksi menjadi 299 koin sesuai katalog kanonis. Kunci identitas gift katalog mencegah hadiah T6 lain membuka VIP hanya karena berbagi tier.
- Keputusan dicatat di PRD P19 dan SRS 07.

### Fase B — Terapkan state VIP dan kedatangan (**selesai di simulator**)

- `games/warung-bakso/vip.ts` memetakan enam kunci katalog menjadi durasi tier dan menerapkan cap, count, serta reuse pelanggan yang sama.
- `games/warung-bakso/play.ts` membuat/memakai satu karakter layanan VIP. Jika kursi kosong karakter langsung menuju kursi; jika penuh VIP menunggu FIFO dan mendapat kursi ketika tersedia. Gift VIP tidak memicu order atau mangkuk gratis.
- Gift scene tetap menunggu karakter selesai berjalan menuju kursi; receipt, skor gift, statistik, dan adegan tetap satu kali. Order meja VIP tetap lewat permintaan penonton dan tidak melewati follow gate.
- Jika timer habis atau `KELUAR` saat adegan gift terkait masih antre/aktif, kursi dan akses dilepas segera tetapi karakter dipertahankan sebagai guest presentasi sampai adegan selesai, lalu keluar. Ini mencegah adegan FIFO tertinggal tanpa target.
- Tes mencakup keenam gift, gift T6 non-unggulan, cap, antrean, pelepasan kursi, timer, statistik/order, dan adegan gift.

### Fase C — Perjelas umpan balik dan spesifikasi

- Receipt/nameplate menunjukkan tier dan durasi tambahan/saldo akses yang benar. Peta ulang badge hitung mundur di atas kepala sesuai Bagian 4; ucapan database hanya mengklaim VIP dibuka setelah state berhasil diperbarui.
- Sinkronisasi kontrak PRD/SRS untuk perilaku Fase A/B sudah dilakukan; Fase C menyelesaikan badge dan bukti visualnya.
- Tidak menambah pilihan Dashboard kecuali implementasi menemukan kebutuhan operator yang tidak dapat dipenuhi oleh kebijakan tetap ini.

## 6. Area dampak dan verifikasi

- **State/aturan:** `games/warung-bakso/types.ts`, `vip.ts`, `play.ts`, `gifts.ts`, `packages/game-sdk/gift-catalog.ts`.
- **Tampilan/audio:** `apps/renderer/index.ts` (proyeksi label), `apps/renderer/safe-zone.ts`, CSS label, `apps/renderer/hud.ts`, komponen gift/receipt, jalur dialog SQLite S.A.N.J.U.N.G.; pastikan timer VIP, nama, HUD dan animasi gift tidak saling menutupi di pratinjau 9:16.
- **Tes:** perluas `tests/warung-vip.test.ts`, `tests/gift-scenes.test.ts`, dan audit interaksi; tambah tes spesifik pemetaan semua tier, batas saldo, count, event duplikat, reuse karakter, kursi penuh, timer beku saat antre, statistik/receipt tepat sekali, format timer, sinkronisasi saldo dan collision nameplate 9:16.
- **Gate akhir perubahan ini:** tes perilaku ditulis dahulu dan gagal pada implementasi lama; tes terkait lulus. Sesuai permintaan, `pnpm check`, `pnpm build`, `node --test tests/packaging.test.ts`, dan `npm run audit:interactions -- warung-bakso` dijalankan setelah fase A/B. Review peta dampak enam lapis dan SRS terkait.
- **UAT:** simulator lokal tidak membuktikan payload/harga TikFinity LIVE. Pemilik perlu memeriksa T1–T6, gift count lebih dari satu, kursi penuh, dan rekaman/audio pada perangkat siaran.

## 7. Kriteria penerimaan

1. Keenam gift membuka atau memperpanjang VIP satu kali untuk pengirim yang benar; gift tak dikenal/duplikat tidak menambah akses.
2. Koin katalog dan jumlah unit menghasilkan durasi sesuai tabel kontrak final, cap berlaku, dan tidak terjadi overflow atau saldo negatif.
3. Pengirim yang belum menjadi pelanggan masuk sebagai satu pelanggan VIP; pengirim yang sudah berada di warung tidak diduplikasi.
4. VIP berjalan menuju kursi kosong dengan prioritas. Kursi penuh mempertahankan VIP FIFO, pelanggan aktif tetap di kursinya, dan layanan aktif selesai tanpa interupsi.
5. Saldo tidak berkurang selama menunggu atau saat sesi dijeda; selesai duduk saldo berkurang sesuai waktu game.
6. Satu event menghasilkan tepat satu pencatatan statistik, skor, receipt, adegan gift dan dialog yang sesuai; gift VIP tetap kompatibel dengan pembayaran, order follow, cuaca, dan `KELUAR`.
7. **Fase C tertunda:** badge di atas kepala menampilkan timer `MM:SS` dari saldo authoritative, berhenti/berjalan sesuai state, dan terbaca tanpa overlap nama/HUD pada 9:16.
8. Tes simulator dan audit interaksi lulus. UAT LIVE dicatat terpisah dan tidak disimpulkan dari tes lokal.
