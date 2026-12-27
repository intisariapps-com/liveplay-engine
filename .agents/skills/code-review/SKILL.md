---
name: code-review
description: Gunakan untuk meninjau perubahan LivePlay sebelum commit atau integrasi dan saat pengguna meminta review.
---

## Tinjau dampak
Mulai dari diff dan telusuri penggunaan kontrak yang berubah. Prioritaskan kehilangan data, kebocoran token, akses kontrol tanpa izin, regresi, hitungan ganda dan crash.

- Uji jalur gagal serta jalur sukses. Periksa kompatibilitas snapshot, sesi lama, duplikat, jam simulasi, cleanup dan beban bila relevan.
- Untuk launcher dan alat Windows, tinjau spasi pada path, kode keluar, keluaran privat, dependensi dan perilaku saat alat tidak terpasang.
- Periksa bahwa dokumentasi dan tes sesuai perilaku aktual. Cek daftar berkas paket dan hasil build serta tes Windows lokal yang relevan.
- Laporkan temuan menurut dampak dengan lokasi, reproduksi singkat dan perbaikan. Bila tidak ada temuan, sebut area yang belum teruji. Jangan mengklaim UAT dari tes otomatis.
