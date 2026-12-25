# Rencana Kerja: Sinkronisasi Suasana Warung (Audio, Visual 3D, dan UI/UX)

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya
- **Baseline proyek (`antigravity` @ `51ea656`)**:
  - Beta 5 telah memiliki 3 klip audio suasana di `assets/ambience/` (`warung.mp3`, `angin.mp3`, `hujan.mp3`) yang diputar otomatis tiap `60 / 30 / 30` detik oleh `games/warung-bakso/ambience.ts` dan `apps/renderer/ambience.ts`.
  - Fitur `D4–D5` (Tamu NPC saat sepi) dan `POST /api/live` (ubah `cooldown` & `npc` tanpa reset) sudah terimplementasi dan lulus **70/70** unit test + `scripts/browser.mjs`.
  - Uji LIVE TikFinity nyata telah memvalidasi Chat, Like, Follow, dan Gift dengan `format ditolak 0`.
- **Kesenjangan saat ini**:
  - Saat audio berganti (`warung` → `angin` → `hujan`), visual 3D di `/game` (pencahayaan `sun`, `HemisphereLight`, warna langit `#root`, rintik hujan, dan lampu warung) **belum berubah** mengikuti suasana audio tersebut.
  - Belum tersedia suasana **Pagi**, **Malam** (lampu warung menyala otomatis), dan **Petir** (kilat singkat + suara petir) sebagaimana diusulkan pada `docs/GDD-BACKLOG.md`.

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris
Seluruh berkas target berada jauh di bawah batas mutlak **1.000 baris**:

| Berkas Target | Baris Saat Ini | Kuota Sisa | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| `games/warung-bakso/ambience.ts` | 15 | 985 | +25 baris | Aman |
| `games/warung-bakso/play.ts` | 133 | 867 | +5 baris | Aman |
| `apps/renderer/ambience.ts` | 103 | 897 | +45 baris | Aman |
| `apps/renderer/index.ts` | 228 | 772 | +55 baris *(atau ekstrak `weather.ts`)* | Aman |
| `apps/renderer/style.css` | 11 | 989 | +15 baris | Aman |
| `apps/dashboard/ambience.tsx` | 46 | 954 | +20 baris | Aman |
| `apps/server/index.ts` | 241 | 759 | +10 baris | Aman |
| `docs/SRS.md` | 119 | 881 | +15 baris | Aman |

> **Catatan modularisasi**: Logika efek cuaca & pencahayaan 3D (langit, intensitas matahari, partikel hujan, kilatan petir, dan sintesis suara petir Web Audio) sebaiknya diekstrak ke helper terpisah `apps/renderer/weather.ts` agar `apps/renderer/index.ts` tetap ramping (< 260 baris).

---

## 3. Arsitektur & Diagram Alur

```mermaid
flowchart LR
  D["Dashboard: Suasana warung<br/>(auto | pagi | warung | angin | malam | hujan | petir | off)"] -->|POST /api/ambience| S["Server + SQLite<br/>(warung-bakso/audio-v1)"]
  S -->|game.configure| P["games/warung-bakso/play.ts<br/>sceneAt(clock, mode)"]
  P -->|WebSocket Snapshot<br/>state.ambience.scene| R["apps/renderer/index.ts"]
  R --> A["Audio Player<br/>(ambience.ts + WebAudio petir)"]
  R --> W["Visual 3D Weather<br/>(weather.ts: Cahaya, Langit, Lampu, Hujan, Kilat)"]
```

### Pemetaan Keseragaman Audio + Visual 3D

| Suasana (`scene`) | Pencahayaan & Langit 3D | Lampu Warung | Efek Cuaca Visual | Audio |
|---|---|---|---|---|
| `pagi` | Cerah sejuk pagi (biru muda-kuning lembut) | Mati *(kecuali Follow)* | — | `pagi.mp3` *(atau fallback `warung.mp3` bila aset belum ada)* |
| `warung` | Siang cerah normal (`#7edbfb` → `#fef3ae`) | Mati *(kecuali Follow)* | — | `warung.mp3` |
| `angin` | Sore teduh keemasan hangat | Mati *(kecuali Follow)* | Partikel angin ringan | `angin.mp3` |
| `malam` | Langit biru tua malam + cahaya redup | **Menyala otomatis** | — | `malam.mp3` *(atau filter/klip malam)* |
| `hujan` | Langit mendung kelabu + cahaya redup | Menyala redup/hangat | Rintik hujan turun | `hujan.mp3` |
| `petir` | Mendung gelap + **kilatan cahaya singkat** berkala | Menyala | Rintik hujan deras + kilat | `hujan.mp3` + **suara petir** (Web Audio / `petir.mp3`) |

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Spesifikasi Kontrak (`docs/SRS.md`)
- [ ] Perbarui bagian *Beta 3 · P05–P07 · aktivitas dan audio suasana* di `docs/SRS.md` untuk mendokumentasikan daftar `mode` & `scene` (`auto`, `pagi`, `warung`, `angin`, `malam`, `hujan`, `petir`, `off`), durasi rotasi `auto`, serta aturan fallback audio jika aset opsional belum tersedia.
- [ ] Commit perubahan `docs/SRS.md` sebelum menyentuh kode aplikasi (`docs(srs): perbarui kontrak suasana warung sinkron`).

