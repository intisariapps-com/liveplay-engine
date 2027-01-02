# Warung Bakso 09 — Interaksi Penonton Dashboard

> **Sumber Kode:** `apps/dashboard/games/warung-bakso/workspace.tsx`, `apps/dashboard/components/gift-sequence-panel.tsx`, `apps/dashboard/index.tsx`, `apps/dashboard/simulator.ts`, `games/warung-bakso/play.ts`, `games/warung-bakso/phrases.ts`
> **ID Spesifikasi:** `WB-INTERACTION-CONTROLS`, `P23`, `WB-TAP-TTS-100`, `WB-VIP-SEAT-1COIN`, `WB-PAY-WALK`, `WB-GIFT-ENTRY`

> **`P24`:** Tombol Bakso simulator mengikuti dua order diterima per sesi tanpa follow dan syarat follow mulai order ketiga, termasuk VIP. Pilihan **Status follow (simulator)** menentukan metadata pada komentar sintetis; opsi Tidak diketahui, Belum follow, dan Sudah follow tidak mengirim event LIVE. Feedback penolakan tidak menyebut order diterima. Lihat [SRS order follow](28-follow-gated-order-dan-prioritas.md).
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

## 2. Tombol Aksi Cepat — SRS per Tombol

Setiap aksi cepat mempunyai spesifikasi sendiri yang menetapkan event, respons game, animasi/visual, dialog SQLite, serta syarat pemicunya.

| # | Tombol | SRS mandiri |
| :-: | :--- | :--- |
| 01 | Suka | [10-suka.md](10-suka.md) · [detail tap dan TTS](08-tap-layar-like-tts.md) |
| 02 | Ikuti | [11-ikuti.md](11-ikuti.md) |
| 03 | Bagikan | [12-bagikan.md](12-bagikan.md) |
| 04 | Gabung | [13-gabung.md](13-gabung.md) |
| 05 | Bersih | [14-bersih.md](14-bersih.md) |
| 06 | 10 pesanan | [15-sepuluh-pesanan.md](15-sepuluh-pesanan.md) |
| 07 | Bakso | [27-bakso.md](27-bakso.md) |
| 08 | Pedas | [16-pedas.md](16-pedas.md) |
| 09 | Jumbo | [17-jumbo.md](17-jumbo.md) |
| 10 | Ngutang | [18-ngutang.md](18-ngutang.md) |
| 11 | Joget | [19-joget.md](19-joget.md) |
| 12 | Lompat | [20-lompat.md](20-lompat.md) |
| 13 | Mantap | [21-mantap.md](21-mantap.md) |
| 14 | Bayar | [22-bayar.md](22-bayar.md) · [detail Modul 8](06-payment-dine-dash.md) |
| 15 | Keluar | [23-keluar.md](23-keluar.md) · [detail Modul 8](06-payment-dine-dash.md) |
| 16 | Hujan 3× | [24-hujan.md](24-hujan.md) |
| 17 | Malam 3× | [25-malam.md](25-malam.md) |
| 18 | Pagi 3× | [26-pagi.md](26-pagi.md) |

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

1. Setiap satu dari 18 tombol cepat mempunyai satu file SRS mandiri dengan event, efek, animasi/visual, status dialog database, syarat pemicu, dan kriteria penerimaan.
2. Tombol Suka mengirim `count=1` per klik; dengan Auto-ganti mati, 25 klik pengguna A menghasilkan 25 LIKE A dan tidak menambah total pengguna B. Burst ditutup sesudah 1 detik idle per `(source, user.id)` dan hanya menghasilkan satu TTS untuk burst itu.
3. Klik aksi berbeda mengirim event sesuai SRS masing-masing; tes tidak menganggap ada animasi atau dialog khusus jika implementasi belum memilikinya.
4. Klik kontrol simulator tidak mengirim event TikFinity LIVE. Dalam mode LIVE tombol simulasi dinonaktifkan; interaksi penonton LIVE tetap berasal dari konektor.

## 6. Selisih Implementasi yang Diketahui

- Berkas per tombol membedakan perilaku saat ini dengan target yang diwajibkan; file SRS bukan bukti implementasi sudah selesai.
- Tombol Suka saat ini masih berlabel **Suka ×100** dan satu klik mengirim `LIKE count=100`. Timer burst per pengguna dan antrean TTS terpisah juga belum ada.
