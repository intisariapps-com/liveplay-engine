# Rencana Kerja Detail — Panjat Pinang 3D V3 (`TLG-002`: Mesin Poin Universal Akumulatif & Batasan Antrian Total)

> [!IMPORTANT]
> Dokumen ini merupakan hasil **audit aktual kode** pada branch `feat/warung-bakso-v41-poin-akumulasi` (`HEAD 8b281a8`) terhadap referensi `blueprint-panjat-pinang-v3-universal-akumulatif-antrian.md`. Eksekusi kode baru akan dimulai **setelah Anda menyetujui rencana ini**.

---

## 1. Konteks, Rekam Jejak Pekerjaan Sebelumnya & Audit Aktual Kode vs Blueprint V3

### 1.1 Rekam Jejak (*Contextual Baseline*)
Pada branch aktif `feat/warung-bakso-v41-poin-akumulasi` (`8b281a8`), fondasi berikut sudah selesai, teruji penuh (`269/269` `npm test`, `npm run e2e`, `check-ui-symmetry.mjs`), dan tersinkron ke `origin`:
1. **Warung Bakso Nusantara V4.1 (`S16`)**: Tangki Akumulasi Energi 5 Level, *Adaptive Like Scaling* + *Idle Decay*, `FINALE_LOCK 6 dtk`, `Overflow Bank` (`160⚡/dtk`), 4 Tier Koin, 3 Bypass, HUD 2-Baris Ramping, dan Dasbor Zero-Scroll.
2. **Panjat Pinang 3D Animasi Chibi Gemas (`v1.1.0`)**: *Hooke's Law Spring Damper* (`spring.ts`), Pemanjat Chibi 5 ekspresi (`climber.ts`), Properti Komedi Slapstick (`comedy-props.ts`: Balok Es, Cabai + asap telinga, Donat Glaze Pink, Petir, Topan, Bebek Karet), 6 Penonton Chibi Desa (`arena.ts`), Chibi Corgi Gemoy 3D (`effects.ts`), 5 Hadiah 17-an pendulum (`pole.ts`), serta Buka/Tutup Tirai Merah-Putih (`closing.ts`).
3. **Panjat Pinang 3D V2 (`v2.0.0`)**: Mesin Tangki Energi 5 Level (`hype-tank.ts`), integrasi `play.ts`, HUD 9:16 2-Baris Ramping (`hype-hud.ts`), dan Dasbor Panjat V2 Zero-Scroll dengan sakelar live `v2-hype ↔ v1-legacy`.

### 1.2 Audit Validasi: Kode Aktual (`v2.0.0`) vs Blueprint V3 (`v3.0`)

