# Fase 7 · Uji beban simulator lokal

Jalankan `node scripts/load.mjs` dari direktori proyek setelah `pnpm install --frozen-lockfile` dan `pnpm build`. Waktu uji sekitar satu menit. Skenario gagal jika ada respons tak terduga, event diterima tanpa bukti di WebSocket, urutan seq mundur atau berulang, snapshot berbeda setelah sambung ulang, atau p95 mencapai 250 ms.

## Metode

- Basis a356f72, Linux cloud, Node.js 24.22.3, AMD EPYC 7763, kuota dua inti CPU dan RAM 8 GiB. Klien dan tiga server berjalan serentak dalam satu proses Node di port loopback berbeda. Jam permainan aktif.
- Tiap skenario menyebarkan komentar `bakso` dari ID sintetis unik secara merata selama 60 detik. Satu koneksi WebSocket per server. Batas 2.000 permintaan per detik hanya berlaku dalam skrip uji. Konfigurasi baku server tetap 100.
- p95 memakai peringkat terdekat dari latensi komentar yang diterima, sejak sebelum POST sampai klien menerima snapshot pertama yang memuat ID itu. Angka ini mencakup perjalanan lokal REST dan WebSocket. Pembaruan grafis tidak diukur.
- Setelah interval beban, skrip menjeda sesi, menutup soket, menyambung lagi dan membandingkan seluruh snapshot pertama dengan keadaan terakhir. Pemeriksaan ini tidak mencakup putus jaringan saat sesi berjalan.

## Hasil

| ID unik | Waktu (ms) | Kiriman/detik | Diterima | Antrean penuh | p95 (ms) | Sambung ulang |
| ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 100 | 60.000 | 1,67 | 45 | 55 | 16,69 | Lulus |
| 500 | 60.001 | 8,33 | 45 | 455 | 18,28 | Lulus |
| 1.000 | 60.002 | 16,67 | 45 | 955 | 28,71 | Lulus |

Ketiga p95 memenuhi target. Seluruh event diterima atau ditolak dengan alasan `full`. Kapasitas pengalaman bermain tetap terbatas. Dalam skenario terbesar, 95,5% permintaan ditolak karena 30 tempat aktif terisi dan layanan loket bertahap. Angka diterima menghitung pelanggan yang masuk, termasuk yang belum selesai makan. Uji penyesuaian kapasitas dan laju layanan sebelum menargetkan partisipasi lebih tinggi.

Uji ini belum mewakili 1.000 koneksi WebSocket serentak, burst, TikFinity, perangkat Windows atau performa renderer. Uji LIVE Studio 60 menit dengan pencatatan FPS dan RAM di PC target masih diperlukan.

Uji ulang commit 368b58f pada Linux setelah integrasi mode dan preset menghasilkan p95 8,50 ms, 9,00 ms dan 9,00 ms untuk 100, 500 dan 1.000 kiriman. Jumlah diterima dan ditolak tetap sama. Ketiga pemeriksaan koneksi ulang lulus.

## Phase 10B · Sampel renderer lokal

Chromium Linux dengan SwiftShader, game mandiri 270 × 480, deviceScaleFactor 0,5, sesi berjalan tanpa pelanggan. Setelah 10 frame pertama, dua sampel masing-masing sekitar enam detik memakai jumlah clear buffer warna WebGL per detik sebagai perkiraan FPS. Ukuran heap berasal dari performance.memory.usedJSHeapSize di Chromium dengan --enable-precise-memory-info.

| Versi | FPS perkiraan | Heap JS (MiB) |
|---|---|---|
| Renderer Beta 4 | 0,9 dan 3,8 | 12,3 dan 12,9 |
| Renderer 10B | 4,8 dan 10,1 | 13,4 dan 14,2 |

Beban cloud bervariasi dan kedua sampel berada di bawah target 30 FPS. Sampel terlalu pendek untuk kesimpulan mengenai regresi atau kebocoran memori. Uji U09 di Windows dengan perangkat grafis target masih dibutuhkan. Heap JS hanya mencakup sebagian penggunaan memori.

Uji ulang node scripts/load.mjs dengan backend 09d0f85 untuk masing-masing 100, 500 dan 1.000 pesanan dalam 60 detik menghasilkan p95 110,09, 93,44 dan 115,23 ms. Masing-masing menerima 44 pesanan. Sebanyak 56, 456 dan 956 ditolak saat penuh. Semua skenario berhasil menyambung ulang dan p95 di bawah 250 ms. Hasil ini tidak menjamin daya tampung 1.000 pelanggan.
