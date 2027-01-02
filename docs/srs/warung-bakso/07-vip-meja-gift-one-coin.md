# Warung Bakso 07 — Akses Meja VIP dari Enam Gift Unggulan

> **Status:** Implementasi simulator tersedia; tes unit, build, dan audit interaksi lulus. UAT visual pemilik masih diperlukan.
> **ID Spesifikasi:** `WB-VIP-SEAT-1COIN`, `WB-VIP-SEAT-ALL-6-GIFTS`, `WB-VIP-ORDER-AT-SEAT`, `WB-VIP-WEATHER-FASTLANE`, `WB-GIFT-ENTRY` · PRD `P19`, `P22`
> **Terkait:** [Gameplay/meja](01-gameplay-alur-antrean-meja.md), [parser dan vote cuaca](02-parser-chat-interaksi-cuaca.md), [gift](03-gift-6tier-hype-dan-animasi-3d.md), [PRD P19](../../PRD.md).

## 1. Tujuan dan Batas

Enam gift unggulan—Mawar, Parfum, Donat, Corgi, Galaxy T5, dan TikTok Universe T6—memberi pengirim jalur pelanggan VIP yang terlihat dan dapat digunakan dari meja. Komentar untuk bermain tetap gratis; gift memberi hak duduk dan jalur cepat cuaca, bukan order/mangkuk gratis. Hak duduk bersifat sementara di state sesi game, bukan saldo atau hak permanen di database.

> **P24:** Hak VIP tidak mengecualikan syarat follow setelah dua order Bakso yang diterima dalam satu sesi. Prioritas layanan order menunggu ialah VIP → follower non-VIP → lainnya, FIFO per kelompok. Gift tidak boleh dijelaskan sebagai cara menghapus syarat follow. Lihat [SRS order follow](28-follow-gated-order-dan-prioritas.md).

Identitas VIP menggunakan pasangan sumber event dan `user.id`, bukan username. Gift harus lolos resolver katalog dan deduplikasi event yang sudah digunakan sistem. Hanya kunci katalog `rose`, `parfum`, `donat`, `corgi`, `galaxy`, dan `universe` yang dapat membuka VIP; gift lain pada tier sama tidak memenuhi syarat. Durasi per unit T1–T6 adalah `30.000`, `60.000`, `90.000`, `180.000`, `300.000`, dan `600.000 ms`. `count` mengalikan tambahan, saldo dibatasi maksimum `1.800.000 ms`, dan tier mengikuti koin aktual yang sudah divalidasi resolver.

Hak VIP **tidak memerlukan mode gift baru** dan berjalan terpisah dari `giftMode` yang sedang dipilih. Setiap gift memicu satu receipt dan satu adegan; enam gift unggulan juga memberi hak VIP serta poin pribadi. Gift VIP tidak mengakibatkan pesanan atau mangkuk gratis. ID mode tersimpan `v4-hype` tetap dikenali untuk kompatibilitas Buku Menu, tetapi Tangki Hype bersama sudah dihapus. Mode `v3-legacy` tetap dikenali. Hitungan koin, gift, receipt, dan efek pribadi tidak boleh digandakan atau hilang.

## 2. Masa Akses dan Kursi

