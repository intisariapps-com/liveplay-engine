# SRS Panggung Tanya 02 · Kak Nara sebagai karakter anime wanita 3D

**Game ID:** `panggung-tanya` · **Kebutuhan:** `P19`, `PT-CHAR-01` sampai `PT-CHAR-10` · **Status:** rancangan karakter. Belum ada aset anime/VRM yang diimpor, dirender, atau diuji dalam game.

## 1. Keputusan visual

Kak Nara dirancang sebagai **host wanita dewasa bergaya anime 3D**, ramah, ekspresif, dan mudah dikenali pada layar LIVE 9:16. Ciri yang dituju: rambut gelap dengan satu aksen teal, jaket navy sederhana, mikrofon headset, palet teal dan amber, serta siluet yang tetap jelas pada ukuran ponsel. Wajah, pakaian, dan proporsi akhir dibuat khas LivePlay; jangan meniru tokoh anime atau karakter berlisensi yang sudah ada.

### Arah visual dari gambar yang diberikan pemilik

Yang diambil sebagai **prinsip umum** ialah karakter 3D bergaya mainan dengan bentuk membulat, kepala lebih besar, gerak tubuh yang mudah dibaca, material lembut, dan ekspresi wajah yang tetap terlihat pada layar ponsel. Ini arahan gaya visual, bukan rancangan untuk menyalin tokoh, pakaian, lokasi, atau tata layar pada gambar.

**Rancangan orisinal Kak Nara:** perempuan dewasa dengan proporsi stylized kira-kira 1 kepala : 3,5 tinggi tubuh; rambut bob asimetris warna ungu gelap dengan lapisan teal di satu sisi; mata cokelat besar dengan alis yang dapat bergerak; rompi pendek teal berkerah amber di atas atasan krem, celana navy, sepatu koral gelap, dan mikrofon kecil. Ia berdiri di panggung tanya jawab berbentuk lingkaran dengan layar pertanyaan tersendiri. Seluruh warna, siluet, aksesori, dan latar ini ditetapkan untuk identitas game sendiri.

**Batas pembeda:** jangan memakai rambut pirang pendek di dalam tudung abu-abu, kostum dan ekspresi wajah identik, posisi tokoh di balik meja warung, papan menu/kios, susunan HUD, atau properti yang dapat membuat hasil akhir tampak sebagai salinan gambar referensi. Gambar pemilik digunakan hanya untuk analisis internal; tidak ditambahkan sebagai aset game atau dokumentasi repo.

[`apps/renderer-panggung-tanya/host.ts`](../../../apps/renderer-panggung-tanya/host.ts) adalah **prototipe mesh prosedural** yang sudah mendukung lima pose melalui kode. [Gambar konsep sebelumnya](kak-nara-konsep-3d.png) hanya eksplorasi bentuk awal dan **bukan keputusan tampilan anime wanita final**. Modul prosedural boleh menjadi fallback simulator selama model final disiapkan.

## 2. Kandidat sumber dan alat yang telah diperiksa

