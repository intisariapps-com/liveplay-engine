# Warung Bakso 09 — Interaksi Penonton Dashboard

> **Sumber Kode:** `apps/dashboard/games/warung-bakso/workspace.tsx`, `apps/dashboard/components/gift-sequence-panel.tsx`, `apps/dashboard/index.tsx`, `apps/dashboard/simulator.ts`, `games/warung-bakso/play.ts`, `games/warung-bakso/phrases.ts`
> **ID Spesifikasi:** `WB-INTERACTION-CONTROLS`, `P23`, `WB-TAP-TTS-100`, `WB-VIP-SEAT-1COIN`, `WB-PAY-WALK`, `WB-GIFT-ENTRY`
> **Indeks:** [SRS Warung Bakso](README.md) · [SRS Master](../../SRS.md)

Dokumen ini memetakan fungsi setiap kontrol yang terlihat di panel **Interaksi penonton** pada Dashboard simulator Warung Bakso. Kontrol yang mengirim simulasi hanya aktif ketika sesi berjalan dan mode simulator tersedia. Perilaku yang diwajibkan menjadi kontrak; kolom kondisi saat ini mencatat perbedaan implementasi yang ditemukan agar label atau dokumen tidak menyamarkan gap.

## 1. Identitas Penonton dan Kirim Komentar

| Kontrol | Perilaku saat digunakan | Batas / hasil |
| :--- | :--- | :--- |
| **Auto-ganti penonton** | Jika aktif, setelah aksi simulasi selesai Dashboard memilih nama lain dan komentar pesanan acak berikutnya. | Tidak mengubah identitas event yang sudah dikirim. Matikan untuk mengirim klik beruntun sebagai pengguna simulasi yang sama. Tombol aksi tertentu yang menarget pelanggan aktif mempertahankan target agar aksi susulan tetap mengenai pelanggan itu. |
| **Acak nama** | Mengisi kolom nama dengan penonton simulasi acak yang tidak sedang aktif di antrean. | Hanya mengganti target simulasi; tidak mengirim event. |
| **Nama penonton** | Menentukan `user.id`/nama event simulasi. Semua LIKE, komentar, gift, dan aksi sosial yang memakai nama ini dicatat untuk identitas sumber simulator tersebut. | Nama sama berarti profil simulasi sama; mengganti nama berarti aksi berikutnya milik penonton lain. Tidak mengubah username event LIVE dari konektor TikFinity. |
| **Perintah** | Menerima komentar biasa, alias aksi, nama gift, `/like`, `/follow`, `/share`, `/join`, `/burst`, atau gift bernomor `#1…#6`. | Teks biasa dikirim sebagai COMMENT dan diproses parser game. Nama/key gift yang cocok dikirim sebagai satu gift. Perintah tidak valid/aksi yang tak tersedia dapat berstatus `ignored`. |
| **Kirim** | Mengirim satu perintah dari kolom Perintah atas nama yang dipilih. | Status hasil membedakan diterima, diabaikan, antrean penuh, atau kondisi lain dari server simulator. Pengiriman tidak menjamin aksi permainan berhasil bila prasyaratnya tidak terpenuhi. |

## 2. Tombol Aksi Cepat

