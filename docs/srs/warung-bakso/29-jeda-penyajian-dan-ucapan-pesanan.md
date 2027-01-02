# SRS 29 — Jeda Penyajian dan Ucapan Pesanan Warung Bakso

> **ID:** `WB-SERVE-INTERVAL-TTS`, `WB-SERVE-CAMERA` · **PRD:** `P25`, `P26` · **Status:** shot kamera dan jeda antar penyajian diterapkan; ucapan kuota masih rancangan · **Game:** `warung-bakso`
> Dokumen ini memisahkan fakta implementasi dari rancangan agar aturan tambahan dapat dibahas tanpa mengubah arti perilaku yang sudah berjalan.

## 1. Tujuan dan batas

Memetakan dari order diterima sampai disajikan, jeda antar sajian, TTS terkait order, gate follow, serta kondisi yang dapat menunda atau melewati ucapan. Bagian ucapan kuota tetap rancangan.

Istilah **penyajian reguler** berarti pelanggan reguler berhasil mendapat kursi dan transisi `RECEIVING → WALK_TO_SEAT`. **Penyajian order VIP** berarti satu item antrean order VIP selesai melalui `tickVipDelivery()`. Keduanya adalah jalur state yang berbeda saat ini.

## 2. Fakta aktual yang sudah ada

### 2.1 Penerimaan order dan jeda per penonton

1. Pesan diurai menjadi order dan diperiksa terhadap sesi yang masih menerima order, identitas penonton, kapasitas, serta status pelanggan aktif.
2. Untuk penonton yang belum memiliki pelanggan aktif, `nextOrder` memeriksa cooldown per `user.id`. Jika belum lewat, event diabaikan dan penjelasan cooldown dapat diberikan.
3. Sesudah lolos pemeriksaan cooldown, `orderGate.accept()` memeriksa jatah order non-follower. Jika diterima, cooldown baru disimpan sebagai waktu jatuh tempo `clock + preset.cooldown × 1000`.
4. Pelanggan baru berjalan melalui `SPAWN` (1 dtk) → `WALK_TO_QUEUE` (2 dtk) → `WAITING` → `ORDERING` (2 dtk) → `RECEIVING` (1 dtk). Kecepatan fase dapat dipengaruhi rush/turbo.
5. Pada `RECEIVING`, bila koki sedang inspeksi atau tidak ada kursi yang dapat digunakan, transisi menunggu. Setelah berhasil, pelanggan mendapat kursi dan memasuki fase persiapan penyajian 10 dtk; skor/order baru dilaporkan pada marker handoff, lalu pelanggan berjalan ke kursi (2 dtk).

`Jeda pesanan (detik)` adalah cooldown **per penonton untuk masuk dengan order baru**. Ini bukan timer bersama di antara penyajian dua pelanggan. Cabang pelanggan aktif diperiksa lebih dahulu: pelanggan reguler mendapat jawaban `ORDER_ACTIVE` dengan pembatas balasan 20 dtk; pelanggan VIP dapat menambah antrean order VIP (maksimum 3). Karena itu cooldown tersebut tidak mengatur order lanjutan pelanggan aktif.

### 2.2 Urutan layanan yang berlaku

