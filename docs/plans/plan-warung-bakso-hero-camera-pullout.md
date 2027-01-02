# Plan Perbaikan Kamera Hero Penyajian Makanan Warung Bakso (`WB-SERVE-HERO-PULLOUT`)

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline* & RCA)

### Rekam Jejak Sebelumnya (`dev` @ `f47cd73`)
- Sistem `servingShot` (`games/warung-bakso/serving-shot.ts`) dan `createCameraRig` (`apps/renderer-warung-bakso/camera.ts`) sudah aktif dengan 4 fase: `prepare (10 dtk) → pickup (0.45 dtk) → handoff (0.2 dtk) → follow (1.8 dtk)` (reguler) dan `prepare (10 dtk) → pickup → handoff → return` (VIP).
- Pada implementasi lama (`WB-SERVE-HERO`), sistem menyisipkan `serviceQueuePosition(queueIndex)` agar antrean lain dipindahkan keluar frustum Hero, dan memakai jarak kamera `z + 19 (FOV 52°)` saat `prepare` lalu `z + 14 (FOV 46°)` saat `pickup/handoff/follow`.

### Temuan Akar Masalah (*Root Cause Analysis*)
1. **Antrean di belakang tiba-tiba "hilang" / lari keluar layar kiri saat penyajian:**
   - Di `apps/renderer-warung-bakso/index.ts:285-287`, saat `serviceHero === true`, seluruh pengantre selain target layanan dipaksa pindah ke `serviceQueuePosition(queueIndex)` (`x = -10 - index * 1.15` di `layout.ts:78-80`), jauh di luar batas frame kiri.
   - Akibatnya, setiap kali penyajian berjalan (~12 detik), antrean di belakang tampak kabur keluar layar lalu berlari balik ke barisan setelah shot berakhir.
2. **Gerak kamera belum "Hero Close-Up → Tarik Keluar (*Pull-Out*) Mengikuti Avatar → Berlanjut":**
   - Di `apps/renderer-warung-bakso/camera.ts:244-259`, fase `prepare` justru lebih jauh (`z + 19`, `FOV 52°`), sementara fase `follow` masih menempel rapat (`z + 14`, `FOV 46°`).
   - Efek yang dirasakan penonton: saat avatar menerima mangkuk dan berjalan ke kursi (`WALK_TO_SEAT`), kamera tidak melakukan *pull-out* (tarik keluar) ke sudut lega, sehingga ketika `servingShot` berakhir, kamera melompat mendadak kembali ke `DEFAULT_CAMERA_POS` (`z = 26.2`, `FOV 40°`).

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (< 1.000) | Estimasi Dampak | Catatan Kepatuhan |
|---|---:|---:|---:|---|
| `apps/renderer-warung-bakso/index.ts` | 595 | 405 | -3 baris | Aman (< 600 baris); hapus cabang `serviceQueuePosition`. |
| `apps/renderer-warung-bakso/camera.ts` | 322 | 678 | +12 baris | Aman (< 350 baris); rapikan profil 3 tahap Hero → Pull-Out → Normal. |
| `apps/renderer-warung-bakso/layout.ts` | 85 | 915 | -4 baris | Aman (< 90 baris); bersihkan `serviceQueuePosition` yang tidak dipakai lagi. |
| `tests/warung-serving-camera.test.ts` | 242 | 758 | +10 / -15 baris | Aman (< 250 baris); perbarui kontrak tes antrean & *pull-out*. |
| `docs/srs/warung-bakso/04-visual-3d-kamera-hud-dan-zona-aman.md` | 76 | — | +4 / -4 baris | Dokumen SRS per-game. |

> Seluruh berkas target berada jauh di bawah batas aman **850 / 1.000 baris** sehingga tidak memerlukan pemecahan modul tambahan.

---

## 3. Arsitektur & Diagram Alur Kamera (`WB-SERVE-HERO-PULLOUT`)

