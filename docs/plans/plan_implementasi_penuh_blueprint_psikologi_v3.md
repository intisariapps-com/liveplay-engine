# Plan Detail Penuh: Implementasi 100% Blueprint Psikologi, Visual & Mekanik Animasi — Warung Bakso Nusantara V3

Dokumen ini adalah rencana kerja penuh (1 plan terpadu) untuk menutup **seluruh selisih** antara `blueprint-psikologi-warung-bakso-v3.md` dengan implementasi kode aktual pada branch `refactor/kurangi-overcoding`.

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline*)

- **Branch Aktif & Commit Dasar**: `refactor/kurangi-overcoding` pada commit `47dde8a` (`227/227` unit test lulus, `build`, `e2e`, dan `check-ui-symmetry.mjs` 12/12 lulus).
- **Yang Sudah Selesai Sebelumnya**:
  - Katalog 13 trigger Gift V3 + alias + multi-ID TikTok (`5827`, `5487`, `6267`, `11046`, `5269`, `5655`) di `games/warung-bakso/gifts.ts` dan 13 pola SFX di `apps/renderer/gift-sfx.ts`.
  - Tata letak 9:16 mobile-first: Marquee 2 baris berjalan kiri (`top: 13.8%`), Papan LED 3D (`★ @NAMA · GIFT ★`), `#call` rotasi 6 detik (`bottom: 24.5%`), dan kartu peringkat di bawah `#call` (`bottom: 11.2%`).
  - Fondasi 13 efek 3D (`gift-weather.ts`, `gift-comedy.ts`, `gift-premium.ts`, `gifts3d.ts`), Kamera Hybrid Lapis 1 (*Auto-Director* 13 dtk) & Lapis 2 (*Event-Driven Auto-Cut*), serta Dashboard 3-kolom zero-scroll dengan 1 kolom perintah & pengiriman gift urut `#01 → #13`.
- **Akar Selisih yang Ditemukan pada Audit Aktual**:
  1. **Bar `🔥 FEVER 2×` ("Jam Ramai") belum ada sama sekali** (Efek Zeigarnik: naik `+6%` per `BAKSO`, naik per gift, penuh `100%` saat `Galaxy`, aktif 15 dtk memberi bonus poin `2×`, uap keemasan & lampu sorot).
  2. **Durasi gift spesial seragam `3,5 dtk`** (`2000 + 500*count`), sehingga `Anti-Gravitasi` (6 dtk), `Sutradara 360°` (8 dtk), `Coffee Turbo` (5 dtk), `Money Gun` (6 dtk), dan `Galaxy` (7 dtk) berakhir terlalu singkat.
  3. **Poin Gift (`+2..+150`) & Label `👑 Sultan Bakso`** belum masuk ke leaderboard `scores`, dan **Mahkota Emas 3D** belum terpasang di atas kepala avatar pelanggan peringkat #1.
  4. **Dramatisasi 3D & Reaksi Koki beberapa gift masih parsial**:
     - `snow`: 60 salju (target 80) & wajah koki belum kebiruan.
     - `nightparty`: kamera belum *Dolly Sway* khusus.
     - `tornado`: 22 torus (target 42 objek gabungan bakso + mangkok + donat + bendera berkibar).
     - `chili`: wajah koki belum merah menyala + mulut terbuka menyembur api, kamera belum *true close-up*.
     - `giantbakso`: 12 pecahan (target 26 bakso kecil).
     - `antigrav`: hanya 4 prop silinder terpisah — **4 meja asli dan seluruh pelanggan 3D belum ikut melayang**.
     - `corgi`: badge `🐶 MALING BAKSO!` belum menempel sebagai `THREE.Sprite` berkedip di atas Corgi 3D.
     - `coffee`: **Mode Turbo 2×** belum mempercepat laju masak & uap dandang 2× selama 5 dtk.
     - `drone` & `moneygun`: kamera orbit belum 360° penuh, belum ada **2 lampu sorot volumetrik**, dan `moneygun` belum ada koin emas 3D.
     - `galaxy`: koki belum **lompat salto 360°**, konfeti masih 36 (target 95), dan belum ada **Hologram Username Raksasa Berkedip di langit 3D**.
  5. **Username Berkedip Neon 2-Fase & Sakelar `🎬 Auto-Cam ON/OFF`**: label pelanggan belum punya kedip neon 2-fase, dan belum ada sakelar `Auto-Cam ON/OFF` di dashboard untuk mengunci kamera operator.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

