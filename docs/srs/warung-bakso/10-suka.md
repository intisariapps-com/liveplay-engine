# Warung Bakso — SRS Tombol Suka

> **ID:** `WB-QUICK-LIKE`, `P23`, `WB-TAP-TTS-100` · **Indeks:** [Aksi cepat](09-interaksi-penonton-dashboard.md) · [Tap/LIKE TTS](08-tap-layar-like-tts.md)

## Aksi dan hasil

Satu klik mengirim tepat satu event `LIKE` (`count=1`) kepada identitas penonton yang dipilih. Klik berturut-turut menambah jumlah LIKE identitas itu. Burst dipisahkan berdasarkan `(source,user.id)` dan ditutup setelah satu detik tanpa LIKE dari pengguna yang sama. Satu burst menghasilkan satu respons TTS; LIKE pengguna lain tidak boleh digabung ke nama atau hitungan pengguna ini.

## Animasi dan visual

Sudah ada visual bantuan kipas 3D bernama penonton selama sekitar 7 detik dan label “bantu kipas”. Steam dan efek party/cheer dapat berubah sesuai ambang global; notifikasi sosial LIKE dibatasi cooldown tampilan 6 detik. Ini bukan animasi unik untuk tiap tap dan belum ada animasi khusus untuk setiap burst.

## Dialog database

Kategori SQLite `LIKE` dan `LIKE_STREAK` sudah tersedia melalui bank S.A.N.J.U.N.G. Target SRS meminta minimal 100 kalimat utuh unik aktif. Runtime saat ini belum menjamin jumlah tersebut, respons satu kali per burst, atau penyimpanan antrean tertunda per pengguna.

## Syarat pemicu

Simulator aktif dan sesi berjalan. Untuk mengulang tap sebagai pengguna sama, matikan **Auto-ganti penonton**. V5/TTS aktif diperlukan untuk ucapan; mute tetap menonaktifkan playback tanpa mengubah hitungan game.

## Kriteria penerimaan

1. Satu klik mengirim `count=1`; 25 klik pengguna A dihitung 25, bukan 2.500.
2. Burst A, B, A tetap terpisah, masing-masing selesai setelah idle 1 detik dan mendapat paling banyak satu TTS.
3. Visual kipas/LIKE tidak menggandakan atau menghapus hitungan LIKE/Hype/challenge.