- Jalur reguler tidak memulai pelanggan `ORDERING` baru selama ada pelanggan dalam fase `ORDERING` atau `RECEIVING`.
- Di antara pelanggan reguler yang menunggu, `nextWaitingOrder()` memilih follower terverifikasi lebih dulu, lalu penonton non-NPC, lalu kandidat tersisa; urutan dalam kelas yang sama mengikuti urutan array.
- Pemanggil di `play.ts` memberi helper daftar pelanggan non-VIP. VIP tidak ikut seleksi reguler karena punya lane layanan sendiri.
- `startVipDelivery()`/`tickVipDelivery()` mengatur order VIP yang sedang makan. Satu order VIP memerlukan 10 dtk persiapan lalu 4 dtk delivery; mangkuk dan hitungan order baru dikomit pada handoff.
- Jalur VIP dan reguler memiliki scheduler masing-masing tetapi memakai satu shot layanan agar animasi tidak tumpang-tindih. `serveIntervalSec` hanya menahan pelanggan reguler nyata di `RECEIVING`; NPC boleh mulai segera sesudah slot shot kosong, tanpa menunggu jeda pelanggan. NPC tetap memakai shot serial yang sama. Delivery VIP yang duduk juga tidak menunggu jeda reguler. Sukses VIP maupun NPC tidak memulai ulang jeda pelanggan nyata. Jeda tidak mengatur selisih waktu ucapan TTS.
- Ketika shot Hero layanan aktif, renderer memusatkan framing pada Koki dan pelanggan target. Pelanggan lain dalam fase antre tidak disembunyikan: hingga 10 avatar diposisikan sementara di luar frustum Hero. Setelah shot selesai, posisi antre normal dipulihkan lewat target gerak renderer. Data fase, urutan antre, dan kartu HUD tidak berubah.
- `serveIntervalSec` bawaan `0`, rentang `0–120` bilangan bulat. Sajian reguler pertama langsung boleh selesai. Setelah tiap sajian pelanggan nyata sukses, waktu sukses itu menjadi awal interval berikutnya; handoff NPC tidak mengubah acuan ini. Saat sesi dijeda, jam game tidak maju. Mengubah angka di Gameplay berlaku langsung terhadap waktu sukses pelanggan nyata terakhir; mengganti sesi/reset membersihkan riwayat waktu.

### 2.3 Gate follow yang berlaku

`nonFollowerOrderLimit` mendukung `0`, `2` (default), atau `unlimited`. Counter dipisah menurut sumber, sesi, dan user. Status following lolos batas; mode unlimited tidak membatasi order. Bila status tidak diketahui pada LIVE, order non-follower tidak dianggap follower. Pemeriksaan dijalankan saat order baru diterima, termasuk order VIP baru.

Penolakan `follow_required` memanggil `BAKSO_FOLLOW_REQUIRED` paling sering sekali per 15 dtk untuk pasangan sumber/penonton. Saat ini pesan ini **reaktif**: disampaikan setelah order ditolak, bukan otomatis tepat setelah order bebas terakhir dilayani.

**Ketidaksesuaian aktual yang perlu ditangani:** `rejectFollow()` hanya mengirim `{name}` ke kategori pesan. Seed kategori menyebut “dua order awal habis”. Pada mode limit `0`, pesan itu dapat menyatakan dua order bebas padahal penolakan terjadi sejak order pertama. Mode `unlimited` tidak mencapai penolakan kuota, dan follower juga tidak ditolak. Perbaikan teks yang sesuai mode belum ada.

### 2.4 Kamera dan gerak Koki yang berlaku (`WB-SERVE-CAMERA`)

- Renderer membaca fase pelanggan dan memberi `ORDERING` atau `RECEIVING` ke `chefStation().pose()`. Ketika `RECEIVING`, Koki bergeser/membungkuk ke counter, menjangkau, menggerakkan centong, dan menyiapkan mangkuk. Pose `RECEIVING` dipertahankan selama shot reguler aktif. Ini animasi di stasiun; Koki tidak berjalan mendekati kursi pembeli.
- Saat kursi tersedia, game menerbitkan satu `servingShot` reguler bersumber server: `prepare` 10 dtk → `pickup` → `handoff` → `follow`. Target tetap `RECEIVING` sampai handoff; skor dan order penonton nyata dicatat tepat sekali di handoff, kemudian karakter berjalan ke kursi sambil membawa mangkuk. NPC juga harus mencapai handoff dan meninggalkan `RECEIVING`, tetapi tidak menambah skor atau `servedTotal`. `RECEIVING` yang tertahan tidak menerbitkan event.
- VIP memakai `prepare` 10 dtk sebelum lintasan delivery 4 dtk, dengan handoff di sekitar `5/11` lintasan. `dialogueId` hanya diisi bila bank memilih kategori yang sesuai; event handoff mengubah status sajian satu kali.
- Kamera Auto dengan `autoCam=true` melakukan blend ke shot medium Koki dan pelanggan selama event aktif. Mode manual Hero/close-up juga mengikuti target layanan, termasuk saat Auto-Cam OFF; mode Iso/Orbit dan gift cinematic tetap mengambil prioritas. Target reguler dilacak dari karakter yang berjalan dari counter; target VIP dibingkai di kursi. Selama Hero layanan aktif, avatar pelanggan lain yang sedang antre disembunyikan dari komposisi 3D, tetapi kartu antrean HUD tetap tampil. Hanya satu shot aktif; event lain saat shot masih aktif dilewati. Event yang terhalang gift tidak dimainkan terlambat.
- Fallback suara sajian pada HUD/browser dan server neural kini dibaca dari `servingShot` reguler. Saat V5 aktif, kategori bank tetap mengikuti Director dan dapat tidak terpilih. Kegagalan TTS tidak mengubah status sajian. `dialogueId` adalah tautan event bila ucapan V5 terpilih; klip TTS tetap mengikuti antrean dan waktu sintesis masing-masing.
- Waktu shot mengikuti tick game: jeda sesi membekukan sisa waktunya; reset/sesi baru membersihkan event dan kamera kembali ke mode dasar. Jika pelanggan hilang, renderer melepas fokus. Kamera tidak menyebabkan Koki berjalan ke kursi.

