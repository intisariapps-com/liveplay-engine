# Rencana Kerja Mendalam: Tata Ulang Layout Label (Anti-Tertutup Header Poin) & Upgrade 13 Animasi Gift ke Standar "Galaxy-Grade"

> [!IMPORTANT]
> **Status**: Menunggu review & persetujuan pemilik sebelum perubahan kode dimulai.  
> **Strategi Branch (Risiko Tinggi)**: Pekerjaan menyentuh `> 5` berkas renderer 3D, kamera, dan HUD. Sesuai aturan lokal berbasis risiko, eksekusi kode wajib dilakukan di branch baru **`refactor/gift-13-layout-dan-animasi`** dari `main`, diverifikasi penuh (TDD + E2E + audit zero-overlap 13 gift + rekaman video full), lalu digabung *fast-forward* ke `main`.

---

## 1. Konteks & Root Cause Analysis (RCA) Mendalam dari Kode Aktual

Berdasarkan audit langsung terhadap berkas `apps/renderer/` pada `main` (`edb6fcd`, Warung Bakso Nusantara `v4.1.0`), ditemukan **4 akar masalah matematis & arsitektural** yang menjelaskan secara presisi mengapa:
1. **Banyak label & nama user tertutup Header Poin**, dan
2. **Hanya animasi `Galaxy` yang saat ini terlihat paling ideal di layar `9:16`**.

### 1.1. Bukti Matematis Proyeksi 3D → 2D: Mengapa 12 Gift Menabrak Header Poin, sedangkan `Galaxy` Ideal

Pada kanvas vertikal `9:16` (`1080×1920`, `1cqw = 10.8px`, tinggi total `177.78cqw`):
- **Zona HUD Atas saat ini (terkunci di `z-index: 3–4`)**:
  - `0% – 13.3%`: Ruang aman UI bawaan TikTok LIVE.
  - `13.3% – 22.5%`: **Header Poin (`.hype-hud`)** — Tangki Eskalasi 5 Level + Strip Kontribusi (`z-index: 3`).
  - `26.0% – 33.0%`: **Banner `.spotlight` / `.cook-pill` / `.chef-bubble`** (`z-index: 4`).
  - **Total zona terokupasi HUD atas = `13.3%` hingga `33.0%` dari puncak layar.**