- Saat penonton belum aktif di warung, salah satu dari enam gift membuat satu pelanggan VIP. Jika kursi bersih tersedia, karakter langsung mengambil jalur berjalan ke kursi; jika kursi penuh, karakter menunggu pada antrean VIP FIFO. Gift tidak menghitung order tersaji atau menambah mangkuk.
- Setiap gift unggulan **menambahkan** durasi sesuai tier dan jumlah unit ke sisa akses, sampai cap 1.800 detik. Saldo tidak di-reset. Gift setelah akses habis dapat membuka sesi akses baru.
- Timer akses hanya berkurang saat VIP sudah duduk. Waktu menunggu kursi tidak menghabiskan hak duduk. Jeda simulasi membekukan timer; waktu sesi tidak berkurang saat game dijeda.
- Bila kursi bersih tersedia dan koki tidak sedang memeriksa/membersihkan meja itu, karakter VIP berjalan menuju kursi tanpa menunggu order reguler. Bila kursi penuh, VIP menunggu FIFO sebelum antrean pelanggan reguler. VIP tidak boleh mengambil kursi dari pelanggan yang sedang duduk dan tidak memotong pesanan `ORDERING`/`RECEIVING` yang sudah berlangsung.
- Saat kursi dibebaskan, VIP yang menunggu dipilih sebelum pelanggan reguler berikutnya. Jika beberapa VIP menunggu, urutannya FIFO berdasarkan event gift pertama yang membuat mereka menunggu; gift susulan hanya menambah waktu dan tidak mengubah posisi.
- `KELUAR` membatalkan sisa akses/pesanan VIP dan melepas kursi segera. Jika receipt/adegan gift pengirim masih aktif atau menunggu antrean, karakter tetap sebagai guest presentasi sampai adegan terkait selesai, kemudian keluar; tanpa adegan tertunda karakter langsung memakai animasi keluar. Akses yang mencapai nol melakukan pamit otomatis dengan aturan sama.
- Jika sesi LIVE menutup pesanan atau game di-reset/diakhiri, hak meja tidak dapat menahan penutupan sesi. State akses tidak dipulihkan dari SQLite setelah restart.

## 3. Pesan Bakso dari Meja VIP

- Saat duduk dan akses aktif, komentar yang sudah dikenali parser sebagai pesanan bakso (`BAKSO`, `BASO`, pesanan alami, serta varian `PEDAS`, `JUMBO`, atau `KOMPLIT`) meminta koki mengantar satu pesanan ke kursi VIP tersebut. Variasi pesanan diteruskan ke mangkuk, label pesanan, dan dialog layanan.
- Komentar yang tidak cocok dengan parser pesanan tidak dianggap sebagai pesanan. Interaksi lain tetap mengikuti aturan parser yang ada.
- Untuk mencegah duplikasi animasi, satu VIP hanya boleh memiliki satu pesanan meja yang sedang diproses. Pesanan tambahan yang valid masuk antrean kecil per VIP, urut FIFO; satu pesanan tidak boleh menggandakan pelanggan atau kursi.
- Jika VIP masih menunggu kursi, pesanan valid boleh disimpan satu kali sebagai pesanan awal dan koki mengantarnya setelah VIP mendapat kursi. Pesanan tambahan menunggu urutan yang sama.
- Layanan meja memakai animasi koki mengambil mangkuk, berjalan ke meja/kursi VIP dengan mangkuk menempel pada tangan, melakukan handoff di meja, lalu kembali. Sebelum handoff, state VIP belum `served` dan meal meja tidak terlihat. Pada handoff, bowl tangan hilang, bowl meja muncul, dan state `served` diset satu kali; gift tetap memainkan receipt/adegan gift dan tidak memotong siklus antar mangkuk yang sudah berjalan.
- Setelah order VIP aktif, Koki menyiapkan pesanan selama 10 detik waktu game sebelum lintasan antar 4 detik dimulai. TTS `VIP_ORDER/received` tetap memberi kabar order masuk; persiapan membuka waktu untuk sintesis/pemutaran audio sementara Hero menyorot Koki dan VIP. Akses VIP tetap berkurang selama persiapan karena pelanggan masih duduk.
- Delivery lintasan 4 detik tidak mengikuti `serveIntervalSec` pada Gameplay. Marker handoff berada pada `5/11` lintasan (sekitar 1,82 detik setelah lintasan dimulai); pencatatan skor, served, dialog `VIP_ORDER/served`, dan handoff kamera terjadi di marker itu, sedangkan Koki memakai sisa lintasan untuk pulang. Sajian VIP tidak memulai jeda reguler berikutnya. Cooldown order baru per penonton tidak menahan tambahan order pelanggan VIP aktif; batas antrean VIP dan gate follow tetap berlaku. Untuk Mawar 30 detik, hitung total 10 detik persiapan + 4 detik delivery per order yang mulai; timer terus berkurang selama duduk.
- Adegan gift dan layanan meja adalah dua keluaran dari event yang sama: keduanya harus tercatat sekali. Jika keduanya memakai area visual/kamera yang sama, urutkan atau gabungkan cue tanpa membuang receipt, mempercepat ulang timer, atau mengulang mangkuk.

