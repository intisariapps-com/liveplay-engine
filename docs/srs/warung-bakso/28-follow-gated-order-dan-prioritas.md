# Warung Bakso 28 — Order Berulang, Status Follow, dan Prioritas

> **ID:** `WB-BAKSO-FOLLOW-GATE`, `WB-ORDER-PRIORITY`, `WB-VIP-CTA-100` · PRD `P24`
> **Status:** implementasi lokal pada `dev`; kelulusan LIVE tetap menunggu UAT pemilik.

## Aturan order dan kuota

- Kuota dua order Bakso gratis tanpa syarat follow berlaku per `(gameId, source, sessionId, user.id)`. Satu trigger komentar yang berhasil **diterima masuk antrean order** memakai satu jatah; penyajian tidak perlu selesai. Varian pesanan Bakso yang dikenali parser mengikuti aturan sama. `GamePlugin.setSessionId()` menerima ID sesi dari core setiap inisialisasi/reset.
- Komentar bukan order, event duplikat, dan percobaan yang ditolak karena kapasitas, cooldown, atau order aktif tidak memakai jatah. Penolakan tidak boleh ditampilkan sebagai order diterima. Penghitungan dan penerimaan harus atomik agar dua komentar serentak tidak melampaui jatah.
- Operator memilih `nonFollowerOrderLimit`: `0` berarti wajib follow sejak order pertama, `2` berarti dua order diterima bebas lalu order ketiga dan seterusnya wajib follow (default), dan `'unlimited'` berarti status follow tidak membatasi penerimaan order. Nilai tersimpan sebagai aturan live/preset tanpa reset; kuota audit tetap menghitung order diterima pada ketiga mode.
- Saat mode `0` atau `2`, setiap order yang melewati jatah membutuhkan status `following` **terverifikasi pada payload event saat itu**. VIP tetap mengikuti aturan jatah yang sama. Status `unknown`, hilang, dan nilai asing tidak memenuhi syarat. Pada `'unlimited'`, status apa pun tidak menolak order atas dasar follow. Jatah kembali berdasarkan nilai batas pada `sessionId` baru, sementara audit lintas sesi tetap tersimpan.
- Mapper TikFinity menormalkan `followRole`/`followInfo.followStatus` flat v1: `0` → `not_following`, `1` → `following`; nilai `2` (friends) harus diverifikasi sebelum dipakai sebagai bukti follow pada runtime, karena belum teramati langsung pada TikFinity Desktop `2.0.0.0`. Field yang bertentangan atau tidak dikenal → `unknown`. Event FOLLOW historis dan `viewer_profiles.follows` bukan bukti status LIVE saat ini. Simulator harus dapat menguji ketiga keadaan secara sintetis. Dalam sumber Simulator saja, tombol **Ikuti** mencatat FOLLOW untuk pengguna dan mengubah prioritas pelanggan yang sudah menunggu. Pada order simulator berikutnya, pilihan `Tidak diketahui` memakai FOLLOW tersimpan sebagai status sintetis `following`; pilihan eksplisit `Belum follow` tetap menguji penolakan. Sumber TikFinity selalu menuntut snapshot event terbaru dan tidak membaca FOLLOW historis.
- Deduplikasi `(source, eventId)` terjadi sebelum kuota atau order berubah. Data penonton LIVE dan simulator tidak dicampur; identitas dan snapshot follow tetap lokal, tidak masuk repo.

## Urutan layanan

Order yang **masih menunggu** dipilih berurutan: (1) VIP dengan akses aktif, (2) follower non-VIP terverifikasi, (3) penonton lain. VIP tidak dibagi lagi menurut follow untuk prioritas; aturan follow tetap berlaku saat menerima order ketiga. Dalam setiap kelompok, pertahankan FIFO berdasarkan waktu order diterima. Gift/perpanjangan VIP tidak memindahkan posisi FIFO yang sudah ada. Prioritas tidak mengusir pelanggan duduk atau menyela `ORDERING`/`RECEIVING` maupun pengantaran yang sudah dimulai.