Untuk menjaga seluruh berkas ramping dan jauh di bawah batas mutlak 1.000 baris, komponen 3D baru (*Hologram Langit `THREE.Sprite`*, *2 Lampu Sorot Volumetrik*, *Badge Sprite Corgi*, dan *Mahkota Emas 3D*) diekstrak ke modul baru **`apps/renderer/hologram.ts`**.

| Berkas Target | Baris Saat Ini | Sisa Kuota | Estimasi Dampak | Proyeksi Akhir | Status |
|---|---:|---:|---:|---:|---|
| `packages/client/index.ts` | 74 | 926 | +12 | ~86 | Aman |
| `games/warung-bakso/gifts.ts` | 76 | 924 | +28 | ~104 | Aman |
| `games/warung-bakso/preset.ts` | 46 | 954 | +10 | ~56 | Aman |
| `games/warung-bakso/play.ts` | 482 | 518 | +75 | ~557 | Aman |
| `apps/renderer/hologram.ts` *(BARU)* | 0 | 1000 | +220 | ~220 | Aman (Modular) |
| `apps/renderer/camera.ts` | 195 | 805 | +48 | ~243 | Aman |
| `apps/renderer/chef.ts` | 258 | 742 | +65 | ~323 | Aman |
| `apps/renderer/gift-weather.ts` | 184 | 816 | +75 | ~259 | Aman |
| `apps/renderer/gift-comedy.ts` | 231 | 769 | +55 | ~286 | Aman |
| `apps/renderer/gift-premium.ts` | 148 | 852 | +50 | ~198 | Aman |
| `apps/renderer/gifts3d.ts` | 219 | 781 | +20 | ~239 | Aman |
| `apps/renderer/tables.ts` | 42 | 958 | +25 | ~67 | Aman |
| `apps/renderer/hud.ts` | 430 | 570 | +45 | ~475 | Aman |
| `apps/renderer/index.ts` | 440 | 560 | +65 | ~505 | Aman |
| `apps/renderer/style.css` | 68 | 932 | +22 | ~90 | Aman |
| `apps/dashboard/settings.tsx` | 293 | 707 | +25 | ~318 | Aman |
| `packaging/stage.ts` | 25 | 975 | +1 | ~26 | Aman |

---

## 3. Arsitektur & Diagram Alur Sistem V3 Penuh

