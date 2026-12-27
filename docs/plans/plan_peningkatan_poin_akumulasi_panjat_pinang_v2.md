# Plan Detail (Track 2): Peningkatan Logika Gift Menjadi Poin Akumulasi Energi — Panjat Pinang 3D (`v2.0`)

> [!IMPORTANT]
> **Status Dokumen**: Disimpan & diarsipkan terlebih dahulu di branch `feat/warung-bakso-v41-poin-akumulasi` sebagai referensi permanen Track 2. **Tidak ada kode Panjat Pinang yang diubah saat ini** agar Anda bisa bebas berpindah ke branch lain terlebih dahulu.

---

## 1. Konteks, Rekam Jejak & Analisa Penyeragaman dengan Warung Bakso V4.1

### Rekam Jejak (*Contextual Baseline*)
- **Warung Bakso Nusantara V4.1 (`feat/warung-bakso-v41-poin-akumulasi` @ `227bbfe`)**: Sudah lulus 100% (`262/262` tes) dengan sistem **Tangki Akumulasi Energi Bersama** (`games/warung-bakso/hype-tank.ts`), **HUD 2 Baris Ramping** (`apps/renderer/hype-hud.ts`), **4 Tier Dampak Koin**, **3 Signature Bypass**, **Zona Sniping `85%–99%`**, **`FINALE_LOCK 6 dtk` + `overflowBank` (`160⚡/dtk`)**, *Adaptive Like Scaling*, dan **Kudeta Takhta (`👑 TAKHTA BARU!`)**.
- **Panjat Pinang 3D (`v1.0.0` + Buka-Tutup Tirai @ `7d179b5`)**: Sudah stabil dengan 14 Gift terpetakan kaku (6 Helper + 8 Troll), papan 14 chip 3 baris di langit atas (`apps/renderer-panjat/hud.ts`), sistem antrian `🌹 Rose` (`1k`) & salip VIP `🧴 Parfum` (`20k`), tiang 15m beroli, *cliffhanger*, 4-State Closing Machine, serta Buka-Tutup Tirai Merah-Putih.

### Masalah di Model 14 Gift Kaku Panjat Pinang V1 & Solusi Seragam V2
1. **Hambatan Penonton FYP (*Friction*)**: Penonton baru harus menghafal/mencari 14 nama gift spesifik di laci TikTok (`Jari Hati`, `Cabai`, `Donat`, `Topi`, `Kacamata`, `Corgi`, `Confetti`, dst.), dan papan 14 chip (3 baris) memakan cukup banyak ruang di langit atas.
2. **Keunikan Panjat Pinang yang WAJIB Dipertahankan**:
   - **Antrian Pemanjat (`ClimberQueue`)**: `🌹 Rose (1k)` tetap menjadi tiket antre reguler, `🧴 Parfum (20k)` tetap menjadi tiket **VIP Salip #1 + Aura Emas + Shield 3 dtk** (plus tetap menyetor energi ke tangki!).
   - **Duel Dorong vs Licin (`NAIK` vs `LICIN`)**: Komentar gratis `NAIK` (dorong) dan `LICIN` (oli) tetap menjadi nyawa drama 15m + *cliffhanger* 1 tangan + 4-State Closing Machine (`CLIMBING` / `FAIL_SPLASH` / `WIN_SUMMIT` / `HANDOVER`).
