# Plan Penambahan Preset & Tuning Live Trigger Like & Komentar Panjat Pinang (`PP-LIVE-TUNING`)

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline* & RCA)

### Rekam Jejak Sebelumnya (`dev` @ `ce10b09`)
- `PP-ANTISTATIC-V2` (`2d2f740`) telah menambahkan *Self-Tap Boost* (`+0.15m/5 tap`), *Supporter Tap* (`+0.08m/5 tap`), Feed Multi-Pendorong 4 pil simultan, dan tombol global Simulator `Like +1` (`ce10b09`).
- Saat ini di Panjat Pinang, seluruh angka ketinggian naik/turun masih bersifat **konstanta statis** di `games/panjat-pinang/config.ts` (`upHeightM = 0.65`, `downHeightM = 0.45`, `downOilPct = 5`) dan `games/panjat-pinang/like-fuel.ts` (`LIKE_FUEL_BATCH = 5`, `LIKE_FUEL_BOOST_M = 0.08`, `LIKE_FUEL_SELF_BOOST_M = 0.15`).
- Akibatnya, ketika jumlah penonton sedang sepi vs sangat ramai saat LIVE berlangsung, operator **tidak bisa langsung menaikkan/menurunkan sensitivitas naik-turun** trigger `LIKE` maupun komentar `NAIK`/`LICIN` dari Dashboard tanpa mengubah kode.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (< 1.000) | Estimasi Dampak | Strategi Kepatuhan 1.000 Baris |
|---|---:|---:|---:|---|
| `games/panjat-pinang/preset.ts` | 253 | 747 | +35 baris | Aman (< 290 baris); tambah 6 field opsional pada `PanjatPreset` & `PanjatLiveRules` + validasi rentang & `mergePanjatLiveRules`. |
| `games/panjat-pinang/like-fuel.ts` | 59 | 941 | +20 baris | Aman (< 85 baris); tambah `configure({batchSize, supporterBoostM, selfBoostM})` agar berlaku live tanpa reset. |
| `games/panjat-pinang/play.ts` | **981** | **19** | +4 / -2 baris | **Sangat dijaga (`<= 985` baris):** cukup membaca 3 angka `chatUpHeightM` / `chatDownHeightM` / `chatDownOilPct` dari `activePreset` dan memanggil `likeFuel.configure(activePreset)` di `configure()`. |
| `apps/dashboard/games/panjat-pinang/workspace.tsx` | 459 | 541 | +55 baris | Aman (< 520 baris); tambah 6 input angka + 3 tombol preset cepat di form **Aturan Gameplay (tanpa reset)**. |
| `tests/panjat-antistatic-v2.test.ts` & `tests/dashboard-multigame.test.ts` | 155 / 345 | > 650 | +40 baris | Tambah tes validasi preset, efek live tanpa reset pada `play.ts`, & keberadaan kontrol UI. |
| `docs/srs/panjat-pinang/06-dashboard-preset-dan-simulator.md` | — | — | +15 baris | Sinkronisasi SRS Dashboard & Preset Panjat Pinang. |

---

## 3. Arsitektur & Diagram Alur Tuning Live (`PP-LIVE-TUNING`)

```mermaid
flowchart LR
  A["Dashboard Tab 3. Gameplay\nAturan Gameplay (tanpa reset)\n+ 3 Preset Cepat"] -->|"POST /api/live\n(tanpa reset sesi)"| B["games/panjat-pinang/preset.ts\nisPanjatLiveRules() &\nmergePanjatLiveRules()"]
  B --> C["Simpan ke SQLite\npresets (panjat-pinang/v1)"]
  B --> D["games/panjat-pinang/play.ts\nconfigure(value)"]
  D --> E["likeFuel.configure()\nbatchSize · supporterBoostM · selfBoostM"]
  D --> F["Handler Komentar NAIK / LICIN\nchatUpHeightM · chatDownHeightM · chatDownOilPct"]
```

### Daftar 6 Parameter Baru (`PanjatPreset` & `PanjatLiveRules` — Kompatibel Mundur 100%)

| Field | Label Dashboard | Default | Rentang Valid | Step | Dampak Runtime |
|---|---|---:|---|---:|---|
| `chatUpHeightM` | ⬆️ Naik per Komentar `NAIK` (m) | `0.65` | `0.10 – 3.00` | `0.05` | Ketinggian tambah saat penonton ketik `NAIK` (sebelum pengali boost). |
| `chatDownHeightM` | 🛢️ Turun per Komentar `LICIN` (m) | `0.45` | `0.05 – 2.50` | `0.05` | Ketinggian melorot saat penonton ketik `LICIN`. |
| `chatDownOilPct` | 💧 Tambah Oli per `LICIN` (%) | `5` | `0 – 20` | `1` | Tambahan persen oli saat penonton ketik `LICIN`. |
| `likeBatchSize` | ❤️ Jumlah Tap per Dorongan Like | `5` | `1 – 25` | `1` | Berapa tap Like untuk 1× dorongan (`1` = tiap 1 tap langsung dorong!). |
| `likeSupporterBoostM` | 🤝 Naik per Batch Tap Penonton (m) | `0.08` | `0.02 – 1.50` | `0.02` | Daya dorong tap penonton lain (cap/dtk otomatis `max(0.48, boost × 6)`). |
| `likeSelfBoostM` | 💪 Naik per Batch Tap Pemilik Avatar (m) | `0.15` | `0.02 – 2.00` | `0.02` | Daya dorong *Self-Tap Boost* pemilik avatar (cap/dtk otomatis `max(0.75, boost × 6)`). |

