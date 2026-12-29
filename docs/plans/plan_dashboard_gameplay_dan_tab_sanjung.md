# Plan Detail: Standarisasi Menu `2. Gameplay`, Pemisahan Tab `3. Interaksi & S.A.N.J.U.N.G.` & 8 Opsi Live Panjat Pinang (Tanpa Reset)

> **Status:** Menunggu Persetujuan Pemilik (*Review Gate*)  
> **Branch Aktif:** `dev` (basis `d3b0390`)  
> **Fokus Utama:** `panjat-pinang` + keseragaman permanen lintas `gameId` (`warung-bakso`, `panjat-pinang`, dan game mendatang)

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya

### Contextual Baseline
- Pada commit `d3b0390`, fitur **VIP di Bundaran Bersorak + Gelembung Komentar Live**, **Batas Waktu Giliran `60` Detik**, dan **100% Tema 17-an Non-Makanan** pada Panjat Pinang 3D telah selesai dan lulus 54/54 unit test + 15/15 `audit:interactions`.
- Dari audit visual 2 tangkapan layar Dashboard (`Warung Bakso` vs `Panjat Pinang`), ditemukan **3 celah arsitektur UI/UX**:
  1. **Judul Kartu Gameplay Tidak Seragam**: Warung Bakso menampilkan `Aturan langsung (tanpa reset)`, sedangkan Panjat Pinang menampilkan `Aturan Live Panjat Pinang (tanpa reset)`. Seharusnya semua `gameId` memakai **1 nama menu & 1 judul kartu yang sama** (`Aturan Gameplay (tanpa reset)`), hanya isi opsinya yang berbeda sesuai `gameId`.
  2. **`Interaksi S.A.N.J.U.N.G. V5` Masih Menempel di Tab `2. Gameplay`**: Membuat tab `2. Gameplay` terlalu panjang dan tidak berskala ketika setiap game memiliki banyak parameter aturan live sendiri. Harus dipisahkan menjadi tab khusus **`3. Interaksi & S.A.N.J.U.N.G.`** yang seragam untuk semua `gameId` (dan siap menjadi rumah integrasi opsional **LLM API Key** di masa depan).
  3. **Opsi Live Panjat Pinang Masih Terlalu Sedikit (3 Opsi)**: Baru memuat `Poin Gift`, `Preset Durasi & 4 Fase Makro`, dan `Peserta Demo Lokal`. Padahal Panjat Pinang membutuhkan kontrol live tanpa reset untuk: **Auto-Cam**, **Batas Waktu Giliran (`30–120d`)**, **Tingkat Licin Oli (`0.7× / 1.0× / 1.4×`)**, **Perisai VIP Awal (`0–10d`)**, dan **VIP Bundaran & Gelembung Chat (`Aktif / Label Saja`)** — total **8 opsi live** yang setara kedalaman kontrolnya dengan Warung Bakso.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (<1000) | Estimasi Dampak | Strategi Modularisasi & Kepatuhan |
