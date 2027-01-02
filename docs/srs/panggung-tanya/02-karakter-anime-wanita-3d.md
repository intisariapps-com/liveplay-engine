# SRS Panggung Tanya 02 · Bu Guru Nara sebagai karakter 3D

**Game ID:** `panggung-tanya` · **Kebutuhan:** `P28`, `PT-CHAR-01` sampai `PT-CHAR-10`, `PT-GURU-NUSANTARA` · **Status:** host prosedural Bu Guru Nara dan lima pose tersedia dalam pratinjau; belum ada aset VRM atau game aktif.

## 1. Keputusan visual

Bu Guru Nara adalah **host wanita dewasa bergaya chibi 3D** yang ramah, ekspresif, dan terbaca pada pratinjau 9:16. Desain aktif memiliki rambut bob gelap beraksen teal, kacamata emas, blazer navy dengan panel batik prosedural, blus krem, rok, sepatu, headset, buku, serta penunjuk kayu. Model ini orisinal dan dibuat lewat kode Three.js; belum dinyatakan sebagai aset VRM final.

### Arah visual dari gambar yang diberikan pemilik

Yang diambil sebagai **prinsip umum** ialah karakter 3D bergaya mainan dengan bentuk membulat, kepala lebih besar, gerak tubuh yang mudah dibaca, material lembut, dan ekspresi wajah yang tetap terlihat pada layar ponsel. Ini arahan gaya visual, bukan rancangan untuk menyalin tokoh, pakaian, lokasi, atau tata layar pada gambar.

**Identitas aktif `PT-GURU-NUSANTARA`:** Bu Guru Nara berdiri di podium kecil dalam kelas Nusantara modern, di samping papan pertanyaan. Kacamata, buku, pointer, dan batik membedakan siluetnya dari host warung dan gambar referensi. Sumber batik adalah tekstur prosedural, bukan aset motif pihak ketiga.

**Batas pembeda:** jangan memakai rambut pirang pendek di dalam tudung abu-abu, kostum dan ekspresi wajah identik, posisi tokoh di balik meja warung, papan menu/kios, susunan HUD, atau properti yang dapat membuat hasil akhir tampak sebagai salinan gambar referensi. Gambar pemilik digunakan hanya untuk analisis internal; tidak ditambahkan sebagai aset game atau dokumentasi repo.

[`apps/renderer-panggung-tanya/host.ts`](../../../apps/renderer-panggung-tanya/host.ts) adalah **model mesh prosedural aktif dalam pratinjau** dengan lima pose, kedip, gerak alis, dan rongga mulut yang mengikuti amplitudo saat berbicara. [Gambar konsep sebelumnya](kak-nara-konsep-3d.png) hanya eksplorasi bentuk awal, bukan tampilan aktif. Jalur VRM di bawah menjadi opsi pengembangan lanjutan; implementasi sekarang tetap dapat diedit penuh melalui kode.

## 2. Kandidat sumber dan alat yang telah diperiksa