3. **Desain Penyeragaman Ideal (Seragam Warung V4.1, Tetap Punya Jiwa Panjat Pinang)**:
   - **Aturan Energi Universal (`1 Koin Gift Apa Saja = +15⚡`)** + **`❤️ Tap Like`** (`+25⚡` tiap target adaptif `50 → 1.000`, turun `-20%`/60 dtk sepi) + **`➕ Follow`** (`+40⚡` + bonus antre/kapur) + **`💬 NAIK`** (`+6⚡`) + **`💬 LICIN`** (`+4⚡` energi chaos + tambah oli).
   - **Tangki Eskalasi Panggung 5 Level (`100 / 300 / 700 / 1.500 / 3.000 ⚡`, scaling `+12%`/Wave maks `2×`)** — saat meledak memicu event 3D Panjat Pinang yang sudah ada:
     - **Lv.1 (`100⚡`) — Dorongan Semangat**: Kapur massal (`-18%` oli) + dorong pemanjat `+1,5m` + SFX kapur.
     - **Lv.2 (`300⚡`) — Guncangan Tiang**: Petir/Topan mengguncang tiang + drama *cliffhanger* (`+15%` oli) atau semburan kembang api pembakar semangat.
     - **Lv.3 (`700⚡`) — Serbuan Corgi & Kamera 360°**: **Corgi 3D** berlari menghantam tiang (*bonk* + getar kamera) diikuti orbit kamera 360°.
     - **Lv.4 (`1.500⚡`) — Tangga Sultan (`Money Gun`)**: Dorongan besar `+6m` + hujan partikel emas + *shield* anti-oli `4 dtk`.
     - **Lv.5 (`3.000⚡`) — GRAND FINALE ROKET PUNCAK + PESTA 2× (`FINALE_LOCK 6 dtk`)**: Roket **Galaxy** melesatkan pemanjat langsung ke **`15.0m` (`WIN_SUMMIT`)** + poin Hall of Fame **`2×`** selama 15 detik + sisa energi mengalir aman ke **`overflowBank` (`160⚡/dtk`)** untuk **Wave +1** (*Zero Lost Coins Policy*, Hall of Fame **TIDAK reset**!).
   - **3 Signature Bypass Panjat Pinang** (efek instan + tetap isi tangki penuh):
     1. **`🍩 Donat (30k)`**: Langsung guyur oli `+30%` + efek licin instan (`+450⚡` tetap masuk tangki).
     2. **`🎥 Kacamata (199k)`**: Langsung kunci kamera **Orbit 360°** (`+2.985⚡` tetap masuk tangki).
     3. **`🐶 Corgi (299k)`**: Langsung panggil **Corgi 3D Tabrak Tiang** (`+4.485⚡` tetap masuk tangki → *Chain Reaction*).
   - **Tiket Antrian Tetap Berlaku Universal**: `🌹 Rose (1k)` = Antre + `+15⚡`, `🧴 Parfum (20k)` = VIP #1 + Shield + `+300⚡`.
   - **HUD 9:16 2 Baris Ramping (Seragam Warung V4.1)**: menggantikan 14 chip 3 baris di langit atas dengan **Baris 1 (Tangki 5 Level + Wave + Cadangan Overflow + Zona Sniping `85%–99%`)** dan **Baris 2 (`❤️ Like X/Y · 🌹 Antre 1k / 🧴 VIP 20k · 🎁 Gift 1k=+15⚡`)**, plus sakelar mode `giftMode: 'v2-hype' | 'v1-legacy'` di Dashboard *Aturan Live*!

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

Seluruh berkas target jauh di bawah batas mutlak **1.000 baris**:

| Berkas Target | Status | Baris Saat Ini | Sisa Kuota (<1.000) | Estimasi Dampak | Estimasi Akhir |
|---|---|---:|---:|---:|---:|
| `games/panjat-pinang/hype-tank.ts` | **Baru (Core V2)** | 0 | 1.000 | +220 | ~220 |
| `games/panjat-pinang/gifts.ts` | Modifikasi | 85 | 915 | +30 / -2 | ~113 |
| `games/panjat-pinang/preset.ts` | Modifikasi | 99 | 901 | +10 / -2 | ~107 |
| `games/panjat-pinang/play.ts` | Modifikasi | 420 | 580 | +95 / -15 | ~500 |
| `games/registry.ts` | Modifikasi | 119 | 881 | +3 / -0 | ~122 |
| `packages/client/panjat-pinang.ts` | Modifikasi | 93 | 907 | +26 / -0 | ~119 |
| `apps/renderer-panjat/hype-hud.ts` | **Baru (HUD V2)** | 0 | 1.000 | +170 | ~170 |
| `apps/renderer-panjat/hud.ts` | Modifikasi | 221 | 779 | +25 / -8 | ~238 |
| `apps/renderer-panjat/closing.ts` | Modifikasi | 213 | 787 | +8 / -2 | ~219 |
| `apps/renderer-panjat/style.css` | Modifikasi | 73 | 927 | +38 / -0 | ~111 |
| `apps/dashboard/games/panjat-pinang/workspace.tsx` | Modifikasi | 242 | 758 | +48 / -10 | ~280 |
| `packaging/stage.ts` | Modifikasi | 29 | 971 | +1 / -0 | 30 |
| `tests/panjat-hype.test.ts` | **Baru (TDD)** | 0 | 1.000 | +180 | ~180 |

