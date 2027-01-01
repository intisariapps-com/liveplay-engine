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
5. Pada `RECEIVING`, bila koki sedang inspeksi atau tidak ada kursi yang dapat digunakan, transisi menunggu. Setelah berhasil, pelanggan mendapat kursi, skor/order dilaporkan, lalu berjalan ke kursi (2 dtk).

`Jeda pesanan (detik)` adalah cooldown **per penonton untuk masuk dengan order baru**. Ini bukan timer bersama di antara penyajian dua pelanggan. Cabang pelanggan aktif diperiksa lebih dahulu: pelanggan reguler mendapat jawaban `ORDER_ACTIVE` dengan pembatas balasan 20 dtk; pelanggan VIP dapat menambah antrean order VIP (maksimum 3). Karena itu cooldown tersebut tidak mengatur order lanjutan pelanggan aktif.

### 2.2 Urutan layanan yang berlaku

- Jalur reguler tidak memulai pelanggan `ORDERING` baru selama ada pelanggan dalam fase `ORDERING` atau `RECEIVING`.
- Di antara pelanggan reguler yang menunggu, `nextWaitingOrder()` memilih follower terverifikasi lebih dulu, lalu penonton non-NPC, lalu kandidat tersisa; urutan dalam kelas yang sama mengikuti urutan array.
- Pemanggil di `play.ts` memberi helper daftar pelanggan non-VIP. VIP tidak ikut seleksi reguler karena punya lane layanan sendiri.
- `startVipDelivery()`/`tickVipDelivery()` mengatur order VIP yang sedang makan. Satu order VIP memerlukan 4 dtk delivery; order selesai membuat mangkuk dan menaikkan hitungan order.
- Jalur VIP dan reguler memiliki scheduler masing-masing. `serveIntervalSec` hanya menahan penyajian reguler/NPC di `RECEIVING`; delivery VIP duduk terus maju 4 detik tanpa menunggu jeda reguler. Sukses VIP tidak memulai ulang jeda reguler. Jika keduanya siap pada tick yang sama, loop reguler diperiksa lebih dahulu. Jeda tidak mengatur selisih waktu ucapan TTS.
- `serveIntervalSec` bawaan `0`, rentang `0–120` bilangan bulat. Sajian reguler pertama langsung boleh selesai. Setelah tiap sajian reguler/NPC sukses, waktu sukses itu menjadi awal interval berikutnya. Saat sesi dijeda, jam game tidak maju. Mengubah angka di Gameplay berlaku langsung terhadap waktu sukses reguler/NPC terakhir; mengganti sesi/reset membersihkan riwayat waktu.

### 2.3 Gate follow yang berlaku

`nonFollowerOrderLimit` mendukung `0`, `2` (default), atau `unlimited`. Counter dipisah menurut sumber, sesi, dan user. Status following lolos batas; mode unlimited tidak membatasi order. Bila status tidak diketahui pada LIVE, order non-follower tidak dianggap follower. Pemeriksaan dijalankan saat order baru diterima, termasuk order VIP baru.

Penolakan `follow_required` memanggil `BAKSO_FOLLOW_REQUIRED` paling sering sekali per 15 dtk untuk pasangan sumber/penonton. Saat ini pesan ini **reaktif**: disampaikan setelah order ditolak, bukan otomatis tepat setelah order bebas terakhir dilayani.

**Ketidaksesuaian aktual yang perlu ditangani:** `rejectFollow()` hanya mengirim `{name}` ke kategori pesan. Seed kategori menyebut “dua order awal habis”. Pada mode limit `0`, pesan itu dapat menyatakan dua order bebas padahal penolakan terjadi sejak order pertama. Mode `unlimited` tidak mencapai penolakan kuota, dan follower juga tidak ditolak. Perbaikan teks yang sesuai mode belum ada.

### 2.4 Kamera dan gerak Koki yang berlaku (`WB-SERVE-CAMERA`)

- Renderer membaca fase pelanggan dan memberi `ORDERING` atau `RECEIVING` ke `chefStation().pose()`. Ketika `RECEIVING`, Koki bergeser/membungkuk ke counter, menjangkau, menggerakkan centong, dan menyiapkan mangkuk. Pose `RECEIVING` dipertahankan selama shot reguler aktif. Ini animasi di stasiun; Koki tidak berjalan mendekati kursi pembeli.
- Ketika kursi tersedia dan sajian reguler benar-benar selesai, game menerbitkan `servingShot` dengan ID, sumber, ID pelanggan, `kind=regular`, waktu 3.000 ms, serta `dialogueId` bila bank V5 benar-benar memilih `SERVE`/`SERVE_LOYAL`. Pelanggan lalu masuk `WALK_TO_SEAT` sambil membawa mangkuk. `RECEIVING` yang tertahan tidak menerbitkan event.
- Delivery VIP selesai menerbitkan event `kind=vip` setelah empat detik layanan; `dialogueId` hanya diisi bila bank memilih `VIP_ORDER/served`. Event tidak mengubah skor, rute, atau kursi.
- Kamera Auto dengan `autoCam=true` melakukan blend ke shot medium Koki dan pelanggan selama event aktif. Target reguler dilacak dari karakter yang berjalan dari counter; target VIP dibingkai di kursi. Hanya satu shot aktif; event lain saat shot masih aktif dilewati. Mode kamera manual, Auto-Cam OFF, gift cinematic, serta closing mengambil prioritas. Event yang terhalang tidak dimainkan terlambat.
- Fallback suara sajian pada HUD/browser dan server neural kini dibaca dari `servingShot` reguler. Saat V5 aktif, kategori bank tetap mengikuti Director dan dapat tidak terpilih. Kegagalan TTS tidak mengubah status sajian. `dialogueId` adalah tautan event bila ucapan V5 terpilih; klip TTS tetap mengikuti antrean dan waktu sintesis masing-masing.
- Waktu shot mengikuti tick game: jeda sesi membekukan sisa waktunya; reset/sesi baru membersihkan event dan kamera kembali ke mode dasar. Jika pelanggan hilang, renderer melepas fokus. Kamera tidak menyebabkan Koki berjalan ke kursi.