| Pilihan | Peran | Hasil pemeriksaan | Keputusan |
| :--- | :--- | :--- | :--- |
| [VRoid Studio](https://vroid.com/en/studio) | Membuat karakter anime sendiri dan menyimpan proyek `.vroid` | [FAQ resmi](https://vroid.pixiv.help/hc/en-us/articles/4405813333657-Can-I-use-the-models-created-with-VRoid-Studio-Stable-Ver-for-commercial-purposes) mengizinkan penggunaan komersial model buatan sendiri, dengan syarat lisensi tekstur/aset pihak lain tetap dipatuhi. | **Opsi lanjutan** untuk versi VRM Bu Guru Nara. Simpan sumber `.vroid` agar rambut, wajah, pakaian, dan warna dapat diubah lagi. |
| [VRoid HairSample_Female](https://github.com/madjin/vrm-samples/blob/master/vroid/beta/HairSample_Female.vrm) | Basis eksperimen rig/ekspresi wanita anime | [FAQ resmi VRoid tentang sampel](https://vroid.pixiv.help/hc/en-us/articles/4402614652569-Do-VRoid-Studio-s-sample-models-come-with-conditions-of-use) mencantumkan `HairSample_Female` sebagai **CC0**. Repositori tersebut memuat salinan `.vrm`; asal dan versi file perlu dicatat saat diunduh. | **Basis uji teknis**, lalu ubah desainnya secara nyata sebelum menjadi karakter game. Jangan menganggap seluruh sampel dalam repo mempunyai lisensi sama. |
| [VRM Add-on for Blender](https://github.com/saturday06/VRM-Addon-for-Blender) | Impor, edit rig/mesh/material, dan ekspor VRM | Repositori berlisensi MIT dan README menjelaskan impor, ekspor, serta penyuntingan VRM. | Alat untuk perubahan setelah ekspor. [FAQ VRoid](https://vroid.pixiv.help/hc/en-us/articles/360020275314-How-to-edit-a-VRM-file-Can-I-re-edit-a-VRM-file-in-VRoid-Studio) menjelaskan `.vrm` tidak dapat dibuka kembali di VRoid Studio; edit ulang di Studio memerlukan `.vroid`. |
| [`@pixiv/three-vrm`](https://github.com/pixiv/three-vrm) | Memuat avatar VRM dan mengakses humanoid/ekspresi di Three.js | Repositori berlisensi MIT; README menyatakan pemakaian VRM pada Three.js. | Kandidat adapter renderer; uji versi file sampel dan versi paket sebelum memasang dependensi. |

Lisensi **kode alat** berbeda dari lisensi **model, tekstur, dan aksesori**. Aset pihak ketiga baru boleh dimasukkan ke repo setelah sumber, lisensi per berkas, hak modifikasi, dan hak distribusinya dicatat. Jangan mengunduh avatar acak dari VRoid Hub/Sketchfab tanpa memeriksa izin pemilik model. Belum ada model pihak ketiga yang dimasukkan ke branch ini.

## 3. Kontrak karakter dan animasi

| ID | Kebutuhan dan syarat terima |
| :--- | :--- |
| `PT-CHAR-01` | Satu model wanita anime 3D yang dapat diputar kameranya; bukan sprite, gambar 2D, atau video loop. Render diuji dari depan, tiga perempat, dan samping. |
| `PT-CHAR-02` | Model prosedural awal memiliki sumber edit `host.ts`/`materials.ts` dalam repo. **Jika** jalur VRM dipilih, berkas `.vroid` atau `.blend`, hasil ekspor VRM, dan catatan sumber/lisensi aset wajib tersedia. |
| `PT-CHAR-03` | Rig humanoid menyediakan kepala/leher, torso, kedua bahu/lengan/siku/tangan. Pose `idle`, `listen`, `think`, `speak`, `celebrate` bergerak kontinu tanpa sendi terbalik atau pakaian menembus badan secara mencolok. |
| `PT-CHAR-04` | Ekspresi minimal netral, penasaran, berpikir, berbicara, gembira, dan kedip. Mapping blendshape/morph VRM diperiksa pada model terpilih; nama ekspresi tidak diasumsikan sama pada semua berkas. |
| `PT-CHAR-05` | Audio TTS memicu gerak mulut dari amplitudo atau viseme bila tersedia. Mulut kembali netral saat audio selesai, dilewati, dijeda, atau dibatalkan; gerak hanya saat audio aktif. |
| `PT-CHAR-06` | Host tetap terbaca di frame 9:16 tanpa menutup kartu pertanyaan, subtitle, atau overlay LIVE. Kamera dekat saat bicara; kamera lebar saat transisi, mengikuti batas rotasi S28. |
| `PT-CHAR-07` | Jeda/resume/reset tidak menggandakan scene atau audio; resource dilepas saat ganti game. **Jika** memakai VRM, loader memiliki fallback ke host prosedural ketika file gagal, terlambat, atau tidak kompatibel, dan animation mixer ikut dilepas. |
| `PT-CHAR-08` | Uji visual dan kinerja dijalankan pada simulator browser: beberapa menit animasi, kedip, ekspresi TTS, transisi pose, dan penempatan 9:16. Target ukuran/poligon ditentukan dari pengukuran aktual, bukan diasumsikan dari berkas contoh. |
| `PT-CHAR-09` | Review desain dalam tiga tampak dan satu frame 9:16 memastikan proporsi, rambut, pakaian, panggung, dan HUD berbeda jelas dari gambar referensi; hasil review dicatat sebelum model final diimpor. |
| `PT-CHAR-10` | Proporsi chibi yang dipilih tetap kompatibel dengan rig humanoid dan pose bicara; uji gerak bahu/siku, leher, mata, dan mulut pada model sesungguhnya. Jika penyesuaian proporsi merusak rig, rapikan rig di Blender sebelum ekspor. |

## 4. Rencana integrasi

1. Bila jalur VRM dipilih, buat desain Bu Guru Nara di VRoid Studio dan simpan `.vroid`. Bila memakai `HairSample_Female` untuk eksperimen, buka `.vrm` di Blender dan simpan `.blend`; jangan menyebutnya sumber `.vroid` yang dapat diedit di Studio.
2. Pilih satu versi VRM yang didukung adapter. Uji import, skeleton, ekspresi, tekstur, dan orientasi model secara terpisah sebelum mengubah registry game.
3. Buat adapter di `apps/renderer-panggung-tanya/` yang menerjemahkan state Q&A menjadi pose humanoid dan ekspresi. Game hanya mengirim state/level audio; renderer menangani model dan animation mixer.
4. Sambungkan ke scene simulator `panggung-tanya`, kamera 9:16, kartu pertanyaan, TTS stub, lalu TTS aktual. Jalankan tes unit, browser, anti-static, dan evaluasi visual sebelum UAT LIVE.

**Belum diputuskan:** apakah model prosedural aktif akan dipertahankan sebagai karakter final atau diganti dengan VRM, serta suara host. Bila memilih VRM, desain harus tetap mengikuti identitas Bu Guru Nara yang sudah diterapkan dan sumber editnya harus lengkap.
