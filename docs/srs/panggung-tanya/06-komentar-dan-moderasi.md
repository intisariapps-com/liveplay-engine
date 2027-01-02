# SRS Panggung Tanya 06 · Komentar, kelayakan, dan moderasi

**Game ID:** `panggung-tanya` · **Kebutuhan:** `P28`, `PT-MOD-01`–`PT-MOD-08` · **Status:** **TARGET**. Belum ada intake komentar khusus game ini.

**Sumber saat ini:** `packages/game-sdk/index.ts` mendefinisikan `LiveEvent`, `apps/server/mc-qa-core.ts` memiliki buffer khusus alur Panjat Pinang. **Sumber target:** modul intake di `games/panggung-tanya/`, adaptor server khusus game, dan panel moderasi Dashboard. Aturan state ada di [05](05-sesi-dan-ronde.md), validasi AI di [07](07-kurasi-ai-dan-validasi.md).

## Intake dan buffer

1. Terima hanya event `COMMENT` dari sesi dan sumber aktif. Normalisasi Unicode/spasi, tetapkan waktu terima server, ID event, `userId` internal, nama tampilan yang disanitasi, dan teks. Event `LIKE`, `GIFT`, `JOIN`, `FOLLOW`, `SHARE` tidak dianggap pertanyaan.
2. Abaikan event ID berulang, teks kosong/emoji saja, URL/promosi, perintah game, spam, kata/topik diblokir, dan data pribadi yang tidak layak ditayangkan. Moderasi wajib terjadi **sebelum** teks dikirim ke AI atau masuk kartu. Nama pengguna tidak dijadikan bukti kualitas pertanyaan.
3. Satu akun menyumbang paling banyak satu kandidat aktif per jendela. Komentar berikutnya dari akun yang sama dapat mengganti kandidatnya hanya jika belum dibekukan dan lolos filter; tetapkan cooldown akun setelah pertanyaan ditayangkan. Batas jumlah kandidat dan panjang teks harus menjadi preset tervalidasi, bukan pertumbuhan memori tanpa batas.
4. Setelah 180 detik, bekukan snapshot kandidat dan kosongkan buffer untuk jendela berikutnya. Komentar yang tiba tepat pada batas ditentukan oleh waktu terima server: `< deadline` milik jendela lama, `>= deadline` milik jendela baru. Jangan kirim nama/ID penonton ke AI kecuali syarat pemilihan benar-benar memerlukannya.

## Moderasi operator dan tampilan

- Dashboard menampilkan kandidat bersih, alasan penolakan agregat, dan pilihan **tolak**, **pilih manual**, atau **kurasi sekarang** yang terikat `roundId`. Operasi berulang idempoten; akun tanpa kewenangan operator ditolak.
- Renderer hanya boleh menerima teks `questionClean` hasil validasi atau pilihan manual yang melewati filter yang sama. Komentar mentah, instruksi dalam komentar, URL, ID internal, dan data pribadi tidak dikirim ke overlay.
- Bila tidak ada kandidat, tampilkan status jujur seperti “Belum ada pertanyaan terpilih”. Host dan kamera tetap aktif; jangan menyatakan pertanyaan berasal dari penonton bila itu naskah pengisi.
- Log evaluasi di `logs/` hanya jika mode evaluasi opt-in yang sudah ada diaktifkan. Fasilitas `viewer_events` bersama dapat menyimpan teks komentar **tersanitasi** saat event dicatat; status dan retensinya dijelaskan di [10](10-data-api-dan-isolasi.md) serta SRS database bersama. Buffer kurasi game tidak membuat salinan komentar mentah permanen tambahan.

## Kontrak penerimaan

| ID | Skenario yang wajib lulus |
| :--- | :--- |
| `PT-MOD-01` | Komentar normal dan Unicode yang bermakna masuk satu kali; sumber simulator dan LIVE tidak digabung. |
| `PT-MOD-02` | ID event duplikat, komentar akun sama, URL, emoji-only, spam, dan perintah ditolak/dibatasi sebelum AI. |
| `PT-MOD-03` | Batas karakter, kapasitas kandidat dan cooldown dikonfigurasi dengan nilai sah; input ekstrem tidak menaikkan memori tanpa batas. |
| `PT-MOD-04` | Batas jendela, komentar terlambat, reset dan sesi lama tidak mencemari ronde berikutnya. |
| `PT-MOD-05` | Operator dapat menolak/memilih kandidat; pilihan manual tetap melalui filter teks yang sama. |
| `PT-MOD-06` | Tidak ada teks mentah, ID internal atau data pribadi di snapshot publik, kartu, subtitle, atau log biasa. |
| `PT-MOD-07` | Ketiadaan kandidat memulai jeda aktif tanpa pertanyaan palsu dan tanpa memblokir pengumpulan berikutnya. |
| `PT-MOD-08` | Kategori moderasi memberi alasan ringkas yang dapat diaudit tanpa mengekspos isi berbahaya ke penonton. |

**Verifikasi TARGET:** fixture sintetis dua sumber, dua akun dengan nama sama, duplikat ID, teks Unicode, batas tepat deadline, URL, prompt injection, reset, dan kapasitas penuh; tes DOM memastikan overlay hanya berisi teks tervalidasi. UAT komentar TikFinity nyata dilakukan sesudah tes otomatis.