## 3. TTS dan dialog terkait order saat ini

Semua kategori di bawah hanya menghasilkan ucapan bank saat V5 aktif dan pemilih/Director menerima kalimat. Pengiriman kategori tidak menjamin suara terdengar bila TTS operator mati atau backend/browser gagal.

| Kejadian | Kategori dan sub-intent | Syarat/perilaku aktual |
| --- | --- | --- |
| Order baru diterima | `ORDER_ONE` | Dipanggil hanya bila `hasOrderQuantity(message)` bernilai benar dan tidak ada gift/notice aktif; order biasa tidak selalu mendapat ucapan saat diterima. |
| Order reguler selesai disajikan | `SERVE` atau `SERVE_LOYAL` | Pada marker handoff sesudah fase pickup `RECEIVING`, ketika V5 aktif dan slot rutin tersedia. Skor dan counter sajian juga dicatat hanya sekali di handoff. `SERVE_LOYAL` dipilih dari hitungan order pelanggan `st.orders >= 2`; selain itu `SERVE`. Setelah berhasil, `routineAfter` maju 55 dtk. Jika tidak diucapkan, order masuk agregat `batchOrders` untuk ringkasan rutin. |
| Order VIP masuk antrean pelanggan aktif | `VIP_ORDER`, `received` | Diucapkan ketika order VIP aktif berhasil ditambahkan. Antrean VIP penuh menolak penambahan; alur tidak menyatakan ucapan diterima untuk order yang ditolak. |
| Order VIP selesai | `VIP_ORDER`, `served` | Dipanggil pada handoff meja sekitar `5/11` lintasan delivery 4 dtk saat state pelanggan menjadi `served`. Panggilan memakai prioritas `true`; tetap mengikuti ketersediaan kandidat bank dan mekanisme Director. |
| Order ditolak karena kuota follow | `BAKSO_FOLLOW_REQUIRED` | Dipanggil saat `orderGate.accept()` mengembalikan `follow_required`, dengan cooldown ucapan 15 dtk per sumber/penonton. Kalimat saat ini belum menerima jumlah limit sebagai variabel. |
| Rangkuman pesanan | `ROUTINE_SUMMARY` | Dapat merangkum `batchOrders` bersama like saat timer rutin 55 dtk tercapai dan tidak ada notice/gift/drama yang memblokir. Ini bukan receipt satu order. |
| Ajakan akses VIP | `VIP_ACCESS_EXPLAIN` | Bisa muncul dari CTA berulang berbasis statistik pelanggan, bukan ucapan kuota follower. Ada budget/kelayakan Director dan pembatas CTA pelanggan. |
| Order baru dari pelanggan yang sedang aktif | `ORDER_ACTIVE` | Balasan reguler dibatasi 20 dtk per pelanggan. Ini bukan cooldown penerimaan order pelanggan baru. |

Aturan rotasi tanpa pengulangan per sesi berlaku pada pemilihan bank. Jika kandidat eligible habis, pemanggilan dapat tidak menghasilkan teks; tidak ada fallback yang mengulang kalimat terpakai. Drama, gift, reminder S08, notice CTA, dan prioritas dialog dapat mengambil slot ucapan. Status layanan pesanan tidak boleh bergantung pada keberhasilan TTS.

## 4. Jeda aktif dan rancangan ucapan tambahan

Jeda penyajian pada §4.1 sudah diterapkan. Ucapan kuota pada §4.2 masih rancangan.

### 4.1 Jeda antar penyajian

Kontrol **Jeda antar penyajian reguler (detik)** ada di Tab 3 Gameplay Warung Bakso, terpisah dari **Jeda pesanan** per penonton. Menekan **Simpan aturan gameplay** mengirim `serveIntervalSec` melalui `POST /api/live`; server memvalidasi, menerapkan ke game aktif, menyimpan preset SQLite, dan Dashboard memperbarui state operator langsung.