## 3. TTS dan dialog terkait order saat ini

Semua kategori di bawah hanya menghasilkan ucapan bank saat V5 aktif dan pemilih/Director menerima kalimat. Pengiriman kategori tidak menjamin suara terdengar bila TTS operator mati atau backend/browser gagal.

| Kejadian | Kategori dan sub-intent | Syarat/perilaku aktual |
| --- | --- | --- |
| Order baru diterima | `ORDER_ONE` | Dipanggil hanya bila `hasOrderQuantity(message)` bernilai benar dan tidak ada gift/notice aktif; order biasa tidak selalu mendapat ucapan saat diterima. |
| Persiapan order reguler | `ORDER_ACTIVE` (V5) atau status persiapan TTS | Dipanggil satu kali ketika shot `prepare` dimulai. Server/browser TTS membuat status dengan `servingShot.id`; status bukan konfirmasi sajian sukses. |
| Order reguler selesai disajikan | `SERVE` atau `SERVE_LOYAL` | Pada marker handoff sesudah 10 dtk persiapan dan pickup, ketika V5 aktif dan slot rutin tersedia. Skor dan counter sajian juga dicatat hanya sekali di handoff. `SERVE_LOYAL` dipilih dari hitungan order pelanggan `st.orders >= 2`; selain itu `SERVE`. Setelah berhasil, `routineAfter` maju 55 dtk. Jika tidak diucapkan, order masuk agregat `batchOrders` untuk ringkasan rutin. |
| Order VIP masuk antrean pelanggan aktif | `VIP_ORDER`, `received` | Diucapkan ketika order VIP aktif berhasil ditambahkan. Antrean VIP penuh menolak penambahan; alur tidak menyatakan ucapan diterima untuk order yang ditolak. |
| Persiapan order aktif | `ORDER_ACTIVE` | Dipanggil satu kali ketika fase persiapan sajian 10 dtk dimulai untuk memberi TTS kabar proses berjalan. Pada V5 mati, jalur TTS standar memakai naskah “Koki sedang menyiapkan …” dari ID serving shot. Tidak menambah skor/order served. |
| Order VIP selesai | `VIP_ORDER`, `served` | Dipanggil pada handoff meja sekitar `5/11` lintasan delivery 4 dtk setelah 10 dtk persiapan saat state pelanggan menjadi `served`. Panggilan memakai prioritas `true`; tetap mengikuti ketersediaan kandidat bank dan mekanisme Director. |
| Order ditolak karena kuota follow | `BAKSO_FOLLOW_REQUIRED` | Dipanggil saat `orderGate.accept()` mengembalikan `follow_required`, dengan cooldown ucapan 15 dtk per sumber/penonton. Kalimat saat ini belum menerima jumlah limit sebagai variabel. |
| Rangkuman pesanan | `ROUTINE_SUMMARY` | Dapat merangkum `batchOrders` bersama like saat timer rutin 55 dtk tercapai dan tidak ada notice/gift/drama yang memblokir. Ini bukan receipt satu order. |
| Ajakan akses VIP | `VIP_ACCESS_EXPLAIN` | Bisa muncul dari CTA berulang berbasis statistik pelanggan, bukan ucapan kuota follower. Ada budget/kelayakan Director dan pembatas CTA pelanggan. |
| Order baru dari pelanggan yang sedang aktif | `ORDER_ACTIVE` | Balasan reguler dibatasi 20 dtk per pelanggan. Ini bukan cooldown penerimaan order pelanggan baru. |

