# LivePlay Engine v0.9.0-beta.5
Fondasi game interaktif TikTok LIVE lokal. Game pertama Warung Bakso Nusantara. Dashboard React mengendalikan simulator, warung Three.js dan adaptor TikFinity Desktop eksperimental.

Beta 5 menambah monitor terpisah untuk pratinjau dan game mandiri, serta dua aksi host selama sesi berjalan. Lihat [uji U13](docs/MANUAL_TESTING.md) untuk mencoba memasak dan membersihkan meja.

## Pindah ke komputer lokal
Buka [panduan pengembangan lokal](docs/LOCAL.md) untuk menyiapkan clone Git, enam skill agen dan pemeriksaan Windows. Klik dua kali **Cek Lingkungan.cmd** di direktori utama clone. Paket game portabel terpisah dari alat pengembangan.

## Mulai
Gunakan Node.js 24 dan pnpm 11 di direktori yang berisi package.json.

    pnpm install --frozen-lockfile
    pnpm check
    pnpm test
    pnpm build
    pnpm start

Buka URL **DASHBOARD PRIBADI** yang muncul otomatis di terminal interaktif. Ketik `link` lalu Enter untuk melihatnya lagi. Setelah menyalin URL, ketik `bersih` untuk membersihkan tampilan terminal. Rahasiakan bagian #token=. Untuk overlay gunakan hanya http://127.0.0.1:3210/game. [Paket Windows](docs/WINDOWS.md) · [Uji penerimaan](docs/MANUAL_TESTING.md) · [Uji beban](docs/PERFORMANCE.md).

Sejak Beta 3, perintah `status` menampilkan kondisi sesi di terminal. Atur suara lewat **Suasana warung**. Audio hanya di halaman game mandiri ketika sesi berjalan. Gunakan node scripts/check-sound.mjs untuk uji browser setelah build.

Untuk tes browser gunakan pnpm exec playwright install chromium lalu pnpm run e2e. Jalankan node scripts/load.mjs untuk uji beban 60 detik.

Demo juga bisa dijalankan langsung dengan Node 24 tanpa instalasi dependensi.

    node apps/simulator/demo.ts

## Pindah ke model AI lain
Berikan seluruh folder proyek versi terbaru. Untuk model yang hanya menerima teks, kirim AGENTS.md, PRD.md, SRS.md, STATUS.md dan panduan terkait di docs, lalu kode dan tes terkait. Gunakan pesan berikut.

> Lanjutkan LivePlay Engine. Baca AGENTS.md dan dokumen yang dirujuk. Periksa kondisi kode serta hasil tes. Kerjakan tugas berikutnya di docs/STATUS.md sampai syarat lulusnya terpenuhi. Perbarui dokumentasi dan laporkan bukti pengujian serta pekerjaan tersisa dalam bahasa Indonesia.

[Progres](docs/STATUS.md) · [Kebutuhan produk](docs/PRD.md) · [Spesifikasi teknis](docs/SRS.md) · [Panduan AI](AGENTS.md)
