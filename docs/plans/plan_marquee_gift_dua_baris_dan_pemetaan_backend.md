# Plan Detail (Selaras Blueprint V3): Marquee Daftar Gift 2 Baris Berjalan ke Kiri di Atas Toko & Pemetaan Trigger Backend

## 1. Konteks, Penyelarasan `blueprint-psikologi-warung-bakso-v3.md` & Temuan Kritis

### A. Koreksi Penting dari Blueprint Psikologi V3 terhadap Pemetaan Backend Sebelumnya
Setelah menelaah `blueprint-psikologi-warung-bakso-v3.md` (Bagian 2–7) dan membandingkannya dengan kode aktual [games/warung-bakso/gifts.ts](file:///d:/liveplay-engine/games/warung-bakso/gifts.ts):
1. **Perbaikan Konflik Alias `Es Krim` (`ice cream`)**:
   - Di kode aktual `gifts.ts`, `'ice cream'` sebelumnya keliru masuk ke alias `coffee`!
   - Sesuai Blueprint V3, **`Es Krim` / `Ice Cream Cone`** adalah pemicu **❄️ Salju (`snow`)**, bukan `coffee`. Ini wajib dipindahkan ke `snow` agar saat penonton mengirim gift Es Krim di LIVE, badai salju benar-benar aktif.
2. **Pemetaan Nama Gift TikTok Indonesia/Global yang Akurat**:
   - **`Parfum` / `Perfume`** → **🏀 Bakso Raksasa (`giantbakso`)**
   - **`Topi` / `Hat and Mustache` / `Cap`** → **🛸 Anti-Gravitasi (`antigrav`)**
   - **`Kacamata` / `Sunglasses`** → **🎥 Sutradara 360° (`drone`)**
   - **`Donat` / `Doughnut` / `Donut`** → **🌪️ Donat Topan (`tornado`)**
   - **`Jari Hati` / `Finger Heart` / `Heart Me`** → **🌙 Malam Syahdu & Hati (`nightparty`)**
   - **`Cabai` / `Chili`** → **🌶️ Bakso Mercon (`chili`)**
3. **Daftar Gift di Layar (2 Baris Datar Berjalan ke Kiri di Atas Toko)**:
   - Di `gifts.ts` saat ini, `giftMenu()` hanya mengirim 3 item (`primary: true`) saat simulator dan 1 teks generik saat TikFinity.
   - Diperbarui agar `giftMenu()` selalu mengirim seluruh **13 trigger terpetakan** (`{key, icon, gift, action, row}`) yang tampil sebagai **Marquee 2 baris datar sejajar berjalan halus ke kiri** di langit atas toko (`top: 13.8%`, tepat di bawah zona aman UI atas TikTok `0%–13.5%`, tidak menutupi papan nama `WARUNG BAKSO NUSANTARA` maupun koki).
4. **Penyelarasan Psikologi Pengakuan & Kamera Hybrid 3-Lapis**:
   - **Tiga Lapisan Pengakuan Nama** (Bagian 3 Blueprint): (1) label atas kepala karakter, (2) Spotlight atas atap (`top: 22.8%`) dengan badge khusus **`🎥 SUTRADARA 360°: @Nama`** (saat `drone`) & **`🐶 MALING BAKSO!`** (saat `corgi`), dan (3) **Papan LED 3D** bawah kanopi (`★ @NAMA · GIFT ★`).
   - **Kamera Auto-Director Lapis 1** (Bagian 5 Blueprint): saat mode `Auto` dan warung sepi, kamera berganti halus tiap ~13 detik di antara 3 sudut aman (`Front Hero` → `Dolly Sway` → `Soft Isometric`), langsung *auto-cut* saat gift masuk, dan tetap dapat dikunci manual via Dashboard (`Auto / Iso 3D / Koki / Orbit`).
5. **Kepatuhan Kontrak Repo (`AGENTS.md` & `docs/SRS.md`)**:
   - Overlay `/game` tetap **tanpa tombol klik** dan **tanpa mencantumkan angka harga Koin TikTok** yang bisa berubah antar region (hanya `Icon + Nama Gift TikTok · Efek Aksi`).
   - **Skor (`Porsi Terbanyak`)** & antrean FIFO tetap jujur berdasarkan porsi bakso selesai (gift tidak menambah skor/pelanggan baru, kecuali pemilik secara eksplisit meminta pengaktifan poin gift & bar `🔥 FEVER 2×` di fase terpisah).

### B. Tabel Pemetaan Lengkap 13 Trigger Gift (Blueprint V3 → Backend → TikFinity → Renderer 3D)

| Baris | Key Backend | Tampilan di Marquee Atas Toko | `simulatorId` & Alias TikFinity (`giftName` / `giftId`) | Kamera Otomatis & Modul 3D / SFX |
|---|---|---|---|---|
| **Baris 1** | `lightning` | ⚡ Petir · Hujan Badai | `lightning`, `petir`, `thunder`, `tiktok` | Wide + Shake · `gift-weather` (flash+hujan), SFX petir |
| **Baris 1** | `snow` | ❄️ Es Krim · Badai Salju | `snow`, `salju`, `es krim`, `ice cream`, `ice cream cone`, `snowflake` | Soft Iso · `gift-weather` (60 salju), SFX kristal |
| **Baris 1** | `nightparty` | 🌙 Jari Hati · Malam Lampion | `nightparty`, `jari hati`, `finger heart`, `heart me` | Dolly Sway · `gift-weather` (lampion+hati) + bintang |
| **Baris 1** | `tornado` | 🌪️ Donat · Topan Bakso | `tornado`, `donat topan`, `donat`, `doughnut`, `donut` | Wide + Shake · `gift-weather` (corong+22 donat), SFX angin |
| **Baris 1** | `chili` | 🌶️ Cabai · Koki Pedas | `chili`, `cabai mercon`, `cabai`, `chilli`, `gg` | Close-Up Koki · `gift-comedy` (24 api), SFX desis |
| **Baris 1** | `giantbakso` | 🏀 Parfum · Bakso Raksasa | `giantbakso`, `bakso jumbo`, `parfum`, `perfume`, `hand heart` | Wide + Shake · `gift-comedy` (bola+12 serpihan), SFX boing |
| **Baris 1** | `antigrav` | 🛸 Topi · Anti-Gravitasi | `antigrav`, `anti-gravitasi`, `topi`, `hat and mustache`, `cap`, `ufo` | Soft Iso · `gift-comedy` (cincin UFO+melayang), SFX sci-fi |
| **Baris 2** | `corgi` | 🐶 Corgi · Maling Bakso | `corgi`, `corgi pencuri`, `dog` | Low-Angle `corgiTrack` · `gift-comedy` (Corgi 4 kaki) + badge `MALING BAKSO!` |
| **Baris 2** | `rose` | 🌹 Rose · Hujan Mawar | `5655`, `rose`, `mawar`, `flower`, `love` | Close-Up Koki · `gifts3d` (buket+kelopak), SFX lonceng |
| **Baris 2** | `coffee` | ☕ Coffee · Turbo Kopi | `coffee`, `kopi`, `tea`, `teh` | Front Hero · `gifts3d` (cangkir orbit), SFX cangkir |
| **Baris 2** | `drone` | 🎥 Kacamata · Sutradara 360° | `drone`, `sutradara 360°`, `kacamata`, `sunglasses`, `camera` | Drone Orbit 360° · `gift-premium` + badge `SUTRADARA 360°` |
| **Baris 2** | `moneygun` | 💵 Money Gun · Hujan Emas | `moneygun`, `money gun`, `money` | Drone Orbit · `gift-premium` (28 uang emas), SFX koin |
| **Baris 2** | `galaxy` | 🌌 Galaxy · Nebula & Salto | `5269`, `galaxy`, `universe` | Nebula Tilt-Up · `gift-premium` (planet+bintang+salto), SFX arpeggio |

> **Catatan Fallback Aman**: Gift TikTok LIVE lain di luar 13 alias di atas tetap diproses aman oleh `resolveGift()` sebagai `unknown` (`kind: 'rain'`, hujan bakso + ucapan terima kasih + LED 3D `@NAMA · NAMA GIFT`).

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (<1.000) | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| [games/warung-bakso/gifts.ts](file:///d:/liveplay-engine/games/warung-bakso/gifts.ts) | 67 | 933 | +40 baris (~107) | Aman |
| [games/warung-bakso/play.ts](file:///d:/liveplay-engine/games/warung-bakso/play.ts) | 436 | 564 | +5 baris (~441) | Aman |
| [apps/renderer/camera.ts](file:///d:/liveplay-engine/apps/renderer/camera.ts) | 175 | 825 | +25 baris (~200) | Aman |
| [apps/renderer/hud.ts](file:///d:/liveplay-engine/apps/renderer/hud.ts) | 410 | 590 | +40 baris (~450) | Aman |
| [apps/renderer/style.css](file:///d:/liveplay-engine/apps/renderer/style.css) | 43 | 957 | +25 baris (~68) | Aman |
| [scripts/check-ui-symmetry.mjs](file:///d:/liveplay-engine/scripts/check-ui-symmetry.mjs) | 94 | 906 | +10 baris (~104) | Aman |

---

## 3. Arsitektur & Diagram Alur Trigger Blueprint V3 → Marquee 2 Baris

```mermaid
flowchart TD
  A["TikTok LIVE / TikFinity / Simulator\n(Es Krim, Parfum, Topi, Kacamata, Donat, Rose, Galaxy, dll.)"] --> B["games/warung-bakso/gifts.ts\nresolveGift() + 13 Alias Blueprint V3 & Metadata (icon, fxShort, row)"]
  B --> C["games/warung-bakso/play.ts\nstate.giftMenu (13 item terstruktur)\n+ state.giftScene + state.thanks"]
  C --> D["WebSocket Snapshot /ws"]
  D --> E["apps/renderer/hud.ts\n.gift-marquee 2 Baris Berjalan ke Kiri (top: 13.8%)\n+ Spotlight Badge Khusus (top: 22.8%)"]
  D --> F["apps/renderer/board.ts\nPapan LED 3D Bawah Kanopi (@NAMA · GIFT)"]
  D --> G["apps/renderer/camera.ts\nAuto-Director 3-Lapis + Event Auto-Cut"]
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1 · Sinkronisasi Dokumentasi & Kontrak (`docs/SRS.md`, `docs/UI-UX.md`)
- [ ] Perbarui `docs/SRS.md` dan `docs/UI-UX.md` untuk kontrak `state.giftMenu` (`{key, icon, gift, action, row}` 13 trigger Blueprint V3), zona `.gift-marquee` 2 baris berjalan ke kiri di `top: 13.8%`, `.spotlight` di `top: 22.8%`, serta Auto-Director kamera 3-lapis.
- [ ] Commit dokumentasi SRS secara otomatis sebelum menyentuh kode aplikasi.

### Fase 2 · TDD Pre-Flight (Red)
- [ ] Tambah/perbarui unit test di `tests/ui-symmetry.test.ts` & `tests/gifts-v3.test.ts`:
  - Verifikasi `giftMenu()` mengembalikan 13 item terstruktur (`icon`, `gift`, `action`, `row: 1 | 2`) untuk simulator & TikFinity, dan 1 item saat filter operator aktif.
  - Verifikasi pemetaan alias Blueprint V3: `Es Krim`/`ice cream` → `snow` (bukan `coffee`), `Parfum`/`perfume` → `giantbakso`, `Topi`/`cap` → `antigrav`, `Kacamata`/`sunglasses` → `drone`, `Donat`/`doughnut` → `tornado`, `Jari Hati`/`finger heart` → `nightparty`, `Cabai`/`chili` → `chili`.
- [ ] Perbarui unit test di `tests/hud.test.ts` & `tests/camera-rig.test.ts`:
  - Verifikasi CSS `.gift-marquee` (`top: 13.5%–15%`, `@keyframes marqueeLeft`), `.spotlight` (`top: 21%–24%`), 2 baris `.marquee-row` dengan jeda animasi saat `paused`, badge khusus `SUTRADARA 360°` / `MALING BAKSO!`, serta rotasi Auto-Director kamera tiap ~13 detik saat idle.
- [ ] Jalankan test terkait dan pastikan gagal (RED).

### Fase 3 · Implementasi Backend Mapping, Marquee 2 Baris & Auto-Director
- [ ] Perbarui `games/warung-bakso/gifts.ts` & `games/warung-bakso/play.ts` sesuai tabel pemetaan Blueprint V3.
- [ ] Perbarui `apps/renderer/hud.ts` & `apps/renderer/style.css` untuk `.gift-marquee.menu` 2 baris datar berjalan kontinu ke kiri di `top: 13.8%`, `.spotlight` di `top: 22.8%` dengan badge khusus `drone` & `corgi`, serta `.is-paused` saat jeda/`lowQuality`.
- [ ] Perbarui `apps/renderer/camera.ts` untuk siklus Auto-Director 3 sudut aman (`Front Hero` → `Dolly Sway` → `Soft Isometric`) tiap 13 detik saat mode `default` idle, plus sudut `Soft Isometric` untuk `snow` & `antigrav`.
- [ ] Sesuaikan `scripts/check-ui-symmetry.mjs` untuk memverifikasi 2 baris `.marquee-row`, 1 kartu `.card.rank`, tidak saling tumpuk, dan tanpa *overflow*.

### Fase 4 · Validasi Penuh & Verifikasi Visual
- [ ] Jalankan `npm run check`, `npm test`, `npm run build`, `npm run e2e`, dan `node scripts/check-ui-symmetry.mjs`.
- [ ] Ambil screenshot 9:16 verifikasi marquee 2 baris di atas toko (idle & saat gift aktif) untuk memastikan visual bersih, tajam, dan tidak menabrak papan nama.

### Fase 5 · Final Commit, Push & Serah Terima
- [ ] Perbarui `docs/STATUS.md` dengan bukti pengujian terbaru.
- [ ] Commit & push ke `origin/refactor/kurangi-overcoding` dan verifikasi hash `HEAD` == `git ls-remote origin refactor/kurangi-overcoding`.
