# Serah terima • v0.1.1
## Posisi terakhir
Fase 0 selesai untuk baseline awal. Fase 1 berjalan. Hanya event COMMENT simulator dalam memori, validasi, deduplikasi, SDK minimal, antrean dan demo terminal. S01 sebagian, P01–02 sebagian. Belum ada siklus keluar sehingga tempat antrean baru kosong setelah reset atau proses dimulai ulang. Belum ada server, UI, 3D, penyimpanan atau LIVE.

Bukti di Linux dengan Node 24.22.3 dan pnpm 11.25.0 — pnpm check lulus, pnpm test 6/6, pnpm demo menghasilkan Budi accepted, Budi duplicate, Sinta accepted dan dua pelanggan, pause dan reset ke ready dengan antrean kosong. Belum diuji Windows.

## Urutan pekerjaan dan syarat selesai
1. **1A selesai** — S03 (P05 sebagian). packages/core dan packages/game-sdk menyediakan createSession, UUID, seq, lifecycle dan snapshot. apps/simulator/demo.ts dan tests/session.test.ts menguji alur, isolasi, reset dan cleanup. Reset kembali ke ready agar operator mengendalikan waktu mulai.
2. **Berikutnya 1B** — apps/server Fastify dan WS sesuai S04. Uji dua klien menerima urutan sama serta reconnect memperoleh snapshot. Setelah itu fase 1 selesai.
3. **2** — simulator UI dan event S02. Uji burst, gift berulang dan pemisahan sumber.
4. **3** — renderer Three.js vertikal, kamera dan karakter berjalan. Uji framing di ponsel.
5. **4** — selesaikan P02–04 termasuk kursi, poin dan efek.
6. **5** — dashboard P01, P05, P07, SQLite dan preset. Verifikasi demo P01–05.
7. **6** — validasi adapter TikFinity dengan sampel anonim nyata, P06 dan TTS. Periksa izin platform.
8. **7** — uji beban, moderasi, recovery, privasi dan performa Windows sesuai SRS.
9. **8** — launcher dan installer Windows. Uji instalasi bersih, upgrade dan rollback.
10. **9** — template dan game kedua P08. Pastikan core tetap independen.

## Keputusan dan asumsi
- Disepakati — fondasi lintas game, Warung Bakso 3D dahulu, Windows lokal, modular monolith, SDK, simulator dan satu dashboard. Mengurangi kebutuhan infrastruktur dan memungkinkan uji tanpa LIVE.
- Sementara — nama LivePlay, batas 30, cache 4096, perintah bakso 1 berarti satu pesanan. Node test runner dipakai untuk tes awal karena tersedia di Node 24. Vitest dapat ditambahkan saat UI hadir. Satu package root sampai modul perlu build terpisah.
- Terbuka — spesifikasi PC, versi dan kontrak TikFinity, akses LIVE Studio, lisensi aset, durasi retensi dan aturan poin. Jangan menganggap integrasi sudah tersedia.

## Alur Git
Commit awal a0e758e memuat fondasi v0.1. Ikuti AGENTS.md untuk commit, push dan verifikasi setiap perubahan agar pekerjaan tidak tertinggal di cloud. Langkah produk berikutnya menjadi 1B.
