# Warung Bakso — SRS Tombol Bakso

> **ID:** `WB-QUICK-BAKSO` · **Indeks:** [Aksi Cepat](09-interaksi-penonton-dashboard.md) · [Gameplay/order](01-gameplay-alur-antrean-meja.md)

## Tujuan

Tombol **Bakso 🍜** mengirim satu order bakso biasa untuk penonton simulator yang dipilih. Tombol ini melengkapi `10 pesanan` (sepuluh order sintetis) dan input **Perintah** (teks bebas/random), serta terpisah dari varian **Pedas** dan **Jumbo**.

## Aksi klik dan hasil

1. Dashboard membuat satu event `COMMENT` dengan teks `bakso`, identitas berasal dari kolom Nama penonton, dan sumber `simulator`.
2. Jika pengirim belum mempunyai pelanggan aktif, game memeriksa fase sesi, cooldown penonton, dan batas pelanggan; bila lolos, satu pelanggan biasa dibuat pada fase `SPAWN` dengan varian menu default.
3. Jika pengirim sudah menjadi pelanggan aktif, event mengikuti perilaku order aktif: tidak membuat karakter kedua. Jika pengirim VIP, satu pesanan bakso biasa masuk antrean pesanan VIP jika kapasitas antrean tersedia.
4. Feedback tombol berasal dari hasil server: diterima, diabaikan, penuh, atau status relevan lainnya. Klik bukan bukti pesanan sudah disajikan.
5. Skor/poin pesanan bertambah hanya saat pesanan berhasil disajikan sesuai aturan game, bukan saat tombol ditekan.

## Animasi dan visual

- Tombol tidak mempunyai animasi khusus. Pesanan baru memakai alur visual umum pelanggan: masuk frame, berjalan ke antrean/kursi, menerima pesanan, makan, lalu dilayani/keluar.
- Menu/label pelanggan menunjukkan varian Bakso biasa, tanpa ikon pedas/jumbo. VIP yang sudah duduk memakai pengantaran ke meja sesuai SRS VIP.
- Tidak memicu efek gift atau animasi Hype gift. Efek Hype dari chat/order tetap mengikuti aturan Hype game.

## Dialog database

- Tidak ada kategori dialog khusus `ORDER_BAKSO_BUTTON`.
- Karena teksnya `bakso` tanpa kuantitas eksplisit, tombol tidak meminta kategori `ORDER_ONE` yang dipakai untuk komentar berkuantitas. Sesudah order diterima, dialog layanan umum `SERVE`/`SERVE_LOYAL` dapat dipilih saat sajian selesai jika V5 aktif dan giliran Director tersedia. Batch order juga dapat masuk `ROUTINE_SUMMARY`.
- Untuk pelanggan aktif, respons memakai kategori `ORDER_ACTIVE` jika memenuhi cooldown/dialogue slot. Pesanan VIP memakai kategori `VIP_ORDER` (`received`/`served`). Semua kategori tersebut seed/terkelola melalui bank SQLite S.A.N.J.U.N.G.; pemilihan dan playback dapat tertahan prioritas atau mute.

## Syarat pemicu dan pembatasan

> Tombol Bakso mengikuti kuota dua order **diterima** per sesi dan syarat follow mulai order ketiga, termasuk untuk VIP, sesuai [SRS order follow](28-follow-gated-order-dan-prioritas.md). Penolakan penuh/cooldown/order aktif tidak mengurangi kuota. Pilihan status follow pada simulator berlaku untuk komentar penonton terpilih; LIVE mengikuti payload TikFinity.

- Mode simulator tersedia, sesi `running` dan belum masuk closing/closed, serta Nama penonton tidak kosong.
- Order baru hanya dibuat bila batas pelanggan dan cooldown per viewer mengizinkan. Jika kondisi penuh/cooldown/closing, tidak ada pelanggan baru.
- Auto-ganti penonton aktif dapat mengganti nama setelah klik. Matikan untuk mengirim beberapa tombol Bakso beruntun dari identitas simulator yang sama.
- TikFinity LIVE tidak menerima event dari tombol simulator; event LIVE tetap berasal dari konektor.

## Kriteria penerimaan

1. Satu klik selalu mengirim tepat satu komentar `bakso`; tidak mengirim sepuluh order dan tidak memilih pesan random.
2. Event membawa identitas terpilih dan sumber simulator yang benar.
3. Order baru hanya membuat satu pelanggan bila semua syarat diterima; order aktif/full/cooldown tidak menggandakan pelanggan.
4. Feedback mengungkap hasil server dan tidak menyatakan tersaji hanya karena event diterima.
5. Visual memakai alur pelanggan/layanan yang ada; tidak menampilkan animasi gift atau janji animasi Bakso khusus.
6. TTS memakai kategori SQLite yang sesuai keadaan aktual dan tidak diklaim pasti terdengar bila V5/Director/audio memblokir.