| # | Area Blueprint V3 | Status Aktual Kode (`8b281a8`) | Gap / Penyesuaian yang Dibutuhkan di V3 |
| :---: | :--- | :--- | :--- |
| **1** | **Batasan Antrian Total (*Bounded Queue*)** `MAX 8 Slot` (`2 VIP #1–#2` + `6 Reguler #3–#8`) + `WAITING_POOL` (maks `25`) | ❌ **Belum sesuai** — `games/panjat-pinang/queue.ts` masih memakai `MAX_PAID_QUEUE = 30` & `MAX_FALLBACK_QUEUE = 10` tanpa pemisahan 2 VIP / 6 Reguler, tanpa prioritas `Tier 1 > Follow/Share > PINANG`, dan tanpa aturan penggusuran aman. | Rombak `queue.ts` mendukung **8 Slot Aktif** (`2 VIP + 6 Reguler`) + **Waiting Pool 25**, anti-dobel jadi stamina/shield, serta aturan **VIP Salip `#1`** yang hanya menggeser jalur gratis terbawah ke puncak Pool (*peserta berbayar koin tidak pernah tergusur*). |
| **2** | **Anti-Macet (*Fatigue Timer*)** `60 dtk` mulai melorot + `120 dtk` *hard cap* & estimasi tunggu HUD | ❌ **Belum ada** — `play.ts` belum melacak `turnElapsedMs` per pemanjat aktif; HUD belum menampilkan `Antrian X/8 · ⏳ ~X mnt`. | Tambah `turnElapsedMs` di `play.ts`: setelah `60 dtk` laju melorot naik bertahap, di `120 dtk` otomatis `FAIL_SPLASH` agar 1 giliran ±1–1,5 menit (antrian 8/8 ≈ 8–10 menit). Tampilkan `Antrian X/8 · ⏳ ~X mnt (+N Pool)` di HUD. |
| **3** | **Corong Interaksi Gratis (`PINANG`, `NAIK`/`LICIN`, `LIKE`, `FOLLOW`, `SHARE`)** | ⚠️ **Sebagian** — `NAIK` masih `+6⚡` & masuk antrian gratis; kata kunci **`PINANG`** belum ada; **`LIKE`** belum memicu *Lap Kapur Bersama* (`-8% oli`, `+0,5m`); **`FOLLOW`** belum Fast-Track / `+15% stamina` / `+2 🏆`; **`SHARE`** belum ditangani di `play.ts` maupun `tikfinity/index.ts`. | Implementasikan penuh tabel §2 Blueprint V3: `PINANG` (`+6⚡`, `+1 🏆`, daftar Reguler), `NAIK`/`LICIN` (`+4⚡`, duel real-time saja tanpa masuk antrian), `LIKE` target adaptif (+25⚡ + Lap Kapur `-8% oli, +0.5m`), `FOLLOW` (`+40⚡`, `+2 🏆`, Fast-Track + Ikat Kepala Stamina `+15%`), `SHARE` (`+30⚡`, `+2 🏆`, Fast-Track + Shield `2 dtk`) + dukung `case 'share'` di `packages/connectors/tikfinity/index.ts`. |
| **4** | **Universal Gift Queue (Semua Gift Berhak Antre Sesuai Koin)** | ❌ **Belum sesuai** — `games/panjat-pinang/gifts.ts` & `play.ts` baru mendaftarkan antrian untuk `rose` (reguler) & `parfum` (VIP); gift lain tidak masuk antrian. | Di mode V3, **semua gift** (`N` koin) otomatis masuk antrian: **Tier 1 (`1–9 koin`)** → Tiket Reguler Pasti (+ dorong `+(koin × 0,25m)`), **Tier 2–4 (`≥ 10 koin`)** → **VIP Salip `#1`** (Aura Emas + Shield `4 dtk`). |
| **5** | **3 *Signature Bypass* Resmi V3** | ⚠️ **Berbeda 1 item** — Aktual masih `donat`, `kacamata`, `corgi`. Blueprint V3 menetapkan **`🌶️ Cabai (1k)`**, **`🍩 Donat (30k)`**, **`🐶 Corgi (299k)`**. | Selaraskan `PANJAT_SIGNATURE_BYPASS` ke `cabai` (`-1,0m`, oli `+8%` + wajah merah berasap), `donat` (`-2,8m`, oli `+30%`, Cliffhanger + prop donat), dan `corgi` (`-4,8m`, Cliffhanger + Orbit 360° + Chibi Corgi). |
| **6** | **Poin Sultan (`🏆`) & Takhta `👑 Sultan Pinang #1`** | ⚠️ **Sebagian** — Baru ada `hallOfFame` (berdasarkan jumlah `wins` puncak). Belum ada papan **Top 3 Sultan Pinang** (`PINANG +1`, `Follow +2`, `Share +2`, `Gift N×2`, `×2` saat FEVER). | Tambah `sultanBoard` (Top 3 Sultan Pinang permanen lintas Wave) + deteksi Kudeta Takhta `👑 Sultan Pinang #1` (`crownCoup`) di `play.ts` & HUD. |
| **7** | **Tangga Eskalasi 5 Level Native V3** | ⚠️ **Label & efek berbeda sebagian** — Aktual: Lv.1 Kapur, Lv.2 Guncangan Tiang, Lv.3 Corgi, Lv.4 Money Gun, Lv.5 Galaxy. | Selaraskan ke Blueprint V3 §5: **Lv.1** *Kapur vs Keringat* (`-15% oli, +1,2m`), **Lv.2** *Hujan Sabun / Angin 17-an* (`widePole`), **Lv.3** *Ember Oli vs Pegas Bambu* (Cliffhanger wajib `2 dtk`, `closeupHero`), **Lv.4** *Corgi Tabrak Tiang + Orbit 360°* (`orbit360`), **Lv.5** *GRAND FINALE 17-AN GALAXY + FEVER 2×* (`summitHero`, `FINALE_LOCK 6 dtk`). |
| **8** | **Pemisahan Reset Wave +1** | ✅ **Sudah sesuai sebagian** — Hall of Fame sudah permanen, namun Lv.5 masih memaksa `WIN_SUMMIT` instan yang memotong giliran pemanjat. | Pastikan saat `Wave +1`: hanya Tangki Wave & Lv.1–5 yang reset; **Antrian `#1–#8`, Posisi Pemanjat Aktif, Hall of Fame, dan Sultan Pinang** tidak pernah di-reset. |
| **9** | **Konfigurasi Terpusat `PANJAT_PINANG_V3_CONFIG`** | ❌ **Belum ada** — Konstanta masih tersebar di `queue.ts`, `hype-tank.ts`, `physics.ts`. | Buat `games/panjat-pinang/config.ts` (sekaligus ekspor JSON/objek tervalidasi setara `config/panjat_pinang_v3.json`) dan daftarkan di `packaging/stage.ts`. |
| **10** | **HUD 9:16 & Dasbor Simulator V3** | ⚠️ **Perlu pembaruan** — Dasbor belum punya tombol cepat `💬 PINANG` & `↗️ Share`; HUD belum menampilkan `Antrian X/8 · ⏳ ~X mnt (+Pool)` & `👑 Sultan #1`. | Perbarui `hud.ts`, `hype-hud.ts`, `camera.ts` (`widePole`/`closeupHero`), & `workspace.tsx` (tetap 100% zero-scroll `1440×900` & `1366×768`). |

