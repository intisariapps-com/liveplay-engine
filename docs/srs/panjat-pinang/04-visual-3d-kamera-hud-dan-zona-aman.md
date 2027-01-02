# Panjat Pinang 04 — Visual 3D Arena 17-an, Kamera 4-Mode & Safe Zone HP `9:19.5`

> **Sumber Kode:** `apps/renderer-panjat-pinang/index.ts`, `arena.ts`, `pole.ts`, `climber.ts`, `comedy-props.ts`, `effects.ts`, `camera.ts`, `hud.ts`, `hype-hud.ts`, `style.css`, `packages/game-sdk/tiktok-safe-zone.ts`  
> **ID Spesifikasi:** `S25-CAM-4MODE`, `TIKTOK-1080x1920`, `PP-SAFE-ZONE`

---

## 1. Arena 3D 17-an, Efek Kapur 3D & Bundaran VIP Bersorak
- **Tiang Pinang `15m` (`pole.ts`):** Dilengkapi bendera merah-putih, lingkaran hadiah puncak, dan efek kilau oli sesuai `oilLevel`.
- **Pemanjat & Warga Desa (`climber.ts`, `arena.ts`):** Animasi memanjat, bergelantung 1 tangan (*Cliffhanger*), cipratan lumpur (`FAIL_SPLASH`), perayaan puncak (`WIN_SUMMIT`), dan efek 100% 17-an (`comedy-props.ts`: Kapur Putih 3D, Ember Oli Hitam, Obor/Petasan 17-an, Pusaran Topi, Jetpack Merah-Putih).
- **Pose peluk tiang (`PP-VISUAL`):** Pada `CLIMBING` biasa, kedua lengan memakai ruas atas, siku, dan telapak yang mencapai sisi tiang mengikuti radius tirus 0,34–0,24 m. Jangkauan tangan berganti saat kaki mengayuh; badan tetap di depan tiang dan kepala/wajah berada di sisi kamera. `Cliffhanger` mempertahankan pose satu tangan tersendiri. Geometri peluk dibuat sekali dan dilepas bersama aktor.
- **VIP di Bundaran Bersorak & Gelembung Komentar Live (`arena.ts`, `vip-crowd-hud.ts`):**
  - Pemanjat dan warga memakai pola kain rajut yang sama dengan warna baju berbeda. Enam warga dekat kolam punya rambut, ikat kepala, ekspresi wajah, celana, dan sepatu bergaya chibi. Warga latar memakai versi ringan dengan tekstur kain, mata, dan kaki.
  - Saat tenang, warga di bundaran menapak tanah sambil melirik, berkedip, dan mengayun ringan dengan ritme berbeda. Sorakan, joget, dan lompatan memakai transisi pose bertahap. Gerak berhenti saat sesi dijeda.
  - Penonton berstatus `vip: true` di `state.queue` (maksimal 4 slot: `VIP #1..#4`) otomatis menempati 4 karakter warga paling bersih di sekeliling bundaran lumpur (urutan slot `arena.ts`: `[4, 1, 3, 2]` — menghindari 2 slot depan yang dekat kolom chat TikTok & kartu Antrian).
  - Karakter VIP di bundaran mengenakan **Mahkota Emas 3D + Cincin Aura Emas** (dialokasi sekali di init, *zero allocation* di loop) serta melompat sorak ekstra saat berkomentar.
  - **Label VIP Antrean (`3D → 2D Projection`):** Proyeksi koordinat kepala VIP ke layar 2D menampilkan kapsul **`👑 VIP #1 @Nama`** secara persisten selama VIP menunggu giliran di bundaran.
  - **Badge Reputasi & Julukan 3D (`hud.ts`, `vip-crowd-hud.ts`):** Menampilkan julukan dinamis di atas pemanjat maupun VIP bundaran berdasarkan profil/aksi (`🛢️ Ratu Oli`, `🛡️ Pahlawan Kapur`, `⭐ Setia`, `👑 Sultan`) untuk meningkatkan rasa kepemilikan penonton.
  - **Reset Kuota Sesi Dashboard (`workspace.tsx`):** Menyediakan tombol `🔄 Reset Kuota Sesi` (`POST /api/viewer/quota/reset`) di Dashboard Panjat Pinang setara dengan Warung Bakso.
  - **Gelembung Komentar VIP (`vipBubbles`):** Setiap komentar chat (`COMMENT`) dari penonton yang sedang berada di antrean VIP memunculkan gelembung komik **`💬 <pesan>`** (maksimal `42` karakter, durasi `4,5` detik) tepat di atas kepala karakter VIP tersebut.
