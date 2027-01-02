# SRS Panggung Tanya 01 · Konsep game dan host 3D (`P28`)

Status: **rancangan + modul host 3D awal**. Game `panggung-tanya` belum masuk registry, belum memiliki loop Q&A, AI, TTS, atau halaman LIVE.

## Konsep yang direkomendasikan

**Panggung Tanya** adalah acara tanya jawab dengan satu host tetap, **Bu Guru Nara**. Penonton mengirim pertanyaan lewat komentar. Setiap jendela tiga menit, sistem memilih maksimal tiga pertanyaan yang layak, menulis ulang dengan menjaga maksud, lalu menyiapkan jawaban. Host menyajikan pasangan pertanyaan dan jawaban satu per satu. Di sela antrean, panggung tetap hidup melalui gerak host, kamera, pergantian cahaya, dan topik singkat. Tidak ada teks komentar mentah yang langsung muncul di layar.

Referensi format, bukan aset atau aturan platform yang disalin:

- [Twitch Polls](https://help.twitch.tv/s/article/how-to-use-polls?language=en_US): gagasan bahwa penonton dapat memilih topik berikutnya secara ringkas.
- [Mentimeter Word Cloud](https://www.mentimeter.com/features/word-cloud): gagasan merangkum tema masukan penonton sebagai latar diskusi. MVP cukup memakai pilihan topik, tanpa word cloud.

## Host Bu Guru Nara

Pilihan visual terbaru dirinci dalam [SRS 02 · Karakter 3D Bu Guru Nara](02-karakter-anime-wanita-3d.md). Desain prosedural kelas Nusantara sudah dirender; aset VRM final belum dipilih.

Karakter dibuat dari mesh Three.js prosedural oleh [`apps/renderer-panggung-tanya/host.ts`](../../../apps/renderer-panggung-tanya/host.ts): kepala dan rambut membulat, kacamata emas, blazer dengan material motif batik, rok, buku, penunjuk papan, mata dan mulut terpisah, serta pivot tubuh/lengan. **Bukan sprite 2D atau video loop.** [Lembar konsep lama](kak-nara-konsep-3d.png) bukan render aktif.

Pose yang sudah tersedia dalam modul: `idle`, `listen`, `think`, `speak`, dan `celebrate`. `setNaraPose(host, pose, elapsedSec, speechLevel)` menggerakkan napas, kedip, kepala, torso, alis, lengan, penunjuk, dan mulut; `speechLevel` adalah amplitudo TTS 0–1. Rongga mulut terbuka hanya saat `speak` dengan amplitudo positif. Dalam pratinjau mandiri, amplitudo buatan hanya mendemonstrasikan pose dan belum berasal dari TTS. Pemanggil game aktif nanti wajib memberi amplitudo audio aktual. `disposeNaraHost()` membebaskan geometri saat scene dibongkar.

Posisi layar 9:16: host di sisi kiri, kartu pertanyaan di sisi kanan atas/tengah, subtitle di zona aman bawah. Saat jawaban panjang, teks dipotong menjadi bagian yang sinkron dengan audio; kartu pertanyaan tidak menutupi wajah atau mulut. Kamera dekat saat bicara dan lebar saat jeda; rotasi otomatis paling lambat setiap 15 detik sesuai S28.

## Alur game yang akan dibangun

1. **Kumpul (180 detik):** simpan kandidat komentar pada sesi dan jendela aktif, deduplikasi, batasi panjang, saring spam, data pribadi, hinaan, dan topik berisiko. Identitas penonton tidak dikirim ke model kecuali benar-benar diperlukan.
2. **Kurasi:** AI opsional memilih maksimal tiga pertanyaan. Backend memvalidasi JSON, relevansi, batas panjang, dan status sesi. Tidak ada keluaran AI yang dipercaya tanpa validasi. Jika AI gagal atau melewati batas waktu, pakai pertanyaan aman yang telah dimoderasi atau lewati ronde.
3. **Siapkan audio:** backend membuat audio pertanyaan dan jawaban secara berurutan, dengan `roundId`, `questionId`, dan urutan yang idempoten. Hasil lama dari ronde yang sudah dibatalkan dibuang.
4. **Tayang:** host berpose `listen` saat kartu pertanyaan masuk, `think` saat transisi, lalu `speak` dengan amplitudo TTS. Satu audio aktif; antrean berikutnya menunggu selesai atau timeout. Subtitle mengikuti potongan audio. Operator dapat lewati, jeda, atau hentikan.
5. **Jeda interaktif:** tampilkan pilihan topik atau ringkasan tema yang aman; host dan panggung tetap bergerak. Sesudah maksimal tiga pasangan selesai, kembali ke ronde kumpul.

Syarat game aktif nanti: registrasi `gameId`, persistensi SQLite terisolasi, kontrol dashboard, simulator, dokumentasi kontrak dan tes, serta seluruh gerbang S28 (kamera, ambient 3D, teks aman, bank TTS ≥40 dengan LRU ≥10, audit visual). [SRS 05](05-sesi-dan-ronde.md) menetapkan state dan [SRS 11](11-penerimaan-dan-peluncuran.md) memisahkan gerbang simulator, LIVE, dan distribusi. Integrasi ke Warung/Panjat baru dinilai sesudah game ini teruji.

## Tahapan dan syarat lulus

1. **Fondasi host:** model 3D prosedural, pivot dan pose teruji. Bukti: `node --test tests/tanya-host.test.ts`, `pnpm check`.
2. **Prototype game simulator:** registry, scene 9:16, kartu pertanyaan, kontrol ronde sintetis, audio stub, animasi host dari state. Bukti: rekaman visual serta anti-static audit.
3. **Mesin Q&A:** buffer tiga menit, moderasi, pemilihan maksimal tiga, validasi hasil AI, antrean TTS idempoten, timeout, jeda/reset. Bukti: tes unit dan integrasi jalur normal/gagal.
4. **UAT LIVE:** cek overlay, koneksi TikFinity, latensi audio, keamanan isi, dan pergantian ronde pada perangkat pemilik. Bukti simulator tidak menggantikan UAT ini.
