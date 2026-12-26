# Rencana Kerja: Simulator Penonton Acak, Suara Pratinjau Anti-Gema & Perekam Evaluasi AI 9:16

## Hasil audit penyelesaian · 26 Desember 2026

Implementasi diselesaikan dari working tree `main` berbasis `ab59d1f` (14 berkas termodifikasi dan 2 modul baru belum terlacak); stash kosong. Screenshot checklist lama bukan bukti kelulusan, sehingga pemeriksaan dijalankan ulang. Kontrak sumber kini Beta 7; snapshot tetap v1. Instruksi AGENTS terbaru menggantikan rencana sinkronisasi `antigravity`: hanya `main` yang menjadi branch permanen.

Perbaikan review: crop wajib berhasil sebelum merekam, cleanup saat constructor/start gagal, pembatalan saat meninggalkan Dashboard atau beralih LIVE, tombol terkunci selama dialog izin, handshake pemilik suara untuk tab game baru, penolakan proxy walau host/origin lokal, dan nama arsip unik untuk upload beruntun. Uji tambahan tersedia pada `tests/recorder.test.ts`, `tests/recording-storage.test.ts`, `tests/server.test.ts`, serta `scripts/check-sound.mjs`.

Checklist teknis di bawah menyatakan implementasi dan pemeriksaan otomatis, bukan UAT rekaman nyata. Bukti RED historis dari sesi awal tidak tersimpan; RED → GREEN temuan review diamati pada audit ini. UAT berikutnya: pilih tab Dashboard, bagikan audio, rekam 20 detik, periksa rasio 9:16/HUD/TTS dan tidak adanya panel privat; uji batal izin dan browser tanpa crop. Koordinasi suara terbatas pada origin/profil browser yang sama dan penutupan normal; OBS/LIVE Studio, tab crash, dan beberapa pratinjau bersuara belum diluluskan. Lihat STATUS untuk hasil perintah dan CI pada commit yang diserahkan.

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya

### Rekam Jejak (*Contextual Baseline*)
- Basis kode saat ini berada di `main` @ `922a0ca` (**146/146 unit test + Playwright Chromium E2E + CI GitHub Actions lulus**):
  - **`S15` Gelombang 1–4 (`6b1fbfe`)**: Kamera panggung menghadap penonton, kursi belakang meja (`z - 0.92`), rig mata/tangan `actorRig`, pil `.cook-pill`, balon bicara `.chef-bubble`, asisten Like, 5 bohlam milestone kanopi, kucing warung *low-poly*, SFX `ding()`, dan TTS dua peran.
  - **Sinkronisasi Suara Balon Koki (`0c4c148`)**: Hirarki prioritas suara `P1/P2/P3` (`tts.chefSay`), *hold* visual balon sajian 3 detik, normalisasi kata kapital `normalizeSpeechText`, dan *real-time audio ducking* ke `ambience.ts`.
  - **Perbaikan Teguran S08 & Nama Aktual NPC (`922a0ca`)**: Teguran makan 8 detik dibatasi hanya saat seluruh kursi penuh oleh penonton nyata sesuai defisit pengantre, serta penghapusan *hardcode* `'Tamu Warung'` pada `.cook-pill` & papan antrean.

### Analisis Akar Masalah (RCA — 3 Area Peningkatan Dashboard)
1. **`RCA-1` · Simulator Penonton Kaku, Berurutan Abjad & Hardcode `'bakso'` Polos (`apps/dashboard/simulator.ts` & `apps/dashboard/index.tsx`)**:
   - `burst()` (`⚡ 10 pesanan`) selalu mengirim daftar urut abjad `['Ayu'..'Joko']` dengan ekor hex UUID sama (`Ayubb97..Ekabb97`) dan pesan default `'bakso'` tanpa pernah menguji varian `pedas` (`🌶️`) maupun `jumbo` (`1.35x`).
   - State form `name` (`'Budi'`) dan `message` (`'bakso 1'`) di Dashboard tidak bergulir setelah klik `Kirim`, sehingga klik ke-2 langsung ditolak `Sudah antre` (`active`). *(Catatan kontrak: klik `Kirim` pertama sejak buka halaman wajib tetap mengirim `'Budi'` agar E2E `scripts/browser.mjs` tetap lulus).*
