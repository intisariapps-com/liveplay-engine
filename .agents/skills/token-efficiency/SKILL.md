---
name: token-efficiency
description: Gunakan di setiap tugas LivePlay untuk menghemat konteks, membatasi keluaran alat dan menjaga laporan tetap ringkas.
---

## Pilih konteks
Mulai dari permintaan terbaru, git status -sb dan bagian terbaru STATUS. Cari ID kebutuhan dengan git grep -n atau rg. Baca rentang baris yang relevan termasuk pemanggil dan tes. Hindari memuat ulang dokumen yang tidak berubah, dist, lockfile penuh atau riwayat chat lama.

## Batasi keluaran
- Lihat git diff --stat lalu periksa diff berkas terkait. Untuk tes panjang simpan keluaran aman sementara di luar repo. Pertahankan kode keluar. Ambil ringkasan dan kegagalan pertama, perluas bila diagnosis memerlukan.
- Jangan memotong pemeriksaan keamanan, kebenaran atau bukti tes Windows lokal demi hemat token. Jangan menyalin token operator atau log mentah.
- Kirim ke agen hanya kontrak, ID tugas, area kerja dan bukti yang diminta. Hindari investigasi ganda.
- Laporkan hasil, tes, branch dan SHA, batasan dan langkah berikutnya. Uraikan detail hanya bila diperlukan atau diminta. Tidak ada jaminan persentase penghematan.
