# Warung Bakso 04 — Visual 3D, Kamera 4-Mode, HUD 9:16 & Zona Aman

> **Sumber Kode:** `apps/renderer/index.ts`, `art.ts`, `tables.ts`, `chef.ts`, `sky-props.ts`, `weather.ts`, `stage-life.ts`, `camera.ts`, `hud.ts`, `hype-hud.ts`, `board.ts`, `layout.ts`, `safe-zone.ts`, `shop-text-bounds.ts`, `style.css`  
> **ID Spesifikasi:** `S15.0–S15.7`, `S20`, `S25-CAM-4MODE`, `WB-SAFE-ZONE`

---

## 1. Dunia 3D Warung Bakso (`art.ts`, `tables.ts`, `chef.ts`, `sky-props.ts`)

- **Rasio Kanvas Permanen:** Vertikal `9:16` (*portrait*) dioptimalkan untuk TikTok LIVE Studio Browser Source maupun pratinjau Dashboard.
- **Struktur Adegan:**
  - Gerobak & kanopi strip merah-putih **WARUNG BAKSO NUSANTARA** dengan papan nama 3D dan banner bawah kanopi (`shop-text-bounds.ts`).
  - Koki utama di balik gerobak (`chef.ts`) dengan panci kuah mengepul, mangkuk, dan botol saus/kecap.
  - 2 meja panjang ramping + 6 bangku kanan-kiri per meja (total 12 slot duduk `SEAT_COUNT = 12` di luar daun meja) serta piring/mangkuk dinamis per slot (`bowls` + `spilled`).
  - Langit, awan, matahari/bulan, bintang, dan pepohonan tepi (`sky-props.ts`, `weather.ts`).

---

## 2. Animasi Hidup (`S15.0–S15.7` — `stage-life.ts`, `chef.ts`)

| Kode | Elemen Hidup | Perilaku Visual |
| :---: | :--- | :--- |
| `S15.0` | Pernapasan & idle koki | Bobbing halus, kedipan, dan gerakan tangan saat mengaduk kuah |
| `S15.1` | Uap kuah panci | Partikel uap naik kontinu dari dandang bakso |
| `S15.2` | Gerak pelanggan | Ayunan jalan (`WALK_TO_QUEUE` / `WALK_TO_SEAT`), anggukan makan (`EATING`), lompat/joget emote |
| `S15.3` | Reaksi porsi pedas/jumbo | Efek uap merah/api & ukuran mangkuk jumbo |
| `S15.4` | Lingkungan & langit | Awan melayang, pepohonan bergoyang saat berangin, tetes hujan & kilat |
| `S15.5` | Lampu warung malam | Lampion/lampu menyala hangat otomatis saat suasana `malam` atau `nightparty` |
| `S15.6` | Aksen panggung | Properti hidup tepi warung agar sudut kanan-kiri tidak terasa statis |
| `S15.7` | Reaksi gift & FEVER | Koki salto saat Galaxy, sembur api saat Cabai, lampu berkedip saat FEVER 2× |

---

## 3. Sistem Kamera Permanen 4-Mode & Auto-Director (`camera.ts`)

Selaras kontrak permanen lintas game (`S25`), Warung Bakso menyediakan 4 tombol mode kamera di panel Pratinjau 9:16 + API `/api/camera`:

| Mode | Label UI | Perilaku Kamera |
| :--- | :--- | :--- |
| `auto` | **Auto** | **Auto-Director 3-Lapis** (berputar halus setiap ~13 detik bila `autoCam` aktif, dan otomatis *override* fokus ke momen gift/drama/closing). |
| `iso` | **Wide 3D** | Sudut isometrik penuh menampakkan seluruh kanopi, koki, antrean, dan 4 meja. |
| `chef` | **Hero** | *Close-up* ekspresif ke koki & dandang bakso di depan gerobak. |
| `orbit` | **Orbit** | Kamera mengorbit sinematik 360° mengelilingi warung. |