> [!TIP]
> **Kompatibilitas Mundur (`v1-legacy`) Tetap Dijaga:** Seluruh 29 tes Panjat Pinang saat ini dan sakelar live Dasbor (`V3 Universal Akumulatif (Bawaan)` ↔ `V1 Klasik (14 Gift)`) akan tetap dipertahankan penuh agar operator bisa beralih tanpa reset sesi dan zero regresi ke `warung-bakso`.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

Seluruh berkas target berada jauh di bawah batas mutlak **1.000 baris** (`play.ts` terbesar di `520` baris). Untuk menjaga modularitas proaktif (`< 650` baris), seluruh skema konfigurasi V3 dipisahkan ke berkas baru `games/panjat-pinang/config.ts` dan logika antrian terbatas dipusatkan di `games/panjat-pinang/queue.ts`.

| Berkas Target | Baris Saat Ini | Sisa Kuota (<1.000) | Estimasi Dampak | Proyeksi Akhir | Status Kepatuhan |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `games/panjat-pinang/config.ts` *(BARU)* | 0 | 1.000 | +95 | ~95 | ✅ Aman (Modular) |
| `games/panjat-pinang/queue.ts` | 152 | 848 | +110 / -35 | ~227 | ✅ Aman |
| `games/panjat-pinang/hype-tank.ts` | 234 | 766 | +25 / -15 | ~244 | ✅ Aman |
| `games/panjat-pinang/gifts.ts` | 106 | 894 | +18 / -12 | ~112 | ✅ Aman |
| `games/panjat-pinang/physics.ts` | 130 | 870 | +22 / -5 | ~147 | ✅ Aman |
| `games/panjat-pinang/play.ts` | 520 | 480 | +95 / -40 | ~575 | ✅ Aman (< 600) |
| `games/panjat-pinang/preset.ts` | 106 | 894 | +8 / -4 | ~110 | ✅ Aman |
| `packages/connectors/tikfinity/index.ts` | 122 | 878 | +4 / -0 | ~126 | ✅ Aman |
| `packages/client/panjat-pinang.ts` | 96 | 904 | +20 / -3 | ~113 | ✅ Aman |
| `apps/renderer-panjat/hype-hud.ts` | 168 | 832 | +18 / -8 | ~178 | ✅ Aman |
| `apps/renderer-panjat/hud.ts` | 242 | 758 | +35 / -12 | ~265 | ✅ Aman |
| `apps/renderer-panjat/camera.ts` | 124 | 876 | +15 / -2 | ~137 | ✅ Aman |
| `apps/renderer-panjat/style.css` | 100 | 900 | +10 / -2 | ~108 | ✅ Aman |
| `apps/dashboard/games/panjat-pinang/workspace.tsx` | 275 | 725 | +22 / -10 | ~287 | ✅ Aman |
| `packaging/stage.ts` | 102 | 898 | +1 / -0 | ~103 | ✅ Aman |

---

## 3. Arsitektur & Diagram Alur Dual-Layer Panjat Pinang 3D V3