---

## 3. Arsitektur & Diagram Alur Panjat Pinang V2 (Akumulasi Energi + Antrian)

```mermaid
flowchart TD
    L["❤️ Tap Like (+25⚡/target adaptif)"] --> TANK["games/panjat-pinang/hype-tank.ts"]
    F["➕ Follow (+40⚡)"] --> TANK
    N["💬 NAIK (+6⚡) / LICIN (+4⚡)"] --> TANK
    G["🎁 Gift Apa Saja (N koin = N×15⚡)"] --> TK{"Cek Tiket Antrian / 3 Bypass?"}
    TK -->|"🌹 Rose 1k / 🧴 Parfum VIP 20k"| Q["Daftar Antrian / Salip VIP #1"]
    Q --> TANK
    TK -->|"🍩 Donat / 🎥 Kacamata / 🐶 Corgi"| BYP["Trigger Efek 3D Instan (Oli / 360° / Corgi)"]
    BYP --> TANK
    TK -->|"Gift Lainnya"| TANK

    TANK --> LOCK{"Sedang FINALE_LOCK / FAIL_SPLASH / WIN_SUMMIT?"}
    LOCK -->|"Ya"| OVF["Simpan ke overflowBank ⚡ (Zero Lost Coins)"]
    LOCK -->|"Tidak"| ADD["Tambah energy + cek ambang Lv.1..Lv.5"]
    ADD -->|"Tembus Lv.1..Lv.4"| FX["Antrekan Event 3D + Kredit ⚡ Last-Hit"]
    ADD -->|"Tembus Lv.5"| FIN["Roket Puncak 15m (WIN_SUMMIT) + 2× Hall of Fame + FINALE_LOCK 6d + Sisa -> overflowBank"]
    FIN -->|"Selesai 6 dtk"| W["Wave +1 -> Reset Tangki (Hall of Fame TETAP!) -> Alirkan overflowBank 160⚡/dtk"]
```

---

## 4. Rencana Pengerjaan Bertahap (5 Bagian Khusus — Track 2 Panjat Pinang)

### 🔹 Bagian 1 — Pembaruan SRS & Core Domain `games/panjat-pinang/hype-tank.ts` (TDD)
- [x] Perbarui `docs/SRS-PANJAT-PINANG.md` (Auto-SRS + Auto-Commit) menambahkan spesifikasi **V2 Akumulasi Energi** (rumus energi, 5 Level, `overflowBank`, `FINALE_LOCK`, 4 Tier Koin, 3 Signature Bypass, serta kompatibilitas `giftMode: 'v2-hype' | 'v1-legacy'`).
- [x] Tulis TDD Red → Green di `tests/panjat-hype.test.ts` (konversi energi, Zona Sniping `85%–99%`, *Adaptive Like Scaling* + *Idle Decay* 60 dtk, `FINALE_LOCK 6 dtk` + `overflowBank 160⚡/dtk`, serta integrasi dengan `GiftBuffer` saat `FAIL_SPLASH`/`WIN_SUMMIT`).
- [x] Implementasikan `games/panjat-pinang/hype-tank.ts` & daftarkan ke `packaging/stage.ts`.
- [x] Commit & push Bagian 1 (`1c28816`, `79bcb6d`).

