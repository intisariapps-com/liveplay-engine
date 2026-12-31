# SRS 04 · Ekonomi Gift, Psikologi Saweran 6-Tier & Visual Gift (`S12`, `S16`, `S18`, `S25`)

> Bagian dari [Indeks Master SRS](../SRS.md) · Lihat juga [SRS-SYSTEM-BLUEPRINT.md](../SRS-SYSTEM-BLUEPRINT.md)

## `S25` · Katalog Gift Tunggal 6-Tier Psikologi Saweran (`packages/game-sdk/gift-catalog.ts`)
Menggantikan daftar gift terfragmentasi lama dengan **Single Source of Truth** berbasis `daftar-gift-tiktok-koin.md` (46+ gift global, lokal Indonesia seperti *Nasi Uduk*, *Es Teh*, *Nasi Tumpeng*, *Sunset in Bali*, *Bundaran HI*, hingga Sultan & Mega *Singa*, *Pegasus*, *TikTok Universe*):
- **6 Tier Psikologi:**
  - `T1` (`1 koin` · Impuls Mikro / *Foot-in-the-Door*)
  - `T2` (`2–29 koin` · Pemecah Suasana / *Playful Nudge*)
  - `T3` (`30–99 koin` · Raja Chaos / *Comedy Escalator*)
  - `T4` (`100–499 koin` · Panggung Ego / *Spotlight & Status*)
  - `T5` (`500–9.999 koin` · Ledakan Besar / *Showstopper & Crown Coup*)
  - `T6` (`10.000–44.999 koin` · Legenda Sultan / *Mythic Climax*)
- **Prioritas Resolusi Koin:** `explicitCoins` (`diamondCount` asli dari TikFinity) → lookup `TIKTOK_GIFT_CATALOG` → fallback 1 koin (`T1`).
- **Menu HUD Kurasi FYP-Safe (`curatedGiftMenu`):** 6 kartu ringkas (1 per tier) tanpa harga Rupiah/USD dan tanpa kata memaksa gift.
- **`👑 Poin Gift` Tunggal:** 1 pilihan tunggal aktif (`+2 s/d +500 poin · 6-Tier T1–T6`) seragam di seluruh game; dropdown legacy `V3 Klasik` / `V1 Klasik` telah dihapus dari UI Dashboard.

## `S12` · Ucapan Terima Kasih, Antrean Gift & 4 Kategori Efek 3D
Ucapan ditampilkan melalui `state.thanks` (`{kind, username, giftName?, count?, eventId?}`), ditulis sebagai teks DOM dan membeku saat jeda. Gift mendapat adegan 3,5–10 detik dan antrean FIFO (maks 20 pending, selebihnya diringkas `compact`); ucapan sosial terbaru menunggu antrean gift kosong. Cooldown `LIKE` global sesi 6 detik. Filter moderasi memeriksa nama pemain, komentar, dan nama gift sebelum efek/ucapan.
- Kategori 3D dasar (`flower`, `coffee`, `party`, `rain`) + SFX Web Audio prosedural (`apps/renderer/gift-sfx.ts`, gain tenang `<= 0.16`, cooldown `400 ms`, patuh ducking & previewMuted).

## `S16` · Tangki Akumulasi Energi, Wave Rollover & Overflow Bank
- **Konversi Energi (`hype-tank.ts`):** `❤️ Tap Like` → `+25⚡` tiap target adaptif (`50..1.000`), `➕ Follow` → `+40⚡`, `💬 Komentar` → `+6⚡`, `🎁 Gift` (`N` koin) → `N × 15⚡`.
- **Tangga Eskalasi 5 Level & Wave Scaling:** Ambang dasar `100 / 300 / 700 / 1.500 / 3.000 ⚡` naik `+12%` per Wave (maks `2×`). Zona `85%–99%` menandai `sniping: true`; pengirim terakhir mendapat kredit `⚡ Penentu Ledakan`.
- **Zero Lost Coins & Proteksi Anti-Infinite-Loop (`FINALE_LOCK` 6 dtk & `hypeOverflowCap`):**
  - Seluruh koin gift tetap dicatat **100% utuh** ke `sultanBoard`, `totalCoins`, dan SQLite `daily_coin_ledger` tanpa pemotongan apa pun.
  - Agar 1 gift Sultan (mis. `Bundaran HI` `16.999k = 254.985⚡` atau `TikTok Universe` `44.999k = 674.985⚡`) tidak menyebabkan *perma-chaos* & spam TTS selama 26–70 menit di LIVE nyata, `overflowBank` mendukung 3 mode **opsional live (tanpa reset)** lewat `hypeOverflowCap`:
    1. **`cap-1-wave` *(Default — Aman LIVE)*:** Membatasi `overflowBank <= 1× nextWaveCap` (maks 1 Wave cadangan pasca Grand Finale), lalu arena kembali segar.
    2. **`no-overflow` *(1 Ledakan per Aksi)*:** Satu aksi energi yang menembus beberapa level hanya menayangkan satu burst pada level tertinggi; level di bawahnya tetap tercatat terbuka. `overflowBank` selalu `0`, termasuk saat Finale Lock, sehingga tidak ada rentetan burst dari satu aksi atau ledakan susulan akibat energi cadangan pada Wave berikutnya.
    3. **`unlimited` *(Mode Pesta / Demo)*:** Tanpa batas atas `overflowBank` (perilaku legacy untuk uji/pamer Simulator).

## `S18` · Peta Zona Vertikal `9:16` & Upgrade Visual 13 Animasi Gift
Menjamin **0% tumpang tindih** antar elemen HUD pada layar vertikal `9:16` (`apps/renderer/safe-zone.ts`):
- **Zona 0 (`0%–12.2%`)**: Ruang aman UI atas TikTok LIVE.
- **Zona 1 (`12.2%–21.2%`)**: Header Poin `.hype-hud`.
- **Zona 2 (`22.0%–28.0%`)**: Slot tunggal `.spotlight` / `.cook-pill` / `.chef-bubble`.
- **Zona 3 (`37%–46%`)**: Hologram User 3D (`projectHologramAnchor`), lebar maks 50% viewport di bawah papan nama toko.
- **Zona 4 (`48%–72.5%`)**: Panggung 3D & label pelanggan (`projectSafeLabel`, otomatis sembunyi jika di belakang kamera saat orbit 360°).
- **Zona 5–6 (`73%–100%`)**: CTA `#call`, Peringkat `.boards`, dan ruang aman chat TikTok LIVE.
