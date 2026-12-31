# Warung Bakso — SRS Tombol Ngutang

> **ID:** `WB-QUICK-NGUTANG` · **Indeks:** [Aksi cepat](09-interaksi-penonton-dashboard.md)

## Aksi dan hasil

Tombol mengirim `COMMENT: ngutang bang`. Parser mengklasifikasikan kata ngutang/utang/kasbon sebagai gimmick `ngutang`; ini candaan/dialog dan bukan transaksi kredit, order, skor, atau perubahan status bayar.

## Animasi dan visual

Belum ada animasi 3D terpisah untuk gimmick ngutang. Yang dapat terlihat adalah teks/dialog pada HUD dan respons TTS.

## Dialog database

Kategori `CHAT_GIMMICK`, sub-intent `ngutang`, tersedia di bank SQLite dengan seed beragam termasuk beberapa balasan duet. Tidak ada dialog keberhasilan pinjaman; teks menanggapi candaan.

## Syarat pemicu

Simulator/sesi aktif, komentar lolos parser, cooldown global gimmick 8 detik berlalu, serta V5/TTS mengizinkan ucapan. Event dapat diterima tanpa playback saat suara/V5 tidak aktif.

## Kriteria penerimaan

1. Klik tidak membuat pesanan, utang finansial, atau pengurangan skor.
2. Saat cooldown berlaku, gimmick berulang diabaikan tanpa spam TTS.
3. Respons dipilih dari `CHAT_GIMMICK/ngutang`; tidak menyatakan utang nyata tersimpan.
