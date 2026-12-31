# Plan: Hapus Tangki Hype Bersama Warung Bakso

> **Keputusan pemilik, 31 Desember 2026:** Hapus Tangki Hype bersama sepenuhnya. Fokus pada database energi pribadi dengan logika yang sudah berjalan. Tidak memperkenalkan rumus energi baru, bonus FOLLOW/SHARE/COMMENT/JOIN, mode energi baru, atau kolom Dashboard baru.
> **Branch:** `dev`. Cakupan runtime hanya `warung-bakso`; Hype Panjat Pinang tetap berjalan.

## Kontrak setelah perubahan

- `user_session_energy` di SQLite tetap diisolasi menurut `(game_id, source, session_id, user_id)`. Sepuluh like pribadi menjadi satu energi; 15 energi membuka VIP selama 30 detik dan dipotong atomik. Setiap sesi baru mulai dengan saldo nol.
- Gift satu koin per unit tetap membuka atau memperpanjang VIP 30 detik per unit secara langsung. Gift lain tetap memberi satu receipt dan satu adegan sesuai visual key katalog; poin Sultan tetap `+2` per koin dan mengikuti FEVER `×2` bila aktif.
- `COMMENT`, `FOLLOW`, `LIKE`, `SHARE`, gift, dan waktu tidak lagi mengisi energi room atau menghasilkan Wave, overflow, sniping, maupun ledakan level. Like tetap dihitung dalam `totalLikes` dan memicu pesta like 500; FOLLOW tetap dipakai untuk prioritas antrean dan syarat order ketiga.
- Snapshot Warung Bakso tidak lagi memuat `hype`. Kudeta takhta poin pribadi menjadi `crownCoup` langsung di snapshot. ID mode tersimpan `v4-hype` tetap diterima sebagai format Buku Menu untuk kompatibilitas; nilai preset lama `hypeOverflowCap` boleh dibaca tetapi tidak memengaruhi runtime atau muncul di Dashboard.
- Bank kalimat SQLite yang pernah dibuat untuk `SNIPING` dan `hype_burst` tetap disimpan; pemicu otomatisnya tidak berjalan. Data operator tidak dihapus.

## Checklist implementasi

- [x] Tes gagal lebih dulu ketika snapshot masih memuat `hype`.
- [x] Lepas `hype-tank.ts` Warung Bakso, antrean burst, kontrol overflow, tampilan Wave, dan referensi packaging. Pertahankan Hype Panjat Pinang.
- [x] Pertahankan satu adegan gift langsung, receipt, poin Sultan, FEVER, VIP gift, serta energi like pribadi SQLite.
- [x] Perbarui kontrak snapshot, HUD, Dashboard, tes lama, PRD, SRS Warung Bakso, dan STATUS.
- [x] Verifikasi `tsc --noEmit`, build, unit suite, packaging, audit interaksi Warung Bakso dan Panjat Pinang, serta pratinjau 9:16. Hasil dicatat di STATUS.
- [x] Review diff dan tes sebelum commit. Commit/push `dev` serta verifikasi SHA dicatat pada serah terima agen.
- [ ] UAT pemilik: cek menu 9:16 tanpa label Hype, gift T1–T6, like pribadi sampai VIP, dan data SQLite pada Dashboard. UAT LIVE/TikFinity tetap terpisah.

## Keputusan dan dampak

Pemilik memilih menghapus mekanik room bersama dan memakai logika energi pribadi yang sudah ada. Perubahan ini menghilangkan Wave/overflow dan adegan bonus akibat kontribusi gabungan. Gift katalog, adegan langsung, poin, FEVER, serta akses VIP tetap berjalan. Tidak ada migrasi yang menghapus data SQLite maupun kalimat kustom.