## SQLite dan dialog

- Kuota order diterima disimpan dalam tabel `bakso_order_quota` terpisah dari `viewer_session_quota.free_actions_used` yang memiliki arti umum. Reset Kuota Sesi operator mengosongkan kedua kuota untuk game/sumber terkait. Audit event komentar tetap terdeduplikasi lintas sesi; status follow LIVE pada komentar dipakai sebagai snapshot event internal dan tidak disiarkan di snapshot overlay. FOLLOW tersimpan hanya dapat menjadi bukti sintetis untuk sumber Simulator, dan tetap dicatat di profil walau pencatatan evaluasi chat anonim dimatikan. Migrasi aditif mempertahankan profil, preset, dialog operator, serta log.
- Bank SQLite S.A.N.J.U.N.G. memiliki **minimal 100 kalimat utuh unik dan aktif per kategori**: `BAKSO_FOLLOW_REQUIRED` untuk penolakan yang jujur dan `VIP_ACCESS_EXPLAIN` untuk manfaat gift VIP yang opsional. Kombinasi fragmen tidak dihitung sebagai baris kalimat. Seed ditambah aditif dan kandidat yang dipilih tidak digunakan ulang dalam sesi yang sama; lihat [rotasi S.A.N.J.U.N.G.](05-dialog-sanjung-drama-dan-audio-tts.md#13-rotasi-dialog-tanpa-pengulangan-per-sesi-wb-sanjung-session-rotation). Ucapan yang ditunda atau gagal diputar tidak boleh diklaim terdengar.
- Ajakan gift tidak boleh menyiratkan bahwa gift menghapus syarat follow atau menjanjikan hasil layanan tertentu. Penonton tetap dapat bermain gratis pada dua order pertama tiap sesi.

## Kriteria penerimaan

1. Mode `0` menolak order pertama tanpa follow; mode `2` menerima dua order dan mensyaratkan follow mulai order ketiga; mode `'unlimited'` tidak membatasi order berdasarkan follow. Aturan berlaku untuk VIP dan status `unknown` hanya ditolak ketika suatu mode mewajibkan follow. Penolakan kapasitas/cooldown/order aktif tidak menghabiskan jatah.
2. Duplikat dan komentar serentak tidak menggandakan order, kuota, dialog, atau audit; sesi baru mengulang jatah dan riwayat lama tetap ada.
3. Ketiga mode order tidak mengubah prioritas antrean yang tetap memilih VIP → follower non-VIP → lainnya, FIFO stabil per kelompok, tanpa memotong layanan aktif atau kursi terisi.
4. Tes SQLite membuktikan ≥100 baris kalimat utuh unik aktif **untuk masing-masing** kategori, seed aditif, dan kategori/placeholder tersedia melalui UI bank dinamis.
5. Tes simulator dan Mock TikFinity memeriksa status `0`, `1`, hilang, asing, konflik, isolasi sumber, serta respons penolakan yang jujur. UAT LIVE tetap terpisah dari bukti simulator.

Lihat [parser](02-parser-chat-interaksi-cuaca.md), [gameplay](01-gameplay-alur-antrean-meja.md), [VIP](07-vip-meja-gift-one-coin.md), [dialog](05-dialog-sanjung-drama-dan-audio-tts.md), dan [SQLite](../09-database-sqlite.md).

Penghapusan data sumber dari Dashboard saat sesi `ready` juga menghapus `bakso_order_quota`, `viewer_session_quota`, profil, audit penonton, dan skor Bakso hanya untuk `(game_id,source)` terpilih. Impor arsip JSON sumber memulihkan kumpulan baris tersebut secara atomik; status follow tetap berasal dari event baru, bukan hitungan `viewer_profiles.follows` yang diimpor.

**Batas bukti:** Tes otomatis memeriksa mapper, kuota, kategori dialog, dan prioritas. Status follow LIVE `2` tetap dianggap `unknown` hingga ada payload terverifikasi; audio yang benar-benar terdengar pada perangkat penerima dan kelancaran siaran LIVE memerlukan UAT pemilik.
