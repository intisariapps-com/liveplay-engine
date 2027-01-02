# Panduan Peta Fitur & Kamus Log Terminal LivePlay

Dokumen ini adalah **peta bahasa manusia** untuk memahami apa saja yang sebenarnya berjalan di layar LIVE, apa pemicunya, di mana tombol pengaturannya di Dashboard, dan apa arti setiap baris log di terminal.

---

## Bagian 1 — Warung Bakso Nusantara (`warung-bakso`)

### 1.1 Apa yang Bisa Dilakukan Penonton lewat Chat?

| Perintah Chat Penonton | Apa yang Terjadi di Layar 3D? | Catatan / Syarat |
|---|---|---|
| `BAKSO` / `1` | Penonton masuk antrean, duduk di meja, lalu koki memasak & mengantar bakso hangat. | Maksimal 2 pesanan gratis bagi non-follower (bisa diatur di **3. Gameplay**). |
| `PEDAS` / `2` | Memesan **Bakso Pedas** (efek ekstra & hitung progres tantangan pedas). | Sama seperti pesan bakso biasa. |
| `JUMBO` / `3` | Memesan **Bakso Jumbo** (porsi besar & hitung progres tantangan pedas). | Sama seperti pesan bakso biasa. |
| `JOGET` / `LOMPAT` / `MANTAP` / `4` | Karakter penonton di meja bergoyang/melompat/jempol + memicu progres tantangan joget. | Hanya untuk penonton yang sudah ada di warung. |
| `BERSIH` / `5` | Koki keluar lewat samping gerobak membersihkan seluruh mangkuk kotor di meja kosong. | Jika semua meja bersih, koki tidak jadi keluar (diabaikan). |
| `HUJAN` / `MALAM` / `6` | Vote ganti suasana/cuaca (butuh 3 vote, atau 1 vote langsung untuk VIP / saat tantangan cuaca aktif). | Hanya aktif jika mode suasana = `auto`. |
| `BAYAR` / `LUNAS` | Pelanggan yang sedang makan membayar jujur → status reputasi naik ke **TELADAN** (≥5x bayar) & dapat ucapan terima kasih. | Bagian dari Modul 8 (Ekonomi Kejujuran). |
| `KELUAR` / `KABUR` | Jika belum bayar saat masih makan → animasi kocak **Kabur / Dine & Dash** (≥3x jadi **BURONAN**). Jika sudah bayar / VIP → pulang normal. | Mode animasi kabur bisa diubah/dimatikan (`off`) di **3. Gameplay**. |
| Kata candaan (`utang`, `bon`, `diskon`, dll.) | Koki membalas singkat dengan celotehan lucu (`CHAT_GIMMICK`). | Cooldown 8 detik, tidak memengaruhi antrean. |

### 1.2 Fitur yang Berjalan Otomatis di Balik Layar

