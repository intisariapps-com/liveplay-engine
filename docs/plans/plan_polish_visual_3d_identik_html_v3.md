# Plan Detail: Polish Visual 3D, Hybrid Camera & SFX Identik HTML V3 (5 Phase Terpisah)

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya
- **Baseline Terkini**: Branch `refactor/kurangi-overcoding` @ `25ea06e` (`0.9.0-beta.7.5`), seluruh Task V3-0 s/d V3-9 telah selesai secara fungsional (**203/203** unit test, `check`, `build`, `e2e`, dan `check-ui-symmetry.mjs` lulus).
- **Gap Visual Terhadap Referensi HTML V3 (`2.368` baris)**:
  - Saat ini seluruh 13 gift sudah terhubung ke antrean FIFO, resolver ID persis, dan prop 3D dasar, namun **detail visual 3D, pergerakan kamera, dan efek suara masih jauh lebih sederhana** dibanding referensi HTML V3:
    1. Belum ada **SFX Web Audio khusus per gift** (`playSfx`).
    2. Kamera belum memiliki ***idle sway* halus**, **`corgiTrack`** yang mengikuti corgi, **`galaxyTilt`**, serta **Manual Camera Override** di Dashboard.
    3. Animasi prop komedi & cuaca belum memiliki fase dramatis (Bakso Jumbo pecah jadi bola-bola kecil, 4 kaki Corgi mengayun `legPhase`, semburan partikel api Cabai Mercon, *screen flash* petir, cincin UFO Anti-Gravitasi, hujan lembaran simbolik Money Gun).
- **Batasan Wajib yang Tetap Dijaga**:
  - Sumber kebenaran karakter (`actorRig`), kursi, antrean, dan skor tetap di backend (`games/warung-bakso/play.ts`).
  - Tidak ada tombol klik di overlay `/game` dan tidak ada klaim harga Coin yang belum terverifikasi.
  - Setiap berkas wajib `< 1.000` baris, dikerjakan **1 Phase → TDD → Build & Test → Screenshot Bukti → Commit & Push** agar konteks tetap bersih.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (<1.000) | Estimasi Dampak | Phase | Status |
