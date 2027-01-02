# Warung Bakso 04 — Visual 3D, Kamera 4-Mode, HUD 9:16 & Zona Aman

> **Sumber Kode:** `apps/renderer-warung-bakso/index.ts`, `art.ts`, `tables.ts`, `chef.ts`, `sky-props.ts`, `weather.ts`, `stage-life.ts`, `camera.ts`, `hud.ts`, `board.ts`, `layout.ts`, `safe-zone.ts`, `shop-text-bounds.ts`, `style.css`
> **ID Spesifikasi:** `S15.0–S15.7`, `S20`, `S25-CAM-4MODE`, `WB-SAFE-ZONE`

---

## 1. Dunia 3D Warung Bakso (`art.ts`, `tables.ts`, `chef.ts`, `sky-props.ts`)

- **Rasio Kanvas Permanen:** Vertikal `9:16` (*portrait*) dioptimalkan untuk TikTok LIVE Studio Browser Source maupun pratinjau Dashboard.
- **Struktur Adegan:**
  - Gerobak & kanopi strip merah-putih **WARUNG BAKSO NUSANTARA** dengan papan nama 3D dan banner bawah kanopi (`shop-text-bounds.ts`).
  - Koki utama di balik gerobak (`chef.ts`) dengan panci kuah mengepul, mangkuk, dan botol saus/kecap.
  - 2 meja panjang ramping + 6 bangku kanan-kiri per meja (total 12 slot duduk `SEAT_COUNT = 12` di luar daun meja) serta piring/mangkuk dinamis per slot (`bowls` + `spilled`).
  - Langit, awan, matahari/bulan, bintang, dan pepohonan tepi (`sky-props.ts`, `weather.ts`).

---

## 2. Animasi Hidup (`S15.0–S15.7` — `stage-life.ts`, `chef.ts`)

| Kode | Elemen Hidup | Perilaku Visual |
| :---: | :--- | :--- |
| `S15.0` | Pernapasan & idle koki | Bobbing halus, kedipan, dan gerakan tangan saat mengaduk kuah |
| `S15.1` | Uap kuah panci | Partikel uap naik kontinu dari dandang bakso |
| `S15.2` | Gerak pelanggan | Ayunan jalan (`WALK_TO_QUEUE` / `WALK_TO_SEAT`), anggukan makan (`EATING`), lompat/joget emote |
| `S15.3` | Reaksi porsi pedas/jumbo | Efek uap merah/api & ukuran mangkuk jumbo |
| `S15.4` | Lingkungan & langit | Awan melayang, pepohonan bergoyang saat berangin, tetes hujan & kilat |
| `S15.5` | Lampu warung malam | Lampion/lampu menyala hangat otomatis saat suasana `malam` atau `nightparty` |
| `S15.6` | Aksen panggung | Properti hidup tepi warung agar sudut kanan-kiri tidak terasa statis |
| `S15.7` | Reaksi gift & FEVER | Koki salto saat Galaxy, sembur api saat Cabai, lampu berkedip saat FEVER 2× |

- **Masuk pelanggan bersamaan:** Fase `SPAWN` memberi titik awal kiri yang berbeda menurut indeks antrean. Setiap nameplate tetap pada koordinat horizontal kepala karakter selama berjalan; sistem hanya boleh menggeser vertikal untuk menghindari tabrakan dan menyembunyikannya sementara bila tidak ada ruang aman.

---

## 3. Sistem Kamera Permanen 4-Mode & Auto-Director (`camera.ts`)

Selaras kontrak permanen lintas game (`S25`), Warung Bakso menyediakan 4 tombol mode kamera di panel Pratinjau 9:16 + API `/api/camera`:

| Mode | Label UI | Perilaku Kamera |
| :--- | :--- | :--- |
| `auto` | **Auto** | **Auto-Director 3-Lapis** (berputar halus setiap ~13 detik bila `autoCam` aktif, dan otomatis *override* fokus ke momen gift/drama/closing). |
| `iso` | **Wide 3D** | Sudut isometrik penuh menampakkan seluruh kanopi, koki, antrean, dan 4 meja. |
| `chef` | **Hero** | *Close-up* ekspresif ke koki & dandang bakso di depan gerobak. |
| `orbit` | **Orbit** | Kamera mengorbit sinematik 360° mengelilingi warung. |

