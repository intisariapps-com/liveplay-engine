# Plan Detail: Dashboard Permanen Multi-Game, Katalog Gift Psikologi Saweran & Penulisan Ulang `STATUS.md`

> **Branch Kerja:** `dev` (bercabang dari `origin/main` @ `e2aefb3`)  
> **Dokumen Referensi Koin:** `C:\Users\ripal\Downloads\daftar-gift-tiktok-koin.md`  
> **Status:** Menunggu Review & Persetujuan Pemilik (*Pre-Execution*)

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline*)

### Apa yang Sudah Diselesaikan Sebelumnya
- Seluruh branch lama telah digabungkan aman ke `origin/main` (`e2aefb3`) dan dibersihkan; branch kerja baru `dev` telah dibuat langsung dari `origin/main`.
- Engine saat ini mendukung 2 game aktif (`warung-bakso` dan `panjat-pinang`) lewat `games/registry.ts`, lengkap dengan:
  - HTTPS Lokal `mkcert` (`S20`) dan pilihan sumber `local-https`/`tunnel` pada Jadwal Siklus LIVE (`S20.1`).
  - TTS Multi-Provider (`S21`: Azure AI Speech, Neural Edge, Browser).
  - Mode HUD Aman FYP untuk Panjat Pinang (`[PP-SAFE-FYP]`).
  - Nama & warna NPC acak untuk Warung Bakso (`[WB-NPC-RANDOM]`).

### Temuan Akar Masalah (*Root Cause Analysis*) dari Audit Kode Saat Ini
1. **Dashboard Masih Terikat Hardcode ke `warung-bakso`:**
   - `apps/dashboard/index.tsx` (**964 baris**, nyaris menembus batas 1.000 baris) membatasi **Kontrol TikTok LIVE & Siklus LIVE** (`workspaceKind === 'warung-bakso'`), kontrol kamera pratinjau, serta *branching* `updateSessionControl` / `switchTtsEngine` hanya untuk dua game statis.
   - `apps/dashboard/games/registry-meta.ts` hanya mengenal `'warung-bakso' | 'panjat-pinang' | 'empty'`. Game baru di masa depan otomatis masuk ke `EmptyGameWorkspace` dan tidak bisa dioperasikan dari Dashboard.
   - `apps/dashboard/settings.tsx` dan `apps/dashboard/simulator.ts` masih mengimpor serta mengecek `activeGameId === 'warung-bakso'` dan `V3_GIFTS` secara langsung.