- **Timer Mundur Giliran di Tiang (`hud.ts`):** Menampilkan pil hitung mundur `⏱ 60d` di dekat meteran/pemanjat dengan warna otomatis (`normal` → kuning `warning <= 15d` → merah berkedip `sudden-death <= 10d`).
- **Arsitektur Multi-Gaya Daftar Menu (`menu-book.ts`, `giftBoardStyle`):** Mendukung pergantian gaya daftar menu secara live tanpa reset:
  - **`book-17an` (Default — Gaya A):** Papan **Buku Menu 2-Kolom 17-an** (Merah-Putih/Emas) di dalam zona aman `left: 6%; right: 6%`: Kolom Kiri `AKSI GRATIS (1–6)` (`PINANG`, `NAIK`, `LICIN`, `KAPUR`, `JOGET`, `HUJAN`) & Kolom Kanan `MENU GIFT 17-AN` (6 gift unggulan non-makanan).
  - **`ticker-compact` (Gaya B):** Bar Hype `WAVE 1` + pita ringkas 3 kartu gift bergilir setiap 5 detik.
  - **`minimal-fyp` (Gaya C):** Hanya bar Hype `WAVE 1` + `Lv.1..Lv.5` (tanpa daftar gift).

## 2. Kamera 4-Mode & Auto-Director 14 Detik (`POST /api/camera`, `PP-AUTOCAM-DIRECTOR`)
- Mendukung 4 mode permanen (`Auto | Wide 3D | Hero | Orbit`) via `POST /api/camera` → WebSocket `cameraMode` ke **Pratinjau Dashboard maupun Browser Source TikTok LIVE Studio**.
- **Auto-Director 12 Detik 4-Sudut Anti-Static (`camera.ts`, `PP-ANTISTATIC-V2`):** Saat `autoCam` aktif dan tidak ada override manual/gift, kamera otomatis berotasi halus setiap `12` detik pada **4 sudut depan sinematik** (`climberFollow → widePole → closeupHero → summitHero → climberFollow`, selalu mempertahankan posisi depan `z > 0`) agar frame siaran selalu dinamis (termasuk sapuan mendongak ke puncak 15m saat pemanjat masih di bawah, lulus Anti-Static Gate `S28`) tanpa berputar 360° melewati belakang tiang. Mode `orbit360` hanya aktif saat dipilih manual (`Orbit`) atau saat Gift khusus `kacamata` dengan kecepatan putar halus (`0.55 rad/s`, ~11 detik/putaran).
- **Shot warga saat BREAK:** Dalam sesi istirahat, Auto-Cam beralih halus antara kelompok warga sisi kiri dan kanan arena pada interval 12 detik, memakai waktu sesi server agar pergantian berhenti saat sesi dijeda. Fokus diarahkan ke warga yang sudah bergerak di sekitar lapak; tiang dan area lomba tidak menjadi pusat shot. Kamera manual dan kamera gift tetap diutamakan. Shot ini hanya komposisi visual dan tidak mengubah timer, antrean, penghitung tap/komentar, TTS, atau state permainan.
- **Aturan Zero Engagement-Bait (`PP-NO-ENGAGEMENT-BAIT`):** Footer Papan Buku Menu (`.pp-book-foot`) dan pita ajakan bawah (`.pp-call` / `pickPanjatCallHint`) dilarang menampilkan teks eksplisit `Follow / Share / Tap Like / Fast-Track` berulang; seluruh teks wajib berupa narasi lomba 17-an yang natural & FYP-Safe.


## 3. Standar Kanvas `1080×1920` & Safe Zone HP `9:19.5` (`style.css`)
- **Pemasangan LIVE Studio:** Browser Source penuh **`1080 × 1920`** (`X: 0, Y: 0`, Non-Admin); mendukung garis bantu visual sementara via `?safezone=1` (`mountSafeZoneGuideIfRequested`).
- **Kalibrasi Zona Aman HP (`9:19.5`):**
  - **Atas (`0%–13.5%`):** Kosong untuk profil host + `Peringkat Harian / Galeri` TikTok.
  - **Fase & Papan HUD Atas (`top >= 13.6%`, margin kiri-kanan `6%`):** `.pp-phase` di `top: 13.6%`, `.pp-hype-hud` / `.pp-gifts` di `left: 6%; right: 6%` (aman dari crop layar HP panjang).
  - **Meteran Ketinggian `0–15m` (Kanan-Tengah):** `right: 6%` (tidak terpotong tepi kanan HP).
  - **Papan Juara (`.pp-hof-card`):** `left: 6%` di atas area komentar (`top: 46%`).
  - **Kartu Antrean & Jalur VIP (`.pp-queue`):** Selalu terpasang pada HUD di **KANAN-BAWAH (`right: 6%; bottom: 13%; width: 46%`)**, dengan lapisan `z-index: 20` dan latar pekat agar tidak tertutup elemen permainan. Posisi tetap di atas bar bawah HP (`0%–12%`); kiri-bawah dibiarkan kosong untuk kolom komentar TikTok LIVE. Setiap slot aktif menampilkan `#posisi @username · ANTRE`; baris lanjutan menyebut jumlah penonton lain yang menunggu giliran.

