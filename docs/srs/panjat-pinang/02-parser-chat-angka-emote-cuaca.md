# 02 · Perintah gratis dan respons penonton (P19)

## Aktif

`parsePanjatChatCommand()` di `phrases.ts` mengenali `PINANG`, `NAIK`, `LICIN`, `KAPUR`, `KELUAR`. Parser terpisah menangani emote kerumunan dan vote cuaca. `play.ts` menjalankan efeknya: daftar, dorong, tambah oli, kurangi oli dengan cooldown, keluar antrean/giliran, serta vote cuaca tiga orang. Like, follow, share diproses sebagai event tersendiri. Sejak `3.2.1`, komentar **angka tunggal** `1–4` memetakan empat perintah pertama, `5` memicu joget warga 3D, dan `6` menjadi vote hujan yang tetap tunduk pada ambang tiga penonton/cooldown. `12` dan angka dalam kalimat tidak tertangkap. `PROTES/CURANG` belum aktif.

## Target papan instruksi ringkas

CTA rotasi sekarang menampilkan `1 PINANG · 2 NAIK · 3 LICIN` dan `4 KAPUR · 5 JOGET · 6 HUJAN`. Papan dua kelompok permanen masih target evaluasi UI, bukan fitur aktif. `PROTES/CURANG` bila ditambahkan hanya dialog komedi yang dibatasi cooldown, bukan tuduhan terhadap orang nyata atau pintu belakang untuk mengubah skor.

Tes harus membuktikan sinonim angka dan kata memberi hasil setara, teks lain aman diabaikan, dan menu yang terlihat sama dengan parser aktif. Jangan memajang pintasan di HUD sebelum parser serta tesnya lulus.