2. **Logika Daftar Menu Gift Terfragmentasi & Tidak Selaras Katalog Koin TikTok:**
   - Warung Bakso mempertahankan dua sistem bentrok (`V3_GIFTS` 13 item vs `V4_COIN_TIERS` + `V4_SIGNATURE_BYPASS` + `giftMode`), sementara Panjat Pinang menduplikasi sistem terpisah (`PANJAT_GIFTS` 14 item vs `PANJAT_V2_TIERS` + `PANJAT_SIGNATURE_BYPASS`).
   - Banyak gift populer Indonesia & Sultan dari `daftar-gift-tiktok-koin.md` (*Nasi Uduk*, *Es Teh*, *Lollipop*, *Nasi Tumpeng*, *Sunset in Bali*, *Kembang Api*, *Paus Menyelam*, *Sepeda Motor*, *Jet Pribadi*, *Bundaran HI*, *Singa*, *TikTok Universe*) tidak terpetakan sehingga jatuh ke fallback `'unknown'` bernilai `1 koin`.
   - Menu HUD 13–14 kartu sekaligus memicu *choice overload* (*Hick's Law*) pada layar vertikal 9:16.
3. **`docs/STATUS.md` Membengkak & Memuat Klaim Usang:**
   - `docs/STATUS.md` saat ini **1.461 baris** (berisi catatan kronologis panjang, fitur yang sudah di-revert/berubah, serta status *pre-existing* 2 tes gagal & 4 error TypeScript).
4. **Hutang Teknis *Pre-Existing* di `dev`/`main` yang Ikut Dibereskan:**
   - 2 unit test gagal: `tests/packaging.test.ts` (`apps/server/local-https.ts` belum terdaftar di `packaging/stage.ts`) & `tests/cta-regression.test.ts` (`'follow' !== 'free'`).
   - 4 error `tsc --noEmit`: `State.challenge` di `apps/renderer/hud.ts` / `tests/hud.test.ts`, serta tipe `undefined` di `tests/dialogue-v6.test.ts`.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (<1000) | Strategi & Estimasi Dampak | Status Kepatuhan |
| :--- | :---: | :---: | :--- | :---: |
| `apps/dashboard/index.tsx` | **964** | **36** ⚠️ | **WAJIB MODULARISASI:** Ekstrak `LiveStudioPanel` + `LiveCycleModal` ke `apps/dashboard/components/` → turun ke **~480 baris** | ✅ Aman (<600) |
| `apps/dashboard/components/live-studio-panel.tsx` | *Baru (0)* | 1.000 | Modul permanen Kontrol TikTok LIVE + Status Stream Deck untuk semua `gameId` (**~180 baris**) | ✅ Aman |
| `apps/dashboard/components/live-cycle-modal.tsx` | *Baru (0)* | 1.000 | Modul permanen Jadwal Siklus LIVE (`local-https` / `tunnel`) untuk semua `gameId` (**~170 baris**) | ✅ Aman |
| `apps/dashboard/games/generic-workspace.tsx` | *Baru (0)* | 1.000 | Workspace permanen otomatis untuk semua `gameId` mendatang (**~190 baris**) | ✅ Aman |
| `apps/dashboard/games/registry-meta.ts` | 52 | 948 | Hapus *hardcode* 2 game; baca metadata dinamis dari `operator.games` (**~75 baris**) | ✅ Aman |
| `apps/dashboard/settings.tsx` | 421 | 579 | Hapus *branching* `activeGameId === 'warung-bakso'`, gunakan schema capability (**~380 baris**) | ✅ Aman |
| `apps/dashboard/simulator.ts` | 121 | 879 | Pindahkan sumber gift dari `warung-bakso/gifts.ts` ke `packages/game-sdk/gift-catalog.ts` (**~110 baris**) | ✅ Aman |
| `packages/game-sdk/gift-catalog.ts` | *Baru (0)* | 1.000 | **Single Source of Truth** katalog koin TikTok (5 kategori / 6 tier psikologi + resolver alias ID/EN) (**~260 baris**) | ✅ Aman |
| `packages/game-sdk/index.ts` | 76 | 924 | Tambah kontrak `GameDashboardCapabilities`, `GiftTierId`, `UnifiedGiftMenuItem` (**~135 baris**) | ✅ Aman |
| `games/registry.ts` | 196 | 804 | Tambah deklarasi `capabilities` permanen pada `RegisteredGame` & `GameSummary` (**~240 baris**) | ✅ Aman |
| `games/warung-bakso/gifts.ts` | 126 | 874 | Hapus `V3_GIFTS`/`V4_COIN_TIERS`/`V4_SIGNATURE_BYPASS`; ganti adapter tipis ke `gift-catalog.ts` (**~110 baris**) | ✅ Aman |
| `games/warung-bakso/play.ts` | **980** | **20** ⚠️ | **WAJIB RAMPINGKAN:** Hapus percabangan `v3-legacy` vs `v4-hype` & ekstrak helper gift → turun ke **~840 baris** | ✅ Aman (<850) |
| `games/panjat-pinang/gifts.ts` | 108 | 892 | Hapus `PANJAT_GIFTS`/`PANJAT_V2_TIERS`/`PANJAT_SIGNATURE_BYPASS`; ganti adapter tipis ke `gift-catalog.ts` (**~115 baris**) | ✅ Aman |
| `games/panjat-pinang/play.ts` | **851** | **149** ⚠️ | Hapus percabangan `v1-legacy` vs `v2-hype`, gunakan Unified Gift Ladder → turun ke **~790 baris** | ✅ Aman (<850) |
| `apps/renderer/hud.ts` | 558 | 442 | Ganti papan 13 gift lama dengan **Compact Psychology Gift Menu** (6–8 slot bersih) (**~510 baris**) | ✅ Aman |
| `apps/renderer-panjat/hud.ts` | 346 | 654 | Selaraskan papan gift ke **Compact Psychology Gift Menu** FYP-Safe (**~310 baris**) | ✅ Aman |
| `apps/server/index.ts` | **972** | **28** ⚠️ | Ekstrak helper/route jika perlu; pastikan `live-cycle` & `live-studio` tidak membatasi `warung-bakso` (**~920 baris** atau ekstrak ke `live-routes.ts`) | ✅ Aman |
| `docs/STATUS.md` | **1.461** | -461 ❌ | **TULIS ULANG TOTAL:** Hanya fitur teruji + bukti tes + batas UAT nyata (**~140–180 baris**) | ✅ Ramping |

---

## 3. Arsitektur & Desain Psikologi Hiburan + Saweran

### A. Arsitektur Dashboard Permanen Multi-Game

```mermaid
flowchart TD
    REG["games/registry.ts<br/>(warung-bakso, panjat-pinang, gameId mendatang)"] -->|GameSummary + Capabilities| SRV["apps/server/index.ts<br/>(/api/operator, /api/live-studio, /api/live-cycle)"]
    GIFT["packages/game-sdk/gift-catalog.ts<br/>(Single Source of Truth: daftar-gift-tiktok-koin.md)"] --> REG
    GIFT --> SIM["apps/dashboard/simulator.ts"]
    SRV --> SHELL["Dashboard Shell Permanen<br/>(apps/dashboard/index.tsx)"]
    SHELL --> COMMON["Panel Permanen Global:<br/>• Session Control & Timer<br/>• LiveStudioPanel & LiveCycleModal<br/>• Coin Strip & Tunnel / HTTPS Lokal<br/>• TikFinity Diagnostics & TTS Setup"]
    SHELL --> ROUTER{"Workspace Resolver<br/>(Berdasarkan gameId & Capabilities)"}
    ROUTER -->|Custom UI terdaftar| CUSTOM["Workspace Khusus<br/>(WarungBakso / PanjatPinang)"]
    ROUTER -->|Game baru / belum ada UI khusus| GENERIC["GenericGameWorkspace<br/>(Otomatis mendukung Simulator,<br/>Gift Ladder, Live Rules, TTS & Audio)"]
```

**Prinsip Dashboard Permanen:**
1. **Kontrol Siaran Tidak Pernah Milik Satu Game:** `Kontrol TikTok LIVE`, `Siklus LIVE Terjadwal (HTTPS Lokal / Tunnel)`, `Durasi Sesi`, `Coin Strip`, `Tunnel & Subdomain`, `TikFinity Diagnostics`, dan `TTS Multi-Provider` aktif otomatis untuk **seluruh `gameId`** (termasuk `panjat-pinang` dan game baru di masa depan).
2. **Zero-Boilerplate untuk Game Baru:** Saat pengembang mendaftarkan `gameId` baru di `games/registry.ts`, Dashboard otomatis menampilkannya di sidebar, mengaktifkan pratinjau 9:16 (`/game?g=<gameId>`), membuka `GenericGameWorkspace` dengan tombol simulasi chat/like/follow/share/join + panel uji katalog gift 6-tier, tanpa perlu mengedit `apps/dashboard/index.tsx`.
3. **Pengaturan Adaptif Berbasis Schema:** `CoreSettingsPanel` & `LiveRulesPanel` membaca daftar field dari `capabilities` game aktif, menghapus seluruh pengecekan `if (activeGameId === 'warung-bakso')`.

---

### B. Arsitektur Katalog Gift Universal & Psikologi Hiburan + Saweran

Seluruh logika daftar gift lama (`V3_GIFTS`, `V4_COIN_TIERS`, `V4_SIGNATURE_BYPASS`, `PANJAT_GIFTS`, `PANJAT_V2_TIERS`, `PANJAT_SIGNATURE_BYPASS`, serta dual-mode `v3-legacy`/`v4-hype` dan `v1-legacy`/`v2-hype`) **dihapus total** dan diganti oleh **Unified 6-Tier Psychology Gift Engine** berbasis `daftar-gift-tiktok-koin.md`.

```mermaid
flowchart LR
    RAW["Event GIFT<br/>(TikFinity / Simulator)"] --> RESOLVE["resolveTikTokGift(giftId, giftName, coins)<br/>Kamus Lengkap daftar-gift-tiktok-koin.md"]
    RESOLVE --> TIER{"Klasifikasi 6 Tier Psikologi<br/>Berdasarkan Nilai Koin Aktual"}
    TIER -->|1 koin| T1["T1 · Pemicu Impuls<br/>(Foot-in-the-Door)"]
    TIER -->|2–29 koin| T2["T2 · Pemecah Suasana<br/>(Playful Nudge)"]
    TIER -->|30–99 koin| T3["T3 · Raja Chaos<br/>(Comedy Escalator)"]
    TIER -->|100–499 koin| T4["T4 · Panggung Ego<br/>(Spotlight & Status)"]
    TIER -->|500–9.999 koin| T5["T5 · Ledakan Besar<br/>(Showstopper)"]
    TIER -->|10.000–44.999 koin| T6["T6 · Legenda Sultan<br/>(Mythic Climax)"]
    T1 & T2 & T3 & T4 & T5 & T6 --> MAP["Game Effect Adapter<br/>(Warung Bakso / Panjat Pinang / Game Baru)"]
    MAP --> FX["Efek 3D + Kamera + SFX/TTS + Poin Sultan + Anti-Spam Queue"]
```

#### Desain 6 Tier Psikologi Hiburan & Saweran (Dipetakan dari `daftar-gift-tiktok-koin.md`)

| Tier | Rentang Koin | Landasan Psikologi Saweran | Gift Ikonik Kurasi di Menu & Simulator | Contoh Efek Warung Bakso | Contoh Efek Panjat Pinang |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **T1 · Impuls Mikro** | **1 koin** (~Rp240) | ***Foot-in-the-Door* & *Social Proof*:** Hambatan finansial mendekati nol agar penonton berani "pecah telur" pertama kali dan memicu efek domino penonton lain. | 🌹 **Mawar (Rose)**, ☕ **Kopi**, 🌶️ **Cabai**, 🍦 **Es Krim** *(+ seluruh gift 1 koin: TikTok, GG, Nasi Uduk, Es Teh, Petir, Kaki Kucing, dll.)* | Hujan Mawar / Turbo Kopi / Koki Pedas / Salju (3,5d) | Antre Reguler +0,8m / Jamu / Pedas -0,9m / Beku -1,0m |
| **T2 · Pemecah Suasana** | **2 – 29 koin** (~Rp500–Rp5rb) | ***Playful Differentiation*:** Penonton yang ingin tampil sedikit beda dari kerumunan 1 koin dengan harga sangat terjangkau. | 🫰 **Jari Hati** (5), 🍭 **Lollipop** (10), 🧴 **Parfum** (20) *(+ Thumbs Up, Panda, Rosa, Bedug, dll.)* | Malam Lampion / Bakso Jumbo / Efek Komedi Ringan (4,5d) | Kapur -18% Oli / Boost +1,5m / Tiket VIP #1 +3m |
| **T3 · Raja Chaos** | **30 – 99 koin** (~Rp7,5rb–Rp25rb) | ***Comedy Escalator* (*Sweet Spot* Saweran RI):** Nilai paling sering disawer untuk "ngerjain" karakter/host dan membuat chat meledak tertawa. | 🍩 **Donat** (30), 🧢 **Topi** (99) *(+ Cermin, Origami, Mahkota)* | Topan Bakso / Anti-Gravitasi Melayang + TTS Heboh (5–6d) | Banjir Oli +30% / Angin Topan -3,5m + Komedi Jatuh |
| **T4 · Panggung Ego** | **100 – 499 koin** (~Rp25rb–Rp125rb) | ***Status Signaling* & *Director Control*:** Pengirim mengambil alih sorotan panggung, kamera, atau maskot ikonik; namanya disebut jelas oleh Koki/MC. | 🎉 **Konfeti** (100), 🕶️ **Kacamata** (199), 🐶 **Corgi** (299), 🍛 **Nasi Tumpeng** (300) *(+ Ciuman, Kupu-Kupu, Api Unggun, Sunset in Bali)* | Pesta Konfeti / Sutradara 360° / Corgi Maling Bakso / Tumpeng Sultan (6–8d) | Pesta 2× Poin / Kamera 360° / Corgi Tabrak -4,8m / Tumpeng Boost |
| **T5 · Ledakan Besar** | **500 – 9.999 koin** (~Rp125rb–Rp2,5jt) | ***Showstopper* & *Crown Coup*:** Mengubah seluruh suasana 3D, memicu *Fever* 2× penuh, dan membuka peluang kudeta takhta Sultan #1 secara dramatis. | 💵 **Senjata Uang** (500), 🌌 **Galaxy** (1.000), 🎆 **Kembang Api** (1.088), 🐋 **Paus Menyelam** (2.150), 🏍️ **Sepeda Motor** (2.988), ✈️ **Jet Pribadi** (4.888) | Hujan Emas / Nebula Galaxy & Salto Koki / Fever 100% + Duet TTS (8–10d) | Tangga +6m / Roket Puncak Instan / Kembang Api 17-an |
| **T6 · Legenda Sultan** | **10.000 – 44.999 koin** (~Rp2,4jt–Rp10,8jt) | ***Peak-End Rule* & *Mythic Prestige*:** Pengalaman klimaks langka yang membuat seluruh penonton merekam/membagikan siaran dan mengabadikan nama Sultan. | 🏛️ **Bundaran HI** (16.999), 🦁 **Singa** (29.999), 🪐 **TikTok Universe** (44.999) *(+ Antarbintang, Elang, Falcon, Rosa Nebula, Naga, Pegasus)* | **Mythic Sultan Takeover:** Panggung Emas + Fanfare + Gelar Sultan Abadi Sesi (12d) | **Mythic Juara 17-an:** Roket Emas + Kembang Api Penuh + Rekor Abadi Sesi (12d) |

#### Prinsip Tampilan HUD Menu Gift (FYP-Safe & Anti-Overload)
- **Hick's Law (Maksimal 6–8 kartu ringkas):** Layar publik `/game` hanya menampilkan **1 menu ringkas per tier (6 kartu ikonik)** atau grid 2×3 yang bersih — **bukan 13–14 kotak padat** — agar penonton langsung menangkap pola *"dari lucu ringan sampai klimaks sultan"* dalam < 2 detik.
- **Zero Hard-Sell:** Tidak ada angka harga Rupiah/USD dan tidak ada kalimat memaksa gift di overlay `/game`. Menu hanya menampilkan **Ikon + Nama Gift + Efek Seru** (mis. `🍩 Donat · Topan Bakso`, `🐶 Corgi · Maling Bakso`).
- **Auto-Upgrade Akurat:** Jika penonton mengirim gift apapun dari 2.206 katalog TikTok yang tidak tampil di 6 kartu ringkas (misalnya *Nasi Uduk*, *Nasi Tumpeng*, *Sunset in Bali*, *Singa*, atau *TikTok Universe*), resolver otomatis mencocokkan nama & koinnya ke tier yang tepat sehingga **efek selalu sepadan dengan nilai sawerannya**.

---

### C. Desain Penulisan Ulang `docs/STATUS.md` (Verified-Only Policy)

`docs/STATUS.md` akan ditulis ulang dari nol (~150 baris) dengan aturan ketat:
1. **Hanya Fitur Teruji:** Setiap fitur yang dicantumkan WAJIB memiliki bukti lulus tes otomatis terbaru (`tsc --noEmit` = 0 error, `npm run build` = 0, `node --test tests/*.test.ts` = 100% lulus, dan `audit:interactions` lulus).
2. **Pemisahan Tegas Simulator vs UAT Nyata:** Bagian terpisah untuk hal yang belum dibuktikan pada perangkat LIVE nyata (TikFinity LIVE publik, CEF TikTok LIVE Studio `mkcert`, siaran suara publik).
3. **Tanpa Narasi Kronologis Lama:** Fitur yang sudah di-revert, eksperimen gagal, atau rencana lama dihapus dari `STATUS.md` (tetap tersimpan aman di riwayat Git).

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi & Spesifikasi (SRS)
- [ ] **1.1** Perbarui `docs/SRS.md` untuk kontrak `GameDashboardCapabilities`, Dashboard Permanen Multi-Game, serta **Unified 6-Tier Psychology Gift Catalog** (menggantikan kontrak V3/V4 legacy gift mode).
- [ ] **1.2** Commit otomatis pembaruan SRS (`docs(srs): perbarui spesifikasi dashboard permanen multi-game dan katalog gift 6-tier`) dan push ke `origin/dev`.

### Fase 2: TDD Pre-Flight (Tulis Tes Gagal Dahulu + Perbaikan Pre-Existing)
- [ ] **2.1** Perbaiki 2 tes & 4 error TS *pre-existing* agar baseline 100% hijau sebelum refactor besar:
  - Daftarkan `apps/server/local-https.ts` di `packaging/stage.ts` (`tests/packaging.test.ts`).
  - Selaraskan `tests/cta-regression.test.ts` dan tipe `State.challenge` di `packages/client/index.ts` / `tests/dialogue-v6.test.ts`.
- [ ] **2.2** Buat test suite baru `tests/gift-catalog-v2.test.ts` (TDD — amati gagal dulu):
  - Resolusi seluruh 5 kategori koin dari `daftar-gift-tiktok-koin.md` (1 koin lokal RI seperti *Nasi Uduk*/*Es Teh*, 5–99 koin, 100–999 koin seperti *Nasi Tumpeng*/*Sunset in Bali*, 1.000–9.999 koin seperti *Galaxy*/*Jet Pribadi*, hingga 10.000–44.999 koin seperti *Bundaran HI*/*Singa*/*TikTok Universe*).
  - Klasifikasi akurat ke 6 Tier Psikologi (`T1`–`T6`) + prioritas `event.data.coins` dari TikFinity.
  - Kontrak menu ringkas 6–8 item FYP-Safe (tanpa harga IDR/USD, tanpa frasa memaksa).
- [ ] **2.3** Buat/perbarui test suite `tests/dashboard-multigame.test.ts` (TDD — amati gagal dulu):
  - Verifikasi `buildGameMenuEntries` & `resolveGameWorkspace` otomatis mendukung `gameId` baru fiktif (mis. `balap-karung`) lewat `GenericGameWorkspace` tanpa hardcode.
  - Verifikasi kontrol TikTok LIVE & Siklus LIVE tersedia untuk semua `gameId`, bukan hanya `warung-bakso`.

### Fase 3: Implementasi Modular (< 1.000 Baris per Berkas)
- [ ] **3.1** **Katalog Gift Universal (`packages/game-sdk/gift-catalog.ts`):**
  - Implementasikan kamus koin lengkap dari `daftar-gift-tiktok-koin.md`, 6 Tier Psikologi (`T1`–`T6`), fungsi `resolveTikTokGift`, `classifyGiftTier`, dan `curatedGiftMenu`.
- [ ] **3.2** **Hapus Logika Daftar Gift Lama & Migrasi Semua Game:**
  - `games/warung-bakso/gifts.ts` & `games/warung-bakso/play.ts`: hapus `V3_GIFTS`, `V4_COIN_TIERS`, `V4_SIGNATURE_BYPASS`, serta dual-mode `v3-legacy`/`v4-hype`; hubungkan ke `gift-catalog.ts` dengan mapping efek 6 Tier (`T1`–`T6`).
  - `games/panjat-pinang/gifts.ts` & `games/panjat-pinang/play.ts`: hapus `PANJAT_GIFTS`, `PANJAT_V2_TIERS`, `PANJAT_SIGNATURE_BYPASS`, serta dual-mode `v1-legacy`/`v2-hype`; hubungkan ke `gift-catalog.ts` dengan mapping efek 6 Tier (`T1`–`T6`).
  - `apps/renderer/hud.ts` & `apps/renderer-panjat/hud.ts`: tampilkan menu gift ringkas 6 Tier FYP-Safe (hapus papan 13/14 kartu lama yang padat).
- [ ] **3.3** **Dashboard Permanen Multi-Game:**
  - Ekstrak `apps/dashboard/components/live-studio-panel.tsx` dan `apps/dashboard/components/live-cycle-modal.tsx` dari `apps/dashboard/index.tsx`.
  - Buat `apps/dashboard/games/generic-workspace.tsx` untuk mendukung semua `gameId` mendatang secara otomatis.
  - Perbarui `games/registry.ts`, `apps/dashboard/games/registry-meta.ts`, `apps/dashboard/settings.tsx`, `apps/dashboard/simulator.ts`, `apps/dashboard/index.tsx`, dan `apps/server/index.ts` agar seluruh kontrol permanen bekerja untuk semua `gameId` tanpa hardcode `warung-bakso`.
  - Perbarui panel simulator gift di Dashboard agar menampilkan uji 6 Tier Psikologi + tombol uji cepat per tier (1 koin hingga 44.999 koin).
- [ ] **3.4** **Tulis Ulang `docs/STATUS.md`:**
  - Ganti seluruh isi `docs/STATUS.md` dengan format ringkas **Verified-Only** berdasarkan hasil validasi aktual Fase 4.

### Fase 4: Validasi & Pengujian Menyeluruh
- [ ] **4.1** Verifikasi kepatuhan batas `< 1.000 baris` pada semua berkas yang dimodifikasi/dibuat.
- [ ] **4.2** Jalankan `tsc --noEmit` (**0 error**).
- [ ] **4.3** Jalankan `node scripts/build.mjs` (**EXIT 0**).
- [ ] **4.4** Jalankan seluruh unit test `node --test tests/*.test.ts` (**100% lulus**).
- [ ] **4.5** Jalankan audit interaksi end-to-end `npm run audit:interactions warung-bakso --json` dan `npm run audit:interactions panjat-pinang --json` (**0 page error**).

### Fase 5: Final Commit & Push Terverifikasi
- [ ] **5.1** Tinjau `git diff` & `git status`, pastikan tidak ada rahasia/file sementara (`logs/`, `recordings/`, `certs/`).
- [ ] **5.2** Commit terstruktur ke branch `dev`, push ke `origin/dev`, dan verifikasi `git rev-parse HEAD` === `git ls-remote origin refs/heads/dev`.
- [ ] **5.3** Sajikan laporan akhir ringkas beserta daftar UAT manual untuk pemilik sebelum nanti digabung ke `main`.
