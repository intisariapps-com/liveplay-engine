# S15 · Spesifikasi koreografi animasi hidup, umpan balik mikro dan dialog panggung

Status: **aktif terintegrasi di runtime (`S15.0–S15.7`, Gelombang 1–4)**; menunggu verifikasi visual/audio UAT oleh pemilik pada sesi LIVE. Acuan gerak dan ritme interaksi berasal dari analisis video referensi berdurasi `41,9 detik` (`828 × 1792`, `60 FPS`, audio + visual) yang ditinjau bersama pemilik pada 25 Desember 2026.

> **Mandat Gaya Visual Tetap & Penyesuaian Sudut Kamera Panggung (`S15.0`):**
> Identitas visual *low-poly* Three.js, karakter chibi bertopi/berkostum, gerobak merah-putih **Warung Bakso Nusantara**, empat meja bundar, palet warna hijau-krem-emas, serta pembagian zona aman 9:16 **wajib dipertahankan**. Namun, **sudut kemiringan kamera (*pitch*) dan arah hadap kursi meja wajib disesuaikan** (`S15.0`) karena kamera aktual saat ini terlalu menukik dari atas (`~33,5°`) dan kursi berada di depan meja (`z + 1.02`) membelakangi penonton, sehingga wajah koki tertutup tepi kanopi dan wajah/tangan pelanggan yang makan tertutup bagian belakang topi mereka sendiri. Video referensi dipakai sebagai acuan koreografi panggung menghadap penonton; berkas video, nama penonton nyata, audio, dan aset referensi tidak dimasukkan ke repositori.

---

## 1. Hasil Analisis Referensi vs Kondisi 3D Aktual Saat Ini

