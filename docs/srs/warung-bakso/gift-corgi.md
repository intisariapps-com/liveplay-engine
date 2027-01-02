# Warung Bakso — SRS Gift Corgi (T4)

> **ID kebutuhan:** `S12`, `S16`, `S18`, `S25`, `WB-GIFT-ENTRY`
> **Sumber perilaku:** `packages/game-sdk/gift-catalog.ts`, `games/warung-bakso/gifts.ts`, `games/warung-bakso/play.ts`, `apps/renderer-warung-bakso/gift-comedy.ts`, `apps/renderer-warung-bakso/gift-sfx.ts`

## Identitas dan pemetaan

- **Daftar berurutan:** 4/6, Corgi, tier `T4`, contoh nilai `299` koin; event live menentukan nilai aktual.
- **Trigger:** gift ID `6267`, nama/alias Corgi, simulator atau TikFinity. Resolver mempertahankan tier/koin dan memilih key `corgi` (`rain`).
- **Efek:** receipt tunggal dan Parade Bakso Sultan; Corgi masuk membawa bakso, berhenti/meloncat di tengah dengan jejak emas, lalu keluar. Jika `giftPoints` aktif, skor `2 × koin aktual × jumlah`, FEVER dapat menggandakan skor; FEVER bertambah `32` per event gift.
- **VIP:** Corgi katalog bernilai 299 koin (T4) dan membuka/menambah VIP selama 180 detik per unit, hingga saldo maksimal 30 menit. Nilai ini memperbaiki angka lama 100 koin.
- **Visual/audio:** `gift-comedy.ts` menangani parade; SFX key `corgi`; durasi dasar `5.500 ms`, disesuaikan count oleh `giftDurationMs()`.
- **Dialog:** S.A.N.J.U.N.G. aktif memilih `GIFT_SULTAN` untuk total koin event minimal 100. TTS bergantung pada pengaturan dan jalur audio.

## Antrean, batas, dan hasil gagal

Tidak ada cooldown per Corgi. Adegan berjalan serial dengan hingga 20 pending dan menunggu pengirim gift siap masuk adegan. Saat batas tercapai, event tambahan dicatat sebagai compact tanpa adegan; receipt berstatus `compact`. Gift yang tertahan filter ID menghasilkan `ignored`. SFX dapat tidak terdengar karena mute, audio tidak siap, duplikasi event, atau cooldown global 400 ms.

## Kriteria penerimaan

1. ID `6267` dan nama Corgi memetakan ke key `corgi`, satu receipt, dan satu adegan bila ruang antre tersedia.
2. Skor memakai nilai koin aktual dan count, dengan FEVER 2× hanya ketika aktif.
3. Corgi T4 memberi 180 detik per unit; gift lain pada T4 tidak otomatis membuka VIP.
4. Adegan/receipt compact dan hasil filter sesuai aturan antrean; tidak ada Hype bersama.
