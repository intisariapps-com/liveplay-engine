# Warung Bakso — SRS Gift TikTok Universe T6

> **ID kebutuhan:** `S12`, `S16`, `S18`, `S25`, `WB-GIFT-ENTRY`
> **Sumber perilaku:** `packages/game-sdk/gift-catalog.ts`, `games/warung-bakso/gifts.ts`, `games/warung-bakso/play.ts`, `apps/renderer-warung-bakso/gift-premium.ts`, `apps/renderer-warung-bakso/hologram.ts`, `apps/renderer-warung-bakso/gift-sfx.ts`

## Identitas dan pemetaan

- **Daftar berurutan:** 6/6, TikTok Universe, tier `T6`, contoh katalog `44.999` koin; event live memakai nilai aktual yang diterima.
- **Trigger:** simulator ID `universe` atau nama/alias TikTok Universe dari TikFinity. `resolveGift()` mempertahankan identitas gift T6 dan memetakan key visual ke `galaxy` (`party`).
- **Efek:** satu receipt dan satu adegan Nebula & Salto. Jika `giftPoints` aktif, skor Sultan `2 × koin aktual × jumlah`, dikali dua jika FEVER aktif. FEVER gain key `galaxy` bernilai `100`; bila bar belum aktif, FEVER 2× dimulai selama 15 detik.
- **VIP:** TikTok Universe T6 membuka/menambah VIP selama 600 detik per unit, hingga saldo maksimal 30 menit. Identitas katalog `universe` tetap terpisah dari Galaxy T5.
- **Visual/audio:** reuse persis visual key `galaxy` milik Galaxy T5: nebula, Salto Koki, hologram langit dan pola SFX `galaxy`. T6 tidak memiliki scene/SFX terpisah saat ini. Durasi dasar key `galaxy` `7.000 ms`, disesuaikan count oleh runtime.
- **Dialog:** S.A.N.J.U.N.G. aktif memilih `GIFT_SULTAN` pada event ≥100 koin; prioritas dialog lain dapat menahan ucapan. TTS mengikuti konfigurasi/audio.

## Antrean, batas, dan hasil gagal

Tidak ada cooldown khusus Universe. Satu adegan aktif, maksimum 20 pending, dan pemutaran menunggu target pengirim siap. Jika antrean penuh receipt menjadi `compact` tanpa pemutaran adegan. Filter `giftId` mismatch mengembalikan `ignored`; SFX bisa tidak terdengar karena mute, audio tidak tersedia, deduplikasi, atau cooldown global 400 ms. Identitas T6 pada event/receipt tetap Universe walaupun animasi memakai key T5 `galaxy`.

## Kriteria penerimaan

1. Universe T6 44.999 koin dipetakan ke `galaxy` dan menghasilkan tepat satu receipt serta satu adegan jika antrean tersedia.
2. Tier T6/koin aktual tetap melekat pada event meskipun visual key sama dengan Galaxy T5.
3. FEVER gain key `galaxy` adalah 100; skor memakai koin aktual dan FEVER multiplier saat skor diproses.
4. Adegan serial/compact mengikuti batas antrean; identitas T6 tetap membuka VIP sesuai durasi T6 dan tidak mengaktifkan Hype bersama.