| Tombol | Event yang dikirim | Hasil game yang diharapkan |
| :--- | :--- | :--- |
| **Suka** | Satu LIKE (`count=1`) untuk pengguna terpilih per klik. Klik berulang menambah hitungan pengguna yang sama selama namanya sama. | Hitungan per pengguna, total LIKE/Hype/challenge yang sudah ada tetap diperbarui. Tap berurutan menjadi satu burst per pengguna setelah jeda 1 detik; satu TTS per burst sesuai [SRS Tap/LIKE TTS](08-tap-layar-like-tts.md). |
| **Ikuti** | Satu FOLLOW untuk pengguna terpilih. | Efek sosial/Hype mengikuti aturan game; status follow dan ucapan berlaku bila S.A.N.J.U.N.G. aktif. |
| **Bagikan** | Satu SHARE untuk pengguna terpilih. | Efek sosial dan respons memakai jalur SHARE yang ada. |
| **Gabung** | Satu JOIN untuk pengguna terpilih. | Sambutan JOIN/returning hanya diterima bila V5 Dialogue dan sambutan join aktif serta Director mengizinkan; jika tidak, event ditolak/diabaikan. |
| **Bersih** | COMMENT `bersih` untuk nama terpilih. | Jika ada meja kotor, koki mulai membersihkan satu meja yang memenuhi aturan dan kredit pembersih diberikan kepada pengirim. Tanpa meja kotor, aksi diabaikan. |
| **10 pesanan** | Sepuluh COMMENT order dengan nama penonton berbeda dan isi order yang dikocok. | Server menerima/menolak setiap order secara terpisah; indikator hasil harus menyebut jumlah diterima dari 10. Kapasitas, fase sesi, dan cooldown tetap berlaku. |
| **Pedas 🌶️** | COMMENT `bakso pedas`. | Mengirim order varian pedas. Jika pelanggan yang sama sudah aktif, aturan order aktif/VIP yang berlaku; ini bukan jaminan membuat pelanggan atau mangkuk baru. |
| **Jumbo** | COMMENT `bakso jumbo`. | Mengirim order varian jumbo dengan aturan kapasitas dan order aktif yang sama. |
| **Ngutang 🗯️** | COMMENT `ngutang bang`. | Memicu gimmick utang bila lolos cooldown gimmick; tidak otomatis membuat order bakso. |
| **Joget 💃** | COMMENT `joget` untuk pelanggan aktif terpilih; jika tidak ada nama cocok, targetnya pelanggan nyata aktif pertama. | Pelanggan menampilkan emote joget saat memenuhi syarat parser/game. Jika tidak ada target yang bisa bereaksi, tidak membuat pelanggan baru. |
| **Lompat 🦘** | COMMENT `lompat`, dengan aturan pemilihan target Joget. | Memicu emote lompat saat pelanggan/keadaan memenuhi syarat. |
| **Mantap 👍** | COMMENT `mantap`. | Sorak kerumunan/efek cheer mengikuti parser dan cooldown global; bukan order dan bukan aksi yang menarget pelanggan tertentu. |
| **Bayar 💳** | COMMENT `bayar` untuk pelanggan nyata yang sedang makan; target dipilih dari nama aktif lalu fallback ke pelanggan yang makan. | Pelanggan berjalan ke koki dan membayar lewat aturan Modul 8. Jika tidak ada pelanggan yang sedang makan, aksi diabaikan. VIP mengikuti alur VIP-nya. |
| **Keluar** | COMMENT `keluar` untuk pelanggan nyata yang sedang makan; target dipilih seperti Bayar. | Pelanggan mengakhiri kunjungan atau memakai animasi kabur sesuai status bayar dan pengaturan. Tanpa pelanggan yang sedang makan, aksi diabaikan. |
| **Hujan 3×** | Tiga COMMENT vote `hujan` dari tiga identitas simulator unik. | Pada mode cuaca otomatis, memenuhi quorum tiga voter dan mengaktifkan hujan sesuai cooldown; bukan tiga cuaca terpisah. |
| **Malam 3×** | Tiga COMMENT vote `malam` dari tiga identitas simulator unik. | Memenuhi quorum cuaca malam bila mode/cooldown mengizinkan. |
| **Pagi 3×** | Tiga COMMENT vote `pagi` dari tiga identitas simulator unik. | Memenuhi quorum cuaca pagi bila mode/cooldown mengizinkan. |

## 3. Daftar 6 Gift Berurutan