- **Sinkronisasi Real-Time ke LIVE Studio (`POST /api/camera` → WebSocket `cameraMode`):** Setiap klik tombol `Auto | Wide 3D | Hero | Orbit` di Dashboard mengirim `POST /api/camera` ke server, disimpan di state server (`cameraMode`), lalu di-broadcast lewat WebSocket ke **seluruh klien aktif** (termasuk Browser Source TikTok LIVE Studio dan Pratinjau 9:16 untuk semua game). Klien yang baru dibuka/refresh langsung menerima `cameraMode` terbaru saat handshake WebSocket.
- **Pelacakan ID Animasi di Terminal (`[Animasi]` & `[TTS]`):** Server mencatat `[Animasi] <id> | cam=<mode>` setiap kali aksi animasi dimulai (`gift:<key>`, `crown_coup:<eventId>`, `drama:<kind>#<id>`, `fever:2x`, `challenge:<status>`) serta melampirkan `anim=<id>` pada setiap baris log `[TTS] Klip neural siap` untuk pemetaan 1-ke-1 antara ucapan TTS dan animasi 3D.
- Saat gift `drone` (Sutradara 360°) aktif, kamera otomatis melakukan sapuan orbit dramatis lalu kembali ke mode semula.
- **Hero layanan, persiapan, dan handoff (`WB-SERVE-HANDOFF-CAM`):** snapshot membawa ID, target pelanggan/kursi, dan fase `prepare (10 dtk) → pickup → handoff → follow/return`. Selama fase `prepare → pickup → handoff`, kamera mengambil framing **Hero Close-Up** menghadap Koki dan pelanggan target di konter; **barisan antrean di belakang tetap berada pada posisi antre normal (`position()`) dan tidak dipindahkan keluar layar** agar suasana warung tetap alami (batas render maksimum 10 avatar antre dan anti-tumpuk nameplate tetap dijaga). Begitu masuk fase `follow` (avatar menerima mangkuk dan berjalan `WALK_TO_SEAT` menuju kursinya) atau `return` (Koki kembali dari meja VIP), kamera melakukan **tarik keluar (*pull-out*) secara halus** mendekati sudut wide sambil menggeser `lookAt` mengikuti pergerakan avatar menuju meja, lalu berlanjut mulus ke Auto-Cam normal tanpa lompatan ketika shot selesai. Panel antrean HUD tetap terlihat dan urutan antre tidak berubah. TTS status “sedang disiapkan” dikirim di awal fase untuk memberi jalur sintesis/pemutaran 10 detik; sukses/skor `SERVE` tetap hanya pada handoff. VIP juga mendapat 10 detik persiapan sebelum lintasan antar 4 detiknya. Auto-Cam default mengambil Hero sementara; mode manual **Hero/close-up** juga mengikuti target layanan walaupun Auto-Cam OFF dan dapat mengambil shot yang masih aktif bila dipilih saat layanan berjalan. Mode manual Iso/Orbit tetap diprioritaskan. Gift cinematic tetap mengalahkan Hero dan layanan yang tertutup gift dilewati, tidak diputar ulang terlambat. Reminder S08 memakai ID unik dan target sumber/pelanggan/kursi setelah layanan berakhir bila masih berlaku. Clock game membekukan semua tahap saat pause.

---

## 4. HUD 9:16, Zona Aman TikTok & Batas Teks Kanopi (`safe-zone.ts`, `shop-text-bounds.ts`)

