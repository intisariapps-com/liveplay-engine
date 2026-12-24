# LivePlay Engine v0.1.1
Fondasi game interaktif TikTok LIVE lokal. Game pertama Warung Bakso Nusantara. Versi ini menjalankan simulasi komentar di terminal.

## Mulai
Gunakan Node.js 24 dan pnpm 11 di direktori yang berisi package.json.

    pnpm install --frozen-lockfile
    pnpm check
    pnpm test
    pnpm demo

Demo juga bisa dijalankan langsung dengan Node 24 tanpa instalasi dependensi.

    node apps/simulator/demo.ts

## Pindah ke model AI lain
Berikan seluruh folder proyek versi terbaru. Untuk model yang hanya menerima teks, kirim AGENTS.md, ketiga berkas docs, lalu kode dan tes terkait. Gunakan pesan berikut.

> Lanjutkan LivePlay Engine. Baca AGENTS.md dan dokumen yang dirujuk. Periksa kondisi kode serta hasil tes. Kerjakan tugas berikutnya di docs/STATUS.md sampai syarat lulusnya terpenuhi. Perbarui dokumentasi dan laporkan bukti pengujian serta pekerjaan tersisa dalam bahasa Indonesia.

[Progres](docs/STATUS.md) · [Kebutuhan produk](docs/PRD.md) · [Spesifikasi teknis](docs/SRS.md) · [Panduan AI](AGENTS.md)
