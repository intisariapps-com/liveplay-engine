# Warung Bakso — SRS Gift Parfum (T2)

> **ID kebutuhan:** `S12`, `S16`, `S18`, `S25`, `WB-GIFT-ENTRY`
> **Sumber perilaku:** `packages/game-sdk/gift-catalog.ts`, `games/warung-bakso/gifts.ts`, `games/warung-bakso/play.ts`, `apps/renderer-warung-bakso/gift-comedy.ts`, `apps/renderer-warung-bakso/gift-sfx.ts`

## Identitas dan pemetaan

- **Daftar berurutan:** 2/6, Parfum, tier `T2`, contoh nilai `20` koin; nilai event live mengikuti katalog/event aktual.
- **Trigger:** simulator memilih Parfum atau event TikFinity masuk; `resolveGift()` memetakan ID, nama, alias, tier, dan koin ke key `giantbakso` (`rain`).
- **Efek:** satu receipt dan satu adegan Bakso Jumbo Jatuh/Bakso Raksasa. Jika `giftPoints` aktif, Poin Sultan `2 × koin aktual × jumlah`, dikali dua ketika FEVER aktif. Tambahan FEVER `16` per event gift; ambang 100 memulai FEVER 2× selama 15 detik.
- **VIP:** Parfum katalog T2 membuka/menambah VIP selama 60 detik per unit, hingga saldo maksimal 30 menit. Gift lain pada T2 tidak otomatis membuka VIP.
- **Visual/audio:** `gift-comedy.ts` menjalankan adegan bakso raksasa; SFX key `giantbakso` memakai nada rendah pendek. Durasi dasar `4.500 ms`, dapat meningkat menurut count dengan rumus runtime dan batas 10 detik untuk komponen count.
- **Dialog:** S.A.N.J.U.N.G. aktif memilih `GIFT_MID` pada nilai event minimal 10 koin; ucapan dapat ditahan prioritas dialog lain. TTS tergantung konfigurasi runtime/audio.

## Antrean, batas, dan hasil gagal

Tidak ada cooldown khusus Parfum. Adegan serial, antrean maksimum 20, dan adegan menunggu target pengirim siap. Saat penuh, adegan berikutnya menjadi compact (tanpa pemutaran adegan) dan receipt berstatus `compact`. Filter gift yang menolak ID mengembalikan `ignored`; nama Parfum yang dikenali harus dipetakan ke `giantbakso`. SFX dapat tidak terdengar karena mute, audio tidak tersedia, deduplikasi event, atau cooldown global 400 ms.

## Kriteria penerimaan

1. Parfum T2 menghasilkan key `giantbakso`, satu receipt, dan satu adegan jika antrean tersedia.
2. Skor mengikuti koin event, count, dan pengali FEVER; nilai contoh katalog tidak mengganti nilai event eksplisit.
3. Parfum T2 memberi 60 detik per unit dan karakter layanan VIP tanpa order/mangkuk gratis.
4. Receipt mengikuti status antrean dan tidak ada saldo Hype bersama.