| Lapisan Pengalaman | Pola pada Video Referensi (`41,9 dtk`) | Kondisi 3D Aktual LivePlay Beta 6 | Selisih yang Diangkat ke `S15` |
|---|---|---|---|
| **0. Sudut kamera 3D & arah hadap karakter (`index.ts`, `layout.ts`, `art.ts`)** | Kamera menghadap panggung lebih rendah/frontal (*stage view* `~14°–18°`) dan hampir simetris (`x ≈ 0`); pelanggan duduk **di belakang meja menghadap kamera**, sehingga wajah koki, panci/tungku, wajah pelanggan, gerakan tangan makan, dan sajian di atas meja terlihat 100% dari depan. | `OrthographicCamera` di `(3.9, 17.8, 28.05)` → `lookAt(0, 0, 1.45)` (sudut atas `~33,5°`, miring kanan); kursi di `[x, z + 1.02]` sehingga pelanggan makan **membelakangi kamera** (`rotation.y = π - 0.94`), wajah koki separuh tertutup kanopi (`y = 3.65, z = -1.46`), dan `actor()` mem-*bake* mata/tangan jadi satu mesh kaku. | `S15.0`: Turunkan *pitch* kamera ke sudut panggung (`~18°–22°`, `x` lebih sentral), pindahkan kursi ke sisi belakang/samping-belakang meja (`z - 0.95`) agar pelanggan makan **menghadap kamera**, dan pisahkan sub-mesh mata + tangan dari `bake()` badan. |
| **1. Ekspresi wajah & gerak makan karakter** | Mata berkedip berkala, menyipit senang (*happy squint* / *wink*) saat menyantap, mulut mengunyah/menyeruput, tangan mengangkat sajian ke mulut bergantian, bahu bergoyang ritmis mengikuti irama, dan efek kilau kecil saat sajian baru mendarat di meja. | Karakter `EATING` menganggukkan badan (`body.rotation.x`) secara periodik; mata statis tanpa kedipan, belum ada tangan menyuap atau kilau sajian baru. Emote `lompat`/`joget`/`mantap` dipicu manual lewat chat. | `S15.1`: Kedipan mata prosedural, ekspresi mata menyipit senang saat makan/emote, gerak tangan menyuap bakso, *idle sway* ritmis, dan *pop-in* kilau mangkuk baru. |
| **2. Koreografi koki & stasiun masak** | Koki bergoyang ritmis saat siaga, menoleh & menggerakkan tangan meracik saat pesanan diproses, lalu menghadap depan menyapa saat pesanan matang; tungku/alat masak menyala dan beruap aktif sepanjang racikan. | Koki bergerak penuh saat host/penonton memicu aksi `cook` atau `clean` (`chef.ts`); saat melayani antrean reguler (`ORDERING → RECEIVING`), koki baru melakukan ayunan *idle* dasar dan uap panci membesar saat `LIKE`/`cook`. | `S15.2`: Reaksi otomatis koki & centong panci terikat langsung pada fase `ORDERING` dan `RECEIVING` pelanggan, ditambah gelembung kuah mendidih aktif. |
| **3. Status racikan & balon bicara lokal** | Pil status dua tahap di bawah atap (`[Sedang dibuat] <menu> buat <nama>` → `[Baru jadi ✓] <menu> buat <nama>`) serta balon bicara putih berekor di samping koki (`3–4 dtk`) untuk mengumumkan pesanan matang, membalas sapaan, atau menawarkan menu saat sepi. | Kartu `.spotlight` di zona langit atas (`top: 5.5%`) untuk Gift/Follow/Like/teguran/tips, serta dua papan bawah (`BERIKUTNYA` & `PORSI TERBANYAK`). Belum ada pil status racikan loket atau balon bicara lokal di dekat koki. | `S15.3`: Pil status loket (`Sedang diracik` → `Baru matang ✓`) di bawah kanopi dan balon bicara kontekstual koki yang tidak menutupi papan 3D maupun wajah koki. |
| **4. Peran pembantu dari Tap-Tap Like** | Penonton yang aktif mengirim Like tampil sementara di sisi gerobak mengipas tungku dengan label aksi `<nama> ngipasin!`, berganti dinamis mengikuti pengirim Like terbaru. | `LIKE` menambah durasi uap panci (`effects.steam`), memicu ucapan terima kasih berkala (`cooldown` 6 dtk), dan mengisi bar kolektif `0/500` menuju *Mode Pesta Like*. Belum ada representasi karakter pembantu di panggung. | `S15.4`: Slot visual *Asisten Warung* di samping gerobak (`<nama> bantu kipas kuah!`) selama `6–8 dtk` saat penonton mengirim Like, tanpa memakan kuota kursi/antrean. |
| **5. Progres kolektif berlampu** | Deretan bohlam berwarna di bawah atap menyala bertahap mengikuti hitung mundur `"5 pesanan lagi: semua lampu nyala"` → selebrasi `"Semua lampu nyala!"` → lanjut siklus berikutnya, disertai penghitung total porsi sesi di atasnya. | Warung memiliki lampu bohlam yang menyala penuh selama 10 detik saat ada `FOLLOW` atau saat cuaca `malam`/`hujan`/`petir`, serta bar tipis `likeGoal` (`0/500`). Belum ada progres bohlam bertahap berbasis pesanan selesai. | `S15.5`: Deretan 5 bohlam kanopi Warung Bakso menyala satu per satu setiap pesanan disajikan (`N porsi lagi: semua lampu nyala!`), lalu berpendar emas singkat saat penuh. |
| **6. Kehidupan latar & properti sekitar** | Tiga lapis gerak konstan: latar langit bergerak pelan (wahana berputar & objek melintas periodik), pendamping samping bergoyang sinkron, dan latar depan berupa kucing berekor goyang konstan + mainan bergerak pelan. | Tanaman pot bergoyang halus (`plants`), uap panci naik, serta partikel cuaca (`hujan`, kilat `petir`, kunang-kunang `malam`). Belum ada hewan/maskot hidup di halaman warung. | `S15.6`: Maskot kucing warung *low-poly* di dekat pagar/pot dengan goyangan ekor konstan, ayunan lembut lampu kanopi, dan siluet burung/awan tipis di langit atas. |
| **7. Koreografi SFX & dialog dua suara** | Musik latar hangat bervolume tenang, SFX spesifik aksi (suara meracik, lonceng *ding!* saat pesanan matang, aksen meong halus), serta dialog bergantian antara suara Koki (pria ramah) dan Pelanggan (ekspresif: *"Enak banget, Pak!"*, *"Makasih, Pak!"*). | Tiga klip suasana (`warung`, `angin`, `hujan`) dengan *ducking* saat TTS berbicara, guntur Web Audio terbatas, dan satu suara TTS Web Speech API untuk ucapan `thanks`, `reminder`, dan `spilled`. | `S15.7`: SFX pendek Web Audio terikat aksi (`mendidih/centong`, `denting saji`) serta dialog singkat dua peran (Koki & Pelanggan) dengan *cooldown* ketat agar tetap tenang. |

