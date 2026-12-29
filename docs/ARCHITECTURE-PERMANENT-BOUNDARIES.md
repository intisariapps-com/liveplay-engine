# Pemetaan Permanen Arsitektur LivePlay (Engine Core vs Game Plugin)

> **Status:** Dokumen Patokan Permanen (berlaku untuk `warung-bakso`, `panjat-pinang`, dan seluruh `gameId` mendatang).  
> **Audit Terakhir:** 29 Desember 2026 (`dev` @ `9e0ea4c`).

---

## 1. Batas Tegas: TETAP SAMA vs BERBEDA

### A. WAJIB TETAP SAMA di Semua Game (*Engine Core Permanen*)
Tidak boleh diduplikasi per game dan tidak boleh dibatasi pada satu `gameId`:
1. **Lifecycle Sesi:** `ready → running → paused → closing → closed`, durasi sesi, tombol `Mulai/Jeda/Reset/Tutup 30d`, dan WS `/ws` + `/game` & `/game.html` (`Cache-Control: no-store`).
2. **Kontrol TikTok LIVE & Siklus LIVE Terjadwal:** Status Stream Deck, `Mulai LIVE`, `Akhiri LIVE saja`, dan `Jadwal Loop` (`local-https` / `tunnel`).
3. **Katalog Gift 6-Tier Psikologi Saweran & `👑 Poin Gift` Tunggal:** `packages/game-sdk/gift-catalog.ts` (`1–44.999 koin`, `T1–T6`, berbasis `daftar-gift-tiktok-koin.md`), 1 pilihan tunggal `Poin Gift`, Coin Strip global, dan menu publik ringkas 6 kartu FYP-Safe.
4. **Sumber Interaksi & Keamanan:** Mode `simulator` / `tikfinity`, port WebSocket, diagnostik frame/event anonim, HTTPS lokal (`mkcert`), Quick/Named Tunnel, dan token operator loopback.
5. **TTS Multi-Provider & Evaluasi:** `Azure AI Speech` / `Neural Edge` / `Browser`, penyimpanan API Key terenkripsi lokal, UI kolom suara dinamis sesuai `ttsRoles`, `chat-eval` anonim, dan Recorder 9:16.
6. **Dashboard Shell, Kamera Pratinjau 4 Mode, & Fallback Workspace:** Sidebar 3 grup (`Pilih Game`, `Menu Game`, `Siaran & Sistem`), pratinjau `9:16` (`?preview=1`) dengan bar kamera permanen 4 mode (`Auto | Wide 3D | Hero | Orbit` via `liveplay:camera-mode`), dan `GenericGameWorkspace` otomatis bagi `gameId` baru.

### B. PERLU BERBEDA per Game (*Game Plugin*)
Ditempatkan terisolasi di `games/<gameId>/` dan `apps/renderer-<game>/`:
1. **Dunia 3D, Aset, & Kamera Khusus Game.**
2. **Mekanika Gameplay & State Unik** (mis. Warung: meja/masak/mangkuk/NPC; Panjat: tiang 15m/oli/cliffhanger/antrean pemanjat).
3. **Perintah Chat & Interaksi Tema** (Warung: `BAKSO/PEDAS/JUMBO/BERSIH/JOGET`; Panjat: `PINANG/NAIK/LICIN/KAPUR`).
4. **Mapping Efek 6-Tier Gift (`T1`–`T6`):** Input tier seragam, tetapi animasi 3D, teks efek, dan SFX/TTS disesuaikan dengan tema game.
5. **Peran Suara (`ttsRoles`) & Bank Dialog/Phrases.**
6. **Widget HUD Tema & Pengaturan Gameplay Khusus.**

---

## 2. Daftar Bug & Inkonsistensi Aktual yang Wajib Dibereskan

| # | Tingkat | Lokasi Kode Aktual | Masalah & Dampak | Target Perbaikan Permanen |
| :-: | :---: | :--- | :--- | :--- |
| **1** | 🔴 Kritis | `apps/server/index.ts` (L741, L758, L772–786, L884) | `/api/live-studio/*` & `/api/live-cycle/*` masih menolak `gameId !== 'warung-bakso'` dengan `HTTP 409`, padahal UI Dashboard sudah tampil di semua game. | Hapus guard `warung-bakso`, aktifkan untuk semua `gameId`, dan ekstrak ke `apps/server/live-routes.ts`. |
| **2** | 🟠 Tinggi | `apps/server/index.ts` (L18–25, L502, L562, L599) | Server masih mengimpor langsung modul `warung-bakso` dan mengecek `gameId === 'panjat-pinang'` untuk TTS. | Pindahkan hook TTS & kapabilitas ke `RegisteredGame` di `games/registry.ts`. |
| **3** | 🟠 Tinggi | `apps/dashboard/simulator.ts` (L2), `games/*/play.ts`, `games/*/gifts.ts` | Masih tersisa cabang `v3-legacy` / `v1-legacy` dan impor `V3_GIFTS` di `simulator.ts`. | Hapus total cabang legacy; arahkan `simulator.ts` ke `packages/game-sdk/gift-catalog.ts`. |
| **4** | 🟡 Sedang | `apps/dashboard/{index.tsx,settings.tsx,config.ts}` | Masih ada percabangan `gameId === 'warung-bakso'` untuk label tutup, kamera pratinjau, dan `CoreSettingsPanel`. | Deklarasikan `capabilities` di `games/registry.ts` dan baca dinamis dari `/api/operator`. |
| **5** | 🟡 Sedang | `warung-bakso/play.ts` (980), `server/index.ts` (972), `dashboard/index.tsx` (878), `panjat-pinang/play.ts` (851) | 4 berkas mendekati batas keras 1.000 baris. | Modularisasi bersamaan dengan pembersihan legacy & ekstraksi `live-routes.ts`. |

---

## 3. Urutan Eksekusi Pemanenkan
1. **Tahap 1:** Perbaiki Bug Kritis #1 (`live-routes.ts` multi-game untuk semua `gameId`) + tes TDD `tests/live-cycle-server.test.ts`.
2. **Tahap 2:** Tambah kontrak `capabilities` di `games/registry.ts` dan hapus seluruh hardcode `warung-bakso` di `apps/dashboard/` & `apps/server/`.
3. **Tahap 3:** Hapus cabang `v3-legacy` / `v1-legacy` di `games/*/play.ts` agar semua berkas aman di bawah 850 baris dan 100% memakai katalog gift 6-Tier tunggal.
4. **Tahap 4:** Validasi penuh (`tsc --noEmit`, `build`, seluruh unit test, `audit:interactions` kedua game) lalu siapkan UAT untuk merge ke `main`.
