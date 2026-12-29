# Warung Bakso 04 — Visual 3D, Kamera 4-Mode, HUD 9:16 & Zona Aman

> **Sumber Kode:** `apps/renderer/index.ts`, `art.ts`, `tables.ts`, `chef.ts`, `sky-props.ts`, `weather.ts`, `stage-life.ts`, `camera.ts`, `hud.ts`, `hype-hud.ts`, `board.ts`, `layout.ts`, `safe-zone.ts`, `shop-text-bounds.ts`, `style.css`  
> **ID Spesifikasi:** `S15.0–S15.7`, `S20`, `S25-CAM-4MODE`, `WB-SAFE-ZONE`

---

## 1. Dunia 3D Warung Bakso (`art.ts`, `tables.ts`, `chef.ts`, `sky-props.ts`)

- **Rasio Kanvas Permanen:** Vertikal `9:16` (*portrait*) dioptimalkan untuk TikTok LIVE Studio Browser Source maupun pratinjau Dashboard.
- **Struktur Adegan:**
  - Gerobak & kanopi strip merah-putih **WARUNG BAKSO NUSANTARA** dengan papan nama 3D dan banner bawah kanopi (`shop-text-bounds.ts`).
  - Koki utama di balik gerobak (`chef.ts`) dengan panci kuah mengepul, mangkuk, dan botol saus/kecap.
  - 4 meja bundar pelanggan (`tables.ts`) dengan piring/mangkuk dinamis (tumpukan bertingkat sesuai `bowls` + efek tumpah `spilled`).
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

1. **Peta Zona Vertikal 9:16 & Template Buku Menu 2-Halaman (`menu-book.ts`, `safe-zone.ts`):**
   - **Zona Atas (`0%–10%`):** Dikosongkan untuk UI profil & jumlah penonton TikTok LIVE.
   - **Zona Buku Menu Nusantara (`10%–34%`):**
     - **Header Pill Merah Marun:** Menampilkan status masak real-time (`🍲 Meracik Bakso Mercon · @Raka`) atau timer `LIVE HH:MM:SS` / `FEVER 2×`.
     - **Halaman Kiri (`📖 BUKU MENU`):** Daftar menu bernomor `1–6` (`Bakso Urat`, `Bakso Mercon`, `Bakso Jumbo`, `Bakso Komplit`, `Bersih Meja`, `Joget Warung`) + baris lucu `🗯️ NGUTANG = Koki ngomel!`.
     - **Halaman Kanan (`🎁 MENU GIFT`):** 6-Tier Gift terpadu (`Rose`, `Parfum`, `Donat`, `Corgi`, `Galaxy`, `Universe`) format `Efek — Nama Gift` + `❤️ Tap = Hype` & `➕ Follow = +40⚡`.
     - **Footer 1 Baris:** `Ketik angka 1–6 / nama bakso · 👆 Tap layar isi Hype!`.
   - **Zona Panggung 3D (`34%–76%`):** Kanopi Warung Bakso, Koki, Gelembung Dialog Koki berbingkai di tengah atas meja, antrean, 4 meja, dan efek 3D Gift.
   - **Zona Bawah Aman (`76%–89%`):** Pil CTA `#call` (`bottom: 24.5%`) & kartu **👑 Sultan Bakso** (`board.ts`, kanan-bawah `bottom: 11.2%`). Area kiri-bawah **100% bersih** (overlay `.hype-hud` dihapus) agar tidak pernah menabrak kartu `👑 Sultan Bakso` maupun kolom chat TikTok LIVE, sementara logika mesin Tangki Hype V4.1 di backend tetap aktif penuh.
2. **Batas Teks Kanopi (`S20` — `shop-text-bounds.ts`):**
   - Menjamin teks papan nama dan *running banner* kanopi tidak pernah meluber keluar lebar bingkai 3D (`fitTextToCanvas`).
3. **Sinkronisasi Pratinjau Dashboard:**
   - Iframe pratinjau Dashboard memuat `/game.html?preview=1` dengan `Cache-Control: no-store`, rasio pas 9:16 atas-bawah, tombol `Salin` yang selalu sinkron dengan `linkMode` aktif, dan toggle suara/rekam AI.