---

## 2. Spesifikasi Rinci Modul Kamera & Animasi (`S15.0–S15.7`)

### `S15.0` · Koreksi Sudut Kamera Panggung 3D, Arah Duduk & Rig Sub-Mesh (`index.ts`, `layout.ts`, `art.ts`)
1. **Penurunan Sudut *Pitch* & Sentralisasi Kamera (`OrthographicCamera`)**:
   - Kamera saat ini `(3.9, 17.8, 28.05)` memiliki sudut tukik `~33,5°` yang membuat tepi depan kanopi (`y = 3.65, z = -1.46`) menutupi mata/wajah koki dan memperlihatkan puncak topi pelanggan lebih dominan daripada wajah.
   - Turunkan elevasi `y` kamera ke rentang sudut panggung **`~18°–22°`** (mis. `position(0.8..1.4, 10.5..12.2, 28.05)` dengan penyesuaian `lookAt` & *frustum* vertikal) sehingga:
     - Wajah penuh koki, topi koki, panci bakso, dan centong di balik loket terbuka jelas di bawah kanopi merah-putih.
     - Zona langit atas (`top: 5.5%–13.5%` untuk `.spotlight`), papan 3D `WARUNG BAKSO NUSANTARA` (`14%–23%`), keempat meja bundar, serta 2 papan bawah `.boards` (`bottom: 24.4%`) tetap berada pada zona aman 9:16 tanpa tumpang tindih.
2. **Pembalikan Kursi Makan Menghadap Penonton (*Stage-Facing Seats*)**:
   - Pindahkan koordinat kursi `projectSeat` di `layout.ts` dari sisi depan meja (`[x, z + 1.02]` yang memunggungi kamera) ke **sisi belakang/serong-belakang meja (`[x, z - 0.95]`)**, dan pindahkan mangkuk makan meja sedikit ke sisi pelanggan (`z - 0.25`) sementara tumpukan mangkuk kotor di sisi samping meja.
   - Ubah rotasi hadap karakter `EATING` menjadi **menghadap kamera/meja ke arah `+Z`** (`group.rotation.y ≈ 0`, sedikit serong `∓0.22 rad` ke tengah panggung) agar wajah, mata, ekspresi, dan tangan menyuap bakso terlihat langsung oleh penonton LIVE.
   - Untuk pengantre di Baris 1 (`z = 0.65`) dan Baris 2 lorong tengah, arahkan rotasi `WAITING` serong menghadap loket-kamera (`±0.55 rad` dari `+Z`/`-Z`) sehingga profil wajah tetap terbaca dan tidak 100% membelakangi layar.
   - Uji kembali seluruh jarak Euclidean anti-tabrakan (`renderer.test.ts`) antara kursi baru (`z - 0.95`), antrean Baris 1 (`z = 0.65`), antrean Baris 2, dan jalur koki membersihkan meja (`x = ±3.85`).
3. **Pemisahan Sub-Mesh Wajah & Tangan pada `actor()` (`art.ts`)**:
   - Saat ini `actor()` menggabungkan badan, kepala, topi, mata, dan tangan ke dalam satu `BufferGeometry` tunggal (`mergeGeometries`), sehingga mata tidak bisa berkedip dan tangan tidak bisa diangkat terpisah dari badan.
   - Pisahkan `actor()` menjadi 3 bagian ringan dalam `Group` karakter:
     1. **Mesh Badan + Kepala + Topi** (`1 draw call` statis per karakter seperti sekarang).
     2. **Mesh Sepasang Mata** (geometri bersama untuk skala vertikal `blink` & pose *happy squint*).
     3. **Mesh Tangan Kanan/Kiri** (geometri bola bersama untuk gerakan menyuap bakso & mengipas).