```mermaid
flowchart TD
    subgraph IN["5 Event Universal (TikFinity / Simulator)"]
      E1["❤️ LIKE (Target Adaptif)"]
      E2["💬 CHAT: PINANG / NAIK / LICIN"]
      E3["➕ FOLLOW / ↗️ SHARE"]
      E4["🎁 GIFT Apa Saja (N koin)"]
    end

    subgraph L1["LAPISAN 1: Tangki Akumulasi Poin Universal & Sultan Board"]
      TANK["Tangki Energi Wave (⚡)<br/>Lv.1(100) · Lv.2(300) · Lv.3(700) · Lv.4(1500) · Lv.5(3000)"]
      OVF["Overflow Bank (⚡)<br/>Zero Lost Coins · Drain 160⚡/dtk"]
      SULTAN["👑 Papan Sultan Pinang (🏆)<br/>PINANG +1 · Follow/Share +2 · Gift N×2 (×2 Fever)"]
      WAVE["Wave +1 (FINALE_LOCK 6d)<br/>Reset HANYA Tangki Wave · Antrian/Pemanjat/Sultan TETAP!"]
    end

    subgraph L2["LAPISAN 2: Bounded Queue (Maks 8 Slot) + Waiting Pool (25)"]
      VIP["Slot #1–#2: Jalur VIP<br/>Gift Tier 2–4 (≥10 koin) · Shield 4d · Aura Emas"]
      REG["Slot #3–#8: Jalur Reguler<br/>Prioritas: Tier 1 (1–9k) > Follow/Share > PINANG"]
      POOL["Waiting Pool (Maks 25)<br/>Tier 1 #1 > Follow/Share > PINANG"]
      POLE["🧗 1 Pemanjat Aktif di Tiang 15m<br/>Fatigue Timer: 60d mulai melorot · 120d Hard Cap"]
    end

    E1 -->|"Target tercapai: +25⚡ + Lap Kapur (-8% oli, +0.5m)"| TANK
    E2 -->|"PINANG: +6⚡, +1🏆"| TANK
    E2 -->|"PINANG (Reguler)"| REG
    E2 -->|"NAIK/LICIN: +4⚡ (Duel Tiang, non-antre)"| TANK
    E3 -->|"Follow +40⚡/Stamina+15% · Share +30⚡/Shield 2d"| TANK
    E3 -->|"Fast-Track Reguler"| REG
    E4 -->|"N × 15⚡ + 3 Bypass (Cabai/Donat/Corgi)"| TANK
    E4 -->|"N × 2🏆"| SULTAN
    E4 -->|"Tier 1 (1–9k)"| REG
    E4 -->|"Tier 2–4 (≥10k) Salip #1"| VIP

    VIP -->|"Penuh 8/8: geser gratis terbawah -> puncak Pool"| POOL
    REG -->|"Penuh 8/8"| POOL
    POOL -->|"HANDOVER (slot kosong)"| REG
    VIP --> POLE
    REG --> POLE

    TANK -->|"Lv.5 + FINALE_LOCK 6d"| WAVE
    TANK -->|"Sisa energi / saat penutup"| OVF
    OVF -->|"Drain saat CLIMBING"| TANK
```

---

## 4. Rencana Pengerjaan Bertahap & Checklist Detail (5 Fase)

### Fase 1 — Pembaruan Spesifikasi SRS & Konfigurasi Terpusat (`PANJAT_PINANG_V3_CONFIG`)
- [ ] Perbarui `docs/SRS-PANJAT-PINANG.md` ke **v3.0.0** (Auto-SRS + Auto-Commit sebelum menyentuh kode aplikasi):
  - [ ] Dokumentasikan **Arsitektur Dual-Layer V3** (Tangki Universal + *Bounded Queue* `8` slot & *Waiting Pool* `25`).
  - [ ] Dokumentasikan tabel konversi energi & Poin Sultan (`LIKE`, `PINANG`, `NAIK`/`LICIN`, `FOLLOW`, `SHARE`, `GIFT N koin`).
  - [ ] Dokumentasikan aturan *Fatigue Timer* (`60 dtk` / `120 dtk`), aturan kondisi penuh `8/8` anti-gusur berbayar, 4 Tier Koin, 3 Signature Bypass (`cabai`, `donat`, `corgi`), serta Tangga 5 Level V3.
- [ ] Commit & push otomatis perubahan `docs/SRS-PANJAT-PINANG.md` (`docs(srs): perbarui spesifikasi panjat pinang v3 universal akumulatif dan antrian terbatas`).
- [ ] Buat berkas terpusat `games/panjat-pinang/config.ts` berisi `PANJAT_PINANG_V3_CONFIG` (seluruh angka konfigurasi §6 Blueprint V3) dan daftarkan di `packaging/stage.ts`.

