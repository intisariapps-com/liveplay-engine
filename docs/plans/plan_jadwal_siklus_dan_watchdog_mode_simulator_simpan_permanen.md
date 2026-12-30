# Rencana Kerja — Jadwal Siklus LIVE & Auto End saat Sepi untuk Mode Simulator + Simpan Permanen SQLite

> **Status:** Menunggu persetujuan pemilik (*Review Gate*) sebelum modifikasi kode.  
> **Branch Kerja:** `dev` (basis stabil terkini @ `e884cb3`, sinkron 100% dengan `origin/dev`).  
> **Cakupan:** Memperluas **Modal Jadwal (`Atur jadwal loop...`)** dan **Tab `5. Siaran LIVE` (`live-studio-panel.tsx`)** agar seluruh konfigurasi Siklus LIVE & Auto End saat Sepi dapat **disimpan permanen ke SQLite** dan **dijalankan/diuji penuh di Mode Simulator** tanpa memerlukan koneksi TikFinity LIVE nyata maupun TikTok LIVE Studio.

---

## 1. Konteks, Analisa Gambar 1 & Gambar 2, serta Akar Masalah (*RCA*)

### Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline*)
- Backend **Flexible Live Cycle** (`apps/server/live-cycle.ts`) dan **Viewer Watchdog — Auto End LIVE saat Sepi** (`apps/server/viewer-watchdog.ts`) sudah aktif di `dev`, termasuk endpoint `POST /api/live-cycle/arm`, `/status`, `/stop`, serta dukungan frame simulasi `roomUser` di `POST /api/simulate/tikfinity` (`apps/server/live-routes.ts`).
- Namun saat ini seluruh fitur tersebut **masih berorientasi LIVE nyata (TikFinity + TikTok LIVE Studio)** dan **belum tersimpan permanen di SQLite**.

### Temuan Analisa Gambar 1 (Modal `Atur jadwal loop...` — `live-cycle-modal.tsx`)
1. **Belum ada penyimpanan permanen (`Simpan konfigurasi`):** Saat ini modal hanya memiliki aksi *Arm / Jalankan* di memori (RAM). Jika modal ditutup tanpa *arm*, halaman di-refresh, atau server di-restart, seluruh setelan `Auto End LIVE saat Sepi` (Cek 1/2/3, preset menit, aksi setelah auto-end, jeda khusus) **kembali ke default**.
2. **Belum ada Mode Eksekusi Simulator (*Dry-Run / Simulator Mode*):** Watchdog masih mensyaratkan data penonton dari TikFinity (bila > 2 menit tidak ada `roomUser`, watchdog masuk `stale` dan tidak pernah mengeksekusi Cek 1/2/3), serta `live-cycle.ts` memanggil `startLive()`/`endLive()` ke TikTok LIVE Studio secara wajib.
3. **Belum ada Preset Uji Cepat Simulator:** Preset tercepat saat ini `5 / 10 / 15 mnt`, terlalu lama jika operator ingin menguji alur penuh Cek 1 → Cek 2 → Cek 3 di Mode Simulator (butuh preset uji cepat `1 / 2 / 3 mnt` khusus Simulator).

