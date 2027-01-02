# TODO LivePlay

Daftar ini berisi pekerjaan yang direncanakan dan belum diterapkan. Progres dan bukti tiap serah terima tetap dicatat di [`STATUS.md`](STATUS.md).

## UAT kamera Hero layanan dan jeda pelanggan nyata — P25/P26

- [ ] Pada pratinjau 9:16 mode Hero, sajikan satu pesanan dengan minimal dua pelanggan lain mengantre. Pastikan Hero mengikuti Koki/penerima, avatar antrean tetap terlihat di luar frame (bukan hilang), kembali ke posisi antre setelah shot selesai, dan panel antre tetap terbaca.
- [ ] Dengan jeda reguler `20` detik, pastikan NPC dapat memulai layanan segera setelah shot aktif kosong tetapi tidak memotong shot yang sedang berjalan; handoff NPC tidak memulai ulang jeda pelanggan nyata.
- [ ] Pastikan sajian pelanggan nyata berikutnya tetap menunggu hingga 20 detik dari handoff pelanggan nyata sebelumnya; cek gift override dan pemulihan kamera tanpa memutar ulang shot yang tertutup gift.

**Lulus bila:** seluruh perilaku terlihat benar pada simulator build terbaru dan tidak ada pelanggan/order yang hilang. UAT LIVE Studio tetap dicatat terpisah.

## Installer aplikasi Windows, setup HTTPS Lokal, dan tema Dashboard — P27 / S30

**Status:** BERTAHAP. Dua launcher, icon pack, tema Dashboard, serta alur setup HTTPS lokal kini ada di source. Setup memakai mkcert v1.4.4 dengan hash terpin, CA/cert user-data dan ACL per-user; tes sumber berjalan. Build Setup kandidat dan UAT install, browser/CEF/WSS, ACL Windows serta upgrade/uninstall masih terbuka. Lihat [plan aplikasi Windows](plans/plan-aplikasi-windows-pengaturan-https-tema.md), [SRS 12](srs/12-aplikasi-windows-pengaturan-tema-dan-https.md), dan [STATUS](STATUS.md).