```mermaid
flowchart TD
    subgraph Server["Server Authoritative (games/warung-bakso)"]
        G["gifts.ts\n13 Gift: coins, points (+2..+150),\ndurationMs (3.5s..8s), feverGain"]
        P["play.ts\n- Fever 2x (0..100%, 15s aktif)\n- Coffee Turbo 2x (5s)\n- Skor Sultan Bakso (x2 saat Fever)\n- autoCam & giftPoints config"]
        G --> P
    end

    subgraph Snapshot["Snapshot Kontrak (packages/client)"]
        S["state.fever {pct, active, remainingSec}\nstate.effects.turbo\nstate.giftScene {eventId, key, kind, username}\nstate.scores (👑 Sultan Bakso)\nstate.autoCam"]
    end

    P --> S

    subgraph Renderer["Renderer 3D 9:16 (apps/renderer)"]
        CAM["camera.ts\nL1 Auto-Director 13s (bisa dikunci autoCam)\nL2 Event Cut: CloseUp Chili/Rose, Dolly Night,\nSoftIso Snow/AntiGrav, LowTrack Corgi,\nOrbit 360 Drone/MoneyGun, TiltUp Galaxy"]
        CHEF["chef.ts\n- Wajah biru + gigil (Snow)\n- Wajah merah + sembur api (Chili)\n- Turbo aduk 2x (Coffee)\n- Salto 360 penuh (Galaxy)"]
        FX["gift-weather / gift-comedy / gift-premium / gifts3d\n- 85 hujan + kedip lampu (Petir)\n- 80 salju (Snow) | 42 objek + bendera (Topan)\n- 26 pecahan (GiantBakso) | 95 konfeti (Galaxy)\n- Koin emas + uang (MoneyGun)"]
        HOLO["hologram.ts (BARU)\n- THREE.Sprite Hologram Langit 2-Fase\n- 2 Lampu Sorot Volumetrik\n- Sprite MALING BAKSO! di atas Corgi\n- Mahkota Emas 3D untuk #1 Sultan"]
        STAGE["index.ts + tables.ts\n- Anti-Grav mengangkat 4 meja & pelanggan asli\n- Uap dandang emas saat FEVER 2x\n- Mahkota 3D nempel di avatar #1"]
        HUD["hud.ts + style.css\n- Bar 🔥 FEVER 2x (tipis di bawah marquee)\n- Kartu 👑 Sultan Bakso (di bawah #call)\n- Label username kedip neon 2-fase"]
    end

    subgraph Dashboard["Dashboard Operator (apps/dashboard)"]
        SET["settings.tsx\n- Sakelar 🎬 Auto-Cam ON/OFF\n- Sakelar Poin Gift (👑 Sultan Bakso)"]
    end

    S --> CAM & CHEF & FX & HOLO & STAGE & HUD
    SET -->|POST /api/live| P
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1 — Pembaruan Spesifikasi (Auto-SRS & Auto-Commit)
- [ ] Perbarui `docs/SRS.md` dan `docs/UI-UX.md` untuk mendokumentasikan:
  - Mekanik **Bar `🔥 FEVER 2×`** (`+6%` per `BAKSO`, gain per tier gift, `100%` saat `Galaxy`, durasi 15 dtk pengali poin `2×`, uap keemasan & lampu sorot).
  - Tabel durasi khusus gift (`antigrav` 6 dtk, `drone` 8 dtk, `galaxy` 7 dtk, `moneygun` 6 dtk, `corgi` 5,5 dtk, `coffee` 5 dtk Turbo 2×) dan opsi poin gift `👑 Sultan Bakso` (`+2` s/d `+150`).
  - Kontrak `hologram.ts` (Hologram langit `THREE.Sprite`, 2 lampu sorot volumetrik, badge sprite Corgi, mahkota emas 3D #1) dan sakelar `autoCam`.
- [ ] Auto-commit pembaruan SRS ke branch `refactor/kurangi-overcoding` (`docs(srs): perbarui spesifikasi implementasi penuh blueprint psikologi v3`).

### Fase 2 — TDD Pre-Flight (Tulis Tes Gagal / Red Terlebih Dahulu)
- [ ] Tambah tes di `tests/fever-and-v3-rules.test.ts` (BARU):
  - `BAKSO` menaikkan `fever.pct` `+6%`, `Galaxy` langsung memicu `fever.active === true` selama `15` detik, dan selama `FEVER 2×` setiap porsi/gift memberi poin `2×`.
  - `fever` membeku saat `paused` dan kembali `0%` saat `reset`.
  - Durasi gift mematuhi minimum blueprint (`antigrav >= 6000ms`, `drone >= 8000ms`, `galaxy >= 7000ms`, `coffee >= 5000ms` dengan `effects.turbo > 0` mempercepat kerja koki `2×`).
  - `giftPoints: true` menambah poin sesuai tabel blueprint (`+2..+150`), dan `giftPoints: false` mempertahankan mode skor porsi murni (kompatibilitas mundur).
  - `autoCam: false` tersinkronisasi melalui `POST /api/live` dan menghentikan rotasi *Auto-Director* 13 detik di `camera.ts`.
- [ ] Perluas `tests/camera.test.ts` & `tests/hud.test.ts`:
  - `camera.ts`: verifikasi *Dolly Sway* untuk `nightparty`, *True Close-Up* untuk `chili`/`rose`, *Orbit 360°* untuk `drone`/`moneygun`, dan penguncian *Auto-Director* saat `autoCam === false`.
  - `hud.ts`: verifikasi render bar `.fever-bar` (`pct`, state `is-fever` 2×) dan judul kartu `👑 Sultan Bakso`.
- [ ] Jalankan `node --test tests/fever-and-v3-rules.test.ts tests/camera.test.ts tests/hud.test.ts` untuk membuktikan **TDD Red**.

### Fase 3 — Implementasi Kode (4 Sub-Tahap Terstruktur)

#### Sub-Tahap 3A: Server, Kontrak & Aturan Mekanik (`gifts.ts`, `preset.ts`, `play.ts`, `packages/client/index.ts`)
- [ ] Tambah properti `points`, `durationMs`, dan `feverGain` pada setiap entri `V3_GIFTS` di `games/warung-bakso/gifts.ts` + helper `giftPointsFor()`, `giftDurationMs()`, `giftFeverGain()`.
- [ ] Tambah `autoCam: boolean` (default `true`) dan `giftPoints: boolean` (default `true`) di `games/warung-bakso/preset.ts` dan perluas tipe snapshot `State` di `packages/client/index.ts` (`fever`, `effects.turbo`, `autoCam`, `giftPoints`, `giftScene.username`).
- [ ] Implementasikan di `games/warung-bakso/play.ts`:
  - State & timer **Fever 2×** (0–100%, aktif 15 dtk, membeku saat pause, reset ke 0).
  - Pengali poin **`2×`** saat `feverActive` untuk pesanan `BAKSO` selesai & poin gift (jika `giftPoints` aktif).
  - **Coffee Turbo 2×**: `effects.turbo = Math.max(effects.turbo, 5000)` dan percepatan laju `step` memasak koki (`2×`) selama `effects.turbo > 0`.
  - Gunakan `giftDurationMs(mapped.key, e.data.count)` untuk durasi spesifik tiap gift (`drone` 8 dtk, `antigrav` 6 dtk, `galaxy` 7 dtk, dst.).
- [ ] Selaraskan `tests/v3-gift-integration.test.ts` (uji eksplisit dengan `giftPoints: false` untuk skenario non-skor & verifikasi `giftPoints: true` di `fever-and-v3-rules.test.ts`).

#### Sub-Tahap 3B: Upgrade Visual 3D Cuaca, Komedi, Anti-Grav Nyata & Reaksi Koki
- [ ] **`apps/renderer/gift-weather.ts`**:
  - `lightning`: tambah 85 garis hujan badai deras + efek kedipan intensitas lampu warung.
  - `snow`: naikkan kristal salju 3D menjadi **80 partikel**.
  - `nightparty`: lampion berpendar warna-warni bergantian + kunang-kunang & hati 3D.
  - `tornado`: tingkatkan ke **42 objek 3D** (campuran bola bakso, mangkok ayam jago, dan donat glaze) + bendera hias berkibar liar.
- [ ] **`apps/renderer/gift-comedy.ts`**:
  - `giantbakso`: naikkan pecahan menjadi **26 bakso kecil** memantul bebas di teras.
  - `corgi`: pasang `THREE.Sprite` berkedip **`🐶 MALING BAKSO!`** tepat di atas tubuh Corgi 3D.
  - `chili`: tambah partikel asap & semburan api pedas dari area mulut koki + dandang.
- [ ] **`apps/renderer/chef.ts`**:
  - `snow`: ubah tint warna wajah/kepala koki menjadi **kebiruan** saat menggigil, pulih otomatis saat selesai.
  - `chili`: ubah warna wajah koki menjadi **merah menyala** + animasi mulut terbuka lebar saat kepedasan.
  - `coffee`: kecepatan mengaduk & gerak koki **2× (Turbo)** saat `turboActive`.
  - `galaxy`: ubah animasi dari sekadar putar `yaw` menjadi **lompat salto 360° penuh** (`rotation.x = Math.PI * 2 * flipProgress` di udara).
- [ ] **`apps/renderer/tables.ts` & `apps/renderer/index.ts`**:
  - `antigrav`: saat `giftKey === 'antigrav'`, **4 meja/bangku asli** (`tables.ts`) dan **seluruh avatar pelanggan 3D** (`index.ts`) ikut melayang perlahan dan berotasi lembut di udara, lalu turun mulus ke posisi semula saat selesai/reset.
  - `fever.active`: ubah warna uap dandang bakso menjadi **keemasan** (`0xfde047`) dan naikkan laju uap saat `coffee` turbo atau `FEVER 2×`.

#### Sub-Tahap 3C: Hologram Langit 3D, Lampu Sorot Volumetrik, Mahkota 3D & Kamera Hybrid Penuh
- [ ] Buat **`apps/renderer/hologram.ts`** (BARU) & daftarkan ke **`packaging/stage.ts`** (jika diperlukan oleh bundler):
  - `createHologramSky(scene)`: `THREE.Sprite` 2-fase tekstur neon berkedip di langit atas untuk setiap gift aktif (`🌹 @NAMA`, `🎥 SUTRADARA 360°: @NAMA`, dan versi raksasa untuk `🌌 GALAXY @NAMA`) — selalu menghadap kamera meski orbit 360°.
  - `createStageSpotlights(scene)`: **2 lampu sorot panggung volumetrik** menyapu warung (menyala saat `drone`, `moneygun`, `galaxy`, dan `FEVER 2×`).
  - `createFloatingBadgeSprite(text)`: sprite berkedip untuk `🐶 MALING BAKSO!` pada Corgi.
  - `createCrownMesh()`: mahkota emas 3D yang ditempel pada avatar pelanggan peringkat #1 (`scores[0]`) di `index.ts`.
- [ ] **`apps/renderer/gift-premium.ts` & `apps/renderer/gifts3d.ts`**:
  - `moneygun`: tambah **koin emas 3D** memantul di lantai melengkapi lembaran uang hijau.
  - `galaxy`: naikkan konfeti warna-warni menjadi **95 keping** di `gifts3d.ts` / `gift-premium.ts`.
- [ ] **`apps/renderer/camera.ts`**:
  - `chili` & `rose`: *True Close-Up* ke wajah koki.
  - `nightparty`: *Dolly Sway* sinematik lembut.
  - `drone` & `moneygun`: **Orbit Drone 360° penuh** (`angle = eventClock * (Math.PI * 2 / 8)` pada radius aman).
  - Terima parameter `autoCam: boolean` di `step()` agar saat `autoCam === false` dan tidak ada event/manual override, kamera terkunci tenang di *Front Hero*.

#### Sub-Tahap 3D: HUD Bar `🔥 FEVER 2×`, Username Kedip Neon & Sakelar Dashboard
- [ ] **`apps/renderer/hud.ts` & `apps/renderer/style.css`**:
  - Tambah **Bar `🔥 FEVER 2×`** ramping di bawah marquee (atau tepat di atas papan warung tanpa menutupi `WARUNG BAKSO NUSANTARA`) dengan label progres `🔥 FEVER 48%` dan state menyala **`🔥 FEVER 2× AKTIF · 12d`** saat penuh.
  - Perbarui judul kartu peringkat di bawah `#call` menjadi **`👑 Sultan Bakso`**.
  - Tambah animasi CSS **kedip neon 2-fase** halus pada `.label` (teal untuk `BAKSO`, emas untuk `.label.vip`).