## 4. Jalur Cepat Komentar Cuaca

- Target yang dapat dipilih satu komentar per event: `PAGI`, `SIANG`, `SORE`, `MALAM`, `HUJAN`, dan `PETIR` (mengikuti alias yang diterima `parseWeatherVote`).
- Bila VIP sedang **duduk** dan hak aksesnya masih aktif, satu pilihan cuaca valid dari VIP langsung mengaktifkan `weatherOverride` selama 30 detik pada mode ambience `auto`; tidak perlu tiga voter.
- Jalur VIP hanya melewati ambang tiga voter. Cooldown global cuaca 45 detik tetap berlaku sebagai anti-spam. Saat cooldown aktif, pilihan tidak mengubah cuaca dan memberi umpan balik cooldown yang jelas.
- Satu komentar hanya boleh memilih satu target cuaca. Komentar yang mengandung beberapa target berbeda, misalnya `HUJAN MALAM`, ditolak sebagai ambigu; komentar terpisah dibutuhkan.
- Saat VIP menunggu kursi, sudah keluar, akses habis, atau berada di luar warung, ambang konsensus biasa tetap berlaku: tiga voter unik memilih target yang sama.
- Perintah selain pilihan cuaca tidak memperoleh bypass umum. `BERSIH`, emote, vote, dan aturan lain tetap mengikuti parser serta cooldown masing-masing.

## 5. Umpan Balik dan Animasi

