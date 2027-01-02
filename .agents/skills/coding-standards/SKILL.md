---
name: coding-standards
description: Gunakan saat menulis atau mengubah kode LivePlay agar kontrak game, server dan antarmuka tetap konsisten.
---

## Sebelum mengubah kode
Identifikasi kebutuhan dan modul pemilik. Ikuti pola TypeScript proyek dan impor relatif berekstensi .ts. Jaga kompatibilitas Node 24 dengan tipe yang bisa dihapus. Hindari dependensi baru jika API yang ada memadai.

Konfirmasi Dashboard wajib memakai komponen bersama `apps/dashboard/components/dashboard-confirm-dialog.tsx`; jangan menambah `window.alert`, `window.confirm`, atau `window.prompt`. Isi judul dan dampak dengan jelas, gunakan label aksi spesifik, dan tandai aksi destruktif.

## Batas kerja
- Pisahkan payload TikFinity di packages/connectors, validasi umum di packages/core dan aturan warung di games/warung-bakso.
- Server menentukan sesi, waktu simulasi dan skor. Renderer membaca snapshot. Tangani jeda, reset, koneksi ulang dan pelepasan sumber daya.
- Validasi masukan. Pertahankan autentikasi operator, isolasi sumber, loopback dan privasi penonton. Pakai data sintetis.
- Bila menambah berkas runtime server, periksa packaging/stage.ts. Bila mengubah kontrak, sinkronkan SRS, tipe, versi dan tes sesuai AGENTS.md.
- Uji perilaku terkait dan jalankan pnpm check. Sertakan bukti sebelum menyatakan selesai.