### `S15.1` · Ekspresi Wajah & Koreografi Makan Karakter Chibi
1. **Kedipan Mata Prosedural (`Blink` & `Happy Squint`)**:
   - Setiap pengunjung (`visitor`) dan koki memiliki jadwal kedip deterministik-acak per karakter setiap `2,8–5,2 detik` dengan durasi tutup `130 ms` (skala `eye.scale.y` turun ke `0.12` lalu kembali ke `1.0`).
   - Saat pelanggan pertama kali duduk menerima bakso (`1,5 detik` awal fase `EATING`) atau menerima emote `mantap`, mata berubah ke pose menyipit melengkung senang (*happy squint* / *wink*).
2. **Gerak Tangan Menyuap & *Idle Sway***:
   - Tambahkan sepasang mesh lengan/tangan chibi ringan (geometri bola/kapsul bersama yang di-*share* lintas pengunjung agar nol beban memori tambahan).
   - Selama `EATING`, tangan kanan bergerak naik-turun bergantian dari mangkuk ke mulut (`sin(time * 4.5)`), diiringi anggukan kepala kecil dan goyangan bahu lembut (`rotation.z = 0.05 * sin(time * 2.4)`).
   - Selama `WAITING` di antrean, karakter melakukan *idle breathing* dan sesekali menoleh ringan ke arah loket agar barisan antrean terasa hidup meski banyak orang.
3. **Transisi Sajian Baru (*Bowl Pop & Sparkle*)**:
   - Saat pelanggan berpindah ke `RECEIVING` atau baru duduk di `EATING`, mangkuk bakso muncul dengan kurva pegas singkat (*scale* `0.4 → 1.18 → 1.0` dalam `320 ms`, dikalikan `1.35` untuk varian `jumbo`) disertai `4–6` partikel kilau kuning hangat kecil yang memudar dalam `500 ms`.

### `S15.2` · Koreografi Koki Otomatis pada Siklus Pesanan
1. **Tiga Pose Pelayanan Loket (Tanpa Mengganggu Aksi `cook`/`clean` Host)**:
   - Apabila koki tidak sedang menjalankan `chef.phase === 'cook' | 'clean' | 'inspect'`, pose koki mengikuti pelanggan di depan loket:
     - **Menerima Pesanan (`ORDERING`)**: Koki menoleh sedikit ke pelanggan di loket dan mengangguk singkat (`0,5 dtk`).
     - **Meracik Kuah (`RECEIVING`)**: Tangan kanan koki menggerakkan centong di atas panci kuah besar, disertai peningkatan sementara gelembung permukaan kuah dan kepulan uap lokal (`0,8 dtk`).
     - **Menyajikan (`RECEIVING → WALK_TO_SEAT`)**: Koki menghadap depan sambil mengulurkan tangan singkat ke arah loket.
2. **Prioritas Pose**: Jika `chef.phase` aktif (`cook`, `clean`, atau `inspect`), animasi pekerjaan koki dari Phase 10B–10C tetap memegang prioritas penuh (termasuk jalur keluar lorong samping gerobak saat membersihkan meja).

### `S15.3` · Pil Status Racikan Loket & Balon Bicara Koki
1. **Pil Status Racikan Dua Tahap**:
   - Dipasang ringkas di area tepat bawah kanopi/atas loket (tidak menutupi papan 3D `WARUNG BAKSO NUSANTARA` dan tidak menghalangi wajah koki):
     - Saat ada pelanggan pada fase `ORDERING`: badge ambar **`Sedang diracik`** + `<varian bakso> buat <nama>`.
     - Saat pelanggan masuk `RECEIVING` hingga pindah ke meja: badge hijau **`Baru matang ✓`** + `<varian bakso> buat <nama>`.
     - `<nama>` membaca `username` aktual pelanggan di `state.customers` (baik penonton nyata maupun label variasi NPC seperti `Tamu Warung`, `Pelanggan Tetap`, `Pembeli Lokal`; fallback ke `Tamu Warung` hanya bila kosong).
     - Saat tidak ada transaksi loket, pil dihapus agar panggung tetap bersih.