### Temuan Analisa Gambar 2 (Tab `5. Siaran LIVE` — `live-studio-panel.tsx`)
1. **Status Jadwal Tersimpan Tidak Tampil:** Saat `Siklus LIVE: OFF`, panel hanya menulis *"Siklus belum dijalankan"* — tidak menampilkan ringkasan konfigurasi tersimpan (mode jadwal, jumlah sesi, status `Auto End saat Sepi`, dan target `Simulator` vs `LIVE Nyata`) serta belum ada tombol cepat **`▶ Jalankan Siklus Tersimpan`** langsung dari Tab `5. Siaran LIVE`.
2. **Tidak Ada Kontrol Simulasi Penonton (`roomUser`) di Tab `5. Siaran LIVE`:** Ketika `① Sumber: Simulator ✓`, operator belum punya panel simulasi angka penonton (mis. `0` / `3` / `7` / `15` penonton + heartbeat otomatis tiap 30 detik agar tidak *stale*) untuk menguji transisi Cek 1 → Cek 2 → Cek 3 (termasuk *recovery* saat penonton naik kembali) secara real-time!

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (`< 1000`) | Estimasi Dampak | Strategi Kepatuhan 1.000 Baris |
| :--- | :---: | :---: | :---: | :--- |
| `apps/server/live-cycle.ts` | 430 | 570 | `+40` baris | Aman (`~470` baris) — tambah opsi `executionMode: 'live-studio' \| 'simulator'` (skip panggilan LIVE Studio saat simulator, tetap jalankan siklus sesi & watchdog) |
| `apps/server/viewer-watchdog.ts` | 368 | 632 | `+20` baris | Aman (`~388` baris) — dukung preset uji cepat simulator (`1/2/3 mnt`) & flag `source: 'simulator' \| 'tikfinity'` |
| `apps/server/live-routes.ts` | 217 | 783 | `+65` baris | Aman (`~282` baris) — tambah `POST /api/live-cycle/save` + persistensi SQLite `live-cycle/config-v1` + kirim `savedConfig` di `/api/live-cycle/status` |
| `apps/server/index.ts` | 978 | 22 | `+2` baris | **Waspada (`<= 980`):** hanya oper referensi `db` ke `registerLiveControlRoutes` (semua logika simpan/muat ditaruh di `live-routes.ts`!) |
| `apps/dashboard/components/live-studio-panel.tsx` | 200 | 800 | `+85` baris | Aman (`~285` baris) — tambah kartu ringkasan konfigurasi tersimpan, tombol `▶ Jalankan Jadwal Tersimpan`, & panel mini **Simulasi Penonton (`roomUser`)** khusus saat `Sumber: Simulator` |
| `apps/dashboard/components/live-cycle-modal.tsx` | 565 | 435 | `+55` baris | Aman (`~620` baris) — muat `savedConfig` dari server, tambah tombol **`💾 Simpan Jadwal`** (tanpa harus langsung arm), pilihan mode **LIVE Studio vs Simulator**, & preset `1 / 2 / 3 mnt (Uji Simulator)` |

> Seluruh berkas tetap jauh di bawah batas mutlak 1.000 baris, dan `apps/server/index.ts` dijaga ketat `<= 980` baris.

---

## 3. Arsitektur & Diagram Alur Perubahan

```mermaid
flowchart TD
    subgraph UI["Dashboard · Tab 5. Siaran LIVE & Modal Jadwal"]
        M1["Modal Atur Jadwal Loop (live-cycle-modal.tsx)"]
        M1 -->|"Klik 💾 Simpan Jadwal"| API_SAVE["POST /api/live-cycle/save"]
        M1 -->|"Klik ▶ Simpan & Jalankan"| API_ARM["POST /api/live-cycle/arm (juga auto-save)"]
        P1["Tab 5. Siaran LIVE (live-studio-panel.tsx)"]
        P1 -->|"Tampilkan ringkasan jadwal tersimpan"| API_STAT["POST /api/live-cycle/status"]
        P1 -->|"Mode Simulator: Panel Penonton (0 / 3 / 7 / 15 + Heartbeat)"| API_SIM["POST /api/simulate/tikfinity (roomUser)"]
    end

    subgraph SERVER["Server & SQLite (live-routes.ts, live-cycle.ts, viewer-watchdog.ts)"]
        API_SAVE --> DB[("SQLite presets\nkey: live-cycle/config-v1")]
        API_ARM --> DB
        DB -->|"Muat otomatis saat boot & buka modal"| API_STAT
        API_ARM --> LC["LiveCycle (executionMode: live-studio | simulator)"]
        API_SIM --> WD["ViewerWatchdog (Cek 1 -> Cek 2 -> Cek 3)"]
        LC <--> WD
        LC -->|"Mode Simulator"| SIM_ACT["Start/End Sesi Game Lokal + TTS Watchdog\n(Tanpa sentuh TikTok LIVE Studio)"]
        LC -->|"Mode LIVE Nyata"| LIVE_ACT["Start/End Sesi + TikTok LIVE Studio (Port 28189)"]
    end
```

---

## 4. Checklist Eksekusi Detail Bertingkat (TODO)

### Fase 1 — Sinkronisasi Dokumentasi SRS (Sebelum Edit Kode)
- [ ] Perbarui `docs/srs/03-dashboard-live-cycle-coins.md`:
  - Dokumentasikan persistensi SQLite `live-cycle/config-v1` & endpoint `POST /api/live-cycle/save`.
  - Dokumentasikan `executionMode: 'live-studio' | 'simulator'` pada Siklus LIVE + Viewer Watchdog (termasuk preset uji cepat `1 / 2 / 3 mnt` dan panel simulasi penonton `roomUser` di Tab `5. Siaran LIVE`).
- [ ] Commit & push pembaruan SRS ke `origin/dev` (`docs(srs): ...`).