### Fase 2 — TDD Pre-Flight, Dukungan `SHARE` TikFinity & *Bounded Queue* (`8 Slot + 25 Pool`)
- [ ] Tulis unit test gagal terlebih dahulu (TDD Red → Green) pada `tests/panjat-v3-queue.test.ts` & `tests/tikfinity.test.ts`:
  - [ ] Verifikasi `mapTikFinity` memetakan event `share` menjadi `{type: 'SHARE', data: {}}` dan menolak payload tidak valid.
  - [ ] Verifikasi **Bounded Queue `8` Slot** (`2 VIP #1–#2` + `6 Reguler #3–#8`) + **`Waiting Pool` maks `25`**.
  - [ ] Verifikasi urutan prioritas Reguler: `Gift Tier 1 (1–9k) > Follow / Share (Fast-Track) > PINANG`.
  - [ ] Verifikasi aturan penuh `8/8`:
    - [ ] Peserta dobel tidak digandakan melainkan mendapat bonus Stamina/Shield.
    - [ ] `PINANG` / `Follow` / `Share` masuk `Waiting Pool` (Follow/Share di puncak Pool).
    - [ ] Gift Tier 1 (`1–9k`) masuk prioritas `#1` `Waiting Pool`.
    - [ ] Gift Tier 2–4 (`≥ 10k`) **Salip ke Slot `#1`** dan hanya menggeser peserta **jalur gratis** terbawah ke puncak `Waiting Pool`; peserta berbayar koin tidak pernah tergusur keluar dari 8 slot aktif.
  - [ ] Verifikasi auto-promosi puncak `Waiting Pool` mengisi Slot `#8` saat `popNext()`.
- [ ] Implementasikan `case 'share':` pada `packages/connectors/tikfinity/index.ts`.
- [ ] Rombak `games/panjat-pinang/queue.ts` dengan struktur Bounded Queue + Waiting Pool sambil mempertahankan kompatibilitas penuh tes legacy `tests/panjat-queue.test.ts`.
- [ ] Jalankan `npm run check && npm run test:panjat && npm run test:core`, lalu commit & push Fase 2.

### Fase 3 — Engine `play.ts` V3, Tangga 5 Level, 3 Bypass, *Fatigue Timer* & Poin Sultan
- [ ] Tulis tes integrasi TDD di `tests/panjat-hype.test.ts` untuk perilaku V3:
  - [ ] `LIKE` target adaptif → `+25⚡` + **Lap Kapur Bersama** (oli `-8%`, naik `+0,5m`) dan **TIDAK** masuk antrian.
  - [ ] `COMMENT PINANG` → `+6⚡`, `+1 🏆` Sultan, masuk Antrian Reguler/Pool; `NAIK`/`LICIN` → `+4⚡`, duel real-time saja (**tidak** masuk antrian).
  - [ ] `FOLLOW` → `+40⚡`, `+2 🏆`, Fast-Track Reguler + **Ikat Kepala Merah-Putih** (`staminaBonusPct: 15` / `+15%` kapur awal).
  - [ ] `SHARE` → `+30⚡`, `+2 🏆`, Fast-Track Reguler + **Bawa Rombongan** (`shieldSec: 2` saat gilirannya naik).
  - [ ] Gift Apa Saja: Tier 1 (`1–9k`) → Reguler + dorong `+(koin × 0,25m)`; Tier 2–4 (`≥ 10k`) → VIP `#1` (`shieldSec: 4`); 3 Bypass (`cabai`, `donat`, `corgi`) langsung eksekusi komedi + tetap setor `N×15⚡`.
  - [ ] Tangga 5 Level V3 (`Lv.1 Kapur vs Keringat`, `Lv.2 Hujan Sabun/Angin 17-an`, `Lv.3 Ember Oli vs Pegas Bambu [Cliffhanger 2d]`, `Lv.4 Corgi 360°`, `Lv.5 Grand Finale Galaxy + FEVER 2×`) + `Wave +1` **tidak mereset** Antrian `#1–#8`, posisi pemanjat aktif, Hall of Fame, dan `sultanBoard`.
  - [ ] *Fatigue Timer*: setelah `60 dtk` laju melorot meningkat bertahap, pada `120 dtk` otomatis menyelesaikan giliran (`FAIL_SPLASH`) agar antrian tidak macet.