2. **`RCA-2` · Pratinjau `<iframe>` Bisu Permanen Memaksa Buka Tab `/game` Tersembunyi (`apps/renderer/ambience.ts` & `apps/renderer/index.ts`)**:
   - Pemeriksaan `isPreview = window.top !== window.self` mematikan audio dan TTS secara permanen di `<iframe>`. Saat operator membuka `/game` di tab sebelah untuk mendengar suara lalu kembali ke Dashboard, tab `/game` menjadi *background tab* (`Game mandiri • Tersembunyi`) dan berisiko memicu gema / TTS ganda bila keduanya aktif bersamaan.
3. **`RCA-3` · Belum Ada Perekam Komposit 9:16 (WebGL 3D + DOM HUD + Audio/TTS) untuk Evaluasi AI**:
   - Layar `/game` menggabungkan `<canvas>` WebGL Three.js dan lapisan DOM HTML/CSS (`.chef-bubble`, `.cook-pill`, `.label`, `.spotlight`, `.boards`, `#call`). `canvas.captureStream()` biasa tidak menangkap DOM HUD maupun suara `window.speechSynthesis`. Diperlukan perekam tab terpotong (*Region Capture* `CropTarget.fromElement(iframe)`) yang menyimpan `.webm` lokal di luar Git (`recordings/<gameId>/latest-eval.webm`) agar AI dapat langsung mengevaluasi visual & audio menggunakan pembaca video multimodal.

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

Seluruh berkas yang dimodifikasi maupun modul baru yang diekstrak terjaga ramping jauh di bawah batas mutlak **1.000 baris per berkas**:

| Berkas Target | Status | Baris Saat Ini | Kuota Sisa (< 1.000) | Estimasi Dampak | Estimasi Akhir |
|---|---|---:|---:|---:|---:|
| `apps/dashboard/simulator.ts` | Modifikasi | 48 | 952 | `+72` baris | ~120 baris |
| `apps/dashboard/recorder.ts` | **Berkas Baru** | 0 | 1.000 | `+135` baris | ~135 baris |
| `apps/dashboard/index.tsx` | Modifikasi | 229 | 771 | `+52` baris | ~281 baris |
| `apps/dashboard/theme.css` | Modifikasi | 109 | 891 | `+18` baris | ~127 baris |
| `apps/renderer/ambience.ts` | Modifikasi | 273 | 727 | `+22` baris | ~295 baris |
| `apps/renderer/tts.ts` | Modifikasi | 260 | 740 | `+14` baris | ~274 baris |
| `apps/renderer/index.ts` | Modifikasi | 343 | 657 | `+34` baris | ~377 baris |
| `apps/server/recording.ts` | **Berkas Baru** | 0 | 1.000 | `+68` baris | ~68 baris |
| `apps/server/index.ts` | Modifikasi | 256 | 744 | `+18` baris | ~274 baris |
| `packaging/stage.ts` | Modifikasi | 28 | 972 | `+1` baris | ~29 baris |
| `.gitignore` | Modifikasi | 4 | 996 | `+1` baris | 5 baris |
| `tests/dashboard.test.ts` | Modifikasi | 39 | 961 | `+55` baris | ~94 baris |
| `tests/audio-lifecycle.test.ts` | Modifikasi | 108 | 892 | `+45` baris | ~153 baris |
| `tests/server.test.ts` | Modifikasi | 127 | 873 | `+50` baris | ~177 baris |

---

## 3. Arsitektur & Diagram Alur Sistem

```mermaid
flowchart TD
    subgraph Dashboard["Dashboard Operator (127.0.0.1 / Bearer Token)"]
        SIM["🎲 Interaksi Penonton (Auto-Acak Nama & Variasi Pesanan)"]
        BTN_SND["🔊 Toggle Suara Pratinjau (Default: Mati)"]
        BTN_REC["⏺ Rekam Evaluasi AI (Maks 20 dtk)"]
        IFRAME["<iframe src='/game'> (9:16 Pratinjau)"]
    end

    SIM -->|"POST /api/simulate (Campuran Reguler / Pedas / Jumbo)"| SRV["Fastify Server (Mode Simulator)"]
    SIM -->|"Setelah kirim: gulir nama aktif & komentar acak baru"| SIM

    BTN_SND -->|"postMessage same-origin {type:'liveplay:preview-audio'}"| IFRAME
    IFRAME -->|"BroadcastChannel('liveplay-audio-owner')"| TAB_GAME["Tab /game Mandiri (Auto-Mute Anti-Gema di Browser Sama)"]

    BTN_REC -->|"getDisplayMedia(preferCurrentTab) + CropTarget.fromElement(iframe)"| MEDIA["MediaRecorder (.webm VP9/Opus: 3D + CSS HUD + Audio/TTS)"]
    MEDIA -->|"POST /api/recording (Loopback + Simulator Only, <= 25 MB)"| REC_MOD["apps/server/recording.ts"]
    REC_MOD -->|"Simpan & pangkas maks 5 file (diabaikan .gitignore)"| DISK["recordings/latest-eval.webm"]
    DISK -->|"Dibaca langsung oleh AI (read_file VideoOptions)"| AI["Evaluasi Visual 3D, HUD & Transkrip Suara"]
```

