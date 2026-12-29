# 02 · Perintah gratis dan respons penonton (P19)

## Aktif

`parsePanjatChatCommand()` di `phrases.ts` mengenali `PINANG`, `NAIK`, `LICIN`, `KAPUR`, `KELUAR`. Parser terpisah menangani emote kerumunan dan vote cuaca. `play.ts` menjalankan efeknya: daftar, dorong, tambah oli, kurangi oli dengan cooldown, keluar antrean/giliran, serta vote cuaca tiga orang. Like, follow, share diproses sebagai event tersendiri. Tidak ada pintasan angka `1–6` atau gimmick `PROTES/CURANG` pada dasar branch.

## Target papan instruksi ringkas

Papan dua kelompok: **Ikut lomba** `1 PINANG`, `2 NAIK`, `4 KAPUR`; **Bikin heboh** `3 LICIN`, `5 JOGET`, `6 HUJAN`. Angka harus berdiri sendiri sebagai komentar, bukan cocok sebagian (`12`, nomor telepon, atau kalimat biasa tidak boleh tertangkap). `5` memicu emote visual tanpa mengubah skor; `6` mengikuti aturan vote cuaca/cooldown yang ada, bukan mengganti cuaca instan. `PROTES/CURANG` hanya dialog komedi yang dibatasi cooldown, bukan tuduhan terhadap orang nyata atau pintu belakang untuk mengubah skor.

Tes harus membuktikan sinonim angka dan kata memberi hasil setara, teks lain aman diabaikan, dan menu yang terlihat sama dengan parser aktif. Jangan memajang pintasan di HUD sebelum parser serta tesnya lulus.