- [ ] Perbarui `games/panjat-pinang/gifts.ts` (4 Tier Koin V3 + 3 Signature Bypass: `cabai`, `donat`, `corgi`).
- [ ] Perbarui `games/panjat-pinang/hype-tank.ts` (5 Level V3, `addPinang`, `addShare`, `addDuel`, `NAIK`/`LICIN = +4⚡`).
- [ ] Perbarui `games/panjat-pinang/physics.ts` (dukungan `fatigueExtraSlipPerSec`, `likeChalkBoost`, dan efek khusus `Lv.1..Lv.5`).
- [ ] Perbarui `packages/client/panjat-pinang.ts` & `games/panjat-pinang/play.ts` (`queueMeta: {activeCount, maxSlots: 8, poolCount, maxPool: 25, estWaitMin}`, `sultanBoard`, `turnElapsedSec`, `versionTag: 'v3.0.0'`).
- [ ] Jalankan `npm run check && npm run test:panjat && npm run test:core`, lalu commit & push Fase 3.

### Fase 4 — HUD 9:16 V3, Kamera Auto-Director & Dasbor Zero-Scroll
- [ ] Perbarui `apps/renderer-panjat/hype-hud.ts` & `apps/renderer-panjat/hud.ts`:
  - [ ] Baris 2 Strip V3: `❤️ Like X/Y (+25⚡) · 💬 PINANG / ➕ Follow / ↗️ Share · 🎁 Gift 1k=+15⚡` (atau `🔥 2× FEVER!`).
  - [ ] Kartu Antrian kanan bawah menampilkan **`📋 Antrian X/8 · ⏳ ~X mnt (+N Pool)`**, lencana **`👑 Sultan #1`**, serta banner **`⚡ PENENTU LEDAKAN`** & **`👑 TAKHTA SULTAN BARU!`**.
  - [ ] Rotasi CTA `#call` V3 mengajak ketik **`PINANG`** (daftar antre), **`NAIK`/`LICIN`** (duel), **`❤️ Like`** (Lap Kapur), **`➕ Follow` / `↗️ Share`** (Fast-Track).
- [ ] Perbarui `apps/renderer-panjat/camera.ts` agar preset kamera `widePole` (Lv.2) & `closeupHero` (Lv.3 Cliffhanger) tampil sinematik halus bersama `orbit360` (Lv.4) & `summitHero` (Lv.5).
- [ ] Perbarui `apps/dashboard/games/panjat-pinang/workspace.tsx`:
  - [ ] Tambahkan tombol cepat **`💬 PINANG`** dan **`↗️ Share`**, serta pastikan 4 Tier Koin & 3 Bypass V3 (`🌶️ Cabai`, `🍩 Donat`, `🐶 Corgi`) mudah diklik 1 kali.
  - [ ] Perbarui label footer live menampilkan **`Antre X/8 (+Pool) · 👑 Sultan #1`** serta opsi sakelar live **`V3 Universal Akumulatif (Bawaan)` ↔ `V1 Klasik (14 Gift)`** — tetap **100% zero-scroll** di `1440×900` & `1366×768`.
- [ ] Tambahkan unit test HUD & Dasbor V3, jalankan `npm run check && npm run build && npm run test:panjat`, lalu commit & push Fase 4.

### Fase 5 — Validasi Penuh, Audit Zero-Scroll, Video Demo 9:16 & Final Sign-Off
- [ ] Jalankan regresi menyeluruh: `npm run check`, `npm run build`, `npm test` (seluruh game `warung-bakso` + `panjat-pinang` + `core` + `packaging`), `npm run e2e`, dan `node scripts/check-ui-symmetry.mjs`.
- [ ] Audit zero-scroll Dasbor Panjat Pinang V3 pada `1440×900` & `1366×768` (`0` overflow, `0` console error) + tangkapan layar.
- [ ] Rekam video demo 9:16 Panjat Pinang V3 membuktikan: `PINANG` + `Follow` + `Share` (Fast-Track) + `Like` (Lap Kapur) → Antrian penuh `8/8` + Pool → VIP Salip `#1` menggeser gratis ke Pool → 3 Bypass (`Cabai`, `Donat`, `Corgi`) → Tangga Lv.1–Lv.5 Galaxy + FEVER 2× → `Wave 2` tanpa mereset Antrian `#1–#8`, posisi pemanjat, maupun `👑 Sultan Pinang #1`.
- [ ] Audit batas `< 1.000` baris pada seluruh berkas tersentuh (`0` pelanggaran).
- [ ] Perbarui `docs/STATUS.md`, centang checklist plan ini, commit & push final ke `origin/feat/warung-bakso-v41-poin-akumulasi`, lalu verifikasi `git rev-parse HEAD === git ls-remote origin`.