| Nama Fitur | Apa yang Terjadi di Layar / Audio? | Kapan Muncul? | Cara Atur / Matikan di Dashboard |
|---|---|---|---|
| **Sapaan Penonton Masuk (`JOIN`)** | Koki menyapa penonton yang baru masuk room (membedakan penonton baru vs yang pernah mampir). | Setiap ada event `JOIN` (jeda default **10 dtk**, rentang 3–60 dtk). | **4. Dialog & Reaksi** → *Sambut penonton masuk (JOIN)* & *Jeda sapaan*. |
| **Drama Warung (3 Jenis)** | Kejadian spontan + prop 3D + dialog koki: (1) `chef-sleepy` (*Koki Ngantuk* — gelembung tidur), (2) `treat-warung` (*Traktir Warung* — mangkuk sorak), (3) `broth-fortune` (*Ramalan Kuah* — centong emas berayun). | Otomatis setiap `dramaIntervalSec` (default **70 dtk**) saat tidak ada gift & tidak overload. | **4. Dialog & Reaksi** → *Drama Warung* (`dramaEnabled`) & *Interval drama*. |
| **Micro-Challenge (7 Jenis)** | Banner tantangan 30 detik berprogres: **Bersih**, **Salip Takhta Sultan**, **Tap/Komentar Bangunkan Koki**, **Ketik Joget**, **Bakso Pedas**, **Pilih Cuaca**, dan **Misi Kilat** (3 interaksi bebas → pesta lampu 6 dtk). | Otomatis setiap `microChallengeIntervalSec` (default **120 dtk**, rentang 60–600 dtk) secara bergilir. | **3. Gameplay** → *Tantangan Mini (Micro-Challenge)* & *Jeda minimum*. |
| **Suasana & Cuaca Otomatis** | Langit & suara latar berganti otomatis (`warung` → `angin` → `hujan` → `petir` → `malam` → `pagi`). | Berjalan sesuai jam sesi selama mode suasana `auto`. | **5. Audio & Cuaca** → Mode suasana & volume latar. |
| **Auto-Clean Meja** | Koki otomatis membersihkan meja kosong yang kotor sebelum menumpuk tumpah. | Setelah `autoCleanSec` (default **5 dtk**) meja kosong kotor. | **3. Gameplay** → *Auto-Clean* & *Batas Mangkuk*. |
| **Kamera Auto-Cam + Hero Sajian** | Kamera mendekat ke Koki & penerima saat mengantar pesanan (Hero), lalu kembali halus ke sudut warung. | Otomatis saat `autoCam` ON; bisa dikunci manual lewat tombol kamera Pratinjau. | Pratinjau 9:16 (kanan) atau **3. Gameplay**. |
| **Pengingat Antrean (`S08`) & Rekap Rutin** | Koki mengingatkan pelanggan lama agar gantian meja, dan merangkum like/sajian tiap ~55 dtk. | Saat antrean penuh atau ada like/order terkumpul. | **4. Dialog & Reaksi** → *Dialog V5 S.A.N.J.U.N.G.*. |

### 1.3 Efek Gift (6 Gift Berurutan + VIP)

| Gift (Simulasi / LIVE) | Efek Visual 3D & Keuntungan Pengirim |
|---|---|
| **1. Rose / Mawar** (1 koin) | Hujan Mawar + buka akses **Kursi VIP 30 detik**. |
| **2. Parfum / Bakso Jumbo** (20 koin) | Bakso Raksasa jatuh + perpanjang VIP + poin Sultan. |
| **3. Donat** (30 koin) | Topan Bakso + perpanjang VIP. |
| **4. Corgi** (299 koin) | Parade Bakso Sultan (Corgi) + perpanjang VIP. |
| **5. Money Gun** (500 koin) | Hujan Emas + perpanjang VIP. |
| **6. Galaxy** (1000+ koin) | Nebula & Salto Koki (Grand Finale) + perpanjang VIP. |

*(Gift lain seperti Kopi = Turbo Koki, Cabai = Koki Pedas, Kacamata = Kamera 360°, Gift dari penonton lain saat ada yang kabur = **Gift Rescue** menyelamatkan pelanggan kabur!)*

---

## Bagian 2 — Panjat Pinang 3D (`panjat-pinang`)

### 2.1 Apa yang Bisa Dilakukan Penonton lewat Chat?

| Perintah Chat Penonton | Apa yang Terjadi di Layar 3D? | Catatan / Syarat |
|---|---|---|
| `PINANG` / `IKUT` / `1` | Mendaftar masuk **antrean pemanjat** tiang pinang 15 meter. | Nama masuk antrean reguler. |
| `HADIR` | Konfirmasi kehadiran saat nama dipanggil MC → langsung hitung mundur `3–2–1` lalu mulai memanjat. | Jika tidak mengetik `HADIR` dalam batas waktu, giliran dilewati. |
| `NAIK` / `GAS` / `2` | Mendorong pemanjat aktif naik lebih tinggi di tiang. | Menyelamatkan pemanjat saat hampir terpeleset (*cliffhanger*). |
| `LICIN` / `OLI` / `3` | Menambah oli di tiang sehingga pemanjat makin licin/melorot. | Kubu *Troll* (seru-seruan). |
| `KAPUR` / `4` | Mengelap/mengurangi kadar oli di tiang agar pemanjat lebih kuat mencengkeram. | Kubu *Helper*. |
| `SORAK` / `GONG` / `TAWA` / `5` | Memicu reaksi sorakan warga desa di sekitar lapangan. | Efek keramaian panggung. |
| `HUJAN` / `MALAM` / `6` | Vote mengganti cuaca/suasana lapangan kampung 17-an. | Saat mode cuaca `auto`. |