### Fase 2 — TDD Pre-Flight (Tulis Tes Perilaku Dahulu)
- [ ] Tambah tes di `tests/live-cycle-server.test.ts` & `tests/viewer-watchdog.test.ts`:
  - Verifikasi `POST /api/live-cycle/save` menyimpan seluruh konfigurasi jadwal + `lowViewerPolicy` + `executionMode` ke SQLite dan tetap terbaca ulang setelah server dibuat ulang (*restart persistence*).
  - Verifikasi `executionMode: 'simulator'` menjalankan siklus sesi (`start` → `watchdog Cek 1/2/3` → `end/rest` → `sesi berikutnya`) **100% tanpa memanggil TikTok LIVE Studio**.
  - Verifikasi `POST /api/simulate/tikfinity` (`roomUser`) menyuplai angka penonton ke watchdog, memicu Cek 1 → Cek 2 → Cek 3 saat sepi, dan otomatis membatalkan (*recovery*) saat angka penonton simulasi dinaikkan.

### Fase 3 — Implementasi Kode Bertahap
- [ ] **Backend Persistensi & Mode Simulator (`apps/server/live-routes.ts`, `live-cycle.ts`, `viewer-watchdog.ts`, `index.ts`):**
  - [ ] Tambah `executionMode?: 'live-studio' | 'simulator'` di `live-cycle.ts` (bila `'simulator'`, lewati `liveStudio.startLive`/`endLive` & *preflight* LIVE Studio, tetapi tetap jalankan `session.start()`, `session.end()`, `performGameSwitch()`, dan `viewerWatchdog` secara penuh).
  - [ ] Tambah persistensi SQLite (`presets` key `live-cycle/config-v1`) & endpoint `POST /api/live-cycle/save` di `live-routes.ts` (juga otomatis menyimpan saat `/api/live-cycle/arm` sukses), serta kembalikan `savedConfig` di `POST /api/live-cycle/status`.
  - [ ] Izinkan menit uji cepat (`min: 1`) pada `viewer-watchdog.ts` & pastikan catatan log terminal menampilkan `[Watchdog · Simulator]` saat di mode simulator.
- [ ] **UI Modal Jadwal (`apps/dashboard/components/live-cycle-modal.tsx`):**
  - [ ] Hydrate nilai form otomatis dari `savedConfig` saat modal dibuka (tidak reset ke default).
  - [ ] Tambah pilihan **Mode Eksekusi (`Mode LIVE Nyata (TikTok LIVE Studio)` vs `Mode Simulator (Uji Lokal Tanpa LIVE Studio)`)** — otomatis default ke `Simulator` bila sumber server sedang `Simulator`.
  - [ ] Tambah preset cepat **`1 / 2 / 3 mnt (Uji Simulator)`** di sebelah preset `5/10/15`, `10/20/30`, `15/30/45`.
  - [ ] Tambah tombol **`💾 Simpan Jadwal`** (memanggil `/api/live-cycle/save`) di samping tombol **`▶ Simpan & Jalankan Siklus`**.
- [ ] **UI Tab `5. Siaran LIVE` (`apps/dashboard/components/live-studio-panel.tsx`):**
  - [ ] Tampilkan **Ringkasan Jadwal Tersimpan** (mode jadwal, jumlah sesi, target `Simulator`/`LIVE Studio`, status `Auto End saat Sepi` Cek 1/2/3) dan tombol cepat **`▶ Jalankan Jadwal Tersimpan`** langsung dari Tab `5. Siaran LIVE`.
  - [ ] Saat `Sumber: Simulator`, tampilkan blok kompak **🧪 Simulasi Penonton Watchdog (`roomUser`)** dengan tombol cepat (`0`, `3`, `7`, `15` penonton) + indikator status Watchdog live (`Menunggu` / `Cek 1` / `Cek 2` / `Recovery` / `Auto End`) serta auto-heartbeat 30 detik agar tidak *stale* selama pengujian.

### Fase 4 — Validasi Menyeluruh
- [ ] Jalankan `npx tsc --noEmit` (`0` error) dan `node scripts/build.mjs` (`EXIT 0`).
- [ ] Jalankan `tests/live-cycle*.test.ts`, `tests/viewer-watchdog.test.ts`, `tests/dashboard-multigame.test.ts`, dan `tests/packaging.test.ts` (lulus 100%, termasuk proteksi CSS checkbox *Anti-Stretched Input*).
- [ ] Pastikan `apps/server/index.ts <= 985` baris dan seluruh berkas lain `< 1.000` baris.

### Fase 5 — Finalisasi, Dokumentasi & Sinkronisasi
- [ ] Perbarui `docs/STATUS.md` dengan bukti tes aktual.
- [ ] Commit & push ke `origin/dev`, verifikasi `git rev-parse HEAD` == `git ls-remote origin refs/heads/dev`.