### Rincian Kontrak & Pengaman Keamanan
1. **Simulator Acak Natural (`apps/dashboard/simulator.ts` & `index.tsx`)**:
   - Menyediakan ~36 nama penonton bergaya Indonesia (`VIEWER_NAMES`) dan ~12 variasi kalimat pesanan (`ORDER_MESSAGES`: reguler, `pedas`, `jumbo`), beserta fungsi `pickRandomViewer(excludeIds)` dan `pickRandomOrder(lastMessage)`.
   - `burst(excludeIds)` mengacak (*Fisher-Yates shuffle*) 10 nama unik tanpa ekor hex UUID kaku dan mendistribusikan pesanan reguler, pedas (`🌶️`), serta jumbo (`1.35x`) secara bervariasi.
   - Toggle **`🎲 Auto-ganti penonton`** (aktif bawaan) + tombol **`🎲 Acak`** di panel *Interaksi penonton*: nilai awal tetap `'Budi'` & `'bakso 1'` untuk klik pertama (kompatibel E2E `browser.mjs`), lalu setiap selesai mengirim aksi otomatis menggulir ke nama yang belum mengantre dan variasi komentar baru. Saat dimatikan, nama terkunci untuk uji pelanggan langganan/mahkota.
2. **Suara Pratinjau *Opt-In* & Anti-Gema (`ambience.ts`, `tts.ts`, `renderer/index.ts`)**:
   - Bawaan tetap **Mati** (`data-playing="preview"`, `0` objek `Audio` dibuat saat awal, lulus `check-sound.mjs`).
   - Metode baru `sound.setPreviewMuted(muted)` & `tts.setPreviewMuted(muted)` hanya membuka gerbang audio pratinjau saat operator menekan **`🔊 Suara: Aktif`** di bawah kotak pratinjau (`postMessage` dengan verifikasi ketat `event.origin === location.origin`).
   - `BroadcastChannel('liveplay-audio-owner')` membisukan sementara tab `/game` mandiri di browser yang sama selama suara pratinjau menyala (dan memulihkannya otomatis saat suara pratinjau dimatikan / Dashboard ditutup), mencegah gema musik maupun pembacaan TTS ganda.
3. **Perekam Evaluasi AI 9:16 (`apps/dashboard/recorder.ts` & `apps/server/recording.ts`)**:
   - Menggunakan `getDisplayMedia({ video: { frameRate: 30 }, audio: true, preferCurrentTab: true })` + `CropTarget.fromElement(iframe)` agar tangkapan video terpotong rapi hanya pada area `9:16` game (tanpa memperlihatkan panel Dashboard atau `#token=`), merekam WebGL 3D + seluruh CSS HUD + musik + suara TTS sekaligus, dengan batas durasi otomatis `20 detik`.
   - Endpoint `POST /api/recording` (`bodyLimit: 25 * 1024 * 1024`, header `Content-Type: video/webm`, validasi magic byte WebM/EBML `1A 45 DF A3`):
     - Wajib `Authorization: Bearer <token>` pada `localHost` (`127.0.0.1` / `localhost`).
     - Otomatis **ditolak `403`** pada jalur Cloudflare Tunnel (`--tunnel`).
     - Otomatis **ditolak `409`** jika `mode !== 'simulator'` (menjamin tidak pernah merekam sesi penonton TikTok LIVE nyata ke disk sesuai aturan privasi `AGENTS.md`).
     - Menyimpan ke `recordings/<gameId>/latest-eval.webm` (beserta arsip maks 5 file terbaru `recordings/<gameId>/eval-<ts>.webm`) dan menyediakan tautan unduh lokal cadangan bila penyimpanan gagal.

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Pembaruan Spesifikasi SRS & `.gitignore`
- [x] Perbarui bagian kontrol operator/dashboard, audio pratinjau, dan alat evaluasi simulator pada `docs/SRS.md` serta `docs/UI-UX.md`.
- [x] Tambahkan `recordings/` ke `.gitignore` agar berkas video evaluasi lokal tidak pernah ter-commit ke Git.
- [x] Jalankan `git add` & `git commit -m "docs(srs): spesifikasi simulator acak, suara pratinjau anti-gema dan rekam evaluasi"` serta push ke `origin/main`.