```mermaid
flowchart LR
  A["Antrean Normal\nposition() di belakang konter\n(TIDAK pernah dipindah keluar)"] --> B["Fase 1: prepare / pickup / handoff\nHero Close-Up di Konter\nz ≈ 14.5 · y ≈ 6.4 · FOV 46°"]
  B --> C["Fase 2: follow / return\nKamera Tarik Keluar (Pull-Out)\nz ≈ 22.8 · y ≈ 9.6 · FOV 42°\nlookAt mengikuti avatar ke kursi"]
  C --> D["Fase 3: servingShot selesai\nTransisi mulus ke Auto-Cam\nz = 26.2 · y = 10.8 · FOV 40°\nAntrean berikutnya langsung maju"]
```

### Detail Desain Teknis
1. **Antrean Belakang Tetap Alami (`index.ts` & `layout.ts`):**
   - Hilangkan kondisi `serviceHero && queued && !serviceTarget ? serviceQueuePosition(queueIndex) : ...` di `apps/renderer-warung-bakso/index.ts`.
   - Semua pelanggan antre selalu memakai `giftPresentationPosition(p.phase, seatForPos, queueIndex, giftFocus)` (jalur `position()` normal: `x = -0.85 - index * 1.0`, `z = 0.72`).
   - Batas render maksimum 10 avatar antre (`shouldRenderServiceQueueVisitor`) dan anti-tumpuk nameplate (`resolveLabelStack`) tetap dipertahankan.
2. **Kurva Kamera 3 Tahap (`camera.ts`):**
   - **Tahap 1 (`prepare`, `pickup`, `handoff` — Hero Close-Up):**
     - Reguler di konter (`customerX ≈ 0, customerZ ≈ -0.64`): `targetPos = [0.45 + x * 0.25, basePos.y - 4.4 * scale, z + 15.2]`, `targetLook = [x * 0.45, basePos.y + 0.45 * scale, z - 0.35]`, `targetFov = 46`.
     - Koki + avatar target tampil jelas sebagai Hero di zona aman 9:16 (`left 18%–82%`, `top 22%–76%`), sementara barisan antrean tetap terlihat natural di belakang/samping kiri tanpa terpotong aneh.
     - VIP (`kind === 'vip'`): saat `prepare` dan `pickup`, kamera mengikuti Koki/VIP (`chefRoute`); saat `handoff` di meja VIP, fokus ke meja target.
   - **Tahap 2 (`follow` & `return` — Tarik Keluar / *Pull-Out* Mengikuti Avatar):**
     - Begitu `handoff` selesai dan avatar mulai `WALK_TO_SEAT` (atau Koki kembali `return` dari meja VIP):
     - Kamera **ditarik mundur keluar secara halus** mendekati sudut wide/default:
       - `targetPos = [basePos.x * 0.65 + x * 0.35, basePos.y - 1.2 * scale, Math.max(basePos.z - 3.4, z + 18.5)]` (sekitar `z ≈ 22.8`, `y ≈ 9.6`),
       - `targetLook = [x * 0.48, basePos.y + 0.1 * scale, z * 0.35 + baseLook.z * 0.45]` (tetap mengikuti arah gerak avatar menuju meja),
       - `targetFov = DEFAULT_CAMERA_FOV + 2` (`42°`).
   - **Tahap 3 (Selesai — Berlanjut ke Auto-Cam):**
     - Saat `servingShot` berakhir (`undefined`), kamera hanya perlu melanjutkan perpindahan pendek dari `z ≈ 22.8, FOV 42°` ke `z = 26.2, FOV 40°` → transisi mulus tanpa lompatan, lalu antrean berikutnya langsung berjalan normal.