- `0` berarti tanpa jeda tambahan dan mempertahankan pacing lama. Nilai `1–120` menetapkan selisih minimum antara dua sajian reguler/NPC yang benar-benar selesai.
- Reguler/NPC ditahan di `RECEIVING` sebelum penetapan kursi/skor. VIP yang sudah duduk dapat mengantre hingga tiga pesanan; delivery masing-masing berjalan 4 detik tanpa `serveIntervalSec`. Order VIP tetap memerlukan gate follow yang berlaku; timer akses 30 detik Mawar terus turun saat duduk.
- Interval hanya mencakup reguler dan NPC; dihitung dari akhir sajian reguler/NPC sebelumnya. VIP tidak menunggu interval ini dan sukses VIP tidak menggeser awal interval. Sajian reguler pertama sesi baru tidak ditunda. Nilai baru langsung dihitung terhadap waktu sukses reguler/NPC terakhir, termasuk ketika operator menurunkan nilai menjadi `0`.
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

**Status: implementasi simulator pada plugin Beta 7.39.** `servingShot` membawa sequence ID, `source + customerId`, kursi, jenis layanan, dan fase. Clock ini memakai waktu game, jadi pause membekukan tahap dan reset/session baru menghapus target.

1. Layanan reguler yang memenuhi syarat memulai `pickup` setelah pelanggan terpilih di `RECEIVING` dan kursi sudah dikunci. Pada pickup belum ada skor, counter served, atau ucapan sukses. Marker `handoff` mengubah pelanggan ke `WALK_TO_SEAT`, mencatat sajian/skor sekali, dan memilih `SERVE`/`SERVE_LOYAL` jika slot dialog tersedia. Jika shot lain sedang aktif, proses game tetap handoff agar tidak menahan antrean.
2. Kamera Auto mengikuti sequence layanan dari pickup menuju handoff lalu mengikuti penerima ke kursi dan kembali ke Auto-Director. Meja hanya menampilkan meal saat pelanggan `EATING` dan `served`; transisi ke kursi menghilangkan mangkuk tangan pelanggan. Shot yang ditutupi event gift dapat dilewati tanpa membatalkan sajian.
3. Delivery VIP memulai shot saat Koki mulai bergerak untuk mengambil/mengantar mangkuk. Prop mangkuk mengikuti tangan Koki. Marker meja berada sekitar `5/11` lintasan delivery 4 detik: state `served`, skor, ucapan `VIP_ORDER/served`, dan handoff kamera diterapkan satu kali. Prop tangan hilang dan bowl meja tersedia pada status itu; sisa waktu delivery menggerakkan Koki pulang.
4. Reminder S08 mempertahankan aturan trigger, cooldown, dan teks existing, serta snapshot targetnya menambahkan ID unik, sumber event, customer ID, dan nomor kursi. Kamera memfokus target selama reminder hidup jika tidak ada shot layanan. Reminder tidak diantrikan setelah kedaluwarsa. Layanan, gift, mode manual, dan Auto-Cam OFF memiliki prioritas lebih tinggi.
5. Prioritas kamera: manual operator / Auto-Cam OFF dan gift scene tetap menguasai kamera; layanan mengungguli reminder; Auto-Director menangani keadaan biasa. TTS tidak menahan gameplay. Server hanya menerbitkan ucapan sajian yang membawa `dialogueId` saat marker handoff, menghindari TTS sajian sebelum prop diterima.
6. Durasi fase layanan dibuktikan lewat tes clock/state. Kamera 9:16, kursi `0–11`, dan penampilan visual prop perlu dilihat lagi pada rekaman simulator serta UAT perangkat pemilik; unit test tidak membuktikan kualitas visual LIVE Studio.

**Batas:** shot dapat dilewati ketika layanan lain aktif atau override kamera menang. Status gameplay tetap diproses tepat sekali. Sintesis/antrean TTS tetap asinkron dan audio tidak dijamin mulai tepat pada frame handoff.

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
2. **Diterapkan:** interval dihitung dari sajian reguler/NPC selesai sebelumnya; VIP tidak menunggu atau memulai interval reguler. `0` menjaga perilaku reguler lama.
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
| Delivery VIP | `games/warung-bakso/vip.ts` | Antrean maksimal tiga order aktif dan penyelesaian delivery 4 dtk. |
| Pose/camera | `apps/renderer/chef.ts`, `apps/renderer/camera.ts`, `apps/renderer/index.ts`, `games/warung-bakso/serving-shot.ts` | Pose layanan Koki, shot Auto, target event stabil, dan clock bersama interval sajian. |
| Dialog | `games/warung-bakso/dialogue-seed.ts`, `dialogue-store.ts`, `dialogue-engine.ts`, `director.ts` | Bank kategori, pemilihan, rotasi sesi, prioritas dan kelayakan ucapan. |
| Dasbor dan tes | `apps/dashboard/settings.tsx`, `tests/follow-gated-order.test.ts`, `tests/warung-vip.test.ts`, tes gameplay/dialog | Kontrol serta bukti perilaku aktual. |

Tes interval aktif ada di `tests/serve-interval.test.ts`, `tests/dashboard-multigame.test.ts`, dan `tests/live-settings.test.ts`; regresi terkait mencakup `follow-gated-order`, `warung-vip`, gameplay, serta `dialogue-engine`.