### Fase 2: TDD Pre-Flight (Penulisan Unit Test Gagal / *RED*)
- [x] Tambahkan unit test di `tests/dashboard.test.ts` untuk `pickRandomViewer` (menghindari ID aktif), `pickRandomOrder` (mencakup variasi reguler/pedas/jumbo), dan `burst()` (urutan nama teracak & variasi pesan tidak seragam `'bakso'`).
- [x] Tambahkan unit test di `tests/audio-lifecycle.test.ts` dan `tests/tts.test.ts` untuk `setPreviewMuted(true -> false -> true)` (tetap `0` audio saat awal, aktif saat dibuka, dan kembali hening/`preview` saat dimatikan).
- [x] Tambahkan unit test di `tests/server.test.ts` untuk `POST /api/recording` (menerima WebM valid di mode `simulator` ke folder sementara terisolasi, menolak payload non-WebM `400`, menolak tanpa token `401`, menolak via header tunnel HTTPS `403`, dan menolak saat mode `tikfinity` `409`) serta verifikasi daftar berkas melalui tes traversal impor runtime yang sudah ada di `tests/packaging.test.ts`.
- [x] Verifikasi RED → GREEN untuk temuan review (crop/inisialisasi perekam, proxy upload, tab game terlambat, benturan arsip). Riwayat RED implementasi awal tidak tersedia; tidak diklaim ulang.

### Fase 3: Implementasi Kode Runtime (*GREEN*)
- [x] Implementasikan pool nama natural, variasi pesanan, `pickRandomViewer`, `pickRandomOrder`, dan acakan `burst()` di `apps/dashboard/simulator.ts`.
- [x] Implementasikan `setPreviewMuted` di `apps/renderer/ambience.ts` & `apps/renderer/tts.ts`, serta listener `postMessage` same-origin + koordinasi anti-gema `BroadcastChannel` di `apps/renderer/index.ts`.
- [x] Buat modul `apps/server/recording.ts`, daftarkan route `POST /api/recording` di `apps/server/index.ts`, dan tambahkan `'apps/server/recording.ts'` ke `packaging/stage.ts`.
- [x] Buat modul `apps/dashboard/recorder.ts` (*Region Capture* `CropTarget` + *auto-stop* 20 detik + unggah ke `/api/recording` & unduh cadangan).
- [x] Perbarui `apps/dashboard/index.tsx` & `apps/dashboard/theme.css` untuk menambahkan toggle `🎲 Auto-ganti penonton` + tombol `🎲 Acak` di *Interaksi penonton*, serta tombol `🔊 Suara` dan `⏺ Rekam (AI)` pada grid `2 × 2` di bawah *Pratinjau game*.

### Fase 4: Validasi, Build & Pengujian E2E
- [x] Jalankan unit test baru hingga 100% lulus (*GREEN*).
- [x] Jalankan pemeriksaan penuh: `corepack pnpm check`, `corepack pnpm test`, `corepack pnpm build`, `node scripts/check-sound.mjs`, dan `node scripts/browser.mjs`.
- [x] Verifikasi seluruh berkas kode yang disentuh tetap berada di bawah batas 1.000 baris.

### Fase 5: Pembaruan Status, Commit Akhir & Push Terverifikasi
- [x] Perbarui `docs/STATUS.md` dan tandai checklist selesai pada `docs/plans/plan_dashboard_suara_rekam_dan_simulator_acak.md`.
- [x] Tinjau `git diff --check` dan `git status -sb`.
- [x] Commit perubahan, push ke `origin/main`, serta verifikasi `git rev-parse HEAD` cocok dengan `git ls-remote origin refs/heads/main`.
