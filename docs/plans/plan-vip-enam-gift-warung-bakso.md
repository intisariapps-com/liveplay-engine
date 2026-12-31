# Rencana — Akses VIP dari Enam Gift Berurutan Warung Bakso

> **Status:** Rencana; belum diterapkan. Perilaku aktual tetap mengikuti [SRS VIP saat ini](../srs/warung-bakso/07-vip-meja-gift-one-coin.md).
> **ID kebutuhan usulan:** `P19` (perluasan), `WB-VIP-SEAT-ALL-6-GIFTS`.

## 1. Tujuan

Semua gift pada **Daftar 6 Gift Berurutan** dapat memberi pengirim akses pelanggan VIP. Setelah event gift diterima, karakter yang sama masuk jalur VIP dan menuju kursi yang tersedia dengan prioritas; gift tetap memutar adegan/receipt satu kali. Lama akses ditentukan dari nilai koin gift yang terverifikasi.

Karakter tidak boleh langsung ditempatkan menembus meja atau menggusur pelanggan. “Langsung duduk” berarti mulai bergerak menuju kursi VIP tanpa menunggu antrean reguler, lalu duduk saat kursi sah tersedia. Jika semua kursi penuh, karakter menunggu di depan antrean biasa; waktu tunggu tidak mengurangi saldo akses.

## 2. Perilaku aktual yang harus dipertahankan atau diganti secara sadar

- `games/warung-bakso/vip.ts` hanya membuka VIP bila nilai rata-rata per unit gift tepat satu koin saat sesi LIVE terbuka. Aksesnya 30 detik per unit dan saat ini tidak memiliki batas akumulasi.
- `games/warung-bakso/play.ts` tetap membuat karakter presentasi sementara bagi pengirim gift yang belum menjadi pelanggan. Guest ini tampil untuk adegan gift, lalu bukan pelanggan meja atau pesanan gratis.
- Pelanggan VIP yang menunggu sudah diprioritaskan tanpa mengambil kursi dari pelanggan yang duduk dan tanpa memotong layanan berjalan. Timer berjalan ketika VIP duduk.
- Enam gift dan nilai katalog yang dicatat SRS saat ini: Mawar (1), Parfum (20), Donat (30), Corgi (100), Galaxy T5 (1.000), TikTok Universe T6 (44.999) koin. Resolver katalog tetap menjadi sumber nilai; nama/label dari payload tidak boleh menentukan nilai akses sendiri.

## 3. Kontrak perilaku yang diusulkan

1. Gift T1–T6 yang lolos resolver, deduplikasi, dan syarat sesi membuka atau memperpanjang akses VIP bagi pasangan `(source, user.id)` pengirim.
2. Durasi dihitung dari nilai koin katalog yang diterima dan `count` event satu kali saja. Perhitungan wajib memakai integer tervalidasi; payload tanpa nilai tepercaya memakai hasil resolver katalog yang sudah ada atau tidak memberi akses VIP jika identitas gift tidak dapat dipastikan.
3. **Konversi awal untuk dibahas saat implementasi:** T1 30 dtk, T2 60 dtk, T3 90 dtk, T4 180 dtk, T5 300 dtk, T6 600 dtk per unit; `count` mengalikan durasi. Saldo kumulatif per penonton dibatasi 1.800 dtk. Ini usulan default, bukan kontrak runtime saat ini. Ambang tier harus memakai katalog resmi yang sama dengan UI dan simulator.
4. Saat karakter pelanggan belum ada, buat satu karakter layanan VIP (bukan guest sementara yang hanya untuk presentasi). Bila karakter pengirim sudah ada, tingkatkan karakter itu tanpa duplikasi ID/kursi.
5. Saat kursi bersih tersedia, VIP memperoleh jalur ke kursi prioritas. Saat penuh, antrean VIP FIFO dan tidak menggusur karakter aktif. Gift susulan tidak mengubah posisi antrean.
6. Waktu menunggu kursi tidak mengurangi saldo. Timer hanya berjalan saat duduk dan sesi tidak dijeda, mengikuti mekanisme VIP sekarang. Akses yang habis ketika menunggu tetap menunggu keputusan transisi yang eksplisit di implementasi: rekomendasi rencana ini adalah melepas prioritas dan mengembalikan karakter ke alur reguler, tanpa membatalkan gift yang sudah diterima.
7. Gift menghasilkan statistik koin/gift, poin pribadi, receipt, dan satu adegan gift sesuai perilaku katalog sekarang. Membuka VIP tidak menggandakan event, poin, gift count, efek, ataupun TTS.
8. Pesanan meja VIP, jalur cuaca, `KELUAR`, reset, penutupan sesi, dan batas pesanan follow tetap mengikuti SRS yang berlaku. VIP bukan bypass syarat follow.