Aturan rotasi tanpa pengulangan per sesi berlaku pada pemilihan bank. Jika kandidat eligible habis, pemanggilan dapat tidak menghasilkan teks; tidak ada fallback yang mengulang kalimat terpakai. Drama, gift, reminder S08, notice CTA, dan prioritas dialog dapat mengambil slot ucapan. Status layanan pesanan tidak boleh bergantung pada keberhasilan TTS.

## 4. Jeda aktif dan rancangan ucapan tambahan

Jeda penyajian pada §4.1 sudah diterapkan. Ucapan kuota pada §4.2 masih rancangan.

### 4.1 Jeda antar penyajian

Kontrol **Jeda antar penyajian reguler (detik)** ada di Tab 3 Gameplay Warung Bakso, terpisah dari **Jeda pesanan** per penonton. Menekan **Simpan aturan gameplay** mengirim `serveIntervalSec` melalui `POST /api/live`; server memvalidasi, menerapkan ke game aktif, menyimpan preset SQLite, dan Dashboard memperbarui state operator langsung.

- `0` berarti tanpa jeda tambahan dan mempertahankan pacing pelanggan nyata. Nilai `1–120` menetapkan selisih minimum antara dua sajian pelanggan reguler nyata yang benar-benar selesai.
- Pelanggan reguler nyata ditahan di `RECEIVING` sebelum penetapan kursi/skor; NPC tidak ditahan jeda ini. VIP yang sudah duduk dapat mengantre hingga tiga pesanan; delivery masing-masing berjalan 4 detik tanpa `serveIntervalSec`. Order VIP tetap memerlukan gate follow yang berlaku; timer akses 30 detik Mawar terus turun saat duduk. Semua tipe tetap menunggu bila satu `servingShot` lain sedang berjalan.
- Interval hanya mencakup pelanggan reguler nyata; dihitung dari akhir sajian pelanggan nyata sebelumnya. NPC boleh dilayani di antara sajian nyata dan keberhasilan NPC tidak menggeser awal interval. VIP juga tidak menunggu interval dan sukses VIP tidak menggeser awal interval. Sajian reguler pertama sesi baru tidak ditunda. Nilai baru langsung dihitung terhadap waktu sukses pelanggan nyata terakhir, termasuk ketika operator menurunkan nilai menjadi `0`.
- Timer memakai clock game: pause membekukan jeda; reset/sesi baru menghapusnya. Tidak ada dialog atau TTS baru yang dipaksa oleh pengaturan ini. Shot kamera tetap memakai durasi mandiri 3 detik.

### 4.2 Ucapan status order dan kuota

Ucapan berikut dapat ditambahkan setelah pemilik menyepakati trigger dan bunyinya. Belum ada trigger otomatis “order bebas terakhir selesai, sekarang harus follow”.

