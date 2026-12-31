# Warung Bakso 03 — Gift 6-Tier, Tangki Hype V4.1 & Sinkronisasi Animasi 3D

> **Sumber Kode:** `packages/game-sdk/gift-catalog.ts`, `games/warung-bakso/gifts.ts`, `games/warung-bakso/hype-tank.ts`, `apps/renderer/gifts3d.ts`, `gift-weather.ts`, `gift-comedy.ts`, `gift-premium.ts`, `hologram.ts`, `gift-sfx.ts`, `hype-hud.ts`  
> **ID Spesifikasi:** `S12`, `S16`, `S18`, `S25`, `WB-GIFT-3D-SYNC`

---

## 1. Arsitektur Katalog Gift 6-Tier → 13 Adegan 3D (`visualKeyForResolved`)

Warung Bakso menggunakan **Katalog Gift 6-Tier Terpadu** (`46` gift resmi TikTok `1–44.999` koin dari `packages/game-sdk/gift-catalog.ts`) sebagai sumber data ekonomi (`tier`, `coins`, `name`), lalu menerjemahkannya secara deterministik ke **13 visual key 3D aktif** (`V3_GIFTS`) melalui `visualKeyForResolved()` di `games/warung-bakso/gifts.ts`.

**Kontrol simulator Dashboard:** tab **Interaksi penonton** memakai **Daftar 6 Gift Berurutan** vertikal bernomor, satu gift per baris, untuk simulasi gift. Tiap baris menampilkan nama, animasi yang dipakai, nilai koin, dan status dicoba. Tombol tes manual per-animasi 13 key tidak ditampilkan; katalog dan efek 3D tetap aktif untuk pemetaan runtime.

**Keterangan animasi pada katalog berurutan:** setiap kartu menyebut efek yang benar-benar dipanggil: Mawar → Hujan Mawar, Parfum → Bakso Jumbo Jatuh, Donat → Topan Bakso, Corgi → Parade Bakso Sultan, Galaxy T5 → Nebula & Salto, dan TikTok Universe T6 → Nebula & Salto. T5 dan T6 memang memakai visual key `galaxy` yang sama; tier, nilai gift, dan dampak Hype tetap mengikuti gift masing-masing. Katalog menyatakan pemakaian ulang scene itu terang-terangan.

> **Audit & Perbaikan Sinkronisasi (`WB-GIFT-3D-SYNC`):** Sebelumnya, gift non-V3 seperti `nasi-uduk`, `es-teh`, `tumpeng`, `jet`, `bundaran-hi`, `singa`, dan `universe` mengembalikan key mentah yang tidak dikenali oleh `gifts3d.ts`/`gift-premium.ts`/`camera.ts`/`hologram.ts`/`gift-sfx.ts`, sehingga animasi 3D dan SFX tidak keluar. Kini `resolveGift()` **selalu memetakan seluruh 46 gift ke salah satu dari 13 visual key 3D aktif** sambil mempertahankan `label`, `tier`, dan `coins` asli gift. Gift tak dikenal tanpa `explicitCoins` tetap jatuh aman ke `key: 'unknown'` (`rain` / Hujan Bakso).

### Tabel Pemetaan 6-Tier ke Visual 3D & Efek

| Tier | Rentang Koin | Contoh Gift di Katalog | Visual Key 3D Target | Modul Renderer 3D | SFX & Kamera |
| :---: | :---: | :--- | :--- | :--- | :--- |
| **T1** | `1–5` | Rose, Nasi Uduk, Kerupuk, Kopi, Es Teh, Cabai, Es Krim, Petir | `rose`, `coffee`, `chili`, `snow`, `lightning` | `gifts3d.ts`, `gift-weather.ts`, `gift-comedy.ts` | SFX T1 + kamera dinamis ringan |
| **T2** | `10–20` | Jari Hati (`5`), Parfum (`20`), Es Cendol (`10`) | `nightparty` (`<10`), `giantbakso` (`>=10`) | `gift-weather.ts`, `gift-comedy.ts` | Lampion / Bakso raksasa + SFX T2 |
| **T3** | `30–99` | Donat (`30`), Topi (`99`), Martabak (`50`) | `tornado` (`<50`), `antigrav` (`>=50`) | `gift-weather.ts`, `gift-comedy.ts` | Topan Bakso / Anti-Gravitasi melayang |
| **T4** | `199–499` | Kacamata (`199`), Corgi (`299`), Tumpeng (`399`) | `drone`, `corgi`, `moneygun` | `gift-comedy.ts`, `gift-premium.ts`, `camera.ts` | Orbit 360° / Parade Bakso Sultan / Hujan Emas |
| **T5** | `500–2.999` | Money Gun (`500`), Galaxy (`1.000`), Paus (`2.150`) | `moneygun` (`<1.000`), `galaxy` (`>=1.000`) | `gift-premium.ts`, `hologram.ts` | Hujan Emas / Nebula & Salto Koki + Hologram |
| **T6** | `4.888–44.999` | Jet (`4.888`), Bundaran HI (`16.999`), Singa (`29.999`), Universe (`44.999`) | `galaxy` (Grand Spectacle) | `gift-premium.ts`, `hologram.ts`, `camera.ts` | Nebula 3D, Salto Koki, Hologram Langit, FEVER 2× |

---

## 2. Daftar 13 Adegan 3D Aktif (`V3_GIFTS`)

