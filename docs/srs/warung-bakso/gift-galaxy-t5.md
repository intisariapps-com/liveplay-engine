# Warung Bakso — SRS Gift Galaxy T5

> **ID kebutuhan:** `S12`, `S16`, `S18`, `S25`, `WB-GIFT-ENTRY`
> **Sumber perilaku:** `packages/game-sdk/gift-catalog.ts`, `games/warung-bakso/gifts.ts`, `games/warung-bakso/play.ts`, `apps/renderer-warung-bakso/gift-premium.ts`, `apps/renderer-warung-bakso/hologram.ts`, `apps/renderer-warung-bakso/gift-sfx.ts`

## Identitas dan pemetaan

- **Daftar berurutan:** 5/6, Galaxy, tier `T5`, contoh katalog `1.000` koin. Galaxy dengan coin value lebih rendah masih dapat memakai visual key lain menurut ambang resolver; entri Daftar 6 adalah Galaxy 1.000.
- **Trigger:** ID `5269`/`11046` atau nama Galaxy dari simulator/TikFinity; dipetakan ke key `galaxy` (`party`) dengan tier dan koin event dipertahankan.
- **Efek:** satu receipt dan satu adegan Nebula & Salto. Jika `giftPoints` aktif, skor Sultan memakai `2 × koin aktual × jumlah`, dengan multiplier FEVER 2× bila aktif. FEVER bertambah `100`, sehingga mencapai FEVER 2× 15 detik ketika belum aktif. Satu gift tidak membuat saldo Hype bersama.
- **VIP:** Galaxy T5 membuka/menambah VIP selama 300 detik per unit, hingga saldo maksimal 30 menit. Universe T6 memakai identitas katalog/tier tersendiri meskipun visual key berbagi `galaxy`.
- **Visual/audio:** `gift-premium.ts` menjalankan nebula/aksi koki, `hologram.ts` menampilkan treatment Galaxy; SFX key `galaxy`. Durasi dasar `7.000 ms`, disesuaikan count.
- **Dialog:** S.A.N.J.U.N.G. aktif memilih `GIFT_SULTAN` untuk event ≥100 koin; dialog tunduk prioritas. TTS bergantung pengaturan/audio.

## Antrean, batas, dan hasil gagal

Tidak ada cooldown gift khusus. Adegan serial, paling banyak 20 pending, dan menunggu pengirim siap masuk frame. Saat antrean penuh, receipt menjadi `compact` dan adegan tidak diputar. Filter ID mismatch mengembalikan `ignored`; SFX dapat diredam oleh mute/audio failure/deduplikasi/cooldown global 400 ms. Galaxy T5 berbagi visual key `galaxy` dengan TikTok Universe T6, tetapi metadata tier, koin, nama dan receipt tetap terpisah.

## Kriteria penerimaan

1. Galaxy T5 pada 1.000 koin dipetakan ke `galaxy`, memproduksi satu receipt/adegan.
2. Event mengisi FEVER 100 dan mengaktifkan mode 2× 15 detik bila bar sebelumnya belum aktif; penghitungan poin mengikuti koin aktual.
3. Galaxy T5 dan Universe T6 memakai key visual yang sama tanpa kehilangan identitas ekonomi/receipt.
4. Saat antrean penuh receipt compact; tidak ada Hype bersama.