| :--- | :---: | :---: | :---: | :--- |
| **`apps/dashboard/index.tsx`** | **916** | **84** | **-135 baris (→ ~780 baris)** | ⚠️ `>= 850` baris — **WAJIB Modularisasi Proaktif**: ekstrak panel Gameplay Panjat & panel tab `3. Interaksi & S.A.N.J.U.N.G.` ke 2 berkas komponen baru agar `index.tsx` menyusut signifikan `< 800` baris! |
| `apps/dashboard/components/panjat-gameplay-panel.tsx` *(Baru)* | 0 | 1000 | ~145 baris | ✅ Komponen khusus 8 opsi live Panjat Pinang (`Aturan Gameplay (tanpa reset)`) |
| `apps/dashboard/components/sanjung-interaction-panel.tsx` *(Baru)* | 0 | 1000 | ~165 baris | ✅ Komponen tab khusus `3. Interaksi & S.A.N.J.U.N.G.` untuk Panjat Pinang & Warung Bakso |
| `games/panjat-pinang/preset.ts` | 145 | 855 | +45 baris | ✅ Tambah schema `turnLimitSec`, `oilScale`, `vipShieldSec`, `vipBubblesEnabled`, `autoCam`, & `interaction` (`mcEnabled`, `mcStyle`, `turnWarningTts`, `idleCallSec`, `queueCueCooldownSec`) |
| **`games/panjat-pinang/play.ts`** | **894** | **106** | **+18 baris (→ ~912 baris)** | ⚠️ `>= 850` baris — hanya membaca nilai `activePreset.*` secara ringkas (validasi & default sepenuhnya di `preset.ts`), terjaga `< 920` baris |
| `packages/client/panjat-pinang.ts` | 186 | 814 | +14 baris | ✅ Tambah `vipBubblesEnabled` & `interaction` di `PanjatState` untuk renderer & TTS server |
| `apps/server/tts-panjat.ts` | 237 | 763 | +18 baris | ✅ Patuhi `interaction.mcEnabled`, `interaction.turnWarningTts`, `interaction.idleCallSec`, dan `interaction.queueCueCooldownSec` secara live tanpa reset |
| `apps/renderer-panjat/index.ts` | 370 | 630 | +6 baris | ✅ Teruskan `vipBubblesEnabled` ke `vipCrowdHud` (mode `Label Saja` menyembunyikan bubble chat tapi tetap menampilkan Mahkota + Label `👑 VIP #N`) |
| `docs/srs/04-dashboard-operator.md` & `docs/srs/panjat-pinang/01-*.md` & `05-*.md` | <100 | >900 | +40 baris | ✅ Sinkronisasi SRS wajib (`CHANGE-IMPACT-GATE` #6) |

---

## 3. Arsitektur & Diagram Alur

### A. Struktur Sidebar Permanen Lintas `gameId` (6 Langkah Terstruktur)

```mermaid
flowchart TD
    G["PILIH GAME\n🍜 Warung Bakso | 🎋 Panjat Pinang | 🎮 Game Baru"] --> PREP["PERSIAPAN (1-4)"]
    G --> OPS["OPERASIONAL (5-6)"]

    PREP --> T1["1. Koneksi & Link"]
    PREP --> T2["2. Gameplay\nJudul Seragam: 'Aturan Gameplay (tanpa reset)'\nIsi menyesuaikan gameId aktif"]
    PREP --> T3["3. Interaksi & S.A.N.J.U.N.G.\nTab Khusus Host/MC, Drama, Bank Komentar\n(+ siap untuk LLM API Key opsional)"]
    PREP --> T4["4. Audio & Cuaca"]

    OPS --> T5["5. Siaran LIVE"]
    OPS --> T6["6. Simulator & Pantau"]
```

### B. Pemetaan 8 Opsi Live Panjat Pinang (`2. Gameplay`) + Kontrol `3. Interaksi & S.A.N.J.U.N.G.`

| Tab | Field di `PanjatPreset` / `PanjatLiveRules` | Label UI | Rentang / Pilihan | Default | Efek Real-Time Tanpa Reset |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`2. Gameplay`** | `giftPoints` | `👑 Poin Gift` | `Aktif (+2 s/d +500 poin · 6-Tier)` | `true` | Pilihan tunggal konsisten lintas game |
| **`2. Gameplay`** | `autoCam` | `🎬 Auto-Cam (Auto-Director)` | `Aktif (otomatis)` / `Manual` | `true` | Sinkron ke `cameraMode` / auto-cut kamera |
| **`2. Gameplay`** | `turnLimitSec` | `⏱️ Batas Waktu Giliran (detik)` | `30` – `120` detik | `60` | Mengubah `turnMaxSec`, mulai lelah `75%`, & auto-handover `Waktu Habis` |
| **`2. Gameplay`** | `oilScale` | `🛢️ Tingkat Licin Oli Tiang` | `0.7` (Santai) / `1` (Normal) / `1.4` (Ekstrem) | `1` | Pengali laju melorot alami tiang oli |
| **`2. Gameplay`** | `vipShieldSec` | `🛡️ Perisai VIP Awal (detik)` | `0` – `10` detik | `4` | Durasi kebal oli & troll saat VIP mulai memanjat |
| **`2. Gameplay`** | `durationMinutes` | `📅 Preset Durasi & 4 Fase Makro` | `4` / `30` / `60` / `120` menit | `60` | Mengatur ritme 4 fase & wave loop |
| **`2. Gameplay`** | `autoDemo` | `🤖 Peserta Demo Lokal` | `Aktif` / `Mati` | `false` | Isi tiang otomatis oleh warga NPC bila antrean kosong |
| **`2. Gameplay`** | `vipBubblesEnabled` | `👑 VIP Bundaran & Gelembung Chat` | `Aktif (Mahkota + Chat)` / `Label Saja` | `true` | Kontrol tampil/sembunyi gelembung chat VIP di bundaran |
| **`3. Interaksi`** | `interaction.mcEnabled` | `Aktifkan komentar MC & Warga 17-an` | Checkbox | `true` | Mengaktifkan/jeda komentar reaktif MC |
| **`3. Interaksi`** | `interaction.turnWarningTts` | `Peringatan FOMO 15 detik terakhir` | Checkbox | `true` | Seruan MC saat timer giliran menyentuh `<= 15d` |
| **`3. Interaksi`** | `interaction.mcStyle` | `Gaya Komentator MC` | `Heboh 17-an` / `Santai` / `Kompor Duel` | `Heboh 17-an` | Mengubah nada/frasa komentator |
| **`3. Interaksi`** | `interaction.idleCallSec` | `Jeda ajakan antre & kapur (detik)` | `10` – `60` detik | `18` | Interval ajakan rutin MC saat sepi |
| **`3. Interaksi`** | `interaction.queueCueCooldownSec` | `Cooldown sambut VIP / antre (detik)` | `5` – `60` detik | `15` | Jeda minimal antar sapaan antrean/VIP |

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Pembaruan SRS & Kontrak (Auto-SRS)
- [ ] Perbarui `docs/srs/04-dashboard-operator.md`: dokumentasikan struktur 6 tab permanen (`1. Koneksi & Link`, `2. Gameplay` dengan judul seragam `Aturan Gameplay (tanpa reset)`, `3. Interaksi & S.A.N.J.U.N.G.`, `4. Audio & Cuaca`, `5. Siaran LIVE`, `6. Simulator & Pantau`).
- [ ] Perbarui `docs/srs/panjat-pinang/01-gameplay-tiang-oli-antrean-fase.md` dan `05-dialog-mc-sanjung-dan-audio-tts.md`: dokumentasikan 8 aturan live Panjat Pinang (`turnLimitSec`, `oilScale`, `vipShieldSec`, `vipBubblesEnabled`, `autoCam`, dll.) dan pengaturan tab `3. Interaksi & S.A.N.J.U.N.G.` Panjat Pinang.
- [ ] Commit & push pembaruan SRS (`docs(srs): standarisasi tab gameplay, pisahkan tab sanjung & 8 aturan live panjat pinang`) sebelum menyentuh kode.

### Fase 2: TDD Pre-Flight (Test-First)
- [ ] Tambah unit test di `tests/panjat-standard-sync.test.ts`:
  - [ ] Verifikasi `isPanjatLiveRules` & `configure()` di `play.ts` menerima `turnLimitSec: 45`, `oilScale: 1.4`, `vipShieldSec: 6`, `vipBubblesEnabled: false`, dan `interaction` secara live tanpa reset sesi/antrean.
  - [ ] Verifikasi saat `turnLimitSec` diubah live ke `45`, `snapshot().turnMaxSec === 45` dan giliran berakhir di `45` detik.
  - [ ] Verifikasi saat `vipBubblesEnabled: false`, `snapshot().vipBubbles` kosong meski VIP berkomentar (label VIP tetap aktif di bundaran).
- [ ] Tambah/perbarui unit test di `tests/dashboard-multigame.test.ts`:
  - [ ] Verifikasi sidebar memiliki tab khusus `3. Interaksi & S.A.N.J.U.N.G.` terpisah dari `2. Gameplay`.
  - [ ] Verifikasi judul kartu `2. Gameplay` seragam (`Aturan Gameplay (tanpa reset)`) di Warung Bakso maupun Panjat Pinang.
  - [ ] Verifikasi `apps/dashboard/index.tsx` terjaga `< 900` baris (modularisasi berhasil) dan tidak ada CSS stretched checkbox.
- [ ] Jalankan tes baru untuk memastikan gagal (*Red*) sebelum implementasi.

### Fase 3: Modifikasi Kode (Backend, Kontrak, Modularisasi Dashboard & Renderer)
- [ ] **Kontrak & Preset (`packages/client/panjat-pinang.ts`, `games/panjat-pinang/preset.ts`)**:
  - [ ] Tambah tipe & validator `turnLimitSec`, `oilScale`, `vipShieldSec`, `vipBubblesEnabled`, `autoCam`, dan `interaction` pada `PanjatPreset` & `PanjatLiveRules`.
  - [ ] Ekspos `vipBubblesEnabled` & `interaction` pada `PanjatState`.
- [ ] **Logika Live Panjat Pinang (`games/panjat-pinang/play.ts`, `apps/server/tts-panjat.ts`, `apps/renderer-panjat/index.ts`)**:
  - [ ] Terapkan `turnLimitSec`, `oilScale`, `vipShieldSec`, `vipBubblesEnabled` secara real-time di `play.ts` (jaga `< 920` baris).
  - [ ] Terapkan `interaction.mcEnabled`, `interaction.turnWarningTts`, `interaction.idleCallSec`, dan `interaction.queueCueCooldownSec` di `apps/server/tts-panjat.ts`.
  - [ ] Sinkronkan `vipBubblesEnabled` di `apps/renderer-panjat/index.ts`.
- [ ] **Modularisasi & Standarisasi Dashboard (`apps/dashboard/`)**:
  - [ ] Buat `apps/dashboard/components/panjat-gameplay-panel.tsx` (judul **`Aturan Gameplay (tanpa reset)`**, 8 opsi live Panjat Pinang, sinkron seketika ke state `operator` sesuai `CHANGE-IMPACT-GATE` #2).
  - [ ] Buat `apps/dashboard/components/sanjung-interaction-panel.tsx` (menampung panel khusus `3. Interaksi & S.A.N.J.U.N.G.` untuk **Panjat Pinang** maupun **Warung Bakso V5**).
  - [ ] Perbarui `apps/dashboard/index.tsx`:
    - [ ] Tambah tab `sanjung` (`3. Interaksi & S.A.N.J.U.N.G.`) dan geser penomoran rapi (`4. Audio & Cuaca`, `5. Siaran LIVE`, `6. Simulator & Pantau`).
    - [ ] Seragamkan judul kartu `2. Gameplay` menjadi **`Aturan Gameplay (tanpa reset)`** untuk semua `gameId`.
    - [ ] Pindahkan blok S.A.N.J.U.N.G. Warung Bakso dari tab `2. Gameplay` ke tab `3. Interaksi & S.A.N.J.U.N.G.` dan pastikan `index.tsx` menyusut menjadi `< 850` baris.

### Fase 4: Validasi Lintas-Lapisan (`CHANGE-IMPACT-GATE`)
- [ ] Jalankan `npm run check` (`tsc --noEmit`) — 0 error.
- [ ] Jalankan `npm run build` (`node scripts/build.mjs`) — lulus tanpa error.
- [ ] Jalankan `node --experimental-strip-types --test tests/panjat-*.test.ts tests/dashboard-multigame.test.ts tests/dashboard.test.ts tests/packaging.test.ts` — lulus 100%.
- [ ] Jalankan `npm run audit:interactions -- panjat-pinang` — lulus 15/15.
- [ ] Cek metrik baris akhir semua berkas yang disentuh (`< 1.000` baris, `apps/dashboard/index.tsx` menyusut `< 850` baris).

### Fase 5: Update `STATUS.md`, Commit & Push ke `origin/dev`
- [ ] Perbarui `docs/STATUS.md` dengan fitur & bukti validasi terbaru.
- [ ] Commit seluruh perubahan ke branch `dev`, `git push origin dev`, dan verifikasi `git rev-parse HEAD` identik dengan `git ls-remote origin refs/heads/dev`.