- **Sinkronisasi Real-Time ke LIVE Studio (`POST /api/camera` → WebSocket `cameraMode`):** Setiap klik tombol `Auto | Wide 3D | Hero | Orbit` di Dashboard mengirim `POST /api/camera` ke server, disimpan di state server (`cameraMode`), lalu di-broadcast lewat WebSocket ke **seluruh klien aktif** (termasuk Browser Source TikTok LIVE Studio dan Pratinjau 9:16 untuk semua game). Klien yang baru dibuka/refresh langsung menerima `cameraMode` terbaru saat handshake WebSocket.
- **Pelacakan ID Animasi di Terminal (`[Animasi]` & `[TTS]`):** Server mencatat `[Animasi] <id> | cam=<mode>` setiap kali aksi animasi dimulai (`gift:<key>`, `crown_coup:<eventId>`, `drama:<kind>#<id>`, `fever:2x`, `challenge:<status>`) serta melampirkan `anim=<id>` pada setiap baris log `[TTS] Klip neural siap` untuk pemetaan 1-ke-1 antara ucapan TTS dan animasi 3D.
- Saat gift `drone` (Sutradara 360°) aktif, kamera otomatis melakukan sapuan orbit dramatis lalu kembali ke mode semula.

---

## 4. HUD 9:16, Zona Aman TikTok & Batas Teks Kanopi (`safe-zone.ts`, `shop-text-bounds.ts`)

1. **Standar Kanvas TikTok LIVE Studio & Zona Aman HP `9:19.5` (`packages/game-sdk/tiktok-safe-zone.ts`, `safe-zone.ts`):**
   - **Standar Pasang LIVE Studio:** Kanvas & Browser Source **`1080 × 1920` (9:16, X:0, Y:0, tanpa crop/zoom, Non-Admin)**; tersedia garis bantu visual sementara via parameter URL `?safezone=1`.
   - **Zona Atas HP (`0%–13.5%`):** Dikosongkan penuh untuk profil host + bar `Peringkat Harian / Galeri` TikTok.
   - **Timer `LIVE` (`top: 12.8%; right: 6%`):** Terpisah rapi di atas Buku Menu agar tidak pernah bertabrakan dengan Header Pill.
   - **Zona Buku Menu Nusantara (`top: 15.8%; width: 88%`, Multi-Gaya `menuStyle`):** Mendukung 3 gaya live tanpa reset: `book` (Buku Menu 2-Halaman default, baris bawah kiri `💳 BAYAR = Sopan · 🏃 KELUAR = Kabur!`, footer `Ketik 1–4 / BAKSO (Pesan) · BAYAR / KELUAR (Selesai)`), `ticker-compact` (pita ringkas 1 baris), dan `minimal-fyp` (hanya Header Pill status masak agar layar 3D maksimal & anti-shadowban).
   - **Pita Banner Teks Berganti (`#call` · `top: 34.4%`):** Diposisikan tepat di bawah Buku Menu (1 baris ramping, 0% tabrakan dengan meja & antrean) dengan rotasi 2-langkah yang jelas (`Mau makan? Ketik 1–4 atau BAKSO` ↔ `Selesai makan? Ketik BAYAR / KELUAR!`).
   - **Panel Daftar Antrean Kiri (`.queue-card` · berbasis SQLite `viewer_profiles`):** Tampil ringkas di sisi kiri saat ada pengantre nyata `>= 1`, menampilkan urutan antre beserta status riwayat beli lintas sesi dari SQLite (`Baru` / `2×` / `5×⭐` / `🚨`).
   - **Slot Banner Tunggal (`top: 40.5%`):** Spotlight / Cook Pill / Chef Bubble, berjarak ≥ 2% di atas Hologram 3D (`48%–54.5%`).
   - **Zona Bawah Aman (`72%–89%`):** Pil CTA `#call` (`bottom: 27.5%`) & kartu **👑 Sultan Bakso** dipatok permanen di **KANAN-BAWAH (`right: 6%; bottom: 13%; width: 40%`)** — tidak ikut bergeser saat kamera Orbit, sehingga area komentar TikTok di **kiri-bawah 100% kosong**. Batas horizontal label pelanggan dibatasi `24%–72%` agar tidak terpotong tepi layar HP `9:19.5`.
2. **Batas Teks Kanopi (`S20` — `shop-text-bounds.ts`):**
   - Menjamin teks papan nama dan *running banner* kanopi tidak pernah meluber keluar lebar bingkai 3D (`fitTextToCanvas`).
3. **Sinkronisasi Pratinjau Dashboard:**
   - Iframe pratinjau Dashboard memuat `/game.html?preview=1` dengan `Cache-Control: no-store`, rasio pas 9:16 atas-bawah, tombol `Salin` yang selalu sinkron dengan `linkMode` aktif, dan toggle suara/rekam AI.