### 🔹 Bagian 2 — Integrasi `play.ts`, Tiket Rose/VIP + 3 Bypass & Kudeta Juara Hall of Fame
- [x] Perbarui `games/panjat-pinang/gifts.ts` (`PANJAT_V2_TIERS` & `PANJAT_SIGNATURE_BYPASS`: `donat`, `kacamata`, `corgi`).
- [x] Perbarui `games/panjat-pinang/preset.ts`, `games/registry.ts`, dan `packages/client/panjat-pinang.ts` (`giftMode?: 'v2-hype' | 'v1-legacy'`, `hype?: PanjatHypeSnapshot & {crownCoup?}`).
- [x] Perbarui `games/panjat-pinang/play.ts`:
  - [x] Hubungkan `LIKE`, `FOLLOW`, `COMMENT (NAIK/LICIN)`, dan `GIFT` ke `hypeTank` saat `giftMode === 'v2-hype'`.
  - [x] Pertahankan tiket antrian `🌹 Rose` / `🧴 Parfum VIP #1`, efek instan 3 Signature Bypass, serta `GiftBuffer` anti-collision saat `FAIL_SPLASH` / `WIN_SUMMIT` / `HANDOVER`.
  - [x] Petakan ledakan Lv.1–Lv.5 ke fisika & visual 3D Panjat Pinang (`kapur`, `petir/topi`, `corgi+kacamata`, `moneygun`, `galaxy` → `WIN_SUMMIT` + `2×` Hall of Fame) dan pastikan **Hall of Fame TIDAK reset** saat `Wave +1`.
  - [x] Pertahankan 100% kompatibilitas mode `v1-legacy` (seluruh 22 tes `npm run test:panjat` tetap lulus).
- [x] Commit & push Bagian 2 (`abbc6e9`).

### 🔹 Bagian 3 — HUD 9:16 2-Baris Ramping Panjat Pinang (`apps/renderer-panjat/hype-hud.ts`)
- [x] Buat `apps/renderer-panjat/hype-hud.ts` (seragam desain Warung V4.1: Baris 1 = `WAVE N` + Tangki 5 Level + `+X⚡ Cadangan` + Zona Sniping `85%–99%`; Baris 2 = `❤️ Like X/Y · 🌹 Antre / 🧴 VIP · 🎁 Gift 1k=+15⚡`).
- [x] Perbarui `apps/renderer-panjat/hud.ts`, `closing.ts` (tampilkan Total Wave di Plakat Merah-Putih), & `style.css`: sembunyikan 14 chip 3 baris pada mode `v2-hype`, tampilkan kembali saat `v1-legacy`.
- [x] Tambahkan uji unit HUD V2 pada `tests/panjat-hype.test.ts` (`dispose()` 0 sisa DOM).
- [x] Commit & push Bagian 3 (`a16839b`).

### 🔹 Bagian 4 — Dashboard Workspace Panjat Pinang V2 (Zero-Scroll)
- [x] Perbarui `apps/dashboard/games/panjat-pinang/workspace.tsx`:
  - [x] Tambahkan strip status live `⚡ W{wave} · energy/target · +overflow · ❤️ Like` di footer.
  - [x] Tambahkan tombol cepat **4 Tier Koin** + `+100 Like` & `+Follow` (tetap zero-scroll `1440×900` & `1366×768`).
  - [x] Tambahkan sakelar **`V2 Akumulasi Energi (Bawaan)` / `V1 Klasik (14 Gift)`** pada tab *Aturan Live*.
- [x] Commit & push Bagian 4 (`f9b80bc`).

### 🔹 Bagian 5 — Validasi Penuh, Video Demo & Sign-Off
- [x] Jalankan `npm run check`, `npm run build`, `npm test` (269/269 regresi penuh `warung-bakso` + `panjat-pinang` + `core`), `npm run e2e`, `node scripts/check-ui-symmetry.mjs`, dan audit zero-scroll `1440×900` & `1366×768`.
- [x] Rekam video demo 9:16 Panjat Pinang V2 membuktikan Like+Follow+NAIK → Sniping → Corgi/Donat Bypass → Lv.5 Roket Puncak `15.0m` + `overflowBank` → Wave 2 tanpa reset Hall of Fame.
- [x] Audit batas `< 1.000` baris, perbarui `docs/STATUS.md`, commit & push final.