|---|---:|---:|---:|---|---|
| [apps/renderer/gift-sfx.ts](file:///d:/liveplay-engine/apps/renderer/gift-sfx.ts) *(Baru)* | 0 | 1.000 | +110 baris (~110) | Phase A | Aman |
| [apps/renderer/ambience.ts](file:///d:/liveplay-engine/apps/renderer/ambience.ts) | 293 | 707 | +15 baris (~308) | Phase A | Aman |
| [apps/renderer/camera.ts](file:///d:/liveplay-engine/apps/renderer/camera.ts) | 112 | 888 | +65 baris (~177) | Phase B | Aman |
| [apps/dashboard/index.tsx](file:///d:/liveplay-engine/apps/dashboard/index.tsx) | 392 | 608 | +25 baris (~417) | Phase B | Aman |
| [apps/renderer/gift-weather.ts](file:///d:/liveplay-engine/apps/renderer/gift-weather.ts) | 138 | 862 | +65 baris (~203) | Phase C | Aman |
| [apps/renderer/style.css](file:///d:/liveplay-engine/apps/renderer/style.css) | 41 | 959 | +6 baris (~47) | Phase C | Aman |
| [apps/renderer/gift-comedy.ts](file:///d:/liveplay-engine/apps/renderer/gift-comedy.ts) | 139 | 861 | +130 baris (~269) | Phase D | Aman |
| [apps/renderer/gift-premium.ts](file:///d:/liveplay-engine/apps/renderer/gift-premium.ts) | 108 | 892 | +95 baris (~203) | Phase E | Aman |
| [apps/renderer/gifts3d.ts](file:///d:/liveplay-engine/apps/renderer/gifts3d.ts) | 233 | 767 | +45 baris (~278) | Phase E | Aman |
| [apps/renderer/index.ts](file:///d:/liveplay-engine/apps/renderer/index.ts) | 419 | 581 | +20 baris (~439) | A–E | Aman |

---

## 3. Arsitektur 5 Phase Independen

```mermaid
flowchart LR
  PA["Phase A: SFX Gift Web Audio (gift-sfx.ts)"] --> PB["Phase B: Hybrid Camera + Tracking + Override (camera.ts)"]
  PB --> PC["Phase C: Polish 3D Cuaca & Flash (gift-weather.ts)"]
  PC --> PD["Phase D: Polish 3D Komedi Chaos (gift-comedy.ts)"]
  PD --> PE["Phase E: Polish 3D Premium + Screenshot Audit (gift-premium.ts & gifts3d.ts)"]
```

---

## 4. TODO / Checklist Detail Bertingkat per Phase

### Phase A · SFX Web Audio Prosedural per Gift
- [ ] Perbarui `docs/SRS.md` untuk mencatat SFX Web Audio pendek per kategori gift yang menghormati *mute* pratinjau & *ducking* TTS.
- [ ] Buat unit test TDD `tests/gift-sfx.test.ts` (verifikasi pemetaan SFX untuk seluruh 13 key gift, batas gain tenang, *cooldown* anti-spam, serta senyap saat `muted` / `paused`).
- [ ] Buat `apps/renderer/gift-sfx.ts` (porting sintetis `playSfx`: petir, topan/antigrav, desis cabai, dentum bakso, corgi, fanfare galaxy/moneygun, chime rose/coffee).
- [ ] Integrasikan ke `apps/renderer/index.ts` saat `activeGiftScene.eventId` berubah (sekali per event, terikat ducking/mute).
- [ ] Jalankan `npm run check`, `npm test`, `npm run build`, update `docs/STATUS.md`, lalu **commit & push Phase A** ke `refactor/kurangi-overcoding`.

### Phase B · Hybrid Camera Penuh & Kontrol Kamera Operator
- [ ] Tambahkan unit test TDD di `tests/camera-rig.test.ts` untuk:
  - *Idle cinematic sway* halus saat tidak ada gift (`dt > 0`).
  - **`corgiTrack`**: kamera mengikuti posisi X corgi secara halus lalu pulih.
  - **`galaxyTilt`**: sudut mendongak ke planet galaksi tanpa memotong HUD.
  - **Manual override** (`default` | `closeup` | `orbit`) yang dapat direset ke `default`.
- [ ] Perbarui `apps/renderer/camera.ts` untuk `idle sway`, `corgiTrack(corgiX)`, `galaxyTilt`, orbit 360° penuh `drone`, dan manual override.
- [ ] Tambahkan tombol pilih sudut kamera ringkas di Dashboard (`apps/dashboard/index.tsx` / `postMessage` pratinjau lokal atau kontrol sesi) tanpa menambah tombol di overlay `/game`.
- [ ] Jalankan `npm run check`, `npm test`, `npm run build`, update `docs/STATUS.md`, lalu **commit & push Phase B** ke `refactor/kurangi-overcoding`.

### Phase C · Polish 3D Cuaca & Screen Flash Petir
- [ ] Tambahkan unit test TDD di `tests/gift-weather.test.ts` untuk elemen *screen flash* petir (terbatas intensitasnya agar tidak menyilaukan), kepadatan salju, lampion hangat Jari Hati, dan spiral Donat Topan + cleanup `dispose()`.
- [ ] Perbarui `apps/renderer/gift-weather.ts` dan `apps/renderer/style.css` untuk lapisan *flash* petir tipis, salju berlapis, hati/lampion hangat, dan pusaran Donat Topan yang lebih dramatis.
- [ ] Jalankan `npm run check`, `npm test`, `npm run build`, update `docs/STATUS.md`, lalu **commit & push Phase C** ke `refactor/kurangi-overcoding`.

### Phase D · Polish 3D Komedi Chaos (Corgi, Bakso Pecah, Api Cabai, UFO Anti-Grav)
- [ ] Tambahkan unit test TDD di `tests/gift-comedy.test.ts` untuk:
  - **Bakso Jumbo** (`giantBaksoStage`): jatuh dari langit → pecah menjadi bola-bola kecil memantul → pulih saat selesai.
  - **Corgi Pencuri**: 4 kaki mengayun (`legPhase`), ekor bergoyang, menggigit bakso sambil berlari, dan mengekspor posisi X untuk `corgiTrack`.
  - **Cabai Mercon**: semburan partikel api merah-oranye terinstansiasi.
  - **Anti-Gravitasi**: cincin UFO bercahaya + prop mangkuk/botol melayang berputar tanpa menyentuh posisi pelanggan.
- [ ] Perbarui `apps/renderer/gift-comedy.ts` dan `apps/renderer/index.ts` (kirim `corgiX` ke `cameraRig.step`).
- [ ] Jalankan `npm run check`, `npm test`, `npm run build`, update `docs/STATUS.md`, lalu **commit & push Phase D** ke `refactor/kurangi-overcoding`.

### Phase E · Polish 3D Premium, Rose/Coffee & Audit Screenshot Akhir
- [ ] Tambahkan unit test TDD di `tests/gift-premium.test.ts` & `tests/gift-scenes.test.ts` untuk hujan lembaran emas simbolik Money Gun, bintang berkerlip Galaxy, orbit cangkir/biji Coffee, dan penyesuaian posisi buket Rose agar tidak menutup wajah koki.
- [ ] Perbarui `apps/renderer/gift-premium.ts` dan `apps/renderer/gifts3d.ts`.
- [ ] Jalankan validasi penuh: `npm run check`, `npm test`, `npm run build`, `npm run e2e`, `node scripts/check-ui-symmetry.mjs`.
- [ ] Ambil screenshot aktual 9:16 untuk sampel **Cuaca, Komedi (Corgi/Bakso Jumbo), dan Premium (Galaxy)** guna perbandingan visual langsung kepada pemilik.
- [ ] Perbarui `docs/STATUS.md`, **commit & push Phase E** ke `origin/refactor/kurangi-overcoding`, dan verifikasi hash `HEAD`.