| Pilihan | Peran | Hasil pemeriksaan | Keputusan |
| :--- | :--- | :--- | :--- |
| [VRoid Studio](https://vroid.com/en/studio) | Membuat karakter anime sendiri dan menyimpan proyek `.vroid` | [FAQ resmi](https://vroid.pixiv.help/hc/en-us/articles/4405813333657-Can-I-use-the-models-created-with-VRoid-Studio-Stable-Ver-for-commercial-purposes) mengizinkan penggunaan komersial model buatan sendiri, dengan syarat lisensi tekstur/aset pihak lain tetap dipatuhi. | **Jalur utama** untuk identitas Kak Nara yang orisinal. Simpan sumber `.vroid` agar rambut, wajah, pakaian, dan warna dapat diubah lagi. |
| [VRoid HairSample_Female](https://github.com/madjin/vrm-samples/blob/master/vroid/beta/HairSample_Female.vrm) | Basis eksperimen rig/ekspresi wanita anime | [FAQ resmi VRoid tentang sampel](https://vroid.pixiv.help/hc/en-us/articles/4402614652569-Do-VRoid-Studio-s-sample-models-come-with-conditions-of-use) mencantumkan `HairSample_Female` sebagai **CC0**. Repositori tersebut memuat salinan `.vrm`; asal dan versi file perlu dicatat saat diunduh. | **Basis uji teknis**, lalu ubah desainnya secara nyata sebelum menjadi karakter game. Jangan menganggap seluruh sampel dalam repo mempunyai lisensi sama. |
| [VRM Add-on for Blender](https://github.com/saturday06/VRM-Addon-for-Blender) | Impor, edit rig/mesh/material, dan ekspor VRM | Repositori berlisensi MIT dan README menjelaskan impor, ekspor, serta penyuntingan VRM. | Alat untuk perubahan setelah ekspor. [FAQ VRoid](https://vroid.pixiv.help/hc/en-us/articles/360020275314-How-to-edit-a-VRM-file-Can-I-re-edit-a-VRM-file-in-VRoid-Studio) menjelaskan `.vrm` tidak dapat dibuka kembali di VRoid Studio; edit ulang di Studio memerlukan `.vroid`. |
| [`@pixiv/three-vrm`](https://github.com/pixiv/three-vrm) | Memuat avatar VRM dan mengakses humanoid/ekspresi di Three.js | Repositori berlisensi MIT; README menyatakan pemakaian VRM pada Three.js. | Kandidat adapter renderer; uji versi file sampel dan versi paket sebelum memasang dependensi. |

Lisensi **kode alat** berbeda dari lisensi **model, tekstur, dan aksesori**. Aset pihak ketiga baru boleh dimasukkan ke repo setelah sumber, lisensi per berkas, hak modifikasi, dan hak distribusinya dicatat. Jangan mengunduh avatar acak dari VRoid Hub/Sketchfab tanpa memeriksa izin pemilik model. Belum ada model pihak ketiga yang dimasukkan ke branch ini.

## 3. Kontrak karakter dan animasi

| ID | Kebutuhan dan syarat terima |
| :--- | :--- |
| `PT-CHAR-01` | Satu model wanita anime 3D yang dapat diputar kameranya; bukan sprite, gambar 2D, atau video loop. Render diuji dari depan, tiga perempat, dan samping. |
| `PT-CHAR-02` | Berkas sumber edit tersedia (`.vroid` bila dibuat di Studio, atau `.blend` bila diedit lanjut), beserta VRM hasil ekspor dan catatan sumber/lisensi aset. |
| `PT-CHAR-03` | Rig humanoid menyediakan kepala/leher, torso, kedua bahu/lengan/siku/tangan. Pose `idle`, `listen`, `think`, `speak`, `celebrate` bergerak kontinu tanpa sendi terbalik atau pakaian menembus badan secara mencolok. |
| `PT-CHAR-04` | Ekspresi minimal netral, penasaran, berpikir, berbicara, gembira, dan kedip. Mapping blendshape/morph VRM diperiksa pada model terpilih; nama ekspresi tidak diasumsikan sama pada semua berkas. |
| `PT-CHAR-05` | Audio TTS memicu gerak mulut dari amplitudo atau viseme bila tersedia. Mulut kembali netral saat audio selesai, dilewati, dijeda, atau dibatalkan; gerak hanya saat audio aktif. |
| `PT-CHAR-06` | Host tetap terbaca di frame 9:16 tanpa menutup kartu pertanyaan, subtitle, atau overlay LIVE. Kamera dekat saat bicara; kamera lebar saat transisi, mengikuti batas rotasi S28. |
| `PT-CHAR-07` | Loader memiliki fallback ke host prosedural jika file gagal, terlambat, atau tidak kompatibel. Jeda/resume/reset tidak menggandakan scene, animation mixer, atau audio; resource dilepas saat ganti game. |
| `PT-CHAR-08` | Uji visual dan kinerja dijalankan pada simulator browser: beberapa menit animasi, kedip, ekspresi TTS, transisi pose, dan penempatan 9:16. Target ukuran/poligon ditentukan dari pengukuran aktual, bukan diasumsikan dari berkas contoh. |
| `PT-CHAR-09` | Review desain dalam tiga tampak dan satu frame 9:16 memastikan proporsi, rambut, pakaian, panggung, dan HUD berbeda jelas dari gambar referensi; hasil review dicatat sebelum model final diimpor. |
| `PT-CHAR-10` | Proporsi chibi yang dipilih tetap kompatibel dengan rig humanoid dan pose bicara; uji gerak bahu/siku, leher, mata, dan mulut pada model sesungguhnya. Jika penyesuaian proporsi merusak rig, rapikan rig di Blender sebelum ekspor. |

## 4. Rencana integrasi

1. Buat desain Kak Nara di VRoid Studio dan simpan `.vroid`. Bila memakai `HairSample_Female` untuk eksperimen, buka `.vrm` di Blender dan simpan `.blend`; jangan menyebutnya sumber `.vroid` yang dapat diedit di Studio.
2. Pilih satu versi VRM yang didukung adapter. Uji import, skeleton, ekspresi, tekstur, dan orientasi model secara terpisah sebelum mengubah registry game.
3. Buat adapter di `apps/renderer-panggung-tanya/` yang menerjemahkan state Q&A menjadi pose humanoid dan ekspresi. Game hanya mengirim state/level audio; renderer menangani model dan animation mixer.
4. Sambungkan ke scene simulator `panggung-tanya`, kamera 9:16, kartu pertanyaan, TTS stub, lalu TTS aktual. Jalankan tes unit, browser, anti-static, dan evaluasi visual sebelum UAT LIVE.

**Belum diputuskan:** aset final, suara host, dan apakah jalur awal memakai model buatan sendiri atau mengadaptasi sampel CC0. Kandidat utama adalah membuat Kak Nara sendiri di VRoid Studio lalu menyempurnakan proporsi/rig di Blender agar identitas game konsisten dan sumber edit lengkap.