| Kondisi calon | Usulan pemicu | Guard yang diperlukan |
| --- | --- | --- |
| Order pertama penonton baru berhasil disajikan | Ucapan satu kali bahwa pesanan pertama telah selesai | Pastikan hanya setelah layanan sukses; bedakan dari order masuk dan hindari pengulangan sesi. |
| Order kedua/lanjutan selesai | Variasi ucapan hitungan order atau apresiasi | Gunakan counter yang definisinya disepakati: order diterima, disajikan, atau statistik lifetime. Counter `st.orders` saat ini adalah hitungan order yang disajikan menurut ego state; gate memakai counter diterima per sesi. Keduanya tidak identik. |
| Mode limit `2`, non-follower mencapai dua order bebas | Ajakan follow setelah order kedua benar-benar selesai, atau sebelum order berikutnya—pilih satu trigger | Pastikan status bukan `following`, tepat sekali per sesi/kuota, dan jangan mengatakan order ditolak sebelum terjadi. |
| Mode limit `0`, order pertama ditolak | Pesan sesuai mode: follow diperlukan sejak order pertama | Trigger aktual adalah penolakan pertama. Teks wajib tidak menyebut “dua order awal”. |
| Mode `unlimited` | Tidak ada peringatan syarat follow | Jangan mengeluarkan ucapan yang menyiratkan order berikutnya terkunci karena follow. |
| Follower terverifikasi | Apresiasi tanpa ajakan wajib follow | Status harus diketahui; unknown tidak boleh disebut follower. |
| Order VIP selesai | Ucapan receipt VIP yang sudah ada | Gunakan `VIP_ORDER/served`; delivery VIP 4 detik berjalan mandiri dari jeda reguler. |
| Order masuk tetapi layanan tertunda | Opsional: pemberitahuan sedang antre | Jangan menyamakan diterima dengan disajikan; tambahkan kategori terpisah jika pemilik menghendaki. |

### 4.3 Urutan keputusan ucapan yang disarankan untuk dibahas

1. Selesaikan transisi gameplay dan pembaruan counter terlebih dahulu.
2. Tentukan event semantik yang terjadi: diterima, mulai antre, selesai disajikan, ditolak gate, atau VIP selesai.
3. Evaluasi guard mode follow, status follow, counter, dan idempotensi per penonton/session.
4. Ajukan maksimal satu ucapan utama untuk event tersebut ke bank S.A.N.J.U.N.G.; terapkan aturan rotasi sesi dan Director yang ada.
5. Bila slot tidak tersedia, catat/akumulasi sesuai aturan yang dipilih; jangan mengulang otomatis setelah slot terbuka kecuali desain menetapkan antrean khusus.
6. TTS tidak boleh mengubah hasil order, prioritas antrean, skor, kursi, atau durasi layanan.

### 4.4 Shot penyajian dan handoff Koki (`WB-SERVE-HANDOFF-CAM`)

**Status: implementasi simulator pada plugin Beta 7.40.** `servingShot` membawa sequence ID, `source + customerId`, kursi, jenis layanan, dan fase. Clock ini memakai waktu game, jadi pause membekukan tahap dan reset/session baru menghapus target.

1. Layanan reguler yang memenuhi syarat memulai `prepare` selama 10.000 ms setelah target dan kursi dipilih, lalu `pickup`, `handoff`, `follow`. Penonton tetap `RECEIVING` selama persiapan; kursi sudah dikunci. Saat prep dimulai, V5 dapat mengeluarkan `ORDER_ACTIVE` satu kali. Dengan V5 mati, server/browser TTS mengeluarkan status persiapan satu kali berdasarkan `servingShot.id`. Handoff setelah prep + pickup mencatat sajian/skor sekali, memindahkan target ke `WALK_TO_SEAT`, lalu `SERVE`/`SERVE_LOYAL` boleh keluar. TTS persiapan bukan ucapan sukses.
2. Auto-Cam default atau mode manual Hero memakai komposisi layanan sementara pada Koki dan target aktif; mode Hero melakukannya juga saat Auto-Cam OFF. Avatar pelanggan lain yang sedang antre tidak dirender selama shot Hero, namun panel antrean HUD tetap tampak. Komposisi mengikuti penerima ke kursi. Handoff menampakkan meal meja saat pelanggan `served`. Gift cinematic, Iso, atau Orbit mengalahkan Hero dan tidak membatalkan proses layanan; shot yang tertutup gift dilewati.
3. Layanan VIP memulai fase `prepare` 10 detik sebelum delivery 4 detik. TTS `VIP_ORDER/received` dari event order dapat disintesis/diputar pada fase prep. Koki membawa mangkuk bersama tangan selama delivery. Marker meja berada sekitar `5/11` lintasan 4 detik: state `served`, skor, ucapan `VIP_ORDER/served`, dan handoff kamera berlaku satu kali; prop tangan hilang dan bowl meja tampil. Sisa delivery menggerakkan Koki pulang.
4. Reminder S08 mempertahankan aturan trigger, cooldown, dan teks yang ada; target membawa ID unik, sumber, customer ID, dan nomor kursi. Kamera menunggu sampai Hero layanan/gift override usai jika reminder masih hidup; cue kedaluwarsa tidak diputar ulang. Gift dan mode manual Iso/Orbit mengalahkan layanan; layanan Hero (default Auto atau manual close-up) mengalahkan reminder dan Auto-Director. Auto-Cam OFF pada mode default tetap mengunci sudut dasar.
5. Semua tahap memakai clock game. Pause membekukan 10 detik persiapan, lintasan, TTS cue, dan kamera; reset/session baru membuang event lama. Jika target keluar/hak VIP habis sebelum handoff, persiapan/delivery dibatalkan tanpa skor/served sukses. Jika TTS OFF, synthesis error, atau bank tidak memberi kandidat, layanan tetap lanjut.
6. Sajian reguler/VIP/NPC diserialkan terhadap satu `servingShot`; target kedua menunggu sampai shot aktif selesai sebelum memulai prep sendiri. `serveIntervalSec` hanya mulai ulang setelah handoff pelanggan reguler nyata; NPC dan VIP dikecualikan dari gate dan tidak menggeser acuan pelanggan nyata. Akses VIP tetap berkurang selama prep karena pelanggan masih duduk.
7. Durasi dan TTS dibuktikan lewat tes clock/state. Kamera 9:16, kursi `0–11`, hero crop saat antrean penuh, dan pemulihan override perlu dilihat lagi pada rekaman simulator serta UAT perangkat pemilik; unit test tidak membuktikan kualitas visual LIVE Studio.