2. **Balon Bicara Lokal Koki (*Stage Speech Bubble* & Sinkronisasi Suara)**:
   - Balon putih kecil berekor mengarah ke koki di sisi kanan bawah kanopi (`top: 31.2%; right: 4.8%`) dengan prioritas:
     1. Sajian matang (`RECEIVING`, ditahan visual selama `3,0 detik` simulasi agar selaras durasi ucap): *"Bakso pedas buat `<nama>`, monggo!"*
     2. Sambutan pelanggan langganan (`>= 3` porsi di `state.scores`, ditahan visual `3,0 detik`): *"Siap `<nama>`, langganan balik lagi!"*
     3. Ajakan santai saat warung sepi setiap siklus `18 detik` (slot detik `7..10`, `6` variasi kalimat hangat di `CHEF_CALLS`): *"Bakso hangat, pedas atau jumbo, monggo dipilih!"*
   - Saat TTS aktif (`state.tts === true`), kemunculan balon baru diteruskan melalui `onChefSpeech` ke `tts.chefSay` tanpa mengganggu pengumuman utama.
   - Seluruh teks ditulis sebagai `textContent` DOM (anti-XSS), dipotong aman maksimal `14` karakter untuk nama balon, dan melewati filter kata terblokir yang sudah ada.

### `S15.4` · Asisten Penonton dari Interaksi Tap-Tap Like
1. **Mekanisme Slot Pembantu Samping Gerobak**:
   - Saat event `LIKE` valid diterima dari penonton nyata, `state` menyimpan `helper?: { id: string; username: string; remainingMs: number }` selama `7000 ms` (diperpanjang/diganti oleh pengirim Like berikutnya, membeku saat `pause`, kosong saat `reset`).
   - Renderer menampilkan satu karakter chibi pendamping di sisi kanan luar gerobak (di luar jalur keluar bersih meja koki) yang melakukan gerakan mengipas bara/panci kuah secara cepat dilengkapi label kecil **`<nama> bantu kipas!`**.
2. **Isolasi Aturan Permainan**:
   - Karakter asisten bersifat murni apresiasi visual: **tidak** masuk array `customers`, **tidak** mengurangi batas `preset.limit` (30 pelanggan), dan **tidak** mengubah perhitungan `scores`. Penonton yang sama tetap bebas memesan `bakso` di antrean utama.

### `S15.5` · Milestone Lampu Bohlam Kanopi & Progres Porsi Sesi
1. **Lima Bohlam Kanopi Bertahap**:
   - Lima bohlam gantung di bawah kanopi merah-putih Warung Bakso menyala satu per satu mengikuti `servedCount % 5` setiap kali pesanan pelanggan nyata selesai disajikan:
     - `1..4` pesanan dalam siklus: bohlam `1..N` menyala hangat, teks indikator kecil opsional di bawah pita menu menampilkan **`"<5 - N> porsi lagi: semua lampu nyala"`**.
     - Pesanan ke-5 (`kelipatan 5`): kelima bohlam menyala terang keemasan selama `4 detik` (**`"Semua lampu nyala!"`**) dengan pendar hangat pada area loket sebelum memulai putaran lampu berikutnya, sementara total porsi kumulatif sesi (`totalServed`) terus bertambah.
2. **Kompatibilitas dengan `FOLLOW` & Cuaca Malam**:
   - Saat cuaca `malam`/`hujan`/`petir` atau efek `FOLLOW` aktif, pencahayaan dasar warung tetap terang agar karakter terbaca jelas, sedangkan intensitas pendar bohlam kanopi membedakan bohlam yang sudah terisi (`emissive` tinggi) dari yang belum terisi (`emissive` redup hangat).

