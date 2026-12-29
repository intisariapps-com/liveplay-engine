# Plan Detail & SRS `S26`: Alur Setup Dashboard 1→5 & Pencatatan Jumlah Koin Hari Ini (*Daily Coin Ledger*)

> **Branch Kerja:** `dev` (`575edcd`)  
> **Status:** Menunggu Review & Persetujuan Pemilik (*Pre-Execution*)  
> **Referensi SRS:** `docs/SRS.md` (Bagian `S26`) & `docs/SRS-SYSTEM-BLUEPRINT.md`

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline*)

### Baseline Saat Ini
- Dashboard sudah memakai 3 grup sidebar, pratinjau `9:16` pas atas–bawah, kamera 4 mode permanen, 3 mode tautan siaran (`local-https` / `quick` / `named`) tersimpan permanen, katalog gift 6-Tier (`1–44.999 koin`), serta `DRIFT-01` s/d `DRIFT-07` sudah lulus 433/433 unit test (`575edcd`).

### Akar Masalah (*RCA*) yang Diatasi oleh `S26`
1. **Urutan Menu Belum Mengikuti Alur Kerja Nyata Operator:**
   - Saat ini `Sumber & Tunnel` (yang **wajib** disetup sebelum menekan `Mulai`) berada di paling bawah, sementara `Interaksi` (yang terkunci saat mode TikFinity LIVE) berada di paling atas.
   - Tidak ada indikator kesiapan (*readiness dot*) di sidebar maupun ringkasan 3 langkah (*Preflight*) di `Siaran LIVE`, dan label `"Warung Bakso Nusa..."` masih terpotong.
2. **Jumlah Koin Hari Ini Hilang Saat Reset/Switch & Tidak Terlihat di Semua Tab:**
   - `coinStats` saat ini hanya disimpan di **RAM per sesi** (`games/*/play.ts`), sehingga angka koin langsung kembali `0` saat `Reset`, pindah game, ganti ronde Siklus LIVE, atau restart server.
   - Kartu koin (`coin-strip`) hanya tampil di dalam tab `📡 Siaran LIVE`, sehingga tidak terlihat saat operator berada di tab lain.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (<1000) | Strategi & Estimasi Dampak | Status |
| :--- | :---: | :---: | :--- | :---: |
| `apps/server/daily-coins.ts` | *Baru (0)* | 1.000 | Modul SQLite **Daily Coin Ledger** (tabel `daily_coin_ledger` + deduplikasi `event_id` per tanggal lokal & sumber) (**~115 baris**) | ✅ Aman |
| `apps/server/index.ts` | **909** | **91** ⚠️ | Hubungkan `dailyCoins.record()` pada event `GIFT` diterima & ekspos `dailyCoins` di `/api/operator` (**~928 baris**) | ✅ Aman (<950) |
| `apps/dashboard/components/live-studio-panel.tsx` | 177 | 823 | Tambah **Bar Preflight 3 Langkah** (klik langsung loncat ke tab terkait) + **Kartu Koin Sesi vs Koin Hari Ini** (**~235 baris**) | ✅ Aman |
| `apps/dashboard/index.tsx` | **883** | **117** ⚠️ | Susun ulang urutan sidebar `1→5` + titik status + **Pil Koin Hari Ini permanen di Header Atas** (**~895 baris**) | ✅ Aman (<950) |
| `apps/dashboard/games/registry-meta.ts` | 42 | 958 | Tambah `shortTitle` (`Warung Bakso`, `Panjat Pinang`) agar 0 huruf terpotong di sidebar (**~50 baris**) | ✅ Aman |
| `apps/dashboard/config.ts` | 206 | 794 | Tambah tipe `DailyCoinsDto` pada `Operator` (**~218 baris**) | ✅ Aman |
| `apps/dashboard/theme.css` | 236 | 764 | Tambah gaya pil koin header, readiness dot sidebar, & bar preflight 3 langkah (**~255 baris**) | ✅ Aman |
| `packaging/stage.ts` | 29 | 971 | Daftarkan `'apps/server/daily-coins.ts'` ke manifest runtime (**29 baris**) | ✅ Aman |
| `tests/daily-coins.test.ts` | *Baru (0)* | 1.000 | Suite TDD isolasi sumber (`tikfinity` vs `simulator`), deduplikasi, lintas-game, & persisten lintas restart (**~95 baris**) | ✅ Aman |