### 2.2 Fitur yang Berjalan Otomatis di Balik Layar

| Nama Fitur | Apa yang Terjadi di Layar / Audio? | Kapan Muncul? | Cara Atur / Matikan di Dashboard |
|---|---|---|---|
| **Sapaan Penonton Masuk (`JOIN`)** | MC menyapa penonton baru (`JOIN_NEW`) atau yang kembali (`JOIN_RETURNING`) dengan **Prioritas P1** (tahan pergantian fase reguler). | Setiap event `JOIN` (jeda default **10 dtk**, rentang 3–60 dtk). | **4. Dialog & Reaksi** → *Sambut penonton masuk (JOIN)* & *Jeda sapaan*. |
| **Pacing 4 Fase & Kurva Oli** | Tingkat kelicinan tiang otomatis mengikuti durasi sesi agar lomba seru dari awal hingga akhir ronde. | Otomatis mengikuti durasi ronde (atau `liveCycle`). | **3. Gameplay** → *Durasi & Fisika*. |
| **Kamera Auto-Director (Anti-Pusing)** | Kamera berganti halus setiap 14 dtk antara 3 sudut depan (`climberFollow → widePole → closeupHero`, selalu di depan tiang, tidak berputar ke belakang). | Otomatis saat pemanjat memanjat (`CLIMBING`). | Pratinjau 9:16 (tombol kamera manual). |
| **Sesi Istirahat (`Break`)** | Jeda singkat setelah beberapa peserta selesai (mis. tiap 2 peserta): mode **Target Tap**, **Komentar**, atau **Tanya Jawab MC (AI Sidecar)**. | Setelah `N` peserta selesai memanjat. | **3. Gameplay** → sub-tab *Sesi Istirahat*. |
| **Tanya Jawab MC (AI Local Sidecar)** | Mengumpulkan komentar penonton dalam jendela 2–10 menit, mengirim ke Gemini WebAPI lokal (`127.0.0.1:4981`), lalu MC membacakan 1–5 jawaban + simpan ke Cache cadangan. | Berjalan berkala saat aktif & diputar pada jeda `break-qa`. | **3. Gameplay** → sub-tab *Tanya Jawab MC (AI)* + **Pengaturan Aplikasi** (login profil Chrome). |

### 2.3 Efek Gift (6 Gift Berurutan 17-an)

| Gift (Simulasi / LIVE) | Kubu | Efek Visual 3D & Gameplay |
|---|---|---|
| **1. Nusantara Coin / Rose** (1 koin) | Helper | Kapur putih + langsung dapat tiket antre reguler. |
| **2. Botol Harapan / Parfum** (9–20 koin) | Helper | Aura VIP + Perisai + masuk antrean **VIP #1–#2**. |
| **3. Topi** (99 koin) | Troll | Pusaran angin topan + tambah oli +35%. |
| **4. Konfeti** (100 koin) | Troll | Ledakan kembang api 17-an + Panggung 360° + 2× Poin. |
| **5. Kembang Api / Money Gun** (500–1088 koin) | Helper | Tangga + Jetpack Roket Merah-Putih naik cepat. |
| **6. Bundaran HI / Galaxy** (1000–16999 koin) | Helper | Pesta Kemerdekaan / Roket Puncak Grand Finale. |

---

## Bagian 3 — Kamus Lengkap Log Terminal (`node apps/server/cli.ts`)

Saat melihat layar hitam terminal, berikut arti setiap tag yang muncul:

### 3.1 Tag Utama Sistem
| Baris Log Terminal | Artinya dalam Bahasa Sederhana |
|---|---|
| `[HTTPS] Sertifikat lokal aktif` | Server berjalan aman di `https://127.0.0.1:3210` (siap untuk OBS/LIVE Studio tanpa tunnel). |
| `[WS] Tersambung \| klien 2` | Jumlah layar yang terhubung ke server (biasanya `1` = Pratinjau Dashboard, `2` = OBS / LIVE Studio). |
| `[Suasana] warung / angin / hujan / petir / malam / pagi` | Suasana latar & suara ambient yang sedang diputar di layar game (volume & mode `auto`/`manual`). |
| `[15 dtk] chat ... \| pesanan ... \| WS 2` | Laporan ringkas otomatis setiap 15 detik tentang aktivitas penonton. |
| `[Warung] Pelanggan aktif 1 \| kursi 1 \| selesai 2` | Jumlah pelanggan di warung, kursi terisi, dan total porsi yang sudah selesai disajikan. |
| `[Animasi] drama:broth-fortune#2 \| cam=default` | Animasi besar yang sedang tampil di panggung 3D (`drama:...` = Drama V5 ke-`#2`, `gift:rose` = animasi Gift Rose) beserta sudut kamera aktif. |
| `[TTS] Klip neural siap (Koki, 48kHz) \| ...` | Audio suara TTS (Edge/Azure) berhasil dibuat dan dikirim ke layar `/game` untuk diputar. |

### 3.2 Kode Kategori Ucapan di Log `[TTS]` & `[VoiceRule]`
| Kode di Log | Artinya (Apa yang Sedang Diucapkan Koki / MC?) |
|---|---|
| `[VoiceRule] NIGHT_CONTEXT` | Aturan suara malam hari (aktif otomatis jam **23:00–04:00 WIB**): menyapa *"Halo tim begadang {nama}!"*. |
| `[VoiceRule] COMEBACK` | Aturan suara menyapa penonton lama yang baru mampir lagi setelah ≥3 hari tidak muncul. |
| `ORDER_ONE` | Balasan cepat saat penonton pertama kali memesan bakso. |
| `ORDER_ACTIVE` | Ucapan koki saat sedang menyiapkan / mengantar pesanan ke meja penonton. |
| `SOFT_CTA:free` / `SOFT_CTA:follow` / `VIP_ACCESS_EXPLAIN` | Ajakan halus otomatis (ajak ketik bakso / follow / info akses VIP — seimbang rasio 3:1). |
| `ROUTINE_SUMMARY` | Rekap santai tiap ~55 detik (*"Makasih 5 like dan 2 porsi tersaji..."*). |
| `IDLE_FUN` | Celotehan santai koki saat warung sedang sepi agar siaran tidak hening. |
| `CHAT_GIMMICK` | Balasan kocak koki terhadap chat candaan (*utang*, *bon*, *diskon*). |
| `DRAMA_EVENT` | Ucapan pembuka/berhasil/penutup untuk salah satu dari 3 Drama V5 (`chef-sleepy`, `treat-warung`, `broth-fortune`). |
| `MICRO_CHALLENGE` | Ucapan pembuka/progres/menang/habis waktu untuk 7 Micro-Challenge (termasuk *Misi Kilat*). |
| `VIP_ACCESS` / `VIP_EXIT` | Sambutan saat kursi VIP dibuka/diperpanjang oleh gift, dan pamitan saat waktu VIP selesai. |
| `JOIN` / `JOIN_RETURN` / `JOIN_NEW` / `JOIN_RETURNING` | Sapaan penonton yang baru masuk room LIVE dari bank dialog SQLite S.A.N.J.U.N.G. |
| `GIFT_CALLOUT` / `GIFT_SMALL` / `GIFT_MID` / `GIFT_SULTAN` | Ucapan terima kasih / reaksi panggung saat ada penonton mengirim gift. |
| `PAY_HONEST` / `DASH_RESCUE` / `BURONAN_REDEEM` | Ucapan Modul 8: terima kasih bayar jujur, penyelamatan pelanggan kabur oleh gift, atau pemutihan status Buronan. |
