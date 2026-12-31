# S10 · Interaksi penonton melalui TikFinity

**Laporan riset dan spesifikasi usulan · LivePlay Beta 5 · P01–P07**

Acuan kode [197d5ac](https://github.com/intisariapps-com/liveplay-engine/tree/197d5ac). Dokumen ini memisahkan kemampuan penyedia, implementasi sekarang dan rancangan berikutnya. Tidak mengaktifkan pengumpulan data baru.

## 1. Jawaban untuk pemilik warung

**Kita bisa membedakan akun yang berinteraksi jika event membawa ID akun yang valid.** Misalnya, pelanggan A dapat memesan dan pelanggan B dapat menyukai LIVE pada saat yang sama. Like B tidak boleh memperpanjang waktu makan A. Dua akun dengan nama identik tetap dua pelanggan. Satu akun yang berganti nama tetap satu pelanggan selama ID sama.

**Yang diketahui adalah tindakan yang sampai ke aplikasi.** Penonton yang diam mungkin masih menonton, sudah pergi, kehilangan jaringan, atau aktivitasnya tidak diteruskan. Kita tidak memiliki bukti untuk memilih salah satu. ID akun juga tidak membuktikan identitas orang, perangkat atau jumlah orang yang menonton bersama.

Rekomendasi awal untuk Warung Bakso adalah memakai komentar sebagai perintah, menghitung kunjungan sejak pesanan selesai, lalu menguji efek komunitas dari like. Sambutan saat masuk dan statistik penonton memerlukan validasi tambahan. Jangan mengaitkan tempat duduk, prioritas atau skor dengan belanja.

## 2. Cara membaca bukti

| Bukti | Makna |
|---|---|
| Desktop | Nama event disebut di [API TikFinity](https://tikfinity.zerody.one/tiktok/dapi). Belum menjamin isi setiap pesan atau frekuensi pengiriman. |
| Contoh v1 | Nama field dari [contoh konektor v1.1.9](https://github.com/zerodytrash/TikTok-Live-Connector/blob/v1.1.9/README.md#events). Profil datar ini yang dipakai adaptor Beta 5. |
| Implementasi | Ada di [adaptor](https://github.com/intisariapps-com/liveplay-engine/blob/197d5ac/packages/connectors/tikfinity/index.ts), [core](https://github.com/intisariapps-com/liveplay-engine/blob/197d5ac/packages/core/index.ts) dan [game](https://github.com/intisariapps-com/liveplay-engine/blob/197d5ac/games/warung-bakso/play.ts). Tes sintetis tidak menjamin penerimaan di PC tertentu. |
| UAT | Pemilik mengonfirmasi komentar bakso berhasil pada percobaan Windows sebelumnya. Versi Desktop dan paket saat itu belum tercatat. Belum ada validasi per event di Beta 5 pada PC pemilik. |
| Usulan | Ide yang harus melalui pengujian sebelum menjadi aturan produk. |

TikFinity menyatakan tidak berafiliasi dengan TikTok di [halaman produknya](https://tikfinity.zerody.one/). API di sini adalah antarmuka TikFinity Desktop. TikTok, versi Desktop, mode LIVE, hak fitur dan kondisi jaringan dapat memengaruhi apa yang benar-benar diterima.

## 3. Tujuh event yang disebut oleh Desktop

TikFinity Desktop harus berjalan pada PC yang sama. [Contoh JavaScript dari TikFinity](https://tikfinity.zerody.one/downloads/ws_api_example.zip) memakai `ws://localhost:21213/` dengan JSON `{event,data}`. LivePlay memakai `ws://127.0.0.1:21213/`. Tabel ini memuat tujuh nama yang dicontohkan penyedia, tanpa menganggap daftar tersebut lengkap. Field adalah kandidat profil v1.

| Event | Parameter selain identitas | Makna dan batas | Beta 5 dan ide |
|---|---|---|---|
| `chat` | `comment` | Teks satu pesan. Pesan yang sama bisa dikirim dua kali dengan ID berbeda. | Diproses. `bakso` dan `bakso 1` memesan satu porsi. Usulan `keluar` dan `status`. |
| `like` | `likeCount`, `totalLikeCount` | Jumlah dalam pembaruan dan total ruangan. Sebagian pembaruan bisa hilang saat ramai. | Memakai `likeCount` untuk uap. Usulan meter kebersamaan dari like yang teramati. |
| `follow` | Identitas dan ID pesan | Pemberitahuan mengikuti akun. Tidak menjamin masih mengikuti setelahnya. | Diproses. Lampu aktif 10 detik. Usulan satu sambutan per sesi. |
| `gift` | `giftId`, `giftType`, `repeatCount`, `repeatEnd`, `groupId` | Jenis, jumlah kumulatif dan akhir rangkaian hadiah. | Diproses dengan filter ID hadiah. Efek hujan bakso maksimal 10 detik. Tidak menambah skor. |
| `share` | Identitas, `msgId`, kemungkinan `label` | Notifikasi berbagi. Tidak membuktikan penerima, klik, atau jumlah penonton yang datang. | Belum dipetakan. Usulan efek papan warung dengan jeda. Tombol simulator tidak membuktikan dukungan Desktop. |
| `roomUser` | `viewerCount`, `topViewers[]`, kemungkinan `coinCount` per entri | Potret jumlah penonton dan kontributor teratas. Tidak memuat daftar lengkap orang yang hadir. | Belum dipetakan. Cocok untuk grafik keramaian di dashboard, terpisah dari pelanggan aktif. |
| `subscribe` | `subMonth`, `oldSubscribeStatus`, `subscribingStatus` | Pemberitahuan langganan. Arti tiap kode dan periode perlu diuji. | Belum dipetakan. Pertimbangkan lencana sementara hanya jika status bisa diverifikasi. |

**Poin penting.** Jumlah klien WS di terminal LivePlay menghitung halaman lokal yang membuka game atau dashboard. Pelanggan aktif menghitung karakter dalam simulasi. Jumlah penonton LIVE, jika tersedia, berasal dari statistik ruangan. Ketiganya dapat berbeda saat siaran yang sama.

## 4. Kamus parameter dan ketepatan identitas

| Field v1 | Arti | Aturan pemakaian |
|---|---|---|
| `userId` | ID akun sumber | Simpan sebagai teks. Kunci pemain dalam sesi memakai sesi, sumber dan ID. Jangan menggabungkan akun berdasarkan nama. |
| `uniqueId`, `nickname` | Nama akun dan nama tampilan | Beta 5 menggunakan uniqueId. Nama dapat berubah. Saring sebelum ditampilkan atau dibacakan. |
| `msgId` | ID pesan | Deduplikasi berdasarkan sumber dan ID dalam sesi. Bedakan pengiriman ulang dari komentar baru. |
| `timestamp` internal | Waktu aplikasi menerima pesan | Mengukur urutan teramati. Waktu asli penonton menekan tombol belum diketahui. Durasi makan mengikuti jam simulasi. |
| `isModerator`, `isSubscriber`, `userBadges` | Penanda peran saat event terjadi | Opsional. Nilai hilang berarti belum diketahui. Dilarang membuka akses operator dari badge. |
| `followRole`, `followInfo.followStatus`, `followInfo.followerCount` | Metadata hubungan akun | **Terverifikasi di TikFinity Desktop `2.0.0.0` (flat v1, anonim):** event `chat` mengirim `followRole` dan `followInfo.followStatus` dengan nilai `1` untuk follower (2 sampel) dan `0` untuk non-follower (1 sampel). Nilai `2` (friends) belum teramati langsung. **Target P24 belum dipetakan** di `mapTikFinity()`; nilai hilang/asing/konflik harus menjadi `unknown`, dan nilai `2` memerlukan verifikasi sebelum dipakai sebagai bukti follow. |
| `topGifterRank`, `isNewGifter`, `giftName`, `diamondCount`, `receiverUserId` | Metadata hadiah yang mungkin ikut dikirim | Periksa penerima saat multi-host. Jangan menghitung pendapatan atau nilai pencairan dari field ini. |
| `secUid`, `profilePictureUrl`, `userDetails` | ID lain, gambar dan profil | Tidak diperlukan untuk pesanan. Abaikan secara bawaan. |

Empat event personal yang diproses saat ini membutuhkan `msgId`, `userId` dan `uniqueId`. ID berupa string tidak kosong maksimal 128 unit UTF-16 atau bilangan bulat positif yang presisinya aman. Nama akun maksimal 64 dan komentar maksimal 280. Adaptor menolak ID numerik yang presisinya tidak aman. Angka panjang harus dikirim sebagai teks sejak awal. Like dan repeatCount harus bilangan bulat positif yang aman. Statistik ruangan memerlukan skema tersendiri tanpa kewajiban userId.

### Perbedaan versi yang perlu diwaspadai

[Referensi konektor yang lebih baru](https://ttlc.docs.isaackogan.com/events/chat-and-audience/) memperlihatkan `user.id`, `user.displayId`, `user.nickname`, `content` untuk chat serta `count` dan `total` untuk like. Statistik ruangan menampilkan `total`, `totalUser`, `ranks` dan `seats`. Jangan otomatis menyamakan totalUser dengan penonton saat ini. [Referensi hadiah](https://ttlc.docs.isaackogan.com/events/gifts-and-goals/) juga memisahkan gift dari animasi dan sasaran hadiah.

Versi konektor tersebut belum membuktikan Desktop PC pemilik memakai struktur bertingkat. Beta 5 membaca field datar. Jika struktur berubah, gunakan profil terpisah hanya setelah ID pesan, ID akun, satuan dan nilai akhir hadiah dikonfirmasi. Pesan tanpa identitas yang diperlukan tidak boleh memunculkan pelanggan anonim gabungan.

## 5. Pemicu menu TikFinity dan jalur alternatif

[Actions & Events](https://tikfinity.zerody.one/tiktok/actionsandevents) menghubungkan pemicu ke aksi. [Dokumentasi integrasi alat pihak ketiga](https://tikfinity.zerody.one/third-party-api) dan [spesifikasi sumbernya](https://gist.github.com/zerodytrash/1f1b7f8858ed523cb9424d6254299268) mendokumentasikan panggilan dari TikFinity ke aplikasi lokal pada port 8832. LivePlay belum menyediakan layanan tersebut.

| triggerTypeId | Pemicu yang didokumentasikan |
|---|---|
| 1, 2 | Berbagi, perintah chat |
| 3, 4 | Gift dengan nilai minimum, gift tertentu |
| 6, 7 | Bergabung, like atau tap |
| 9, 10 | Follow, berlangganan |
| 11, 12, 13 | Komentar apa pun, emote, aktivitas pertama |

Contoh panggilan `POST /api/features/actions/exec` berisi `categoryId`, `actionId` dan `context`. Contoh context berisi `triggerTypeId`, `userId`, `username` dan `coins`. Tidak semua pemicu dijamin membawa semua parameter, ID pesan atau isi chat. Placeholder seperti `{username}`, `{comment}`, `{giftname}`, `{likecount}`, `{repeatcount}` dan `{submonth}` bergantung pada jenis aksi. Jangan memakai nama placeholder sebagai kontrak JSON.

Menu juga mencantumkan filter per pengguna, moderator, follower, subscriber, top gifter, level anggota tim atau poin TikFinity. Tersedia pilihan pemicu seperti stiker, raid dan pembelian TikTok Shop di antarmuka yang ditinjau. Ketersediaan akun, detail isian dan penerusan ke port 21213 belum terkonfirmasi. Data pembelian tidak diperlukan oleh game.

**Batas sumber.** Konektor mendokumentasikan `member` untuk notifikasi bergabung serta event lain seperti `emote`, `questionNew`, `linkMicBattle` dan `streamEnd` pada versi tertentu. Uji dulu apakah Desktop meneruskannya. Jangan menganggap `member` sebagai pelanggan, `first activity` sebagai waktu masuk atau `streamEnd` sebagai keluarnya seorang penonton. Jangan memproses satu tindakan dari dua jalur sekaligus. Jika integrasi tambahan dipilih, isolasikan dari API operator, batasi ke aksi kosmetik yang diizinkan dan jangan membuka CORS kontrol LivePlay.

## 6. Analisis perilaku per akun

| Pertanyaan | Jawaban yang dapat dipertanggungjawabkan | Aturan usulan |
|---|---|---|
| Siapa baru datang? | Aktivitas pertama yang diterima dari satu ID dalam sesi. Waktu masuk sebenarnya bisa lebih awal. | Sapa sekali setelah interaksi valid. Catat `firstObservedAt`. |
| Siapa pelanggan lama? | Akun dengan minimal satu pesanan selesai pada sesi ini. | Tandai pelanggan kembali saat pesanan berikutnya diterima. Jangan simpulkan riwayat lintas LIVE setelah reset. |
| Siapa hanya memberi like? | Di antara pesan yang diterima, akun ini hanya teramati mengirim like. | Hitung kontribusi yang teramati, tanpa menganggap semua tap diterima. |
| Siapa sering berkomentar? | Jumlah pesan berbeda dari ID yang sama dalam jendela waktu. | Pisahkan jumlah pesan, perintah valid, pesanan diterima dan pesanan selesai. |
| Siapa spam? | Frekuensi atau pengulangan yang teramati. Niat tidak diketahui. | Batasi aksi per ID, jangan menghukum pesan yang diputar ulang saat reconnect. |
| Siapa masih menonton atau sudah pergi? | Tidak dapat ditentukan dari keheningan, turunnya viewerCount atau tidak muncul di daftar teratas. | Gunakan batas waktu permainan. Jangan menandai akun keluar dari LIVE. |
| Apakah satu orang menggunakan dua akun? | Tidak dapat disimpulkan. | Dua ID berbeda tetap dua akun. Jangan menebak identitas dari nama atau foto. |

### Contoh jejak sintetis

Kondisi awal simulator logika dengan sumber pesan TikFinity tiruan, sesi berjalan, aturan bawaan, nama tampilan sengaja dibuat sama. Huruf A dan B adalah ID buatan.

| Urutan | Masukan | Hasil yang diperiksa di Beta 5 |
|---|---|---|
| 1 | A, pesan a1, bakso | Satu pesanan diterima. |
| 2 | A, pesan a1 diputar ulang | Duplikat, antrean tetap satu. |
| 3 | A, pesan baru a2, bakso | Pemain masih aktif. Tidak ada porsi tambahan. |
| 4 | B, pesan b1, bakso | Pesanan kedua diterima meski label akun sama. |
| 5 | B memberi 5 like, A melakukan follow | Uap dan lampu merespons. Tidak menambah skor pelanggan. |
| 6 | B, gift tipe 1, jumlah 3, pesan sementara lalu akhir lalu akhir ulang dengan ID pesan baru dan groupId sama | Sementara diabaikan, akhir diterima, akhir ulang ditolak. |
| 7 | 25 detik simulasi berlalu | Dua akun masing-masing mendapat satu poin. |

Contoh tambahan untuk rancangan S08. Jika A dan B sama-sama duduk lalu B mengetik `keluar`, hanya pesanan aktif milik B yang boleh berubah. Pesan B menyebut nama A tetap milik B. Jika A diam sampai tenggat, karakter A meninggalkan kursi sesuai jam game. Kalimat host sebaiknya merujuk pada waktu makan. Jangan mengklaim A telah meninggalkan siaran. Beta 5 belum menerapkan perintah ini.

## 7. Persyaratan untuk implementasi berikutnya

| ID | Komponen | Perilaku yang diharapkan dan cara menerima hasil |
|---|---|---|
| S10-01 | Adaptor | Catat secara agregat jumlah frame per jenis yang dikenal, format datar atau bertingkat, kolom wajib hilang, ditolak dan tidak didukung. Jangan simpan JSON mentah. Uji field kosong dan ID lebih besar dari presisi aman. |
| S10-02 | Core | Kunci akun = sessionId + source + userId. Kunci pesan = sessionId + source + msgId. Tes dua ID bernama sama, satu ID berganti nama dan replay. Beta 5 mengisolasi sumber melalui mode sesi. Pertahankan pemisahan ini. |
| S10-03 | Statistik | Simpan metrik yang dibutuhkan di RAM per sesi. Pisahkan waktu aktivitas terakhir yang teramati, komentar terakhir dan waktu mulai duduk. Hapus saat reset. Batasi jumlah akun tersimpan dan jangan menghapus pesanan aktif ketika membersihkan data statistik. |
| S10-04 | Like | Jumlahkan likeCount dari pesan valid yang unik. Jangan menjumlahkan totalLikeCount antarframe. Jika jumlah total naik sementara ID pengirim tidak diketahui, tampilkan sebagai agregat ruangan saja. |
| S10-05 | Gift | Untuk giftType 1, pakai repeatEnd true, groupId dan repeatCount akhir. Contoh 1, 2, 3, 3 akhir menghasilkan tiga unit dengan satu efek. Tanpa akhir, jangan tebak jumlah. Tipe lain memakai msgId sebagai ID rangkaian dalam Beta 5. |
| S10-06 | Statistik ruang | Pisahkan aliran `roomUser` dari event pemain. Simpan nilai terbaru beserta waktu pengamatan. Data hilang ditampilkan sebagai belum tersedia. Angka nol hanya ketika sumber melaporkan nol. |
| S10-07 | Warung | Hanya pesanan valid memunculkan pelanggan. Terapkan FIFO, batas aktif dan satu pesanan per akun. Semua perintah pemain memakai ID pengirim. Tolak perintah lama setelah reset, termasuk saat jeda. |
| S10-08 | Dashboard | Pisahkan status Desktop tersambung, waktu event terakhir, status sesi dan pesanan diterima. Tampilkan alasan penolakan secara agregat. Jangan menampilkan status TikTok LIVE aktif semata-mata dari soket lokal. |
| S10-09 | Privasi dan kontrol | Simpan hanya data untuk fungsi sesi. Saring teks sebelum tampil. Jangan bacakan komentar mentah, simpan token, tulis ID penonton ke log atau eskalasi hak operator dari chat. Audit overlay sebelum menambah statistik per akun. |
| S10-10 | Pemulihan | Uji pengiriman ulang setelah putus-sambung dan kehilangan pesan. Bedakan duplikat dan pemain masih aktif. Jangan menjanjikan rekonstruksi event yang tidak tiba. |

**Batas yang sudah ada.** Core menyimpan 4.096 kunci pesan dan 4.096 kunci rangkaian terakhir per sesi. Kunci rangkaian mencakup sumber, akun, streakId dan giftId. Pesan yang telah keluar dari jendela tersebut bisa lolos lagi. Papan skor dibatasi 30 entri dan tidak cukup untuk riwayat seluruh akun. Beta 5 mengirim nama dan ID pelanggan ke klien lokal melalui snapshot game. Statistik perilaku baru tidak perlu ikut dikirim ke overlay.

### Contoh ukuran untuk dashboard

- **Akun berinteraksi** dihitung dari jumlah ID berbeda pada event personal yang diterima dan lolos validasi serta deduplikasi selama sesi. Angka ini bukan jumlah penonton LIVE.
- **Akun pemesan** dihitung dari ID berbeda dengan minimal satu pesanan diterima. Contoh 12 akun memesan dari 40 akun berinteraksi berarti 30% dari akun yang teramati berinteraksi memesan. Jika penyebut kosong tampilkan tanda pisah.
- **Pelanggan kembali** dihitung dari ID yang melakukan pesanan baru setelah menyelesaikan pesanan pertama. Dua pesan saat masih aktif tidak dihitung.
- **Waktu tunggu** diukur dengan jam simulasi dari pesanan diterima sampai dilayani. Waktu jeda tidak masuk. Laporkan pesanan yang masih menunggu secara terpisah.
- **Like teramati** dan **total ruangan** ditampilkan terpisah. Penurunan atau reset total ruangan tidak boleh mengurangi skor pemain.

## 8. Prioritas dan uji penerimaan Windows

**P0** validasi format dan diagnosis per event. **P1** ukur pesanan berulang, alasan ditolak dan waktu tunggu. **P2** uji statistik ruangan dan share tanpa memengaruhi antrean. **P3** tinjau join, subscribe, lencana, emote dan jalur pihak ketiga jika ada manfaat jelas. S08 tetap mengikuti syarat stabilisasi. S10 tidak mengaktifkan tugas S07.

Gunakan akun uji dengan izin dan data tiruan. Jangan membeli gift atau subscription demi pengujian. Jika fitur tidak bisa diuji, tandai belum terverifikasi. Alat diagnosis Beta 5 berfokus pada komentar. Pemeriksaan skema baru memerlukan alat diagnostik S10-01 atau pemeriksaan lokal terbatas tanpa menyimpan nilai pribadi.

| Uji | Langkah | Kriteria |
|---|---|---|
| T01 | Catat versi TikFinity Desktop, LivePlay, mode dan jam. Periksa Desktop terhubung ke siaran yang benar. | Bedakan tersambung ke Desktop dari benar-benar menerima pesan. |
| T02 | Dua akun uji mengirim bakso, ulangi saat aktif lalu setelah selesai. | Dua pelanggan terpisah, satu pesanan per akun saat aktif, skor sekali per pesanan selesai. |
| T03 | Uji like dalam beberapa kelompok, lalu follow dan share bila tersedia. | Catat event yang muncul dan tipe field. Like boleh tidak lengkap. Share tidak menghasilkan pelanggan. |
| T04 | Putar fixture hadiah tunggal dan rangkaian beserta duplikat. | Hanya satu efek per akhir yang sah. Fixture membuktikan logika, bukan pengiriman nyata. |
| T05 | Amati perubahan keramaian serta akun uji bergabung, diam dan pergi. | Catat apakah roomUser atau member benar-benar muncul. Tidak ada kesimpulan keluar individu dari perubahan total. |
| T06 | Putuskan dan sambungkan Desktop dalam kondisi uji aman. Ulangi setelah reset menggunakan pesan sintetis. | Tidak ada skor ganda dalam jendela deduplikasi. Pesan dengan ID sesi lama ditolak bila ID lama tersedia. |
| T07 | Uji pesan bertingkat, ID tidak aman, parameter hilang dan event asing. | Game tetap berjalan, format asing tidak menjadi pelanggan dan ringkasan tidak memuat identitas. |
| T08 | Jika ada notifikasi langganan atau emote yang sah, identifikasi jenis dan kolom yang tersedia. | Aktifkan hanya fitur yang punya bukti pada versi target. Tidak ada akses operator dari badge. |

Format laporan anonim yang disarankan untuk setiap percobaan

```text
Versi Desktop / LivePlay   ... / ...
Skenario dan sumber        T02, akun uji / fixture
Jenis dan bentuk           chat, datar / bertingkat / tidak muncul
Kolom dan tipe             userId string, msgId string, comment string
Hitungan                   diterima ..., ditolak ..., duplikat ...
Hasil                      lulus / gagal / belum diuji
Catatan                    alasan tanpa nama, isi pesan, ID, URL pribadi atau token
```

**Keputusan desain.** Mulai dari event yang sudah terbukti berguna. Pertahankan fungsi host saat sepi sesuai S09. Tambahkan sinyal baru hanya setelah menguji versi target. Tidak ada jaminan bahwa penggunaan TikFinity membuat siaran memenuhi syarat rekomendasi atau monetisasi TikTok.
