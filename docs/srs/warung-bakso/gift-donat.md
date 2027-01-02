# Warung Bakso — SRS Gift Donat (T3)

> **ID kebutuhan:** `S12`, `S16`, `S18`, `S25`, `WB-GIFT-ENTRY`
> **Sumber perilaku:** `packages/game-sdk/gift-catalog.ts`, `games/warung-bakso/gifts.ts`, `games/warung-bakso/play.ts`, `apps/renderer-warung-bakso/gift-weather.ts`, `apps/renderer-warung-bakso/gift-sfx.ts`

## Identitas dan pemetaan

- **Daftar berurutan:** 3/6, Donat, tier `T3`, contoh nilai `30` koin; nilai live mengikuti event/catalog aktual.
- **Trigger:** simulator atau TikFinity mengirim Donat. Alias `Donat`, `Donut`, dan `Doughnut` dipetakan oleh `resolveGift()` ke key `tornado` (`rain`).
- **Efek:** satu receipt dan satu Topan Bakso. Jika `giftPoints` aktif, Skor Sultan `2 × koin aktual × jumlah`, dikali dua bila FEVER aktif; FEVER bertambah `18` per gift event dan mencapai mode 2× pada ambang 100 selama 15 detik.
- **VIP:** Donat katalog T3 membuka/menambah VIP selama 90 detik per unit, hingga saldo maksimal 30 menit. Gift lain pada T3 tidak otomatis membuka VIP.
- **Visual/audio:** `gift-weather.ts` menjalankan topan bakso; SFX memakai key `tornado`. Durasi dasar visual key `5.000 ms`, dengan skala count dan batas maksimum 10 detik untuk bagian yang diskalakan.
- **Dialog:** dengan S.A.N.J.U.N.G. aktif, nilai minimal 10 koin memilih `GIFT_MID`; teks menyebut nama gift event bila tersedia. TTS tunduk pada pengaturan/audio.

## Antrean, batas, dan hasil gagal

Tidak ada cooldown per Donat. Satu adegan aktif dan paling banyak 20 adegan pending. Target pengirim yang masih spawn/berjalan menahan pemutaran sampai siap. Saat penuh, adegan dikompakkan dan receipt ditandai `compact`; filter gift aktif yang tidak cocok menghasilkan `ignored`. SFX bisa dibungkam oleh mute, ketiadaan AudioContext, duplikasi event, atau cooldown global 400 ms.

## Kriteria penerimaan

1. Ketiga alias Donat yang didukung menyelesaikan ke `tornado` dan menghasilkan satu receipt/adegan.
2. Skor memakai koin aktual dan count serta FEVER saat pemberian skor.
3. Donat T3 memberi 90 detik per unit dan karakter layanan VIP tanpa order/mangkuk gratis.
4. Antrean penuh menghasilkan receipt compact tanpa adegan; tidak ada Hype bersama.
