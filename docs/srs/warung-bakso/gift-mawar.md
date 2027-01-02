# Warung Bakso — SRS Gift Mawar (T1)

> **ID kebutuhan:** `S12`, `S16`, `S18`, `S25`, `WB-GIFT-ENTRY`
> **Sumber perilaku:** `packages/game-sdk/gift-catalog.ts`, `games/warung-bakso/gifts.ts`, `games/warung-bakso/play.ts`, `games/warung-bakso/vip.ts`, `apps/renderer-warung-bakso/gifts3d.ts`, `apps/renderer-warung-bakso/gift-sfx.ts`

## Identitas dan pemetaan

- **Daftar berurutan:** 1/6, Mawar (katalog kanonis: Rose), tier `T1`, contoh nilai `1` koin; event live memakai koin aktual dan count aktual.
- **Trigger:** simulator memilih Mawar atau TikFinity mengirim gift ID/nama/koin. `resolveGift()` mempertahankan identitas ekonomi, lalu memetakan ke visual key `rose` (`flower`).
- **Efek:** satu receipt dan satu adegan Hujan Mawar. Jika `giftPoints` aktif, Papan Sultan menerima `2 × koin aktual × jumlah` poin, dikali dua bila FEVER aktif saat skor diberikan. FEVER bertambah `8` per event gift; jika batas 100 tercapai, FEVER 2× berlangsung 15 detik.
- **VIP:** Mawar T1 membuka atau menambah akses pengirim selama 30 detik per unit, maksimum saldo 30 menit. Karakter sama menuju kursi kosong atau menunggu FIFO; tidak mendapat mangkuk/order gratis. `VIP_ACCESS`/receipt menyebut durasi tambahan yang diterapkan.
- **Visual/audio:** `gifts3d.ts` menjalankan hujan kelopak; SFX memakai pola `rose`. Tidak ada SFX khusus dari tier, dan SFX klien dapat dilewati saat dimute, audio belum tersedia, atau cooldown global 400 ms aktif.
- **Dialog:** jika S.A.N.J.U.N.G. aktif, kategori `VIP_ACCESS` untuk akses T1; jika tidak, kategori `GIFT_SMALL` (dengan aturan prioritas dialog aktif). TTS bergantung pada konfigurasi runtime/audio.

## Antrean, batas, dan hasil gagal

Tidak ada cooldown gift tersendiri. Adegan aktif satu per satu; maksimal 20 adegan menunggu. Adegan dapat menunggu pengirim keluar dari fase spawn/jalan ke antrean. Jika antrean penuh, adegan tidak diputar, tamu gift diselesaikan, receipt ditandai `compact`, dan penghitung compact bertambah. Filter `giftId` aktif yang tidak cocok mengembalikan `ignored`; ID tak dikenal tanpa koin eksplisit aman menjadi `unknown`/Hujan Bakso, bukan Mawar. Data event rusak/duplikat ditangani lapisan validasi/deduplikasi sebelum plugin.

## Kriteria penerimaan

1. Event Mawar satu koin diterima sebagai key `rose`, memperoleh satu receipt dan paling banyak satu adegan.
2. Mawar T1 menambah tepat 30 detik per unit hingga cap; pengirim memakai satu karakter VIP dan tidak menerima order gratis.
3. Skor menggunakan koin event dan FEVER aktif; tidak ada saldo Hype bersama.
4. Adegan menunggu giliran antrean dan receipt menunjukkan status antre/bermain/selesai atau compact yang sesuai.