- [ ] **`apps/dashboard/settings.tsx`**:
  - Tambah sakelar **`🎬 Auto-Cam`** (`autoCam`) dan **`👑 Poin Gift (Sultan Bakso)`** (`giftPoints`) pada pengaturan aturan live, tersimpan ke SQLite preset dan langsung mengirim `POST /api/live` tanpa mereset sesi.

### Fase 4 — Validasi Menyeluruh, Pengujian & Bukti Visual 1080p
- [ ] Jalankan seluruh pipeline validasi:
  - `npm run check` (`tsc --noEmit`)
  - `npm test` (seluruh unit test termasuk `tests/fever-and-v3-rules.test.ts` lulus 100%)
  - `npm run build`
  - `npm run e2e` (`scripts/browser.mjs`)
  - `node scripts/check-ui-symmetry.mjs` (`270px` & `1080px`, `overflow: false`, semua posisi aman 9:16)
- [ ] Audit visual 1080p melalui screenshot & rekaman Playwright untuk memverifikasi secara nyata:
  1. **Bar `🔥 FEVER 2×`** aktif + uap keemasan + 2 lampu sorot volumetrik.
  2. **Anti-Gravitasi** mengangkat 4 meja & pelanggan asli.
  3. **Cabai Mercon** (*close-up* wajah koki merah + api) & **Corgi** (badge `MALING BAKSO!` menempel di atas Corgi).
  4. **Galaxy** (koki salto 360°, 95 konfeti, Hologram Username raksasa di langit, Fever 100%).
  5. **Mahkota Emas 3D** di atas avatar peringkat #1 (`👑 Sultan Bakso`) & sakelar `Auto-Cam ON/OFF` di dashboard.

### Fase 5 — Dokumentasi Status, Commit & Push Terverifikasi
- [ ] Perbarui `docs/STATUS.md` dengan seluruh ringkasan, ID kebutuhan, hasil tes, bukti visual, dan satu langkah berikutnya.
- [ ] Periksa `git diff` & kepatuhan batas `< 1.000` baris per berkas, pastikan tidak ada file `recordings/` atau `logs/` yang ikut ter-stage.
- [ ] Commit dan push ke `origin/refactor/kurangi-overcoding`, lalu verifikasi `git rev-parse HEAD` identik dengan `git ls-remote origin refactor/kurangi-overcoding`.
