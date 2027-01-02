# Warung Bakso 03 — Gift 6-Tier & Sinkronisasi Animasi 3D

> **Sumber Kode:** `packages/game-sdk/gift-catalog.ts`, `games/warung-bakso/gifts.ts`, `games/warung-bakso/play.ts`, `apps/renderer-warung-bakso/gifts3d.ts`, `gift-weather.ts`, `gift-comedy.ts`, `gift-premium.ts`, `hologram.ts`, `gift-sfx.ts`
> **ID Spesifikasi:** `S12`, `S16`, `S18`, `S25`, `WB-GIFT-3D-SYNC`

---

## 1. Arsitektur Katalog Gift 6-Tier → 13 Adegan 3D (`visualKeyForResolved`)

Warung Bakso menggunakan **Katalog Gift 6-Tier Terpadu** (`46` gift resmi TikTok `1–44.999` koin dari `packages/game-sdk/gift-catalog.ts`) sebagai sumber data ekonomi (`tier`, `coins`, `name`), lalu menerjemahkannya secara deterministik ke **13 visual key 3D aktif** (`V3_GIFTS`) melalui `visualKeyForResolved()` di `games/warung-bakso/gifts.ts`.

**Kontrol simulator Dashboard:** tab **Interaksi penonton** memakai **Daftar 6 Gift Berurutan** vertikal bernomor, satu gift per baris, untuk simulasi gift. Tiap baris menampilkan nama, animasi yang dipakai, nilai koin, dan status dicoba. Tombol tes manual per-animasi 13 key tidak ditampilkan; katalog dan efek 3D tetap aktif untuk pemetaan runtime.

**Keterangan animasi pada katalog berurutan:** setiap kartu menyebut efek yang benar-benar dipanggil: Mawar → Hujan Mawar, Parfum → Bakso Jumbo Jatuh, Donat → Topan Bakso, Corgi → Parade Bakso Sultan, Galaxy T5 → Nebula & Salto, dan TikTok Universe T6 → Nebula & Salto. T5 dan T6 memakai visual key `galaxy` yang sama; tier, nilai gift, poin, dan receipt tetap mengikuti gift masing-masing.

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

## 3. Gift langsung tanpa Tangki Hype bersama

Setiap gift yang diterima membuat **satu receipt dan satu adegan 3D langsung** memakai visual key katalog. Adegan menunggu pengirim masuk frame bila perlu. Gift tetap menambah poin Sultan `+2` per koin (`×2` saat FEVER), statistik koin/gift, dan akses VIP untuk enam gift unggulan sesuai tier: 30/60/90/180/300/600 detik per unit, cap 30 menit. Gift unggulan membuat satu karakter layanan yang langsung menuju kursi kosong atau menunggu FIFO; tidak ada order/mangkuk gratis. Gift lain tetap memakai guest presentasi sementara bila pengirim belum menjadi pelanggan. `LIKE` tetap dihitung utuh pada `snapshot.totalLikes`, pesta 500 like, dan energi pribadi SQLite. `FOLLOW` tetap memberi prioritas antrean dan dialog; `COMMENT` tetap menjalankan perintah game. Tidak ada Wave, overflow, sniping, ledakan level, ataupun saldo energi room. Nilai preset lama `hypeOverflowCap` dapat dibaca demi kompatibilitas tetapi tidak memengaruhi runtime dan tidak tampil di Dashboard. ID mode lama `v4-hype` tetap dipakai untuk format Buku Menu agar preset tersimpan tidak rusak.

---

## 4. Poin Gift, FEVER 2×, Hologram & Overlay Publik

- **Poin Gift Tunggal (`giftPointsEnabled`):** Dikontrol satu toggle permanen (sama di semua game). Saat aktif, kontributor gift masuk papan skor **👑 Sultan Bakso** (`+2` s/d `+500` poin sesuai tier).
- **FEVER 2×:** Pengisian bar fever (`giftFeverGain`) mengaktifkan mode **FEVER 2×** dengan kecepatan masak ganda & efek lampu meriah.
- **Hologram Langit (`apps/renderer-warung-bakso/hologram.ts`):** Menampilkan nama & ikon pengirim gift tier atas di langit 3D tanpa menutupi koki atau HUD atas.
- **Aturan FYP-Safe Overlay Publik (`/game`):** Overlay publik **tidak menampilkan** harga koin TikTok mentah secara agresif; daftar 6 gift kurasi (`giftMenu()`) hanya menampilkan ikon, nama gift, dan aksi efek.