### Fase 2: TDD Pre-Flight (Unit Test Perilaku)
- [ ] Buat/perluas `tests/ambience.test.ts` untuk memverifikasi:
  - [ ] `sceneAt(clock, 'auto')` memutar siklus suasana lengkap termasuk `pagi`, `warung`, `angin`, `malam`, `hujan`, `petir`.
  - [ ] `validMix` menerima semua mode baru dan menolak mode asing.
  - [ ] `pause` membekukan jam transisi suasana dan `reset` mengembalikan jam ke awal.
  - [ ] `weather` helper (unit test terpisah) memetakan setiap `scene` ke target pencahayaan, status lampu malam otomatis, dan memicu kilat hanya saat `petir`.
- [ ] Jalankan `node --test tests/ambience.test.ts` dan amati kegagalan awal (TDD).

### Fase 3: Modifikasi Kode (Backend, Renderer 3D, Audio, Dashboard)
- [ ] **Backend (`games/warung-bakso/ambience.ts` & `apps/server/index.ts`)**:
  - [ ] Perluas `scenes` dan `validMix` dengan `pagi`, `malam`, `petir`.
  - [ ] Pastikan `apps/server/index.ts` menyajikan file `.mp3` yang tersedia di `assets/ambience/` dengan aman tanpa error jika klip baru bersifat opsional (atau gunakan aset/sintesis Web Audio untuk `petir`).
- [ ] **Visual 3D & Audio (`apps/renderer/weather.ts`, `ambience.ts`, `index.ts`, `style.css`)**:
  - [ ] Buat `apps/renderer/weather.ts` untuk transisi halus (*lerp*) intensitas `sun`, `HemisphereLight`, warna latar langit `#root`, lampu warung otomatis saat `malam`/`hujan`/`petir`, partikel rintik hujan (`InstancedMesh`), dan kilatan petir singkat.
  - [ ] Sinkronkan suara petir di `apps/renderer/ambience.ts` (menggunakan Web Audio synthesizer ringan bebas hak cipta atau klip lokal jika tersedia, tetap mematuhi volume `0–100`, `Jeda`, dan pratinjau senyap).
  - [ ] Pastikan seluruh geometri/material baru dilepas bersih di `disposeAssets` / saat unmount.
- [ ] **UI Dashboard (`apps/dashboard/ambience.tsx`)**:
  - [ ] Seragamkan pilihan mode di panel *Suasana warung* (`Otomatis (siklus lengkap)`, `Pagi`, `Warung / Siang`, `Angin / Sore`, `Malam`, `Hujan`, `Petir`, `Mati`) beserta indikator suasana aktif.

### Fase 4: Validasi & Pengujian
- [ ] Jalankan `corepack pnpm check` (`tsc --noEmit`).
- [ ] Jalankan `corepack pnpm test` (seluruh unit test lulus 100%).
- [ ] Jalankan `corepack pnpm build`.
- [ ] Jalankan `node scripts/browser.mjs` dan `node scripts/check-sound.mjs` (pastikan pratinjau tetap senyap, volume 0 dipatuhi, dan tidak ada kebocoran WebGL/audio).
- [ ] Uji manual singkat di `/game` & OBS untuk memverifikasi transisi visual Pagi → Siang → Sore → Malam (lampu nyala) → Hujan → Petir selaras dengan audio.

### Fase 5: Dokumentasi & Final Commit
- [ ] Perbarui `docs/STATUS.md` dengan bukti pengujian, keterbatasan aset audio, dan langkah berikutnya.
- [ ] Commit dan push ke `origin/antigravity`, lalu verifikasi `git rev-parse HEAD` == `git ls-remote origin antigravity`.