---

## 3. Arsitektur Alur Dashboard 1→5 & Penyimpanan Koin Hari Ini

### A. Alur Kerja Operator (Atas → Bawah) & Posisi Tampil Koin

```mermaid
flowchart LR
    subgraph HEADER["🔝 HEADER ATAS (Selalu Terlihat di Semua Tab)"]
        H1["LivePlay Badge & Game Aktif"]
        H2["🪙 PIL KOIN HARI INI (Permanen)<br/>LIVE: X koin · atau Simulasi: Y koin<br/>(Klik → lompat ke Siaran LIVE)"]
        H3["Status Tunnel / LIVE Studio / Server"]
    end

    subgraph FLOW["📋 ALUR SIDEBAR KIRI (Atas → Bawah)"]
        G0["1. PILIH GAME<br/>🍜 Warung Bakso | 🎋 Panjat Pinang"]
        G1["2. PERSIAPAN (Sebelum Mulai)<br/>🔌 1. Koneksi & Link (●)<br/>⚙️ 2. Gameplay<br/>🔊 3. Audio & Cuaca (●)"]
        G2["3. OPERASIONAL (Saat Berjalan)<br/>📡 4. Siaran LIVE (LIVE/LOOP/OFF)<br/>🎮 5. Simulator & Pantau"]
        G0 --> G1 --> G2
    end

    subgraph STORAGE["💾 PERSISTENSI KOIN HARI INI (settings.db)"]
        EV["Event GIFT diterima<br/>(TikFinity / Simulator)"] --> DEDUP["Deduplikasi<br/>(date_local, source, game_id, event_id)"]
        DEDUP --> LEDGER["Tabel SQLite daily_coin_ledger<br/>Tahan Reset · Tahan Switch Game · Tahan Restart"]
        LEDGER -->|POST /api/operator| HEADER
        LEDGER -->|Rincian Per Game + Sesi| G2
    end
```

### B. Spesifikasi Penyimpanan & Posisi Koin Hari Ini (`S26`)
1. **Lokasi Penyimpanan Permanen (`settings.db` lokal — diabaikan Git):**
   - **Tabel `daily_coin_ledger`:** `PRIMARY KEY (date_local, source, game_id)` menyimpan `total_coins`, `verified_coins`, `gift_count`, `gift_events`, `top_gift_name`, `top_gift_coins`, `updated_at`.
   - **Tabel `daily_coin_events`:** `PRIMARY KEY (date_local, source, game_id, event_id)` mencegah penghitungan ganda saat reconnect/replay (retensi otomatis 30 hari).
   - **Zona Waktu:** `date_local` memakai tanggal lokal komputer (`YYYY-MM-DD`) sehingga angka otomatis mulai baru setiap pergantian hari pukul `00:00` lokal.
   - **Isolasi Mutlak Sumber:** Koin **`tikfinity` (LIVE nyata)** dipisahkan secara mutlak dari koin **`simulator` (uji coba)** — tidak pernah bercampur.
   - **Anonimitas:** Tidak menyimpan `user_id` atau `username` penonton; hanya agregat koin, jumlah gift, dan nama gift tertinggi.
2. **2 Posisi Tampil Koin yang Selalu Jelas:**
   - **Posisi 1 — Header Navigasi Atas (Global Permanen, Terlihat di SEMUA Tab 1→5):**
     - Menampilkan **`🪙 Hari ini: 1.250 koin`** (saat mode `tikfinity`) atau **`🪙 Simulasi hari ini: 450 koin`** (saat mode `simulator`).
     - Bisa diklik dari tab mana pun untuk langsung membuka rincian lengkap di tab `📡 4. Siaran LIVE`.
   - **Posisi 2 — Tab `📡 4. Siaran LIVE` (Kartu Rincian 2-Baris):**
     - **Baris Sesi Aktif:** Koin Sesi Ini · Gift Sesi · Top Gift Sesi.
     - **Baris Hari Ini (SQLite · `YYYY-MM-DD`):** Total Koin Hari Ini (semua game) · Total Gift Hari Ini · Top Gift Hari Ini + rincian singkat per game (`Warung Bakso` / `Panjat Pinang`).
