# Warung Bakso — SRS Tombol Pedas

> **ID:** `WB-QUICK-SPICY` · **Indeks:** [Aksi cepat](09-interaksi-penonton-dashboard.md) · [Parser chat](02-parser-chat-interaksi-cuaca.md)

## Aksi dan hasil

Tombol mengirim komentar `bakso pedas`. Saat komentar diparse sebagai order, pelanggan menerima varian `spicy`; jika pelanggan tersebut sudah aktif, aturan order aktif/VIP menentukan respons dan pesanan baru tidak selalu dibuat. Dengan V5 mati, komentar yang cocok dengan emote `spicy` pada pelanggan aktif dapat menjadi pose pedas, bukan order kedua.

## Animasi dan visual

Sudah ada ikon 🌶️ pada label pelanggan untuk varian pedas dan pose emote `spicy` yang menggoyangkan badan. Belum ada animasi unik khusus untuk klik tombol Pedas; visual berasal dari state order/emote pelanggan.

## Dialog database

Tidak ditemukan kategori khusus `ORDER_SPICY`. Order memakai kategori generik `ORDER_ONE`, `ORDER_ACTIVE`, atau `SERVE`/`SERVE_LOYAL` dengan variabel menu jika giliran bicara tersedia. Emote pedas tidak memiliki dialog hasil khusus.

## Syarat pemicu

Simulator/sesi aktif dan nama terisi. Order baru memerlukan sesi menerima order, kapasitas, dan cooldown viewer terpenuhi. V5 mengubah penanganan komentar pedas agar token order tidak tertangkap sebagai emote.

## Kriteria penerimaan

1. Komentar diklasifikasi sebagai varian pedas tanpa menghapus aturan kapasitas/cooldown.
2. Jika hanya emote yang dipicu, tidak boleh menghitung atau mengumumkan order baru.
3. Tidak mengklaim ada dialog/animasi khusus Pedas sebelum aset dan kategori khusus benar-benar ditambahkan.