3. **Prioritas Tetap Utuh:**
   - Gift cinematic, mode manual `iso`/`orbit`, dan `autoCam = false` (kecuali mode manual `closeup`/Hero) tetap dihormati penuh.

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi & Sinkronisasi SRS (Auto-SRS & Auto-Commit)
- [ ] Perbarui bagian `WB-SERVE-HANDOFF-CAM` di `docs/srs/warung-bakso/04-visual-3d-kamera-hud-dan-zona-aman.md` agar mencerminkan:
  - Antrean di belakang tetap berada pada posisi antre normal (tidak dipindahkan ke luar frustum Hero).
  - Fase `prepare → pickup → handoff` memakai Hero Close-Up di konter, lalu fase `follow/return` menarik kamera keluar (*pull-out*) sambil mengikuti avatar menuju meja sebelum berlanjut mulus ke Auto-Cam.
- [ ] Commit perubahan SRS (`docs(srs): perbarui spesifikasi kamera hero pull-out dan antrean warung bakso`) sebelum menyentuh kode aplikasi.

### Fase 2: TDD Pre-Flight (`tests/warung-serving-camera.test.ts`)
- [ ] Perbarui/tambahkan unit test di `tests/warung-serving-camera.test.ts`:
  - [ ] Hapus ekspektasi lama bahwa antrean dipindah ke `serviceQueuePosition` keluar frustum; ganti dengan verifikasi bahwa antrean tetap di posisi normal `position('WAITING', null, slot)` selama Hero shot aktif.
  - [ ] Tambahkan uji gerak *pull-out*: pada fase `follow`, posisi `camera.position.z` lebih jauh (ditarik keluar) dibanding fase `prepare`/`handoff`, `camera.fov` menyempit mendekati `DEFAULT_CAMERA_FOV`, dan `lookAt` bergeser mengikuti `customerX` menuju meja.
  - [ ] Pastikan seluruh 12 kursi + konter pada semua fase (`prepare`, `pickup`, `handoff`, `follow`) tetap menjaga Koki dan avatar target di dalam safe zone 9:16 (`left 18%–82%`, `top 22%–76%`).
- [ ] Jalankan `node --test tests/warung-serving-camera.test.ts` untuk mengamati kegagalan (*Red*) sebelum implementasi kode.

### Fase 3: Modifikasi Kode Renderer (`apps/renderer-warung-bakso/`)
- [ ] `apps/renderer-warung-bakso/index.ts`: hapus pemanggilan `serviceQueuePosition(queueIndex)` dan import terkait agar pelanggan antre tetap memakai posisi antrean normal (`giftPresentationPosition`).
- [ ] `apps/renderer-warung-bakso/layout.ts`: hapus fungsi `serviceQueuePosition` yang sudah tidak digunakan (*zero orphaned export*).
- [ ] `apps/renderer-warung-bakso/camera.ts`: implementasikan profil kamera 3 tahap (`prepare/pickup/handoff` Hero Close-Up → `follow/return` Pull-Out mengikuti avatar → kembali mulus ke Auto-Cam).

### Fase 4: Validasi, Build & Pengujian Visual 9:16
- [ ] Jalankan `npm run check` (`tsc --noEmit`) — pastikan 0 error.
- [ ] Jalankan `npm run build` (`node scripts/build.mjs`) — pastikan bundle Warung Bakso terkompilasi bersih.
- [ ] Jalankan tes terarah: `node --test tests/warung-serving-camera.test.ts tests/renderer.test.ts tests/gift-safe-zone.test.ts tests/anti-static-gate.test.ts`.
- [ ] Jalankan full test suite (`$env:NODE_OPTIONS='--use-system-ca'; npm test`) — pastikan 100% lulus.
- [ ] Jalankan verifikasi Playwright 9:16 pada `/game.html` (Simulator Warung Bakso dengan beberapa antrean) untuk memastikan secara visual antrean tetap terlihat di belakang saat Hero shot aktif dan kamera menarik keluar mulus saat avatar berjalan ke meja.

### Fase 5: Final Commit, Push & Serah Terima
- [ ] Perbarui `docs/STATUS.md` dengan ringkasan perubahan, bukti hasil tes, dan status UAT.
- [ ] Commit seluruh perubahan ke branch `dev`, push ke `origin/dev`, dan verifikasi `git rev-parse HEAD === git ls-remote origin refs/heads/dev`.
