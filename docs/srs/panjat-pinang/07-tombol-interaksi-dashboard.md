# Panjat Pinang 07 — Peta Tombol Interaksi Dashboard

> **Sumber Kode:** `apps/dashboard/games/panjat-pinang/workspace.tsx`, `apps/dashboard/components/gift-sequence-panel.tsx`, `apps/dashboard/simulator.ts`, `games/panjat-pinang/play.ts`, `games/panjat-pinang/gifts.ts`
> **ID:** `PP-DASHBOARD-CONTROLS`, `PP-SIM-INTERACTION`, `PP-GIFT-SEQUENCE`
> **Indeks:** [SRS Panjat Pinang](README.md) · [SRS Master](../../SRS.md) · [kontrol Dashboard](06-dashboard-preset-dan-simulator.md)

Dokumen ini memetakan kontrol pada panel **Panjat Pinang 3D · Interaksi**. Satu file mandiri tersedia untuk setiap tombol aksi cepat dan setiap baris gift. Kontrol identitas dan runner juga memiliki spesifikasi tersendiri. Semua kiriman di panel ini berasal dari simulator lokal; tidak mengirim interaksi TikFinity LIVE.

## 1. Identitas dan Perintah

| # | Kontrol | Spesifikasi | Aksi ringkas |
|---:|---|---|---|
| 01 | Auto-ganti penonton | [10-auto-ganti-penonton.md](10-auto-ganti-penonton.md) | Mengatur rotasi identitas simulator setelah aksi. |
| 02 | Acak nama | [11-acak-nama.md](11-acak-nama.md) | Memilih identitas simulator tanpa mengirim event. |
| 03 | Kirim | [12-kirim-perintah.md](12-kirim-perintah.md) | Mengirim komentar atau gift yang dikenali parser kolom Perintah. |

Kolom **Nama penonton** menentukan identitas sintetis; panjang maksimum 24 karakter. Kolom **Perintah** menerima hingga 120 karakter. Keduanya bukan tombol, namun menentukan isi event. Tombol aksi memerlukan sesi Panjat Pinang berstatus berjalan, mode simulator tersedia, server game cocok, dan nama tidak kosong.

## 2. Aksi Cepat

| # | Tombol | Spesifikasi | Event/efek aktual utama |
|---:|---|---|---|
| 04 | PINANG | [13-pinang.md](13-pinang.md) | `COMMENT PINANG`; daftar reguler saat lolos aturan antrean. |
| 05 | NAIK | [14-naik.md](14-naik.md) | `COMMENT NAIK`; helper untuk dorongan/pemulihan sesuai keadaan ronde. |
| 06 | LICIN | [15-licin.md](15-licin.md) | `COMMENT LICIN`; menambah oli 5% dan mengurangi tinggi 0,45 m saat pemanjat aktif tidak terlindungi. |
| 07 | KAPUR | [16-kapur.md](16-kapur.md) | `COMMENT KAPUR`; mengurangi oli 4%, cooldown runtime 2 detik. |
| 08 | Like +100 | [17-like-100.md](17-like-100.md) | `LIKE count=100`; hasil mengikuti carry, batas bahan bakar per detik, milestone adaptif, dan fase aktif. |
| 09 | Follow | [18-follow.md](18-follow.md) | `FOLLOW`; skor +2 dan fast-track dengan bonus stamina 15% (kecuali mode legacy). |
| 10 | Share | [19-share.md](19-share.md) | `SHARE`; skor +2 dan fast-track dengan perisai 2 detik (kecuali mode legacy). |

## 3. Enam Baris Gift

Klik baris mengirim satu gift sintetis (`count=1`), mencatatnya sebagai dicoba, lalu menjadikan indeks berikutnya sebagai target tombol **Hadiah**. Efek arena tetap mengikuti runtime game dan prasyaratnya.