### 3 Tombol Preset Cepat di Form (1-Klik Langsung Isi & Terapkan Live)
1. **⚖️ Standar (Seimbang):** `NAIK 0.65m · LICIN -0.45m (+5% oli) · Tap 5× (+0.08m / Self +0.15m)`
2. **🚀 Cepat Naik (Sepi / FYP Seru):** `NAIK 1.20m · LICIN -0.30m (+3% oli) · Tap 3× (+0.15m / Self +0.30m)`
3. **🔥 Ekstrem Oli (Ramai / Tantangan):** `NAIK 0.45m · LICIN -0.75m (+8% oli) · Tap 8× (+0.06m / Self +0.12m)`

> **Zero Polling Lag:** Setiap klik **Simpan aturan gameplay** atau **Preset Cepat** mengirim `POST /api/live` dan langsung memperbarui state `operator` di Dashboard serta engine `play.ts` **tanpa mereset antrean, skor, koin, atau timer sesi**.

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi & Sinkronisasi SRS (Auto-SRS & Auto-Commit)
- [ ] Perbarui `docs/srs/panjat-pinang/06-dashboard-preset-dan-simulator.md` untuk mendokumentasikan 6 parameter tuning live (`chatUpHeightM`, `chatDownHeightM`, `chatDownOilPct`, `likeBatchSize`, `likeSupporterBoostM`, `likeSelfBoostM`) + 3 tombol preset cepat.
- [ ] Commit perubahan SRS (`docs(srs): tambah spesifikasi preset tuning live tinggi naik turun like dan komentar panjat pinang`) sebelum menyentuh kode aplikasi.

### Fase 2: TDD Pre-Flight (Tulis Tes Gagal Terlebih Dahulu)
- [ ] Tambah unit test di `tests/panjat-antistatic-v2.test.ts`:
  - [ ] Verifikasi `isPanjatLiveRules()` & `mergePanjatLiveRules()` menerima rentang valid 6 field baru dan menolak nilai di luar batas (mis. `chatUpHeightM = 5`, `likeBatchSize = 0`, `chatDownOilPct = 25`).
  - [ ] Verifikasi perubahan live lewat `game.configure({chatUpHeightM: 1.5, chatDownHeightM: 0.9, likeBatchSize: 1, likeSelfBoostM: 0.4})` langsung mengubah tinggi naik/turun pada komentar `NAIK`/`LICIN` dan 1 tap `LIKE` tanpa mereset giliran aktif.
- [ ] Tambah tes UI di `tests/dashboard-multigame.test.ts` yang memastikan form **Aturan Gameplay (tanpa reset)** Panjat Pinang memuat ke-6 field input baru.
- [ ] Jalankan tes baru untuk mengamati kegagalan (*Red*) sebelum implementasi kode.

### Fase 3: Modifikasi Kode (Modular & `< 1.000` Baris)
- [ ] `games/panjat-pinang/preset.ts`: tambah 6 field opsional pada `PanjatPreset`, `PanjatLiveRules`, `panjatDefaults`, `presetKeys`, `liveKeys`, `validExtendedRules`, dan `mergePanjatLiveRules`.
- [ ] `games/panjat-pinang/like-fuel.ts`: tambah dukungan konfigurasi dinamis (`configure({batchSize, supporterBoostM, selfBoostM})`) dengan cap per-detik proporsional.
- [ ] `games/panjat-pinang/play.ts`: gunakan `activePreset.chatUpHeightM`, `activePreset.chatDownHeightM`, `activePreset.chatDownOilPct`, dan sinkronkan `likeFuel.configure(...)` pada init & `configure()` (jaga ketat `<= 986` baris!).
- [ ] `apps/dashboard/games/panjat-pinang/workspace.tsx`: tambahkan 6 kontrol input angka + 3 tombol Preset Cepat pada form **Aturan Gameplay (tanpa reset)** yang mengirim `POST /api/live` tanpa reset.

### Fase 4: Validasi, Build & Pengujian
- [ ] Jalankan `npm run check` (`tsc --noEmit`) — pastikan `0` error.
- [ ] Jalankan `npm run build` (`node scripts/build.mjs`) — pastikan bundle bersih.
- [ ] Jalankan full test suite (`$env:NODE_OPTIONS='--use-system-ca'; npm test`) — pastikan 100% lulus.
- [ ] Pastikan `games/panjat-pinang/play.ts < 1.000` baris.

### Fase 5: Final Commit, Push & Serah Terima
- [ ] Perbarui `docs/STATUS.md`, centang checklist plan, commit & push ke `origin/dev`, dan verifikasi `git rev-parse HEAD === git ls-remote origin refs/heads/dev`.