- Receipt gift menyebut bahwa pengirim memperoleh akses VIP meja dan durasi yang ditambahkan. Nameplate karakter menandai status dengan mahkota/nama, lalu badge kedua `VIP · MM:SS`. Sisa menit dan detik berasal dari `vipRemainingMs` pada snapshot authoritative; detik dibulatkan ke atas agar sisa pecahan detik tidak tampak habis lebih awal. Rentang saldo yang berlaku adalah `00:01`–`30:00`.
- Timer tetap terlihat selama VIP menunggu, berjalan turun hanya ketika duduk, dan berhenti saat simulasi dijeda karena snapshot authoritative tidak mengurangi saldo. Saat keluar atau saldo mencapai nol, state VIP dihapus dan badge hilang bersama nameplate VIP.
- Badge memakai angka tabular dan kapsul kontras di baris kedua nameplate. Pengukuran lebar/tinggi label yang sudah ada tetap mengikutsertakan badge untuk safe-zone dan penyelesaian tumpang tindih pada viewport 9:16.
- Adegan prioritas menunjukkan karakter masuk jalur VIP. Ketika kursi kosong, koki menyapa/menandai VIP dan karakter menuju kursi. Adegan order dari meja menunjukkan koki membawa mangkuk langsung kepada pelanggan, bukan ke konter.
- Untuk semua gift, adegan efek menunggu karakter pengirim masuk frame dan tertaut pada sumber + ID penonton. Pengirim bergerak ke area tengah selama efek berjalan, termasuk VIP yang sedang duduk; VIP kembali ke kursi setelah adegan. Enam gift unggulan tetap menambah akses sesuai tier/count/cap; animasi tidak menunda atau menggandakan penambahan waktu. Detail guest presentasi sementara dan batas antrean ada di [Modul 8](06-payment-dine-dash.md#5-urutan-masuk-dan-adegan-gift-wb-gift-entry).
- Saat durasi diperpanjang, indikator timer berubah dan receipt menyebut tambahan yang berhasil diterapkan. Pada `KELUAR`/habis waktu, karakter berdiri, berpamitan, dan keluar melalui jalur aman; label dan kursi dibersihkan setelah fase keluar dimulai sesuai aturan kursi.
- Jalur cepat cuaca menampilkan nama VIP, cuaca terpilih, serta durasi override. Jika cooldown menolak permintaan, jangan menampilkan bahwa cuaca berhasil berubah.

## 6. Kriteria Penerimaan

1. Enam gift unggulan memetakan ke T1–T6 dan menambah 30/60/90/180/300/600 detik per unit; count berlaku dan saldo tidak melewati 1.800 detik. Gift lain pada tier sama tidak membuka VIP.
2. Gift yang memberi akses VIP tetap menambah skor pribadi dan statistik gift/koin, membuat satu receipt dan satu adegan gift langsung, tetapi tidak memberi order/mangkuk gratis. Snapshot Warung Bakso tidak memiliki Tangki Hype bersama.
3. Akses tidak berkurang saat VIP menunggu kursi atau game dijeda; berkurang saat duduk. `KELUAR` membatalkan akses segera.
4. Kursi penuh tidak menghilangkan gift: VIP menunggu di depan antrean reguler, tanpa mengusir pelanggan dan tanpa memotong layanan aktif.
5. Pesanan valid saat duduk mengantar mangkuk ke kursi VIP dan tidak membuat duplikat pelanggan/kursi. Pesanan berturut-turut mengikuti antrean pesanan VIP.
6. Satu target cuaca dari VIP duduk mengaktifkan cuaca pada satu komentar ketika cooldown siap; voter biasa tetap butuh tiga orang unik.
7. Cooldown tetap melindungi perubahan cuaca; komentar ambigu dan target tidak valid tidak mengubah suasana.
8. Semua animasi, label VIP, timer, dan receipt menghilang dengan benar setelah keluar/timeout, reset, sesi ditutup, atau reconnect.
9. Nameplate menampilkan `VIP · MM:SS` dari saldo snapshot (contoh `VIP · 00:30`, `VIP · 01:00`, `VIP · 30:00`); sisa pecahan detik dibulatkan ke atas. Timer tidak bergerak saat antre/jeda, turun saat duduk, dan badge diukur dalam safe-zone 9:16.

## 7. Catatan Implementasi

Implementasi menyimpan hak akses, prioritas antrean, timer, pesanan, animasi VIP, dan delivery di state sesi/snapshot; tidak ada tabel database baru. Helper VIP berada di `games/warung-bakso/vip.ts`, HUD antrean di `apps/renderer-warung-bakso/hud.ts`, dan lintasan/rig koki di `apps/renderer-warung-bakso/chef.ts`. Gift mempertahankan visual katalog aslinya; tier akumulasi berjalan sebagai animasi personal terpisah. Runtime VIP ikut dikemas melalui `packaging/stage.ts`.

## 8. Dialog VIP dari Bank S.A.N.J.U.N.G. (`WB-VIP-DIALOGUE`)

- Dialog database membedakan tiga momen: akses meja VIP mulai/bertambah, pesanan VIP diterima atau berhasil diantar, dan akses VIP berakhir/penonton keluar.
- Ucapan akses menyebut nama dan tambahan waktunya; ucapan pesanan menyebut nama dan varian bila tersedia. Ucapan sajian hanya dipicu setelah delivery dinyatakan berhasil, bukan saat komentar baru masuk.
- Perpanjangan gift beruntun tetap satu ucapan ringkas dan tidak membuat akses/gift dihitung dua kali. Antrean VIP penuh atau komentar tidak valid tidak boleh mendapat ucapan seolah pesanan diterima.
- Dialog VIP memakai SQLite dan aturan V5, sanitasi, seleksi anti-repetisi, serta Interaction Director yang ada. Event gift tetap memakai dialog kategori gift bila bukan salah satu dari enam gift unggulan pemberi akses VIP.
- Dialog exit/timeout hanya muncul ketika akses memang berakhir; perubahan sesi/reset tidak membuat klaim bahwa penonton keluar manual.
- Seed baru masuk secara aditif (`INSERT OR IGNORE`); entri operator dan data lokal yang sudah tersimpan tidak ditimpa atau dihapus.

### Kriteria penerimaan dialog VIP

1. Membuka akses, memperpanjang akses, menerima pesanan VIP, menyelesaikan delivery, dan mengakhiri akses memakai momen/kategori yang tepat.
2. Pesanan VIP penuh/ditolak tidak mengucapkan pesanan diterima; delivery yang gagal atau terputus tidak memicu ucapan sajian sukses.
3. Tidak ada ucapan ganda dari satu event gift atau pesanan; speaker, event ID, dan giliran bicara tetap mengikuti pipeline TTS saat ini.
4. Seed kategori tersedia di SQLite baru dan ditambahkan ke database lama tanpa menghapus preset, log, ataupun dialog operator.

## 9. TODO Perbaikan Visual VIP yang Teramati

- [x] **WB-VIP-ORDER-AT-SEAT:** Koki menapaki bibir konter keluar menuju lorong luar `x=±3.85`, mengitari gerobak ke sisi meja VIP, lalu kembali melalui lintasan yang sama. Waypoint berada di luar badan gerobak saat menuju meja.
- [x] **WB-VIP-ORDER-AT-SEAT:** Rig koki punya kaki dan sepatu; ayunan kaki aktif saat berjalan dan berhenti saat koki menaruh mangkuk.
- [x] **WB-VIP-SEAT-1COIN:** Kartu antrean tetap dirender pada jumlah nol dengan teks `Belum ada antrean`, lalu memuat nomor/nama saat ada pelanggan menunggu.
- [x] **WB-VIP-SEAT-1COIN:** Posisi tetap pada safe zone 9:16 (`left: 6%`, `bottom: 13%`, `width: 40%`) dan sejajar dengan kartu Sultan; aturan itu diperiksa tes CSS.
- [x] **WB-VIP-SEAT-ALL-6-GIFTS:** Badge timer nameplate memakai format `VIP · MM:SS`, angka tabular, dan kapsul kontras; waktu diformat dari `vipRemainingMs` authoritative dengan pembulatan ke atas.
- [ ] **UAT pemilik:** Periksa preview Dashboard/siaran uji untuk memastikan gerak naik-turun melalui bibir konter terlihat wajar, kaki tidak tertutup konter, dan kartu antrean tidak bertabrakan dengan elemen UI pada perangkat sasaran.

**Kriteria implementasi:** Tes renderer membuktikan waypoint luar gerobak dan gerak kaki; tes HUD membuktikan kartu kosong/terisi dan anchor safe zone; build, paket, serta audit interaksi simulator kedua game lulus. UAT visual tetap terbuka dan belum membuktikan kompatibilitas siaran LIVE.

## 10. Akses Meja VIP 30 Detik dari Energi Like Pribadi (`WB-VIP-ENERGY`)

- **Tabel SQLite:** `user_session_energy(game_id, source, session_id, user_id)` menyimpan `likes`, `energy`, `vip_unlocks`, `follower_bonus_given` *(target)*, dan `updated_at`. Setiap sesi baru otomatis dimulai dari **`0` energi** (isolasi `source` dan `session_id`).
- **Implementasi runtime saat ini (energi pribadi yang sudah ada):**
  - `VIP_LIKES_PER_ENERGY = 10` (10 like pribadi = `+1` energi; sisa like tetap tersimpan sehingga tap satuan tidak pernah hilang).
  - `VIP_ENERGY_COST = 15` (setara 1 Gift Rose `1 koin × 15 energi` = `150 like` per pembukaan VIP).
- **Perilaku:** saat ambang energi tercapai dan sesi sedang aktif, energi dipotong secara atomik, `vip_unlocks` bertambah `+1`, dan penonton memperoleh **akses meja VIP `+30 detik`** lewat mekanisme VIP yang sama (`vip = true`, prioritas antrean, pesanan dari meja, fast-lane cuaca, timer berjalan saat duduk). Enam gift unggulan memberi durasi tier sesuai Bagian 1. Konsumsi energi dibatasi oleh kapasitas sisa sampai cap 1.800 detik; energi yang belum dapat ditukar tetap tersimpan.