| Kontrol | Perilaku saat digunakan | Batas / hasil |
| :--- | :--- | :--- |
| **Baris gift #01–#06** | Klik baris mengirim satu gift simulator (`count=1`) untuk gift yang dipilih, memperbarui status “Dicoba”, dan menjadikan baris sesudahnya sebagai urutan berikutnya. | Efek mengikuti pemetaan gift/animasi Warung Bakso; row send bukan gift LIVE nyata. |
| **Hadiah** | Mengirim gift yang ditunjuk indikator `# berikutnya`, lalu memajukan cursor urutan. | Satu gift per klik. |
| **Jeda 3 / 4,5 / 6 detik** | Menentukan jarak antara pengiriman dalam Auto 1→6. | Hanya konfigurasi runner; tidak mengubah waktu animasi atau durasi VIP. Tidak dapat diubah ketika runner berjalan. |
| **Auto 1→6** | Menjalankan katalog dari #01 sampai #06 secara urut dengan jeda yang dipilih. | Satu event per item. Runner berhenti bila sesi tidak lagi bisa menjalankan simulasi. |
| **Stop (n/6)** | Menghentikan runner urutan otomatis. | Menghentikan pengiriman lanjutan. |
| **Stop Gift (n)** | Meminta server menghentikan adegan gift aktif dan mengosongkan antrean gift yang tertunda. | Terlihat saat antrean atau adegan gift ada; berbeda dari sekadar menghentikan timer Auto. |
| **Ulang #01** | Mengosongkan tanda gift yang sudah dicoba dan mengembalikan cursor ke gift pertama. | Tidak mengubah sesi game, skor, antrean gift, atau data penonton. Hanya mereset state checklist UI. |

## 4. Status dan Target Penonton di Footer

- **Nama pelanggan aktif** dapat diklik untuk mengisi kolom Nama penonton dengan nama pelanggan tersebut; tindakan ini hanya memilih target simulator dan tidak mengirim event.
- **Pelanggan**, **Skor**, dan indikator **W/Hype/Like** adalah tampilan baca-saja. Klik nama skor tidak boleh dianggap sebagai aksi permainan.
- Feedback hasil kirim harus berasal dari respons simulator. Label `Diterima` berarti event diterima server, bukan bukti bahwa animasi selesai atau TTS terdengar ke penonton LIVE.

## 5. Acceptance Criteria

1. Semua tombol dalam tabel di atas mempunyai event, target identitas, kondisi, serta hasil diterima/diabaikan yang dapat diverifikasi pada tes Dashboard dan game.
2. Tombol Suka mengirim `count=1` per klik; dengan Auto-ganti mati, 25 klik pengguna A menghasilkan 25 LIKE A dan tidak menambah total pengguna B. Burst ditutup sesudah 1 detik idle per `(source, user.id)` dan hanya menghasilkan satu TTS untuk burst itu.
3. Tap A, B, lalu A lagi menjaga dua agregat independen; jeda/timer A tidak menutup atau memindahkan hitungan B.
4. Auto-ganti nama tidak mengubah atribusi event sebelumnya dan tidak mengaktifkan rotasi untuk tombol yang sengaja mempertahankan pelanggan target.
5. Tes membuktikan tombol order, bersih, bayar, keluar, emote, dan cuaca menghormati prasyarat serta cooldown game; status UI tidak mengumumkan hasil sukses sebelum game mengembalikan penerimaan.
6. Tes gift membuktikan baris/manual, Hadiah, Auto, Stop, dan reset checklist memiliki efek terpisah dan tidak menggandakan event.
7. Klik kontrol simulator tidak mengirim event TikFinity LIVE. Dalam mode LIVE tombol simulasi dinonaktifkan; interaksi penonton LIVE tetap berasal dari konektor.

## 6. Selisih Implementasi yang Diketahui

- Saat dokumen ini ditulis, tombol Dashboard berlabel **Suka ×100** dan satu klik mengirim `LIKE count=100`. Ini bertentangan dengan kebutuhan pemilik **satu klik = satu like**; label dan simulator belum diperbaiki oleh perubahan dokumentasi ini.
- Runtime sudah melacak jumlah LIKE per `user.id`, tetapi ucapan langsung dibatasi Director dan `batchLikes` yang tertahan hanya menyimpan jumlah total tanpa atribusi nama per pengguna. Timer burst per pengguna dan antrean tertunda terpisah belum ada.
- Spesifikasi mengunci hasil yang diharapkan untuk tombol; spesifikasi ini tidak menyatakan seluruh perilaku target telah tersedia sampai implementasi dan tes penerimaan lulus.
