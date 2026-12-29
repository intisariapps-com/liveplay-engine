# Panjat Pinang 04 — Visual 3D Arena 17-an, Kamera 4-Mode & Safe Zone HP `9:19.5`

> **Sumber Kode:** `apps/renderer-panjat/index.ts`, `arena.ts`, `pole.ts`, `climber.ts`, `comedy-props.ts`, `effects.ts`, `camera.ts`, `hud.ts`, `hype-hud.ts`, `style.css`, `packages/game-sdk/tiktok-safe-zone.ts`  
> **ID Spesifikasi:** `S25-CAM-4MODE`, `TIKTOK-1080x1920`, `PP-SAFE-ZONE`

---

## 1. Arena 3D 17-an & Efek Kapur 3D
- **Tiang Pinang `15m` (`pole.ts`):** Dilengkapi bendera merah-putih, lingkaran hadiah puncak, dan efek kilau oli sesuai `oilLevel`.
- **Pemanjat & Warga Desa (`climber.ts`, `arena.ts`):** Animasi memanjat, bergelantung 1 tangan (*Cliffhanger*), cipratan lumpur (`FAIL_SPLASH`), perayaan puncak (`WIN_SUMMIT`), dan efek **Kapur 3D** (`comedy-props.ts`).

## 2. Kamera 4-Mode Sinkron Real-Time ke LIVE Studio (`POST /api/camera`)
- Mendukung 4 mode permanen (`Auto | Wide 3D | Hero | Orbit`) via `POST /api/camera` → WebSocket `cameraMode` ke **Pratinjau Dashboard maupun Browser Source TikTok LIVE Studio**.

## 3. Standar Kanvas `1080×1920` & Safe Zone HP `9:19.5` (`style.css`)
- **Pemasangan LIVE Studio:** Browser Source penuh **`1080 × 1920`** (`X: 0, Y: 0`, Non-Admin); mendukung garis bantu visual sementara via `?safezone=1` (`mountSafeZoneGuideIfRequested`).
- **Kalibrasi Zona Aman HP (`9:19.5`):**
  - **Atas (`0%–13.5%`):** Kosong untuk profil host + `Peringkat Harian / Galeri` TikTok.
  - **Fase & Papan HUD Atas (`top >= 13.6%`, margin kiri-kanan `6%`):** `.pp-phase` di `top: 13.6%`, `.pp-hype-hud` / `.pp-gifts` di `left: 6%; right: 6%` (aman dari crop layar HP panjang).
  - **Meteran Ketinggian `0–15m` (Kanan-Tengah):** `right: 6%` (tidak terpotong tepi kanan HP).
  - **Papan Juara (`.pp-hof-card`):** `left: 6%` di atas area komentar (`top: 46%`).
  - **Kartu Antrean & Jalur VIP (`.pp-queue`):** Dipatok di **KANAN-BAWAH (`right: 6%; bottom: 13%; width: 40%`)** — aman di atas bar bawah HP (`0%–12%`), sementara **kiri-bawah `100%` kosong** untuk kolom komentar TikTok LIVE.