1. **Cuaca & Atmosfer (`gift-weather.ts`):** `lightning` (Petir/Hujan Badai), `snow` (Badai Salju), `nightparty` (Malam Lampion), `tornado` (Topan Bakso).
2. **Komedi & Fisika (`gift-comedy.ts`):** `chili` (Koki Pedas Sembur Api), `giantbakso` (Bakso Raksasa Jatuh), `antigrav` (Benda & Tamu Melayang), `corgi` (Corgi membawa bakso masuk, berhenti dan meloncat di tengah dengan jejak emas, lalu keluar frame dalam satu lintasan 5,5 detik; koki ikut bereaksi).
3. **Premium & Spectacle (`gift-premium.ts` + `gifts3d.ts`):** `rose` (Hujan Mawar), `coffee` (Turbo Kopi & Pusaran), `drone` (Kamera Sutradara 360°), `moneygun` (Hujan Emas/Uang), `galaxy` (Nebula Langit & Salto Koki).

---

## 3. Tangki Hype V4.1 (`games/warung-bakso/hype-tank.ts` — Mesin Backend Aktif, Overlay Kiri-Bawah Dihapus)

Tangki Hype tetap aktif **100% di backend** (`hype-tank.ts` & `play.ts`), menggabungkan kontribusi **gratis (Chat, Like, Follow)** dan **saweran (Gift)** menjadi eskalasi berantai lintas Wave, spotlight `PENENTU LEDAKAN`, `TAKHTA BARU`, dan `FEVER 2×`. Overlay DOM `.hype-hud` di kiri-bawah **sengaja tidak dirender** pada layar 9:16 agar area chat TikTok kiri-bawah bersih dan tidak menabrak kartu `👑 Sultan Bakso` — fungsi informasi menu & gift ditampilkan terpadu lewat **Buku Menu 2-Halaman** (`apps/renderer/menu-book.ts`).

| Parameter (`HYPE_RULES_V41`) | Nilai Aktual | Keterangan |
| :--- | :--- | :--- |
| Konversi Koin → Energi | `1 koin = 15⚡` | Sekaligus `+2` mangkuk/koin |
| Follow → Energi | `+40⚡` | Sekaligus `+2` mangkuk |
| Chat → Energi | `+6⚡` | Sekaligus `+1` mangkuk |
| Konversi Like → Poin Skor | `50` Like = `+1` poin dasar (`likePerPoint: 50`) | Menggunakan **akumulator sisa (*carry*) per penonton** (`hype-speech.ts`) agar tap kecil (`15+20+15`) tidak hangus; otomatis `×2` saat `FEVER 2×`. Total kumulatif sesi disimpan utuh di `snapshot.totalLikes` |
| Target Like Wave 1 | `50` Like (`+25⚡`) | Tumbuh `×1.45` per Wave (maks `1.000`) |
| Ambang 5 Level (Wave 1) | `[100, 300, 700, 1500, 3000]` | Tumbuh `+12%` per Wave (maks `2×`) |
| Zona Sniping | `>= 85%` ambang berikutnya | Memicu indikator `sniping: true` di HUD |
| Finale Lock & Overflow | `6.000 ms` lock, drain `160⚡/dtk` | Energi berlebih saat Finale masuk `overflowBank` (tidak hangus) |
| Idle Decay | Setiap `60.000 ms` (`×0.8`) | Menjaga urgensi bila ruangan pasif |

Dalam mode `hypeOverflowCap=no-overflow`, tiap aksi energi hanya menayangkan satu burst pada level tertinggi yang baru dicapai. Level lain yang ambangnya terlewati tetap terbuka tanpa burst tambahan, dan overflow tidak disimpan untuk Wave berikutnya.

### Urutan 5 Level Burst Hype
- **Lv.1 (`⚡` Chaos Ringan, 3,5 dtk):** `chili` / `lightning` / `coffee`
- **Lv.2 (`❄️` Suasana & Komedi, 4,5 dtk):** `snow` / `nightparty` / `giantbakso`
- **Lv.3 (`🌪️` Donat Topan Bakso, 5,5 dtk):** `tornado`
- **Lv.4 (`🛸` Spectacle Anti-Grav & Corgi, 6,5 dtk):** `antigrav` / `corgi` / `drone`
- **Lv.5 (`🌌` Grand Finale Galaxy 2×, 8,0 dtk):** `galaxy` + Wave rollover

### 3 Signature Bypass (`V4_SIGNATURE_BYPASS`)
Gift `chili` (`1` koin), `drone`/`kacamata` (`199` koin), dan `corgi` (`299` koin) memicu efek 3D instan **sekaligus** menyetor energi penuh ke Tangki Hype.

---

## 4. Poin Gift, FEVER 2×, Hologram & Overlay Publik

- **Poin Gift Tunggal (`giftPointsEnabled`):** Dikontrol satu toggle permanen (sama di semua game). Saat aktif, kontributor gift masuk papan skor **👑 Sultan Bakso** (`+2` s/d `+500` poin sesuai tier).
- **FEVER 2×:** Pengisian bar fever (`giftFeverGain`) mengaktifkan mode **FEVER 2×** dengan kecepatan masak ganda & efek lampu meriah.
- **Hologram Langit (`apps/renderer/hologram.ts`):** Menampilkan nama & ikon pengirim gift tier atas di langit 3D tanpa menutupi koki atau HUD atas.
- **Aturan FYP-Safe Overlay Publik (`/game`):** Overlay publik **tidak menampilkan** harga koin TikTok mentah secara agresif; daftar 6 gift kurasi (`giftMenu()`) hanya menampilkan ikon, nama gift, dan aksi efek.