3. **Bar Preflight 3 Langkah di Tab `📡 4. Siaran LIVE`:**
   - Menampilkan 3 pil status interaktif tepat di atas `Kontrol TikTok LIVE`:
     1. `① Sumber` (`Simulator` / `TikFinity :21213 Terhubung` / `Belum terhubung`) → klik loncat ke tab `1. Koneksi & Link`.
     2. `② Tautan` (`HTTPS Lokal Aktif` / `Tunnel Siap` / `Belum siap`) → klik loncat ke tab `1. Koneksi & Link`.
     3. `③ LIVE Studio` (`Offline Siap` / `LIVE Aktif` / `Belum terdeteksi`) → klik jalankan `Perbarui status`.

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi & Spesifikasi (SRS)
- [x] **1.1** Tambahkan spesifikasi `S26` (Alur Dashboard 1→5 & Daily Coin Ledger) ke `docs/SRS.md`.
- [x] **1.2** Arsipkan rencana kerja ke `docs/plans/plan_alur_dashboard_dan_koin_harian.md`, commit & push ke `origin/dev`.

### Fase 2: TDD Pre-Flight (Tulis Tes Gagal Dahulu)
- [ ] **2.1** Buat `tests/daily-coins.test.ts` (TDD — amati gagal dulu sebelum `apps/server/daily-coins.ts` dibuat):
  - Akumulasi koin lintas game (`warung-bakso` + `panjat-pinang`) pada tanggal yang sama.
  - Isolasi mutlak `tikfinity` vs `simulator` (simulasi tidak menambah angka LIVE).
  - Deduplikasi `event_id` (event duplikat tidak dihitung dua kali).
  - Persistensi tahan `Reset`, tahan `switchGame`, dan tahan buka-ulang database SQLite.
  - Pergantian tanggal lokal otomatis memulai hari baru tanpa menghapus arsip hari sebelumnya.

### Fase 3: Implementasi Modular (`< 1.000` Baris & `CHANGE-IMPACT-GATE` 6 Lapisan)
- [ ] **3.1** Buat `apps/server/daily-coins.ts` (`createDailyCoinStore(db)`) dan daftarkan di `packaging/stage.ts`.
- [ ] **3.2** Integrasikan `dailyCoins` ke `apps/server/index.ts` (catat setiap event `GIFT` yang `accepted` memakai koin ter-resolve dari `resolveTikTokGift`, dan kirim ringkasan `dailyCoins` di `POST /api/operator`).
- [ ] **3.3** Perbarui `apps/dashboard/config.ts` (`DailyCoinsDto`) dan `apps/dashboard/games/registry-meta.ts` (`shortTitle`: `Warung Bakso`, `Panjat Pinang`).
- [ ] **3.4** Perbarui `apps/dashboard/index.tsx`, `apps/dashboard/components/live-studio-panel.tsx`, dan `apps/dashboard/theme.css`:
  - Urutkan sidebar menjadi alur **1→5** (`1. Koneksi & Link`, `2. Gameplay`, `3. Audio & Cuaca`, `4. Siaran LIVE`, `5. Simulator & Pantau`) + titik kesiapan (`●`).
  - Tambahkan **Pil Koin Hari Ini** permanen di `<header><nav>` (selalu terlihat di semua tab, klik menuju `4. Siaran LIVE`).
  - Tambahkan **Bar Preflight 3 Langkah** + **Kartu Koin Hari Ini vs Sesi Ini** di tab `4. Siaran LIVE`.

### Fase 4: Validasi & Pengujian Menyeluruh
- [ ] **4.1** Verifikasi `tsc --noEmit` (**0 error**).
- [ ] **4.2** Verifikasi `node scripts/build.mjs` (**EXIT 0**).
- [ ] **4.3** Verifikasi `node --test tests/daily-coins.test.ts tests/packaging.test.ts tests/dashboard-multigame.test.ts` & seluruh suite `tests/*.test.ts` (**100% lulus**).
- [ ] **4.4** Cek kepatuhan batas `< 1.000` baris seluruh berkas yang disentuh & perbarui `docs/STATUS.md`.

### Fase 5: Final Commit & Push Terverifikasi
- [ ] **5.1** Commit ke branch `dev`, push ke `origin/dev`, dan verifikasi `git rev-parse HEAD` === `git ls-remote origin refs/heads/dev`.