## Kriteria penerimaan dan verifikasi

1. Mode kamera yang dipilih berlaku di Dashboard, pratinjau, dan klien game melalui kontrak bersama.
2. Kamera otomatis mengikuti tinggi dan state lomba saat Auto-Cam aktif; override manual/gift mengikuti aturan director.
3. HUD, nameplate, antrean, dan efek gift tetap berada pada batas safe zone yang ditetapkan.
4. Renderer dapat memproses state kosong, climbing, cliffhanger, gagal, dan menang tanpa error halaman.

**Tes terkait:** `tests/panjat-renderer.test.ts`, `tests/camera-sync.test.ts`, `tests/camera-rig.test.ts`, `tests/gift-safe-zone.test.ts`, `tests/anti-static-gate.test.ts`.

## Siklus suasana kampung 17 Agustus

- Arena 3D menampilkan rumah beratap genteng, pagar bambu, pohon pisang, umbul-umbul, bendera merah putih, dan lampion di tepi lapangan. Dua lapak jajanan, jalur batu, pot bunga, properti lomba makan kerupuk, dan 22 warga yang melambaikan tangan mengisi sisi kiri dan kanan arena, termasuk saat sesi sepi. Jalur pandang ke tiang dan kolam tetap terbuka. Warga berhenti bergerak saat sesi dijeda.
- Siklus visual memakai waktu sesi 120 detik. Siang berlangsung pada detik 0–39, senja pada 40–79, lalu malam pada 80–119 dengan hujan singkat pada 104–113. Awan melintas penuh dari sisi ke sisi. Vote cuaca aktif mengambil alih suasana dan visual penutupan beralih ke malam. Fase skor dan oli tetap memakai timer gameplay.
- Setiap 72 detik, kegiatan latar 12 detik bergantian antara arak-arakan bendera, balon merah putih, dan burung. Kegiatan tampil ketika sesi terbuka dan cuaca tenang. Aktivitas ini bersifat visual sehingga Auto Demo tetap OFF secara bawaan dan operator dapat menyalakannya dari Dashboard.
- Subtitle TTS memakai teks terang dan outline gelap pada latar transparan. Buku 17-an tetap menjadi default supaya daftar perintah dan gift terbaca dalam satu tampilan. Opsi menu ringkas tetap tersedia.

## Tampilan giliran dan istirahat

Banner menampilkan nama peserta dan waktu HADIR (**`@nama, ketik HADIR atau TAP LAYAR · N detik`**), kemudian countdown 3–2–1. Model pemanjat disembunyikan selama CALLING, COUNTDOWN dan BREAK. Sesudah timeout, HANDOVER menampilkan status belum merespons atau tiket terlewat setelah panggilan ulang berbayar habis.
- **Feed Multi-Pendorong Simultan (`.pp-boost-feed`, `PP-ANTISTATIC-V2`):** Di bawah banner utama, HUD menampilkan hingga **4 pil pendorong aktif sekaligus** (`Self-Tap Boost`, `Supporter Tap`, `NAIK`, `KAPUR`, `LICIN`) dengan *coalescing* tap per-akun dan TTL `3,5` detik agar penonton yang membantu dorong (terutama pemilik avatar yang tap layar) melihat namanya tampil bersamaan tanpa saling menimpa.

BREAK menampilkan target tap atau komentar baru dan sisa waktu dari snapshot server, dengan ajakan follow terpisah selama istirahat. Hasil target atau timeout ditampilkan selama 2 detik sebelum melanjutkan antrean. Pada mode bacakan komentar, banner menampilkan teks yang dipilih operator. Overlay yang tersambung kembali memakai fase dan progres aktif dari server.

Pada fase BREAK, Auto-Cam membingkai warga kampung secara bergantian: kiri lalu kanan, satu sisi selama 12 detik. Pergantian memakai `liveSession.elapsedSec`, sehingga komposisi tidak berputar ketika sesi dijeda. Kamera tidak menyorot antrean peserta di sisi frame dan tidak memindahkan HUD. Kamera manual atau gift tetap menang prioritas. Kamera kembali ke director gameplay setelah BREAK.