### `S15.6` · Kehidupan Sekitar Panggung (*Ambient Life* Gaya Warung Bakso)
1. **Maskot Kucing Warung *Low-Poly***:
   - Satu kucing oranye-putih *low-poly* sederhana (tersusun dari primitif Three.js ringan seperti karakter yang ada) duduk di dekat pot tanaman tepi halaman depan kanan (di luar jalur `SPAWN`, `LEAVING`, meja `0–3`, dan papan `.boards`).
   - Ekor kucing bergoyang halus terus-menerus (`sin(time * 3.2)`), telinga berkedut sesekali tiap `6–9 detik`, dan ikut melompat kecil saat `effects.cheer` (Gift / Pesta Like) aktif.
2. **Gerak Mikro Lingkungan**:
   - Kabel/bohlam kanopi berayun sangat tipis saat suasana `angin`, `hujan`, atau `petir`.
   - Seluruh animasi lingkungan wajib mematikan/mengurangi partikel sekunder secara otomatis ketika `quality === 'low'` untuk menjaga batas FPS pada PC target.

### `S15.7` · Koreografi SFX Mikro & Dialog Singkat Dua Peran
1. **SFX Prosedural Ringan (Web Audio API, Tanpa Berkas Audio Eksternal Baru)**:
   - Sintesis Web Audio berdurasi sangat pendek (`80–220 ms`) berlevel tenang yang menghormati volume suasana dan otomatis **hening total** ketika mode suara `off`, volume `0`, sesi `paused`, atau di dalam iframe pratinjau dashboard:
     - **Denting Saji (`Baru matang ✓`)**: nada lonceng lembut dua harmonik saat pelanggan menerima mangkuk di loket (`cooldown` minimal `2,5 detik` agar tidak berdenting rapat saat burst).
     - **Kecipak/Gelembung Kuah Halus**: derau terfilter sangat pelan saat koki meracik.
2. **Dialog Dua Peran, Hirarki Prioritas `P1–P3` & *Real-Time Ducking* pada TTS (`Koki` & `Pelanggan`)**:
   - Saat opsi **Suara ucapan (TTS)** diaktifkan host:
     - Peran **Koki** memakai variasi `pitch` standar-rendah ramah (`pitch: 0.96`, `rate: 1.05`) dengan 3 tingkat prioritas antrean:
       - **`P1` (Utama)**: ucapan S12 (`thanks`), pengingat makan 8d (`reminder`), meja penuh (`spilled`), dan teguran cek meja bersih (`inspect`) selalu masuk antrean (`MAX_QUEUE = 2`).
       - **`P2` (Balon Sajian `.chef-bubble`)**: sapaan sajian matang / pelanggan langganan masuk jika `queue` kosong dengan *cooldown* `4,5 detik`.
       - **`P3` (Balon Ajakan Sepi `.chef-bubble`)**: 6 variasi ajakan hangat masuk hanya saat mesin suara benar-benar senggang (`!current && queue.length === 0`) dengan *cooldown* `14 detik`.
     - Peran **Pelanggan** memakai variasi `pitch` sedikit lebih cerah (`pitch: 1.18`, `rate: 1.08`, atau suara `id-ID` kedua bila tersedia di browser) untuk sahutan singkat sesekali saat selesai makan (*"Enak banget baksonya, Pak!"*, *"Makasih Pak, kuah kaldunya mantap!"*) dengan *cooldown* minimal `20 detik` dan hanya saat antrean `tts.ts` sedang kosong.
     - Teks huruf kapital penuh (`BAKSO`, `PEDAS`, `JUMBO`, `BERSIH`, `KELUAR`) dinormalisasi ke huruf kecil oleh `normalizeSpeechText` sebelum dikirim ke `SpeechSynthesisUtterance` agar tidak dieja per huruf, `synth.resume()` dipanggil bila `synth.paused` bernilai `true`, dan siklus mulai/selesai bicara memicu `sound.setDucking(true/false)` secara *real-time* agar musik/suasana otomatis merendah saat dialog berlangsung.

---

## 3. Batasan Arsitektur, Performa & Privasi

1. **Pemisahan State vs Presentasi (`AGENTS.md` & `SRS.md`)**:
   - `packages/core` tetap bebas dari logika spesifik Warung Bakso.
   - `games/warung-bakso` hanya mengekspos data ringan yang deterministik pada snapshot `version: 1` (field opsional kompatibel mundur seperti `totalServed`, `helper`, atau status pesanan loket terakhir).
   - Kedipan mata, goyangan tangan/bahu, kilau mangkuk, dan gerak ekor kucing dihitung murni di `apps/renderer` dari waktu `time` yang berhenti (`advance = 0`) saat sesi dijeda atau koneksi putus (`S09`).