1. **Standar Kanvas TikTok LIVE Studio & Zona Aman HP `9:19.5` (`packages/game-sdk/tiktok-safe-zone.ts`, `safe-zone.ts`):**
   - **Standar Pasang LIVE Studio:** Kanvas & Browser Source **`1080 × 1920` (9:16, X:0, Y:0, tanpa crop/zoom, Non-Admin)**; tersedia garis bantu visual sementara via parameter URL `?safezone=1`.
   - **Zona Atas HP (`0%–13.5%`):** Dikosongkan penuh untuk profil host + bar `Peringkat Harian / Galeri` TikTok.
   - **Papan Nama Permanen (`🍲 WARUNG BAKSO NUSANTARA` · `.mb-brand` · `top: 12.8%`, kiri-tengah di atas Buku Menu):** Menampilkan identitas warung secara utuh di atas Buku Menu tanpa terpotong; papan nama 3D di atap kanopi disembunyikan agar tidak tampil terpotong setengah di belakang Buku Menu (spanduk 3D di bawah kanopi tetap utuh).
   - **Header Status Dinamis Buku Menu (`.mb-header`):** Disembunyikan saat *idle* agar tidak menduplikasi `.mb-brand`. Hanya tampil saat ada status aktif (`Masak ... · @Nama`, `FEVER 2×`, `Siap Buka`, `Dijeda`, atau `Koneksi terputus`).
   - **Timer `LIVE` (`top: 12.8%; right: 6%`):** Terpisah rapi di kanan atas di atas Buku Menu agar tidak pernah bertabrakan dengan papan nama maupun Header Pill.
   - **Zona Papan Menu Nusantara (`top: 15.8%; width: 88%`, `menuStyle`):** Tiga gaya berlaku langsung tanpa reset dan menggunakan zona, brand, serta header status yang sama. Opsi default `book` tetap Buku Menu 2-Halaman: daftar perintah 1–6 di kiri, gift dinamis di kanan, serta footer `💳 BAYAR = Sopan · 🏃 KELUAR = Kabur!`; perilaku dan styling default tidak berubah.
     - **`ticker-compact` — Pita 3 Gift Bergilir:** mengganti buku/footer dengan satu panel gelap berbingkai emas berisi tiga kartu gift. Setiap kartu menampilkan ikon/nama gift dan aksi yang disediakan `giftMenu` dari preset aktif. Halaman 1–3 dan 4–6 berganti tiap 6 detik sesi; jumlah halaman dihitung dari katalog aktual, sehingga katalog pendek tidak membuat halaman kosong. Header panel menunjukkan rentang dan jumlah gift. Saat katalog kosong, satu kartu fallback `🎁 Gift LIVE · Reaksi warung` tetap tampak. Perubahan halaman memakai geser horizontal lembut; kartu masuk berurutan dengan naik/fade singkat.
     - **`minimal-fyp` — Satu Perintah Warung Bergilir:** mengganti buku/footer/pita gift dengan satu kartu horizontal gelap berbingkai emas. Kartu menampilkan nomor, ikon, label, dan `Ketik N` dari enam perintah Warung Bakso (`Bakso Urat`, `Bakso Mercon`, `Bakso Jumbo`, `Bakso Komplit`, `Bersih Meja`, `Joget Warung`). Perintah berganti tiap 6 detik sesi, sehingga kontennya berbeda dari ticker yang menampilkan katalog gift. Kartu masuk dengan fade dan gerak naik singkat.
     - **Waktu dan gerak:** Kedua rotasi dihitung dari `liveSession.elapsedSec`, bukan timer browser; jeda sesi membekukan pilihan dan melanjutkan urutan saat sesi berjalan kembali. Opsi `prefers-reduced-motion: reduce` mematikan transisi masuk. Keduanya hanya mengubah HUD menu Warung Bakso, bukan menu Panjat Pinang.
   - **Footer Dinamis Terpadu Buku Menu (`.mb-footer`):** Pil `#call` terpisah disembunyikan di mode Buku Menu (`v4-hype`) dan digabung ke pita coklat bawah Buku Menu dengan rotasi otomatis 4 slot setiap 5 detik (`1–4 / BAKSO`, `BAYAR / KELUAR`, `5 / BERSIH` atau `6 / JOGET`, `3× HUJAN / MALAM / PAGI!`), ditambah override prioritas peringatan meja penuh (`BERSIH`). Saat sesi `ready`/`paused`/`offline`, pesan warning hanya tampil di `.mb-header` agar tidak ganda.
   - **Slot Banner Tunggal (`top: 35.8%`):** `.spotlight`, `.chef-bubble`, `.closing-banner`, dan `.cook-pill` (disembunyikan di mode Buku Menu karena sudah terwakili `.mb-header`) ditempatkan di `top: 35.8%` tepat di bawah `.mb-footer` agar lampu gantung & wajah koki tetap lega.
   - **Subtitle TTS Transparan vs Kartu Prioritas Solid:** Ucapan TTS biasa (`.chef-bubble`, `.spotlight.caption`, dan `.spotlight.is-dialogue`) tampil **transparan tanpa kotak latar** dengan *text-shadow* outline gelap ala subtitle TikTok. Event prioritas (**Tantangan `challenge`, Drama `drama`, Pengingat S08 `reminder`, dan `SOFT_CTA`**) tetap terkunci sebagai **1 kartu solid ber-background** sehingga tidak pernah berkedip/tertimpa oleh caption TTS transparan selama suara diputar.
   - **Label Karakter di Atas Kepala Ringkas (`.label`):** Titik jangkar diproyeksikan dari batas atas bounding box karakter aktual, dan tepi bawah pil menempel di atas kepala (`translateY(-100%)`). Nameplate pelanggan tetap tepat pada proyeksi kepala; label disembunyikan selama seluruh kotak label belum masuk ke viewport, sehingga tidak muncul menempel di tepi saat karakter masih di luar frame ketika spawn/keluar. Pencegahan tumpang tindih memakai ukuran kotak DOM label; posisi horizontal tidak digeser dan label hanya boleh bergerak ke atas maksimal 9%. Jika tidak ada ruang pada kolom kepala pemilik, label disembunyikan sementara agar tidak tampak menjadi milik karakter lain. `Tamu Baru` tampil 1 baris ringkas (`🍜 Nama`), sedangkan gelar naik/Sultan/Reputasi (`👑 Sultan`, `Juragan Kuah`, `⭐ Teladan`, `🚨 BURONAN`) tampil dalam ukuran mini (`~1.0cqw`), serta lebih ringkas saat masih berada di barisan antrean.
   - **Panel Daftar Antrean Kiri (`.queue-card` · `left: 6%; bottom: 13%; width: 40%` · berbasis SQLite `viewer_profiles`):** Tampil sejajar dan seragam (gaya kartu gelap berbingkai emas) dengan kartu **👑 Sultan Bakso** di kanan (`right: 6%; bottom: 13%; width: 40%`), menampilkan urutan antre beserta status riwayat beli lintas sesi dari SQLite (`Baru` / `2×` / `5×⭐` / `🚨`). Panel tetap terlihat saat antrean kosong dengan teks keadaan kosong agar penonton tahu panel antrean aktif. Kotak dan teks harus berada di safe zone 9:16 dan tidak menutupi kartu Sultan atau kontrol bawah.
   - **Papan Sultan Bakso lintas sesi:** Urutan berasal dari `state.scores`, dengan `points` sebagai skor Bakso gabungan: poin gift sesuai koin dan +1 setiap mangkok yang sudah disajikan. Setiap baris menampilkan `poin · 🍜jumlah tersaji`; `servedOrders` tidak terpengaruh oleh gift dan menjadi dasar ucapan pelanggan langganan. Sumber simulator dan TikFinity tetap terpisah. Nama pemain dan mahkota memakai peringkat yang sama.
   - **Panel Tes SFX Dashboard (Tab `5. Audio & Cuaca`):** Operator dapat menguji langsung SFX Warung Bakso (Pesanan Masuk, Masak Selesai, Gift, Bayar/Kabur, Hujan) dari Dashboard lokal setara Panjat Pinang.
2. **Batas Teks Kanopi (`S20` — `shop-text-bounds.ts`):**
   - Menjamin teks papan nama dan *running banner* kanopi tidak pernah meluber keluar lebar bingkai 3D (`fitTextToCanvas`).
3. **Sinkronisasi Pratinjau Dashboard:**
   - Iframe pratinjau Dashboard memuat `/game.html?preview=1` dengan `Cache-Control: no-store`, rasio pas 9:16 atas-bawah, tombol `Salin` yang selalu sinkron dengan `linkMode` aktif, dan toggle suara/rekam AI.
