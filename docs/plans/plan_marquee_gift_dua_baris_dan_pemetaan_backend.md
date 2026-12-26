# Plan Detail: Marquee Daftar Gift 2 Baris Berjalan ke Kiri di Atas Toko & Pemetaan Trigger Backend

## 1. Konteks, Hasil Analisa HTML V3 vs Kode Aktual & Pemetaan Backend

### A. Temuan Utama dari Analisa Kode Aktual vs HTML V3
1. **Penyebab Daftar Gift Hanya Tampil 3 Item di Layar**:
   - Di [games/warung-bakso/gifts.ts](file:///d:/liveplay-engine/games/warung-bakso/gifts.ts#L60-L67), `giftMenu()` saat ini hanya menyaring item berbendera `primary: true` (`Rose`, `Coffee`, `Galaxy`) pada mode simulator, dan hanya mengirim 1 teks generik (`Gift LIVE · Reaksi warung`) pada mode `tikfinity`.
   - Padahal seluruh **13 animasi 3D, kamera hibrida (`PerspectiveCamera`), papan LED 3D, dan SFX prosedural** sudah aktif di renderer (`gift-weather.ts`, `gift-comedy.ts`, `gift-premium.ts`, `gifts3d.ts`, `camera.ts`, `gift-sfx.ts`).
2. **Kebutuhan Tata Letak 2 Baris Datar Berjalan ke Kiri (Di Atas Toko)**:
   - Di referensi HTML V3, ticker berada di atas toko menggunakan animasi CSS `@keyframes tickerScroll` berjalan halus ke kiri.
   - Agar seluruh 13 daftar gift mudah dibaca penonton tanpa terpotong dan tetap rapi di atas atap warung (di bawah zona aman UI atas TikTok `0%–13.5%`), daftar dibagi menjadi **2 baris datar sejajar** (`.gift-marquee` di `top: 13.8%`) yang berjalan kontinu ke kiri (`@keyframes marqueeLeft`), dengan kecepatan sedikit berbeda agar dinamis dan otomatis berhenti saat sesi dijeda (`paused`) atau mode `lowQuality`.
   - Kartu `.spotlight` / `.cook-pill` / `.chef-bubble` diposisikan rapi di `top: 22.8%` tepat di bawah marquee (tetap di atas/tepi atas papan nama, tidak menutupi wajah koki maupun 4 meja).
   - **Kejujuran Kontrak LIVE**: Sesuai `AGENTS.md` & `docs/SRS.md`, overlay publik `/game` **tidak mencantumkan angka harga Coin TikTok yang belum terverifikasi**, melainkan menampilkan **`Icon + Nama Gift · Efek Aksi`** yang 100% sesuai pemetaan backend aktif.

### B. Tabel Pemetaan Lengkap 13 Trigger Gift (HTML V3 → Backend → TikFinity → Renderer 3D)

| Baris | Key Backend | Icon & Label | Efek Ringkas di Marquee | `simulatorId` & Alias TikFinity (`giftName` / `giftId`) | Modul 3D, Kamera & SFX |
|---|---|---|---|---|---|
| **Baris 1** | `lightning` | ⚡ Petir | Hujan Badai & Petir | `lightning`, `petir`, `thunder`, `tiktok` | `gift-weather` (flash + hujan), shake, SFX petir |
| **Baris 1** | `snow` | ❄️ Salju | Badai Salju Beku | `snow`, `salju`, `snowflake`, `ice cream cone` | `gift-weather` (60 salju), SFX kristal |
| **Baris 1** | `nightparty` | 🌙 Jari Hati | Malam Lampion & Hati | `nightparty`, `jari hati`, `finger heart`, `heart me` | `gift-weather` (lampion + 28 hati) + bintang malam |
| **Baris 1** | `tornado` | 🌪️ Donat Topan | Puting Beliung Donat | `tornado`, `donat topan`, `doughnut`, `donut` | `gift-weather` (corong + 22 donat), shake, SFX angin |
| **Baris 1** | `chili` | 🌶️ Cabai Mercon | Koki Pedas Berapi | `chili`, `cabai mercon`, `cabai`, `chilli`, `gg` | `gift-comedy` (24 api), push-in koki, SFX desis |
| **Baris 1** | `giantbakso` | 🏀 Bakso Jumbo | Bakso Raksasa Pecah | `giantbakso`, `bakso jumbo`, `perfume`, `hand heart` | `gift-comedy` (bola + 12 serpihan), shake, SFX boing |
| **Baris 1** | `antigrav` | 🛸 Anti-Gravitasi | Semua Melayang 3D | `antigrav`, `anti-gravitasi`, `ufo`, `paper crane` | `gift-comedy` (cincin UFO + benda melayang), SFX sci-fi |
| **Baris 2** | `corgi` | 🐶 Corgi Pencuri | Corgi Curi Bakso | `corgi`, `corgi pencuri`, `dog`, `cap` | `gift-comedy` (Corgi 4 kaki) + `corgiTrack`, SFX gonggong |
| **Baris 2** | `rose` | 🌹 Rose | Mawar & Lambaian Koki | `5655`, `rose`, `mawar`, `flower`, `love` | `gifts3d` (buket + kelopak), push-in, SFX lonceng |
| **Baris 2** | `coffee` | ☕ Coffee | Pusaran Kopi Emas | `coffee`, `kopi`, `tea`, `teh`, `ice cream` | `gifts3d` (cangkir orbit), push-in, SFX cangkir |
| **Baris 2** | `drone` | 🎥 Sutradara 360° | Kamera Drone 360° | `drone`, `sutradara 360°`, `sunglasses`, `camera` | `gift-premium` (drone) + orbit 360°, SFX baling-baling |
| **Baris 2** | `moneygun` | 💵 Money Gun | Hujan Emas & VIP | `moneygun`, `money gun`, `money` | `gift-premium` (28 uang emas), push-in, SFX koin |
| **Baris 2** | `galaxy` | 🌌 Galaxy | Nebula, Planet & Salto | `5269`, `galaxy`, `universe` | `gift-premium` (planet + 36 bintang) + `Nebula Cam`, SFX arpeggio |

> **Catatan Pemetaan Fallback**: Gift TikTok LIVE lain yang belum masuk daftar alias di atas tetap aman ditangani oleh `resolveGift()` sebagai `unknown` (`kind: 'rain'`, hujan bakso + ucapan terima kasih + LED 3D `@NAMA · NAMA GIFT`), tanpa pernah crash atau menjatuhkan event.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (<1.000) | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| [games/warung-bakso/gifts.ts](file:///d:/liveplay-engine/games/warung-bakso/gifts.ts) | 67 | 933 | +35 baris (~102) | Aman |
| [games/warung-bakso/play.ts](file:///d:/liveplay-engine/games/warung-bakso/play.ts) | 436 | 564 | +5 baris (~441) | Aman |
| [apps/renderer/hud.ts](file:///d:/liveplay-engine/apps/renderer/hud.ts) | 410 | 590 | +35 baris (~445) | Aman |
| [apps/renderer/style.css](file:///d:/liveplay-engine/apps/renderer/style.css) | 43 | 957 | +22 baris (~65) | Aman |
| [scripts/check-ui-symmetry.mjs](file:///d:/liveplay-engine/scripts/check-ui-symmetry.mjs) | 94 | 906 | +10 baris (~104) | Aman |
| [docs/UI-UX.md](file:///d:/liveplay-engine/docs/UI-UX.md) & [docs/SRS.md](file:///d:/liveplay-engine/docs/SRS.md) | 73 / 190 | >800 | +15 baris | Aman |

---

## 3. Arsitektur & Diagram Alur Trigger → Marquee 2 Baris

```mermaid
flowchart TD
  A["TikTok LIVE / TikFinity / Simulator\n(giftId, giftName, count)"] --> B["games/warung-bakso/gifts.ts\nresolveGift() + 13 Alias & Metadata (icon, fxShort, row)"]
  B --> C["games/warung-bakso/play.ts\nstate.giftMenu (13 item terstruktur)\n+ state.giftScene + state.thanks"]
  C --> D["WebSocket Snapshot /ws"]
  D --> E["apps/renderer/hud.ts\n.gift-marquee (2 baris datar berjalan ke kiri di top: 13.8%)"]
  D --> F["apps/renderer/board.ts\nPapan LED 3D (@NAMA · GIFT)"]
  D --> G["3D FX + PerspectiveCamera + Gift SFX\n(weather / comedy / premium / gifts3d)"]
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1 · Sinkronisasi Dokumentasi & Kontrak (`docs/SRS.md`, `docs/UI-UX.md`)
- [ ] Perbarui `docs/SRS.md` dan `docs/UI-UX.md` untuk kontrak `state.giftMenu` berformat `{key, icon, gift, action, row}` (13 trigger terpetakan lengkap untuk simulator & TikFinity) serta zona `.gift-marquee` 2 baris berjalan ke kiri di `top: 13.8%` dan `.spotlight` di `top: 22.8%`.
- [ ] Commit dokumentasi SRS secara otomatis sesuai protokol.

### Fase 2 · TDD Pre-Flight (Red)
- [ ] Perbarui/tambah unit test di `tests/gifts-v3.test.ts` (atau `tests/ui-symmetry.test.ts`):
  - Verifikasi `giftMenu()` mengembalikan 13 item terstruktur dengan `icon`, `gift`, `action`, dan `row: 1 | 2` (baik mode `simulator` maupun `tikfinity`, serta saat `filter` aktif hanya 1 item).
  - Verifikasi seluruh alias TikFinity (`finger heart`, `doughnut`, `donut`, `ufo`, `corgi`, `sunglasses`, `money gun`, `galaxy`, `rose`, `coffee`, dll.) memetakan ke `key` yang tepat di `resolveGift()`.
- [ ] Perbarui unit test di `tests/hud.test.ts`:
  - Verifikasi CSS `.gift-marquee` berada di zona aman `top: 13.5%–15%`, animasi `@keyframes marqueeLeft`, `.spotlight` di `top: 21%–24%`, serta `createHud` merender 2 baris `.marquee-row` dengan duplikasi track halus dan berhenti (`paused`) saat sesi jeda.
- [ ] Jalankan test terkait dan amati kegagalan (RED).

### Fase 3 · Implementasi Backend Mapping & Marquee 2 Baris
- [ ] Perbarui `games/warung-bakso/gifts.ts`:
  - Tambahkan `icon`, `fxShort`, `row: 1 | 2`, dan lengkapi daftar `aliases` TikFinity untuk seluruh 13 gift.
  - Perbarui `giftMenu()` agar menyajikan seluruh 13 trigger aktif (`{key, icon, gift, action, row}`) sesuai filter operator (bukan lagi hanya 3 item `primary`).
- [ ] Perbarui tipe `giftMenu` pada `games/warung-bakso/play.ts` (dan `packages/client/index.ts` jika diperlukan) agar kompatibel mundur (`icon?: string`, `row?: 1 | 2`).
- [ ] Perbarui `apps/renderer/hud.ts` dan `apps/renderer/style.css`:
  - Ubah `.gift-ticker` menjadi **`.gift-marquee.menu`** berisi 2 baris (`.marquee-row` baris 1 & baris 2) dengan track duplikat berjalan kontinu ke kiri (`@keyframes marqueeLeft`), efek *fade mask* halus di tepi kiri-kanan, dan class `.is-paused` saat sesi jeda atau `lowQuality`.
  - Posisikan `.gift-marquee` di `top: 13.8%` dan geser `.spotlight` / `.cook-pill` / `.chef-bubble` ke `top: 22.8%` agar bersih tanpa bertumpuk.
- [ ] Sesuaikan `scripts/check-ui-symmetry.mjs` untuk memverifikasi 2 baris `.marquee-row`, tidak saling tumpuk dengan `#call` & `.card.rank`, dan tidak ada *overflow*.

### Fase 4 · Validasi Penuh & Verifikasi Visual
- [ ] Jalankan `npm run check`, `npm test`, `npm run build`, `npm run e2e`, dan `node scripts/check-ui-symmetry.mjs`.
- [ ] Ambil screenshot 9:16 verifikasi marquee 2 baris di atas toko (kondisi idle & saat gift aktif) untuk memastikan teks terbaca tajam dan tidak menabrak papan nama.

### Fase 5 · Final Commit, Push & Serah Terima
- [ ] Perbarui `docs/STATUS.md` dengan bukti pengujian terbaru.
- [ ] Commit & push ke `origin/refactor/kurangi-overcoding` dan verifikasi hash `HEAD` == `git ls-remote origin refactor/kurangi-overcoding`.