## 5. Kondisi tepi dan hasil yang harus ditentukan

| Kondisi | Fakta/perilaku saat ini | Pertanyaan rancangan |
| --- | --- | --- |
| Pesanan diterima tetapi belum ada kursi | Pelanggan tetap di `RECEIVING`; interval dimulai hanya ketika satu sajian benar-benar sukses. | UAT visual antrean saat kursi penuh. |
| Koki inspeksi/cleaning | Penyajian reguler bisa tertahan; kursi cleaning tidak dianggap tersedia. Interval dari sajian terakhir terus memakai clock game. | UAT ketika cleaning selesai tepat pada batas interval. |
| Jeda game | Clock simulasi berhenti; sisa jeda antar sajian ikut membeku. | UAT jeda/lanjut pada server lokal. |
| TTS/V5 mati, bank habis, atau Director menolak | Order tetap diproses; ucapan dapat tidak ada. | Apakah event ucapan perlu antre ulang, diringkas, atau sengaja dilewati? Rekomendasi awal: lewati agar ucapan tidak terlambat dan membingungkan. |
| Kamera manual dipilih | Shot layanan tidak tampil; mode operator tetap berlaku. | UAT perpindahan manual saat shot berjalan. |
| Gift cinematic bersamaan dengan event sajian | Gift mendapat override; shot yang tertutup dilewati. | UAT pergantian kamera pada gift cepat. |
| TTS lebih panjang daripada shot | Shot 3 detik berjalan mandiri; TTS bisa selesai setelah shot. | Jika sinkron lip/gesture penuh diinginkan, perlu kontrak playback tambahan. |
| Target keluar/jeda/reset saat shot berjalan | Target hilang melepas fokus; jeda membekukan timer, reset membersihkan state. | UAT transisi visual saat resume. |
| CTA/drama/gift/S08 aktif | Dapat menutup atau mengambil slot ucapan rutin. | Ucapan receipt wajib memiliki prioritas tertentu atau mengikuti Director biasa? |
| Status follow `unknown` di LIVE | Tidak mendapatkan pengecualian `following`; kena limit dan dapat ditolak. | Apakah pesan perlu mengatakan “status follow belum terbaca” atau cukup instruksi follow? |
| Storage quota gagal | `orderGate.accept()` menghasilkan `storage_error`; order ditahan. | Pastikan ucapan kesalahan operasional berbeda dari ajakan follow bila nanti ditambahkan. |
| Perubahan limit saat sesi berjalan | Nilai preset aktif dibaca pada setiap order baru; counter diterima tetap ada. | Apakah ucapan kuota mengikuti limit aktif saat ini atau snapshot saat counter dibuat? |
| Penonton mengirim banyak order cepat | Cooldown membatasi order baru per user; order aktif mengikuti cabang berbeda; VIP queue maksimal 3. Jeda penyajian menahan layanan yang sudah diterima tanpa menghapus order. | UAT banyak pelanggan dan gift cepat. |