- **Posisi `hologramSky` (Nama User `@username` + Judul Gift) di [hologram.ts](file:///d:/liveplay-engine/apps/renderer/hologram.ts#L118)**:
  - Saat ini dipatok di koordinat dunia 3D statis `(0, 6.75, -1.5)` (atau `y = 7.05` untuk Galaxy) tanpa memperhitungkan sudut kamera!

| Kelompok Kamera (`apps/renderer/camera.ts`) | Posisi & Pitch Kamera | Proyeksi Y Layar `hologramSky` (`top %`) | Status Terhadap Header Poin (`13.3%–33%`) |
|---|---|---|---|
| **Default / `lightning` / `tornado` / `giantbakso` / `nightparty` / `snow` / `antigrav` / `coffee` / `drone` / `moneygun`** | `pos(1.4, 10.8, 26.2)` → `look(0, 2.15, 1.45)`, pitch `-19.3°` | **`19.0% – 27.5%`** (pusat `23.3%`) | ❌ **TERPOTONG & TERTUTUP** persis di antara `.hype-hud` & `.spotlight`! |
| **Close-Up (`chili`, `rose`)** | `pos(0.35, 6.4, 14.0)` → `look(-0.22, 2.7, -1.55)`, pitch `-13.4°` | **`8.0% – 15.0%`** (pusat `11.5%`) | ❌ **TERTUTUP TOTAL** di belakang UI TikTok & Header Poin! |
| **Track (`corgi`)** | `pos(x, 7.6, 22.0)` → `look(x, 1.6, 2.3)` | **`12.0% – 18.5%`** (pusat `15.0%`) | ❌ **TERTUTUP TOTAL** oleh Header Poin `.hype-hud`! |
| **`galaxy` (Nebula Cam — BENCHMARK)** | `pos(0.5, 7.0, 23.6)` → `look(0, 4.75, -1.75)`, pitch `-5.1°` | **`34.5% – 42.5%`** (pusat **`38.5%`**) | ✅ **ZONA EMAS TERBUKA!** Tepat di bawah `.spotlight` (`33%`) & di atas atap warung! |

> [!NOTE]
> **Kesimpulan Kunci #1**: Alasan `Galaxy` terlihat jauh paling rapi dan megah bukan kebetulan — kamera `Galaxy` mendongak (`pitch -5.1°`) sehingga hologram nama user jatuh di **`38.5%`** (bebas 100% dari Header Poin), planet cincin 3D jatuh di **`47%`** (tengah panggung langit), dan seluruh warung + koki salto 360° + 95 konfeti + 2 lampu sorot memiliki hierarki ruang yang jernih tanpa tumpang tindih!

### 1.2. Tiga Akar Masalah Tambahan yang Ditemukan
1. **Label Nama Pelanggan (`.label`) Tanpa Batas Aman Vertikal & Tanpa Guard Belakang Kamera ([index.ts](file:///d:/liveplay-engine/apps/renderer/index.ts#L455))**:
   - Posisi `.label` dihitung mentah `top = (1 - p.y) * 50%` tanpa *safe-zone clamping* dan tanpa mengecek `p.z > 1` (objek di belakang kamera saat `drone` / `moneygun` berputar 360°!).
   - Saat **`antigrav`** (pelanggan melayang `+1.08` s/d `+1.42` unit) atau saat kamera zoom/track (`chili`, `rose`, `corgi`, `drone`), label nama pelanggan melesat naik ke area `14%–32%` dan **terpotong/tertutup `.hype-hud` (`z-index: 3`) & `.spotlight` (`z-index: 4`)**!
2. **Duplikasi Informasi Nama & Judul Gift di 3–4 Lapisan Sekaligus**:
   - Saat 1 gift masuk, muncul bersamaan: (a) Header Poin `.hype-hud`, (b) `hologramSky` 3D Sprite (`@Username`), (c) `.spotlight` (`Makasih @Username!`), dan (d) Papan LED 3D (`★ @USERNAME · GIFT ★`). Akibatnya zona atas terasa sesak dan teks saling bertabrakan.
3. **Kesenjangan Kualitas Visual 12 Gift Lain vs `Galaxy` (Prop Terlalu Kecil, Tenggelam di Belakang HUD, atau Kurang Identitas)**:
   - `lightning`: petir hanya 3 balok kuning tipis yang bagian atasnya terpotong HUD; belum ada awan badai 3D & cabang kilat dramatis.
   - `snow`: 80 oktahedron kecil jatuh lurus; belum ada salju tebal berlapis & kilau es/embun dingin di panggung.
   - `nightparty`: 6 bola kecil + dodecahedron pink (bukan bentuk hati 3D), lampion terlalu tinggi nyaris menabrak HUD.
   - `tornado`: 6 cincin tipis (`opacity 0.45`) nyaris tak terlihat di latar terang; pusaran donat/bakso kurang dramatis.
   - `chili`: close-up terlalu dekat memotong hologram; cabai kecil di belakang meja; belum ada semburan bola api dari mulut koki.
   - `giantbakso`: jatuh dari balik HUD tanpa lingkaran target di tanah & tanpa cincin *shockwave* benturan.
   - `antigrav`: UFO di `y=5.4` terproyeksi tepat di belakang `.spotlight` (`~28%`); properti melayang cuma 4 silinder generik.
   - `corgi`: ukuran kecil di antara meja; badge `MALING BAKSO!` bertabrakan dengan label pelanggan; kamera menenggelamkan hologram ke HUD.
   - `rose`: close-up sempit menenggelamkan hologram ke HUD; kelopak hanya lingkaran datar kecil.
   - `coffee`: gelas kecil di loket; kurang aura "Turbo 2×" (*speed-lines* & cincin energi emas).
   - `drone`: orbit 360° membuat label belakang kamera berantakan; belum ada *viewfinder* `● REC 360°` sinematik.
   - `moneygun`: memakai gerakan kamera orbit yang sama persis dengan `drone`, mahkota tenggelam di loket, hujan koin/uang kurang "Sultan".

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

Seluruh perubahan dirancang modular agar **tidak satu pun berkas mendekati batas 1.000 baris**:

| Berkas Target | Baris Saat Ini | Sisa Kuota (< 1.000) | Estimasi Dampak | Status Kepatuhan |
|---|---:|---:|---:|---|
| `apps/renderer/safe-zone.ts` *(BARU — modul murni proyeksi aman & layout budget)* | `0` | `1.000` | `+95` (`~95`) | ✅ Ramping & 100% unit-testable |
| `apps/renderer/style.css` | `105` | `895` | `+45` (`~150`) | ✅ Aman |
| `apps/renderer/hologram.ts` | `253` | `747` | `+55` (`~308`) | ✅ Aman |
| `apps/renderer/camera.ts` | `230` | `770` | `+35` (`~265`) | ✅ Aman |
| `apps/renderer/hud.ts` | `512` | `488` | `+25 / -15` (`~522`) | ✅ Aman |
| `apps/renderer/hype-hud.ts` | `171` | `829` | `+10` (`~181`) | ✅ Aman |
| `apps/renderer/index.ts` | `479` | `521` | `+30 / -10` (`~499`) | ✅ Aman |
| `apps/renderer/gifts3d.ts` | `241` | `759` | `+85 / -25` (`~301`) | ✅ Aman |
| `apps/renderer/gift-weather.ts` | `284` | `716` | `+130` (`~414`) | ✅ Aman |
| `apps/renderer/gift-comedy.ts` | `257` | `743` | `+135` (`~392`) | ✅ Aman |
| `apps/renderer/gift-premium.ts` | `182` | `818` | `+125` (`~307`) | ✅ Aman |
| `tests/gift-safe-zone.test.ts` *(BARU — TDD safe-zone & 13 gift)* | `0` | `1.000` | `+140` (`~140`) | ✅ Aman |

---

## 3. Arsitektur Baru: Peta Zona Vertikal `9:16` & Tata Ulang 13 Gift "Galaxy-Grade"

### 3.1. Peta Zona Vertikal Ketat (`Vertical Safe-Zone Budget`)

```mermaid
flowchart TD
    Z0["Zona 0 (0% - 12.2%)<br/>UI Bawaan TikTok LIVE (Avatar Host, Viewer, Close)<br/>Status: 100% Kosong dari Elemen Game"]
    Z1["Zona 1 (12.2% - 21.2%)<br/>Header Poin V4.1 (.hype-hud) / Papan Gift V3<br/>Diperamping 1.5% agar lega · z-index: 6"]
    Z2["Zona 2 (22.0% - 28.0%)<br/>Satu Slot Tunggal Banner Aksi (.spotlight / .cook-pill / .chef-bubble)<br/>Saat Hologram Gift Aktif: tampilkan ringkas aksi/energi, bukan duplikat nama · z-index: 5"]
    Z3["Zona 3 (29.5% - 39.5%)<br/>ZONA EMAS HOLOGRAM USER 3D (Camera-Locked Unproject)<br/>@Username + Judul Gift SELALU terkunci di y=34.5% di SEMUA 13 Gift & SEMUA Kamera!"]
    Z4["Zona 4 (40.0% - 72.5%)<br/>PANGGUNG UTAMA 3D (Warung, Koki, 4 Meja, Efek Gift 3D & Pelanggan)<br/>Semua .label Pelanggan di-clamp >= 39.5% (atau >= 30% saat tanpa hologram)<br/>+ Guard p.z <= 1 & fade otomatis jika di belakang kamera saat Orbit 360°"]
    Z5["Zona 5 (73.0% - 89.0%)<br/>CTA Rotasi (#call) + Kartu Peringkat Sultan Bakso (.boards)"]
    Z6["Zona 6 (89.5% - 100%)<br/>Zona Aman Chat & Komentar TikTok LIVE"]

    Z0 --> Z1 --> Z2 --> Z3 --> Z4 --> Z5 --> Z6
```

### 3.2. Mekanisme Anti-Tumpuk Hologram & Label Pelanggan (`apps/renderer/safe-zone.ts`)

```mermaid
flowchart LR
    CAM["PerspectiveCamera<br/>(Default / Iso / Close-Up / Track / Orbit 360° / Nebula)"]
    HUD["Status HUD Aktif<br/>(Header Poin + Spotlight + Hologram)"]
    HOLO["projectHologramAnchor(camera, targetTopPct=34.5%)<br/>Unproject NDC(0, +0.31) pada jarak tetap d=14<br/>-> Sprite SELALU mendarat di Zona Emas 30%-39%!"]
    LBL["projectSafeLabel(worldPos, camera, bounds)<br/>1. Cek di depan kamera (ndc.z <= 1) & dalam margin X (6%-94%)<br/>2. Clamp topPct >= safeMinTopPct (30% idle / 39.5% saat hologram aktif)<br/>3. Tolak overlap antar label (vertical stagger ringan <= 2 baris)"]

    CAM --> HOLO
    CAM --> LBL
    HUD --> LBL
```

**Keunggulan Utama Mekanisme Ini**:
1. **100% Kebal Perubahan Kamera**: Baik saat `chili` (zoom ke koki), `corgi` (track rendah), `drone` (orbit 360°), `antigrav` (melayang), maupun `galaxy` (nebula), **Hologram `@Username` + Judul Gift selalu mendarat tepat di Zona Emas (`30%–39%`)**, tepat di bawah banner dan di atas atap warung — **0% kemungkinan tertutup Header Poin!**
2. **Label Pelanggan Bebas Tabrakan**: Ketika pelanggan melayang tinggi saat `antigrav` atau terekam dari sudut belakang saat `drone`, `projectSafeLabel` menahan `.label` agar tidak pernah melewati batas aman Header Poin (`>= 30%`, dan `>= 39.5%` bila berada di tengah saat Hologram aktif) serta menyembunyikan label yang berada di belakang kamera (`ndc.z > 1`).
3. **Eliminasi Duplikasi Teks**:
   - Saat Gift aktif: `hologramSky` menjadi panggung utama **`@Username` + Judul Gift** (neon besar di Zona Emas `34.5%`).
   - `.spotlight` di Zona 2 (`22%–28%`) menjadi **strip info ringkas 1-baris** (mis. `⚡ +450 Energi · 1× Donat Topan · 2 antre`), bukan kartu ganda yang mengulang nama raksasa dan bertabrakan dengan hologram!

### 3.3. Matriks Rombak Total 13 Animasi Gift Menuju Standar "Galaxy-Grade"

| # | Key & Nama Gift | Kamera Baru (Ramah Hologram) | Upgrade Visual 3D & Efek Panggung ("Galaxy-Grade") |
|---|---|---|---|
| **1** | `lightning` ⚡ **Petir** | Sedikit mendongak (`+0.8` lookY) + *impact shake* tajam saat sambaran | **Awan badai gelap 3D berlapis** di langit (`y=4.8–5.6`, bebas HUD), **petir bercabang zig-zag ganda** dengan *glow core* menyambar ke tengah halaman, 95 hujan deras miring, kilatan layar terukur + lampu warung korslet berkedip, koki kaget melompat. |
| **2** | `snow` ❄️ **Salju** | Soft Isometric sinematik (`+0.4` lookY) | **Badai 90 kristal salju 2-ukuran** (butiran besar berputar + kabut salju), **lapisan es berkilau transparan** muncul di atas teras & meja, kabut dingin biru-putih lembut, koki wajah biru menggigil. |
| **3** | `nightparty` 🌙 **Jari Hati** | Dolly Sway sinematik hangat | Langit malam berbintang + **8 lampion gantung warna-warni berayun** di depan kanopi (`y=3.9–4.3`, rapi di bawah hologram!), **36 partikel Hati 3D asli** (*extruded/dual-lobe heart shape*, bukan dodecahedron!), percikan bintang emas naik perlahan. |
| **4** | `tornado` 🌪️ **Donat Topan** | Hero Pull-Back ringan + getaran angin | **Corong angin berlapis tebal** (9 cincin + selubung pusaran semi-transparan + awan debu di lantai), **48 objek berputar tinggi** (donat warna-warni berglasir pink/cokelat, bakso, mangkok ayam jago) di tengah teras (`y=0.6–4.8`), bendera umbul-umbul berkibar kencang. |
| **5** | `chili` 🌶️ **Cabai Mercon** | **Hero Medium Close-Up** (jarak aman agar koki + semburan api + hologram utuh!) | Cabai 3D raksasa menyala di sisi loket + **semburan 45 bola api & asap merah-kuning keluar dari depan mulut koki** + cincin aura panas membara di sekitar loket + koki wajah merah melompat kepedasan! |
| **6** | `giantbakso` 🏀 **Bakso Jumbo** | Front Hero + *impact shake* tepat di momen benturan | **Lingkaran bayangan target berdenyut di lantai** → Bakso raksasa (`r=1.28`, kuah + taburan daun bawang 3D) jatuh dramatis dari `y=5.2` → **gelombang kejut cincin emas (*shockwave ring*) membesar di lantai** + 32 pecahan bakso memantul parabolik! |
| **7** | `antigrav` 🛸 **Anti-Gravitasi** | Soft Isometric sedikit mendongak | **UFO piring terbang berlampu neon keliling** melayang di `y=4.7` (jelas di bawah hologram!) memancarkan **berkas cahaya traktor lebar** ke tengah teras; pelanggan + meja + mangkuk + 8 properti warung (kursi, botol kecap, mangkok) melayang berputar lambat; label pelanggan terklamp rapi! |
| **8** | `corgi` 🐶 **Corgi Pencuri** | Smooth Track sudut sedang (tidak terlalu rendah agar ruang atas tetap lega) | **Corgi diperbesar `1.35×`** dengan animasi lari super gemas + telinga memantul + menggigit bakso jumbo + **jejak kepulan debu lari 3D** di belakang kaki; badge `🐶 MALING BAKSO!` proporsional & tidak bentrok dengan label pelanggan. |
| **9** | `rose` 🌹 **Rose** | **Medium Romantic Sway** (menggantikan close-up sempit yang memotong hologram!) | Buket mawar 3D besar berpendar di loket + **55 kelopak mawar 3D organik** (3 nuansa merah/pink/emas) jatuh melayang lembut + pendar cahaya hangat keemasan di panggung. |
| **10** | `coffee` ☕ **Coffee** | Hero Front energik dengan push-in halus | Gelas kopi raksasa berkilau di atas loket + **cincin energi emas berputar** + **24 garis kecepatan vertikal (*Turbo 2× speed-lines*)** + pusaran uap kopi & biji kopi menari cepat + koki memasak mode Turbo 2×! |
| **11** | `drone` 🎥 **Sutradara 360°** | Orbit 360° penuh mulus + *frustum culling* label belakang kamera | Drone 3D dengan baling-baling berputar cepat + lampu strobo merah-biru + **overlay bingkai Viewfinder kamera minimalis (`● REC 360°` di sudut aman bawah-kiri, bukan di Header Poin!)** + 2 lampu sorot panggung. |
| **12** | `moneygun` 💵 **Money Gun** | **Low-Angle Sultan Hero Sway** (identitas unik, dibedakan dari Orbit Drone!) | **2 meriam koin/uang emas di kiri-kanan depan panggung** menembakkan air mancur **40 lembaran uang hijau melayang + 36 koin emas 3D berkilau memantul di teras** + mahkota emas Sultan besar berputar di atas panggung + 2 lampu sorot emas! |
| **13** | `galaxy` 🌌 **Galaxy** *(BENCHMARK)* | Nebula Cam mendongak (dipertahankan sebagai standar emas!) | Planet bercincin nebula + **cincin aurora kosmik** + 48 bintang berkilau + 95 konfeti warna-warni + 2 lampu sorot panggung + koki salto 360° + hologram di Zona Emas `34.5%`! |

---

## 4. Daftar Rencana Kerja (TODO / Checklist Bertingkat)

### Fase 1 — Persiapan Branch & Pembaruan Spesifikasi (Auto-SRS)
- [ ] Pastikan `main` sinkron dengan `origin/main`, lalu buat branch baru **`refactor/gift-13-layout-dan-animasi`** dari `main`.
- [ ] Perbarui spesifikasi layout safe-zone `9:16` (Zona 0–6), kebijakan *Camera-Locked Hologram*, anti-tabrakan `.label` pelanggan, dan standar visual 13 Gift di `docs/SRS.md`.
- [ ] Commit & push pembaruan SRS (`docs(srs): perbarui spesifikasi safe-zone label dan 13 animasi gift`).

### Fase 2 — TDD Pre-Flight (Tulis Tes Perilaku Dahulu — Red Phase)
- [ ] Buat berkas unit test baru `tests/gift-safe-zone.test.ts` yang menguji secara matematis (mock/pure `THREE.PerspectiveCamera` tanpa perlu browser):
  - [ ] `projectHologramAnchor`: proyeksi layar `hologramSky` **selalu berada di Zona Emas (`topPct` `30%–39%`)** untuk **seluruh 13 preset kamera gift** (termasuk `chili`, `rose`, `corgi`, `drone`, `antigrav`, `galaxy`).
  - [ ] `projectSafeLabel`: label pelanggan di ketinggian ekstrem (`antigrav`) maupun kamera rendah (`corgi`/`chili`) **tidak pernah menembus zona Header Poin** (`topPct >= safeMinTopPct`), dan label di belakang kamera (`ndc.z > 1` saat `drone` orbit 360°) otomatis disembunyikan (`visible: false`).
  - [ ] Anti-duplikasi HUD: saat `giftScene` + `hologramSky` aktif, banner `.spotlight` di Zona 2 menampilkan ringkasan kompak tanpa menimpa hologram.
  - [ ] Verifikasi seluruh 13 gift memiliki efek 3D unik (termasuk *shockwave ring* `giantbakso`, semburan api `chili`, bentuk hati 3D `nightparty`, meriam emas `moneygun`, *viewfinder* `drone`, *speed-lines* `coffee`, awan badai `lightning`).
- [ ] Jalankan `node --test tests/gift-safe-zone.test.ts` dan amati kegagalan (Red Phase) sebelum menulis kode implementasi.

### Fase 3 — Implementasi Arsitektur Safe-Zone & Upgrade 13 Animasi Gift
- [ ] **3A. Safe-Zone & Tata Letak HUD (`style.css`, `safe-zone.ts`, `hologram.ts`, `hud.ts`, `index.ts`)**:
  - [ ] Buat `apps/renderer/safe-zone.ts` dengan `projectHologramAnchor()`, `projectSafeLabel()`, dan konstanta zona vertikal `SAFE_ZONES`.
  - [ ] Peramping `.hype-hud` (`top: 12.2%`, padding kompak → berhenti di `~21%`), naikkan `.spotlight` / `.cook-pill` / `.chef-bubble` ke Zona 2 (`top: 22.0%`, tinggi `6.0%` → berhenti di `28.0%`), dan rapikan hierarki `z-index` (`.hype-hud: 6`, `.spotlight: 5`, `.label: 2`, `.drone-rec-frame: 4`).
  - [ ] Ubah `hologramSky.step(time, view)` di `apps/renderer/hologram.ts` memakai `projectHologramAnchor(view)` agar Hologram `@Username` + Judul Gift selalu terkunci mulus di Zona Emas (`~34.5%`) untuk **semua 13 gift & semua sudut kamera**, lengkap dengan tema aksen spesifik untuk ke-13 gift (bukan cuma 7 seperti sebelumnya!).
  - [ ] Terapkan `projectSafeLabel()` pada loop proyeksi `.label` pelanggan & `.helper-tag` di `apps/renderer/index.ts` & `stage-life.ts` (termasuk sembunyikan otomatis jika `p.z > 1` saat orbit 360° dan *vertical stagger* ringan agar label berdekatan tidak saling menumpuk).
  - [ ] Rampingkan `.spotlight` saat gift aktif di `apps/renderer/hud.ts` agar sinergis dengan `hologramSky` (tidak menduplikasi teks raksasa).
- [ ] **3B. Tuning Kamera 13 Gift (`apps/renderer/camera.ts`)**:
  - [ ] Perbarui preset kamera `chili` & `rose` (Hero Medium Close-Up / Romantic Sway), `corgi` (Smooth Track sudut sedang), `moneygun` (Low-Angle Sultan Hero Sway — unik dari `drone`), `lightning` (sedikit mendongak + *impact shake*), `giantbakso` (*impact shake* sinkron jatuhan), dan pertahankan `galaxy` Nebula Cam sebagai standar emas.
- [ ] **3C. Upgrade Visual Grup A — Cuaca (`apps/renderer/gift-weather.ts`)**:
  - [ ] `lightning`: awan badai 3D + petir bercabang ganda + 95 hujan deras.
  - [ ] `snow`: 90 kristal salju 2-ukuran + lapisan es berkilau di teras.
  - [ ] `nightparty`: 8 lampion gantung di depan kanopi + 36 partikel Hati 3D asli + percikan emas.
  - [ ] `tornado`: corong angin berlapis + debu lantai + 48 objek donat berglasir/bakso/mangkok.
- [ ] **3D. Upgrade Visual Grup B — Komedi (`apps/renderer/gift-comedy.ts`)**:
  - [ ] `chili`: cabai 3D menyala + semburan 45 bola api & asap dari depan koki + cincin aura panas.
  - [ ] `giantbakso`: lingkaran target di lantai + bakso raksasa `r=1.28` + *shockwave ring* emas + 32 pecahan memantul.
  - [ ] `antigrav`: UFO berlampu neon di `y=4.7` + sinar traktor lebar + 8 properti warung melayang.
  - [ ] `corgi`: Corgi `1.35×` lebih gemas + jejak kepulan debu lari + badge proporsional.
- [ ] **3E. Upgrade Visual Grup C — Interaksi & Sultan (`apps/renderer/gifts3d.ts`, `apps/renderer/gift-premium.ts`)**:
  - [ ] `rose`: 55 kelopak mawar 3D organik multi-warna + buket mawar berpendar hangat.
  - [ ] `coffee`: gelas kopi berkilau + cincin energi emas + 24 *speed-lines* Turbo 2×.
  - [ ] `drone`: drone ber-strobo + bingkai Viewfinder minimalis `● REC 360°` di sudut aman bawah-kiri.
  - [ ] `moneygun`: 2 meriam uang/koin di kiri-kanan panggung + 40 uang melayang + 36 koin emas memantul + mahkota Sultan besar.
  - [ ] `galaxy`: pertahankan benchmark + tambah cincin aurora kosmik halus.
  - [ ] Hapus *dead code* `.thanks-banner` tak terpakai di `gifts3d.ts`.

### Fase 4 — Validasi Menyeluruh, Audit Zero-Overlap 13 Gift & Rekaman Video Bukti
- [ ] Pastikan seluruh berkas yang diubah tetap `< 1.000` baris (`0` pelanggaran).
- [ ] Jalankan `npm run check`, `npm run build`, `npm test` (termasuk `tests/gift-safe-zone.test.ts` lulus 100%).
- [ ] Jalankan `npm run e2e` dan `node scripts/check-ui-symmetry.mjs`.
- [ ] Jalankan skrip verifikasi Playwright `9:16` yang memicu **seluruh 13 Gift satu per satu** dengan pelanggan aktif di meja + antrean, lalu:
  - [ ] Verifikasi secara otomatis di DOM (`getBoundingClientRect`): **`0` overlap antara `.hype-hud` (Header Poin) dengan `.label` pelanggan dan `hologramSky` pada seluruh 13 Gift!**
  - [ ] Rekam video evaluasi penuh **`gift13_tata_ulang_galaxy_grade.mp4`** yang menampilkan ke-13 animasi baru secara berurutan + 3 tangkapan layar perbandingan (`chili`, `antigrav`, `moneygun`, `galaxy`) sebagai bukti visual konkret ke pemilik.

### Fase 5 — Commit, Push & Serah Terima
- [ ] Perbarui `docs/STATUS.md` dengan rincian hasil, bukti tes, dan metrik baris.
- [ ] Commit & push seluruh perubahan pada branch `refactor/gift-13-layout-dan-animasi` ke `origin` dan verifikasi SHA (`git rev-parse HEAD === git ls-remote origin ...`).
- [ ] Sajikan video & laporan hasil kepada pemilik untuk review sebelum merge *fast-forward* ke `main`.
