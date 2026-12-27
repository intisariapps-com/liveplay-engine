---
name: multi-agent-workflow
description: Gunakan untuk pembagian tugas paralel LivePlay dengan batas berkas, dependensi dan integrasi terkoordinasi.
---

## Pembagian
Baca status tugas dan dependensi di docs/PHASE-10.md bila relevan. Gunakan paralelisme hanya bila diizinkan dan tugas independen. Untuk satu perubahan kecil gunakan satu agen.

## Eksekusi
- Koordinator menyepakati tipe, contoh data dan penerimaan lebih dulu. Tetapkan satu pemilik per berkas dan direktori kerja yang berbeda. Jangan memakai cabang orang lain.
- Bagikan ID, SHA dasar, berkas, kontrak dan tes. Gunakan worktree sementara bila perlu. Hindari mengirim seluruh konteks ke setiap agen.
- Tiap agen mengikuti AGENTS.md, menyerahkan SHA remote, tes dan hambatan. Koordinator meninjau diff, mengintegrasikan menurut urutan dependensi dan menguji konflik.
- Bersihkan hanya branch tugas milik tim setelah cakupan commit, status bersih dan verifikasi Windows lokal lulus. Catat hasil di STATUS.
