---
name: test-driven-development
description: Gunakan untuk fitur, perbaikan bug dan perubahan perilaku pada LivePlay, termasuk alat pengembangan.
---

## Siklus tes
1. Reproduksi kasus dengan fixture sintetis. Tulis tes yang menyatakan hasil pengguna. Jalankan node --test tests/nama.test.ts dengan nama berkas yang benar.
2. Periksa bahwa tes gagal karena perilaku sasaran. Bedakan kegagalan konfigurasi dari bug.
3. Implementasikan perubahan terbatas. Jalankan tes yang sama sampai lulus. Rapikan kode lalu ulangi tes.
4. Cakup penolakan, input duplikat, batas kapasitas, jeda, reset atau reconnect yang terdampak. Untuk kontrak UI uji browser setelah build. Untuk dokumen verifikasi rujukan dan contoh.
5. Jalankan pemeriksaan integrasi Windows lokal yang relevan. Catat hasil dan hal yang belum teruji. Bedakan simulasi dari UAT perangkat pemilik.