## 4. Tahapan kerja

### Fase A — Kunci kontrak nilai dan waktu

- Cocokkan enam ambang dengan `packages/game-sdk/gift-catalog.ts`, `games/warung-bakso/gifts.ts`, simulator, enam SRS item, dan payload TikFinity.
- Putuskan bersama pemilik apakah jadwal durasi/cap usulan di atas menjadi nilai bawaan atau diganti. Pastikan penambahan `count`, pembulatan, gift multi-unit, dan perubahan tier punya hasil deterministik.
- Catat keputusan di PRD P19 dan SRS 07 sebelum mengubah runtime.

### Fase B — Terapkan state VIP dan kedatangan

- Perluas helper `games/warung-bakso/vip.ts` untuk memetakan gift terverifikasi menjadi durasi, menambah saldo dengan cap, dan menangani gift yang sama saat penonton sudah pelanggan/menunggu/VIP.
- Ubah jalur gift di `games/warung-bakso/play.ts` agar gift T1–T6 membuat atau memakai satu karakter layanan VIP sambil tetap mengantrekan satu adegan gift.
- Periksa transisi spawn, kursi, kapasitas, closing LIVE, jeda, reconnect, reset, serta timer habis ketika menunggu. Hindari dua jalur karakter untuk satu penonton.

### Fase C — Perjelas umpan balik dan spesifikasi

- Receipt/nameplate menunjukkan tier dan durasi tambahan/saldo akses yang benar; ucapan database hanya mengklaim VIP dibuka setelah state berhasil diperbarui.
- Perbarui `docs/PRD.md` P19, SRS Warung Bakso 07, SRS masing-masing gift bila efek VIP berbeda per item, indeks `docs/SRS.md`, dan daftar tes/keputusan di `docs/STATUS.md`.
- Tidak menambah pilihan Dashboard kecuali implementasi menemukan kebutuhan operator yang tidak dapat dipenuhi oleh kebijakan tetap ini.

## 5. Area dampak dan verifikasi

- **State/aturan:** `games/warung-bakso/types.ts`, `vip.ts`, `play.ts`, `gifts.ts`, `packages/game-sdk/gift-catalog.ts`.
- **Tampilan/audio:** `apps/renderer/hud.ts`, komponen gift/receipt, jalur dialog SQLite S.A.N.J.U.N.G.; pastikan timer VIP dan animasi gift tidak menutupi satu sama lain di pratinjau 9:16.
- **Tes:** perluas `tests/warung-vip.test.ts`, `tests/gift-scenes.test.ts`, dan audit interaksi; tambah tes spesifik pemetaan semua tier, batas saldo, count, event duplikat, reuse karakter, kursi penuh, timeout saat antre, dan statistik/receipt tepat sekali.
- **Gate:** tes perilaku ditulis dahulu dan gagal pada implementasi lama; lulus tes terkait, `pnpm check`, `pnpm build`, `node --test tests/packaging.test.ts`, serta `npm run audit:interactions -- warung-bakso`. Review peta dampak enam lapis dan seluruh SRS sebelum commit.
- **UAT:** simulator lokal tidak membuktikan payload/harga TikFinity LIVE. Pemilik perlu memeriksa T1–T6, gift count lebih dari satu, kursi penuh, dan rekaman/audio pada perangkat siaran.

## 6. Kriteria penerimaan

1. Keenam gift membuka atau memperpanjang VIP satu kali untuk pengirim yang benar; gift tak dikenal/duplikat tidak menambah akses.
2. Koin katalog dan jumlah unit menghasilkan durasi sesuai tabel kontrak final, cap berlaku, dan tidak terjadi overflow atau saldo negatif.
3. Pengirim yang belum menjadi pelanggan masuk sebagai satu pelanggan VIP; pengirim yang sudah berada di warung tidak diduplikasi.
4. VIP berjalan menuju kursi kosong dengan prioritas. Kursi penuh mempertahankan VIP FIFO, pelanggan aktif tetap di kursinya, dan layanan aktif selesai tanpa interupsi.
5. Saldo tidak berkurang selama menunggu atau saat sesi dijeda; selesai duduk saldo berkurang sesuai waktu game.
6. Satu event menghasilkan tepat satu pencatatan statistik, skor, receipt, adegan gift dan dialog yang sesuai; gift VIP tetap kompatibel dengan pembayaran, order follow, cuaca, dan `KELUAR`.
7. Tes simulator dan audit interaksi lulus. UAT LIVE dicatat terpisah dan tidak disimpulkan dari tes lokal.