- [x] Buat `packaging/windows/LivePlay.iss` dan hubungkan perintah `npm run build:setup` ke release pipeline; script memakai payload staged, Node.js 24 x64 portable, shortcut, manifest versi dan batas user-data. Kompilasi `.exe` lulus; UAT install/update/uninstall masih menunggu.
- [x] Integrasikan `liveplay-icon-pack` pemilik ke ikon Setup/Uninstall, shortcut, favicon Dashboard, dan `WizardSmallImageFile`; ICO/PNG persegi disalin tanpa mengubah artwork dan provenance/hash dicatat. Tidak ada panel 164:314, jadi artwork modern bawaan Inno dipertahankan. Build Setup menguji keterhubungan aset; verifikasi DPI visual masih UAT.
- [x] Adaptasi pola yang relevan dari `D:\INTISARI_SHORTMOVIE\installer.iss`: mode per-user, metadata versi dari manifest, shortcut, launch post-install, compression dan arsitektur. Payload memakai folder release LivePlay; tidak memasang VC++ redist tanpa bukti kebutuhan dan tidak menghapus user-data saat uninstall. Aset wizard khusus belum diintegrasikan, sehingga Inno Setup memakai artwork bawaan.
- [x] Compile `npm run build:setup` pada Windows x64 dengan Inno Setup 6.7.3; `.exe` dan `SETUP-SHA256.txt` dibuat dan checksum diverifikasi. Pipeline menjalankan check, test, app build, staging, dan portable smoke test sebelum kompilasi.
- [x] Implementasikan source dua entrypoint di satu Setup: `LivePlay Dev (Terminal)` mempertahankan CLI; `LivePlay.Operator.exe` memakai WinForms tanpa console, health check port 3210, membuka Dashboard, menulis log lokal maksimum 2 MB dengan paling banyak lima file, serta meminta shutdown melalui named pipe berisi perintah tetap. Installer memeriksa .NET Framework 4.5+. Build:setup dan smoke start/health/shutdown lulus.
- [x] Terapkan standar identitas LivePlay pada layar startup Operator: latar Midnight Navy `#0E1223`, wordmark/logo dan aksen dari palet S30-05, indikator loading indeterminate, serta teks tahap nyata tanpa persen palsu. Tes launcher dan smoke Dashboard lulus; pemeriksaan visual resolusi/DPI pemilik tetap bagian UAT. Detail: [SRS 12 S30-05](srs/12-aplikasi-windows-pengaturan-tema-dan-https.md#s30-05--identitas-visual-dan-feedback-startup-aplikasi).
- [ ] Validasi launcher Operator lewat clean install: port 3210 sibuk, child exit/startup error, tombol/close, fallback timeout, log, shortcut Operator/Dev dan post-install. **Lulus:** Operator tanpa console tidak meninggalkan child, tidak membuat server kedua pada konflik port, Dev tetap interaktif, dan data user terjaga. Detail: [Tahap 1A plan](plans/plan-aplikasi-windows-pengaturan-https-tema.md#tahap-1a--dua-mode-launcher-aplikasi) dan [SRS 12](srs/12-aplikasi-windows-pengaturan-tema-dan-https.md).
- [ ] Uji install/launch/upgrade/uninstall, shortcut, retensi data, dan tampilan DPI installer pada Windows x64 akun standar dan admin; catat ukuran/payload dan hasil manual. Kompilasi sukses saja tidak membuktikan alur pasang.
- [x] Pin dan bundel mkcert Windows v1.4.4 hanya di Setup; validasi versi + SHA-256 `D2660B50A9ED59EADA480750561C96ABC2ED4C9A38C6A24D93E30E0977631398`, sertakan lisensi BSD, dan jangan mengunduh otomatis. Trust memakai ROOT store akun pemanggil; tidak ada UAC/helper elevasi.
- [x] Implementasikan setup HTTPS idempotent dengan SAN loopback, key di `%LOCALAPPDATA%\.liveplay\certs`, ACL folder CA/cert ke SID akun aktif dan SYSTEM, validasi cert/key, retry aman, serta state `needs-restart` hingga listener baru aktif.
- [x] Tambahkan route setup yang loopback dan memerlukan token operator, menolak forwarded request, tidak menerima argumen bebas, serta hanya memanggil helper tetap. Helper tidak ada pada portable build; server mempertahankan fallback HTTP.
- [x] Tab global Pengaturan Aplikasi menampilkan transport aktual, status HTTPS, aksi setup, feedback dan instruksi restart tanpa menyentuh sesi yang sedang berjalan.
- [ ] UAT Windows: clean install Setup, akun standar/admin, izin/ACL aktual, trust di browser dan CEF LIVE Studio, restart, `/game.html`, WSS, retry/fallback, serta akun Windows berbeda. Lulus bila browser/CEF akun operator mempercayai cert dan status aktif hanya muncul sesudah listener HTTPS baru berjalan.
- [x] Audit payload, rapikan struktur folder instalasi publik, dan bundle server runtime dengan `esbuild` tanpa mengubah perilaku runtime. `three`, `react`, `react-dom` dipindah ke `devDependencies`; `WebView2Bootstrapper.exe` diekstrak ke `{tmp}` dengan `deleteafterinstall`; Setup publik (`npm run build:setup`) mem-bundle server menjadi satu berkas minified `runtime/server.mjs` (`1,31 MB`), menaruh 2 DLL WebView2 di `bin/` via `<probing privatePath="bin" />`, menyimpan lisensi di `runtime/licenses/`, dan menghapus `dev/`, `docs/` internal, `node_modules/`, serta `.ts` mentah dari `{app}` (build portable internal `npm run build:release` tetap mempertahankan `.cmd` dan `docs/`). Payload `{app}` turun dari `139,31 MB / 4.277 berkas` menjadi **`95,85 MB / 23 berkas`** (`-43,46 MB`, `-4.254 berkas`), dan Setup `.exe` turun dari `34,00 MB` menjadi **`29,05 MB`**. `npm run build:setup` (`pnpm check`, `pnpm build`, `740/740` unit test, WebView2 launcher `--smoke`, `runBundledServerSmoke`, dan Inno Setup) lulus; tidak ada klaim enkripsi kode sebagai perlindungan.
- [x] Buat diagnostik setup HTTPS bertahap. Setup membaca ulang ACL setelah `icacls`, menolak pewarisan/akses tambahan, mencatat kode tahap gagal (folder, ACL, mkcert install, penerbitan, validasi, simpan) di log Operator, dan menampilkan arahan khusus tanpa merekam private key, token, isi cert, atau rincian proses/path. Tes injeksi membedakan keenam tahap.
- [x] Tambahkan tema Dashboard Terang/Gelap dengan default Terang, simpan preferensi di localStorage browser, terapkan langsung, pulihkan setelah reload, dan jangan ubah `/game` atau preview 3D.
- [ ] Audit dan seragamkan tipografi kecil, tombol, kontrol, status, notifikasi, modal, fokus, disabled, dan responsive layout pada semua tab/game dalam kedua tema. Ikuti tahapan dan kriteria lulus di [plan audit UI/UX tema](plans/plan-audit-ui-ux-tema-dashboard.md). **Progres:** token tombol Dashboard/disabled, metadata koin/TTS, aksi S.A.N.J.U.N.G., dan tombol modal Setup Azure diperbaiki; sweep tombol semua tab Warung Bakso/Panjat Pinang plus tiga dialog lulus di dua tema; fokus keyboard memenuhi ukuran/kontras pada dua tema; semua tab kedua game lulus pemeriksaan overflow/tombol pada 390 px. **Tersisa:** semua kontrol non-tombol, modal lain/toast/error, ukuran lain/zoom, GenericGameWorkspace, screenshot/UAT.
- [x] Perbarui packaging, SRS 12, WINDOWS, tes installer dan STATUS sesuai source pipeline yang tersedia.
- [ ] Setelah compile dan UAT, sinkronkan SRS 02/03, README, LOCAL, manual testing, hasil visual DPI, dan status HTTPS/installer sesuai bukti aktual.

### Syarat lulus

- Setup `.exe` dapat memasang dan membuka LivePlay di Windows x64 dari shortcut; runtime Node/mkcert dan kegagalan prasyarat tertangani jelas.
- Setup per-user tidak memerlukan elevasi rutin. Setup berulang idempotent dan tidak melaporkan HTTPS aktif sebelum server restart; browser/CEF target dan akun operator harus terbukti mempercayai CA.
- Cert/key aman di user-data, tidak disertakan dalam paket, tidak hilang saat upgrade, dan tidak dihapus tanpa pilihan eksplisit saat uninstall.
- Tab Pengaturan tersedia di semua game; tema tersimpan lintas reload/game; seluruh Dashboard dan dialog terbaca dalam dua tema; game 3D tetap konsisten.
- `pnpm check`, `pnpm test`, `pnpm build`, `pnpm e2e`, packaging test dan smoke install/update/uninstall Windows lulus; UAT CEF LIVE Studio membuktikan HTTPS dan WSS tepercaya.

## Jadwal LIVE fleksibel saat siaran aktif — S19.8 / P18

**Status:** Implementasi source dan tes otomatis selesai pada `dev`; UAT dengan TikTok LIVE Studio/Stream Deck nyata masih terbuka. Konfigurasi tersimpan terpisah dari antrean runtime; lihat [SRS S19.8](srs/03-dashboard-live-cycle-coins.md#s198--penyusunan-jadwal-fleksibel-saat-live--start-aman) dan bukti di [STATUS](STATUS.md).

- [x] Pisahkan akses edit/simpan jadwal dari kontrol arm; konfigurasi tetap dapat disunting/disimpan saat LIVE, `paused`, atau status `unknown`, tanpa aksi Stream Deck ketika menyimpan.
- [x] Tambah antrean saat Studio terbaca `live`: state `waiting_offline`, dua pembacaan offline berurutan sekitar 3 detik, pembatalan aman, horizon 7 hari, dan disarmed setelah restart.
- [x] Pertahankan arm langsung hanya pada status `offline`; tolak `paused`/`unknown` di UI/API. Badge sidebar memberi status `CEK` alih-alih menampilkan `unknown` sebagai `OFF`.
- [x] Jalankan preflight offline dan sumber URL sebelum perubahan game tiap ronde, lalu verifikasi ulang sebelum Start LIVE.
- [x] Pertahankan snapshot jadwal saat arm, aturan stop aman, dan isolasi Simulator dari Stream Deck.
- [x] Tambahkan tes API/state machine/UI-source untuk antre, live→offline, unknown/paused, cancel, restart, slot lewat, preflight/race, manual End LIVE, dan batas efek samping.
- [ ] UAT dengan LIVE Studio/Stream Deck nyata: edit dan simpan saat LIVE, antre lalu End LIVE manual, validasi transisi offline, dan restart saat antrean aktif. **Lulus:** LIVE manual tidak disentuh oleh save/queue, satu antrean memulai jadwal hanya setelah offline terverifikasi, dan restart tidak memulihkan antrean otomatis.

### Syarat lulus

- Operator dapat menyusun dan menyimpan jadwal saat status Studio apa pun tanpa mengganggu sesi atau siaran aktif.
- LIVE terverifikasi dapat diantrekan untuk dijalankan sesudah offline terverifikasi; status unknown/paused tidak pernah dianggap offline dan tidak dapat meng-arm.
- Pada setiap ronde, kegagalan preflight mencegah reset/switch game yang tidak perlu dan tidak mengirim Start LIVE.
- Jadwal konfigurasi dan snapshot aktif jelas terpisah; simulator, unit/API, dan browser tests relevan lulus. Implementasi belum lulus sampai ada bukti tes dan UAT LIVE Studio.

## Panjat Pinang — arena kampung 17 Agustus

- [x] Perkaya arena, tambah siklus langit/cuaca, dan hidupkan kegiatan latar.
- [x] Tambah variasi dialog, rem ucapan berulang, dan ringankan subtitle 9:16.
- [ ] UAT TikTok LIVE Studio dengan perangkat operator. Periksa keterbacaan subtitle, prioritas gift dan vote cuaca, serta kelancaran render saat sepi dan ramai.

## Tanya Jawab MC berbantuan AI — Panjat Pinang

Fitur baru untuk sesi istirahat (`PP08-08` di [SRS 08](srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md)) menggunakan **Local Gemini WebAPI Sidecar** (`http://127.0.0.1:4981/v1/chat/completions`).

- [x] Tambahkan mode **Tanya Jawab MC** (`sessionBreak.mode = 'mc-qa'`, fase `'break-qa'`) dan panel **Tanya Jawab MC (AI Local Sidecar)** di Dashboard Panjat Pinang (`apps/dashboard/games/panjat-pinang/mc-qa-panel.tsx`, `session-break-panel.tsx`). Kumpulkan kandidat pertanyaan LIVE dalam jendela 3 menit, saring spam, duplikat, URL, `blockedWords`, *per-user cooldown*, dan perintah game (`apps/server/mc-qa-core.ts`), lalu kirim kandidat beserta sumber jawaban yang disetujui (`knowledgeSource`) ke sidecar loopback dari backend (`apps/server/mc-qa-orchestrator.ts`).
- [x] Minta AI memilih maksimal tiga pertanyaan yang bisa dijawab dari sumber tersebut (`buildMcQaPrompt`). Validasi hasil di backend (`parseAndValidateMcQaReplies` — strip `<FollowUp/>`/fence, verifikasi `selected_id` asli, `confidence >= minConfidence`, sanitasi kata terlarang/URL) sebelum memesan klip TTS.
- [x] Buat satu klip untuk setiap pasangan pertanyaan dan jawaban melalui jalur TTS Panjat Pinang (`apps/server/tts-panjat.ts` `synthesizeQaClip`). Renderer (`apps/renderer-panjat/tts.ts`, `hud.ts`) menampilkan pertanyaan dan memutar klip satu per satu; animasi bicara (`onSpeakingChange`) mulai saat audio mulai dan berhenti saat klip selesai, gagal, atau dibatalkan.
- [x] Putar klip yang siap ketika sesi istirahat `'break-qa'` dimulai (`apps/server/mc-qa-routes.ts`, terikat `panjatScope`). Setelah klip terakhir atau waktu istirahat habis, alur kembali memanggil peserta teratas lewat `HADIR` lalu `3–2–1`. Pendaftaran dan prioritas antrean tetap dipertahankan selama pemrosesan AI maupun pemutaran.

### Syarat lulus

- [x] Unit test & simulator (`tests/panjat-mc-qa.test.ts`, `748/748` suite penuh, `audit:interactions panjat-pinang` 16/16) membuktikan pemrosesan 3 menit non-blocking, hasil 0–3 pilihan, Dry-Run, Circuit Breaker, serta pembatalan klip lama saat reset/tutup/ganti sesi.
- [ ] UAT lokal bersama Local Gemini WebAPI Sidecar (`http://127.0.0.1:4981`) dan sesi LIVE nyata: verifikasi audio & caption pertanyaan di layar 9:16 serta pemulihan saat sidecar/TTS lambat atau mati.

## Lanjutan Ekosistem AI Sidecar & Multi-Game (Backlog Terencana)

- [x] **Implementasi Local Gemini Sidecar (`127.0.0.1:4981`) & Playwright Cookie Harvester:** bangun `services/gemini-sidecar/` (FastAPI `local_server.py`, `gemini_session_manager.py`, `cookie_parser.py`, watcher 3 detik, atomic reload, round-robin failover, harvester sekuensial `concurrency = 1` `extract-gemini-cookies.mjs` & `sync-gemini-cookies.mjs`, data privat di `%LOCALAPPDATA%\.liveplay\gemini-sidecar\`, serta `npm run sidecar:start`/`sidecar:sync`/`sidecar:login`). Lulus `4/4` Pytest + `752/752` unit test Node; terisolasi dari Setup publik. Lihat [plan-local-gemini-sidecar.md](plans/plan-local-gemini-sidecar.md).
- [x] **Menu Setup AI & Profil Chrome Login di Dashboard:** tambahkan kartu global **AI & Profil Chrome Gemini** (`apps/dashboard/gemini-setup-card.tsx`, `gemini-cookie-status.ts`, `app-settings.tsx`) di tab Pengaturan Aplikasi dengan status 4-mode anti-false-alarm (`active`, `syncing`, `cookie_expired_sync_only`, `login_required`), cooldown polling cerdas (`300 dtk` / `25 dtk`), tombol **Buka Chrome Login (`--headed`)**, **Sync Semua**, dan API bertoken + anti-tunnel (`apps/server/gemini-setup-routes.ts`). Lulus `29/29` tes terarah & `755/755` suite penuh. Lihat [plan-dashboard-gemini-sidecar-ui.md](plans/plan-dashboard-gemini-sidecar-ui.md).
- [x] **Lifecycle Otomatis Sidecar (1-Klik Bersama LivePlay):** jalankan Sidecar Python lokal di latar belakang lewat tombol **Nyalakan Sidecar** / **Hentikan Sidecar** di Pengaturan Aplikasi (`apps/server/gemini-sidecar-lifecycle.ts`, `POST /api/gemini-setup/sidecar/start` & `/stop`), dengan *single-flight start* dan *clean shutdown* otomatis saat LivePlay ditutup (`onClose`) tanpa proses yatim. Lulus `9/9` tes terarah, `tsc --noEmit`, dan `npm run build`.
- [x] **Tahap 1 — Kartu Q&A 2-baris & animasi bicara MC (`renderer-panjat`):** pisahkan tampilan komentar penonton (`💬 @username · i/N` + pertanyaan) dan jawaban MC (`🎙️ MC` + equalizer bicara aktif + jawaban) ke kartu khusus `.pp-qa-card` zona aman `9:16` (`apps/renderer-panjat/tts.ts`, `index.ts`, `style.css`) dengan animasi gelombang suara yang menyala saat `audio.onplaying` dan berhenti saat selesai/gagal/batal.
- [x] **Tahap 2 — Peringatan kesiapan LIVE, fallback TTS `browser`, & auto-lanjut `break-qa`:** tampilkan peringatan jelas di `McQaPanel` saat `Dry-Run = ON`, `TTS = OFF`, atau mode istirahat bukan `mc-qa`; dukung pengiriman klip Q&A untuk engine `browser` SpeechSynthesis; serta auto-lanjut aman setelah durasi baca klip Q&A selesai agar `break-qa` tidak diam menunggu sisa 60 detik (`apps/server/mc-qa-routes.ts`, `apps/dashboard/games/panjat-pinang/mc-qa-panel.tsx`).
- [x] **Tahap 3 — Auto-Rolling Cookie 3 jam & Reactive Auto-Heal (`502`):** hubungkan pemicu auto-heal headless 1x saat sidecar membalas `502 UNAUTHENTICATED`/`NO_ACTIVE_SESSIONS` dengan cooldown anti-thrashing 20 menit di `mc-qa-orchestrator.ts`, serta jadwal penyegaran cookie otomatis tiap 3 jam di `gemini-setup-routes.ts` (bersih di `onClose`). Lulus `758/758` unit test & `16/16` audit Panjat Pinang.
- [x] **AI MC-QA V2 (`PP08-08-V2`) — Mode Respon AI, Rentang 2–10 Menit / 1–5 Jawaban, Kurasi On-Demand & Database Cadangan SQLite (`mc_qa_cache`):** implementasikan dropdown Mode Respon AI (`balanced` default / `questions_only` / `engagement`), input Topik Terlarang, rentang `2–10` menit & `1–5` pertanyaan di Dashboard, kurasi *on-demand* saat `break-qa` terbuka dengan `readyClipCount === 0`, serta tabel SQLite `mc_qa_cache` (pencocokan Jaccard `>= 0.65`, LRU `15` menit, fallback saat Sidecar offline). Lulus `766/766` unit test & `16/16` audit Panjat Pinang. Lihat [plan-panjat-mc-qa-v2.md](plans/plan-panjat-mc-qa-v2.md) dan [SRS 08](srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md).
- [ ] **Fallback Provider Gemini Official API Key (Setup Publik):** tambahkan opsi adapter `Gemini API Resmi` dengan penyimpanan API Key write-only terenkripsi DPAPI (pola `tts-secrets.ts`) agar user `LivePlay-Setup-*.exe` publik dapat memakai Tanya Jawab MC tanpa Python/Playwright.
- [ ] **Ekspansi AI Q&A ke Warung Bakso (Multi-Game):** hubungkan orkestrator Q&A yang sama ke Koki Warung Bakso saat momen *idle*, dengan prioritas di bawah order, gift, dan drama V5 S.A.N.J.U.N.G.

### Syarat lulus

- Sidecar lokal & Dashboard UI lulus unit test (Pytest/Node mock penuh tanpa jaringan/browser nyata), tidak membocorkan cookie/kredensial ke repo atau Setup publik, serta lolos UAT login `--headed` → `Cookies: Aktif` → kurasi Dry-Run/LIVE.
- Setiap item opsional (Lifecycle 1-klik, Gemini API Key DPAPI, Ekspansi Warung Bakso) dibuatkan SRS & tes perilaku sebelum diaktifkan secara default.

## Jawaban chat di luar trigger Warung Bakso

Tahap pertama dibatasi pada Warung Bakso. Classifier, bank, serta jalur runtime dengan sakelar OFF bawaan tersedia. Rincian tahap ada di [rencana teruji](plans/plan-database-pusat-chat-luar-trigger.md).

- [x] Finalkan lima kategori, template bank, dan default sakelar OFF untuk Warung Bakso. Scope `_global` dan hint game lain ditunda hingga implementasi pertama teruji.
- [x] Bangun bank SQLite Warung, pacing dasar, integrasi setelah parser, dan sakelar Dashboard. Gunakan classifier bersama yang sudah dibuat.
- [x] Tambah aturan keyword aman yang dapat dikelola operator lewat API dan Dashboard.
- [ ] Uji isolasi game/sumber, trigger yang tetap berjalan, urutan prioritas TTS, migrasi database lama, dan browser simulator; sisakan UAT audio/LIVE perangkat pemilik.

### Syarat lulus

- Komentar di luar trigger hanya memperoleh jawaban aman bila fitur aktif dan slot TTS kosong; bank Warung dapat dikelola tanpa memengaruhi bank Panjat Pinang. Semua tes dan audit terkait lulus.

## Kebijakan follow dan jatah order non-follower — Warung Bakso

- [x] Tambahkan pilihan kebijakan order di **Aturan Gameplay (tanpa reset)**:
  - **0 order bebas:** wajib follow sejak order pertama.
  - **2 order bebas:** aturan saat ini; mulai order ketiga wajib follow.
  - **Tanpa batas:** semua penonton boleh order tanpa syarat follow.
- [x] Simpan dan terapkan perubahan kebijakan saat sesi berjalan tanpa reset; pertahankan **2 order bebas** sebagai default kompatibel.
- [x] Pisahkan kebijakan syarat follow dari **prioritas antrean follower**; pengaturan prioritas tetap dapat diatur terpisah dan tidak otomatis berubah saat mode jatah order diganti.
- [x] Tentukan dan uji dampak pergantian mode terhadap kuota yang sudah terpakai pada sesi berjalan; jangan menghapus riwayat order atau mengubah data pengguna secara diam-diam.
- [x] Sinkronkan kontrak SRS Warung Bakso ([SRS 28](srs/warung-bakso/28-follow-gated-order-dan-prioritas.md)), konfigurasi tersimpan (`nonFollowerOrderLimit`), UI (`workspace.tsx`), serta versi (`Beta 7.33`).
- [x] Tambahkan tes perilaku ketiga mode, default kompatibel, perubahan tanpa reset, dan prioritas antrean yang tetap independen (`tests/follow-gated-order.test.ts`, 12/12 lulus).

### Syarat lulus

- Operator dapat memilih dan menyimpan ketiga mode di Gameplay tanpa reset, dan perubahan segera tersinkron ke seluruh konsumen Dashboard.
- Mode **0** menolak order non-follower pertama; mode **2** menerima dua order lalu mensyaratkan follow mulai order ketiga; mode **tanpa batas** menerima order tanpa syarat follow.
- Prioritas antrean follower tetap mengikuti pengaturan tersendiri pada semua mode.
- Tes dan SRS mencakup batas sesi, order yang ditolak, serta pergantian mode ketika sesi sedang berjalan.

## VIP dari enam gift berurutan — Warung Bakso

- [x] Perluas akses VIP ke gift Mawar, Parfum, Donat, Corgi, Galaxy T5, dan TikTok Universe T6 berdasarkan identitas katalog; gift lain di tier sama tidak otomatis mendapat VIP.
- [x] Gunakan satu karakter layanan VIP untuk adegan gift/meja; langsung menuju kursi kosong, menunggu FIFO saat penuh, tidak menggusur pelanggan, dan tidak memberi order/mangkuk gratis.
- [x] Kunci konversi koin → durasi: T1 30 dtk, T2 60 dtk, T3 90 dtk, T4 180 dtk, T5 300 dtk, T6 600 dtk per unit; batas kumulatif 1.800 dtk. Corgi katalog adalah 299 koin.
- [x] Pertahankan timer yang berhenti ketika antre atau sesi dijeda, adegan/receipt/statistik satu kali, batas order follow, serta kebijakan VIP FIFO saat kursi penuh.
- [x] Petakan ulang hitung mundur di atas kepala karakter menjadi badge `VIP · MM:SS` angka tabular (`apps/renderer/vip-label.ts`, `apps/renderer/index.ts`) yang membaca saldo authoritative `vipRemainingMs`, serta lulus unit test (`tests/renderer.test.ts` & `tests/tahap10-ui-polish.test.ts`).
- [ ] Verifikasi visual/UAT 9:16 untuk badge `VIP · MM:SS` pada nama panjang, multi-VIP, jeda/antre, dan uji overlap safe-zone di pratinjau/Browser Source 1080×1920.
- [x] Sinkronkan PRD P19, SRS 07 dan enam SRS gift; tes tier, count, cap, deduplikasi, reuse karakter, antrean, timer, dan output event.

**Rencana:** [`plan-vip-enam-gift-warung-bakso.md`](plans/plan-vip-enam-gift-warung-bakso.md). **Kode Fase A/B/C (badge `VIP · MM:SS`) selesai & lulus unit test; tersisa UAT/verifikasi visual 9:16.** **Lulus bila:** badge cocok dengan saldo authoritative, mengikuti pause/seat state, dan tidak overlap pada layar 9:16.

## Tantangan Micro-Challenge Warung Bakso — kontrol live tanpa reset

- [x] Tambahkan sakelar tantangan mandiri di **Aturan Gameplay (tanpa reset)** agar operator dapat mematikan tantangan tanpa mematikan dialog V5 S.A.N.J.U.N.G. atau drama.
- [x] Tambahkan pengaturan **Jarak minimum antar pembukaan tantangan**, default 120 detik dan rentang 60–600 detik; kondisi yang belum layak atau sesi sibuk dapat memperpanjang jeda aktual.
- [x] Pertahankan tantangan aktif secara bawaan dan terapkan pengaturan live tanpa reset; Dashboard operator langsung disinkronkan setelah server menerima perubahan.
- [x] OFF membatalkan tantangan aktif dan membersihkan banner/status tanpa ucapan hasil palsu atau efek bersih tertunda; dialog V5, drama, pesanan, dan sesi tetap berjalan.
- [x] ON kembali tidak memulihkan tantangan yang dibatalkan dan menunggu interval penuh sebelum pembukaan selanjutnya.
- [x] Sinkronkan SRS `WB-SANJUNG-CHALLENGE` untuk kelima jenis termasuk `challenge-weather`.
- [x] Tes default, validasi interval, perubahan interval live, pembatalan, dan jadwal minimum start-to-start. Audit cabang OFF agar tidak membuka tantangan baru.

### Catatan perilaku saat ini

- Dashboard kini menyediakan sakelar mandiri dan jarak minimum; kontrol hanya mengatur challenge, sementara V5/drama tetap independen.
- Ada 5 jenis: `challenge-joget`, `challenge-pedas`, `challenge-clean`, `challenge-weather`, dan `challenge-tap-wake`.
- Default interval minimum start-to-start 120 detik; tantangan aktif 30 detik dan fase hasil 5 detik tercakup dalam interval tersebut.
- Log LIVE 30 menit yang dievaluasi mencatat 14 aktivasi tantangan. Angka itu menjadi konteks evaluasi, bukan target perilaku yang dijamin.

## Gaya Koki Custom Dinamis S.A.N.J.U.N.G.

- [x] Izinkan slug gaya custom tervalidasi, simpan tone impor di SQLite, dan pilih entri yang tone-nya cocok dengan gaya aktif.
- [x] Tampilkan tone yang tersedia dari bank pada dropdown, sediakan kontrol untuk menambah/mengaktifkan gaya custom, dan sinkronkan SRS.
- [x] Uji round-trip impor → daftar tone → pemilihan engine; gaya bawaan tetap kompatibel.

### Syarat lulus

- Sakelar ON/OFF dan jarak minimum bisa disimpan tanpa reset serta langsung terlihat di seluruh Dashboard.
- OFF membatalkan tantangan aktif dengan bersih tanpa klaim kemenangan/kedaluwarsa palsu; fitur S.A.N.J.U.N.G. lain tetap berjalan.
- ON hanya memulai tantangan yang memenuhi syarat dan tidak melanggar jarak minimum pembukaan-ke-pembukaan.
- Tipe tantangan, interval, label, serta efek pembatalan sesuai antara kode, tes, dan SRS Warung Bakso.

## Paritas Fitur Multi-Game & Kesehatan Kode — `S31` (`warung-bakso` vs `panjat-pinang`)

Rincian perbandingan 8 dimensi, celah paritas, dan metrik berkas dicatat di [SRS 13 — Perbandingan & Paritas Multi-Game](srs/13-perbandingan-dan-paritas-multi-game.md).

- [x] **`S31-01` — Modularisasi `games/panjat-pinang/play.ts` (`< 1.000` baris):** ekstrak `games/panjat-pinang/play-social.ts` (`232` baris) & `mergePanjatLiveRules` di `preset.ts` sehingga `play.ts` turun dari `1.071` menjadi `961` baris.
- [x] **`S31-02` — Mode Sapaan Penonton Masuk (`JOIN_NEW` / `JOIN_RETURNING`) di Panjat Pinang:** perbanyak bank dialog SQLite `JOIN_NEW` (`12` kalimat) & `JOIN_RETURNING` (`12` kalimat) di `games/panjat-pinang/dialogue-store.ts`, hubungkan event `JOIN` dengan cooldown (`20` dtk), TTS `tts-panjat.ts`, dan sakelar `Sambut penonton masuk (JOIN)` (`joinEnabled`, default **`true` / ON**) di Dashboard Panjat Pinang tanpa reset.
- [ ] **`S31-03` — Ekspansi AI Q&A (Local Gemini Sidecar) ke Warung Bakso:** gunakan orkestrator Q&A yang sama saat momen *idle* Warung Bakso di bawah prioritas order/gift/drama V5.
- [ ] **`S31-04` — Balas Komentar Luar Trigger (`Other Chat Reply`) di Panjat Pinang:** sambungkan `other-chat-router.ts` dengan sakelar default OFF tanpa bentrok dengan buffer AI MC Q&A.
- [ ] **`S31-05` — Kontrol Volume SFX & Mode Ambience Live di Warung Bakso:** setarakan kontrol `sfxVolume`, `ambienceMode`, dan `ambienceVolume` tanpa reset seperti di Dashboard Panjat Pinang.
- [ ] **`S31-06` — Kebijakan Follow-Gated Antrean Gratis (`NAIK`) di Panjat Pinang:** tambah opsi pembatasan antrean gratis non-follower tanpa mengganggu jalur VIP/Rose berbayar.
- [ ] **`S31-07` — Micro-Challenges & Drama/Duet Berkala di Panjat Pinang:** tambah tantangan mini opsional dengan sakelar mandiri ON/OFF tanpa reset.
- [ ] **`S31-08` — Modularisasi Proaktif `games/warung-bakso/play.ts` (`< 900` baris):** ekstrak helper dari `993` baris sebelum menambah fitur baru agar tetap aman di bawah batas `1.000` baris.

### Syarat lulus

- Setiap item `S31-xx` dikerjakan dengan pendekatan TDD, menjaga semua berkas `< 1.000` baris, tidak merusak kontrak game lain, dan lulus `npm run check`, `npm run build`, `npm test`, serta `npm run audit:interactions` pada game terkait.
- Status pada [SRS 13](srs/13-perbandingan-dan-paritas-multi-game.md), `docs/TODO.md`, dan `docs/STATUS.md` disinkronkan setelah tiap item terverifikasi.

## Live Game Hot-Swap (`Portal Switcher` — Tahap 1 Mode A + Kesiapan Hub Host Tahap 2) — `S33`

**Status:** TERENCANA (belum diimplementasikan). Rencana teknis lengkap diarsipkan di [plan-portal-switcher-hot-swap.md](plans/plan-portal-switcher-hot-swap.md). Prasyarat kebersihan server (`COMEBACK` `prevLastSeen`, hapus double-counting `evalStore.recordSpeech()`, sinkronisasi durasi Panjat Pinang) sudah selesai di `9dbf5de`.

- [ ] **Dokumentasi SRS `S33`:** Buat `docs/srs/15-portal-switcher-hot-swap.md` dan daftarkan di `docs/SRS.md` sebelum mulai mengedit kode.
- [ ] **State Machine, Trigger Gift Server & Transition Event Buffer (`apps/server/portal-switch.ts` & `portal-routes.ts`):** Implementasikan siklus `IDLE → COUNTDOWN (8–10 dtk, TTS P0) → TRANSITIONING (2–3 dtk) → LOCKED (default 300 dtk)`, *TikFinity Zero-Drop* (tanpa `bridge.stop()`), buffer `GIFT`/`FOLLOW` (maks 50 event / 5 dtk) dengan replay otomatis ke Game B, evaluasi `portalSwitch.onGift()` (mode `direct`/`bar`/`hybrid` + 7 field config SQLite `portalEnabled`, `portalMode`, `portalCountdownSec`, `portalLockSec`, `portalBarTargetCoins`, `portalGiftMap`, `portalPlaylist` + anti-tabrakan), guardrails validasi + rollback aman, serta endpoint `/api/portal/{status,trigger,cancel,config}` — sambil menjaga `apps/server/index.ts < 1.000` baris (`~985` baris).
- [ ] **Sinkronisasi `liveCycle`, `viewerWatchdog` & Kesiapan Hub Host:** Tambah `liveCycle.notifyHotSwap(newGameId, newSessionId)` (wariskan `remainingMs` ronde LIVE ke Game B, siapkan field opsional `returnToHubGameId` untuk Hub Host Tahap 2), `viewerWatchdog.rebindSession(newSessionId)` tanpa mereset timer sepi, dan properti opsional `role?: 'hub'` di `games/registry.ts`.
- [ ] **Kontrak SDK, WS, Overlay `/game` & Packaging:** Tambah tipe `PortalSwitchRequest`, `SummonContext`, `PortalSnapshot` (termasuk `bar?`), hook `GamePlugin.onSummon?()`, komponen 9:16 FYP-Safe `packages/game-sdk/portal-overlay.ts`, eksplisit `dispose()` WebGL + audio sebelum reload di kedua renderer, dan daftarkan berkas runtime baru di `packaging/stage.ts`.
- [ ] **Tes Otomatis (`tests/portal-switch.test.ts`):** Verifikasi hot-swap `warung-bakso ↔ panjat-pinang` saat `running` & `liveCycle.phase === 'live'` tanpa memutus `bridge`, replay `GIFT`/`FOLLOW` ke Game B + `daily_coin_ledger`, mode `direct`/`bar`/`hybrid`, anti-switch saat `LOCKED`, pewarisan `remainingMs`, rollback aman, serta switch 3x berturut-turut + `dispose()` WebGL.

### Syarat lulus

- `npm run check`, `npm run build`, `NODE_OPTIONS=--use-system-ca npm test` (termasuk `tests/portal-switch.test.ts` & `tests/packaging.test.ts`), dan `npm run audit:interactions -- --json` lulus penuh pada kedua game.
- Seluruh berkas tetap `< 1.000` baris (`apps/server/index.ts < 1.000`), `0` gift hilang saat jendela `TRANSITIONING`, dan tidak ada kebocoran VRAM/listener pada switch berulang di Simulator. UAT LIVE Studio dicatat terpisah.

## Penyelarasan 1 Master Katalog Gift & Perapian Sisa Kontradiksi (`Blueprint 02`) — `S34`

**Status:** TERENCANA (belum diimplementasikan). Rencana teknis tervalidasi terhadap `dev @ 8b0bd03` diarsipkan di [plan-master-gift-catalog-and-cleanup.md](plans/plan-master-gift-catalog-and-cleanup.md). Catatan: 5 dari 7 kontradiksi §6 Blueprint 02 (`joinCooldownSec`, `JOIN` lepas dari `v5Dialogue`, proteksi klip `JOIN` Panjat Pinang, sinkronisasi durasi Panjat Pinang, deduplikasi `core` & transaksi atomik `daily-coins`) **sudah selesai** di `9dbf5de` & `AUDIT-F02`/`F03`.

- [ ] **1 Master Katalog Gift (`packages/game-sdk/gift-catalog.ts`):** Tambah `portalSafe?: boolean`, `isSignatureBypassCatalogKey()`, dan `resolveCanonicalGift(giftId, giftName, explicitCoins)` sebagai *Single Source of Truth* untuk 46 Gift (`T1`–`T6`).
- [ ] **Migrasi Ringan per Game & Anti-Bentrok Signature Bypass:** Arahkan `games/warung-bakso/gifts.ts` & `games/panjat-pinang/gifts.ts` agar 100% memakai `resolveCanonicalGift()` (nilai `eventCoins` identik lintas Server/WB/PP), hapus field `points` mati di `V3_GIFTS`, dan tandai `cabai`/`donat`/`kacamata`/`corgi` sebagai Signature Bypass (rekomendasi bersih Portal: `api-unggun`, `sunset-bali`, `airdrop-box`, `champion`).
- [ ] **Sisa Perapian Warung Bakso:** Tandai `hypeOverflowCap` sebagai `@deprecated` di `games/warung-bakso/preset.ts`, serta *(opsional menunggu konfirmasi saat eksekusi)* pisahkan `KELUAR` (pulang sopan) vs `KABUR`/`LARI` (`DINE_AND_DASH`) lewat helper `payment-policy.ts` sambil menjaga `games/warung-bakso/play.ts < 1.000` baris.
- [ ] **Tes Otomatis (`tests/master-gift-catalog-s34.test.ts`):** Verifikasi kesamaan `eventCoins` untuk seluruh 46 Gift lintas Server/WB/PP, aturan `portalSafe`, penghapusan `points` mati, dan deprekasi `hypeOverflowCap`.

### Syarat lulus

- Nilai `eventCoins` 46 Gift identik 100% antara `dailyCoins` Server, Warung Bakso, dan Panjat Pinang; seluruh berkas tetap `< 1.000` baris.
- `npm run check`, `npm run build`, `NODE_OPTIONS=--use-system-ca npm test` (termasuk `tests/master-gift-catalog-s34.test.ts`), dan `npm run audit:interactions -- --json` lulus penuh.