2. **Anggaran Memori & GPU (`PERFORMANCE.md`)**:
   - Geometri dan material baru (lengan chibi, kilau mangkuk, kucing *low-poly*) wajib dibuat satu kali saat inisialisasi modul, dipakai bersama (*shared geometry/material* atau `InstancedMesh`), dan didaftarkan ke `disposeAssets` saat `pagehide`.
   - Tidak boleh menurunkan capaian minimal 30 FPS pada skenario 30 pelanggan nyata + 15 NPC.
3. **Keamanan & Privasi**:
   - Tidak ada aset gambar, klip suara, musik, font, atau nama penonton dari video referensi yang disalin ke kode maupun folder `assets/`.
   - Semua nama penonton pada pil racikan, balon bicara koki, dan label asisten Like melewati filter moderasi kata terblokir (`blocked`) sebelum masuk ke `state`.

---

## 4. Tahapan Implementasi & Syarat Lulus (TDD + Verifikasi Visual)

Implementasi `S15` dibagi menjadi empat gelombang kecil yang masing-masing wajib didahului unit test dan diakhiri build + E2E Chromium:

1. **Gelombang 1 (`S15.0` + `S15.1` + `S15.2`) · Kamera Panggung, Kursi Menghadap Penonton, Karakter & Koki Hidup**:
   - Penyesuaian sudut *pitch* kamera (`~18°–22°`) agar wajah koki terbuka penuh di bawah kanopi, pemindahan kursi ke belakang meja (`z - 0.95`) menghadap kamera, pemisahan sub-mesh mata & tangan di `art.ts`, kedipan mata, *happy squint*, gerak tangan makan, kilau mangkuk baru, serta reaksi otomatis koki & centong saat `ORDERING`/`RECEIVING`.
   - *Syarat lulus*: keempat meja & 10 titik antrean lulus uji jarak anti-tabrakan Euclidean (`renderer.test.ts`), wajah koki tidak tertutup kanopi, pelanggan makan menghadap kamera tanpa menabrak 2 papan `.boards` bawah, animasi membeku total saat `advance === 0` (`paused`/offline), dan `disposeAssets` melepas seluruh geometri baru tanpa kebocoran.
2. **Gelombang 2 (`S15.3`) · Pil Racikan (`Sedang diracik` → `Baru matang ✓`) & Balon Bicara Koki**:
   - Komponen HUD kontekstual di area loket yang membaca fase pelanggan aktif tanpa menghalangi papan 3D atas maupun 4 meja.
   - *Syarat lulus*: teks aman `textContent`, menghormati filter moderasi, tidak tumpang tindih dengan `.spotlight` langit atas pada resolusi `1080 × 1920` dan pratinjau `270 × 480`.
3. **Gelombang 3 (`S15.4` + `S15.5`) · Asisten Tap-Tap Like & 5 Lampu Milestone Kanopi**:
   - State `helper` dari event `LIKE` + karakter asisten mengipas di samping gerobak, serta 5 bohlam kanopi menyala bertahap per porsi disajikan.
   - *Syarat lulus*: tidak mengurangi kuota 30 pelanggan, tidak menambah poin palsu, tidak menabrak jalur keluar bersih meja koki (`x = ±3.85`), membeku saat jeda, dan nol saat reset.
4. **Gelombang 4 (`S15.6` + `S15.7`) · Kucing Warung, SFX Denting Saji & Dialog Dua Peran**:
   - Kucing *low-poly* berekor goyang di tepi halaman, SFX denting saji tenang Web Audio, dan sahutan singkat pelanggan pada `tts.ts` saat antrean suara senggang.
   - *Syarat lulus*: iframe pratinjau tetap 100% bisu, mode suara `off`/volume `0` benar-benar hening, serta sahutan pelanggan tidak pernah memotong ucapan Gift/Follow/teguran.