| Urutan | Baris | Spesifikasi | Koin label panel · animasi panel |
|---:|---|---|---|
| #01 | Nusantara Coin (T1) | [20-gift-nusantara-coin.md](20-gift-nusantara-coin.md) | 1 · Kapur putih + tiket antre |
| #02 | Botol Harapan (T2) | [21-gift-botol-harapan.md](21-gift-botol-harapan.md) | 9 · Aura VIP + perisai |
| #03 | Topi (T3) | [22-gift-topi.md](22-gift-topi.md) | 99 · Pusaran angin + oli |
| #04 | Konfeti (T4) | [23-gift-konfeti.md](23-gift-konfeti.md) | 100 · Ledakan kembang api 17-an |
| #05 | Kembang Api (T5) | [24-gift-kembang-api.md](24-gift-kembang-api.md) | 1.088 · Jetpack merah-putih + tangga |
| #06 | Bundaran HI (T6) | [25-gift-bundaran-hi.md](25-gift-bundaran-hi.md) | 16.999 · Roket + finale visual bersama |

**Catatan katalog/runtime:** Botol Harapan pada daftar ini bernilai 9 koin. Label katalog menyebut VIP, tetapi konfigurasi runtime menetapkan `vipMinCoins=10`; event 9 koin tidak mencapai ambang VIP. Ketidaksesuaian ini adalah gap aktual, bukan kriteria yang dianggap lulus.

## 4. Kontrol Urutan

| # | Kontrol | Spesifikasi | Batas |
|---:|---|---|---|
| 11 | Hadiah | [26-hadiah-berikutnya.md](26-hadiah-berikutnya.md) | Mengirim tepat satu item cursor berikutnya. |
| 12 | Jeda 3 / 4,5 / 6 dtk | [27-jeda-gift.md](27-jeda-gift.md) | Mengatur interval runner; tidak bisa diubah saat runner aktif. Default 4,5 detik. |
| 13 | Auto 1→6 | [28-auto-gift-1-6.md](28-auto-gift-1-6.md) | Mengirim katalog berurutan dengan jeda yang dipilih. |
| 14 | Stop (n/6) | [29-stop-runner.md](29-stop-runner.md) | Menghentikan timer pengiriman otomatis berikutnya. |
| 15 | Stop Gift (n) | [30-stop-gift-aktif.md](30-stop-gift-aktif.md) | Meminta server menghentikan adegan gift aktif dan mengosongkan antrean tertunda; tampil bila antrean pending ada. |
| 16 | Ulang #01 | [31-ulang-checklist-gift.md](31-ulang-checklist-gift.md) | Mereset cursor dan tanda dicoba lokal, bukan sesi/game/database. Tampil setelah ada gift dicoba. |

## 5. Kriteria Penerimaan dan Verifikasi

1. Tiap kontrol 01–16 memiliki file SRS yang menjelaskan event/efek, kondisi aktif, batas, dan acceptance criteria; baris gift juga menyebut ID katalog dan perbedaan label dengan runtime.
2. Aksi cepat mengirim tipe event dan teks/count sesuai tombol. Uji UI memastikan simulator tidak memanggil konektor LIVE.
3. Seluruh tombol kirim menonaktifkan aksi bila server game tidak cocok, sesi tidak berjalan, atau simulator tak tersedia.
4. Gift row mengirim satu item dan memajukan cursor setelah `send` selesai; tombol berikutnya dan runner memakai katalog yang sama.
5. Tes referensi: `tests/panjat-e2e.test.ts`, `tests/panjat-v3-queue.test.ts`, `tests/panjat-physics.test.ts`, `tests/panjat-hype.test.ts`, `tests/gift-catalog.test.ts`, `tests/dashboard-multigame.test.ts`.

**Batas bukti:** dokumen ini hasil pemeriksaan source dan kontrak tes lokal. Tidak menyatakan kompatibilitas LIVE, audio terdengar, atau UAT perangkat pemilik.