## 6. Syarat penerimaan dan pekerjaan lanjutan

1. **Diterapkan:** cooldown input per penonton dan jeda sajian global berbeda; rentang `0–120` tervalidasi pada form/API/preset.
2. **Diterapkan:** interval dihitung dari sajian pelanggan reguler nyata sebelumnya; NPC dan VIP tidak menunggu atau memulai ulang interval. `0` menjaga perilaku pelanggan nyata.
3. **Diterapkan pada kode, UAT perangkat tertunda:** pause membekukan clock, reset membersihkan waktu terakhir, perubahan live menghitung ulang batas tanpa menghapus antrean.
4. Ucapan tiap kondisi memakai trigger eksplisit serta guard limit/status follow/counter yang benar; tidak ada ucapan syarat follow pada mode unlimited atau follower terverifikasi.
5. Mode `0` tidak menghasilkan teks yang menjanjikan dua order bebas. Counter diterima dan counter disajikan tidak tertukar.
6. Dialog tidak berulang dalam sesi sesuai ledger yang sudah ada; kegagalan ucapan tidak mengubah state order.
7. Tes mencakup jalur sukses, kuota 0/2/unlimited, unknown, cooldown, pelanggan aktif, VIP queue penuh, pause, tidak ada kursi, bank/dialogue OFF, dan prioritas antrean.
8. Perubahan runtime memperbarui SRS ini, SRS order follow bila kontraknya berubah, tes, versi bila kontrak berubah, dan STATUS dengan bukti aktual.
9. Shot layanan hanya dimulai pada fase penyajian yang sah, membawa target/ID event yang tepat, mematuhi prioritas kamera, dan selalu pulih setelah selesai atau dibatalkan.

## 7. Peta implementasi dan verifikasi

| Lapisan | Sumber aktual | Peran |
| --- | --- | --- |
| Preset/UI | `games/warung-bakso/preset.ts`, `games/registry.ts`, `apps/dashboard/config.ts`, `apps/dashboard/settings.tsx` | Validasi `serveIntervalSec` `0–120`, merge preset, form Gameplay, dan POST live. |
| Order/gameplay | `games/warung-bakso/play.ts` | Penerimaan, fase pelanggan, serial gate reguler, selesai penyajian, TTS, dan pemanggil VIP. |
| Follow/urutan | `games/warung-bakso/order-gate.ts`, `games/warung-bakso/viewer-store.ts` | Status follow, counter order diterima per sesi, prioritas waiting reguler. |
| Delivery VIP | `games/warung-bakso/vip.ts` | Antrean maksimal tiga order aktif, prep 10 dtk, delivery 4 dtk, handoff tepat sekali. |
| Pose/camera | `apps/renderer-warung-bakso/chef.ts`, `apps/renderer-warung-bakso/camera.ts`, `apps/renderer-warung-bakso/index.ts`, `games/warung-bakso/serving-shot.ts` | Pose layanan Koki, shot Auto, target event stabil, dan clock bersama interval sajian. |
| Dialog | `games/warung-bakso/dialogue-seed.ts`, `dialogue-store.ts`, `dialogue-engine.ts`, `director.ts` | Bank kategori, pemilihan, rotasi sesi, prioritas dan kelayakan ucapan. |
| Dasbor dan tes | `apps/dashboard/settings.tsx`, `tests/follow-gated-order.test.ts`, `tests/warung-vip.test.ts`, tes gameplay/dialog | Kontrol serta bukti perilaku aktual. |

Tes interval aktif ada di `tests/serve-interval.test.ts`, `tests/dashboard-multigame.test.ts`, dan `tests/live-settings.test.ts`; regresi terkait mencakup `follow-gated-order`, `warung-vip`, gameplay, serta `dialogue-engine`.
