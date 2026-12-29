# LivePlay v0.9.0-beta.7.17 • Serah terima

## 29 Desember 2026 · P19 — Menu gift Panjat Pinang dan dua jalur antrean berbasis bukti

- **Selesai/keputusan:** Dashboard Panjat memisahkan Aksi gratis, 6 konsep Bantu, 8 konsep Gimik & ganggu, aturan Jalur VIP, dan alat tes berurutan dalam panel lipat. Deskripsi gift mode bawaan diselaraskan dengan perilaku aktual: Petir/Es Krim kecil visualnya ganggu tetapi fisikanya dorong; ledakan hype dapat mengganti adegan gift. HUD overlay menyingkirkan papan opsi 3×3 yang tersembunyi dan menampilkan antrean VIP/Reguler ringkas. Skor, parser, efek gift, 10-koin per event untuk VIP, 2/8 slot, dan dua lapis efek+energi **tidak diubah**. Fase ini mengubah pembagian/nama menu dahulu; alasan dan batas inferensi studi TikTok/antarmuka LIVE ada di `docs/plans/panjat-pinang-menu-evidence.md`. Harga/nama akun TikTok belum diverifikasi, jadi katalog disebut konsep simulator, bukan resmi.
- **Berkas utama:** `games/panjat-pinang/gifts.ts`, `apps/dashboard/games/panjat-pinang/workspace.tsx`, `apps/dashboard/theme.css`, `apps/renderer-panjat/{hud,hype-hud}.ts`, `apps/renderer-panjat/style.css`, `tests/panjat-menu-ux.test.ts`, `docs/srs/panjat-pinang/{03,04}*.md`, `docs/SRS.md`, memo bukti, STATUS. Kebutuhan `P19`; tidak ada perubahan kontrak snapshot/versi.
- **TDD/verifikasi:** tes baru mula-mula gagal karena helper kelompok/deskripsi belum ada, lalu `node --test tests/panjat-menu-ux.test.ts tests/panjat-renderer.test.ts tests/panjat-standard-sync.test.ts` **17/17**. `pnpm test:panjat` **53/53** setelah koreksi teks Antrian; `tests/packaging.test.ts tests/dashboard-multigame.test.ts` **9/9**; `pnpm build` lulus; audit `npm run audit:interactions -- panjat-pinang --json` **15/15**, `ppPageErrors=0`, log anonim lulus; `node scripts/browser.mjs` lulus. Rekaman simulator `npm run record:eval -- panjat-pinang --duration=8` lulus; frame 4 dtk 540×960 ditinjau dan menunjukkan tiang/pemanjat serta dua jalur tanpa saling menutup. `pnpm test` akhir **434/435**: satu CTA Warung lama (`follow` vs `free`). `pnpm check` masih gagal pada error dasar Warung dan tipe `tests/eval-scenario.test.ts`; tidak ada error di berkas menu yang diubah.
- **Keterbatasan:** belum ada pengukuran A/B retensi, verifikasi gift/harga akun TikTok, screenshot Dashboard dari sesi browser, crop 9:19.5, audio/TTS LIVE, atau UAT pemilik. Riset e-commerce/penonton dewasa adalah dasar hipotesis desain, bukan bukti lift performa game. Petir/Es Krim kecil yang malah mendorong tetap selisih desain-vs-logika; jangan ubah aturan dalam fase menu ini.
- **Satu langkah berikutnya:** UAT operator pada Dashboard dan overlay 9:16/9:19.5 dengan gift 14/14 serta antrean 2 VIP + 6 reguler; lulus bila semua tombol mengirim gift yang tepat, label/urutan kedua jalur terbaca tanpa menutup pemanjat saat gift/cliffhanger, dan tidak ada klaim harga resmi. Baru setelah itu putuskan bersama apakah logika Petir/Es Krim perlu berubah.

## 29 Desember 2026 · Perekaman evaluasi Panjat Pinang 3 menit

- **Permintaan:** rekam Panjat tepat 3 menit dan pastikan seluruh animasi/interaksi utama tampil.
- **Perubahan harness:** `scripts/eval-scenario.mjs` menerima durasi maksimal 180 detik dan membuat skenario sintetis Panjat: pintasan komentar 1–6, NAIK berulang, 250 Like, Follow, Share, vote hujan 3 orang, joget/keluar, dan masing-masing **14/14 gift aktif** satu kali dengan jeda 10,5 detik. `scripts/record-eval.mjs` memakai skenario ini khusus untuk `panjat-pinang`; perekaman tetap loopback simulator dan tidak menyambung TikFinity/LIVE. `tests/eval-scenario.test.ts` menguji cap durasi dan cakupan skenario.
- **Bukti:** `node --test tests/eval-scenario.test.ts tests/panjat-standard-sync.test.ts tests/panjat-renderer.test.ts` **15/15**; `pnpm build` lulus. Rekam `npm run record:eval -- panjat-pinang --duration=180` lulus. `ffprobe` mengukur `recordings/panjat-pinang/eval-180s.webm` tepat **180.000 detik**, 26,650,672 byte, video 540×960 tanpa audio. Contact sheet dari frame tiap 10 detik diperiksa: semua 14 callout gift tampil, serta HUD, arena dan fase lomba terlihat.
- **Keterbatasan:** frame sampel mengonfirmasi callout dan lintasan sesi; tidak membuktikan setiap frame transisi secara kontinu, kualitas TTS, crop 9:19.5, atau UAT perangkat/LIVE. Ini rekaman simulator sintetis. Semua berkas di bawah `recordings/` lokal dan diabaikan Git.
- **Satu langkah berikutnya:** putar video penuh dan tandai transisi prop masing-masing gift (khususnya Jari Hati, Parfum, Galaxy/Money Gun, Corgi, serta efek Troll) dan momen menang/jatuh/cliffhanger. Lulus bila tiap aksi tampak jelas, selesai sebelum aksi berikutnya, dan area pemanjat tetap terlihat.

## 29 Desember 2026 · `P19` / Panjat `3.2.1` — Perintah cepat, metrik Like, zona aman, kapur 3D

- **Keputusan/dampak:** efek gift langsung + hype bersama dan 14 pemetaan gift tetap; aturan koin/score gift tidak diubah. Komentar angka tunggal `1–6` menjalankan PINANG/NAIK/LICIN/KAPUR/JOGET/vote HUJAN, sehingga penonton gratis lebih cepat ikut lomba. `totalLikes` kumulatif kini terpisah dari `likeCount` sisa milestone; field snapshot hype bertambah secara kompatibel pada envelope v1 dan versi game menjadi `3.2.1` (`versionTag v3.2.1`). Gift Jari Hati memperlihatkan lingkar kapur 3D yang berputar 2,6 dtk; CSS memindahkan HUD ke margin ponsel dan `?safezone=1` menampilkan garis debug. Manifest paket memasukkan impor runtime `apps/server/local-https.ts` yang sebelumnya hilang.
- **Berkas utama:** `games/panjat-pinang/{phrases,hype-tank,play}.ts`, `games/registry.ts`, `apps/renderer-panjat/{hud,comedy-props}.ts`, `apps/renderer-panjat/style.css`, `apps/dashboard/games/panjat-pinang/workspace.tsx`, `packaging/stage.ts`, `tests/{panjat-standard-sync,panjat-hype}.test.ts`, `docs/srs/panjat-pinang/{02,03,04}*.md`, plan dan STATUS.
- **TDD:** `tests/panjat-standard-sync.test.ts` awalnya **0/3**, lalu setelah perintah/metrik/CSS **3/3**; tes tambahan lingkar kapur dan guard overlap CSS awalnya gagal, lalu seluruhnya **4/4**. `pnpm test:panjat` **49/49**; tes terarah lintas parser/renderer **27/27**; `tests/packaging.test.ts` **2/2** setelah koreksi manifest. `pnpm build` lulus; `npm run audit:interactions -- panjat-pinang --json` **15 skenario Panjat**, semua backend/DOM lulus, `ppPageErrors=0`, log anonim lulus; `node scripts/browser.mjs` lulus. `npm run record:eval -- panjat-pinang --duration=8` lulus (video lokal di `recordings/panjat-pinang/latest-eval.webm`); frame 4 dtk 540×960 ditinjau, CTA/antrean tidak tampak saling menutup. `pnpm test` **428/429**: satu kegagalan lama `tests/cta-regression.test.ts` (Warung, `follow` vs `free`). `pnpm check` tetap gagal pada lima error dasar branch di `apps/renderer/hud.ts`, `tests/dialogue-v6.test.ts`, `tests/hud.test.ts` (Warung), bukan file Panjat baru.
- **Keterbatasan:** belum ada katalog 46 gift/6 tier di dasar branch; carry poin Like per penonton dan gimmick `PROTES/CURANG` belum dibuat. Zona aman diuji CSS/statis dan satu frame rekaman simulator 540×960, tetapi crop ponsel 9:19.5, seluruh momen gift/cliffhanger, keterbacaan animasi tanpa suara, audio LIVE Studio, dan UAT pemilik belum lulus. Test/build tidak membuktikan siaran LIVE nyata.
- **Satu langkah berikutnya:** evaluasi visual Panjat pada screenshot/video simulator 1080×1920 + crop 9:19.5 dengan `?safezone=1`, lalu rapikan papan gratis/gift tanpa mengubah aturan gift. Lulus bila pemanjat, puncak, hasil, CTA, dan antrean terbaca tanpa overlap pada gift, cliffhanger, dan handover; lakukan UAT perangkat pemilik terpisah.

## 29 Desember 2026 · `P19` — Analisis tujuan Panjat Pinang 3D (branch `panjat-pinang`)

- **Tujuan/keputusan:** lomba 17-an gratis di tiang 15 m dengan konflik Helper/Troll, cliffhanger, hasil dan giliran baru yang jelas. Gift adalah adegan hiburan sukarela, bukan syarat menang. Dua lapis aktif—efek gift langsung dan tangki energi bersama—dipertahankan; aturan gift tidak diubah bersamaan dengan menu. Dampak: P19 dan lima spesifikasi Panjat kini membedakan kondisi aktif dari target animasi.
- **Berkas:** `docs/PRD.md`, `docs/SRS.md`, `docs/srs/panjat-pinang/README.md` dan `01`–`05`, `docs/plans/plan_standarisasi_panjat_pinang.md`, `docs/STATUS.md`. Plan asal berada pada `dev`; worktree ini dibuat dari `origin/main` tanpa menggabungkan pekerjaan `dev`.
- **Selisih:** dasar branch hanya memiliki 14 gift, bukan katalog bersama 46 gift/6 tier; parser angka `1–6`, `totalLikes` kumulatif, dan `?safezone=1` belum aktif. Koreografi 3D sudah ada untuk 14 key, tetapi keterbacaan sebab-akibat tanpa suara dan crop ponsel belum dibuktikan. Nilai dalam SRS monolitik tidak semuanya mengikuti kode terbaru.
- **Tes:** `pnpm install --frozen-lockfile` lulus; `pnpm build` lulus. `node --test tests/panjat-physics.test.ts tests/panjat-hype.test.ts tests/panjat-renderer.test.ts tests/packaging.test.ts`: **18/19 lulus**, satu gagal karena `apps/server/local-https.ts` belum masuk manifest packaging pada dasar branch. `pnpm check` gagal pada lima error lama `apps/renderer/hud.ts`, `tests/dialogue-v6.test.ts`, dan `tests/hud.test.ts`; tidak ada pada berkas Panjat yang diubah (fase ini hanya dokumentasi). `git diff --check` lulus.
- **Keterbatasan:** belum ada kode animasi/menu baru atau uji browser/UAT; target 46 gift tidak dapat dinyatakan lulus dari dasar branch ini. Kegagalan baseline check/packaging perlu diselesaikan terpisah sebelum gate integrasi hijau.
- **Satu langkah berikutnya:** tulis tes gagal untuk pintasan komentar `1–6` dan `totalLikes`/carry poin pada Panjat, lalu implementasikan tanpa mengubah aturan gift. Lulus bila tes baru dan regresi Panjat relevan hijau, menu yang terlihat cocok dengan parser, dan perubahan SRS/STATUS serta commit/push terverifikasi.

## 29 Desember 2026 · `[WB-NPC-RANDOM]` — Nama Username Acak & Variasi Warna NPC

- **Masalah:** sebelumnya `npcLabels` hanya berisi 3 nama statis berulang (`Tamu Warung`, `Pelanggan Tetap`, `Pembeli Lokal`) dan semua NPC memakai 1 rig abu-abu (`0x64748b`).
- **Perubahan:**
  - `games/warung-bakso/phrases.ts` (256 baris): memperluas `npcLabels` menjadi **36 username pendek unik** (≤ 7–8 karakter, gaya Indonesia).
  - `games/warung-bakso/npc.ts` (52 baris) & `games/warung-bakso/play.ts` (974 baris): memilih nama NPC secara acak sambil menghindari nama NPC yang sedang aktif di warung; `source: 'npc'`, `npc: true`, dan pencatatan `queue_orders` (`is_npc: 1`) tetap utuh dan terpisah dari `viewer_profiles` / `scores` / `PARA SULTAN`.
  - `apps/renderer/art.ts` (265 baris) & `apps/renderer/index.ts` (506 baris): mengganti warna tunggal NPC dengan **8 variasi warna baju/topi** (`npcCostumes`) + 3 warna kulit berdasarkan hash username, lengkap dengan `dispose()` saat `pagehide`.
- **Tes & validasi:** TDD `tests/npc.test.ts` (37 baris) gagal dulu, lalu **19/19 lulus** bersama `tests/coin-ladder-queue.test.ts` & `tests/hud.test.ts`; `npm run build` lulus (`EXIT:0`); `npm run check` **0 error** pada seluruh berkas yang disentuh.
- **Satu langkah berikutnya:** refresh `https://127.0.0.1:3210/game.html` dan verifikasi tampilan NPC beragam nama + warna sekaligus rapi di papan `📋 ANTREAN BAKSO`.

## 29 Desember 2026 · `S20.1` — Pilihan Sumber `local-https` / `tunnel` pada Jadwal Siklus LIVE

- **Perubahan:**
  - `apps/server/live-cycle.ts` (201 baris): `arm(plan, {source})` mendukung `'tunnel' | 'local-https'` (bawaan `'tunnel'` agar kompatibel mundur). Mode `'local-https'` memvalidasi `getLocalHttps().enabled` saat `arm()` & `prepareRound()` tanpa mewajibkan Cloudflare Tunnel.
  - `apps/server/index.ts` (956 baris): meneruskan `getLocalHttps` ke `createLiveCycle`, menerima `source` opsional pada `POST /api/live-cycle/arm` (menolak nilai invalid dengan `400`), mengekspos `localHttpsEnabled` di `/api/operator`, serta membatasi auto-enable HTTPS hanya pada `database !== ':memory:'` agar tes in-memory tidak gagal verifikasi CA sistem.
  - `apps/dashboard/config.ts` (195 baris) & `apps/dashboard/index.tsx` (912 baris): menambah dropdown **Sumber tampilan** (`HTTPS Lokal (127.0.0.1)` / `Cloudflare Tunnel`) di modal jadwal Siklus LIVE, default ke `local-https` bila `localHttpsEnabled === true`, dan menampilkan label sumber pada ringkasan status siklus.
- **Catatan pemeriksaan TikTok LIVE Studio (`%APPDATA%\TikTok LIVE Studio`):** file JSON top-level yang ditemukan hanya konfigurasi runtime (`deviceinfo.json`, `perf_monitor_cfg.json`, `ttnet.json`, `ttwebview_server.json`, dll.) dan aset overlay/tema (`overlay/*/manifest.json`), bukan file scene Browser Source publik resmi. Maka validasi tetap mengandalkan heartbeat real-time `POST /api/display`.
- **Tes & validasi:**
  - TDD `tests/live-cycle.test.ts`: 2 tes baru `local-https` gagal dulu, lalu lulus bersama seluruh suite (**8/8**).
  - `node --test tests/live-cycle.test.ts tests/live-cycle-server.test.ts tests/local-https.test.ts tests/tunnel-config.test.ts`: **20/20 lulus**.
  - `npm run build`: **lulus** (`EXIT:0`).
  - `npm run check`: **0 error** pada seluruh berkas yang disentuh (error pre-existing tetap di `apps/renderer/hud.ts`, `tests/dialogue-v6.test.ts`, `tests/hud.test.ts`, `tests/panjat-queue-tts.test.ts`).
- **Satu langkah berikutnya:** restart server LivePlay (`node apps/server/cli.ts open`), buka modal **Atur jadwal loop…** di Dashboard, pastikan default sumber terpilih **`HTTPS Lokal (127.0.0.1)`**, dan lakukan 1× uji jadwal di TikTok LIVE Studio tanpa menyalakan tunnel.

## 29 Desember 2026 · `S20` — HTTPS Lokal 1× Setup (`mkcert`), `wss://`, dan Alias `/game.html`

- **Latar belakang:** pengguna membutuhkan overlay lokal tepercaya (`https://127.0.0.1:3210/game.html`) agar Browser Source TikTok LIVE Studio tidak ikut terputus/stuck saat Cloudflare Tunnel dimatikan. Sebelumnya pada branch yang sama, patch `[TUNNEL-UI-FIX]` (`c60e0fa`) sudah diterapkan dan terverifikasi (`tests/tunnel-config.test.ts` 5/5).
- **Perubahan:** menambah `apps/server/local-https.ts` (`resolveLocalHttps`, `isAllowedLocalOrigin`), skrip 1× setup `scripts/setup-local-https.mjs` (`npm run setup:https`), mengabaikan `certs/` di `.gitignore`, menambah alias route `GET /game.html` setara `/game` di `apps/server/index.ts`, mendukung opsi `https` Fastify otomatis saat `certs/localhost.pem` & `certs/localhost-key.pem` valid (fallback aman ke HTTP jika belum ada), serta flag CLI `--http` di `apps/server/cli.ts`. Kedua klien WebSocket (`packages/client/index.ts` & `panjat-pinang.ts`) sudah memakai `location.href.replace(/^http/, 'ws')` sehingga otomatis naik ke `wss://`.
- **Berkas utama:** `apps/server/local-https.ts`, `apps/server/index.ts`, `apps/server/cli.ts`, `scripts/setup-local-https.mjs`, `tests/local-https.test.ts`, `package.json`, `.gitignore`, `docs/SRS.md`, `docs/plans/plan_https_lokal_mkcert.md`.
- **Tes & validasi:**
  - TDD `tests/local-https.test.ts` gagal dulu (`ERR_MODULE_NOT_FOUND` sebelum modul dibuat), lalu **5/5 lulus** (fallback HTTP, cert kosong/tidak lengkap, `LIVEPLAY_LOCAL_HTTPS=0`, cek origin `http`/`https`, dan `GET /game.html` HTTP 200).
  - `node --test tests/tunnel-config.test.ts`: **5/5 lulus**.
  - `node scripts/build.mjs` (`npm run build`): **lulus** (`EXIT:0`).
  - `npm run check` (`tsc --noEmit`): **0 error** pada seluruh berkas yang disentuh; error pre-existing tersisa pada `apps/renderer/hud.ts`, `tests/dialogue-v6.test.ts`, `tests/hud.test.ts`, dan `tests/panjat-queue-tts.test.ts`.
  - Seluruh berkas tetap `< 1.000` baris (`apps/server/index.ts` 952 baris, `local-https.ts` 49, `cli.ts` 207, `setup-local-https.mjs` 47, `local-https.test.ts` 68).
- **Keterbatasan:** `mkcert` belum terpasang di `PATH` mesin ini, dan `mkcert -install` memerlukan **1× persetujuan Admin Windows (UAC)** oleh pengguna. Kompatibilitas trust store CEF TikTok LIVE Studio belum di-UAT pada perangkat pemilik.
- **Satu langkah berikutnya:** pemilik memasang `mkcert` (`winget install FiloSottile.mkcert`), menjalankan `npm run setup:https` (1× UAC), lalu membuka `https://127.0.0.1:3210/game.html` di TikTok LIVE Studio dan memverifikasi game tetap berjalan normal saat tunnel dimatikan.

## 28 Desember 2026 · `P18` / `S19.8` — Verifikasi kesiapan URL Quick Tunnel

- **Masalah dan bukti:** server lokal `3210` menampilkan `/game` dan aset JS HTTP 200; rekaman browser lokal 9:16 menunjukkan WebGL/animasi hujan tanpa page error. Dua Quick Tunnel berbeda mencetak URL; tunnel kedua terverifikasi mendaftarkan koneksi Cloudflare, tetapi hostname keduanya sempat NXDOMAIN pada resolver publik; GET publik gagal sebelum HTML/JS/WS dapat dimuat. Host kedua baru ter-resolve setelah beberapa menit, membuktikan propagasi tertunda. Status `ready` lama diberikan hanya dari baris URL `cloudflared`, sehingga Dashboard memberi kesiapan palsu. Ini bukan bukti bahwa animasi renderer gagal dikirim.
- **Perubahan:** `apps/server/tunnel.ts` menunggu GET publik `/game` HTTP 200 dengan root HTML LivePlay sebelum memanggil `onUrl`/menandai `ready`; DNS atau halaman edge gagal dicoba ulang hingga 12 menit, lalu status `error` dan proses tunnel dihentikan. Pembatalan operator membatalkan probe. Versi engine `0.9.0-beta.7.17`; kontrak status `ready` diperjelas di SRS, tanpa mengubah game atau protokol TikFinity.
- **Tes:** TDD `tests/tunnel.test.ts` gagal dulu pada fungsi verifikasi yang belum ada, kemudian **5/5 lulus** untuk retry, DNS gagal, halaman salah, abort, dan guard HTTPS. `node --test tests/*.test.ts` **391/391**, `node_modules/.bin/tsc.cmd --noEmit`, `node scripts/build.mjs`, `node scripts/browser.mjs`, dan `node scripts/audit-interactions.mjs warung-bakso --json` lulus (24 skenario, 0 page error). Wrapper `pnpm check/test/build` berhenti sebelum tes/build karena meminta purge `node_modules` pada sesi tanpa TTY; skrip lokal setara lulus. Bukti lokal ada di `recordings/warung-bakso/local-game-proof.png` dan `.webm` (diabaikan Git; tidak memuat tunnel publik).
- **Verifikasi runtime publik:** setelah restart `npm.cmd run start:tunnel -- warung-bakso startGame --no-open --no-eval-chat`, Quick Tunnel baru mencapai `ready` hanya setelah GET publik lolos. `/game`, `/game.js`, dan `/game.css` semuanya HTTP 200. Playwright Chromium 9:16 pada URL publik menunjukkan satu WebSocket dengan 22 frame masuk, satu kanvas 3D, hash dua frame kanvas berbeda (animasi bergerak), 0 page error, dan video 9,4 detik. Bukti `recordings/warung-bakso/tunnel-game-proof.png` serta `.webm` adalah berkas lokal yang diabaikan Git. Server `3210` dan tunnel dibiarkan berjalan; LIVE TikTok tidak dinyalakan.
- **Keterbatasan:** DNS Quick Tunnel adalah keadaan eksternal; satu percobaan masih gagal setelah 7 menit, percobaan berikutnya pulih dalam batas 12 menit. Perbaikan ini mencegah status palsu dan menunggu propagasi, bukan menjamin Cloudflare selalu menerbitkan hostname. Uji browser publik membuktikan animasi terkirim ke tunnel, tetapi belum membuktikan Browser Source Studio memakai URL terbaru atau audio/siaran penonton.
- **Satu langkah berikutnya:** pada UAT pemilik, pasang URL `/game` yang saat itu berstatus `ready` di sumber “Tautan” LIVE Studio dan periksa pratinjau 9:16 serta audio sebelum menyalakan LIVE. Lulus bila Studio menampilkan animasi bergerak dan audio benar dari URL yang sama; Quick Tunnel berubah setiap restart sehingga untuk jadwal rutin diperlukan Named Tunnel khusus LivePlay.

## 28 Desember 2026 · `S19.8` / `P17` — Diagnostik sumber TikFinity

- **Masalah yang ditangani:** badge `terhubung ke Desktop` hanya membuktikan handshake lokal, bukan frame/event penonton. Perpindahan sumber yang ditolak saat sesi berjalan juga sebelumnya hanya memberi “Reset sesi dahulu.”
- **Perubahan:** `/api/operator` memberi penghitung anonim `framesReceived`/`eventsMapped`, timestamp terakhir, dan alasan aman frame malformed (tanpa raw payload/identitas). Panel Sumber menampilkan status socket + port secara terpisah dari bukti data; membedakan no-frame, frame-invalid, dan event-valid. Penghitung mulai ulang saat konfigurasi disimpan. Config `409 busy` kini menyebut status sesi serta langkah untuk menunggu/reset.
- **Tes:** `node --test tests/tikfinity.test.ts` **11/11**; `node --test tests/*.test.ts` **388/388**; `node_modules\\.bin\\tsc.cmd --noEmit` lulus; `node scripts/build.mjs` dan `node scripts/browser.mjs` lulus. Browser memakai port loopback tanpa listener untuk membuktikan status retrying/0 frame; API integration memakai WebSocket mock dan memastikan metrik naik tanpa mengandung nama/komentar.
- **Keputusan/dampak:** kontrak respons operator bertambah secara backward-compatible; engine naik ke `0.9.0-beta.7.16`. Tidak ada event uji yang dikirim ke TikFinity/LIVE nyata. Status test mock bukan bukti UAT perangkat.
- **Satu langkah berikutnya:** saat aman dan tanpa LIVE publik, sambungkan TikFinity Desktop pada port yang tampil lalu kirim event uji non-LIVE yang didukung. Lulus jika status socket `connected`, `framesReceived` naik, `eventsMapped` naik untuk payload valid, dan tidak ada data identitas pada diagnostik.

## 28 Desember 2026 · `S19.7` / `P18` Fase 2–3 — Siklus LIVE terjadwal

- **Branch:** `feat/warung-bakso-psikologi-v5-dialogue`; cakupan Warung Bakso saja. Loop finite, belum UAT perangkat dan tetap disarmed sampai operator meng-arm.
- **Perilaku:** popup Dashboard mengatur 2–12 slot jam mulai komputer lokal, durasi tiap sesi (1–720 menit), dan jeda offline minimum (1–720 menit). Total LIVE dibatasi 24 jam, slot paling jauh 7 hari, jumlah sesi terbatas. Contoh awal UI bukan klaim jam ramai: pemilik harus memasukkan slot dari analitik akun.
- **State/runtime:** `idle → scheduled → preparing_game → live → closing → ending → scheduled/completed`, terminal `stopped/fault`. State mengikuti jam sesi game agar closing/salam selesai. Setelah status LIVE offline terverifikasi, tunggu sampai slot dan jeda minimum, reset/start game, cek tunnel/URL `/game` yang sama, cek status offline, lalu start LIVE dan verifikasi. Slot terlambat/terlewat, gap minimum, status unknown, game/tunnel berubah, atau aksi gagal tidak retry/start ulang. Restart server tidak memulihkan jadwal.
- **Keselamatan:** API `status/arm/stop` hanya operator loopback. Kontrol sesi dan start/legacy stop ditolak saat loop aktif. Stop ketika menunggu membatalkan jadwal; stop ketika LIVE menunggu akhir sesi aman lalu tidak membuat sesi berikutnya. End-only tetap tidak menjalankan taskkill.
- **Berkas:** `apps/server/live-cycle.ts`, `apps/server/index.ts`, `apps/dashboard/{index.tsx,theme.css}`, `tests/{live-cycle,live-cycle-server}.test.ts`, `scripts/browser.mjs`, `scripts/audit-interactions.mjs`, `packaging/stage.ts`, `docs/{PRD,SRS,STATUS}.md`, plan P18, `README.md`, `package.json`.
- **Tes:** `node --test tests/live-cycle.test.ts tests/live-cycle-server.test.ts tests/live-studio-coins.test.ts tests/live-studio-streamdeck.test.ts` **25/25**; suite penuh `node --test tests/*.test.ts` **388/388**; `node_modules\\.bin\\tsc.cmd --noEmit` lulus; `node scripts/build.mjs` dan `node scripts/browser.mjs` lulus (popup 2–12 slot, arm menunggu slot dan stop membatalkan); `node scripts/audit-interactions.mjs warung-bakso --json` **24/24**, 0 page error; manifest runtime packaging terverifikasi dalam suite. `pnpm` wrapper tidak menjalankan gate karena meminta sinkronisasi/pembersihan `node_modules` tanpa TTY; skrip lokal langsung di atas lulus.
- **Keputusan/dampak:** preferensi pemilik mengubah jadwal dari jeda tetap menjadi slot jam ramai + jeda minimum. `S19.7` mendokumentasikan kontrak; versi engine naik ke `0.9.0-beta.7.15`. Perilaku LIVE Studio/TikTok nyata dan ketepatan jam ramai belum dibuktikan. Jika slot terlewat atau status tidak pasti, operator harus membaca status dan arm ulang; tidak ada retry otomatis.
- **Satu langkah berikutnya:** Practice Mode UAT dengan LIVE Studio terbuka, durasi pendek yang tersedia di batas scheduler, dan slot masa depan yang ditentukan pemilik; verifikasi closing game, stream offline, Studio/tunnel tetap hidup dan URL sama, lalu slot kedua memulai LIVE lagi. Lulus bila dua sesi terjadwal berurutan tepat pada slot/jeda dan stop/fault tidak menyalakan sesi tambahan. Jangan UAT LIVE publik sebelum Practice Mode lulus.

## 28 Desember 2026 · `S19.5` / `P18` — CLI Start LIVE dengan verifikasi status

- **Branch:** `feat/warung-bakso-psikologi-v5-dialogue`; hanya kontrol LIVE Studio lokal bersama dan dokumentasi, tanpa perubahan Panjat Pinang/gameplay.
- **Perubahan:** `node scripts/live-studio-ctl.mjs start` / `npm run live-studio:start` memeriksa status Stream Deck, mengirim toggle hanya bila tepat `offline`, lalu menunggu `live` terverifikasi. `paused`, `unknown`, koneksi hilang atau timeout tidak memicu toggle berulang; start tidak menjalankan `taskkill`, tidak menutup Studio, dan tidak meluncurkan aplikasi. SRS meluruskan bahwa `sessionDurationSec` adalah jam sesi/adegan game, bukan sumber kebenaran durasi koneksi TikTok LIVE. Versi engine naik ke `0.9.0-beta.7.13`; versi plugin Warung tetap.
- **Tes:** TDD baru semula gagal karena operasi `startLive` belum ada. Sesudah implementasi, `node --test tests/live-studio-streamdeck.test.ts tests/live-studio-coins.test.ts` lulus **12/12**; `node --test tests/*.test.ts` lulus **375/375**; `node_modules/.bin/tsc.cmd --noEmit`, `node scripts/build.mjs`, dan `git diff --check` lulus.
- **Validasi perangkat saat ini:** `node scripts/live-studio-ctl.mjs status` melaporkan kanal Stream Deck aktif pada port `28189`, status `offline`. LIVE Studio terdeteksi terbuka, tetapi tidak ada listener LivePlay pada port `3210–3219` dan tidak ditemukan proses `cloudflared`; maka route `/game`/tunnel tidak dapat divalidasi. **Tidak menjalankan start LIVE** agar tidak menyiarkan layar kosong atau URL/sumber yang tidak diketahui.
- **Keterbatasan/berikutnya:** belum ada bukti siaran benar-benar live. Nyalakan server LivePlay dengan tunnel yang memang harus dipakai (atau berikan izin untuk membuat tunnel baru dan perbarui source browser LIVE Studio); setelah `/game` dan URL source tervalidasi, jalankan `node scripts/live-studio-ctl.mjs start`, lalu `status` harus menunjukkan `streamStatus: 2` / `live`. Ini hanya uji satu kali; loop P18 belum diimplementasikan.

## 28 Desember 2026 · P17/S02/S04 — Paritas simulator–LIVE Tahap 1–3

- **Selesai:** kontrak paritas mendata tujuh kelas frame (`chat`, `like`, `follow`, `share`, `member`, `gift` tunggal, `gift` streak) termasuk gift tak dikenal dan variasi invalid. `POST /api/simulate/tikfinity-frame` menerima frame sintetis hanya dalam mode simulator, memakai `mapTikFinity` produksi, mempertahankan `source:'simulator'`, lalu memakai dispatch game yang sama. Duplikat, frame invalid/streak belum final dan penggunaan saat mode LIVE ditolak. Fixture seluruh kelas event ada di `tests/fixtures/tikfinity-raw.ts`.
- **Keputusan/dampak:** mapper kini menerima override source internal untuk reuse aman. Sesi, profil, deduplikasi, dan metrik simulasi tetap terisolasi dari LIVE. Kontrak snapshot tidak berubah; engine naik ke `0.9.0-beta.7.12`.
- **Berkas utama:** `packages/connectors/tikfinity/index.ts`, `apps/server/index.ts`, `tests/fixtures/tikfinity-raw.ts`, `tests/{tikfinity,server}.test.ts`, `docs/SIMULATOR-LIVE-PARITY.md`, `docs/{PRD,SRS,STATUS}.md`.
- **Tes/integrasi target:** TDD awal gagal pada endpoint yang belum ada dan source mapper yang selalu `tikfinity`; setelah implementasi, tes terkait lulus **21/21**. Pada branch Sanjung, `node node_modules/typescript/bin/tsc --noEmit`, `node scripts/build.mjs`, dan `node --test tests/*.test.ts` lulus (**371/371**); audit mock Warung lulus **24/24** tanpa page error. `pnpm check` tidak mulai karena pnpm meminta sinkronisasi `node_modules` yang membutuhkan TTY; typecheck langsung lulus. Seluruh fixture sintetis, bukan koneksi LIVE.
- **Keterbatasan:** tahap ini membuktikan mapping dan dispatch server; belum membuktikan state/DOM semua skenario secara spesifik, burst/timing/reconnect, TTS/playback, akun TikFinity nyata atau audio LIVE Studio.
- **Satu langkah berikutnya:** Tahap 4—tambah skenario deterministik burst, replay, urutan/timing, pause/reset dan reconnect. Syarat lulus: hasil akhir serta jumlah efek/dialog cocok dengan kontrak, event duplikat/terlambat tidak memberi efek ganda, dan tes dapat dijalankan tanpa koneksi LIVE.

## 28 Desember 2026 · P16/S24/S08 — Jeda ucapan, teguran, dan prioritas ajakan

- Mitigasi dari log LIVE: V5 membatasi ucapan like/sajian ke satu jatah per 12 detik, merangkum aktivitas yang menunggu, menghilangkan ucapan rutin lama yang mendobel V5, dan memberi jeda 1,2 detik setelah audio biasa. Browser dan MP3 mendahulukan teguran aktif S08; klip teguran lama ditolak jika pengantre atau teguran sudah berubah.
- CTA mendapat kartu HUD selama 8 detik, di atas pesta like/drama/keterangan audio biasa. Countdown dapat tertahan saat gift atau teguran lebih penting, dengan batas total 20 detik. Follow dan gratis bergantian saat gift belum layak. Laporan layar mempertahankan ID yang sudah dirender sampai server menerima bukti, dengan validasi sesi dan umur bukti maksimum 25 detik.
- Pemeriksaan akhir Linux: `pnpm check`, `pnpm build`, dan `pnpm test` (367/367) lulus. Bukti Linux Chromium, 4 bangku terisi dan 1 penonton mengantre: teguran tampil pada 8,15 detik waktu dinding sejak fase makan teramati, audio sintetis selesai, dan pelanggan keluar otomatis pada 15,35 detik. `recordings/warung-bakso/s08-reminder-proof.webm` berdurasi 73,36 detik. Video ajakan `cta-playback-proof.webm` berdurasi 82,64 detik, dengan satu ajakan gift setelah tiga hiburan serta empat baris ber-ID sama. Kedua durasi, bingkai, dan trek audio diperiksa dengan FFmpeg/ffprobe. Rekaman memakai fixture sintetis.
- Windows, OBS/LIVE Studio, dan TikFinity LIVE masih menunggu UAT pemilik. Ulangi pemeriksaan dengan build terbaru dan browser source yang dimuat ulang. Bila `shown`/playback masih kosong, catat status request `POST /api/display`, URL layar, dan SHA build untuk membedakan halaman/cache lama dari laporan yang ditolak.

## 28 Desember 2026 · P16/S24 — Playback ber-ID dan rasio CTA berdasarkan bukti

- Ucapan Koki V5 membawa ID sesi/urutan yang sama dari pilihan dialog ke renderer. Web Speech dan audio Neural melaporkan awal dan akhir normal. Server mencocokkan sesi serta layar yang memulai audio. Duplikasi, pembatalan, kesalahan audio, dan preview tidak menghasilkan bukti selesai. JSONL ekspor CTA memuat hingga empat tahap: selected, shown, playback_started, playback_finished.
- Director menghitung hiburan maupun ajakan gift dari bukti pertama, tampil atau mulai diputar. ID yang sama tetap dihitung sekali. CTA gift terpilih menahan kuota sementara sampai bukti diterima atau catatan keluar dari jendela tiga menit. Konteks dan ambang rem 90 detik tetap berlaku. Evaluasi disk boleh mati selama laporan layar tetap masuk.
- Verifikasi Linux: check, build, dan 362/362 tes lulus. Tes terarah mencakup jendela rasio dalam simulasi waktu, laporan ganda, akhir tanpa awal, layar berbeda, serta pembatalan Web Speech. Bukti Chromium memakai tiga hiburan tampil sebelum satu ajakan gift, lalu mencocokkan tahap dan satu hitungan pada ekspor. TTS merupakan suara sintetis lokal yang diputar nyata lewat jalur MP3 di Chromium. Rekaman lokal `recordings/warung-bakso/cta-playback-proof.webm` berdurasi 71,68 detik menurut ffprobe; bingkai ajakan dan ekspor diperiksa, trek audio Opus mengandung sinyal. Ulangi dengan `pnpm build` lalu `node scripts/record-cta-playback-proof.mjs` (Chromium Playwright, FFmpeg dengan flite, dan ffprobe).
- Windows, Azure/Edge dengan akun pemilik, dan LIVE TikFinity asli belum diuji. Langkah berikutnya: ulangi alur pada OBS/LIVE Studio Windows dan cocokkan suara yang terdengar dengan bukti playback dan baris ekspor.

## 28 Desember 2026 · P16/S24 — Ajakan otomatis di JSONL dan laporan tampil

- Ajakan SOFT_CTA sekarang punya ID ucapan dari ID sesi dan urutan dialog, intent gift/follow/free, serta konteks aktual pemilihan (hype, interaction, periodic). Saat evaluasi aktif, SQLite menyimpan ajakan otomatis walau tidak ada event penonton. Ekspor JSONL menambahkan baris speech untuk tahap selected dan, bila ada, shown.
- HUD mengirim ID dialog ketika kartu dialog dipilih untuk tampil. Server menerima laporan dari layar game tersambung dan terlihat, mencocokkan ID dengan dialog aktif, dan mencegah laporan berulang menambah baris. Laporan diambil berkala sehingga dialog yang singkat atau tertimpa sebelum laporan dapat hanya memiliki tahap selected.
- Linux Node 24: pnpm check, pnpm build, dan 20 tes terarah lulus. Tes integrasi memajukan jam simulator ke kesempatan ajakan pertama, lalu memeriksa SQLite, ekspor dan laporan layar tiruan. Pengujian juga mencakup deduplikasi, laporan preview/tersembunyi, dan tes Director lama selama 10 menit.
- Berikutnya kaitkan playback browser dan Neural dengan ID yang sama, pindahkan rasio 3:1 ke bukti tampilan/playback, lalu rekam video CTA gift. Rasio saat ini masih memakai pilihan Director. Windows dan TikFinity LIVE belum diuji.

## 28 Desember 2026 · P16/S24 — Respons pesanan aktif dan ekspor evaluasi

- V5 menambah `ORDER_ACTIVE` dan `ORDER_ONE` berdasarkan evaluasi log TikFinity. Pesanan ulang menjaga satu pelanggan dan memberi respons dengan jeda 20 detik per pelanggan saat dialog/gift senggang. V5 memproses `bakso pedas` sebagai pesanan walaupun pelanggan aktif. Pesanan berangka masuk sebagai satu porsi. Perubahan di bank dialog, parser, game, dan publikasi snapshot server.
- `scripts/viewer-data.mjs export` menulis JSONL SQLite per sumber/rentang tanggal UTC dengan kode profil per ekspor, outcome, komentar, dan kategori/tahap dialog terkait. Teks ucapan tetap bisa dibuka lewat `show` lokal. Log lama masih berdiri sendiri.
- Linux Node 24: `pnpm check`, `pnpm build`, `pnpm test` 359/359. `node scripts/record-order-export-proof.mjs` membuktikan pesanan pertama, pesanan ulang tanpa pelanggan kedua, pembatas dialog, pesanan berangka, dan ekspor. Video lokal 67,12 detik menurut ffprobe. Frame respons dan hasil ekspor diperiksa. Rekaman hanya video, tanpa audio. Uji Windows dan TikFinity LIVE asli masih menunggu UAT pemilik.
- Berikutnya uji alasan outcome untuk `joget` dan pencatatan playback dari display. Syarat lulus: pemicu dan syarat aksi dapat dibedakan, dan tahap playback dapat dikaitkan ke event yang tepat.

## 28 Desember 2026 · P16/S24 — Profil penonton lokal, backup, dan sapaan ulang

- Atas permintaan pemilik, ketentuan lama yang melarang penyimpanan username direvisi: ketika `evalChat` aktif, Warung Bakso menulis profil, event, dan dialog V5 `selected` yang terkait event ke `settings.db` lokal. Kunci `(game_id,source,user_id)` memisahkan simulator/TikFinity; ID event mencegah hitung ulang. Username terbaru, sesi interaksi, komentar, pesanan yang membuat pelanggan, follow, dan gift dapat dievaluasi setelah restart. Komentar dibatasi 200 karakter dan mention disamarkan. Retensi 90 hari diperiksa pada penulisan berikutnya atau perintah `prune`.
- Kategori dialog `JOIN_RETURN` menambah sembilan seed untuk sapaan kembali pada sesi baru ketika V5 dan JOIN aktif. Pembatas 20 detik serta filter nama/kata blokir tetap berlaku; V5 OFF tetap menggunakan alur lama. Berkas utama: `games/warung-bakso/viewer-store.ts`, `dialogue-seed.ts`, `play.ts`, `games/registry.ts`, `apps/server/index.ts`, `scripts/viewer-data.mjs`. Versi engine `0.9.0-beta.7.12`, Warung `5.0.0-beta.2`. Perintah `backup`, `list`, `show`, `delete`, `prune` dijelaskan dalam `docs/WINDOWS.md`; backup adalah salinan seluruh `settings.db` dan tidak masuk Git.
- Tes perilaku ditulis dahulu dan diamati gagal sebelum implementasi. Tes terarah membuktikan deduplikasi, perubahan username pada ID yang sama, isolasi simulator/TikFinity, komentar → sapaan setelah restart, dialog tertaut, `eval off`, V5 OFF, moderasi, retensi, penghapusan serta pembacaan backup. Mock TikFinity flat → server → SQLite lulus. Pemeriksaan Linux Node 24: `pnpm check`, `pnpm build`, `pnpm test` **359/359 lulus**. Audit interaksi awal 23/24 karena label DOM pesanan pertama belum terlihat saat langsung diperiksa, walaupun backend menerimanya. Audit kini menunggu label tampak sebelum menilai; `pnpm audit:interactions warung-bakso --json` uji ulang **24/24 lulus**, 0 page error, log JSONL umum tetap anonim.
- Batasan: dialog `selected` dan klip `clip_ready` belum membuktikan playback selesai; klip belum mempunyai ID event untuk dikaitkan secara aman dengan penonton. Penghapusan profil tidak menghapus backup atau JSONL umum yang mungkin memuat nama dalam teks. Tidak ada migrasi identitas dari log anonim lama. UAT Windows, backup/restore pada PC pemilik, dan TikFinity LIVE asli belum dijalankan. Langkah berikutnya: uji di Windows dengan satu ID TikFinity yang kembali pada sesi berbeda, verifikasi sapaan dan backup/restore tanpa mengunggah data penonton; lulus jika profil lama terbaca, sapaan sesuai dan data pulih dari backup.

## 28 Desember 2026 · P15/S23 — Riwayat ucapan koki untuk evaluasi

- `apps/server/chat-eval.ts` menulis `logs/speech-eval-warung-bakso.jsonl` ketika evaluasi aktif. `apps/server/index.ts` mencatat dialog V5 yang dipilih game dan klip TTS koki yang siap sebagai tahap terpisah. Setiap baris memuat waktu, mode, teks, role, kategori (bila tersedia) dan tahap. Riwayat bertahan setelah reset/restart, dibatasi 5 MB, dan mengikuti `eval on/off`.
- Tes baru pada `tests/chat-eval.test.ts` membuktikan log terpisah, `eval off`, reset tidak menghapus data, dan alur simulator JOIN → server → berkas. Pemeriksaan Linux Node 24: `pnpm check`, `pnpm build`, dan `pnpm test` **354/354 lulus**. UAT Windows/TikFinity nyata belum dijalankan.
- Batasan: teks ucapan dapat menyertakan nama penonton; simpan backup secara privat. `selected` bukan bukti tampil atau terdengar; `clip_ready` bukan bukti pemutaran selesai. TTS browser dan ucapan legacy yang bukan klip/server belum memiliki acknowledgement playback. Langkah berikutnya untuk evaluasi lengkap adalah mencatat status pemutaran dari display tanpa menyimpan ID penonton.
## 28 Desember 2026 · P15/S23 — Video bukti komentar ke database

- `scripts/record-dialogue-proof.mjs` merekam satu alur terarah 75 detik dengan database SQLite sementara dan simulator lokal. Empat template sintetis dibuat untuk JOIN, LIKE_STREAK, FOLLOW dan GIFT_SMALL; input dikirim satu per satu, status diterima dan teks/kategori snapshot diperiksa sebelum lanjut. Komentar bebas diuji sebagai `ignored`, JOIN custom dinonaktifkan dan status OFF dibuktikan setelah SQLite dibuka ulang. Fixture tidak menyentuh database pengguna.
- Rekaman `recordings/warung-bakso/dialogue-proof.webm` (75,28 detik, video tanpa audio) menampilkan input, hasil database, dan game dalam satu frame. `dialogue-proof.json` menyimpan enam langkah beserta waktu. Frame detik 19 diperiksa: teks LIKE_STREAK yang dicatat cocok dengan teks game. Tes ini tidak memakai komentar LIVE asli, tidak membuktikan TTS, dan tidak menguji CTA 180 detik atau drama 120 detik.
- Langkah berikutnya: bila tersedia log TikFinity pengguna, evaluasi secara lokal tanpa mengunggah identitas; untuk bukti TTS, rekam playback dari perangkat/provider yang dipilih pemilik. R1 penuh masih mengikuti batasan pada entri sebelumnya.

## 28 Desember 2026 · P15/S22/S23 — Mitigasi database CTA, Dashboard dan bukti pembanding

- **Koreksi klaim sebelumnya:** commit `8202f0c`/`9d90361` belum meluluskan seluruh R1. Label seed memakai indeks pembuka alih-alih penutup; fragmen melewati filter intent; metadata database lama tidak diisi ulang; Dashboard/API custom belum meneruskan intent. Tes regresi baru direproduksi gagal sebelum perbaikan.
- **Selesai:** intent seed mengikuti isi penutup, kandidat ber-intent tidak bercampur fragmen tanpa intent, metadata seed diperbaiki saat inisialisasi tanpa menimpa custom/teks/enabled. Dashboard menambah pilihan intent SOFT_CTA dan labelnya; add/import/export API menyimpan intent serta menolak nilai invalid. Berkas utama: `dialogue-{seed,store,engine}.ts`, `apps/server/index.ts`, `sanjung-panel.tsx`.
- **Validasi Linux Node 24:** `pnpm check` dan build lulus; full suite akhir **352/352**. Tes game 10 menit waktu simulasi membuktikan V5 menghasilkan dialog dan mode OFF mempertahankan skor/pelanggan. Browser `scripts/check-sanjung-dashboard.mjs` membuktikan pengaktifan V5, tambah CTA custom, tambah JOIN custom melalui UI, kirim `/join` lewat simulator, dan teks custom tampil di halaman game; database file dibaca ulang. Fixture sementara menonaktifkan seed/fragmen JOIN agar hasil deterministik.
- **Mock TikFinity:** audit awal 23/24 karena warna langit belum selesai dirender setelah jeda 200 ms. Audit kini menunggu kondisi DOM; uji ulang **24/24**, 0 page error. Ini audit interaksi dasar V5 OFF, dilengkapi tes Dashboard V5 ON dan perbandingan video.
- **Bukti video:** `record:eval warung-bakso --mock-tikfinity --compare-v5 --duration=90` menghasilkan `recordings/warung-bakso/latest-sanjung-v5.webm`, **90.000 detik** menurut ffprobe, tanpa audio. Dua fase 45 detik menjalankan urutan payload sama setelah reset, tanpa pengulangan klip video. `comparison-v5.json` mencatat 0 dialog V5 saat OFF dan 12 teks unik saat ON. Frame detik 48 diperiksa: label ON dan teks database tampak. Ini bukan uji CTA 180 detik atau drama 120 detik.
- **Komentar LIVE sebelumnya:** logging JSONL yang sudah ada dipertahankan. Alat baru `scripts/review-comment-history.mjs` membaca file riwayat, memisahkan LIVE/simulator, menghitung outcome/kosakata, melewati baris rusak, dan tidak memasukkan komentar mentah ke bank. Hasil untuk kurasi lokal, bukan jaminan penghapusan semua informasi pribadi. Tidak ada log LIVE historis pada workspace; tes riwayat memakai data sintetis.
- **Batasan dan langkah berikutnya:** seluruh R1 tetap parsial. Penghitungan berdasarkan acknowledgment render/playback, kepadatan durasi TTS, serta momen Hype 85%/pelanggan kembali/drama kontekstual penuh belum diselesaikan. Windows/OBS/audio asli/UAT LIVE belum diuji. Lanjutkan penutupan celah tersebut dengan tes deterministik dan bukti render/playback sebelum klaim R1 selesai; hasil komentar historis pemilik baru dapat ditinjau bila log lokal tersedia. Branch tetap `feat/warung-bakso-psikologi-v5-dialogue`.

**Kebijakan build terbaru (P14, 27 Desember 2026):** Semua build dan verifikasi kandidat dijalankan pada Windows lokal. Catatan CI di bawah adalah riwayat lama dan tidak lagi menjadi langkah kerja atau syarat rilis. Lihat entri P14 di akhir dokumen.

Kandidat integrasi Beta 6 menggabungkan antigravity sampai f8a4bec ke main. Mulai dari bagian integrasi terbaru di akhir dokumen, README.md dan MANUAL_TESTING.md. Catatan Beta 3–5 di bawah adalah riwayat, bukan kelulusan ulang Beta 6. Versi ini belum divalidasi untuk siaran publik.

| Tahap | Bukti dan batasan |
|---|---|
| 0–1B | packages/core, game-sdk dan apps/server. Lifecycle, server loopback, REST serta sinkronisasi dua klien dan reconnect teruji. |
| 2–4 · P01–04 | Simulator React, Three.js, empat meja, skor per sesi, empat kategori gift dan ucapan. Satu loket, maksimal 30 pelanggan nyata + 15 NPC opsional. Lihat PERFORMANCE.md untuk batas kapasitas. |
| 5 · P05, P07 sebagian | Dashboard, preset SQLite, filter substring, filter ID gift, kualitas dan TTS browser opsional. Tanpa Neural TTS backend, inventori atau histori. |
| 6 · P06 sebagian | TikFinity opsional dengan koneksi ulang. Tes fixture dan WebSocket tiruan sampai overlay. Pengguna mengonfirmasi pesanan bakso pada mode TikFinity di Windows. U08 masih sebagian. |
| 7 | Uji beban REST/WS selama 60 detik per skenario dan uji Chromium. Perlu sesi 60 menit di PC target dengan LIVE Studio. |
| 8 | Paket portabel x64 dengan Node 24 dan launcher. Tanpa installer atau tanda tangan. Verifikasi artefak dari CI commit yang diuji. |
| 9 · P08 | Ditunda hingga validasi beta game pertama. Belum ada katalog atau game kedua. |

## Beta 4 · P05–P07 · Akses operator dan monitor

- apps/server/cli.ts dan terminal.ts memisahkan tautan pribadi dari OBS, menampilkan ulang lewat link dan menyediakan bersih. apps/server/monitor.ts melewati interval kosong. apps/dashboard/access.ts dan settings.tsx menangani tautan baru pada tab yang sama dan memberi petunjuk saat akses terkunci. Sumber bawaan dan aturan permainan tetap.
- Linux Node 24, tsc --noEmit, node --test tests/*.test.ts (37/37), node scripts/build.mjs, node scripts/browser.mjs dan node scripts/check-sound.mjs lulus. Terminal interaktif Linux diuji dengan tautan valid, status saat ada log masuk, link, bersih, interval sepi dan Ctrl+C. Chromium melewati token kosong, kedaluwarsa dan pemulihan di tab yang sama hingga pesanan selesai.
- Verifikasi CI untuk HEAD, lalu jalankan U01, U10 dan U11 pada PC Windows. Lulus jika tautan pribadi muncul otomatis, tab lama bisa dipulihkan, ringkasan kosong tidak berulang dan OBS hanya memakai /game. Uji ini belum membuktikan LIVE atau mixer di PC pengguna.

## Bukti dan langkah berikutnya
Linux Node 24, pnpm 11.25.0. TypeScript lulus. node --test tests/*.test.ts lulus 24/24 pada 368b58f. pnpm build dan uji Playwright lokal melewati pesanan sampai reset. node scripts/load.mjs lulus 3 skenario. Periksa run GitHub Actions pada HEAD sebelum membagikan artefak. Workflow memeriksa Linux dan Windows, menjalankan Chromium di Linux serta smoke test paket di Windows. Ini tidak menguji GPU, TTS atau akses akun pemilik.

Berikutnya jalankan U01–U10. Catat hasil dan kendala versi Desktop dengan data anonim. Utamakan perbaikan kegagalan isolasi, render, antrean atau skor sebelum rilis stabil. Tinjau pemulihan crash, lisensi distribusi dan kebijakan platform. Jangan mengubah mode bawaan menjadi LIVE. Perubahan harus diuji, di-commit, di-push dan diverifikasi sesuai AGENTS.md.

## Beta 3 · P05–P07

- Monitor di apps/server menerima status dan menunjukkan aktivitas tanpa identitas. Suara dari assets/ambience dipilih melalui dashboard dan dimainkan oleh apps/renderer/ambience.ts. Jadwal mengikuti jam warung. Kode pesanan dan sumber bawaan tetap.
- TypeScript, build dan 31 tes lokal lulus. Periksa juga CI pada HEAD, uji Chromium dan U11 di PC Windows. Konfirmasi versi yang benar di terminal, audio OBS tanpa gema serta aktivitas selama siaran. Belum ada verifikasi mixer OBS di perangkat pemilik.

## Diagnostik UAT · P06

- Beta 2 menambahkan monitor ke terminal utama di apps/server/monitor.ts dan apps/server/cli.ts. Ketik link lalu Enter hanya untuk URL pribadi. Uji tests/tikfinity.test.ts memeriksa koneksi tiruan dan hasil chat anonim. tests/monitor.test.ts memeriksa pembatasan rincian. TypeScript, build dan 26 tes lokal lulus. Verifikasi CI untuk commit terbaru. Lanjutkan U08 dengan uji duplikasi dan sambung ulang.

- **U08 · Pesanan berhasil.** Pengguna melaporkan komentar `bakso` berhasil. Dashboard menunjukkan TikFinity terhubung, sesi berjalan dan satu pelanggan duduk di pratinjau. Versi aplikasi yang dipakai dan penyebab kegagalan awal belum diketahui. Jika masalah muncul kembali, ikuti [diagnosis lokal](TIKFINITY.md).
- Selanjutnya kirim pesanan ulang saat pemain masih aktif, lalu sekali lagi setelah keluar. Harapkan satu pelanggan aktif dan satu poin per pesanan selesai. Uji putus-sambung saat aman. Like, follow, gift dan stabilitas jangka panjang belum terkonfirmasi. Pembaruan dokumentasi saja, diperiksa dengan git diff --check.

## Setelah stabilisasi · S08 belum aktif

- [ ] Prioritas tetap U01–U10 serta perbaikan masalah kritis beta. Setelah stabil, tinjau [S08 antrean dan bangku](SRS-ANTREAN.md) dan uji dahulu apakah 10 posisi antre terlihat tanpa mengganggu empat bangku. Lanjutkan ke perintah keluar dan batas waktu sebelum menguji suara.
- Hanya docs/SRS.md, docs/SRS-ANTREAN.md dan docs/STATUS.md berubah. Verifikasi mencakup referensi berkas, urutan prioritas, angka waktu dan git diff --check. Belum ada perubahan runtime atau pengujian LIVE untuk S08. Tinjauan S07 tetap terakhir.

## Tugas terakhir · S07 ditunda

- [ ] Setelah fase 9, tinjau [ide hiburan penonton](GDD-BACKLOG.md) sesuai [SRS](SRS.md). Pemilik menunda usulan karena kompleksitasnya. UAT U01–U10 tetap menjadi langkah berikutnya. Jangan otomatis mengimplementasikan ide atau menjadikannya penghalang rilis.
- Perubahan dokumentasi saja. Tautan lokal, urutan S07 dan format diff diperiksa. Perilaku beta tetap sama.

## S09 · P05–P06 · Riset peringatan konten statis

- SRS.md dan MANUAL_TESTING.md memisahkan risiko monetisasi dan rekomendasi. Pada Beta 4, apps/renderer/index.ts menggerakkan koki dan uap saat berjalan dan terhubung. Saat jeda atau koneksi server putus, jam animasi berhenti. Belum ada bukti penyebab peringatan spesifik.
- Dokumentasi saja. Panduan resmi, kode renderer, referensi S09 dan U12 serta git diff --check diperiksa. Langkah berikutnya adalah U12 di pratinjau lokal. Catat apakah aktivitas saat sepi bermakna dan apakah operator dapat menangani gambar beku. Belum diuji di PC pengguna.

## Phase 10 · Pembagian kerja S08–S09

[Daftar tugas 10A–10E](PHASE-10.md) memetakan pemilik, dependensi, area berkas dan bukti penerimaan. Pembagian awal mendahului implementasi di bawah. Referensi berkas, ID unik, urutan dependensi dan git diff --check diperiksa. Setelah keputusan mulai, koordinator mengerjakan A1 dahulu. A2, A3 dan A4 bisa berjalan paralel setelah contoh data dan uji kompatibilitas A1 lulus. Syarat stabilisasi S08 tetap berlaku.

## Phase 10A · P05–P06, S09 · Beta 5
A1–A5 terintegrasi. packages/game-sdk dan client mendefinisikan kontrak. apps/server/displays.ts mengisolasi laporan layar dari kontrol, apps/renderer melaporkan frame dan apps/dashboard menampilkan kondisi per layar. Batas lokal 16 layar, 32 laporan/detik, kedaluwarsa setelah 60 detik. Laporan diagnostik tidak memverifikasi keluaran OBS. Perubahan token di tab yang sama memakai kembali ID pratinjau.

TypeScript, build, 50 tes lokal dan uji suara lulus. Chromium menguji putus dan pulihnya laporan game saat pratinjau tetap aktif dalam sesi dijeda. Tes ID pratinjau ditambahkan setelah melihat baris lama di tangkapan uji. Lanjutkan B1–B4 lalu uji ulang paket terintegrasi. UAT perangkat Windows dan LIVE belum dilakukan.

## Phase 10B–10C · P03–P07, S09 · Beta 5

B1–B4 dan C1–C5 terintegrasi untuk pengujian simulator. games/warung-bakso/activity.ts menjalankan jam kerja koki. apps/renderer/chef.ts mengatur animasi, apps/renderer/ambience.ts mengelola pemutaran klip. packages/core menolak aksi duplikat dalam sesi. apps/server dan apps/dashboard menambahkan dua kendali host. Tanpa inventori, NPC atau modifikasi antrean. Aksi dimulai manual sehingga host dapat memilih kegiatan saat sepi.

Node 24 Linux, tsc --noEmit, node scripts/build.mjs, node --test tests/*.test.ts (65/65), node scripts/browser.mjs, node scripts/check-sound.mjs dan node scripts/load.mjs lulus. Uji browser mendeteksi kunci React ganda pada panel koki dan suara. Setelah diperbaiki, Chromium lulus dari pemulihan token sampai masak, bersihkan, skor, reset dan hilangnya laporan game mandiri saat pratinjau tetap aktif. Batas waktu interaksi Playwright disesuaikan menjadi 45 detik setelah pengujian dengan renderer perangkat lunak melebihi 15 detik. Lihat PERFORMANCE.md untuk keterbatasan CPU cloud, FPS dan penolakan saat penuh.

Berikutnya lakukan [U01–U13](MANUAL_TESTING.md) di PC Windows dengan ZIP CI dari main. U12 baru diuji sebagian di Chromium. Periksa gambar, mixer dan pemulihan OBS. 10D menunggu bukti U01–U10, termasuk U09 selama 60 menit dan penyelesaian masalah kritis sesuai S08. 10E menunggu D6. Periksa hasil CI pada commit paket. Tidak ada bukti bahwa fitur ini mencegah peringatan TikTok.

## S10 · Riset TikFinity · P01–P07

[Laporan S10](SRS-TIKFINITY.md) membandingkan tujuh nama event di dokumentasi Desktop, empat pemetaan LivePlay, parameter, batas identitas dan jalur aksi pihak ketiga. Dokumentasi saja, tanpa penambahan penyimpanan data penonton. Rujukan di SRS.md dan TIKFINITY.md.

Pada 197d5ac, node --test tests/{tikfinity,core,play,diagnostic}.test.ts lulus 10/10. Percobaan sintetis dua akun berlabel sama memberi satu poin per akun. Replay pesan dan rangkaian hadiah terduplikasi ditolak. Langkah berikutnya T01–T02 dengan versi Desktop tercatat dan dua akun uji. T03–T08 tetap butuh bukti sesuai jenis pengujian. UAT Beta 5 dan syarat S08 tetap berlaku.

## UAT Windows x64 · Sesi Lokal, OBS & TikFinity LIVE (Anonim)

- **Lingkungan uji**: Windows 11 Pro `10.0.26200` x64 (i5-12400, RAM 16 GB), Node `v24.13.0`, OBS Studio `33.0.1` (Virtual Camera `1080×1920`), TikTok LIVE Studio, TikFinity Desktop. Basis kode: `cbbd638` (`v0.9.0-beta.5`) pada branch `antigravity`.
- **Pemeriksaan otomatis lokal**: `corepack pnpm check`, `corepack pnpm test` (**65/65**), `corepack pnpm build`, `node scripts/browser.mjs` (Playwright Chromium), dan `node scripts/check-sound.mjs` seluruhnya lulus.
- **Hasil uji interaktif & LIVE (data anonim)**:
  - Sesi simulator lokal melewati 10 pesanan selesai, kendali koki (*Masak bakso*, *Bersihkan meja*), jeda, lanjut, reset, dan rotasi suasana otomatis (`warung` → `angin` → `hujan`, volume `18%`).
  - Sesi TikFinity Desktop terhubung dan menerima event LIVE nyata dengan `format ditolak 0` dan `WS 3` stabil: 4 pesanan chat selesai, 1 penolakan pemain masih aktif, 162 Like (*Uap bertambah*), 1 Follow (*Lampu menyala*), dan 1 Gift (*Hujan bakso*).
- **Temuan integrasi LIVE Studio**: Menu *Tambah tautan* di TikTok LIVE Studio menolak `http://127.0.0.1:3210/game` karena mewajibkan `https://` berdomain; jalur uji memakai Browser Source OBS (`1080×1920`) → OBS Virtual Camera → sumber Kamera LIVE Studio (dengan *Mirror* dimatikan).
- **Sampel awal sumber daya (`U09` parsial ~6 menit, `13:23` → `13:29 WIB`)**: `node` stabil `305.6 MB` → `305.0 MB` (CPU `3.5s` → `4.7s`), `obs64` `384.3 MB` → `352.5 MB` (CPU `32.2s` → `60.8s`), `TikTok LIVE Studio` `3016.3 MB` → `2688.4 MB` (`MediaSDK_Server` `3071.3 MB`), `TikFinity` `402.9 MB`, sisa RAM sistem `1.71 GB / 15.76 GB`.
- **Keterbatasan & satu langkah berikutnya**: Uji stabilitas `U09` 60 menit penuh (baru sampel awal ~6 menit), putus-sambung TikFinity saat LIVE (`U08`), konfirmasi audio mixer OBS (`U11`), serta pencatatan versi eksplisit TikFinity Desktop dan LIVE Studio belum selesai. Lanjutkan `U09` 60 menit pada sesi uji berikutnya sebelum membuka Phase 10D (`D1–D6`).

## Phase 10D · D4–D5 · Tamu NPC saat sepi (opsional, mati bawaan)

- `games/warung-bakso/npc.ts` dan `play.ts` menambahkan tamu NPC berlabel khusus (`Tamu Warung`, `Pelanggan Tetap`, `Pembeli Lokal`) saat warung sepi setelah jeda idle simulasi 4 detik, tanpa identitas penonton, tanpa skor, tanpa mengubah `activity.kind`, dan berhenti datang otomatis saat ada pesanan nyata (tidak dihitung terhadap `preset.limit`).
- `games/warung-bakso/preset.ts`, `apps/dashboard/config.ts`, dan `apps/dashboard/settings.tsx` menambahkan pengaturan **Tamu NPC saat sepi** (`npc`, mati secara bawaan untuk menjaga perilaku Beta 5).
- `apps/renderer/art.ts`, `index.ts`, dan `style.css` membedakan warna pakaian NPC (`0x64748b`) serta gaya badge `.label.npc`.
- `corepack pnpm check`, `corepack pnpm test` (**68/68** termasuk `tests/npc.test.ts`), `corepack pnpm build`, dan `node scripts/browser.mjs` lulus di Windows pada branch `antigravity`. `D1–D3` dan `D6` serta uji visual NPC di browser/OBS masih belum dijalankan.

## Aturan langsung tanpa reset (`cooldown` & `npc`)

- `docs/SRS.md`, `games/warung-bakso/preset.ts`, `games/warung-bakso/play.ts`, dan `apps/server/index.ts` menambahkan `POST /api/live` untuk mengubah `Jeda pesanan (detik)` (`cooldown` `0–120`) dan `Tamu NPC saat sepi` (`npc`) saat sesi `ready`, `running`, maupun `paused` tanpa reset sesi atau skor, serta menyimpannya ke SQLite.
- `apps/dashboard/config.ts`, `settings.tsx`, dan `index.tsx` memisahkan form **Simpan aturan langsung** agar tetap aktif saat sesi berjalan/dijeda, sementara pengaturan inti (`Sumber interaksi`, `Kualitas`, `Batas pelanggan`, `Kata diblokir`, `ID hadiah`) tetap terkunci sampai Reset.
- `corepack pnpm check`, `corepack pnpm test` (**70/70** termasuk `tests/live-settings.test.ts`), `corepack pnpm build`, dan `node scripts/browser.mjs` lulus di branch `antigravity`. Belum diuji manual pada sesi LIVE baru.

## Suasana warung sinkron (Audio, Visual 3D, dan UI Dashboard)

- `games/warung-bakso/ambience.ts` memperluas siklus `auto` menjadi 200 detik (`warung` 60s → `angin` 30s → `hujan` 30s → `petir` 20s → `malam` 30s → `pagi` 30s).
- `apps/renderer/weather.ts`, `index.ts`, dan `style.css` menyelaraskan gradien langit, pencahayaan 3D (`sun`, `HemisphereLight`), lampu warung otomatis saat `malam`/`hujan`/`petir`, rintik hujan, serta kilatan petir singkat.
- `apps/renderer/ambience.ts` memetakan klip lokal yang tersedia (`warung.mp3`, `angin.mp3`, `hujan.mp3`) serta menyintesis suara petir Web Audio yang mematuhi volume dan jeda; `apps/dashboard/sound.ts` & `ambience.tsx` menampilkan pilihan lengkap.
- `corepack pnpm check`, `corepack pnpm test` (**71/71**), `corepack pnpm build`, `node scripts/browser.mjs`, dan `node scripts/check-sound.mjs` lulus di branch `antigravity`. Keterbatasan: klip khusus `pagi`/`malam` masih memakai fallback ke klip bawaan sampai aset audio terpisah ditambahkan; verifikasi visual/audio langsung di OBS belum dilakukan.

## S11 · Tumpukan mangkuk, meja berantakan & bersih meja (Aktif opsional, mati bawaan)

- `games/warung-bakso/preset.ts`, `activity.ts`, dan `play.ts` menambahkan pelacakan mangkuk kotor per meja (`tables[0..3]`), batas tinggi `maxBowls` (`0–15`, bawaan `0` = mati), penahanan antrean saat ada meja tumpah (`spilled`), komentar penonton `bersih` (tanpa skor), tombol host `Bersihkan meja`, serta timer `autoCleanSec` (`0–60`, bawaan `15`) yang membeku saat jeda.
- `apps/renderer/tables.ts`, `chef.ts`, `index.ts`, dan `style.css` menggambar tumpukan mangkuk per meja, mangkuk jatuh/tumpah saat `spilled`, banner peringatan `.table-alert`, serta animasi koki berjalan keluar ke meja target untuk membersihkan lalu kembali ke gerobak.
- `apps/dashboard/config.ts`, `settings.tsx`, dan `apps/server/index.ts` mendukung ubah live `maxBowls` dan `autoCleanSec` melalui `POST /api/live` tanpa reset sesi.
- `games/warung-bakso/npc.ts`, `play.ts`, `preset.ts`, `apps/dashboard/config.ts`, dan `settings.tsx` mendukung pengaturan jumlah maksimal NPC (`npcCount` `0–3`) serta pemilihan kursi acak untuk NPC agar menyebar di keempat meja.
- `corepack pnpm check`, `corepack pnpm test` (**76/76** termasuk `tests/npc.test.ts` & `tests/tables.test.ts`), `corepack pnpm build`, dan `node scripts/browser.mjs` lulus di branch `antigravity`. Uji visual interaktif S11 & sebaran NPC langsung di browser/OBS menjadi langkah berikutnya.

## S11.2 · Sebaran meja merata, tombol Bersih & inspeksi meja kosong

- `games/warung-bakso/play.ts` memilih kursi kosong secara bergiliran (*round-robin*) dengan prioritas mangkuk paling sedikit (`minBowls`) untuk semua pelanggan agar keempat meja terpakai merata.
- `games/warung-bakso/activity.ts` & `play.ts` menambahkan fase `inspect` (4,8 detik): komentar `bersih` membersihkan meja dengan `bowls > 0` terbanyak, dan jika semua meja bersih memicu koki berkeliling mengecek meja `0–3` sambil menahan antrean kursi sementara.
- `apps/renderer/chef.ts`, `tables.ts`, `index.ts`, & `style.css` menganimasikan koki memeriksa meja satu per satu dan menampilkan banner gerutu jenaka ramah siaran (`.table-alert.inspect`); `apps/dashboard/index.tsx` & `host.ts` menambahkan tombol cepat **Bersih** dan status `Memeriksa meja`.
- `corepack pnpm check`, `corepack pnpm test` (**77/77** termasuk `tests/tables.test.ts`), `corepack pnpm build`, `node scripts/browser.mjs`, dan `node scripts/check-sound.mjs` lulus di branch `antigravity`. Uji visual interaktif langsung di browser/OBS menjadi langkah berikutnya.

## Zona aman 9:16 TikTok LIVE & katalog ucapan (`phrases.ts`)

- `games/warung-bakso/phrases.ts` memusatkan seluruh ucapan/teks layar (`npcLabels`, `inspectGrumbles`, `spilledAlert`, `callToAction`) untuk memudahkan penambahan variasi ke depan.
- `apps/renderer/style.css`, `docs/UI-UX.md`, dan `docs/SRS.md` menempatkan `#score` di `top: 3.5%`, `#call` di `bottom: 19%`, dan `.table-alert` di `top: 34%` agar papan nama 3D warung (`10%–19%`) serta bilah bawah TikTok LIVE tidak tertutup.
- `corepack pnpm check`, `corepack pnpm test` (**77/77**), `corepack pnpm build`, dan `node scripts/browser.mjs` lulus di branch `antigravity`. Verifikasi tata letak visual langsung di pratinjau TikTok LIVE Studio menjadi langkah berikutnya.

## Integrasi Cloudflare Tunnel LIVE Studio (`--tunnel`)

- `apps/server/index.ts` mengizinkan akses baca-saja `/game`, aset `/game`, `/ws`, serta `POST /api/display` (origin HTTPS sama) saat melewati header `x-forwarded-proto: https`, sambil tetap menolak `/dashboard` dan seluruh API kontrol (`403`).
- `apps/server/tunnel.ts`, `cli.ts`, `terminal.ts`, dan `package.json` menambahkan `npm run start:tunnel` (`--tunnel`) serta perintah interaktif `tunnel` di terminal, otomatis mencari `cloudflared`, mencetak URL `https://.../game`, dan menghentikan tunnel saat `Ctrl+C`. Quick Tunnel menghasilkan URL acak tiap sesi; Named Tunnel permanen didukung via `CLOUDFLARED_TOKEN` & `LIVEPLAY_TUNNEL_URL`.
- `corepack pnpm check`, `corepack pnpm test` (**79/79** termasuk `tests/tunnel.test.ts`), `corepack pnpm build`, dan `node scripts/browser.mjs` lulus di branch `antigravity`. Uji `npm run start:tunnel` langsung dari terminal interaktif pengguna menjadi langkah berikutnya.

## NPC bebas (`0–15`) & perluasan kata `bakso`/`baso`

- `games/warung-bakso/phrases.ts` menambahkan `isBaksoOrder` yang menerima komentar bervariasi `bakso`/`baso` beserta imbuhannya (`beli bakso`, `mau baso`, `baksonya`, `ngebakso`, `baksooo`, `pesan baso 1`) sambil menolak angka selain `1` (`bakso 2`).
- `games/warung-bakso/npc.ts`, `preset.ts`, `play.ts`, `apps/dashboard/config.ts`, & `settings.tsx` memperluas `npcCount` menjadi `0–15` dengan jeda kedatangan `1,5 detik`, tetap mengisi saat pelanggan nyata `< 3` dan meja tidak tumpah, serta mendahulukan pelanggan nyata di loket (`WAITING → ORDERING`).
- `corepack pnpm check`, `corepack pnpm test` (**81/81** termasuk `tests/npc.test.ts`), `corepack pnpm build`, dan `node scripts/browser.mjs` lulus di branch `antigravity`. Uji langsung pada sesi LIVE nyata menjadi langkah berikutnya.

## UAT Windows x64 · Uji Stabilitas Tunnel + TikFinity LIVE (37 Menit, Anonim)

- **Durasi & konfigurasi**: `37 menit 20 detik` (`15:24:24` → `16:01:44 WIB`) menggunakan `npm run start:tunnel` (`cloudflared` + TikFinity Desktop + TikTok LIVE Studio tanpa OBS).
- **Hasil anonim**: Cloudflare Tunnel dan TikFinity Desktop terhubung stabil selama sesi tanpa putus koneksi (`0` error/crash, `format ditolak 0`); memproses `36` pesanan chat TikFinity (`26` chat non-bakso diabaikan), `62` batch Like, `1` Follow, dan total `139` pelayanan selesai (termasuk NPC).
- **Keterbatasan & satu langkah berikutnya**: Durasi baru mencapai `37 menit` dari target `60 menit` `U09`, dan belum menguji build terbaru (`cf0a1f5`, perluasan kata `bakso`/`baso` & `npcCount` `0–15`). Lanjutkan uji `U09` 60 menit penuh pada versi terbaru di sesi berikutnya.

## S12 · Ucapan Terima Kasih Spesifik & 4 Animasi Gift 3D

- `packages/game-sdk/index.ts`, `packages/connectors/tikfinity/index.ts`, dan `packages/client/index.ts` menambahkan penerusan `giftName` opsional (`<= 40` karakter) pada event `GIFT`, serta memperluas `State` dengan `thanks` (`FOLLOW`/`GIFT`/`LIKE`/`SHARE`) dan `effects.flower`/`coffee`/`party`.
- `games/warung-bakso/gifts.ts`, `phrases.ts`, dan `play.ts` menambahkan pemetaan `resolveGift` ke 4 kategori animasi 3D (`flower`, `coffee`, `party`, `rain`), `formatThanks` untuk ucapan personal berbahasa Indonesia, durasi tampil `3,5 detik` (membeku saat `pause`, bersih saat `reset`), serta cooldown `6 detik` untuk `LIKE` agar tidak spam.
- `apps/renderer/gifts3d.ts`, `index.ts`, dan `style.css` merender 3 animasi partikel 3D baru (`flower`, `coffee`, `party`) di samping `rain` serta menampilkan `.thanks-banner` di zona aman `bottom: 26%` (di atas `#call`), lengkap dengan pelepasan aset Three.js saat `pagehide`.
- `corepack pnpm check`, `corepack pnpm test` (**84/84** termasuk `tests/s12.test.ts`), `corepack pnpm build`, dan `node scripts/browser.mjs` lulus di branch `antigravity`. Keterbatasan: uji visual keempat kategori gift (`flower`, `coffee`, `party`, `rain`) dan penerimaan `giftName` dari payload TikFinity nyata belum diuji di sesi LIVE. Langkah berikutnya: uji kirim gift/follow/like/share di `/dashboard` dan TikFinity LIVE, pastikan banner dan animasi tampil tanpa menutupi CTA.

## S06 (TTS) · Suara Ucapan Terima Kasih Opsional (Web Speech API)

- `games/warung-bakso/preset.ts`, `play.ts`, dan `packages/client/index.ts` menambahkan opsi `tts` (bawaan `false`) yang dapat diubah secara langsung tanpa reset sesi melalui `POST /api/live` dan `configure()`.
- `apps/renderer/tts.ts` dan `index.ts` menambahkan modul TTS berbasis `window.speechSynthesis` (`id-ID`, deduplikasi ucapan sama, pembatalan antrean lama saat ucapan baru masuk, hening di iframe pratinjau dashboard, dan berhenti otomatis saat jeda/putus/`pagehide`).
- `apps/dashboard/config.ts` dan `settings.tsx` menambahkan kontrol **Suara ucapan (TTS)** (`Mati`/`Aktif`) pada form aturan langsung di panel `Sumber & pengaturan`.
- `corepack pnpm check`, `corepack pnpm test` (**86/86** termasuk `tests/tts.test.ts`), `corepack pnpm build`, dan `node scripts/browser.mjs` lulus di branch `antigravity`. Keterbatasan: ketersediaan suara bahasa Indonesia (`id-ID`) dan izin autoplay audio bergantung pada OS/browser/LIVE Studio target. Langkah berikutnya: aktifkan **Suara ucapan (TTS)** di dashboard saat sesi berjalan, lalu uji tombol **Follow**/**Like**/**Gift** di Simulator lokal atau TikFinity sambil memantau keluaran audio di `/game`.

## Persiapan pengembangan lokal · alur kerja agen

Enam skill proyek di .agents/skills, pemilihan sesuai tugas di AGENTS.md, [panduan lokal](LOCAL.md), Cek Lingkungan.cmd, scripts/local-check.ts, pnpm run doctor dan tes di tests/local.test.ts. Penghematan konteks memakai pembacaan terarah dan ringkasan keluaran. Tidak mengubah pengaturan model atau perilaku Beta 5. Gunakan clone main terpisah jika komputer lokal sedang mengerjakan branch lain.

Linux cloud, node --test tests/local.test.ts lulus 3/3, tsc --noEmit dan pnpm run doctor lulus. Codex CLI 0.172.0-alpha.2 dengan CODEX_HOME sementara mendeteksi enam skill proyek aktif lewat skills/list. CI memeriksa launcher pada runner Windows repo utama. Selanjutnya verifikasi Cek Lingkungan.cmd pada PC target, pastikan tidak ada CEK dan periksa daftar skill pada sesi Codex lokal baru. Autentikasi Git lokal, OBS, TikFinity serta UAT Windows tetap perlu bukti di PC tersebut. Syarat Phase 10D tetap berlaku.

## Integrasi main · Beta 6 · 2026-12-25 · P02, P04–P07 / S02, S04, S06, S09, S11–S12

- Menggabungkan `origin/antigravity` sampai `f8a4bec` (sebelumnya merge main ke antigravity) ke main. Seluruh riwayat dipertahankan; branch sumber tidak dihapus karena bukan branch sementara yang dibuat agen sesi ini. Penanda konflik lama dalam STATUS dihapus tanpa membuang catatan UAT.
- Selisih sebelum perbaikan: S12 masih berlabel usulan, S06 TTS browser belum tercatat sebagai aktif, SHARE masih disebut diabaikan, serta deskripsi visual gift dan aksi bersih melebihi perilaku kode. `docs/SRS.md` kini membedakan kontrak aktif dan rencana; `docs/PRD.md`, README dan panduan Windows/UAT diselaraskan. Nomor paket/dashboard dinaikkan ke `0.9.0-beta.6` untuk membedakan kandidat gabungan; envelope snapshot tetap versi 1 karena tambahan field opsional.
- Tinjauan integrasi menemukan TTS live tidak tersimpan, jumlah NPC lama berbeda antara preset server dan game, perubahan saat jeda tidak disiarkan, `giftName` bertipe salah dapat menyebabkan error dan nama gift belum terkena filter, serta empat modul runtime baru hilang dari paket. Perbaikan terbatas di `apps/server/index.ts`, `packages/core/index.ts`, `games/warung-bakso/play.ts`, `packaging/stage.ts`; tes di `live-settings`, `server`, `s12`, `packaging`. Tes regresi terlebih dahulu gagal pada persistensi, sinkronisasi, validasi dan kelengkapan impor, kemudian lulus setelah perbaikan.
- Bukti lokal Windows x64, Node 24.13.0, pnpm 11.25.0: `corepack pnpm check`, `corepack pnpm build`, `corepack pnpm test` **93/93**, `corepack pnpm demo`, `node scripts/browser.mjs`, `node scripts/check-sound.mjs`, dan `node packaging/windows.mjs` lulus. Paket baru ada di `dist/LivePlay-Windows-x64` (diabaikan Git), versi Beta 6, smoke test portabel lulus. `git diff --check` lulus; peninjauan mencakup autentikasi kontrol tunnel, deduplikasi, moderasi, preset, pause/reset, cleanup dan impor runtime paket.
- `node scripts/load.mjs` lulus untuk 100/500/1000 kiriman selama 60 detik: masing-masing menerima 44, menolak penuh 56/456/956, p95 3,16/2,86/4,52 ms, reconnect lulus. Ini simulator lokal, bukan bukti kapasitas 1.000 pelanggan atau sesi LIVE. Hasil CI pada commit integrasi diperiksa terpisah setelah push; angka di atas adalah hasil lokal.
- Keterbatasan: UAT lama pada branch antigravity tetap sah sebagai catatan historis, bukan kelulusan Beta 6. TTS perangkat, giftName TikFinity nyata, keluaran LIVE Studio/mixer dan U09 60 menit kandidat baru belum diuji. NPC D4–D5 sudah ada, tetapi tidak berarti seluruh Phase 10D atau S08 selesai. Langkah berikutnya: jalankan `U01–U14` pada paket Beta 6 dengan versi perangkat dicatat; lulus bila kontrol/efek/TTS/preset sesuai SRS dan U09 60 menit stabil tanpa crash atau skor ganda.

## Rancangan S13 · P01–P05 · Papan informasi Warung Bakso

- Gambar yang diberikan pemilik menunjukkan pola menu, antrean dan peringkat dalam siaran vertikal. Perbandingan `apps/renderer/index.ts`, `style.css`, `games/warung-bakso/play.ts`, `docs/SRS.md` dan `docs/UI-UX.md` menemukan bahwa Beta 6 baru memiliki CTA satu menu, model pelanggan, dan skor tiga besar satu baris. Belum ada papan menu, ringkasan antrean atau panel peringkat. `docs/SRS-HUD-WARUNG.md` mencatat rancangan; SRS menandainya belum aktif. `docs/UI-UX.md` diperbarui untuk koordinat Beta 6 yang sebenarnya dan risiko ruang panel baru.
- Keputusan: tahap pertama memakai **satu menu Bakso** dan snapshot skor/karakter yang ada, tanpa mengubah perintah, poin, format event, versi atau aturan S08. Menu banyak seperti pada gambar memerlukan keputusan produk tersendiri. Dampak: desain dapat diuji tanpa mengklaim kemampuan pemesanan yang belum dibuat. Gambar referensi tetap di luar repositori dan tidak dipakai sebagai aset.
- Pemeriksaan: rujukan dokumen lokal, `git diff --check`, isi SRS/UI-UX terhadap kode renderer serta status Git ditinjau sebelum commit. Perubahan hanya dokumentasi, tanpa tes runtime baru atau paket baru. Keterbatasan: posisi panel belum divalidasi dalam mockup, LIVE Studio atau UAT Beta 6.
- Satu langkah berikutnya untuk S13: buat mockup statis dari tampilan warung sendiri pada 1080 × 1920 dan 270 × 480 untuk keadaan kosong, antrean ramai, meja penuh dan jeda/putus. Lulus bila papan nama, koki, empat meja, label pemain, status antrean, tiga peringkat, CTA dan kontrol/chat LIVE terbaca tanpa tumpang tindih. Syarat U01–U14 dan U09 60 menit untuk aktivasi S08 tetap berlaku.

## Rancangan S14 · P03–P05, P07 · Suasana dan bersih otomatis

- Analisis `games/warung-bakso/ambience.ts`, `play.ts`, `activity.ts`, `apps/renderer/ambience.ts`, `weather.ts`, `chef.ts`, `apps/dashboard/ambience.tsx`, `settings.tsx` serta tes terkait: siklus suasana 200 detik tetap; hujan/petir berbagi klip hujan, malam memakai klip angin; guntur Web Audio menambah lapisan suara. `maxBowls=0` mematikan tumpukan secara bawaan; auto-clean hanya menyasar meja tumpah saat koki idle; satu meja tumpah menahan semua penempatan kursi; komentar `bersih` pada meja kosong memicu inspeksi yang juga menahan kursi. Ini menjelaskan kerumitan yang dirasakan host, tanpa menyimpulkan penyebab audio berisik hanya dari kode.
- `ffmpeg volumedetect` terhadap tiga klip lokal: puncak `warung -2,3`, `angin -7,3`, `hujan -1,4 dBFS`; rerata `-22,1/-23,4/-24,6 dB`. Pengukuran berkas tidak menggantikan uji dengar mixer. Keputusan desain di [S14](SRS-SUASANA-OTOMATIS.md): pembersihan meja kosong otomatis sebelum tumpah, hanya meja penuh yang tidak tersedia, perintah/tombol bersih saat kosong tidak menghambat layanan, mode suara sederhana Otomatis/Tenang/Mati, guntur lembut, dan variasi visual hujan/malam yang tetap ringan. [PRD](PRD.md), [SRS](SRS.md), dan [UI-UX](UI-UX.md) menandai ini sebagai rancangan; Beta 6 tetap sesuai kontrak aktif.
- Pemeriksaan dokumentasi: tautan lokal, kesesuaian angka/aturan dengan kode, `git diff --check` dan diff staged diperiksa sebelum commit. Tidak ada perubahan runtime, tes runtime baru, atau paket baru; U12/U14 dan U09 Beta 6 tetap belum lulus. Satu langkah berikutnya: implementasikan tahap A S14 setelah tes simulator ditulis untuk meja kotor, satu meja tumpah, semua meja penuh, komentar/tombol kosong, spam, jeda, reset dan preset lama. Lulus bila layanan berjalan otomatis tanpa kursi atau skor ganda dan tanpa mengharuskan host mengatur ambang teknis; lanjut tahap audio dan visual setelahnya.

## Persiapan Fase 11 · S13–S14 · pembagian kerja paralel

- [PHASE-11.md](PHASE-11.md) menetapkan kontrak, SHA dasar per gelombang, area berkas eksklusif dan bukti lulus untuk 11A bersih otomatis, 11B audio tenang dan 11C variasi hujan/malam. Ketiganya dapat dimulai paralel setelah semua worktree memakai SHA dasar `main` yang sama; koordinator memegang perubahan kontrak, dashboard, renderer utama, paket dan dokumen. Integrasi 11D–11F berurutan agar tidak ada edit bersamaan pada `index.ts`, CSS atau preset server.
- Keputusan dan dampak: prototipe memakai angka uji `maxBowls:3`, `autoCleanSec:5` hanya untuk preset baru; preset lama tidak dimigrasi diam-diam. S13 panel menu/antrean/peringkat menunggu mockup yang diuji bersama cuaca. Tidak ada agen atau worktree fase 11 yang dijalankan pada tahap persiapan ini; kode Beta 6, versi dan paket tidak berubah.
- Verifikasi persiapan: peta berkas/tes dan dependensi dicek terhadap repo, tautan dokumen serta `git diff --check` diperiksa. Belum ada tes perilaku fase 11 atau UAT. Satu langkah berikutnya: mulai 11A–11C dari SHA `main` yang sama, tulis tes gagal lebih dulu, lalu hasilkan commit branch terverifikasi per area. Lulus tahap ini bila tiga pekerja menyerahkan SHA, diff terpisah dan tes lokal terkait sebelum koordinator masuk 11D.

## Fase 11 · Integrasi S13–S14 (11A–11F)

- **11A (`Bersih otomatis`)**: `games/warung-bakso/preset.ts` & `play.ts` menetapkan bawaan uji `maxBowls: 3` & `autoCleanSec: 5` (kompatibel dengan preset lama `maxBowls: 0`); satu meja `spilled` hanya menutup meja itu sendiri; auto-clean menyasar meja kosong paling kotor sebelum tumpah dan membeku saat `pause`; `bersih` / `hostAction('clean')` saat semua meja bersih diabaikan tanpa `inspect` dan tanpa menahan antrean. Teruji di `tests/auto-clean.test.ts` & `tests/tables.test.ts`.
- **11B (`Audio tenang`)**: `apps/renderer/ambience.ts` meratakan level klip (`clipGain`, `calmVolume`), membatasi lonjakan puncak guntur (`thunderGain <= 0.25` dengan filter lowpass 120 Hz), serta mendukung *ducking* saat TTS aktif tanpa menambah berkas suara baru. Teruji di `tests/ambience-playback.test.ts` & `scripts/check-sound.mjs`.
- **11C (`Hujan/malam hidup`)**: `apps/renderer/weather.ts` menambahkan variasi intensitas hujan, riak genangan lantai (12 instance), serta pendar hangat lampu & kunang-kunang malam (14 instance) yang berhenti total saat jeda/putus (`advance === 0`). Teruji di `tests/weather-motion.test.ts`.
- **11D–11E (`Kontrol & HUD S13`)**: `apps/dashboard/settings.tsx` & `ambience.tsx` menyederhanakan kontrol utama menjadi **Bersih otomatis** (`Aktif`/`Mati`) dan **Suara cepat** (`Tenang`/`Mati`) sambil menjaga opsi lanjutan di `<details>`; `apps/renderer/hud.ts`, `index.ts`, & `style.css` menambahkan `#menu-badge` (`Bakso · ketik BAKSO`) dan `#queue-status` (`Belum ada antrean` / `Berikutnya: ...`) serta pelepasan `weather` & `hud` pada `pagehide`. Teruji di `tests/hud.test.ts`.
- **11F (`Verifikasi lokal`)**: `corepack pnpm check`, `corepack pnpm test` (**114/114**), `corepack pnpm build`, `node scripts/check-sound.mjs`, dan `node scripts/browser.mjs` seluruhnya lulus di Windows x64. Keterbatasan: uji dengar mixer OBS/LIVE Studio, uji visual screenshot langsung di perangkat target, dan UAT `U09` 60 menit penuh belum dijalankan. Langkah berikutnya: cek hasil CI pada `main`, bangun paket kandidat baru bila dibagikan, dan jalankan uji visual/audio + `U09` 60 menit di PC target.

## Phase 10D · D1–D6 · Antrean S08 (10 terlihat, jam makan 8d/15d, perintah `keluar`)

- `games/warung-bakso/preset.ts` & `play.ts` menambahkan opsi eksperimental `queueS08` (bawaan `false` agar perilaku Beta 6/S14 tetap terjaga) yang mengaktifkan durasi makan 15 detik, teguran pada detik ke-8 saat ada antrean (`state.reminder`, membeku saat jeda, bersih saat reset), perintah komentar `keluar` (diperiksa sebelum pola pesanan), serta satu fungsi penyelesaian `finishEating` agar skor (1 poin) dan pelepasan kursi tidak ganda.
- `apps/renderer/index.ts`, `hud.ts`, & `style.css` membatasi maksimal 10 karakter/label terlihat di barisan antrean (`#queue-status` tetap menampilkan `+N menunggu`), menyimpan `lastSeat` agar animasi `LEAVING` keluar ke sisi meja asal, serta menampilkan `.eat-reminder` saat teguran aktif; `apps/dashboard/config.ts` & `settings.tsx` menambahkan toggle **Antrean S08 (15d & keluar)** pada pengaturan lanjutan.
- `tests/queue.test.ts` & `tests/tikfinity.test.ts` (`D6`) menguji skenario A01–A03 (`0/1/10/30/31` pesanan, 4 bangku unik, jam makan 8d/15d, perintah `keluar` via Simulator & `mapTikFinity`, jeda/reset, dan penolakan komentar lintas pemain).
- `corepack pnpm check`, `corepack pnpm test` (**118/118**), `corepack pnpm build`, `node scripts/check-sound.mjs`, dan `node scripts/browser.mjs` lulus di `main`. Keterbatasan: uji visual 10–30 model antre sekaligus, verifikasi `U09` 60 menit penuh, serta uji komentar `keluar` dari TikFinity LIVE nyata di Windows belum dijalankan. Langkah berikutnya: lanjutkan **Phase 10E (`E1–E3`)** (uji beban `scripts/load.mjs`, paket kandidat baru, CI, dan UAT terpadu `U01–U14`).

## Perbaikan Koordinat HUD 9:16 (S13 & S08)

- `apps/renderer/hud.ts` & `style.css` menghapus `#menu-badge` dari zona papan nama (`10%–19%`), menyatukan indikator status jeda/putus ke `#call` (`bottom: 19%`), memindahkan `.eat-reminder` ke `top: 34%` (bebas dari kepala koki `19%–33%`), menaikkan `#queue-status` ke `bottom: 24.8%` (di atas zona chat/tombol TikTok LIVE), dan menaikkan `.thanks-banner` ke `bottom: 30%`; `docs/UI-UX.md` & `tests/hud.test.ts` diselaraskan.
- `corepack pnpm check`, `corepack pnpm test` (**119/119**), `corepack pnpm build`, dan `node scripts/browser.mjs` lulus di `main`. Langkah berikutnya: verifikasi tampilan baru `/game` langsung di TikTok LIVE Studio dan lanjutkan **Phase 10E (`E1–E3`)**.

## S13 Penuh · Kios Diperbesar, Papan Nama 3D Dinamis & 2 Papan Bawah (`BERIKUTNYA` / `PORSI TERBANYAK`)

- `apps/renderer/board.ts` menambahkan `createSignBoard` & `resolveBoardMessage`: papan nama 3D warung (`5.55 × 1.32`) kini menampilkan sapaan `thanks` (Follow/Gift/Like/Share), teguran 8 detik `reminder`, inspeksi, maupun peringatan meja penuh (`spilled`) secara dinamis dengan redraw hanya saat teks berubah, menggantikan banner melayang di tengah layar.
- `apps/renderer/index.ts`, `hud.ts`, `style.css`, & `tables.ts` memperbesar kamera (~14%) dan menggeser titik pandang naik (`lookAt(0, 0, 2.75)`) agar kios & 4 meja lebih jelas, lalu mengganti `#score` atas menjadi 2 papan berdampingan di bawah meja (`.boards`: `BERIKUTNYA` kiri & `PORSI TERBANYAK` 1–5 kanan pada `bottom: 25.2%`) di atas `#call` (`bottom: 19%`).
- `tests/hud.test.ts` & `docs/UI-UX.md` diperbarui untuk memverifikasi `resolveBoardMessage`, `formatQueueRows`, `formatRankRows`, dan zona aman CSS. Langkah berikutnya: verifikasi hasil rendering langsung di `/game` & TikTok LIVE Studio, lalu lanjutkan **Phase 10E (`E1–E3`)**.

## Variasi 10 Kalimat TTS (`phrases.ts`) & Pembacaan Teguran / Meja Penuh

- `games/warung-bakso/phrases.ts` menambahkan masing-masing **10 variasi kalimat unik** untuk `followPhrases`, `giftPhrases`, `likePhrases`, `sharePhrases`, `reminderPhrases`, dan `spilledPhrases` beserta helper `formatThanks`, `formatReminder`, dan `formatSpilled`.
- `apps/renderer/tts.ts` & `index.ts` merotasi variasi kalimat setiap kali event baru muncul serta membacakan `reminder` (teguran makan 8 detik) dan `spilled` (meja penuh) saat TTS aktif, dengan deduplikasi agar snapshot berulang tidak mengulang suara.
- `corepack pnpm check`, `corepack pnpm test` (**121/121**), `corepack pnpm build`, dan `node scripts/browser.mjs` lulus di `main`. Langkah berikutnya: uji dengar TTS di `/game` mandiri lalu lanjutkan **Phase 10E (`E1–E3`)**.

## Jalur Antrean Horizontal Kiri ke Kanan (`layout.ts`)

- `apps/renderer/layout.ts` mengubah `SPAWN` ke sisi kiri (`[-6.2, 0.45]`) dan menyusun 10 posisi antrean terlihat dalam 2 baris horizontal kiri-ke-kanan (`z = 0.45` untuk `index 0..4` dan `z = 4.05` untuk `index 5..9`) agar karakter tidak lagi turun menutupi 2 papan S13 (`BERIKUTNYA` / `PORSI TERBANYAK`) maupun `#call`.
- `tests/renderer.test.ts` & `docs/UI-UX.md` diperbarui; `corepack pnpm check`, `corepack pnpm test` (**121/121**), `corepack pnpm build`, dan `node scripts/browser.mjs` lulus di `main`. Langkah berikutnya: verifikasi visual antrean kiri-ke-kanan di `/game` saat antrean ramai, lalu pilih opsi interaksi kreatif berikutnya atau lanjutkan **Phase 10E (`E1–E3`)**.

## Rencana Opsi Interaksi Kreatif Penonton (Belum Diterapkan · Backlog Terukur)

- **Gelombang A (Siap 100%, risiko rendah)**:
  1. **Mahkota `#1` & Badge Gelar (`👑`, `⭐`, `🔥`)** di label karakter berdasarkan `state.scores`.
  2. **Emote karakter saat antre/makan** (`joget`, `lompat`, `mantap`) selama 3 detik tanpa mengubah FIFO/skor.
  3. **Varian bakso gratis** (`pedas`/`mercon` ikon `🌶️`, `jumbo` mangkuk `1.3x`) dari teks `isBaksoOrder`.
  4. **Sorak serentak saat Gift** (*Hero Moment*, `cheerMs` 2,5 detik) agar koki & pelanggan ikut melompat gembira.
- **Gelombang B (Siap 85%, perlu cooldown & balance)**:
  5. **Target Like kolektif (`0/500`) → Mode Pesta** 15 detik (`effects.party` + papan 3D dinamis, membeku saat jeda, nol saat reset).
  6. **Voting cuaca penonton** (`hujan` / `malam` / `pagi`, ambang 3 pemilih berbeda + cooldown 45 detik, hanya saat mode `auto`).
- **Status**: Dicatat untuk dipilih dan dibuatkan plan eksekusi di sesi berikutnya; kode runtime dan tes tidak berubah pada commit ini. Langkah berikutnya: tentukan apakah memulai Gelombang A atau menjalankan **Phase 10E (`E1–E3`)** terlebih dahulu.

## Penyempurnaan Papan 3D, Kartu Spotlight 2D & Proporsi 2 Papan Bawah

- `apps/renderer/board.ts` & `index.ts` memperbesar papan 3D (`5.85 × 1.48`, font `104px/70px`) dan menyesuaikan kamera (`-4.6..4.6`, `lookAt(0, 0, 2.35)`) agar tersedia margin aman atas ~`4%` (bebas notch/profil host TikTok LIVE).
- `apps/renderer/hud.ts` & `style.css` menambahkan **Kartu Spotlight 2D** (`.spotlight`, `bottom: 43.5%`, ikon besar + judul `4.1cqw` + animasi pop-in) yang tampil sementara untuk Gift/Follow/Like/Share, teguran 8d, dan meja penuh lalu hilang otomatis, serta merapikan `.boards` (`bottom: 24.4%`, `min-height: 15.2cqw`) agar tidak menyentuh kursi meja belakang.
- `tests/hud.test.ts` & `docs/UI-UX.md` diperbarui; `corepack pnpm check`, `corepack pnpm test` (**122/122**), `corepack pnpm build`, dan `node scripts/browser.mjs` lulus di `main`. Langkah berikutnya: verifikasi visual langsung di `/game` & TikTok LIVE Studio.

## Perbaikan Antrean TTS Non-Potong (`tts.ts`)

- `apps/renderer/tts.ts` mengganti pola `cancel()`-sebelum-`speak()` dengan antrean pendek terkelola (`MAX_QUEUE = 2`), menyimpan referensi `current` `SpeechSynthesisUtterance` hingga `onend`/`onerror` (dengan *fallback* pengaman `12 detik`) sehingga audio peneguran/ucapan dibacakan sampai habis dan tidak terpotong oleh event lain atau GC browser; `cancel()` hanya dipanggil saat jeda, putus koneksi, TTS dimatikan, atau `dispose()`.
- `tests/tts.test.ts` diperbarui untuk memverifikasi perilaku antrean non-potong; `corepack pnpm check`, `corepack pnpm test` (**122/122**), `corepack pnpm build`, dan `node scripts/browser.mjs` lulus di `main`. Langkah berikutnya: uji dengar peneguran & ucapan berurutan di `/game` mandiri.

## Posisi Papan Nama Bawah Atap & Spotlight 2D di Zona Langit Atas (`top: 5.5%`)

- `apps/renderer/index.ts` menyesuaikan kamera (`-5.05..5.05`, `lookAt(0, 0, 1.45)`) agar atap warung turun memberi ruang langit atas (`5.5%–13.5%`) tanpa membuat 4 meja menabrak 2 papan bawah.
- `apps/renderer/board.ts` menjaga teks papan 3D selalu konsisten menampilkan **`WARUNG BAKSO NUSANTARA`** sambil mengubah warna tema saat event berlangsung; `apps/renderer/style.css` memindahkan Kartu Spotlight 2D (`.spotlight`) ke zona langit atas (`top: 5.5%`) agar area bermain 100% bebas halangan.
- `docs/SRS.md`, `docs/UI-UX.md`, dan `tests/hud.test.ts` diperbarui; `corepack pnpm check`, `corepack pnpm test` (**122/122**), `corepack pnpm build`, dan `node scripts/browser.mjs` lulus di `main`. Langkah berikutnya: verifikasi tampilan baru di `/game` & TikTok LIVE Studio.

## Mitigasi Tabrakan 3D: Meja, Gerbang Pagar, Antrean Plaza & Jalur Keluar Koki

- `apps/renderer/layout.ts` menggeser 4 meja ke `x = ±2.95, z = 2.85 & 6.15` (membuka plaza depan loket `3,49` unit & lorong tengah `3,9` unit), menyusun antrean Baris 1 horizontal kiri-ke-kanan (`z = 0.65`) + Baris 2 lorong tengah (`x = ±0.65, z = 2.35..5.35`), serta mengarahkan `SPAWN` (`-5.8, 0.75`) dan `LEAVING` (`±6.4, 5.5`) tepat ke celah gerbang.
- `apps/renderer/art.ts` & `index.ts` membuka celah gerbang masuk kiri (`z = 0..1`) dan keluar kiri/kanan (`z = 5..6`) di pagar kayu serta memindahkan pot tanaman ke `z = -3.6` agar lorong samping gerobak bersih.
- `apps/renderer/chef.ts` menambahkan `sampleChefClean` (5 segmen waypoint) sehingga koki keluar membersihkan meja lewat lorong samping gerobak (`x = ±3.85`) dengan arah hadap (`yaw`) & ayunan langkah alami tanpa menembus meja loket maupun antrean.
- `tests/renderer.test.ts` menambahkan uji jarak Euclidean anti-tabrakan (antrean vs meja, kursi, dan antar-titik) serta uji jalur koki; `corepack pnpm check`, `corepack pnpm test` (**123/123**), `corepack pnpm build`, dan `node scripts/browser.mjs` lulus di `main`. Langkah berikutnya: uji visual langsung di `/game` saat antrean ramai dan koki keluar membersihkan meja.

## 6 Opsi Interaksi Kreatif Penonton (Gelombang A & B · Aktif Terintegrasi)

- **Gelombang A (`Opsi 1, 3, 4, 5`)**:
  - `apps/renderer/hud.ts`, `index.ts`, & `style.css` menambahkan `playerBadge` (mahkota `👑` emas untuk `#1`, `🔥` untuk `>= 5` porsi, `⭐` untuk `>= 3` porsi), animasi emote & sorak serentak (`effects.cheer`), ikon varian `🌶️`, serta skala mangkuk `1.35x` untuk pesanan `jumbo`.
  - `games/warung-bakso/phrases.ts` & `play.ts` menambahkan `parseEmote` (`joget`/`lompat`/`mantap`/`pedas`, 3 detik tanpa mengubah FIFO/skor), `parseVariant` (`pedas`/`jumbo`), dan `effects.cheer` (2,5 detik) saat `GIFT` masuk.
- **Gelombang B (`Opsi 2 & 6`)**:
  - `games/warung-bakso/play.ts`, `apps/renderer/hud.ts`, & `style.css` menambahkan target kolektif `likeGoal` (`0/500`) yang memicu **Mode Pesta Like** (`effects.party` 15 detik, `effects.cheer` 4 detik, dan Kartu Spotlight `🎉 PESTA LIKE TERCAPAI!`) beserta indikator `.like-bar` tipis saat `count > 0`.
  - `games/warung-bakso/phrases.ts` & `play.ts` menambahkan `parseWeatherVote` (`hujan`/`malam`/`pagi`): 3 pemilih unik mengaktifkan cuaca selama 30 detik (cooldown 45 detik, hanya saat mode `auto`), membeku saat jeda dan bersih saat reset.
- `tests/engagement.test.ts`, `corepack pnpm check`, `corepack pnpm test` (**125/125**), `corepack pnpm build`, dan `node scripts/browser.mjs` seluruhnya lulus di `main`. Langkah berikutnya: uji visual/interaksi langsung di `/game` & lanjutkan **Phase 10E (`E1–E3`)**.

## Dashboard 4 Tab Horizontal (Pengganti Accordion `<details>`)

- `apps/dashboard/index.tsx`, `settings.tsx`, `ambience.tsx`, & `theme.css` mengganti panel dropdown `<details>` bertumpuk menjadi navigasi **4 Tab Horizontal** (`Utama`, `Aturan Live`, `Suasana`, `Sumber & pengaturan`) sambil menjaga seluruh form tetap terpasang di DOM (`hidden`).
- Pada tab `Aturan Live`, opsi **Bersih otomatis**, **Suara ucapan (TTS)**, **Teguran & jam makan S08 (8d/15d)**, **Tamu NPC**, `cooldown`, `maxBowls`, dan `autoCleanSec` kini tampil langsung tanpa perlu membuka sub-accordion.
- `corepack pnpm check`, `corepack pnpm test` (**125/125**), `corepack pnpm build`, dan `node scripts/browser.mjs` lulus di `main`. Langkah berikutnya: uji langsung navigasi tab di `/dashboard` saat LIVE.

## Petunjuk Perintah Layar (Opsi A & B) & Simulator Penonton Lengkap

- **Opsi A (`#call` rotasi pintar)** & **Opsi B (tips berkala di langit atas `.spotlight.tip`)**:
  - `apps/renderer/hud.ts`, `index.ts`, & `style.css` memutar petunjuk singkat di pil `#call` setiap 7 detik (pesan bakso/pedas/jumbo, emote `joget`/`lompat`/`mantap`, `keluar` saat S08 aktif, serta `bersih`) dan menampilkan tips komunitas berkala (`5d` tampil / `11d` kosong) di zona langit atas tanpa menutupi event utama (Gift/Follow/Like/Share/teguran/meja penuh selalu memprioritaskan diri).
- **Dashboard Interaksi Penonton Lengkap**:
  - `apps/dashboard/simulator.ts` & `index.tsx` menambahkan `simulateGift` (4 kategori 3D: `rose`, `coffee`, `galaxy`, `doughnut`), `voteBurst` (3 pemilih unik agar voting cuaca `hujan`/`malam`/`pagi` langsung tembus 1 klik), serta tombol cepat **Bakso Pedas**, **Bakso Jumbo**, **Joget**, **Lompat**, **Mantap**, **Keluar**, **Vote Hujan/Malam/Pagi (3×)**, dan **Gift Kopi/Galaxy/Donat**.
- `tests/hud.test.ts` & `tests/engagement.test.ts` diperbarui; `corepack pnpm check`, `corepack pnpm test` (**127/127**), `corepack pnpm build`, dan `node scripts/browser.mjs` lulus di `main`. Langkah berikutnya: uji langsung seluruh tombol simulator di `/dashboard` bersama pratinjau `/game`.

## S15 · Implementasi Penuh Koreografi Animasi Hidup & Panggung Menghadap Kamera (Gelombang 1–4 · Aktif)

- **Gelombang 1 (`S15.0–S15.2` · `d5ef359`)**:
  - `apps/renderer/index.ts`, `layout.ts`, `art.ts`, `tables.ts`, & `chef.ts` menurunkan sudut *pitch* kamera ke `(0.9, 11.2, 28.05)` → `lookAt(0, 0.95, 1.45)` sehingga wajah & topi koki terbuka penuh di bawah kanopi, membalik posisi kursi ke belakang meja (`[x, z - 0.92]`) agar pelanggan makan **menghadap langsung ke kamera (`+Z`)**, memisahkan sub-mesh mata & tangan melalui `actorRig` (kedipan mata prosedural, *happy squint*, tangan kanan menyuap bakso, *pop-in* kilau mangkuk baru), serta mengaktifkan gerak otomatis koki & centong panci pada fase `ORDERING`/`RECEIVING`.
- **Gelombang 2 (`S15.3` · `fc8bf60`)**:
  - `apps/renderer/hud.ts` & `style.css` menambahkan pil status racikan dua tahap di bawah kanopi (`.cook-pill`: `Sedang diracik` → `Baru matang ✓` dengan varian `BAKSO`/`BAKSO PEDAS`/`BAKSO JUMBO`) serta balon bicara lokal koki (`.chef-bubble`: sapaan sajian matang, pengenalan pelanggan langganan `>= 3` porsi, dan 3 kalimat ajakan berkala saat senggang) menggunakan `textContent` murni.
- **Gelombang 3 (`S15.4–S15.5`)**:
  - `games/warung-bakso/play.ts`, `packages/client/index.ts`, `apps/renderer/stage-life.ts`, & `hud.ts` menambahkan state `helper` (`7 detik` saat `LIKE`, tanpa mengurangi kuota 30 pelanggan atau menambah skor) yang menampilkan karakter asisten mengipas di samping kanan luar gerobak (`x = 4.52`, aman dari koridor bersih meja `3.85`) berlabel `<nama> bantu kipas!`, serta progres 5 bohlam kanopi & indikator `.lamp-goal` (`N porsi lagi: semua lampu nyala` → `Semua lampu nyala! ✨`) berbasis `servedTotal` pelanggan nyata.
- **Gelombang 4 (`S15.6–S15.7`)**:
  - `apps/renderer/stage-life.ts`, `ambience.ts`, `tts.ts`, `games/warung-bakso/phrases.ts`, & `index.ts` menambahkan maskot kucing warung *low-poly* di tepi halaman depan kanan (`(3.92, 0, 7.25)`, goyangan ekor konstan, kedipan mata, kedutan telinga & lompatan saat sorak Gift, membeku total saat jeda), SFX denting saji lembut Web Audio `ding()` (`<= 0.14`, *cooldown* `2,5 detik`, menghormati *ducking* & bisu pratinjau), serta dialog TTS dua peran (`pitch: 0.96` Koki vs `pitch: 1.18` / suara `id` ke-2 untuk sahutan singkat Pelanggan `praise()` dengan *cooldown* `20 detik` hanya saat antrean suara kosong).
- **Bukti Pengujian**: `git diff --check`, `corepack pnpm check` (`tsc --noEmit`), `corepack pnpm test` (**142/142** lulus), `corepack pnpm build`, dan `node scripts/browser.mjs` (Playwright Chromium E2E) seluruhnya lulus di `main`.

## S15.3 & S15.7 / S06 · Sinkronisasi Suara Pemilik Toko, Hold Balon 3 Detik & Real-Time Audio Ducking

- **Kebutuhan & Keputusan Desain (`P03–P05, P07 / S06, S14, S15.3, S15.7`)**:
  - Menyambungkan balon bicara pemilik toko `.chef-bubble` di kanan atas panci kuah bakso ke mesin suara Web Speech API dengan hirarki 3 prioritas (`P1` pengumuman utama S12/teguran 8d/meja penuh/`inspect` selalu masuk antrean `MAX_QUEUE = 2`; `P2` balon sajian `'serve'` masuk saat `queue` kosong dengan *cooldown* `4,5 detik`; `P3` balon ajakan sepi `'idle'` 6 variasi masuk hanya saat mesin suara sepenuhnya senggang dengan *cooldown* `14 detik`) agar suara tidak tertinggal saat pesanan ramai (*burst*).
  - Menahan tampilan visual balon sajian `.chef-bubble` selama `3 detik` simulasi di `hud.ts` (dibersihkan seketika saat `paused`/offline/reset) agar balon tidak hilang dalam `1 detik` fase `RECEIVING` ketika kalimat suara pemilik toko sedang diucapkan.
  - Menambahkan `normalizeSpeechText` (`BAKSO` → `bakso`) agar tidak dieja per huruf, pemulihan otomatis `synth.resume()` saat `synth.paused`, pembacaan teguran `inspect`, serta callback `onSpeakingChange` yang memicu `sound.setDucking(true/false)` secara *real-time* tanpa berkedip di sela antrean kalimat.
- **Berkas Utama**: `games/warung-bakso/phrases.ts`, `apps/renderer/tts.ts`, `apps/renderer/hud.ts`, `apps/renderer/index.ts`, `tests/tts.test.ts`, `tests/hud.test.ts`, `docs/SRS.md`, dan `docs/SRS-ANIMASI-HIDUP.md`.
- **Perintah & Hasil Tes Lokal (Windows x64, Node 24.13.0)**: `node --test tests/tts.test.ts tests/hud.test.ts` (**18/18**), `corepack pnpm check` (`tsc --noEmit`), `corepack pnpm test` (**145/145**), `corepack pnpm build`, `node scripts/check-sound.mjs`, `node scripts/browser.mjs` (Playwright Chromium E2E), dan `git diff --check` seluruhnya lulus di `main`.
- **Keterbatasan & Satu Langkah Berikutnya**: Pengujian otomatis memakai mock `SpeechSynthLike` dan Chromium headless sehingga belum membuktikan kualitas vokal `id-ID` OS, izin autoplay LIVE Studio, mixer audio OBS, maupun sesi `U09` 60 menit penuh. Langkah berikutnya: aktifkan **Suara ucapan (TTS)** di `/dashboard` bersama `/game` mandiri untuk memverifikasi keselarasan balon `.chef-bubble` + *audio ducking*, lalu lanjutkan **Phase 10E (`E1–E3`)** (`node scripts/load.mjs`, pembuatan paket Windows kandidat baru `node packaging/windows.mjs`, cek CI GitHub, dan UAT `U01–U14` termasuk `U09` 60 menit tanpa crash atau skor ganda).

## S08 & S15.3 · Perbaikan Teguran Kursi Penuh (Anti-Tegur Massal) & Nama Aktual NPC di HUD

- **Analisis & Keputusan Desain (`P01–P05, P07 / S08, S13, S15.3`)**:
  - **Teguran 8 detik (`games/warung-bakso/play.ts`)**: Sebelumnya `reminder` hanya memeriksa `customers.some(...)` tanpa mengecek sisa kursi kosong maupun memfilter NPC, serta menegur seluruh pemakan (`u1..u4`) satu per satu walau hanya ada 1 pengantre. Kini evaluasi dilakukan setelah mutasi kursi per tick: teguran **hanya** dipicu pada pemakan nyata terlama (`>= 8000 ms`) apabila seluruh kursi layak pakai sudah ditempati penonton nyata (`freeCount === 0 && realSeated >= usable.length`), belum ada banner `reminder` lain yang sedang aktif, dan jumlah pengantre nyata melebihi jumlah pemakan aktif yang sudah ditegur (`waitingReal > activeWarned`); banner teguran juga langsung dibersihkan begitu salah satu kursi kosong kembali.
  - **Nama Aktual NPC pada Pil Racikan & Antrean (`apps/renderer/hud.ts`)**: Menghapus *hardcode* statis `'Tamu Warung'` pada `resolveCookPill` dan `'Tamu (NPC)'` pada `formatQueueRows` sehingga HUD membaca `username` aktual NPC dari `npcSpawner` (`Tamu Warung`, `Pelanggan Tetap`, `Pembeli Lokal`; *fallback* `'Tamu Warung'` hanya bila kosong) selaras dengan badge karakter 3D `.label.npc`.
- **Berkas Utama**: `games/warung-bakso/play.ts`, `apps/renderer/hud.ts`, `tests/queue.test.ts`, `tests/hud.test.ts`, `docs/SRS-ANTREAN.md`, dan `docs/SRS-ANIMASI-HIDUP.md`.
- **Perintah & Hasil Tes Lokal (Windows x64, Node 24.13.0)**: `node --test tests/queue.test.ts tests/hud.test.ts` (**15/15**), `corepack pnpm check`, `corepack pnpm test` (**146/146**), `corepack pnpm build`, `node scripts/check-sound.mjs`, `node scripts/browser.mjs`, dan `git diff --check` seluruhnya lulus di `main`.
- **Keterbatasan & Satu Langkah Berikutnya**: Perlu verifikasi visual/interaktif langsung pada sesi simulator/LIVE di `/game` saat antrean ramai bersama NPC, kemudian lanjutkan **Phase 10E (`E1–E3`)** (`node scripts/load.mjs`, pembuatan paket Windows kandidat baru, verifikasi CI, dan UAT `U01–U14` / `U09` 60 menit).

## Fondasi Multi-Game Registry (`gameId`), Otomasi CLI & Rekaman Evaluasi Visual AI (`Plan 2`)

- **Kebutuhan & Keputusan Desain (`P05–P08 persiapan / S04, AGENTS.md`)**:
  - **Multi-Game Registry (`games/registry.ts` & `apps/server/index.ts`)**: Mencabut *hardcode* `'warung-bakso'` dari server ke katalog terpusat berbasis `gameId` (`DEFAULT_GAME_ID = 'warung-bakso'`, `createGameRegistry`, `getGame`, `listGames`) dengan isolasi kunci SQLite `<gameId>/v1` & `<gameId>/audio-v1`, dukungan route `/game` maupun `/game/:gameId` (`404` untuk `gameId` asing), serta ekspos metadata `{ gameId, gameTitle, games }` pada `POST /api/operator`.
  - **Otomasi CLI & Perintah Terminal (`apps/server/cli-args.ts`, `cli.ts`, `terminal.ts`, `package.json`)**: Mendukung kata kunci praktis maupun flag `[gameId|--game=<id>]`, `startGame|--autostart` (otomatis `ready → running`), `open|--open` (membuka dashboard pribadi via `rundll32`/OS hanya pada TTY interaktif), `copy|--copy` (menyalin URL tunnel `/game` ke clipboard Windows `clip`), dan `tikfinity|--mode=tikfinity` (opsional eksplisit; bawaan tanpa argumen tetap `simulator`), ditambah pintasan `npm run start:live` dan perintah interaktif `mulai`, `jeda`, `lanjut`, `reset`.
  - **Perekam Evaluasi Visual AI (`scripts/record-eval.mjs` & `AGENTS.md`)**: Menambahkan `npm run record:eval [gameId]` berbasis Playwright Chromium `9:16` (`540 × 960`) yang merekam WebGL 3D + DOM HUD sekaligus selama simulasi otomatis ke `recordings/<gameId>/latest-eval.webm` (diabaikan `.gitignore`), serta mendokumentasikan seluruh perintah CLI & multi-game di `AGENTS.md` agar langsung dipahami semua model AI.
- **Berkas Utama**: `AGENTS.md`, `games/registry.ts`, `apps/server/cli-args.ts`, `apps/server/cli.ts`, `apps/server/terminal.ts`, `apps/server/index.ts`, `scripts/record-eval.mjs`, `packaging/stage.ts`, `package.json`, `.gitignore`, `docs/SRS.md`, `docs/LOCAL.md`, `README.md`, `tests/registry.test.ts`, `tests/cli-args.test.ts`, `tests/server.test.ts`, dan `tests/terminal.test.ts`.
- **Perintah & Hasil Tes Lokal (Windows x64, Node 24.13.0)**: `corepack pnpm check`, `corepack pnpm test` (**153/153**), `corepack pnpm build`, `node scripts/check-sound.mjs`, `node scripts/browser.mjs`, `node scripts/record-eval.mjs warung-bakso --duration=8` (`recordings/warung-bakso/latest-eval.webm` berhasil direkam dan diverifikasi terbaca frame-by-frame oleh pembaca video AI), serta `git diff --check` seluruhnya lulus di `main`.
- **Keterbatasan & Satu Langkah Berikutnya**: `openInBrowser` dan `copyToClipboard` (`clip.exe`) pada sesi terminal interaktif pengguna belum diuji langsung bersama `cloudflared` LIVE nyata. Langkah berikutnya: eksekusi **Plan 1** ([plan_dashboard_suara_rekam_dan_simulator_acak.md](plans/plan_dashboard_suara_rekam_dan_simulator_acak.md)) untuk mengintegrasikan Simulator Penonton Acak, Suara Pratinjau Anti-Gema, dan Tombol Rekam Evaluasi AI di UI Dashboard, atau lanjutkan **Phase 10E (`E1–E3`)**.

## 26 Desember 2026 · Plan 1 selesai implementasi, Beta 7 sumber (P07 / S04, S06, S09)

- Audit awal menemukan 14 berkas termodifikasi + 2 modul baru belum terlacak pada `main` berbasis `ab59d1f`; stash kosong. Seluruhnya sesuai Plan 1 dan dilanjutkan tanpa membuang perubahan. Checklist screenshot belum membuktikan keadaan kode: rekaman masih fallback seluruh tab bila crop gagal, klaim suara tidak diterima tab yang baru dibuka, dan arsip beruntun saling tertimpa.
- Simulator kini mengacak 36 nama/12 pesanan, menghindari pelanggan aktif, menjaga Budi pada kiriman pertama dan menyediakan Auto-ganti/Acak. Pratinjau audio/TTS opt-in memakai validasi parent + origin dan handshake BroadcastChannel untuk membisukan tab mandiri baru. Rekam AI memakai Region Capture wajib, berhenti maksimum 20 detik, melepas track pada kegagalan, mengunci dialog yang sedang disiapkan dan membatalkan saat keluar Dashboard/beralih LIVE. Endpoint token + simulator menolak proxy termasuk host lokal, membatasi 25 MiB, memeriksa signature EBML, menyimpan latest serta maksimal lima arsip berbeda per game di folder yang diabaikan Git.
- Berkas utama: `apps/dashboard/{index.tsx,simulator.ts,recorder.ts,config.ts,theme.css}`, `apps/renderer/{index.ts,ambience.ts,tts.ts}`, `apps/server/{index.ts,recording.ts}`, `packaging/stage.ts`, `scripts/check-sound.mjs`, tes dashboard/audio/TTS/server/recorder/recording-storage, `docs/SRS.md`, `docs/UI-UX.md`, dan checklist Plan 1. Versi sumber naik `0.9.0-beta.7` karena kontrak endpoint/audio baru; snapshot tetap v1.
- Bukti lokal Windows x64 Node 24.13.0: RED → GREEN diamati untuk crop/constructor/start perekam (4 kasus), proxy upload, arsip bertabrakan dan tab game baru. Bukti RED sesi awal tidak tersedia. `corepack pnpm check`, `corepack pnpm test` (**163/163**), `corepack pnpm build`, `node scripts/check-sound.mjs`, `node scripts/browser.mjs`, `node packaging/windows.mjs --smoke`, dan `git diff --check` lulus. Semua kode yang disentuh <1.000 baris; tes packaging menelusuri impor runtime dan mencakup modul recording. Tidak ada rekaman/media referensi yang masuk Git.
- Keputusan: instruksi AGENTS terbaru memakai hanya `main` sebagai branch permanen, sehingga permintaan sinkronisasi `antigravity` di plan lama tidak dijalankan. CI harus diperiksa pada SHA push yang sama dan hasilnya dilaporkan saat serah terima; hasil lokal tidak dianggap bukti CI. Smoke test paket sementara lulus, tetapi paket rilis baru belum dibagikan.
- Keterbatasan: dialog izin Region Capture nyata, isi video 9:16 + audio/TTS OS, OBS/LIVE Studio, banyak pratinjau bersuara, tab crash dan U09 60 menit belum diluluskan. Satu langkah berikutnya: UAT Plan 1 pada browser target memakai simulator; lulus bila kiriman awal/acak sesuai, suara hanya satu sumber pada origin/profil yang sama, rekaman 20 detik memuat game + HUD tanpa panel privat, suara yang dibagikan terdengar, pembatalan izin/crop tidak menyimpan video, dan mode LIVE tidak bisa merekam. Setelah UAT lanjutkan Phase 10E/paket kandidat terintegrasi.

## 26 Desember 2026 · Investigasi gema TTS di LIVE Studio (P07 / S06, S09)

- Pemilik melaporkan TTS pada overlay tunnel terdengar bergema/dobel/logam. Ini lebih mengarah ke dua pembacaan atau dua jalur capture dengan selisih waktu daripada semata warna voice; penyebab perangkat belum dikonfirmasi lewat rekaman/mixer.
- Bukti kode: `apps/renderer/tts.ts:102` memilih voice Indonesia pertama/kedua dari `speechSynthesis.getVoices()`, bukan audio neural buatan server. Pitch Koki 0,96 dan Pelanggan 1,18 dapat memengaruhi karakter suara tetapi tidak membuktikan penyebab gema. `apps/renderer/index.ts` memakai BroadcastChannel origin/profil yang sama; dashboard localhost dan overlay HTTPS tunnel di LIVE Studio tidak berbagi koordinasi ini. Tunnel membawa aplikasi/state; kode tidak mentranskode suara Web Speech yang dibuat oleh browser.
- Hipotesis berurutan: (1) preview/tab game lokal dan overlay Studio sama-sama membacakan event; (2) satu suara tertangkap melalui source game serta desktop/monitor/mikrofon sekaligus; (3) TTS TikFinity aktif bersamaan; (4) voice browser embedded berbeda/pitch mengubah timbre. Gejala pemilik memprioritaskan 1–3. Daftar voice, konfigurasi mixer, dan rekaman Studio belum dapat diperiksa; URL tunnel tidak dapat dibuka alat web pada pemeriksaan ini.
- Dua opsi yang tercatat di SRS: TTS eksternal TikFinity untuk chat/event (integrasi saat ini satu arah sehingga tidak menerima dialog internal/teguran game), atau Neural TTS backend untuk menyintesis dialog internal menjadi audio yang diputar renderer. Keduanya tetap membutuhkan satu pemilik output dan satu jalur capture. Belum dipilih provider atau diubah runtime.
- Validasi analisis: membaca README/STATUS/PRD/SRS, menelusuri `tts.ts` dan koordinasi audio renderer, memeriksa dokumentasi [getVoices](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/getVoices), [voice fallback](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisUtterance/voice), dan [BroadcastChannel](https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API). Review diff dan `git diff --check`; tidak mengulang tes runtime untuk catatan analisis. Skill investigate-first dipakai untuk memisahkan gejala, mekanisme kode dan hipotesis perangkat.
- Satu langkah berikutnya: uji A/B simulator di Studio dengan Suara pratinjau Mati, tab game lain ditutup dan TTS TikFinity sementara dimatikan; bandingkan satu jalur source game versus desktop capture/monitoring. Lulus diagnosis bila kalimat yang sama tidak lagi bergema pada satu jalur dan gejala kembali saat jalur duplikat dinyalakan. Jika tetap robot tetapi tidak ganda, catat voice aktual pada browser target sebelum memilih perbaikan voice/backend. Rencana auto lintas browser memerlukan pemilik output audio di server; BroadcastChannel saja tidak cukup, dan tidak dapat memperbaiki capture ganda di mixer OS.

## 26 Desember 2026 · Backend Neural TTS Modular (`apps/server/tts.ts`, P07 / S06)

- **Kebutuhan & Keputusan Desain (`S06`)**:
  - Pemeriksaan lokal Windows SAPI5/OneCore menunjukkan hanya voice `en-US` yang terpasang (`David`/`Zira`/`Mark`), sehingga embedded browser LIVE Studio (tanpa voice cloud Chrome `id-ID`) fallback ke voice Inggris dan terdengar seperti robot.
  - Menambahkan `apps/server/tts.ts` (antrean prioritas `P1 > P2 > P3`, LRU cache teks→MP3 maks 64 entri agar frasa statis disintesis sekali, store klip memori maks 32 klip UUID, fail-soft timeout `2.500 ms`, dan interface `TtsProvider` modular yang siap disambungkan ke adapter Azure/Google `.env` atau ONNX komersial).
  - Menambahkan `apps/server/tts-edge.ts` (`neural-edge`: Koki `id-ID-ArdiNeural` & Pelanggan `id-ID-GadisNeural` lewat `python -m edge_tts`), route *read-only* `GET /tts/:id.mp3` yang diizinkan via `--tunnel`, pilihan `ttsEngine` (`browser` | `neural-edge`) di aturan live tanpa reset (`POST /api/live` & Dashboard), serta pemutar klip `playClip()` non-potong di `apps/renderer/tts.ts` dengan *real-time audio ducking*.
- **Berkas Utama**: `apps/server/tts.ts`, `apps/server/tts-edge.ts`, `apps/server/index.ts`, `apps/renderer/tts.ts`, `apps/renderer/index.ts`, `games/warung-bakso/preset.ts`, `games/warung-bakso/play.ts`, `games/registry.ts`, `apps/dashboard/config.ts`, `apps/dashboard/settings.tsx`, `packages/client/index.ts`, `packaging/stage.ts`, `docs/SRS.md`, `tests/server-tts.test.ts`, `tests/tts.test.ts`, dan `tests/server.test.ts`.
- **Bukti Pengujian Lokal (Windows x64, Node 24.13.0)**: `node --test tests/server-tts.test.ts tests/tts.test.ts tests/server.test.ts tests/packaging.test.ts` (**19/19** dengan mock provider), `corepack pnpm check`, `corepack pnpm test` (**167/167**), `corepack pnpm build`, `node scripts/check-sound.mjs`, `node scripts/browser.mjs`, dan `git diff --check` seluruhnya lulus di `main`. Seluruh berkas < 1.000 baris.
- **Keterbatasan & Satu Langkah Berikutnya**: Sintesis jaringan nyata `id-ID-ArdiNeural` / `id-ID-GadisNeural` bergantung pada ketersediaan `python -m edge_tts` + koneksi internet lokal dan belum diuji dengar langsung di LIVE Studio. Langkah berikutnya: nyalakan **Suara ucapan (TTS): Aktif** dan **Mesin suara TTS: Neural Backend (Ardi & Gadis)** di tab `Aturan Live` `/dashboard`, lalu uji 1 sesi simulator di `/game` atau LIVE Studio; lulus bila suara Koki (pria) dan Pelanggan (wanita) terdengar natural Bahasa Indonesia, musik latar merendah saat bicara, dan tidak ada gema.

## 26 Desember 2026 · Perbaikan Permanen Anti-Robot TTS di OBS / LIVE Studio (`48 kHz Stereo` + *Single TTS Owner*)

- **Temuan Diagnostik (`P07 / S06`)**:
  - Pengguna mengonfirmasi BGM (`warung.mp3`, `48.000 Hz Stereo 128 kbps`) dan SFX `ding()` terdengar aman di OBS, sedangkan hanya TTS yang terdengar robot.
  - Tiga penyebab diisolasi: (1) output mentah `edge_tts` berformat `24.000 Hz Mono 48 kbps` dengan pergeseran DSP `--pitch=-2Hz/+4Hz` menimbulkan artefak *resampling* / *vocoder* di mixer CEF OBS `48 kHz`; (2) `settings.db` lokal masih menyimpan `"ttsEngine":"browser"` karena bawaan preset masih `'browser'` dan form dasar dapat menimpa field live; (3) saat `>= 2` klien `/game` terhubung bersamaan (`WS 2` + `WS 3` di log tunnel), keduanya memutar vokal identik serentak (selisih `15–40 ms`, *comb-filtering*), berbeda dari loop BGM 22 detik yang tidak sefasa.
- **Perbaikan yang Diterapkan**:
  - `apps/server/tts-edge.ts`: menghapus modifikasi `--pitch` DSP (memakai prosodi natural murni `id-ID-ArdiNeural` & `id-ID-GadisNeural`) dan menormalisasi klip MP3 ke **`48.000 Hz, Stereo, 128 kbps`** melalui `ffmpeg` (`~65 ms` sebelum cache LRU, identik `100%` dengan `warung.mp3`; *fallback* ke MP3 asli bila `ffmpeg` tidak terpasang).
  - `games/warung-bakso/preset.ts`, `play.ts`, `apps/dashboard/config.ts`, & `settings.tsx`: menetapkan `'neural-edge'` sebagai mesin bawaan saat TTS aktif, menyinkronkan `<select>` dengan `key` state server, serta menjaga `CoreSettingsPanel` tidak menimpa aturan live.
  - `apps/server/index.ts`, `apps/renderer/display.ts`, `tts.ts`, & `index.ts`: menambahkan mekanisme *Single TTS Owner* (`ownerDisplayId` dari `displays` saat `>= 2` layar `game` mandiri aktif), pembatalan paksa `speechSynthesis` saat mode neural aktif, serta log terminal `[TTS] Klip neural siap (<role>, 48kHz)`.
- **Bukti Pengujian**: `corepack pnpm check`, `corepack pnpm test` (**170/170**), `corepack pnpm build`, `node scripts/check-sound.mjs`, `node scripts/browser.mjs`, inspeksi `ffmpeg -i` (`48000 Hz, stereo, fltp, 128 kb/s`), dan `git diff --check` lulus di `main`. Langkah berikutnya: restart server `npm run start:tunnel`, pilih `Neural Backend (Ardi & Gadis · 48kHz)` lalu klik *Simpan aturan langsung* sekali untuk memperbarui `settings.db` lama, dan konfirmasi suara di OBS / LIVE Studio.

## 26 Desember 2026 · Perbaikan `EPERM` Cleanup `tts-edge.ts`, Auto-Open App Dashboard, Panel Tunnel & Sinkronisasi Tab

- **Bagian Selesai**:
  1. **Fail-soft cleanup `tts-edge.ts`**: menambahkan `safeRemoveTempFile` di `apps/server/tts-edge.ts` (dan tes TDD di `tests/server-tts.test.ts`) agar `rmSync` yang terkena `EPERM`/`EBUSY` saat `AbortSignal` membatalkan proses anak di Windows tidak menyebabkan *uncaught exception* (`exit code 1`).
  2. **Auto-Open Dashboard (`--app`) & Kontrol Tunnel di Dashboard**:
     - `apps/server/cli-args.ts`, `cli.ts`, dan `package.json`: menambahkan `--no-open`, helper `openDashboardApp` (membuka Dashboard dalam mode jendela aplikasi `--app=` Edge/Chrome agar `#token=` aman, *fallback* ke `openInBrowser`), menyertakan `open` di `npm run start:tunnel`, dan meneruskan `tunnel` ke `buildServer`.
     - `apps/server/index.ts`: menyertakan field `tunnel` di `POST /api/operator` dan menambahkan route `POST /api/tunnel` (terproteksi `Bearer <token>` & host loopback).
     - `apps/dashboard/{config.ts,settings.tsx,index.tsx,theme.css}`: menghapus kartu `Kendali koki` & `Monitor tampilan` (referensi OBS) dari tab `Utama`, menambahkan badge status ringkas di header, kartu `Tautan Siaran (LIVE Studio) & Tunnel` di tab `Sumber & pengaturan`, serta tombol `Salin Tunnel` / `Salin Lokal` di panel pratinjau kanan.
- **Berkas Utama**: `apps/server/{tts-edge.ts,cli-args.ts,cli.ts,index.ts}`, `apps/dashboard/{config.ts,settings.tsx,index.tsx,theme.css}`, `package.json`, `docs/SRS.md`, `docs/plans/plan_auto_open_dashboard_dan_panel_tunnel.md`, dan `tests/{server-tts.test.ts,cli-args.test.ts,server.test.ts}`.
- **Bukti Pengujian Lokal (Windows x64, Node 24.13.0)**: `npm run check` (`tsc --noEmit`), `npm test` (**173/173** lulus, `0` gagal, `0` dilewati), dan `npm run build` lulus di branch `antigravity`.
- **Keterbatasan & Satu Langkah Berikutnya**: Peluncuran jendela `--app=` Edge/Chrome dan tampilan LIVE Studio aktual pada `npm run start:tunnel` belum diuji interaktif di sesi terminal pengguna. Langkah berikutnya: jalankan `npm run start:tunnel` di Windows dan pastikan Dashboard terbuka otomatis dalam jendela aplikasi serta URL `trycloudflare.com/game` tampil dan bisa disalin dari Dashboard.

## 26 Desember 2026 · Evaluasi Komentar Penonton Anonim (`chat-eval`)

- **Bagian Selesai**:
  - Menambahkan modul `apps/server/chat-eval.ts` (`sanitizeCommentText`, `createChatEvaluator`) untuk mengagregasi Top 15 kata/frasa komentar kategori `other` (*Bukan perintah bakso*) dan `accepted` di memori secara anonim (tanpa `user.id`/`username`, `@mention` disamarkan menjadi `@penonton`), serta penulisan opt-in ke `logs/chat-eval-<gameId>.jsonl` (maks 5 MB, diabaikan oleh `.gitignore`).
  - Mengintegrasikan `chatEval` ke `apps/server/index.ts` (`dispatch` & `POST /api/eval-chat`), `apps/server/cli-args.ts` (`--eval-chat` / `evalChat`), `apps/server/cli.ts` (`eval`, `eval on`, `eval off`), `apps/server/terminal.ts`, dan `packaging/stage.ts`.
- **Bukti Pengujian Lokal (Windows x64, Node 24.13.0)**: `npm run check` (`tsc --noEmit`), `npm test` (**177/177** lulus, `0` gagal, `0` dilewati), dan `npm run build` lulus di branch `antigravity`.
- **Keterbatasan & Satu Langkah Berikutnya**: Pengumpulan kata populer komentar nyata bergantung pada sesi LIVE TikFinity berikutnya dengan `--eval-chat` atau perintah `eval on`. Langkah berikutnya: jalankan `npm run start:tunnel -- --eval-chat` pada sesi LIVE berikutnya, lalu ketik `eval` di terminal (atau cek `logs/chat-eval-warung-bakso.jsonl`) untuk melihat kata kunci penonton yang paling sering muncul.

## 26 Desember 2026 · Mode Hemat CPU (`start:tunnel` tanpa auto-open & Toggle Sembunyikan Pratinjau 3D)

- **Bagian Selesai**:
  - Mengembalikan `start:tunnel` di `package.json` menjadi `node apps/server/cli.ts --tunnel` (tanpa `open` otomatis agar tidak membebani CPU/GPU browser saat siaran; gunakan `open` atau `npm run start:live` bila ingin auto-open).
  - Menambahkan tombol **`Sembunyikan`** / **`Tampilkan`** di header panel pratinjau kanan (`apps/dashboard/index.tsx` & `theme.css`) yang meng-unmount `<iframe>` WebGL 3D (0% beban render 3D di Dashboard saat disembunyikan, dengan persistensi `localStorage`).
- **Bukti Pengujian Lokal (Windows x64, Node 24.13.0)**: `npm run check`, `npm test` (**177/177** lulus, `0` gagal, `0` dilewati), dan `npm run build` lulus di branch `antigravity`.
- **Keterbatasan & Satu Langkah Berikutnya**: Uji visual tombol `Sembunyikan` / `Tampilkan` di browser pengguna belum dilakukan. Langkah berikutnya: buka Dashboard lewat link terminal saat perlu mengatur LIVE, uji tombol `Sembunyikan`, dan pastikan beban CPU Chrome turun sementara kontrol tetap berjalan.

## 26 Desember 2026 · Mitigasi UI/UX TikTok LIVE (`IMG_3359.MP4`: Toko Turun, Spotlight Tenda & Anti-Tumpuk)

- **Bagian Selesai**:
  - **Tahap 1 (Tata Letak & Kamera)**: `apps/renderer/index.ts` menurunkan proyeksi warung 3D (`camera.position.set(0.9, 12.2, 28.05)` & `lookAt(0, 2.45, 1.45)`) sehingga ruang langit suasana atas (`13.5%–25%`) lebih lega dan bebas dari UI atas TikTok (`0%–13.5%`). `apps/renderer/style.css` memindahkan `.spotlight` ke area tenda (`top: 30%`, ramping), `.lamp-goal` ke `top: 20.5%`, `.cook-pill` ke `top: 34.5%`, `.chef-bubble` ke `top: 40.5%`, dan mempertahankan `#call` di `bottom: 18.8%` serta `.boards` di `bottom: 24.4%`.
  - **Tahap 2 (Animasi & Anti-Tumpuk)**: `apps/renderer/layout.ts` memberi *stagger* kedalaman `z` zig-zag (`0.55` vs `1.12`) pada antrean 0..4 agar label `.label` tidak menumpuk; `apps/renderer/weather.ts` menyelaraskan gradasi cakrawala langit (`26%` / `43%`) serta ketinggian hujan & kunang-kunang ke langit atas yang lebih luas.
  - Memperbarui `scripts/browser.mjs` agar selaras dengan Dashboard tanpa `Kendali koki` & `Monitor tampilan` serta menguji tombol `Sembunyikan`/`Tampilkan` pratinjau.
- **Bukti Pengujian Lokal (Windows x64, Node 24.13.0)**: `npm run check`, `npm test` (**178/178** lulus), `npm run build`, dan `node scripts/browser.mjs` lulus di branch `antigravity`.
- **Keterbatasan & Satu Langkah Berikutnya**: Tampilan aktual hasil tata letak baru di layar HP TikTok LIVE perlu diverifikasi pada siaran LIVE berikutnya. Langkah berikutnya: merge `antigravity` ke `main` bila siap rilis, lalu cek di LIVE Studio apakah `.spotlight` masuk rapi ke area tenda, langit suasana terlihat lega, dan UI atas TikTok tidak lagi menabrak teks.

## 26 Desember 2026 · Audit gift dan penetapan arah saweran (P04, P07, P09–P11)

- Selesai: `docs/GIFT-UX-AUDIT.md` berisi audit baseline `936ef00`, inventaris seluruh token pemetaan gift saat ini, bukti empat tampilan simulator, riset internet/psikologi, delapan keluarga aksi target, rancangan menu dan 10 paket perubahan. PRD v0.2 menyelaraskan tujuan dukungan gift; SRS menautkan target tanpa mengubah kontrak runtime. Judul STATUS diselaraskan dengan versi sumber Beta 7.
- Keputusan: Beta 8 wajib memuat menu dan keandalan pengakuan gift (paket 1–4); Beta 9 melengkapi delapan aksi (5–8); RC1 memvalidasi siaran terintegrasi (9–10). Alasannya: efek saat ini ada, tetapi menu gift tidak ada, ucapan dapat tertimpa dan empat kategori belum membedakan pertunjukan. Dampak: prioritaskan jalur gift sebelum tambahan fitur suasana; versi package tetap Beta 7 dan tidak ada paket rilis baru pada audit dokumentasi ini.
- Bukti lokal: `npm run build` lulus; `node --test tests/play.test.ts tests/tikfinity.test.ts tests/hud.test.ts tests/engagement.test.ts tests/tts.test.ts` 33/33; `node --test tests/s12.test.ts` 4/4. Probe sintetis membuktikan substring ID salah kategori, timer party 10000 → 2500 ms, FOLLOW menimpa thanks gift, dan alert meja mendahului gift. Chromium 540 × 960 memeriksa empat gift, `pageerrors=[]`; screenshot lokal di `recordings/gift-audit/` diabaikan Git. Semua ini bukti audit, bukan perbaikan runtime.
- Keterbatasan: belum ada katalog gift akun/harga Coin terverifikasi, evaluasi video/audio penuh, lapisan UI TikTok di ponsel, UAT LIVE dan U09 60 menit. Riset tidak membuktikan kenaikan pendapatan. CI dibedakan dari tes lokal; workflow push otomatis hanya main, branch kerja audit `refactor/kurangi-overcoding`.
- Satu langkah berikutnya: paket 1 Beta 8. Lulus bila katalog simulator mencakup seluruh pemetaan lama, resolver ID persis diuji, unknown mendapat aksi umum, dan daftar menu LIVE hanya berisi gift yang diverifikasi dari akun target. Bila data akun belum tersedia, bagian LIVE tetap belum lulus.

## 26 Desember 2026 · Prioritas UI simetris dan teks ucapan (P04–P05, P07, P09)

- Selesai: `docs/UI-SYMMETRY-AUDIT.md` menganalisis tiga opsi papan/ucapan, ukuran teks aktual, riwayat papan dinamis, wireframe menu–porsi, dan ketidakterikatan teks HUD dengan klip Neural TTS. PRD, UI-UX dan laporan gift menautkan prioritas baru. Runtime tetap Beta 7, tanpa perubahan kontrak atau paket distribusi baru.
- Keputusan: dahulukan desain bagian paket 3 Beta 8 sebelum fitur gift lain; gunakan nama toko tetap, satu bidang ucapan terpusat dan dua papan daftar sejajar sebagai rekomendasi. Alasannya: teks tersebar, kecil pada ponsel, dan memperbesar nama toko saja tidak menyelesaikan konflik pesan. Target versi serta 10 paket roadmap tetap; menu terintegrasi tetap membutuhkan katalog paket 1.
- Bukti: pembacaan kode CSS/HUD/papan/TTS dan riwayat `66e0e8d`/`e3df084`; screenshot simulator `recordings/gift-audit/Galaxy.png` diperiksa ulang; `node --test tests/hud.test.ts` 12/12 lulus. Ukuran 2,15cqw = 5,81 px pada container 270 px dihitung dari CSS. Tes bukan bukti kelulusan estetika atau LIVE.
- Batasan: video asli `IMG_3359.MP4` belum tersedia dalam konteks/berkas yang ditelusuri; catatan perbaikan sebelumnya tidak membuktikan tampilan HP LIVE sudah ideal. Tidak melakukan evaluasi audio/video baru. CI dokumentasi dilaporkan terpisah.
- Satu langkah berikutnya: mockup opsi A di 270 × 480 dan 1080 × 1920 dengan menu teks, peringkat, nama panjang dan ucapan dua baris. Lulus bila garis/padding dua papan konsisten, teks terbaca tanpa zoom, identitas toko tetap, dan area wajah/aksi bebas panel; lanjut implementasi sempit serta verifikasi overlay/video LIVE sebelum fitur tambahan.

## 26 Desember 2026 · UI simetris Beta 7.1 terimplementasi (P04–P05, P07, P09 sebagian)

- Selesai: opsi A aktif pada renderer. Papan nama tetap dan tulisan NUSANTARA dirapatkan; menu gift contoh efek aktif dan tiga Porsi Terbanyak memakai dua kartu sejajar; satu bidang tengah bergantian menampilkan gift, status koki atau subtitle yang mengikuti awal/akhir pemutaran TTS. CTA menjelaskan cara main gratis. Prioritas gift mengatasi konflik dengan meja tumpah. Mockup, render sintetik 270 × 480 dan 1080 × 1920 untuk sepi/gift/serving/ramai/jeda, serta dua screenshot hasil akhir tersedia di `docs/mockup/`. Indikator like dan target lampu tidak lagi memenuhi overlay; mekanik game tidak dihapus.
- Keputusan dan dampak: versi naik ke `0.9.0-beta.7.1` karena snapshot menambah `state.giftMenu?` dan `ttsClip.text?` secara opsional; envelope tetap v1 dan klien lama tetap dapat mengabaikan field baru. Menu menamai efek yang benar-benar ada, bukan harga atau katalog LIVE yang belum diverifikasi. Desain ini mendahulukan keterbacaan dan simetri; antrean rinci serta progres like/lampu tidak tampil di overlay. Efek/aturan underlying tetap berjalan. Dokumen SRS dan UI-UX diselaraskan.
- Berkas utama: `apps/renderer/{board.ts,hud.ts,index.ts,style.css,tts.ts}`, `apps/server/tts.ts`, `games/warung-bakso/{gifts.ts,play.ts}`, `packages/client/index.ts`, `tests/{hud.test.ts,server-tts.test.ts,ui-symmetry.test.ts}`, `scripts/check-ui-symmetry.mjs`, `docs/mockup/ui-symmetry*`, `docs/{SRS.md,UI-UX.md,UI-SYMMETRY-AUDIT.md}`, `README.md`, `package.json`.
- Bukti lokal Windows x64 Node 24: TDD RED → GREEN pada menu/prioritas/subtitle dan papan nama; `npm run check`, `npm test` **179/179**, `npm run build`, `npm run e2e`, `node scripts/check-ui-symmetry.mjs` **10/10 kondisi**, `node packaging/windows.mjs` (portable smoke lulus), dan `git diff --check` lulus. Paket `dist/LivePlay-Windows-x64-v0.9.0-beta.7.1.zip` dibuat ulang. Status CI branch dilaporkan terpisah saat serah terima.
- Keterbatasan: screenshot berasal dari simulator dan pesan sintetik, belum dari video asli/overlay TikTok LIVE; subtitle dibatasi dua baris, jadi ucapan yang sangat panjang bisa terpotong secara visual. Harga/ID gift akun target, antrean apresiasi, delapan koreografi Beta 9, audio OBS dan UAT ponsel masih terbuka. Satu langkah berikutnya: evaluasi pemilik pada paket Beta 7.1 di ponsel dan video LIVE asli, dengan gift, pelanggan ramai, nama panjang serta TTS Neural; lulus bila nama warung, dua kartu, teks ucapan dan aksi koki tetap terbaca tanpa tumpang tindih, tanpa suara ganda, dan tidak tertutup UI TikTok. Temuan hasil evaluasi menentukan koreksi sebelum melanjutkan katalog Beta 8.

## 26 Desember 2026 · Serah terima langsung dari kode sumber

- Selesai: instruksi `AGENTS.md` diselaraskan dengan arahan terbaru pemilik: serahkan commit dan tautan berkas sumber untuk dijalankan dari repo; ZIP atau paket portabel hanya dibuat bila diminta khusus. Ini mengubah alur serah terima, bukan kontrak game, versi, atau runtime. Paket Beta 7.1 yang sudah dibuat pada serah terima sebelumnya tetap lokal dan tidak perlu dibuat ulang.
- Kebutuhan terkait: P04–P05, P07, P09 pada evaluasi UI Beta 7.1. Berkas utama: `AGENTS.md`, `docs/STATUS.md`. Pemeriksaan: `git diff --check` dan review diff; tes runtime tidak diperlukan karena tidak ada perubahan kode atau perilaku aplikasi. Keterbatasan: evaluasi visual/audio LIVE pemilik masih terbuka.
- Satu langkah berikutnya: jalankan Beta 7.1 langsung dari kode sumber pada ponsel/overlay LIVE dan evaluasi gift, nama panjang serta TTS Neural. Lulus bila nama warung, dua kartu dan teks ucapan tetap terbaca tanpa tumpang tindih atau suara ganda; catat temuan sebelum koreksi UI berikutnya.

## 26 Desember 2026 · Peta integrasi HTML V3, rencana berurutan (P05, P07, P09–P11)

- Selesai: membaca HTML V3 lampiran pemilik dan memetakan 13 konsep gift, kamera hibrida, HUD serta panel kontrol terhadap game/backend aktual. [Rencana 10 task berurutan](plans/warung-v3-sequential.md) menetapkan batas berkas, dependensi dan syarat lulus. `gameId=warung-bakso` dipertahankan karena aturan permainan sama; tidak membuat backend/game kedua atau menyalin HTML ke repo. PRD menautkan arah baru, tanpa klaim implementasi runtime.
- Keputusan dan dampak: prototipe client-only dengan skor/penonton simulasi serta harga Coin contoh tidak menjadi sumber kebenaran. Backend sesi lama tetap; katalog/resolver dan antrean baru dikerjakan dalam game, kamera/efek di renderer, kontrol uji di Dashboard. Tiga belas nama adalah konsep simulator sampai katalog akun LIVE diverifikasi. Delapan keluarga aksi Beta 9 tetap kerangka, dengan varian V3 sebagai kandidat. Pekerjaan dilakukan satu per satu, tanpa multi-agent, dan push hanya ke `refactor/kurangi-overcoding`; serah terima tanpa ZIP.
- Berkas utama: `docs/plans/warung-v3-sequential.md`, `docs/PRD.md`, `docs/STATUS.md`. Pemeriksaan: pembacaan `registry.ts`, `play.ts`, `gifts.ts`, `gifts3d.ts`, `hud.ts`, kamera renderer, core/SDK, simulator dan SRS; `git diff --check` serta review diff. Tidak ada tes runtime karena hanya rencana/dokumentasi. Keterbatasan: ID/harga 13 gift pada akun target, perilaku TikFinity nyata dan kelayakan kamera di overlay LIVE belum diverifikasi.
- Satu langkah berikutnya: **task 1 katalog/resolver** dari rencana. Lulus bila 13 konsep simulator dan pemetaan lama menggunakan ID/alias persis, unknown mendapat fallback, menu memakai sumber data yang sama, dan tes menolak false match substring. Jangan mengaktifkan klaim katalog LIVE sebelum data akun terverifikasi.

## 26 Desember 2026 · Peta karakter penonton dan bagian HTML V3 yang dibuang (P03, P05, P11)

- Selesai: rencana V3 diperjelas untuk memakai `actorRig`/kostum/NPC, fase antre–makan–keluar dan label nama karakter LivePlay. Model silinder/bola, spawn pelanggan dari gift, batas empat, umur 8,5 detik, sprite nama berkedip, skor/penonton contoh, fever pengali porsi, bot gift otomatis, kontrol klik di overlay, kamera orbit penonton, audio demo dan duplikasi scene HTML ditandai tidak perlu. Corgi dipetakan sebagai prop acara, bukan pelanggan baru.
- Keputusan dan dampak: identitas dan fase karakter tetap berasal dari snapshot game/backend; efek gift hanya menambah pose/emote/prop visual sementara. Ini mencegah pelanggan palsu, skor ganda dan konflik kursi. Berkas utama: `docs/plans/warung-v3-sequential.md`, `docs/PRD.md`, `docs/STATUS.md`. Pemeriksaan: membaca `art.ts`, `index.ts`, `play.ts` dan blok karakter HTML; review diff dan `git diff --check`. Tidak ada tes runtime karena hanya dokumentasi. Keterbatasan: kelayakan reaksi visual pada adegan ramai belum diuji.
- Satu langkah berikutnya tetap task 1 katalog/resolver. Lulus bila 13 konsep simulator serta pemetaan lama memakai ID/alias persis, unknown mendapat fallback, menu berasal dari katalog sama, dan tes menolak false match; karakter pelanggan tidak berubah pada task itu.

## 26 Desember 2026 · Task V3-0 diverifikasi ulang (P03, P05, P09–P11)

- Selesai: baseline dan batas kontrak pada `docs/plans/warung-v3-sequential.md` dikonfirmasi terhadap kode aktif; `warung-bakso` tetap game yang sama, karakter pelanggan LivePlay tetap dipakai, dan HTML lampiran tidak dimasukkan ke repo. Tidak ada perubahan runtime/kontrak.
- Berkas utama: `docs/plans/warung-v3-sequential.md`, `games/registry.ts`, `games/warung-bakso/{gifts.ts,play.ts}`, `apps/renderer/{art.ts,index.ts}`, `docs/STATUS.md`. Bukti lokal: `node --test tests/s12.test.ts tests/play.test.ts tests/ui-symmetry.test.ts` **9/9 lulus**; review diff dan `git diff --check`. Keterbatasan: katalog akun LIVE dan 13 efek V3 belum terimplementasi/terverifikasi.
- Satu langkah berikutnya: task V3-1 katalog dan resolver ID persis. Lulus bila semua konsep simulator, alias lama, filter dan fallback diuji; menu LIVE tidak mengiklankan entri yang belum terverifikasi.

## 26 Desember 2026 · Task V3-1 katalog simulator dan resolver (P09)

- Selesai: 13 konsep V3 didaftarkan satu kali di `games/warung-bakso/gifts.ts`; simulator memakai katalog itu, resolver mencocokkan ID/alias secara persis dan mempertahankan alias lama serta fallback. Menu overlay tetap tiga aksi yang sudah ada; mode TikFinity tidak menampilkan nama/ID/harga konsep simulator. Karakter pelanggan, skor dan core tidak berubah.
- Keputusan dan dampak: versi sumber naik ke `0.9.0-beta.7.2`; argumen opsional `mode` pada registry game memilih menu tanpa hardcode game di server. Snapshot v1 dan bentuk `giftMenu` tetap kompatibel. Nama V3 pada event belum berarti koreografi V3 tersedia. Menu LIVE generik belum memvalidasi katalog akun.
- Berkas utama: `games/warung-bakso/{gifts.ts,play.ts}`, `games/registry.ts`, `apps/{dashboard/simulator.ts,server/index.ts}`, `tests/gift-catalog.test.ts`, `docs/SRS.md`, `README.md`, `package.json`.
- Bukti lokal: tes TDD baru gagal sebelum implementasi; `node --test tests/gift-catalog.test.ts tests/s12.test.ts tests/ui-symmetry.test.ts` **10/10**, `npm run check`, `npm test` **182/182** lulus. Keterbatasan: ID/harga LIVE akun target belum diverifikasi; menu LIVE dan 13 koreografi belum UAT, CI branch belum dibuktikan.
- Satu langkah berikutnya: task V3-2 antrean adegan gift. Lulus bila dua pengirim/gift identik, streak final/duplikat, follow/like, pause/reset/reconnect serta batas kapasitas diuji; adegan aktif tidak dipendekkan oleh gift berikutnya.

## 26 Desember 2026 · Task V3-2 penerimaan dan antrean adegan (P10)

- Selesai: gift final diterima terpisah dari adegan aktif; 20 gift berikutnya diantrekan FIFO dan kelebihan dicatat `compact`. Adegan gift tampil 3,5–10 detik, tidak dipotong gift/social berikutnya. Snapshot v1 menambah field opsional `thanks.eventId`, `giftReceipt`, `giftQueue`; TTS browser/server memakai ID agar gift identik tetap dibacakan dua kali. Jeda, reset dan reconnect mengikuti sesi core yang ada.
- Keputusan dan dampak: versi sumber `0.9.0-beta.7.3`; kelebihan kapasitas tetap diterima tetapi hanya berstatus ringkas, bukan adegan individual. Ucapan sosial terbaru ditunda sampai antrean gift kosong; mekanik follow/like berjalan saat event diterima. Ini menjaga fokus gift tanpa mengubah skor atau pelanggan. HUD untuk status antrean masih task 3.
- Berkas utama: `games/warung-bakso/{play.ts,phrases.ts}`, `packages/client/index.ts`, `apps/{renderer/tts.ts,server/tts.ts}`, `tests/{gift-queue.test.ts,s12.test.ts,tts.test.ts,server-tts.test.ts}`, `docs/SRS.md`, `README.md`, `package.json`.
- Bukti lokal: tes V3-2 RED sebelum implementasi (termasuk expiry), lalu tes terarah **23/23**, `npm test` **187/187**, `npm run check`, `npm run build`, `npm run e2e` dan `git diff --check` lulus. Keterbatasan: status antrean belum tampak pada HUD, belum ada evaluasi video LIVE/ponsel dan katalog akun LIVE terverifikasi; CI branch terpisah dari tes lokal.
- Satu langkah berikutnya: task V3-3 menu serta panel simulator. Lulus bila 13 konsep dapat diuji dari Dashboard, menu tetap simetris/terbaca di 270×480 dan 1080×1920, status antrean ringkas terlihat, tanpa harga atau tombol palsu pada overlay.

## 26 Desember 2026 · Task V3-3 menu dan panel uji simulator (P09–P10)

- Selesai: Dashboard memiliki 13 tombol uji dari katalog V3 yang sama dengan resolver; panel menjelaskan bahwa koreografi V3 dan harga LIVE belum terverifikasi. Menu overlay tetap dua kartu simetris, menampilkan paling banyak tiga baris dan berganti halaman hanya saat tidak ada gift/ucapan aktif. Jumlah gift menunggu muncul di spotlight gift. Mode LIVE memakai label generik “Reaksi warung”, bukan aksi hujan yang tidak selalu benar.
- Keputusan dan dampak: versi sumber `0.9.0-beta.7.4`; tidak menambah tombol palsu atau harga di overlay. Halaman menu dibekukan saat gift/ucapan/subtitle agar fokus tontonan tidak terganggu. `state.giftMenu` dan snapshot v1 tetap kompatibel; koreografi V3 masih pekerjaan task 4–8.
- Berkas utama: `apps/{dashboard/index.tsx,dashboard/theme.css,renderer/hud.ts}`, `games/warung-bakso/gifts.ts`, `tests/{ui-symmetry.test.ts,gift-catalog.test.ts}`, `scripts/check-ui-symmetry.mjs`, `docs/SRS.md`, `README.md`, `package.json`.
- Bukti lokal: tes baru RED sebelum implementasi; tes terarah **8/8**, `npm test` **189/189**, `npm run check`, `npm run build`, `npm run e2e`, dan render Chromium sintetis 270×480/1080×1920 **10 kondisi** lulus. Rotasi halaman hanya idle dan klik tombol Petir mengirim ID `lightning` dengan respons `accepted`. Screenshot lokal di `recordings/ui-symmetry/` diabaikan Git; dua kartu sejajar, tidak melampaui CTA, satu bidang ucapan dan tanpa error halaman. Keterbatasan: evaluasi video asli dan lapisan TikTok LIVE belum tersedia; katalog akun/harga LIVE belum diverifikasi dan UI belum UAT pemilik.
- Satu langkah berikutnya: task V3-4 aksi Rose, Coffee dan fallback. Lulus bila ketiganya terbaca tanpa suara pada warung sepi, tidak menambah porsi/pelanggan/mangkuk, dan semua objek/pose pulih saat jeda/reset/dispose.

## 26 Desember 2026 · Task V3-4 aksi Rose, Coffee dan fallback (P11)

- Selesai: `games/warung-bakso/play.ts` dan `packages/client/index.ts` memaparkan field opsional `state.giftScene` (`{eventId, key, kind}`) mengikuti antrean FIFO tanpa menambah skor, porsi, pelanggan, atau mangkuk; membeku saat jeda dan bersih saat reset. `apps/renderer/gifts3d.ts` menambahkan tiga prop 3D distinct (`gift-rose-bouquet`, `gift-coffee-cup`, `gift-fallback-bowl`) dengan animasi halus serta pembersihan penuh (`scene.remove` + `dispose`) saat `dispose()`. `apps/renderer/chef.ts` mengekspor `hand` dan membedakan pose reaksi koki saat `idle` untuk Rose (`flower`), Coffee (`coffee`), dan fallback (`rain`) yang pulih ke pose idle saat gift berakhir; `apps/renderer/index.ts` menghubungkan `state.giftScene` ke `giftFx.update` dan `station.pose`.
- Keputusan dan dampak: versi sumber naik ke `0.9.0-beta.7.5` karena snapshot menambah field opsional `state.giftScene?`; envelope tetap v1 dan kompatibel ke belakang. Karakter pelanggan dan fase permainan tidak diubah. Dokumen `docs/SRS.md` dan `docs/plans/warung-v3-sequential.md` diselaraskan.
- Berkas utama: `games/warung-bakso/play.ts`, `packages/client/index.ts`, `apps/renderer/{gifts3d.ts,chef.ts,index.ts}`, `tests/gift-scenes.test.ts`, `docs/{SRS.md,STATUS.md,plans/warung-v3-sequential.md}`, `package.json`.
- Bukti lokal Windows x64 Node 24: TDD RED (`0/3` di `tests/gift-scenes.test.ts`) → GREEN (`3/3`), `npm run check`, `npm test` **192/192**, `npm run build`, `npm run e2e`, dan `git diff --check` lulus di branch `refactor/kurangi-overcoding`.
- Keterbatasan: uji visual langsung pada overlay ponsel/TikTok LIVE asli belum dilakukan; CI branch dilaporkan terpisah dari tes lokal.
- Satu langkah berikutnya: **task V3-5 kamera hibrida aman**. Lulus bila sudut siaran 9:16 tetap default, override kamera acara terbatas dan selalu pulih bersih pada event beruntun/jeda/reset/kualitas rendah tanpa membuat empat meja, papan, atau HUD keluar frame pada 270×480 dan 1080×1920.

## 26 Desember 2026 · Port Dinamis CLI & Analisis Multi-Instance Beberapa Game

- **Selesai**: Menambahkan `resolveServerPort()` di `apps/server/cli-args.ts` dan memakainya di `apps/server/cli.ts` (`port: serverPort`, bawaan `3210`, mendukung `PORT=3211` atau `PORT=0`, *fallback* aman ke `3210` bila input tidak valid). Kini instance tes/game kedua dapat dijalankan paralel tanpa mematikan server LIVE di port `3210`.
- **Analisis Logika Multi-Instance (Untuk Pengembangan Lanjutan)**:
  - **Sudah Terisolasi**: `gameId` (`games/registry.ts`), kunci SQLite (`<gameId>/v1` & `<gameId>/audio-v1`), log chat anonim (`logs/chat-eval-<gameId>.jsonl`), rekaman (`recordings/<gameId>/`), serta URL (`/game/<gameId>`).
  - **Perlu Diperhatikan Saat Menjalankan Banyak Game Sekaligus**:
    1. **Akses SQLite Konkuren**: semua proses CLI masih membuka berkas `settings.db` yang sama; untuk beban tinggi/tulis serentak perlu dukungan `LIVEPLAY_DB` terpisah per instance atau mode SQLite WAL.
    2. **Konektor TikFinity (`21213`)**: mode `tikfinity` terhubung ke port tunggal `127.0.0.1:21213`; bila menjalankan beberapa game LIVE sekaligus untuk akun berbeda, diperlukan `LIVEPLAY_TIKFINITY_PORT` / URL dinamis per proses.
    3. **Cloudflare Tunnel**: tiap instance `--tunnel` saat ini menjalankan Quick Tunnel sendiri (`trycloudflare.com`); bila memakai Named Tunnel permanen, tiap game perlu subdomain/token berbeda.
    4. **Opsi Jangka Panjang**: arsitektur *single-server multi-session* (satu proses melayani `/game/<gameId>` dan `/dashboard/<gameId>`) bila ingin hemat RAM & manajemen terpusat.
- **Bukti Lokal**: unit test `resolveServerPort` di `tests/cli-args.test.ts` ditambahkan dan diuji bersama `npm run check`, `npm test`, dan `npm run build`.

## 26 Desember 2026 · Task V3-5 kamera hibrida aman (P05, P11)

- Selesai: mengekstrak kontrol kamera renderer ke `apps/renderer/camera.ts` (`createCameraRig`, `DEFAULT_CAMERA_FRUSTUM = 5.65`, `DEFAULT_CAMERA_POS = [0.9, 11.8, 28.05]`, `DEFAULT_CAMERA_LOOK = [0, 1.55, 1.45]`) sehingga keempat meja, papan nama, koki, dan HUD tetap dalam frame 9:16. Menambahkan override acara terbatas (`drone` orbit terbatas, `lightning`/`giantbakso`/`tornado` shake teredam, `rose`/`coffee`/`chili`/`galaxy`/`moneygun` zoom halus) dengan pengurangan amplitudo pada `lowQuality`, pembekuan saat jeda (`dt === 0`), pemulihan otomatis saat selesai, serta reset seketika saat ganti sesi.
- Berkas utama: `apps/renderer/{camera.ts,index.ts}`, `tests/{camera-rig.test.ts,hud.test.ts}`, `docs/{STATUS.md,plans/warung-v3-sequential.md}`.
- Bukti lokal Windows x64 Node 24: TDD RED (`tests/camera-rig.test.ts`) → GREEN (`2/2`), `npm run check`, `npm test` **195/195**, `npm run build`, dan `git diff --check` lulus di branch `refactor/kurangi-overcoding`.
- Satu langkah berikutnya: **task V3-6 empat aksi cuaca** (Petir, Salju, Jari Hati, Donat Topan) memanfaatkan `weather.ts` dan reaksi koki, dengan pemulihan cuaca dan cleanup objek teruji.

## 26 Desember 2026 · Task V3-6 empat aksi cuaca (P11)

- Selesai: menambahkan modul visual kecil `apps/renderer/gift-weather.ts` (`weatherOverrideForGift`, `createGiftWeather`) untuk empat aksi cuaca (`lightning` kilat + override `petir`, `snow` 40 keping salju, `nightparty` 24 hati hangat + override `malam`, `tornado` 18 donat pusaran + override `angin`) dengan pemulihan otomatis ke cuaca sebelumnya setelah selesai dan pembersihan penuh pada `dispose()`. `apps/renderer/chef.ts` menambahkan pose reaksi koki berbeda untuk keempat cuaca saat `idle`; `apps/renderer/index.ts` mengintegrasikan override cuaca dan pembaruan partikel.
- Berkas utama: `apps/renderer/{gift-weather.ts,chef.ts,index.ts}`, `tests/gift-weather.test.ts`, `docs/{STATUS.md,plans/warung-v3-sequential.md}`.
- Bukti lokal Windows x64 Node 24: TDD RED (`tests/gift-weather.test.ts`) → GREEN (`3/3`), `npm run check`, `npm test` **198/198**, `npm run build`, dan `git diff --check` lulus di branch `refactor/kurangi-overcoding`.
- Satu langkah berikutnya: **task V3-7 empat aksi komedi** (Cabai Mercon, Bakso Jumbo, Anti-Gravitasi, Corgi Pencuri) tanpa mengubah posisi/fase pelanggan serta cleanup penuh.

## 26 Desember 2026 · Task V3-7 empat aksi komedi (P11)

- Selesai: menambahkan modul visual `apps/renderer/gift-comedy.ts` (`createGiftComedy`) untuk empat aksi komedi (`chili` cabai api + pose kepedasan, `giantbakso` bakso raksasa memantul tanpa menambah porsi/mangkuk, `antigrav` mengangkat prop mangkuk/botol tanpa mengubah posisi/fase pelanggan, `corgi` karakter corgi acara melintas membawa bakso tanpa menyentuh state pelanggan) lengkap dengan pemulihan posisi dan cleanup penuh pada `dispose()`. `apps/renderer/chef.ts` dan `apps/renderer/index.ts` mengintegrasikan pose reaksi koki dan animasi komedi.
- Berkas utama: `apps/renderer/{gift-comedy.ts,chef.ts,index.ts}`, `tests/gift-comedy.test.ts`, `docs/{STATUS.md,plans/warung-v3-sequential.md}`.
- Bukti lokal Windows x64 Node 24: TDD RED (`tests/gift-comedy.test.ts`) → GREEN (`2/2`), `npm run check`, `npm test` **200/200**, `npm run build`, dan `git diff --check` lulus di branch `refactor/kurangi-overcoding`.
- Satu langkah berikutnya: **task V3-8 tiga aksi premium** (Sutradara 360°, Money Gun, Galaxy) yang terhubung ke kamera hibrida dan orkestrasi antrean dengan pemulihan penuh.

## 26 Desember 2026 · Task V3-8 tiga aksi premium (P11)

- Selesai: menambahkan modul visual `apps/renderer/gift-premium.ts` (`createGiftPremium`) untuk tiga aksi premium (`drone` drone kamera mengorbit bersama kamera hibrida, `moneygun` mahkota emas simbolik + kilau aman tanpa klaim nilai uang, `galaxy` planet bercincin & bintang + override cuaca `malam` sementara) dengan pemulihan penuh kamera/cuaca/pose dan cleanup `dispose()`. `apps/renderer/gift-weather.ts`, `chef.ts`, dan `index.ts` mengintegrasikan ketiganya.
- Berkas utama: `apps/renderer/{gift-premium.ts,gift-weather.ts,chef.ts,index.ts}`, `tests/gift-premium.test.ts`, `docs/{STATUS.md,plans/warung-v3-sequential.md}`.
- Bukti lokal Windows x64 Node 24: TDD RED (`tests/gift-premium.test.ts`) → GREEN (`2/2`), `npm run check`, `npm test` **202/202**, `npm run build`, dan `git diff --check` lulus di branch `refactor/kurangi-overcoding`.
- Satu langkah berikutnya: **task V3-9 integrasi penuh & kandidat UAT** (verifikasi seluruh 13 konsep simulator, E2E Playwright, `check-ui-symmetry.mjs`, dan pembaruan dokumen STATUS/PRD/SRS).

## 26 Desember 2026 · Task V3-9 integrasi penuh & kandidat UAT (P06–P07, P09–P11)

- Selesai: menambahkan tes integrasi menyeluruh `tests/v3-integration.test.ts` yang menjalankan seluruh 13 konsep `V3_GIFTS` berurutan melalui `createSession`, `giftScene`, `cameraRig`, `giftEffects3d`, `giftWeather`, `giftComedy`, `giftPremium`, dan `chefStation` tanpa menambah skor/pelanggan/mangkuk serta memastikan seluruh objek 3D dilepas bersih pada `dispose()`.
- Berkas utama: `tests/v3-integration.test.ts`, `docs/{STATUS.md,plans/warung-v3-sequential.md}`.
- Bukti lokal Windows x64 Node 24 (`0.9.0-beta.7.5`, branch `refactor/kurangi-overcoding`):
  - `npm run check` (`tsc --noEmit`): lulus
  - `npm test` (`node --test tests/*.test.ts`): **203/203** lulus (`0` gagal, `0` dilewati)
  - `npm run build`: lulus
  - `npm run e2e` (`node scripts/browser.mjs`): lulus
  - `node scripts/check-ui-symmetry.mjs`: lulus seluruh **12 skenario** (`270px` & `1080px` idle/gift/serving/busy/paused, rotasi menu saat idle, serta `dashboard 13 konsep simulator`)
  - `git diff --check`: bersih
- Keterbatasan (belum diberi label rilis LIVE lulus): verifikasi katalog gift/harga akun TikTok nyata, uji audio/visual langsung pada layar ponsel & TikTok LIVE Studio asli, serta uji ketahanan 60 menit (`U09`) belum dilakukan; CI branch dilaporkan terpisah dari tes lokal.
- Satu langkah berikutnya: UAT manual pemilik pada kandidat `refactor/kurangi-overcoding` menggunakan simulator (`$env:PORT=3211; npm start -- open`) lalu overlay LIVE Studio (`U09`), sebelum memutuskan merge ke `main`.

## 26 Desember 2026 · Polish HTML V3 · Phase A selesai (SFX Web Audio per Gift)

- Selesai: menambahkan `apps/renderer/gift-sfx.ts` (`giftSfxPattern`, `createGiftSfx`) dengan efek suara prosedural singkat (gain puncak tenang `<= 0.16`) untuk seluruh 13 konsep gift V3 + fallback, deduplikasi `eventId`, *cooldown* `400 ms`, dukungan `previewMuted` / koordinasi BroadcastChannel, dan *audio ducking* (`0.45×`) saat TTS aktif. Diintegrasikan ke `apps/renderer/index.ts`.
- Berkas utama: `apps/renderer/{gift-sfx.ts,index.ts}`, `tests/gift-sfx.test.ts`, `docs/{SRS.md,STATUS.md}`.
- Bukti lokal Windows x64 Node 24: TDD RED (`tests/gift-sfx.test.ts`) → GREEN (`2/2`), `npm run check`, `npm test` **205/205**, `npm run build`, dan `git diff --check` lulus di branch `refactor/kurangi-overcoding`.
- Satu langkah berikutnya: **Phase B** (Hybrid Camera penuh: *idle sway*, `corgiTrack`, `galaxyTilt`, orbit 360°, dan tombol override sudut kamera di Dashboard).

## 26 Desember 2026 · Polish HTML V3 · Phase B selesai (Hybrid Camera Penuh & Kontrol Dashboard)

- Selesai: memperluas `apps/renderer/camera.ts` dengan *idle cinematic sway* halus saat sepi, tracking **`corgiTrack(corgiX)`**, sudut mendongak **`galaxyTilt`**, orbit `drone` lebih luas, serta `setManualMode('default'|'closeup'|'orbit')`. Menghubungkan pesan `liveplay:camera-mode` tervalidasi origin di `apps/renderer/index.ts` dan menambahkan 3 tombol sudut kamera (**`Kamera: Auto`**, **`Kamera: Koki`**, **`Kamera: Orbit`**) di panel pratinjau Dashboard (`apps/dashboard/index.tsx`).
- Berkas utama: `apps/renderer/{camera.ts,index.ts}`, `apps/dashboard/index.tsx`, `tests/camera-rig.test.ts`, `docs/STATUS.md`.
- Bukti lokal Windows x64 Node 24: TDD RED (`tests/camera-rig.test.ts`) → GREEN (`3/3`), `npm run check`, `npm test` **206/206**, `npm run build`, dan `git diff --check` lulus di branch `refactor/kurangi-overcoding`.
- Satu langkah berikutnya: **Phase C** (Polish 3D cuaca & *screen flash* petir tipis).

## 26 Desember 2026 · Polish HTML V3 · Phase C selesai (Polish 3D Cuaca & Screen Flash Petir)

- Selesai: meningkatkan `apps/renderer/gift-weather.ts` dan `apps/renderer/style.css` dengan lapisan *screen flash* petir tipis (`.weather-flash`, opasitas terbatas `<= 0.32`), 60 keping salju, barisan lampion hangat `gift-weather-lanterns` + 28 hati untuk `Jari Hati`, serta corong pusaran `gift-weather-funnel` + 22 donat untuk `Donat Topan`, lengkap dengan pembersihan penuh pada `dispose()`.
- Berkas utama: `apps/renderer/{gift-weather.ts,style.css,index.ts}`, `tests/gift-weather.test.ts`, `docs/STATUS.md`.
- Bukti lokal Windows x64 Node 24: TDD RED (`tests/gift-weather.test.ts`) → GREEN (`4/4`), `npm run check`, `npm test` **207/207**, `npm run build`, dan `git diff --check` lulus di branch `refactor/kurangi-overcoding`.
- Satu langkah berikutnya: **Phase D** (Polish 3D komedi chaos: Bakso Jumbo pecah, 4 kaki Corgi mengayun + `corgiTrack`, semburan api Cabai Mercon, cincin UFO Anti-Gravitasi).

## 26 Desember 2026 · Polish HTML V3 · Phase D selesai (Polish 3D Komedi Chaos)

- Selesai: meningkatkan `apps/renderer/gift-comedy.ts` dan `apps/renderer/index.ts` untuk seluruh 4 aksi komedi: **Bakso Jumbo** jatuh lalu pecah memantul menjadi 12 serpihan (`gift-comedy-giantbakso-shards`), **Corgi Pencuri** dengan 4 kaki mengayun (`legPhase`) + ekor goyang + ekspor `corgiX()` ke `cameraRig.step` (`corgiTrack`), **Cabai Mercon** dengan 24 partikel semburan api (`gift-comedy-chili-flames`), serta **Anti-Gravitasi** dengan cincin UFO bercahaya (`gift-comedy-ufo`), seluruhnya pulih & dilepas bersih pada `dispose()`.
- Berkas utama: `apps/renderer/{gift-comedy.ts,index.ts}`, `tests/gift-comedy.test.ts`, `docs/STATUS.md`.
- Bukti lokal Windows x64 Node 24: TDD RED (`tests/gift-comedy.test.ts`) → GREEN (`3/3`), `npm run check`, `npm test` **208/208**, `npm run build`, dan `git diff --check` lulus di branch `refactor/kurangi-overcoding`.
- Satu langkah berikutnya: **Phase E** (Polish 3D Premium, Rose/Coffee & Audit Screenshot 9:16 Akhir).

## 26 Desember 2026 · Polish HTML V3 · Phase E selesai (Polish 3D Premium, Rose/Coffee & Video Showcase 13 Animasi)

- Selesai: meningkatkan `apps/renderer/gift-premium.ts` (28 lembaran emas simbolik `gift-premium-money-bills` untuk `Money Gun`, 36 bintang berkerlip `gift-premium-stars` untuk `Galaxy` + cleanup penuh) dan `apps/renderer/gifts3d.ts` (menggeser buket `gift-rose-bouquet` ke `x = 0.42` agar tidak menutupi mulut koki, serta orbit cangkir `gift-coffee-cup` yang lebih hidup).
- Berkas utama: `apps/renderer/{gift-premium.ts,gifts3d.ts}`, `tests/{gift-premium.test.ts,gift-scenes.test.ts}`, `docs/STATUS.md`.
- Bukti lokal Windows x64 Node 24 (`0.9.0-beta.7.5`, branch `refactor/kurangi-overcoding`):
  - `npm run check` (`tsc --noEmit`): lulus
  - `npm test`: **209/209** lulus (`0` gagal, `0` dilewati)
  - `npm run build`: lulus
  - `npm run e2e` (`node scripts/browser.mjs`): lulus
  - `node scripts/check-ui-symmetry.mjs`: lulus **12/12** skenario
  - Video showcase 3D 9:16 seluruh 13 animasi direkam lokal ke `recordings/warung-bakso/v3-showcase.mp4` (diabaikan Git).
- Keterbatasan & Satu Langkah Berikutnya: rekaman headless tidak memuat track audio (SFX/TTS diuji langsung lewat browser `$env:PORT=3211; npm start -- open`), dan katalog gift akun TikTok LIVE nyata serta UAT `U09` 60 menit tetap menunggu verifikasi pemilik sebelum merge ke `main`.


## 27 Desember 2026 · Rombak Visual 3D Perspektif HTML V3 · Phase 1 selesai (`PerspectiveCamera` 3D Sinematik)

- Selesai: migrasi penuh proyeksi kamera renderer dari `OrthographicCamera` ke `PerspectiveCamera(40, 9/16, 0.1, 120)` di `apps/renderer/camera.ts` dan `apps/renderer/index.ts`, dilengkapi preset sudut `default` (`[1.4, 10.8, 26.2]` → `lookAt(0, 1.65, 1.45)`), **`iso`** (`Kamera: Iso 3D` di `apps/dashboard/index.tsx`), `closeup`, `orbit`, serta override sinematik `galaxy` (`Nebula Cam`), `corgiTrack`, `drone`, dan shake teredam. Memperbarui `docs/UI-UX.md`, `docs/SRS.md`, `tests/camera-rig.test.ts`, dan `tests/v3-integration.test.ts`.
- Bukti lokal Windows x64 Node 24 (`refactor/kurangi-overcoding`): TDD RED → GREEN `tests/camera-rig.test.ts` (3/3), `npm run check`, `npm test` **209/209**, `npm run build`, serta verifikasi visual screenshot 9:16 `PerspectiveCamera`.
- Satu langkah berikutnya: **Phase 2** (Awan 3D Low-Poly & Langit Bintang Nebula di `apps/renderer/sky-props.ts`).


## 27 Desember 2026 · Rombak Visual 3D Perspektif HTML V3 · Phase 2 selesai (Awan 3D Low-Poly & Langit Bintang Nebula)

- Selesai: menambahkan modul baru `apps/renderer/sky-props.ts` (`createSkyProps`) berisi 4 gugus awan 3D putih *low-poly* yang melayang lembut saat siang/pagi/angin/hujan dan 64 bintang 3D berkerlip penuh saat malam atau gift `Galaxy`, membeku saat jeda (`dt === 0`), serta membersihkan seluruh geometri/material saat `dispose()`. Terhubung ke `apps/renderer/index.ts`.
- Bukti lokal Windows x64 Node 24 (`refactor/kurangi-overcoding`): TDD RED → GREEN `tests/sky-props.test.ts` (2/2), `npm run check`, `npm test` **211/211**, dan `npm run build` lulus.
- Satu langkah berikutnya: **Phase 3** (Papan LED 3D di bawah kanopi & warna papan hijau-emas di `apps/renderer/board.ts`).


## 27 Desember 2026 · Rombak Visual 3D Perspektif HTML V3 · Phase 3 selesai (Papan LED 3D Bawah Kanopi & Warna Hijau-Emas)

- Selesai: memperbarui `apps/renderer/board.ts` dengan warna papan utama hijau-emas tegas (`#0c5c46` / `#facc15`) dan menambahkan mesh **Papan LED 3D hitam-kuning** (`sign-led-bar`, `y=3.55, z=-1.26`) tepat di bawah kanopi merah-putih dengan `resolveLedText()` dinamis (idle, `@NAMA · GIFT`, teguran, meja penuh) serta pembersihan kanvas/tekstur penuh pada `dispose()`.
- Bukti lokal Windows x64 Node 24 (`refactor/kurangi-overcoding`): TDD RED → GREEN `tests/board.test.ts` (1/1), `npm run check`, `npm test` **212/212**, dan `npm run build` lulus.
- Satu langkah berikutnya: **Phase 4** (HUD Ramping: Running Ticker 1 Baris + Kartu Peringkat Kanan Bawah + Spotlight Atas Atap + Video Showcase Akhir).


## 27 Desember 2026 · Rombak Visual 3D Perspektif HTML V3 · Phase 4 selesai (HUD Ramping & Video Showcase Final)

- Selesai: merombak HUD 9:16 di `apps/renderer/hud.ts` dan `apps/renderer/style.css` menjadi **Running Ticker Gift 1 baris ramping** (`.gift-ticker.menu` di `top: 14%`, di bawah zona aman UI atas TikTok `0%–13.5%`), **Spotlight atas atap** (`.spotlight` / `.cook-pill` / `.chef-bubble` di `top: 19%` dengan gradasi emerald-emas sehingga tidak menutupi kanopi/wajah koki), dan **1 kartu `Porsi terbanyak` kanan bawah** (`.boards` di `bottom: 24.5%`, `right: 4%`, `width: 44%`) agar teras kiri-tengah dan 4 meja terbuka lega; `#call` tetap di `bottom: 18.8%`. Memperbarui `docs/UI-UX.md`, `docs/SRS.md`, `tests/hud.test.ts`, dan `scripts/check-ui-symmetry.mjs`.
- Bukti lokal Windows x64 Node 24 (`refactor/kurangi-overcoding`):
  - `npm run check` (`tsc --noEmit`): lulus
  - `npm test`: **212/212** lulus (`0` gagal, `0` dilewati)
  - `npm run build`: lulus
  - `npm run e2e` (`node scripts/browser.mjs`): lulus
  - `node scripts/check-ui-symmetry.mjs`: **12/12** lulus (`270px` & `1080px` idle, gift, serving, busy, paused, rotasi ticker saat idle & beku saat gift, dashboard 13 konsep)
  - Video showcase 9:16 final direkam lokal ke `recordings/warung-bakso/v3-showcase-final.mp4` (diabaikan Git) bersama screenshot verifikasi 4 sudut.
- Satu langkah berikutnya: peninjauan visual hasil akhir oleh pemilik (membandingkan `v3-showcase-final.mp4` terhadap `html-v3-ref.mp4`) sebelum menentukan keputusan UAT LIVE & merge ke `main`.


## 27 Desember 2026 · Blueprint Psikologi V3 · Marquee 2 Baris, Pemetaan 13 Alias Backend & Auto-Director

- Selesai:
  - **Pemetaan 13 Alias Blueprint V3** (`games/warung-bakso/gifts.ts`, `play.ts`, `packages/client/index.ts`): memperbaiki konflik `Es Krim`/`ice cream` → **`snow`** (bukan `coffee`), melengkapi alias TikFinity (`Parfum`/`perfume` → `giantbakso`, `Topi`/`cap`/`hat and mustache` → `antigrav`, `Kacamata`/`sunglasses` → `drone`, `Donat`/`doughnut` → `tornado`, `Jari Hati`/`finger heart` → `nightparty`, `Cabai`/`chili` → `chili`, `Corgi` → `corgi`, `Money Gun` → `moneygun`), serta memperbarui `giftMenu()` agar mengirim seluruh **13 trigger terstruktur** (`{key, icon, gift, action, row}`) sesuai filter operator.
  - **Marquee 2 Baris Datar Berjalan ke Kiri** (`apps/renderer/hud.ts`, `style.css`): mengganti ticker 1 baris menjadi `.gift-marquee.menu` 2 baris berjalan kontinu ke kiri (`@keyframes marqueeLeft`, 7 item baris 1 + 6 item baris 2) di `top: 13.8%` (tepat di atas papan nama dan di bawah zona aman UI atas TikTok), otomatis jeda saat `paused`/`lowQuality`, serta memindahkan `.spotlight`/`.cook-pill`/`.chef-bubble` ke `top: 22.8%` dengan badge khusus **`🎥 SUTRADARA 360°`** (`drone`) dan **`🐶 MALING BAKSO!`** (`corgi`).
  - **Auto-Director Kamera Lapis 1** (`apps/renderer/camera.ts`): rotasi otomatis tiap 13 detik antar 3 sudut aman (`Front Hero → Dolly Sway → Soft Isometric`) saat idle + `Soft Isometric` untuk `snow` dan `antigrav`.
- Bukti lokal Windows x64 Node 24 (`refactor/kurangi-overcoding`):
  - TDD RED → GREEN (`gift-catalog.test.ts`, `ui-symmetry.test.ts`, `hud.test.ts`, `camera-rig.test.ts`)
  - `npm run check`: lulus
  - `npm test`: **213/213** lulus (`0` gagal)
  - `npm run build`: lulus
  - `npm run e2e` (`node scripts/browser.mjs`): lulus
  - `node scripts/check-ui-symmetry.mjs`: **12/12** lulus + audit visual screenshot `1080px` (`idle` & `gift`) terkonfirmasi rapi tanpa tumpang tindih.
- Satu langkah berikutnya: uji coba langsung oleh pemilik di browser (`$env:PORT=3211; npm start -- open`) atau penentuan apakah bar **`🔥 FEVER 2×`** juga akan ditambahkan di fase berikutnya sebelum merge ke `main`.


## 27 Desember 2026 · Fitur Timer Sesi Live (1 Jam / 2 Jam / Uji 45d) & Animasi Penutupan Warung 30 Detik (Rolling Shutter)

- Selesai:
  - **Backend & Server Authoritative Timer** (`games/warung-bakso/preset.ts`, `play.ts`, `games/registry.ts`, `packages/client/index.ts`, `apps/server/index.ts`): menambahkan `sessionDurationSec` (`0` = tanpa batas, hingga `43200` dtk / 12 jam) serta state `liveSession: {durationSec, elapsedSec, remainingSec, phase: 'open' | 'closing' | 'closed'}` yang berjalan sesuai `tick(ms)` server, membeku saat jeda, pulih saat reset, menolak pesanan/gift baru saat `closed` agar rekap skor final terkunci jujur, serta endpoint `POST /api/session/close` untuk memicu penutupan 30 detik terakhir kapan saja.
  - **Animasi Penutupan Warung 30 Detik & Rolling Shutter** (`apps/renderer/closing.ts`, `board.ts`, `index.ts`, `style.css`): lencana sisa waktu `.live-timer` di sudut atas kanan, transisi otomatis ke langit malam + koki melambai + LED 3D hitung mundur + banner `.closing-banner` pada 30 detik terakhir, lalu **Rolling Shutter** (`.closing-shutter`) turun mulus pada 10 detik terakhir hingga layar tertutup penuh dengan plang **`🌙 TUTUP · CLOSED`** dan rekap **Total Porsi Tersaji** serta **Top 3 Sultan Bakso**.
  - **Kontrol Dashboard & Perbaikan Kontras Kamera** (`apps/dashboard/{config.ts,settings.tsx,index.tsx,theme.css}`): menambahkan pemilih **`⏱ Durasi Sesi Live`** (`Tanpa batas`, `Uji 45 detik`, `30 menit`, `1 jam`, `2 jam`, `3 jam`), jam hitung mundur pada bar sesi, tombol cepat **`Tutup 30d`**, serta memperbaiki kontras 4 tombol kamera (`.cam-bar`) di panel pratinjau gelap.
- Bukti lokal Windows x64 Node 24 (`refactor/kurangi-overcoding`):
  - TDD RED → GREEN `tests/live-session.test.ts` (4/4)
  - `npm run check`: lulus
  - `npm test`: **217/217** lulus (`0` gagal)
  - `npm run build`: lulus
  - `npm run e2e` (`node scripts/browser.mjs`): lulus
  - `node scripts/check-ui-symmetry.mjs`: **12/12** lulus
  - Video penutupan warung 30 detik → Rolling Shutter menutup penuh direkam lokal ke `recordings/warung-bakso/v3-closing-30s.mp4` (`4,58 MB`, diabaikan Git).
- Satu langkah berikutnya: uji coba langsung di browser (`$env:PORT=3211; npm start -- open`) dengan memilih `Uji tutup (45 detik)` atau `1 jam` / `2 jam` di Dashboard sebelum persiapan merge ke `main`.


## 27 Desember 2026 · Laporan Koin Sesi Live (`coinStats`) & Backend Kill TikTok LIVE Studio (`live-studio.ts`)

- Selesai:
  - **Pelacakan Koin Sesi Jujur** (`packages/connectors/tikfinity/index.ts`, `packages/game-sdk/index.ts`, `packages/core/index.ts`, `games/warung-bakso/{gifts.ts,play.ts}`, `packages/client/index.ts`): `mapTikFinity()` membaca `diamondCount` asli dari frame gift TikFinity (`coins`) untuk diakumulasi pada `state.coinStats` (`totalCoins`, `verifiedCoins`, `giftCount`, `giftEvents`, `topGift`), sementara mode simulator memakai estimasi simulasi lokal dan dilabeli jujur `(Simulasi)` vs `(TikFinity)`. Hanya tampil di Dashboard operator (tidak tampil di layar publik `/game`) dan direset bersih pada sesi baru.
  - **Backend Kill TikTok LIVE Studio Aman** (`apps/server/live-studio.ts`, `apps/server/index.ts`, `games/warung-bakso/preset.ts`, `games/registry.ts`, `packaging/stage.ts`): target proses dikunci ketat ke `TikTok LIVE Studio.exe` via `execFile('taskkill.exe')`, ditolak `403` dari tunnel HTTPS, wajib `Bearer token` + `{confirm: true}` pada `POST /api/live-studio/stop`. Mendukung toggle opt-in `autoKillLiveStudio` (bawaan `false`) untuk menutup TikTok LIVE Studio otomatis 5 detik setelah `liveSession.phase === 'closed'` (dibatalkan bila operator menekan `Reset`).
  - **Panel Dashboard** (`apps/dashboard/{config.ts,settings.tsx,index.tsx,theme.css}`): menambahkan strip **3 kartu laporan koin** (`🪙 Koin Sesi`, `🎁 Gift Masuk`, `🏆 Gift Terbesar`), checkbox **`Auto-tutup TikTok LIVE Studio (+5 dtk)`**, dan tombol **`Matikan LIVE Studio`** dengan konfirmasi 2 langkah.
- Bukti lokal Windows x64 Node 24 (`refactor/kurangi-overcoding`):
  - TDD RED → GREEN `tests/live-studio-coins.test.ts` (3/3, 100% mocked tanpa menyentuh proses OS)
  - `npm run check`: lulus
  - `npm test`: **220/220** lulus (`0` gagal, termasuk `packaging.test.ts`)
  - `npm run build`, `npm run e2e`, `node scripts/check-ui-symmetry.mjs` (**12/12**): seluruhnya lulus.
- Satu langkah berikutnya: uji coba langsung pada sesi TikTok LIVE nyata (verifikasi `diamondCount` dari TikFinity & uji penutupan TikTok LIVE Studio lokal oleh pemilik) sebelum keputusan merge ke `main`.


## 27 Desember 2026 · Arsitektur Dashboard Multi-Game (Shell + Workspace Modular) & Daftar 13 Gift Berurutan

- Selesai:
  - **Dashboard Shell Multi-Game** (`apps/dashboard/index.tsx`, `games/{registry-meta.ts,registry.tsx,empty-workspace.tsx}`): memisahkan shell universal (Header, **Menu Katalog Game**: `🍜 Warung Bakso Nusantara` + `➕ Slot Game Lain (Kosong)`, kontrol sesi, durasi live, auto-tutup LIVE Studio, strip 3 kartu koin, pratinjau 9:16, tab `Sumber & pengaturan`) dari workspace spesifik tiap game. `apps/dashboard/index.tsx` kini lebih ramping (~390 baris) dan game baru dapat ditambahkan tanpa mengubah layout Warung Bakso.
  - **Workspace Warung Bakso & Komponen Reusable Daftar Gift Berurutan** (`apps/dashboard/games/warung-bakso/workspace.tsx`, `components/{gift-sequence.ts,gift-sequence-panel.tsx}`, `theme.css`): menyatukan seluruh 13 Gift ke dalam **Daftar Gift Terstruktur (`#01`–`#13`)** dengan tombol kirim satuan serta fitur **`▶ Kirim Berurutan (1→13)`** (jeda `3 / 4,5 / 6 dtk`, bar progres live, sorotan kartu aktif, tombol `⏹ Hentikan`, otomatis berhenti saat sesi jeda/tutup/reset).
- Bukti lokal Windows x64 Node 24 (`refactor/kurangi-overcoding`):
  - TDD RED → GREEN `tests/dashboard-multigame.test.ts` (2/2)
  - `npm run check`: lulus
  - `npm test`: **222/222** lulus (`0` gagal)
  - `npm run build`, `npm run e2e`, `node scripts/check-ui-symmetry.mjs` (**12/12**): lulus
  - Audit 2 screenshot Playwright Dashboard (Daftar 13 Gift Berurutan aktif & Slot Game Lain kosong) terkonfirmasi rapi.
- Satu langkah berikutnya: uji coba langsung pada browser lokal (`$env:PORT=3211; npm start -- open`) atau memulai penambahan game kedua pada slot modular baru.


## 27 Desember 2026 · Perluasan Dashboard 3-Kolom (Sidebar Menu Kiri) & Integrasi Gift Baru ke Interaksi Penonton

- Selesai:
  - **Perluasan Layout ke Kiri (3 Kolom · `min(1380px, 96%)`)** (`apps/dashboard/index.tsx`, `theme.css`): memindahkan **Katalog Game** (`🍜 Warung Bakso Nusantara` + `➕ Slot Game Lain`) dan **Tab Menu Vertikal** (`Utama`, `Aturan Live`, `Suasana`, `Sumber & pengaturan`) ke **Sidebar Kiri (`.sidebar-nav`)**, menghapus bar switcher & tab horizontal atas sehingga area kerja tengah jauh lebih lapang dan responsif di desktop maupun layar sempit.
  - **Integrasi 13 Gift Baru ke Panel Interaksi Penonton** (`apps/dashboard/simulator.ts`, `games/warung-bakso/workspace.tsx`): menambahkan `pickRandomGift(excludeKey)` dan baris **Kirim Gift Cepat** (Dropdown 13 Gift `#01–#13` + tombol `🎲 Acak Gift` + tombol `🎁 Kirim Gift`) tepat di bawah form komentar, menyatu dengan checkbox *Auto-ganti penonton* dan tombol `Acak sekarang`, sambil tetap menyediakan grid 13 Gift & `▶ Kirim Berurutan (1→13)`.
- Bukti lokal Windows x64 Node 24 (`refactor/kurangi-overcoding`):
  - TDD RED → GREEN `tests/dashboard-multigame.test.ts` (4/4)
  - `npm run check`: lulus
  - `npm test`: **224/224** lulus (`0` gagal)
  - `npm run build`, `npm run e2e`, `node scripts/check-ui-symmetry.mjs` (**12/12**): seluruhnya lulus
  - Audit 2 screenshot lebar `1440×920` (Sidebar 3-Kolom `Warung Bakso Nusantara` & `Slot Game Lain` kosong) terkonfirmasi rapi dan fungsional.
- Satu langkah berikutnya: uji coba langsung di browser (`$env:PORT=3211; npm start -- open`) atau memulai pengembangan game kedua pada slot modular baru.


## 27 Desember 2026 · Dashboard Zero-Scroll (`100dvh`), 1 Kolom Perintah Terpadu & Gift Berurutan `#01 → #13`

- Selesai:
  - **Zero-Scroll Single-Viewport Desktop (`>= 1120px`, `100dvh`)** (`apps/dashboard/index.tsx`, `theme.css`): memadatkan Header (`48px`), bar sesi + durasi + auto-tutup LIVE Studio + 3 pil koin, serta panel pratinjau kanan 9:16 (*auto-fit* `height: 100%`) sehingga seluruh kontrol muat **100% dalam 1 layar tanpa scroll vertikal** bahkan pada resolusi laptop `1366×768`.
  - **1 Kolom Perintah Terpadu & Pengiriman Gift 100% Berurutan** (`apps/dashboard/components/{gift-sequence.ts,gift-sequence-panel.tsx}`, `games/warung-bakso/workspace.tsx`):
    - Menyatukan input komentar & gift ke **1 kolom perintah** (`resolveUnifiedCommand`: ketik `bakso pedas`/`joget` atau `#1`–`#13`/`/gift`/`galaxy`).
    - Mengganti pengiriman gift acak menjadi **urutan deterministik `#01 → #02 → … → #13`** (`advanceGiftCursor` & `markGiftTested`), dilengkapi tombol **`⏭ #01..#13`** (kirim 1 per 1 urut), **`▶ Auto 1→13`**, pelacak **`Dicoba: X/13 ✓`** dengan centang hijau pada setiap animasi yang sudah dijalankan, serta footer 1 baris untuk pelanggan aktif & Top 3 skor.
- Bukti lokal Windows x64 Node 24 (`refactor/kurangi-overcoding`):
  - TDD RED → GREEN `tests/dashboard-multigame.test.ts` (7/7)
  - `npm run check`: lulus
  - `npm test`: **227/227** lulus (`0` gagal)
  - `npm run build`, `npm run e2e`, `node scripts/check-ui-symmetry.mjs` (**12/12**): lulus
  - Pembuktian Playwright Zero-Scroll: `1440×900` (`docScrollH: 900`, `artScrollH: 832 === artClientH: 832`) dan `1366×768` (`docScrollH: 768`, `artScrollH: 700 === artClientH: 700`) — **0px scroll** + urutan `#01 → #02 → #03 → #04` terverifikasi.
- Satu langkah berikutnya: uji coba langsung di browser (`$env:PORT=3211; npm start -- open`) dan evaluasi sesi LIVE nyata sebelum merge ke `main`.


## 27 Desember 2026 · Multi-ID TikTok LIVE (`5827`, `5487`, `6267`, `11046`) & Penggabungan Interaksi Lama dengan 13 Gift Urut

- Selesai:
  - **Pemetaan Multi-ID TikTok LIVE** (`games/warung-bakso/gifts.ts`): menambahkan dukungan `ids?: readonly string[]` pada `V3_GIFTS` (`5827` → `snow`, `5487` → `nightparty`, `6267` → `corgi`, `11046` & `5269` → `galaxy`, `5655` → `rose`) dan memperluas `byId()` agar pencocokan ID maupun nama TikFinity sama-sama akurat lintas variasi regional.
  - **Penggabungan Interaksi Lama ke 1 Alur Perintah** (`apps/dashboard/components/gift-sequence.ts`, `games/warung-bakso/workspace.tsx`): memperluas `resolveUnifiedCommand()` untuk mengenali `/like`, `/follow`, `/share`, `/join`, `/burst`, serta ID angka TikTok (`5827`, `11046`, dst.) langsung dari 1 kolom perintah, dan menyambungkan tombol **`Hadiah`** lama agar mengirim **Gift sesuai urutan aktif `#01 → #13`** (menandai `✓` & memajukan cursor).
- Bukti lokal Windows x64 Node 24 (`refactor/kurangi-overcoding`):
  - TDD RED → GREEN (`tests/gift-catalog.test.ts` & `tests/dashboard-multigame.test.ts`)
  - `npm run check`: lulus
  - `npm test`: **227/227** lulus (`0` gagal)
  - `npm run build`, `npm run e2e`, `node scripts/check-ui-symmetry.mjs` (**12/12**): lulus.
- Satu langkah berikutnya: uji coba langsung di browser (`$env:PORT=3211; npm start -- open`) atau sesi LIVE nyata sebelum merge ke `main`.


## 27 Desember 2026 · Posisi Porsi Terbanyak di Bawah `#call` & Rotasi CTA Interaktif 6 Detik

- Selesai:
  - **Tata Letak Bawah 9:16 Tanpa Menutupi Meja 3D** (`apps/renderer/style.css`, `scripts/check-ui-symmetry.mjs`, `docs/UI-UX.md`, `docs/SRS.md`): menaikkan pil ajakan `#call` ke `bottom: 24.5%` dan menurunkan kartu `Porsi terbanyak` (`.boards`) tepat di bawah `#call` (`bottom: 11.2%`, `right: 3.5%`, `width: 45%`, tinggi `.card` `22.4cqw`) sehingga keempat meja 3D bersih 100%, area chat TikTok kiri bawah tetap lega, dan kartu tetap aman di atas zona tombol bawah TikTok (`0%–10%`).
  - **Rotasi Teks Ajakan Interaktif `#call`** (`apps/renderer/hud.ts`, `tests/hud.test.ts`): mengaktifkan kembali `pickCallHint(timeSec, queueS08, spilled)` di `syncSpotlight()` yang berputar otomatis setiap 6 detik (`BAKSO`, `BAKSO PEDAS 🌶️ / JUMBO`, `JOGET / LOMPAT / MANTAP`, `HUJAN / MALAM / PAGI`, `KELUAR` saat `queueS08` aktif, serta prioritas tinggi `BERSIH` saat ada meja tumpah).
- Bukti lokal Windows x64 Node 24 (`refactor/kurangi-overcoding`):
  - TDD RED → GREEN (`tests/hud.test.ts`: 10/10 lulus)
  - `npm run check`: lulus
  - `npm test`: **227/227** lulus (`0` gagal)
  - `npm run build`, `npm run e2e`, `node scripts/check-ui-symmetry.mjs` (**12/12**, 270px & 1080px, `overflow: false`, `cta.bottom < cards[0].y`, `cards[0].bottom <= 90%`): seluruhnya lulus.
  - Verifikasi visual 1080px (`recordings/ui-symmetry/idle-1080.png` & `gift-1080.png`): 4 meja 3D utuh, `#call` di atas `Porsi terbanyak`, zero overlap.
- Satu langkah berikutnya: uji coba langsung di browser (`$env:PORT=3211; npm start -- open`) dan evaluasi kesiapan merge ke `main`.


## 27 Desember 2026 · Implementasi 100% Blueprint Psikologi, Visual & Mekanik Animasi V3

- Selesai:
  - **Bar `🔥 FEVER 2×` ("Jam Ramai") & Coffee Turbo 2×** (`games/warung-bakso/{gifts.ts,preset.ts,play.ts}`, `packages/client/index.ts`, `apps/renderer/{hud.ts,style.css}`):
    - `BAKSO` menaikkan `fever.pct` `+6%`, gift menaikkan `+8%..+45%` sesuai tier, dan `Galaxy` langsung memicu `FEVER 2×` aktif 15 detik (`remainingSec`, membeku saat jeda, reset ke `0%`): seluruh porsi selesai & poin gift dikali **`2×`**, uap dandang berubah keemasan, 2 lampu sorot volumetrik menyala, dan bar `.fever-bar` tampil ramping di `top: 20.1%`.
    - Durasi gift spesial sesuai Blueprint (`antigrav` 6 dtk, `drone` 8 dtk, `galaxy` 7 dtk, `moneygun` 6 dtk, `corgi` 5,5 dtk, `coffee` 5 dtk dengan `effects.turbo` mempercepat memasak & uap koki `2×`).
    - Poin leaderboard **`👑 Sultan Bakso`** (`+2..+150` via `preset.giftPoints`, bawaan `true`, dapat dimatikan/nyalakan live via Dashboard).
  - **Dramatisasi 3D Penuh, Hologram Langit, Mahkota 3D & Kamera Hybrid 3-Lapis** (`apps/renderer/{hologram.ts,gift-weather.ts,gift-comedy.ts,gift-premium.ts,gifts3d.ts,chef.ts,tables.ts,art.ts,camera.ts,index.ts}`):
    - Modul baru `apps/renderer/hologram.ts`: **Hologram Username 3D `THREE.Sprite`** berkedip neon 2-fase di langit, **2 Lampu Sorot Volumetrik**, badge sprite **`🐶 MALING BAKSO!`** di atas Corgi 3D, dan **Mahkota Emas 3D** berputar di atas kepala avatar peringkat #1.
    - Upgrade 13 efek & reaksi koki: 85 hujan + kedip lampu (`lightning`), 80 salju + wajah koki kebiruan (`snow`), lampion warna-warni + kamera *Dolly Sway* (`nightparty`), 42 objek topan + bendera berkibar (`tornado`), wajah koki merah + mulut terbuka + *True Close-Up* (`chili`), 26 pecahan bakso (`giantbakso`), **Anti-Gravitasi mengangkat 4 meja & pelanggan asli** (`antigrav`), koin emas 3D + orbit 360° (`moneygun` & `drone`), 95 konfeti warna-warni + **koki salto 360° penuh** (`galaxy`).
    - Animasi kedip neon 2-fase pada `.label` pelanggan serta sakelar **`🎬 Auto-Cam`** & **`👑 Poin Gift`** di `apps/dashboard/{config.ts,settings.tsx}`.
- Bukti lokal Windows x64 Node 24 (`refactor/kurangi-overcoding`):
  - TDD RED → GREEN (`tests/fever-and-v3-rules.test.ts` + `tests/camera-rig.test.ts`)
  - `npm run check`: lulus (`0` error)
  - `npm test`: **233/233** lulus (`0` gagal)
  - `npm run build`, `npm run e2e`, `node scripts/check-ui-symmetry.mjs` (**12/12**, `270px` & `1080px`): seluruhnya lulus.
  - Verifikasi visual 1080p: Anti-Gravitasi mengangkat 4 meja & pelanggan, Close-Up wajah koki merah Cabai, Sprite `MALING BAKSO!` Corgi, serta Galaxy salto 360° + uap emas + 2 lampu sorot + 95 konfeti + Hologram langit + Bar `🔥 FEVER 2×`.
- Satu langkah berikutnya: uji interaktif langsung di PC/browser (`$env:PORT=3211; npm start -- open`) dan evaluasi sesi LIVE nyata sebelum merge `refactor/kurangi-overcoding` ke `main`.


## 27 Desember 2026 · Daftar 13 Gift Berbaris Statis 3 Baris (Tanpa Marquee) & Rekaman Demo Penuh 2 Menit

- Selesai:
  - **Daftar 13 Gift Berbaris Statis 3 Baris Rapi** (`apps/renderer/{hud.ts,style.css}`, `apps/renderer/camera.ts`, `tests/hud.test.ts`, `scripts/check-ui-symmetry.mjs`, `docs/{SRS.md,UI-UX.md}`):
    - Mengganti marquee berjalan 2 baris menjadi **grid statis 3 baris** (`.gift-board.menu` di `top: 13.3%`): Baris 1 Cuaca (4 kolom), Baris 2 Lucu (4 kolom), Baris 3 Sultan (5 kolom) sehingga seluruh 13 Gift terbaca 100% sekaligus dalam sekali pandang tanpa terpotong di tepi & lebih hemat CPU/GPU.
    - Menambahkan sorotan emas otomatis (`.gift-chip.is-active`) pada chip gift yang sedang berjalan, serta menaikkan `DEFAULT_CAMERA_LOOK[1]` (`1.65 → 2.15`) agar `.fever-bar` (`top: 23.1%`) duduk rapi di ruang langit bersih tepat di atas papan `WARUNG BAKSO NUSANTARA` tanpa tumpang tindih.
- Bukti lokal Windows x64 Node 24 (`refactor/kurangi-overcoding`):
  - `npm run check`: lulus (`0` error)
  - `npm test`: **233/233** lulus (`0` gagal)
  - `npm run build`, `npm run e2e`, `node scripts/check-ui-symmetry.mjs` (`270px` & `1080px`): seluruhnya lulus.
  - Rekaman video penuh 2 menit (`00:02:01`, `540×960` 9:16 H.264 25fps, lokal `recordings/warung-bakso/v3-full-2menit.mp4`) memverifikasi pesanan `BAKSO`, seluruh 13 Gift berurutan `#01 → #13`, chip `.is-active`, `FEVER 2×`, Hologram 3D, Mahkota 3D, Anti-Gravitasi, Close-Up Cabai, Corgi, Drone 360°, Money Gun, dan Galaxy salto 360°.
- Satu langkah berikutnya: tinjau video demo 2 menit dan lanjutkan uji LIVE nyata / merge ke `main`.


## 27 Desember 2026 · Panjat Pinang 3D (`panjat-pinang`) — Fase 0 `v0.0.0-beta` (Fondasi Multi-Game & Skeleton)

- Branch baru: `feat/panjat-pinang-3d` (dicabang dari `refactor/kurangi-overcoding` pada `62f0a4a`).
- Selesai:
  - **Master Roadmap & SRS Khusus** (`docs/plans/plan_roadmap_panjat_pinang_3d_v0_ke_v1.md`, `docs/SRS-PANJAT-PINANG.md`, `docs/SRS.md`): mengunci *Scope Lock* `v1.0.0` anti-overcode (8 fase `v0.0.0-beta → v1.0.0`, pemetaan file eksak `< 1.000` baris).
  - **Kontrak & Skeleton Domain** (`packages/client/panjat-pinang.ts`, `games/panjat-pinang/{gifts.ts,preset.ts,play.ts}`): katalog lengkap 14 Gift V2 (6 Helper/Tiket + 8 Troll/Chaos), preset & `buildSessionConfig(4|30|60|120)` 4 Fase Makro, dan plugin `panjatPinang()`.
  - **Routing Overlay Multi-Game & Build Terpisah** (`games/registry.ts`, `apps/server/index.ts`, `scripts/build.mjs`, `apps/renderer-panjat/{index.ts,style.css}`, `apps/dashboard/games/registry-meta.ts`, `packaging/stage.ts`): `/game/panjat-pinang` menyajikan bundle terisolasi `dist/game-panjat-pinang.{html,js,css}` tanpa menyentuh `warung-bakso`.
- Bukti lokal Windows x64 Node 24 (`feat/panjat-pinang-3d`):
  - TDD RED → GREEN (`tests/panjat-e2e.test.ts`: 2/2 lulus)
  - `npm run check`: lulus (`0` error)
  - `npm run build`: lulus (`dashboard`, `game`, `game-panjat-pinang`)
  - `npm test`: **235/235** lulus (`0` gagal, termasuk `tests/packaging.test.ts`)
  - `npm run e2e`: lulus (zero regresi pada `warung-bakso`).
- Satu langkah berikutnya: kerjakan **Fase 1 (`v0.1.0-beta`)** — `games/panjat-pinang/queue.ts` (Antrian 1 koin Rose, VIP Salip 20 koin Parfum, fallback `NAIK`, dan *Anti-Collision Gift Buffer*) beserta `tests/panjat-queue.test.ts`.


## 27 Desember 2026 · Panjat Pinang 3D (`panjat-pinang`) — Core Domain Selesai (Fase 1 `v0.1.0-beta` → Fase 3 `v0.3.0-beta`)

- Branch: `feat/panjat-pinang-3d`
- Selesai:
  - **Fase 1 (`v0.1.0-beta` · `24ae9aa`)**: `games/panjat-pinang/queue.ts` & `tests/panjat-queue.test.ts` — `ClimberQueue` (Rose 1k reguler anti-dobel `+10%` kapur, Parfum 20k VIP salip ke `#1` + shield `3 dtk`, fallback `NAIK` + opsional `autoDemo`) dan `GiftBuffer` anti-collision (eksekusi berjeda `650ms` saat `CLIMBING`).
  - **Fase 2 (`v0.2.0-beta` · `349caf4`)**: `games/panjat-pinang/physics.ts`, `games/panjat-pinang/play.ts`, & `tests/panjat-physics.test.ts` — fisika tiang `15m`, 3 zona Kadar Oli `0–100%` (`-0.12/-0.25/-0.45 m/s`), efek 14 Gift Helper vs Troll + proteksi shield, *cliffhanger* 1 tangan (`3× NAIK` atau Helper untuk selamat `+1.2m`), 5 hadiah 17-an (`PRIZES_17AN`), Hall of Fame, serta 4-State Closing Machine (`CLIMBING` → `FAIL_SPLASH 4s` / `WIN_SUMMIT 5s` → `HANDOVER 2s` turun oli `40%` → `CLIMBING`).
  - **Fase 3 (`v0.3.0-beta`)**: `games/panjat-pinang/pacing.ts` & `tests/panjat-pacing.test.ts` — `resolvePacingPhase()` untuk 4 Fase Makro (`warmup` 15% `day`, `rivalry` 35% `sunset`, `chaos` 35% `night` `2×`, `final_push` 15% `night` `2×`), Wave Loop otomatis untuk live `>= 90m`, dan `configure()` live tanpa reset sesi.
- Bukti lokal Windows x64 Node 24 (`feat/panjat-pinang-3d`):
  - `npm run check`: lulus (`0` error)
  - `npm run build`: lulus (`dashboard`, `game`, `game-panjat-pinang`)
  - `npm test`: **244/244** lulus (`0` gagal, mencakup seluruh tes `warung-bakso`, `panjat-pinang`, dan `packaging`)
  - `npm run e2e`: lulus (zero regresi).
- Satu langkah berikutnya: kerjakan **Fase 4 (`v0.5.0-beta`)** — Renderer 3D Prosedural (`apps/renderer-panjat/{arena.ts,pole.ts,climber.ts,camera.ts}`) + verifikasi screenshot 1080p.


## 27 Desember 2026 · Panjat Pinang 3D (`panjat-pinang`) — Fase 4 `v0.5.0-beta` (Renderer 3D Prosedural) & Pemisahan Tes per-`gameId`

- Branch: `feat/panjat-pinang-3d`
- Selesai:
  - **Pemisahan Skrip Tes per-`gameId` (Opsi A)** (`scripts/test-game.mjs`, `package.json`): menambahkan `npm run test:panjat` (**15 tes, ~0,4 dtk**), `npm run test:core` (**48 tes, ~1,1 dtk**), dan `npm run test:warung` agar iterasi pengembangan tiap game super cepat tanpa terganggu tes game lain (sementara `npm test` tetap utuh untuk regresi penuh).
  - **Renderer 3D Prosedural Panjat Pinang (`apps/renderer-panjat/`)**:
    - `arena.ts` (201 baris): kolam lumpur + 2 cincin riak animasi BYUR!, gapura bambu merah-putih, 6 bendera berkibar, 6 penonton `InstancedMesh`, langit & pencahayaan 3 waktu hari (`day`/`sunset`/`night` + bintang).
    - `pole.ts` (124 baris): tiang pinang `15m`, cincin penanda `3/6/9/12m`, kilap & warna oli dinamis (`0–100%`), Roda Hadiah 17-an berputar dengan 5 hadiah fisik terpisah (`prize_bike..prize_trophy`) + getaran tiang.
    - `climber.ts` (219 baris): karakter pemanjat prosedural 8 warna kaos/ikat kepala, aura VIP emas, *shield* anti-oli, cincin merah *cliffhanger*, belepotan lumpur + 3 bintang pusing (`FAIL_SPLASH`), angkat piala & parasut merah-putih (`WIN_SUMMIT`), jalan masuk (`HANDOVER`).
    - `camera.ts` (92 baris): kamera vertikal 3-lapis mengikuti ketinggian `0–15m` (`z = 21.5`) + *auto-cut* (`WIN_SUMMIT`, `FAIL_SPLASH` shake, `kacamata` orbit 360°, `corgi` low-angle, `galaxy` tilt-up).
    - `index.ts`: terhubung WebSocket `/ws` & `display.ts` dengan `dispose()` bersih saat `pagehide`.
  - **Perbaikan `tests/panjat-e2e.test.ts`**: mengonsumsi seluruh response body `fetch()` agar koneksi HTTP/1.1 tidak menggantung saat menutup server pada bundle WebGL Three.js.
- Bukti lokal Windows x64 Node 24 (`feat/panjat-pinang-3d`):
  - `npm run check`: lulus (`0` error)
  - `npm run build`: lulus (`dashboard`, `game`, `game-panjat-pinang`)
  - `npm run test:panjat`: **15/15** lulus (`406ms`, mencakup `tests/panjat-renderer.test.ts`)
  - `npm run test:core`: **48/48** lulus (`1085ms`)
  - Verifikasi visual 1080p Playwright (0 error WebGL): arena siang + kolam lumpur + gapura + penonton (`day`), pemanjat *cliffhanger* sore + tiang oli gelap (`sunset`), dan puncak roda 5 hadiah + piala malam berbintang (`night`).
- Satu langkah berikutnya: kerjakan **Fase 5 (`v0.7.0-beta`)** — `effects.ts` (`ParticlePool <= 120`, Corgi 3D, `NameplateSprite` berkedip), `sfx.ts`, serta HUD 9:16 (`hud.ts`, `style.css`).


## 27 Desember 2026 · Panjat Pinang 3D (`panjat-pinang`) — Fase 5 `v0.7.0-beta` (Efek Pooled `<= 120`, Corgi 3D, Sprite Username, SFX & HUD 9:16)

- Branch: `feat/panjat-pinang-3d`
- Selesai:
  - `apps/renderer-panjat/effects.ts`: `createParticlePool` (`InstancedMesh` kapasitas tepat `120` sekali alokasi — zero `new THREE.Mesh()` di loop gift untuk lumpur BYUR!, oli, kapur, kembang api), `createCorgiActor` 3D (lari → bonk tiang → keluar arena), dan `createNameplateSprite` (`THREE.Sprite` berkedip 2-fase dengan reuse 2 canvas — zero leak 2–3 jam).
  - `apps/renderer-panjat/sfx.ts`: 9 pola SFX Web Audio prosedural (`climb`, `chalk`, `oil`, `fall_whistle`, `splash`, `fireworks`, `corgi_bonk`, `thunder`, `win`) dengan gain tenang `<= 0.16`, cooldown `200ms`, dan respek `previewMuted`.
  - `apps/renderer-panjat/hud.ts`, `style.css`, & `index.ts`: HUD 9:16 lengkap — bar 4 Fase Makro + timer, papan 14 Gift berbaris statis 2 kubu (6 Helper hijau/emas + 8 Troll merah/ungu dengan sorotan `.is-active`), meteran Kadar Oli `0–100%`, meteran ketinggian vertikal `0–15m` kanan, banner penutup (`NYEBUR!`/`JUARA PUNCAK!`/Cliffhanger), `#call` rotasi, dan widget Giliran/Antrian/Buffer/Hall of Fame.
- Bukti lokal Windows x64 Node 24 (`feat/panjat-pinang-3d`):
  - `npm run check`: lulus (`0` error)
  - `npm run build`: lulus (`dashboard`, `game`, `game-panjat-pinang`)
  - `npm run test:panjat`: **18/18** lulus (`432ms`, mencakup TDD `effects`, `sfx`, dan `hud`)
  - Verifikasi visual 1080p Playwright (0 error WebGL): Corgi 3D + 14 Gift + sorotan aktif, `FAIL_SPLASH` lumpur + 3 bintang pusing + Nameplate 3D, dan `WIN_SUMMIT` kembang api + roda hadiah `15.0m`.
- Satu langkah berikutnya: kerjakan **Fase 6 (`v0.9.0-rc`)** — `apps/dashboard/games/panjat-pinang/workspace.tsx` (zero-scroll 3-kolom, 1 kolom perintah, 14 Gift berurutan, pemilih durasi `4m/30m/60m/120m`), integrasi `apps/dashboard/games/registry.tsx`, uji E2E, dan rekaman evaluasi.


## 27 Desember 2026 · Panjat Pinang 3D (`panjat-pinang`) — Fase 6 `v0.9.0-rc` (Dashboard Workspace 3-Kolom Zero-Scroll & Video Demo Penuh)

- Branch: `feat/panjat-pinang-3d`
- Selesai:
  - `apps/dashboard/games/panjat-pinang/workspace.tsx` (241 baris): workspace khusus `PanjatPinangWorkspace` dengan 1 kolom perintah terpadu (`NAIK` / `LICIN` / `#1..#14` / nama / ID TikTok), strip tombol cepat (`⬆️ NAIK`, `🛢️ LICIN`, `🌹 Antre Rose`, `🧴 VIP Salip`, `🍩 Oli +30%`, `🐶 Corgi`, `🌌 Galaxy`), panel `GiftSequencePanel` 14 Gift berurutan `#01→#14` + Auto `1→14`, footer ringkas ketinggian/oli/fase/pemanjat/Hall of Fame, serta tab **Aturan Live** (`4m`/`30m`/`60m`/`120m` + `autoDemo` tanpa reset sesi).
  - `apps/dashboard/games/registry-meta.ts`, `registry.tsx`, `components/gift-sequence-panel.tsx`, `settings.tsx`, `simulator.ts`, & `index.tsx`: pemetaan `WorkspaceKind` (`warung-bakso` | `panjat-pinang` | `empty`), label dinamis `{catalog.length}` Gift, helper `simulateCustomGift`, serta isolasi kontrol khusus Warung Bakso dari tampilan Panjat Pinang.
  - `tests/panjat-e2e.test.ts`: menambahkan verifikasi `POST /api/live` (`durationMinutes: 4, autoDemo: true`), registry `🎋 panjat-pinang`, dan parser 1 kolom perintah (`#1`, `#6`, `#14`, `6267`, `NAIK`, `LICIN`).
- Bukti lokal Windows x64 Node 24 (`feat/panjat-pinang-3d`):
  - `npm run check`: lulus (`0` error)
  - `npm run build`: lulus (`dashboard`, `game`, `game-panjat-pinang`)
  - `npm run test:panjat`: **19/19** lulus (`404ms`)
  - `npm run test:core`: **48/48** lulus (`1176ms`)
  - `node --test tests/dashboard-multigame.test.ts`: **7/7** lulus (`325ms`, zero regresi Warung Bakso)
  - Verifikasi visual Playwright: Dashboard `1440×900` zero-scroll (`scrollHeight = 900`, `14` tombol gift, `0` error) dan video evaluasi 9:16 berdurasi `57,6 detik` (`27` event diterima, `0` error WebGL/console) yang menampilkan antrian `Rose` + VIP Salip `Parfum`, efek 14 Gift `.is-active`, `Corgi` 3D bonk tiang, `FAIL_SPLASH` + `GiftBuffer`, `HANDOVER`, transisi siang → senja (`Fase 2 · Perang Kubu`), hingga `WIN_SUMMIT` `15.0m` + Hall of Fame.
- Satu langkah berikutnya: kerjakan **Fase 7 (`v1.0.0` Release Lock & Full Regression)** — jalankan regresi penuh (`npm test`, `npm run e2e`, `check-ui-symmetry.mjs`), audit batas `< 1.000` baris & kebocoran memori, lalu kunci rilis `v1.0.0` Panjat Pinang 3D.


## 27 Desember 2026 · Panjat Pinang 3D (`panjat-pinang`) — Fase 7 `v1.0.0` (Release Lock & Regresi Penuh)

- Branch: `feat/panjat-pinang-3d`
- Selesai:
  - **Release Lock `v1.0.0`** seluruh cakupan [SRS-PANJAT-PINANG.md](SRS-PANJAT-PINANG.md) (Fase 0 `v0.0.0-beta` hingga Fase 7 `v1.0.0`) selesai terintegrasi dan terisolasi penuh dari `warung-bakso` tanpa menambah dependensi eksternal maupun aset `.glb` (100% Three.js prosedural + Web Audio prosedural + `ParticlePool <= 120` + 2-canvas reuse `NameplateSprite`).
  - Memperbarui [SRS-PANJAT-PINANG.md](SRS-PANJAT-PINANG.md) dengan status `v1.0.0` Release Lock & daftar UAT manual `PP-U01`–`PP-U06`, serta menandai seluruh checklist selesai pada [plan_roadmap_panjat_pinang_3d_v0_ke_v1.md](plans/plan_roadmap_panjat_pinang_3d_v0_ke_v1.md).
- Bukti regresi penuh lokal Windows x64 Node 24 (`feat/panjat-pinang-3d`):
  - `npm run check` (`tsc --noEmit`): **Lulus (`0` error)**
  - `npm run build`: **Lulus** (`dist/dashboard.*`, `dist/game.*`, `dist/game-panjat-pinang.*`)
  - `npm test`: **252/252 lulus (`0` gagal, `2,48 dtk`)** — mencakup seluruh tes `warung-bakso`, `panjat-pinang`, `core`, `dashboard-multigame`, dan `packaging`
  - `npm run e2e` (`node scripts/browser.mjs`): **Lulus** (zero regresi alur penuh `warung-bakso`)
  - `node scripts/check-ui-symmetry.mjs`: **Lulus** (`270px` & `1080px` idle/gift/serving/busy/paused + 13 gift)
  - `node scripts/check-sound.mjs`: **Lulus** (pause, resume, mute, silent preview & opt-in)
  - Audit Dashboard zero-scroll Panjat Pinang: **`1440×900`** (`scrollH=900`, `14` tombol gift, `0` error) & **`1366×768`** (`scrollH=768`, `14` tombol gift, `0` error)
  - Audit batas `1.000` baris kode: **0 berkas melampaui batas** (berkas terbesar seluruh repo `apps/dashboard/index.tsx` `574` baris; berkas terbesar Panjat Pinang `games/panjat-pinang/play.ts` `385` baris & `apps/renderer-panjat/effects.ts` `305` baris).
- Keterbatasan & satu langkah berikutnya:
  - Keterbatasan: uji LIVE nyata dengan TikFinity Desktop & TikTok LIVE Studio (OBS `1080×1920`) serta sesi ketahanan `60–120` menit belum dijalankan di perangkat produksi.
  - Langkah berikutnya: tinjau kandidat rilis pada branch `feat/panjat-pinang-3d` (jalankan `npm start -- panjat-pinang open`), jalankan daftar UAT manual `PP-U01`–`PP-U06` di [SRS-PANJAT-PINANG.md](SRS-PANJAT-PINANG.md), lalu lakukan merge ke `main` apabila dinyatakan lulus oleh pemilik.


## 27 Desember 2026 · Global 1 Perintah (Hot-Swap Game Switcher) & Buka-Tutup Tirai Panjat Pinang 3D

- Branch: `feat/panjat-pinang-3d`
- Selesai:
  - **Global 1 Perintah & Hot-Swap Game Switcher (`POST /api/game/switch`)**:
    - `apps/server/index.ts` (485 baris): mengubah state game aktif menjadi dinamis via `loadActiveGame()`, mendaftarkan seluruh aset bundle game terdaftar (`game.*`, `game-panjat-pinang.*`) pada `overlayPaths` tunnel HTTPS, serta menambahkan `POST /api/game/switch` (`{gameId, force?}`, khusus loopback + Bearer token, menolak tunnel `403`, menolak `409 busy` saat `running` tanpa `force: true`). Cukup jalankan **1 perintah global** (`npm start` / `npm run start:tunnel`) lalu pilih game bebas langsung dari sidebar Dashboard.
    - `apps/renderer/index.ts` & `apps/renderer-panjat/index.ts`: mendeteksi perubahan `snapshot.gameId` pada WebSocket `/ws` dan otomatis `window.location.reload()` sehingga **1 URL OBS/LIVE Studio permanen (`/game`)** langsung berganti game tanpa mengubah tautan.
    - `apps/dashboard/settings.tsx` & `apps/dashboard/index.tsx` (637 baris): klik game di sidebar Katalog Game langsung memanggil `switchGame()` (dengan banner konfirmasi aman bila sesi sedang `running`) serta me-reload pratinjau `/game?g=<gameId>`.
  - **Logika Buka-Tutup Tirai & Auto-Kill LIVE Studio pada Panjat Pinang 3D**:
    - `packages/client/panjat-pinang.ts`, `games/panjat-pinang/preset.ts`, `games/panjat-pinang/play.ts` (420 baris), & `games/registry.ts`: menambahkan `liveSession: {durationSec, elapsedSec, remainingSec, phase: 'open' | 'closing' | 'closed'}`, `totalWins`, `sessionDurationSec`, `autoKillLiveStudio`, serta `hostAction('close-soon')` (`Tutup 30d` via `POST /api/session/close`) yang otomatis terhubung ke Auto-Kill TikTok LIVE Studio (+5 dtk) di server.
    - `apps/renderer-panjat/closing.ts` (213 baris) & `style.css`: menambahkan **Buka Tirai Merah-Putih (1,2 dtk)** saat `ready → running`, lencana timer live & banner **30 detik terakhir** (`ARENA TUTUP DALAM XX DETIK!`), serta **Tirai Penutup Merah-Putih 17-an** (turun halus pada 10 detik terakhir → 100% `closed`) dengan **Plakat Rekap Hall of Fame**.
    - `apps/dashboard/index.tsx`: mengaktifkan kembali tombol **`Tutup 30d`** dan kartu `Durasi / Auto-tutup LIVE Studio (+5d) / Strip Koin Sesi` secara global untuk kedua game sambil mempertahankan zero-scroll pada `1440×900` & `1366×768`.
- Bukti verifikasi lokal Windows x64 Node 24 (`feat/panjat-pinang-3d`):
  - `npm run check` (`tsc --noEmit`): **Lulus (`0` error)**
  - `npm run build`: **Lulus**
  - `npm test`: **257/257 lulus (`0` gagal, `3,18 dtk`)** — mencakup `tests/game-switcher.test.ts` (2/2) & `tests/panjat-closing.test.ts` (3/3) + seluruh regresi `warung-bakso`, `panjat-pinang`, `core`, `packaging`
  - `npm run e2e` (`browser.mjs`) & `node scripts/check-ui-symmetry.mjs`: **Lulus** (zero regresi)
  - Audit visual Playwright: klik sidebar Dashboard `Warung Bakso → Panjat Pinang 3D` lulus zero-scroll pada `1440×900` & `1366×768` (`0` error), dan video demo 9:16 `48,2 dtk` (`0` error) membuktikan auto-reload `/game` dari Warung Bakso ke Panjat Pinang 3D, Buka Tirai, hitung mundur 30 detik, hingga Tirai Merah-Putih menutup penuh dengan Plakat Penutup.
  - Audit batas `< 1.000` baris: **0 pelanggaran** (terbesar `apps/dashboard/index.tsx` `637` baris).
- Satu langkah berikutnya: jalankan **1 perintah global** `npm start -- open` (atau `npm run start:tunnel`) untuk uji UAT manual pindah game & tirai tutup langsung di OBS/LIVE Studio, lalu putuskan waktu merge branch `feat/panjat-pinang-3d` ke `main`.


## 27 Desember 2026 · Warung Bakso Nusantara V4.1 — Rombak Logika Gift Menjadi Poin Akumulasi Energi (`S16`)

- Branch: `feat/warung-bakso-v41-poin-akumulasi` (dicabangkan dari `feat/panjat-pinang-3d`, fokus khusus **Game 1: Warung Bakso Nusantara**; `panjat-pinang` tidak disentuh).
- Selesai (5 Bagian Bertahap):
  - **Bagian 1 (`a8e000d`)**: `docs/SRS.md` (`S16`), `games/warung-bakso/hype-tank.ts` (235 baris), `packaging/stage.ts`, & `tests/hype-tank.test.ts` — mesin akumulasi energi V4.1 (`Like +25⚡` adaptif `50 → 1.000` + *Idle Decay* `-20%`/60 dtk, `Follow +40⚡`, `BAKSO +6⚡`, `Gift 1 koin = +15⚡`), tangga 5 level (`100/300/700/1.500/3.000⚡` + scaling Wave `+12%` maks `2×`), Zona Sniping `85%–99%`, `FINALE_LOCK 6 dtk`, *Zero Lost Coins* `overflowBank` (`160⚡/dtk`), dan Wave Rollover.
  - **Bagian 2 (`01d31e7`)**: `games/warung-bakso/gifts.ts` (`V4_COIN_TIERS` 4 Tier + `V4_SIGNATURE_BYPASS` 3 bypass: `🌶️ Cabai`, `🎥 Kacamata`, `🐶 Corgi`), `preset.ts` (`giftMode: 'v4-hype' | 'v3-legacy'`, bawaan `'v4-hype'`), `play.ts` (619 baris), `registry.ts`, `packages/client/index.ts`, & `apps/renderer/hud.ts` (Kudeta Takhta `👑 TAKHTA BARU!`, kredit `⚡ PENENTU LEDAKAN`, dan `scores` permanen lintas Wave).
  - **Bagian 3 (`278c908`)**: `apps/renderer/hype-hud.ts` (171 baris), `hud.ts`, `closing.ts`, `style.css`, & `tests/warung-v41-hud.test.ts` — HUD 9:16 2 baris ramping (*Tangki 5 Level + Wave + Cadangan Overflow + Zona Sniping* & *Strip Kontribusi*) menggantikan papan 13 gift padat pada mode V4.1, serta Plakat Tutup menyertakan Total Wave.
  - **Bagian 4 (`2cd6c4d`)**: `apps/dashboard/config.ts`, `settings.tsx` (sakelar live `V4.1 Akumulasi Energi` / `V3 Klasik 13 Gift`), & `apps/dashboard/games/warung-bakso/workspace.tsx` (tombol cepat 4 Tier Koin + status live Wave/Energi/Overflow/Like, tetap zero-scroll).
  - **Bagian 5**: Regresi penuh, audit batas `< 1.000` baris, audit zero-scroll `1440×900` & `1366×768`, serta video demo 9:16 V4.1 (`recordings/warung-bakso/v41-demo.mp4`, lokal saja).
- Bukti verifikasi lokal Windows x64 Node 24 (`feat/warung-bakso-v41-poin-akumulasi`):
  - `npm run check` (`tsc --noEmit`): **Lulus (`0` error)**
  - `npm run build`: **Lulus**
  - `npm test`: **262/262 lulus (`0` gagal, `3,23 dtk`)** — termasuk `tests/hype-tank.test.ts` (4/4), `tests/warung-v41-hud.test.ts` (1/1), serta zero regresi `panjat-pinang`, `game-switcher`, dan `packaging`
  - `npm run e2e` (`browser.mjs`) & `node scripts/check-ui-symmetry.mjs`: **Lulus**
  - Audit zero-scroll Dashboard Warung Bakso V4.1: **`1440×900`** (`900=900`, `0` error) & **`1366×768`** (`768=768`, `0` error)
  - Audit batas `< 1.000` baris: **0 pelanggaran** (terbesar `apps/dashboard/index.tsx` `637` baris; `games/warung-bakso/play.ts` `619` baris).
- Keterbatasan & satu langkah berikutnya:
  - Keterbatasan: uji LIVE nyata dengan TikFinity Desktop (koin asli berbagai gift non-katalog V3) belum dilakukan pada siaran publik; fitur V4.1 ini khusus **Warung Bakso Nusantara** saja.
  - Langkah berikutnya: uji lokal `npm start -- open` pada branch `feat/warung-bakso-v41-poin-akumulasi` untuk evaluasi langsung mekanik Tangki 5 Level + Wave Rollover, lalu lanjut ke Track 2 (Panjat Pinang 3D V2).


## 27 Desember 2026 · Panjat Pinang 3D (`v1.1.0`) — Rombak Animasi 3D Lucu, Gemas & Ekspresif (Fase A–E)

- Branch: `feat/panjat-pinang-3d` (digabungkan ke `feat/warung-bakso-v41-poin-akumulasi`)
- Selesai (Commit terpisah per fase):
  - **Fase A (`ea34b47`)**: `apps/renderer-panjat/spring.ts` (60 baris, *Hooke's Law Spring Damper* & *Volume-Preserving Squash & Stretch* $1/\sqrt{s_y}$) & rombak `apps/renderer-panjat/climber.ts` (494 baris) menjadi **Pemanjat Chibi Gemoy** dengan posisi peluk 3/4 menghadap kamera, **5 ekspresi wajah kartun** (kedip otomatis, semangat, panik `O_O` + keringat, pusing `X_X`, senang `^_^`), 2 pita ikat kepala berkibar (*secondary motion*), dan *victory wiggle* di puncak.
  - **Fase B (`3e249cd`)**: `apps/renderer-panjat/comedy-props.ts` (243 baris, 100% pre-allocated) — **Balok Es Kristal Biru** (`Es Krim`), **2 Kepulan Api/Asap Telinga + wajah merah** (`Cabai`), **Donat Glaze Pink Bermeises Raksasa** (`Donat`), **Kilat Zap Kuning** (`Petir`), **Pusaran Angin Topan** (`Topi`), serta **Bebek Karet Kuning 3D** di kolam lumpur yang terpental salto lucu saat `FAIL_SPLASH`!
  - **Fase C (`7e5985d`)**: `apps/renderer-panjat/arena.ts` (360 baris) — mengganti 6 tabung polos menjadi **6 Penonton Chibi Desa** (kepala, mata, pipi merona, tangan melambai bendera merah-putih mini & pom-pom, ketawa goyang saat `FAIL_SPLASH`, lompat heboh saat `WIN_SUMMIT`), 5 gelembung lumpur meletup, 4 awan siang, dan 4 lampion 17-an menyala hangat saat senja/malam.
  - **Fase D (`a10e9df`)**: `apps/renderer-panjat/effects.ts` (362 baris, **Chibi Corgi Gemoy** bermata berbinar, lidah pink goyang, telinga flop, *butt wiggle*, squash **BONK!**, `ParticlePool <= 120` tetap terjaga) & `apps/renderer-panjat/pole.ts` (228 baris, **5 Hadiah 17-an Ikonik**: Sepeda Merah, Kipas Angin berputar, TV Retro antena V, Kado Sultan pita emas, Piala Emas bertangkai dengan ayunan pendulum pegas).
  - **Fase E**: Regresi penuh `npm test`, audit batas `< 1.000` baris, serta video showcase 9:16 `v1.1.0` (`recordings/panjat-pinang/v11-gemas-demo.mp4`, lokal saja).
- Bukti verifikasi lokal Windows x64 Node 24 (`feat/panjat-pinang-3d`):
  - `npm run check` (`tsc --noEmit`) & `npm run build`: **Lulus (`0` error)**
  - `npm test`: **259/259 lulus (`0` gagal, `3,03 dtk`)** — mencakup seluruh tes `panjat-pinang` (`24/24` termasuk `spring.ts` & `comedy-props.ts`), `warung-bakso`, `core`, `game-switcher`, dan `packaging`
  - Audit batas `< 1.000` baris: **0 pelanggaran** (berkas terbesar Panjat Pinang `climber.ts` `494` baris)
  - Audit visual Playwright (`0` error WebGL/console): tangkapan `panjat_v11_chibi_comedy_1080.png` & video demo `35 dtk` membuktikan wajah Chibi ekspresif, properti komedi slapstick per gift, Chibi Corgi BONK!, Bebek Karet terpental, 6 Penonton Chibi bersorak/ketawa, dan 5 Hadiah 17-an berayun di puncak.
- Satu langkah berikutnya: kerjakan **Track 2 — Panjat Pinang 3D V2 (Poin Akumulasi Energi)** di atas animasi gemas `v1.1.0` ini.


## 27 Desember 2026 · Panjat Pinang 3D V2 (`v2.0.0`) — Poin Akumulasi Energi Kolektif di Atas Animasi Gemas `v1.1.0`

- Branch: `feat/warung-bakso-v41-poin-akumulasi` (sudah menggabungkan `feat/panjat-pinang-3d` `1466a43` termasuk seluruh animasi 3D Chibi Gemas `v1.1.0` pada commit `65933ce`, sehingga kedua game — **Warung Bakso Nusantara V4.1** dan **Panjat Pinang 3D V2 + Chibi 3D v1.1** — seragam dalam satu branch kerja).
- Selesai (5 Bagian Bertahap + Auto-SRS):
  - **Auto-SRS (`1c28816`)**: `docs/SRS-PANJAT-PINANG.md` diperbarui dengan spesifikasi **V2 Akumulasi Energi** (`Like +25⚡` adaptif `50 → 1.000` + *Idle Decay* `-20%`/60 dtk, `Follow +40⚡`, `NAIK +6⚡`, `LICIN +4⚡`, `Gift 1 koin = +15⚡`, 5 Level `100/300/700/1.500/3.000⚡` + scaling Wave `+12%` maks `2×`, Zona Sniping `85%–99%`, `FINALE_LOCK 6 dtk`, *Zero Lost Coins* `overflowBank` `160⚡/dtk` hanya saat `CLIMBING`, 4 Tier Koin, 3 Signature Bypass `donat`/`kacamata`/`corgi`, serta `giftMode: 'v2-hype' | 'v1-legacy'`).
  - **Bagian 1 (`79bcb6d`)**: `games/panjat-pinang/hype-tank.ts` (234 baris), `packaging/stage.ts`, & `tests/panjat-hype.test.ts` — core engine Tangki Energi V2 Panjat Pinang.
  - **Bagian 2 (`abbc6e9`)**: `games/panjat-pinang/gifts.ts` (`PANJAT_V2_TIERS`, `PANJAT_SIGNATURE_BYPASS`), `preset.ts` (`giftMode` bawaan `'v2-hype'`), `play.ts` (520 baris: `LIKE`/`FOLLOW`/`NAIK`/`LICIN`/`GIFT` → Tangki V2, tiket antrian `🌹 Rose` / `🧴 Parfum VIP #1`, 3 Signature Bypass, `Lv.5 Roket Puncak 2×` jaminan `WIN_SUMMIT` + `goldenRoundMs 15 dtk`, Kudeta Takhta `crownCoup`, dan **Hall of Fame permanen lintas Wave**), `games/registry.ts`, `packages/client/panjat-pinang.ts`, & `tests/panjat-physics.test.ts`.
  - **Bagian 3 (`a16839b`)**: `apps/renderer-panjat/hype-hud.ts` (168 baris), `hud.ts` (242 baris), `closing.ts` (216 baris), & `style.css` (100 baris) — HUD 9:16 2-Baris Ramping Panjat V2 menggantikan papan 14-chip padat di mode `v2-hype` (otomatis kembali ke 14-chip di `v1-legacy`), banner `⚡ PENENTU LEDAKAN` & `👑 TAKHTA BARU`, serta jumlah `Wave` pada Plakat Tutup Merah-Putih.
  - **Bagian 4 (`f9b80bc`)**: `apps/dashboard/games/panjat-pinang/workspace.tsx` (275 baris) — tombol cepat `+100 Like`, `+Follow`, 4 Tier Koin V2 (`Receh`/`Lompat`/`Chain`/`Sultan`), strip live `⚡ W{wave} · energy/target · +overflow · ❤️ Like` di footer, serta sakelar live **`V2 Akumulasi Energi (Bawaan)` ↔ `V1 Klasik (14 Gift)`** di tab *Aturan Live* tanpa reset sesi.
  - **Bagian 5**: Regresi penuh lintas game, audit zero-scroll `1440×900` & `1366×768`, audit batas `< 1.000` baris, serta video demo 9:16 Panjat Pinang V2 + Chibi 3D v1.1 (`recordings/panjat-pinang/v2-hype-demo.mp4`, lokal saja).
- Bukti verifikasi lokal Windows x64 Node 24 (`feat/warung-bakso-v41-poin-akumulasi`):
  - `npm run check` (`tsc --noEmit`) & `npm run build`: **Lulus (`0` error)**
  - `npm test`: **269/269 lulus (`0` gagal, `3,17 dtk`)** — mencakup `tests/panjat-hype.test.ts` (5/5), `tests/panjat-renderer.test.ts`, `tests/panjat-physics.test.ts`, `tests/panjat-closing.test.ts`, seluruh tes `warung-bakso` V4.1, `game-switcher`, `core`, dan `packaging`
  - `npm run e2e` (`browser.mjs`) & `node scripts/check-ui-symmetry.mjs`: **Lulus** (zero regresi)
  - Audit zero-scroll Dashboard Panjat Pinang V2: **`1440×900`** (`900=900`, `0` error) & **`1366×768`** (`768=768`, `0` error)
  - Audit visual video demo 9:16 (`panjat_pinang_v2_hype_demo.mp4`, `0` page error): memverifikasi HUD 2-Baris V2 + Chibi 3D `v1.1.0` secara bersamaan — Gotong Royong → Zona Sniping `89%` → `🌹 Rose` Last-Hit Lv.1 → `🍩 Donat` + `🐶 Chibi Corgi` Bypass → `💵 Money Gun 500k` Lv.5 Roket Puncak `WIN_SUMMIT` + `+overflowBank` → Wave 2 mengalirkan cadangan sambil menjaga Hall of Fame.
  - Audit batas `< 1.000` baris: **0 pelanggaran** (berkas terbesar pada Track 2: `games/panjat-pinang/play.ts` `520` baris).
- Keterbatasan & satu langkah berikutnya:
  - Keterbatasan: koneksi LIVE nyata TikFinity Desktop + kompatibilitas izin Administrator Windows untuk Auto-Kill TikTok LIVE Studio masih membutuhkan UAT manual di perangkat siaran pemilik.
  - Satu langkah berikutnya: jalankan `npm start -- open` (disarankan terminal Administrator bila mengaktifkan Auto-Kill LIVE Studio) untuk UAT manual kedua game (**Warung Bakso V4.1** & **Panjat Pinang 3D V2 + Chibi Gemas**) via 1 Dashboard & 1 URL `/game`, lalu gabungkan `feat/warung-bakso-v41-poin-akumulasi` ke `main` bila UAT dinyatakan lulus.


## 27 Desember 2026 · Panjat Pinang 3D V3 (`v3.0.0` · `TLG-002`) — Mesin Poin Universal Akumulatif & Batasan Antrian Total (Dual-Layer)

- Branch: `feat/warung-bakso-v41-poin-akumulasi` (menyelaraskan 100% implementasi Panjat Pinang 3D dengan `blueprint-panjat-pinang-v3-universal-akumulatif-antrian.md` di atas animasi Chibi Gemas `v1.1.0` & HUD V2).
- Selesai (5 Fase Bertahap dengan commit & push terpisah per fase):
  - **Fase 1 (`37e25b3`, `274d1f6`)**: Auto-SRS `docs/SRS-PANJAT-PINANG.md` (`v3.0.0`) + konfigurasi terpusat `games/panjat-pinang/config.ts` (`77` baris, `PANJAT_PINANG_V3_CONFIG`) terdaftar pada `packaging/stage.ts`.
  - **Fase 2 (`b60d2c4`)**: dukungan event `share` pada `packages/connectors/tikfinity/index.ts` (`124` baris) & rombak `games/panjat-pinang/queue.ts` (`335` baris) menjadi **Bounded Queue Maks 8 Slot** (`2 VIP #1–#2` + `6 Reguler #3–#8`) + **`Waiting Pool` maks 25** dengan prioritas `Tier 1 (1–9k) > Follow/Share (Fast-Track) > PINANG`, aturan anti-dobel jadi stamina/shield, serta **VIP Salip `#1`** yang hanya menggeser jalur gratis terbawah ke puncak Pool (*peserta berbayar koin tidak pernah tergusur*); teruji penuh di `tests/panjat-v3-queue.test.ts` & `tests/tikfinity.test.ts`.
  - **Fase 3 (`0d475ef`)**: `games/panjat-pinang/play.ts` (`648` baris), `gifts.ts` (`108` baris), `hype-tank.ts` (`260` baris), `physics.ts` (`142` baris), & `packages/client/panjat-pinang.ts` (`115` baris) — Corong Gratis V3 (`LIKE` Lap Kapur `-8% oli / +0,5m` non-antre, `PINANG +6⚡/+1🏆` daftar Reguler, `NAIK`/`LICIN +4⚡` duel real-time non-antre, `FOLLOW +40⚡/+2🏆` Ikat Kepala `+15%` stamina, `SHARE +30⚡/+2🏆` Shield `2 dtk`), Universal Gift Queue (`1–9k` Reguler, `≥10k` VIP `#1` Shield `4 dtk`), 3 Signature Bypass (`🌶️ Cabai`, `🍩 Donat`, `🐶 Corgi`), Tangga 5 Level V3 (`Lv.1 Kapur vs Keringat`, `Lv.2 Hujan Sabun 17-an`, `Lv.3 Ember Oli vs Pegas [Cliffhanger 2d]`, `Lv.4 Corgi 360°`, `Lv.5 Grand Finale 17-an 2×`), **Papan Top 3 Sultan Pinang (`sultanBoard`)**, **Anti-Macet *Fatigue Timer* (`60 dtk` / `120 dtk`)**, serta **Wave Rollover tanpa mereset Antrian `#1–#8`, posisi pemanjat aktif, Hall of Fame, maupun Sultan Pinang**.
  - **Fase 4 (`72917fe`)**: `apps/renderer-panjat/hype-hud.ts` (`168` baris), `hud.ts` (`253` baris, menampilkan `📋 Antrian X/8 · ⏳ ~X mnt (+N Pool)` & `👑 Sultan #1`), `camera.ts` (`103` baris, menambah `widePole` & `closeupHero`), `index.ts` (`215` baris), serta `apps/dashboard/games/panjat-pinang/workspace.tsx` (`275` baris, tombol cepat `💬 PINANG` & `↗️ Share`, footer `Antre X/8+P · 👑 Sultan`, dan sakelar live `V3 Universal Akumulatif ↔ V1 Klasik`).
  - **Fase 5**: Regresi penuh lintas game, audit zero-scroll `1440×900` & `1366×768`, audit batas `< 1.000` baris, serta video demo 9:16 Panjat Pinang V3 (`recordings/panjat-pinang/v3-demo.mp4`, lokal saja).
- Bukti verifikasi lokal Windows x64 Node 24 (`feat/warung-bakso-v41-poin-akumulasi`):
  - `npm run check` (`tsc --noEmit`) & `npm run build`: **Lulus (`0` error)**
  - `npm test`: **271/271 lulus (`0` gagal, `3,17 dtk`)** — mencakup `tests/panjat-v3-queue.test.ts` (2/2), `tests/panjat-hype.test.ts` (5/5), `tests/tikfinity.test.ts` (5/5 termasuk `SHARE`), seluruh tes `panjat-pinang` (`31/31`), `warung-bakso` V4.1, `game-switcher`, `core`, dan `packaging`
  - `npm run e2e` (`browser.mjs`) & `node scripts/check-ui-symmetry.mjs`: **Lulus** (zero regresi)
  - Audit zero-scroll Dashboard Panjat Pinang V3: **`1440×900`** (`900=900`, `0` error) & **`1366×768`** (`768=768`, `0` error)
  - Audit batas `< 1.000` baris: **0 pelanggaran** (berkas terbesar pada Panjat Pinang V3: `games/panjat-pinang/play.ts` `648` baris).
- Keterbatasan & satu langkah berikutnya:
  - Keterbatasan: uji LIVE nyata dengan TikFinity Desktop (`share` + koin nyata berbagai gift di luar katalog) & izin Administrator Windows untuk Auto-Kill LIVE Studio masih memerlukan UAT manual di perangkat siaran pemilik.
  - Satu langkah berikutnya: jalankan `npm start -- open` pada branch `feat/warung-bakso-v41-poin-akumulasi` untuk UAT langsung kedua game (**Warung Bakso V4.1** & **Panjat Pinang 3D V3**), lalu gabungkan ke `main` setelah UAT dinyatakan lulus.


## 27 Desember 2026 · `S17` — URL Dasbor Tetap (`http://127.0.0.1:3210/dashboard`), Persistent Local Token & Auto-Sync Loopback

- Branch: `antigravity` (dibangun di atas `main` `8c5f198` yang sudah memuat Warung Bakso V4.1, Panjat Pinang 3D V3 + Chibi `v1.1.0`, dan perintah terminal `buka`/`open`).
- Selesai:
  - **Auto-SRS (`5040fcb`)**: `docs/SRS.md` menambahkan `S17`.
  - **Backend & CLI (`c1269ae`)**:
    - `apps/server/operator-token.ts` (`26` baris, terdaftar di `packaging/stage.ts`): `loadOrCreateOperatorToken(dir, {rotate?})` menyimpan token 240-bit secara persisten di `%LOCALAPPDATA%\.liveplay\operator.token` (`0o600`, di luar repo Git) agar tidak berubah tiap restart.
    - `apps/server/index.ts` (`512` baris): menambahkan `autoLocalAuth?: boolean` (bawaan `false`), dekorator `rotateToken()`, dan endpoint `POST /api/auth/sync` dengan **5 guard keamanan ketat** (`autoLocalAuth === true`, `Host` loopback, tanpa `x-forwarded-proto` / anti-tunnel `403`, `Origin === 'http://' + host`, dan `Sec-Fetch-Site: same-origin`).
    - `apps/server/cli-args.ts` (`188` baris), `cli.ts` (`179` baris), & `terminal.ts` (`47` baris): mengaktifkan `autoLocalAuth: !cli.strictToken`, menambah flag `--strict-token` & `--rotate-token`, perintah terminal **`rotasi-token`**, serta menampilkan/membuka URL tetap **`http://127.0.0.1:3210/dashboard`**.
  - **Frontend Dashboard (`c1269ae`)**:
    - `apps/dashboard/access.ts` (`69` baris), `settings.tsx` (`348` baris), & `index.tsx` (`665` baris): menyimpan token di `localStorage` + `sessionStorage`, otomatis menyinkronkan token saat membuka bookmark polos `/dashboard` maupun saat tab lama menerima `401` setelah server restart/rotasi token — tanpa reload manual.
- Bukti verifikasi lokal Windows x64 Node 24 (`antigravity`):
  - `npm run check` (`tsc --noEmit`) & `npm run build`: **Lulus (`0` error)**
  - `npm test`: **274/274 lulus (`0` gagal, `3,25 dtk`)** — mencakup `tests/operator-token.test.ts` (2/2), `tests/dashboard-access.test.ts` (3/3), `tests/cli-args.test.ts` (6/6), `tests/terminal.test.ts` (2/2), `tests/packaging.test.ts` (2/2), dan seluruh regresi kedua game.
  - `npm run e2e` (`scripts/browser.mjs` mode ketat) & `node scripts/check-ui-symmetry.mjs`: **Lulus**
  - Uji Playwright nyata (`test-fixed-dashboard-autosync.mjs`): lulus 100% membuka bookmark polos `/dashboard` tanpa `#token` DAN memulihkan tab browser lama secara otomatis saat server di-restart pada port yang sama dengan token baru berbeda (`0` reload manual, `0` error).
  - Audit batas `< 1.000` baris: **0 pelanggaran** (terbesar `apps/dashboard/index.tsx` `665` baris).
- Satu langkah berikutnya: uji coba manual `npm start -- open` pada branch `antigravity` (bookmark `http://127.0.0.1:3210/dashboard` lalu coba restart server / ketik `rotasi-token`), kemudian merge fast-forward `antigravity` → `main` jika sudah sesuai.


## 27 Desember 2026 · Panjat Pinang 3D `v3.1.0` — Sistem Audio Multi-Bus: 17 SFX Komedi/Cuaca/Sorak, Ambience 17-an & Dual-Engine TTS Komentator

- Branch: `antigravity` (dibangun di atas `main` `3729fcb`).
- Selesai (5 Fase Bertahap dengan commit & push terpisah):
  - **Fase 1 (`48110e2`)**: Auto-SRS `docs/SRS-PANJAT-PINANG.md` (`v3.1.0`).
  - **Fase 3 (`0bf808c`)**:
    - `apps/renderer-panjat/sfx-synth.ts` (`264` baris) & `sfx.ts` (`135` baris): **17 SFX berlapis** memakai *shared pre-allocated White/Pink Noise Buffer*, Master `GainNode` → `DynamicsCompressorNode` (Limiter anti-*clipping*), **5 kanal cooldown independen** (`movement`, `comedy`, `weather`, `crowd`, `fanfare`), serta dukungan *real-time ducking* (`45%`) & `setVolume(0..100)` — mencakup rangkaian jatuh slapstick (`fall_whistle` → `splash` lumpur ber-noise + `duck_squeak` bebek karet → `crowd_laugh` ketawa warga desa), `crowd_cheer` sorak meriah + tepuk tangan + `fireworks` + `win` fanfare, `wind_gust` angin topan sweep, `thunder` petir + guntur bergema, `spicy_sizzle`, `ice_freeze`, `cliff_heartbeat`, `crown_coup`, dan `corgi_bonk`.
    - `apps/renderer-panjat/ambience.ts` (`108` baris): memanfaatkan ulang `/angin.mp3` & `/hujan.mp3` (48 kHz broadcast) dengan mode `auto`/`calm`/`storm`/`off`, ducking `35%`, respek `previewMuted`, dan tombol `#enable-sound`.
  - **Fase 4 (`82fb1c2`)**:
    - `games/panjat-pinang/phrases.ts` (`107` baris) & `apps/server/tts-panjat.ts` (`204` baris, terdaftar di `packaging/stage.ts`): Dual-Role TTS Komentator 17-an (**MC Ardi `id-ID-ArdiNeural`** + **Warga Desa Gadis `id-ID-GadisNeural`**), Priority Queue `P1/P2/P3`, cooldown anti-spam per kategori, LRU cache, normalisasi ejaan (`NAIK`/`LICIN`/`PINANG`/`VIP`), sanitasi username, dan fail-soft saat provider error.
    - `apps/renderer-panjat/tts.ts` (`250` baris), `index.ts` (`306` baris), & `style.css` (`103` baris): pemutar **Neural Edge MP3 48kHz** dengan `ownerDisplayId` anti-*comb-filtering* + fallback **Browser SpeechSynthesis**, antrean `<= 2`, subtitle `.pp-tts-caption`, tombol `#enable-sound`, dan *real-time ducking* ke Ambience (`35%`) & SFX (`45%`).
    - `games/panjat-pinang/preset.ts`, `play.ts` (`660` baris), `games/registry.ts`, `packages/client/panjat-pinang.ts`, `apps/server/index.ts` (`518` baris), & `apps/dashboard/games/panjat-pinang/workspace.tsx` (`353` baris): konfigurasi audio & TTS live (`tts`, `ttsEngine`, `sfxVolume`, `ambienceMode`, `ambienceVolume` via `POST /api/live` tanpa reset) + 6 tombol **Tes Bunyi** di Tab **Suasana** (tetap zero-scroll).
- Bukti verifikasi lokal Windows x64 Node 24 (`antigravity`):
  - `npm run check` (`tsc --noEmit`) & `npm run build`: **Lulus (`0` error)**
  - `npm test`: **279/279 lulus (`0` gagal, `3,47 dtk`)** — mencakup `tests/panjat-audio-tts.test.ts` (5/5), seluruh tes `panjat-pinang` (`36/36`), `warung-bakso` V4.1, `S17` auth, `core`, dan `packaging`.
  - `npm run e2e` (`scripts/browser.mjs`) & `node scripts/check-ui-symmetry.mjs`: **Lulus**
  - Audit zero-scroll Dasbor Panjat Pinang (Tab Utama & Tab Suasana): **`1440×900`** (`900=900`, `0` error) & **`1366×768`** (`768=768`, `0` error).
  - Uji Playwright Audio & TTS nyata (`verify-panjat-audio-tts.mjs`, `0` page error): memverifikasi klik Tes Bunyi, sintesis & pemutaran dual-role MC Ardi + Warga Gadis + subtitle `.pp-tts-caption` (`🎙️ Waduh licin banget tiangnya, haha!`).
  - Audit batas `< 1.000` baris: **0 pelanggaran** (berkas terbesar: `games/panjat-pinang/play.ts` `660` baris).
- Satu langkah berikutnya: uji coba manual `npm start -- open` di branch `antigravity` (masuk Tab **Suasana** pada Panjat Pinang 3D untuk mendengar langsung tombol Tes Bunyi & TTS Ardi/Gadis), lalu merge fast-forward `antigravity` → `main` jika sudah pas di telinga.


## 27 Desember 2026 · Pembersihan `dist/`, Versi Tunggal Dasbor + Per-Game & Workflow Build Folder Rilis (Non-ZIP)

- Branch: `main` (digabungkan langsung sesuai kebijakan risiko rendah-menengah kompatibel mundur).
- Selesai:
  - **Pembersihan aman `dist/`**: menghapus artefak `.zip` & folder portabel lama di `dist/`, menyisakan hanya 9 berkas bundle web inti (`dashboard.{html,js,css}`, `game.{html,js,css}`, `game-panjat-pinang.{html,js,css}`), serta menambah skrip pengaman `scripts/clean-dist.mjs` (`npm run clean:dist`).
  - **Sumber versi tunggal (Dasbor + tiap Game)**:
    - `games/registry.ts` (`132` baris): menambahkan `version` per game (`warung-bakso`: `4.1.0`, `panjat-pinang`: `3.1.0`) pada `RegisteredGame` & `listGames()`.
    - `apps/server/index.ts` (`530` baris): `POST /api/operator` kini mengirim `engineVersion` (dari `package.json`, `0.9.0-beta.7.5`), `gameVersion`, dan `version` pada setiap item `games`.
    - `apps/dashboard/config.ts`, `games/registry-meta.ts`, `index.tsx` (`667` baris), & `theme.css`: mengganti label statis `Beta 6` di header dengan `v<engineVersion>` dinamis dan menampilkan lencana versi per game (`v4.1.0`, `v3.1.0`) di header & sidebar Katalog Game.
  - **Builder folder rilis berversi + waktu (tanpa ZIP)**:
    - `packaging/release-meta.ts` (`148` baris) & `packaging/release-folder.mjs` (`215` baris) (`npm run build:release`): Gatekeeper TDD *fail-fast* (`npm run check` + `npm test`), `npm run build`, staging portabel (`pnpm` atau fallback otomatis `npm --omit=dev`), `RELEASE-MANIFEST.json` + `VERSI.txt`, portable smoke test, lalu menyalin folder siap pakai ke `releases/LivePlay-v<engine>__wb-v<wb>_pp-v<pp>__YYYYMMDD-HHmm/` (mendukung `--label=`, `--keep=N`, `--clean-dist`, `--out-dir=`).
    - `packaging/Start LivePlay.cmd`: default klik ganda langsung menjalankan `--open` (atau meneruskan argumen `%*`).
    - `.gitignore`: menambahkan `releases/`.
    - Workflow lokal `.agents/workflows/build-release-folder.md` (`/build-release-folder`).
- Bukti verifikasi lokal Windows x64 Node 24 (`main`):
  - `npm run clean:dist`, `npm run check`, `npm run build`: **Lulus (`0` error)**.
  - `npm test`: **285/285 lulus (`0` gagal)** termasuk `tests/release-folder.test.ts` (6/6) & `tests/registry.test.ts` (2/2).
  - `npm run e2e` & `node scripts/check-ui-symmetry.mjs`: **Lulus (`0` regresi)**.
  - `npm run build:release`: **Lulus end-to-end (21 dtk)** termasuk portable smoke test, menghasilkan folder siap jalan `releases/LivePlay-v0.9.0-beta.7.5__wb-v4.1.0_pp-v3.1.0__20261227-1240` tanpa `.zip`.
- Satu langkah berikutnya: jalankan `Start LivePlay.cmd` di dalam folder `releases/LivePlay-v0.9.0-beta.7.5__wb-v4.1.0_pp-v3.1.0__20261227-1240` untuk UAT langsung dari folder rilis, atau gunakan `/build-release-folder` (`npm run build:release -- --keep=3`) saat merilis versi baru.


## 27 Desember 2026 · `S18` — Tata Ulang Layout Label (Anti-Tertutup Header Poin) & Upgrade 13 Animasi Gift "Galaxy-Grade"

- Branch: `refactor/gift-13-layout-dan-animasi` (branch terisolasi Risiko Tinggi dari `main` `0e05710`).
- Selesai:
  - **Auto-SRS (`9059479`)**: `docs/SRS.md` menambahkan spesifikasi `S18`.
  - **Peta Zona Vertikal Ketat & Anti-Tumpuk (`apps/renderer/safe-zone.ts`, `style.css`, `hologram.ts`, `hud.ts`, `stage-life.ts`, `index.ts`)**:
    - `apps/renderer/safe-zone.ts` (`145` baris): `projectHologramAnchor()` (camera-locked unproject agar `hologramSky` selalu mendarat di Zona Emas `31.5%–40.5%` pada semua 13 sudut kamera), `projectSafeLabel()` (menahan `.label` & `.helper-tag` dari Header Poin, clamp tepi `16%–84%`, dan menyembunyikan label di belakang kamera `ndc.z > 1` saat orbit 360°), serta `resolveLabelStack()` (anti-tabrakan vertikal antar label berdekatan).
    - `apps/renderer/hologram.ts` (`279` baris): aksen warna & judul spesifik untuk seluruh 13 gift + sinkronisasi `step(time, view)` mengikuti kamera.
    - `apps/renderer/style.css` (`126` baris) & `hud.ts` (`513` baris): perampingan `.hype-hud`, banner aksi 1-baris kompak `.spotlight.is-gift-compact` / `.cook-pill` / `.chef-bubble`, hierarki `z-index` rapi, dan bingkai Viewfinder `.drone-rec-frame` di sudut aman bawah-kiri.
  - **Kamera & Upgrade Visual 13 Gift "Galaxy-Grade"** (`camera.ts` `275` baris, `gift-weather.ts` `369` baris, `gift-comedy.ts` `347` baris, `gifts3d.ts` `256` baris, `gift-premium.ts` `243` baris):
    - Kamera `chili` (*Hero Medium Close-Up*), `rose` (*Medium Romantic Sway*), `corgi` (*Smooth Track*), `moneygun` (*Low-Angle Sultan Hero Sway* unik dari `drone`), `lightning` (mendongak + *impact shake*), `giantbakso` (*impact shake* benturan), dan `galaxy` (*Nebula Cam*).
    - Properti 3D baru: awan badai & petir bercabang (`lightning`), salju 2-ukuran & es teras (`snow`), 8 lampion & 36 hati 3D asli (`nightparty`), corong topan tebal & 48 donat berglasir + debu (`tornado`), semburan 45 bola api koki + cincin panas (`chili`), target lantai + bakso `r=1.28` + *shockwave ring* (`giantbakso`), UFO neon + sinar traktor lebar + 8 properti (`antigrav`), Corgi `1.35×` + jejak debu lari (`corgi`), 55 kelopak mawar organik (`rose`), cincin energi + 24 *speed-lines* Turbo 2× (`coffee`), drone ber-strobo + Viewfinder `● REC 360°` (`drone`), 2 meriam koin/uang Sultan + mahkota besar (`moneygun`), dan cincin aurora kosmik (`galaxy`).
- Bukti verifikasi lokal Windows x64 Node 24 (`refactor/gift-13-layout-dan-animasi`):
  - `npm run check` (`tsc --noEmit`) & `npm run build`: **Lulus (`0` error)**.
  - `npm test`: **290/290 lulus (`0` gagal)** termasuk `tests/gift-safe-zone.test.ts` (5/5) & `tests/hud.test.ts`.
  - `npm run e2e` & `node scripts/check-ui-symmetry.mjs`: **Lulus (`0` regresi)**.
  - Audit DOM Zero-Overlap Playwright `9:16` (`verify-gift13-s18.mjs`): **`clashes=0`** di seluruh 17 titik uji (mode V4.1 Header Poin + seluruh 13 Gift berurutan), `0` page error, diverifikasi visual langsung via tangkapan layar ke-13 gift & rekaman video `gift13_tata_ulang_galaxy_grade.mp4`.
  - Audit batas `< 1.000` baris: **0 pelanggaran** (berkas terbesar pada cakupan ini: `apps/renderer/hud.ts` `513` baris).
- Satu langkah berikutnya: review video `gift13_tata_ulang_galaxy_grade.mp4` & tangkapan layar oleh pemilik, lalu gabungkan *fast-forward* `refactor/gift-13-layout-dan-animasi` → `main` setelah disetujui.


## 27 Desember 2026 · `S19` — 4 Perbaikan Berbasis Evaluasi LIVE Nyata (Parser Chat Pintar, TTS Tenang, Eval Gift Anonim & Launcher Admin)

- Branch: `feat/live-eval-chat-tts-admin` (dibuat langsung dari `origin/main` `fe58290`).
- Selesai:
  - **Auto-SRS (`63b9c7d`)**: `docs/SRS.md` menambahkan spesifikasi `S19`.
  - **1. Parser Chat Pintar (`games/warung-bakso/phrases.ts` `204` baris, `play.ts` `626` baris)**:
    - `normalizeChatText()` menormalkan font Unicode TikTok (`𝙗𝙖𝙠𝙨𝙤` → `bakso`).
    - `isBaksoOrder()` menerima pesanan berangka berapa pun (`bakso 2`, `bakso 5`, `bakso 10 bungkus`, `bakso 30 porsi`) sebagai 1 porsi adil, typo dekat (`bakdo`), serta varian singkat (`jumbo`, `mercon`, `pedas`).
    - `parseCleanCommand()`, `parseWeatherVote()`, & `parseEmote()` menerima kalimat/variasi alami (`aku mau bantu bersih bersih`, `berish`, `hujan hujaan hujan`, `hujab`, `enak banget`, `bintang 5`).
    - Pemain `active` yang mengetik `bakso` lagi memicu *micro-feedback* emote `'jump'` singkat sambil tetap mempertahankan anti-duplikasi kursi/skor (`'active'`).
  - **2. TTS Koki Lebih Tenang (`apps/server/tts.ts` `253` baris, `apps/renderer/hud.ts` `513` baris)**: jeda idle koki dinaikkan dari `14 dtk`/`18 dtk` menjadi **`42 detik`** dan jeda sajian ke **`6 detik`** agar suara suasana tidak terus-menerus terkena *ducking* dan hemat request Edge TTS.
  - **3. Evaluasi Gift Anonim & Terminal Bersih (`apps/server/chat-eval.ts` `152` baris, `apps/server/index.ts` `544` baris, `apps/server/monitor.ts` `139` baris)**:
    - `chatEval.recordGift()` mencatat metadata gift (`giftId`, `giftName`, `count`, `coins`) secara **100% anonim** ke `logs/chat-eval-<gameId>.jsonl` dan `insights().topGifts`.
    - Pada mode `TikFinity` LIVE, `monitor.ts` tidak lagi membanjiri terminal dengan baris `Like x15` per tap (tetap dirangkum di `[15 dtk]`), serta menampilkan nama gift anonim saat diterima.
  - **4. Launcher Administrator (`packaging/Start LivePlay (Admin).cmd`, `packaging/release-folder.mjs` `251` baris, `packaging/windows.mjs` `64` baris, `packaging/release-meta.ts` `173` baris)**: menyertakan launcher `Start LivePlay (Admin).cmd` (otomatis meminta izin UAC Administrator) di setiap folder rilis agar Auto-Kill TikTok LIVE Studio tinggal klik ganda.
- Bukti verifikasi lokal Windows x64 Node 24 (`feat/live-eval-chat-tts-admin`):
  - `npm run check` & `npm run build`: **Lulus (`0` error)**.
  - `npm test`: **295/295 lulus (`0` gagal)** termasuk `tests/live-eval-improvements.test.ts` (5/5).
  - `npm run e2e` & `node scripts/check-ui-symmetry.mjs`: **Lulus (`0` regresi)**.
  - Audit batas `< 1.000` baris: **0 pelanggaran** (terbesar: `games/warung-bakso/play.ts` `626` baris).
- **Lanjutan `S19.5` — End LIVE Resmi TikTok LIVE Studio via Stream Deck Socket.IO (`apps/server/live-studio-streamdeck.ts` `277` baris, `apps/server/live-studio.ts` `158` baris, `apps/server/index.ts` `550` baris, `packaging/stage.ts`, `scripts/live-studio-ctl.mjs` `22` baris)**:
  - Node 24 native `WebSocket` (0 dependensi baru) menghubungkan kanal `ws://127.0.0.1:<port>/socket.io/` (`streamdeck_ttls_v1`), deteksi port otomatis + fallback, guard ketat anti-toggle (`stream_status === 0` tidak pernah kirim `livestartend`), verifikasi offline (`stream_status === 0`) sebelum penutupan aplikasi sopan (`taskkill` tanpa `/F`, fallback `/T /F`), endpoint read-only `POST /api/live-studio/status` (loopback only), serta CLI `npm run live-studio:status` & `npm run live-studio:stop`.
  - Verifikasi otomatis: `npm run check`, `npm run build`, **`301/301` `npm test`** (termasuk `tests/live-studio-streamdeck.test.ts` 6/6 & `tests/packaging.test.ts`).
  - Verifikasi UAT 1 (*read-only*) pada PC Windows pemilik: `npm run live-studio:status` **BERHASIL** mendeteksi kanal Stream Deck aktif di **port `28189`** (`available: true, streamStatus: 0, label: "offline"`).
  - Verifikasi UAT 2 (*End LIVE Nyata* pada sesi live uji coba pemilik): `npm run live-studio:status` mendeteksi `streamStatus: 2 ("live")` pada port `28189`, lalu `npm run live-studio:stop` **LULUS 100%** (`ok: true, status: "stopped", method: "streamdeck+close", streamStatus: 0`) — siaran resmi berakhir offline di server TikTok dan aplikasi TikTok LIVE Studio tertutup bersih tanpa menggantung.
- **Lanjutan Panjat Pinang `v3.1.1` — Handover Instan Bot Demo & Perbaikan `PINANG`/`NAIK`/`LICIN` (`games/panjat-pinang/phrases.ts` `119` baris, `config.ts` `77` baris, `play.ts` `697` baris, `packages/client/panjat-pinang.ts` `130` baris, `apps/renderer-panjat/index.ts` `321` baris, `hud.ts` `259` baris)**:
  - Penonton nyata yang mengetik `PINANG` (atau `FOLLOW`/`SHARE`/Gift) langsung menggantikan bot demo (`demo-*` / `Warga17an-*`) di tiang tanpa menunggu 1–2 menit.
  - Dorongan `NAIK` dinaikkan dari `+0.22m` → **`+0.65m`** (menang melawan melorot oli `-0.25..-0.45 m/dtk`), `LICIN` `-0.45m` (`+5%` oli), ditambah `state.lastChatCue` (banner 2,2 dtk) + partikel kapur/oli + SFX instan (`climb`/`chalk`/`oil`, ambang `+0.08m`), serta `parsePanjatChatCommand()` mendukung font Unicode & variasi alami di mode V3 maupun V1.
  - Verifikasi penuh: `npm run check`, `npm run build`, **`305/305` `npm test`** (termasuk `tests/panjat-chat-bot.test.ts` 4/4), `npm run e2e`, dan `check-ui-symmetry.mjs` seluruhnya lulus (`0` error, `0` pelanggaran batas `< 1.000` baris).
- **Lanjutan Evaluasi Global Semua Game & Sinkronisasi Versi (`v0.9.0-beta.7.6` / Warung Bakso `v4.1.1` / Panjat Pinang `v3.1.1`)**:
  - `packages/game-sdk/index.ts` (`64` baris): mengekspor helper global `normalizeViewerText()` untuk pembersihan font Unicode TikTok (dipakai ulang oleh `games/warung-bakso/phrases.ts` & `games/panjat-pinang/phrases.ts` dan siap diwarisi otomatis seluruh game masa depan).
  - `apps/server/chat-eval.ts` (`226` baris), `apps/server/index.ts` (`559` baris), `apps/server/cli.ts` (`175` baris): merekam seluruh event interaksi sosial (`LIKE`, `FOLLOW`, `SHARE`, `JOIN`) selain `COMMENT` & `GIFT` secara **100% anonim** ke `logs/chat-eval-<gameId>.jsonl` lintas semua game (otomatis mengikuti `POST /api/game/switch`), serta memperbarui perintah terminal `eval` (`formatEvalSummary`) agar mencetak `gameId`, ringkasan chat, interaksi sosial, dan `Top gift`.
  - Sinkronisasi versi sumber tunggal: `package.json` → `0.9.0-beta.7.6`, `games/registry.ts` → `warung-bakso: 4.1.1`, `panjat-pinang: 3.1.1`.
  - Verifikasi penuh: `npm run check`, `npm run build`, **`308/308` `npm test`** (termasuk `tests/chat-eval.test.ts` 6/6 integrasi `panjat-pinang` & switch ke `warung-bakso`), `npm run e2e`, dan `check-ui-symmetry.mjs` seluruhnya lulus (`0` error, `0` pelanggaran `< 1.000` baris).
- **Lanjutan Perbaikan Koneksi TikFinity Multi-Game & Typo Panjat Pinang (`v0.9.0-beta.7.7` / Panjat Pinang `v3.1.2`)**:
  - **Akar masalah yang diselesaikan**: `CoreSettingsPanel`, `readConfig()`, dan `useOperator.apply()` sebelumnya menanamkan field khusus Warung Bakso (`limit`, `npc`, `queueS08`) saat menyimpan `POST /api/config`, sehingga `isPanjatPreset()` menolak perubahan sumber ke `TikFinity` (`HTTP 400`) dan WebSocket TikFinity (`ws://127.0.0.1:21213/`) tidak pernah dinyalakan di Panjat Pinang.
  - **Perubahan utama**:
    - `apps/dashboard/config.ts` (`117` baris), `apps/dashboard/settings.tsx` (`377` baris), `apps/dashboard/index.tsx` (`667` baris): menambahkan `readCoreConfig()` multi-game aware (menjaga skema `PanjatPreset` bersih tanpa `limit`/`npc`/`queueS08`), `key={activeServerGameId}` + sinkronisasi `draft` mode, dan badge status koneksi TikFinity langsung di panel Sumber.
    - `apps/server/index.ts` (`561` baris): menambahkan log diagnostik terminal saat `POST /api/config` ditolak serta info sumber + pengingat klik `Mulai` saat `POST /api/game/switch`.
    - `games/panjat-pinang/phrases.ts` (`121` baris): memperluas `parsePanjatChatCommand()` menangkap typo cepat penonton (`pinag`, `pinnag`, `pijang`, `nayk`, `licn`) tanpa *false-positive*.
    - `packages/client/index.ts` (`90` baris) & `packages/client/panjat-pinang.ts` (`136` baris): auto-reload halaman overlay `/game` otomatis saat `snapshot.gameId` berubah agar OBS / TikTok LIVE Studio langsung menampilkan game baru tanpa refresh manual.
    - Sinkronisasi versi: `package.json` → `0.9.0-beta.7.7`, `games/registry.ts` → `panjat-pinang: 3.1.2`.
  - **Bukti verifikasi terisolasi (`port: 0`, nol gangguan terhadap LIVE Warung Bakso port `3210`)**: `npm run check`, `npm run build`, **`311/311` `npm test`** (termasuk `tests/tikfinity.test.ts` 8/8 end-to-end Mock TikFinity WS → `panjat-pinang` & switch `warung-bakso` → `panjat-pinang`), `npm run e2e`, dan `check-ui-symmetry.mjs` seluruhnya lulus (`0` error, `0` pelanggaran `< 1.000` baris).
- **Lanjutan Port Dinamis Otomatis & Launcher Admin Aman (`apps/server/cli-args.ts`, `apps/server/cli.ts`, `packaging/Start LivePlay.cmd`, `packaging/Start LivePlay (Admin).cmd`)**:
  - Menambahkan `listenWithFallback()` (`3210 → 3211..3220`) saat port bawaan `3210` sedang terpakai (`EADDRINUSE`) dan `PORT` tidak diset eksplisit, sehingga klik ganda `Start LivePlay.cmd` / `Start LivePlay (Admin).cmd` langsung jalan berdampingan di port kosong berikutnya tanpa error bentrok port.
  - Memperkuat elevasi UAC `Start LivePlay (Admin).cmd` via `$env:LP_SELF` agar kebal tanda kurung/spasi pada path folder.
  - Bukti verifikasi: `npm run check`, **`312/312` `npm test`** (termasuk `tests/cli-args.test.ts` 7/7), serta uji nyata saat `127.0.0.1:3210` dipakai LIVE Warung Bakso (PID `14344`) otomatis menyala di `127.0.0.1:3211`.
- **Lanjutan Port TikFinity Dinamis (`v0.9.0-beta.7.8` — Multi-Instance & Multi-Game Ready)**:
  - `packages/connectors/tikfinity/index.ts` (`140` baris): menambahkan `getPort()` & `setPort(nextPort)` untuk *rebind* WebSocket lokal (`ws://127.0.0.1:<port>/`) secara dinamis tanpa restart.
  - `apps/server/cli-args.ts` (`245` baris), `apps/server/cli.ts` (`189` baris), `apps/server/monitor.ts` (`143` baris): mendukung `--tik-port=<1024..65535>` (alias `--tikfinity-port=`) & env `TIKFINITY_PORT`, serta menampilkan port aktif di terminal (`[TikFinity :<port>]`).
  - `apps/server/index.ts` (`593` baris): menyimpan & memuat `tikPort` per game di SQLite (`<gameId>/tikfinity-v1`, tanpa mengubah skema preset masing-masing game), mengekspor `tikPort` pada `POST /api/operator`, serta menerima/memvalidasi `tikPort` opsional (`1024..65535`) pada `POST /api/config`.
  - `apps/dashboard/config.ts` (`128` baris) & `apps/dashboard/settings.tsx` (`396` baris): menambahkan input **Port WebSocket TikFinity (`1024–65535`)** dan badge status koneksi beserta port aktif (`TikFinity :<port> Terhubung`) pada tab Sumber & Pengaturan Dasar.
  - **Bukti verifikasi terisolasi (`port: 0`, nol gangguan terhadap LIVE port `3210`)**: `npm run check`, `npm run build`, **`315/315` `npm test`** (termasuk `tests/tikfinity.test.ts` 10/10 & `tests/cli-args.test.ts` 8/8), `npm run e2e`, dan `check-ui-symmetry.mjs` seluruhnya lulus (`0` error, `0` pelanggaran `< 1.000` baris).
- **Evaluasi Akhir Sesi (Audit End-to-End Mock TikFinity WS → Server → Playwright `9:16` pada Kedua Game)**:
  - **Warung Bakso (`v4.1.1`)**: seluruh 22 skenario trigger dirancang (pesanan standar/angka/Unicode/`bakdo`/varian singkat, micro-feedback `active` `🦘`, 4 emote aktif `💃`/`🦘`/`👍`/`🌶️`, `keluar` exact saat `EATING`, `bersih` saat meja kotor, `malam` 3 voter unik mengubah langit DOM `#13203d`, `LIKE`/`FOLLOW`/`SHARE`/`GIFT`) lulus 100% (`0` page error, `32` baris `chat-eval-warung-bakso.jsonl`). Celah terpetakan di `docs/SRS.md`: `keluar` belum normalisasi Unicode/frasa, vote cuaca butuh 3 voter tanpa indikator progres HUD, dan komentar `siang`/`sore`/`angin`/`petir`/`es teh`/`mie ayam`/`JOIN` kosong (`other`).
  - **Panjat Pinang (`v3.1.2`)**: seluruh 15 skenario trigger dirancang (`pinag`/`𝙥𝙞𝙣𝙖𝙣𝙜`/`panjat bang` handover bot demo + `.pp-banner`, `naik`/`nayk`/`𝙣𝙖𝙞𝙠`/`dorong bang`/`gas` `+0.65m`, `licin`/`licn`/`siram oli` oli `+5%`, `LIKE`/`FOLLOW`/`SHARE`/`GIFT`) lulus 100% (`0` page error, `21` baris `chat-eval-panjat-pinang.jsonl`). Celah terpetakan di `docs/SRS-PANJAT-PINANG.md`: 10 kata umum (`keluar`, `turun`, `malam`, `hujan`, `pagi`, `joget`, `lompat`, `bersih`, `kapur`, `semangat`, plus `JOIN`) kosong (`other`).
- **Pelengkapan Seluruh Trigger Komentar & Validasi Ulang End-to-End (`v0.9.0-beta.7.9` · Warung Bakso `v4.2.0` · Panjat Pinang `v3.2.0`)**:
  - **Warung Bakso (`v4.2.0`)**: `parseLeaveCommand()` mendukung Unicode & frasa alami (`keluar`, `𝙠𝙚𝙡𝙪𝙖𝙧`, `keluar bang`, `selesai makan`, `cabut`), `parseWeatherVote()` mencakup 6 suasana (`pagi`/`siang`/`sore`/`angin`/`malam`/`hujan`/`petir`) + indikator progres `state.weatherVote` (`1/3..2/3`) di HUD `.spotlight`, serta `parseCrowdCheer()` memicu sorak ringan (`cheer` + `fever +1`, cooldown 5 dtk) untuk penonton non-aktif.
  - **Panjat Pinang (`v3.2.0`)**: menambahkan `kapur`/`bersih`/`lap` (`-4%` oli, cooldown 2 dtk), `keluar`/`turun` (khusus pemanjat aktif / anggota antrean sendiri + `queue.removeUser`), vote waktu & badai (`pagi`/`sore`/`malam`/`hujan`/`badai` + progres `1/3` + override 30 dtk ke `arena.setTimeOfDay` & audio badai), dan emote warga desa (`joget`/`lompat`/`semangat`/`mantap`/`wkwk` pada 6 Chibi 3D + ekspresi/bounce pemanjat + `.pp-banner`).
  - **Bukti verifikasi terukur**: `npm run check`, `npm run build`, **`318/318` `npm test`** (termasuk `tests/chat-triggers-complete.test.ts`), `npm run e2e`, `check-ui-symmetry.mjs`, dan **validasi ulang Mock TikFinity WS → Server → Playwright Chromium `9:16`** (11/11 skenario trigger baru `backendOk=true, domOk=true`, `0` page error, `0` pelanggaran batas `< 1.000` baris).
- **Skrip Audit Interaksi Mock TikFinity Permanen (`scripts/audit-interactions.mjs` `318` baris, `npm run audit:interactions`)**:
  - Disimpan permanen di repositori, didaftarkan di `package.json`, dan didokumentasikan di `AGENTS.md` agar validasi end-to-end seluruh trigger chat/sosial/gift + animasi DOM/3D + anonimitas `chat-eval-*.jsonl` pada `port: 0` tinggal dijalankan satu perintah (`npm run audit:interactions [warung-bakso|panjat-pinang] [--json]`).
  - Bukti verifikasi langsung: `npm run audit:interactions` → **`39/39` skenario lulus** (`24` Warung Bakso + `15` Panjat Pinang, `0` page error, `evalAnon=true`) dalam `19 dtk`.
- Satu langkah berikutnya: uji siaran LIVE menggunakan folder rilis terbaru `LivePlay-v0.9.0-beta.7.9__wb-v4.2.0_pp-v3.2.0__...` (telah mendukung port server dinamis `3210..3220`, port TikFinity dinamis, End LIVE resmi, evaluasi global, dan trigger komentar lengkap pada kedua game).

## 27 Desember 2026 · Analisis `P12` — Komentar pelanggan, keluar manual & adegan koki Warung Bakso

- Branch: `main` (`9395644` saat analisis). Arahan pemilik memperluas interaksi penonton yang duduk; belum ada perubahan runtime atau kontrak snapshot.
- Selesai: memeriksa `README.md`, PRD/SRS, STATUS terbaru, `play.ts`, preset, dashboard simulator, renderer, adaptor dan tes. Fakta: komentar tepat `keluar` sudah memicu `LEAVING` dari ID pelanggan yang sedang `EATING` (juga saat `queueS08` mati); tombol simulator `Keluar` sudah ada. Bawaan tetap auto 5 detik, sedangkan `queueS08` eksperimental memberi 15 detik dan satu teguran bersyarat pada detik ke-8. Komentar bebas belum muncul di atas nama; koki belum punya adegan mengantar pelanggan yang diam. Pengantar historis `SRS-ANTREAN.md` masih menyatakan fitur belum diimplementasikan, sedangkan Phase 10D dan kode menunjukkan sebagian sudah aktif secara opsional.
- Keputusan dan dampak: `PRD.md` menambah target usulan `P12`; [rencana bertahap](plans/warung-bakso-interaksi-pelanggan.md) memisahkan enam fase (kontrak, mesin keluar, balon komentar, teguran bertingkat, adegan koki, dashboard/UAT), mempertahankan mode lama sampai bukti lulus dan mengikat teks/aksi pada ID serta pesanan. Tidak ada klaim bahwa mode interaktif, balon atau adegan baru sudah tersedia. Pilihan tenggat dan gaya komedi masih kandidat yang harus ditetapkan pada Fase 0.
- Berkas utama: `docs/PRD.md`, `docs/plans/warung-bakso-interaksi-pelanggan.md`, `docs/STATUS.md`. Pemeriksaan lokal: `node --test tests/queue.test.ts tests/tikfinity.test.ts` **12/12 lulus**; tes itu membuktikan jalur S08 dan adaptor tiruan, bukan TikFinity LIVE nyata. `git diff --check` untuk perubahan dokumentasi lulus.
- Keterbatasan: belum ada U09 60 menit kandidat saat ini, uji balon 9:16, beban mode interaktif, atau UAT komentar `keluar` LIVE nyata. **Satu langkah berikutnya:** kunci matriks mode/waktu dan contoh visual Fase 0, lalu mulai Fase 1 dengan tes perilaku gagal lebih dulu; lulus bila mode lama tetap kompatibel dan satu pesanan hanya dapat melepas kursi serta menambah skor sekali.

## 27 Desember 2026 · Rencana `P13` — Teks dan ucapan koki Warung Bakso selebar toko

- Branch perencanaan: `main` (basis `7f0f696`); pengerjaan runtime diwajibkan pada branch sementara terpisah dari `origin/main` terbaru. Foto LIVE 591×1280 dipakai untuk evaluasi lokal dan tidak ditambahkan ke Git.
- Selesai: audit foto dan kode `apps/renderer/{style.css,hud.ts,hype-hud.ts,hologram.ts,board.ts,closing.ts,stage-life.ts,safe-zone.ts}`, serta jalur TTS. Banner Like pada foto tampak terlalu lebar dan sangat dekat dengan papan nama toko; header poin/papan V3 memakai `95%` lebar game, spotlight/koki `90%`, caption `4.3cqw`, CTA `4cqw`. Batas lebar saja tidak memperbaiki tabrakan vertikal atau subtitle yang terlalu panjang.
- Keputusan & dampak: `PRD.md` menambah target `P13`; [rencana rinci](plans/warung-bakso-teks-selebar-toko.md) menetapkan maksimum **lebar proyeksi kanopi toko dari kamera default + tepat `16px` CSS total (`8px` tiap sisi)**, dibatasi lagi oleh margin viewport `12px` per sisi. Semua teks game termasuk poin, banner, ucapan koki, label, peringkat, gift 3D dan penutup masuk matriks audit; UI bawaan TikTok tidak dapat diubah dari renderer. Naskah TTS aktif harus cocok dengan subtitle yang tampil. Belum ada CSS, frasa, kontrak runtime atau versi game yang berubah.
- Berkas utama: `docs/PRD.md`, `docs/plans/warung-bakso-teks-selebar-toko.md`, `docs/STATUS.md`. Pemeriksaan lokal: `node --test tests/hud.test.ts tests/warung-v41-hud.test.ts tests/gift-safe-zone.test.ts` **16/16 lulus** untuk baseline yang ada; pemeriksaan diff dokumentasi dijalankan sebelum commit. Hasil ini belum membuktikan ukuran banner pada foto LIVE.
- Keterbatasan: belum ada ukuran DOM/proyeksi kanopi terukur untuk setiap kamera, rekaman pembanding setelah perbaikan, atau UAT keterbacaan LIVE. **Satu langkah berikutnya:** mulai Fase A pada `feat/bakso-teks-selebar-toko`; lulus bila seluruh keadaan V4.1/V3 pada 270/591/1080 mempunyai angka lebar dan overlap, lalu implementasikan batas 16px pada Fase B dengan tes perilaku dahulu bila kontrak teks berubah.

## 27 Desember 2026 · P14 — Build dan verifikasi hanya di Windows lokal

- Branch kerja: `chore/windows-local-build` dari `origin/main` `5eae549`; terintegrasi fast-forward ke `main` pada `dedf957`, lalu branch sementara dan worktree-nya dibersihkan. Pekerjaan dan berkas pengguna pada worktree lain tidak disentuh.
- Selesai: workflow `.github/workflows/ci.yml` dihapus, pemeriksa lokal tidak lagi memanggil GitHub CLI, dan opsi launcher tanpa jeda menjadi `--no-pause`. Instruksi aktif di `AGENTS.md`, skill proyek, panduan Windows, fase 10/11, rencana yang masih berlaku, README dan PRD kini mengarah ke verifikasi Windows lokal. GitHub tetap menyimpan sumber dan riwayat commit. `packaging/release-folder.mjs` membangun `dist/` sebelum menjalankan suite yang menguji rute `/game`, sehingga checkout baru dapat membuat folder rilis.
- Alasan dan dampak: pemilik meminta seluruh build lokal. Urutan lama `test → build` gagal pada worktree baru karena aset `/game` belum ada (404); urutan baru `check → build → test → staging → portable smoke` lulus. Tidak ada perubahan pada runtime game, protokol, database atau versi aplikasi.
- Berkas utama: `.github/workflows/ci.yml` (dihapus), `packaging/release-folder.mjs`, `scripts/local-check.ts`, `Cek Lingkungan.cmd`, `tests/local.test.ts`, `AGENTS.md`, `docs/LOCAL.md`, `docs/WINDOWS.md` dan `docs/PRD.md`.
- Bukti Windows x64 lokal: tes terfokus `tests/local.test.ts` gagal sebelum perubahan dan lulus 3/3 sesudahnya; `pnpm check`, `pnpm build`, `pnpm test` 318/318, `pnpm run e2e`, dan `npm run build:release` termasuk portable smoke test lulus. Pada checkout `main` tanpa `dist/`, `npm run build:release` kembali lulus 318/318 dan menghasilkan folder tanpa ZIP dengan manifest `git.branch=main`, `git.commit=dedf957` sesuai commit saat build. Kegagalan awal suite penuh pada checkout tanpa `dist/` hilang setelah build.
- Keterbatasan: build lokal dan smoke test belum membuktikan audio OBS, TikFinity LIVE atau UAT perangkat pemilik. Buat folder rilis ulang setiap kali commit sumber berubah agar manifest mengacu pada commit yang dijalankan.
- Satu langkah berikutnya: jalankan `Start LivePlay.cmd` dari folder rilis yang manifestnya cocok dengan commit final, lalu UAT audio/gambar pada PC target. Lulus bila aplikasi berjalan, audio/gambar OBS diperiksa dan hasil UAT perangkat dicatat tanpa mengklaim LIVE dari simulator.

## 27 Desember 2026 · Integrasi `P13` / `S20` — teks Warung Bakso `v4.2.1`

- **Branch kerja:** `feat/bakso-teks-selebar-toko` (rebased di atas `origin/main` `1dff273`, integrasi fast-forward ke `main`). Foto referensi dan video evaluasi tidak masuk Git.
- **Selesai:** Fase A–D dan verifikasi lokal Fase E pada [plan](plans/warung-bakso-teks-selebar-toko.md). `apps/renderer/shop-text-bounds.ts` memproyeksikan tepi kanopi dari kamera default dan membatasi semua kotak global ke `Wkanopi + 16px`, maksimum `Wroot - 24px`; pada 591 px, kanopi ≈378 px dan batas ≈394 px. `style.css`, `camera.ts`, `hype-hud.ts`, `hud.ts`, `safe-zone.ts`, `hologram.ts`, `closing.ts` merapikan header, banner, CTA, chip V3, label, hologram, peringkat dan penutup. `games/warung-bakso/phrases.ts` dan `apps/server/tts.ts` menyatukan naskah sajian koki; tidak mengubah kontrak snapshot, core atau SDK. `scripts/record-eval.mjs` menerima `--mock-tikfinity --duration=30` untuk rekaman lokal melalui WebSocket tiruan.
- **Keputusan & dampak:** kamera default melihat ke `y=2.8` agar banner tidak menutup papan nama; hologram gift 50% viewport dipusatkan di 42% tinggi frame. Pada pratinjau ≤320 px, chip V3 mempertahankan 13 nama tetapi menyembunyikan baris aksi sekunder; V4 memadatkan label poin tanpa memotong angka. Versi dashboard `0.9.0-beta.7.10`, game Warung Bakso `4.2.1`, dan kontrak visual `S20` diperbarui. Panjat Pinang dan mode sumber bawaan tidak berubah.
- **Bukti Windows lokal:** `pnpm check`, `pnpm build`, `pnpm test` (**322/322**), `pnpm run e2e`, `node scripts/check-ui-symmetry.mjs` (V3 idle/gift/sajian/ramai/jeda, V4 Like & penutup pada **270/591/1080 px** dalam batas), serta `npm run audit:interactions warung-bakso` (**24/24**, `0` error halaman, eval anonim) lulus setelah rebase di atas `main`.
- **Keterbatasan:** pengujian otomatis tidak membawa audio OBS nyata dan bukan koneksi TikFinity/TikTok LIVE nyata. Keterbacaan di komposit UI TikTok, subtitle TTS bersama suara OBS, dan 13 chip V3 pada perangkat penonton masih perlu UAT. **Satu langkah berikutnya:** jalankan `Start LivePlay.cmd` dari folder rilis terbaru (`v0.9.0-beta.7.10` / `wb-v4.2.1`), lalu lakukan UAT gabungan `P14` + `P13` pada PC target (audio/gambar OBS, Like, gift, ucapan koki, 13 chip V3, penutup, chat dan tombol TikTok); lulus bila tidak ada kotak menutup papan toko/aksi/chat, angka lengkap dan subtitle cocok dengan suara.

## 27 Desember 2026 · Riset & Rencana Usulan V5 — Rumus Psikologi `S.A.N.J.U.N.G.`, Hiburan Acak & Database Komentar Warung Bakso

- **Branch perencanaan:** `main` (basis `102f6a8`); belum ada perubahan kode runtime, kontrak snapshot, atau versi game (`warung-bakso v4.2.1` tetap).
- **Selesai:** audit interaksi aktual (`games/warung-bakso/{phrases.ts,play.ts,hype-tank.ts}`, `apps/server/tts.ts`, `apps/renderer/hud.ts`, `packages/connectors/tikfinity/index.ts`), riset literatur psikologi live gifting (Social Exchange & Parasocial Interaction, Social Presence vs Information Overload, Self-Esteem Visibility, Cialdini, Random Reward Mechanisms, serta kebijakan TikTok LIVE 2025/2026), dan penyusunan [blueprint psikologi interaksi & database komentar](plans/warung-bakso-psikologi-interaksi-dan-database-komentar.md).
- **Keputusan & dampak:** merumuskan persamaan konversi hiburan → aksi `S.A.N.J.U.N.G.` dengan aturan rasio minimal **3:1** (hiburan/sanjungan : ajakan halus) dan rem penalti *information overload* $O_{\text{jenuh}}$; merancang 8 mekanik pembeda (6 *Drama Warung Acak*, 6 *Gelar Ego Sesi*, duet 2 suara *Koki Ardi + Warga Gadis*, sambutan `JOIN` ber-cooldown, *Micro-Commitment Ladder*, *Variable Delight* non-gambling, pengakuan *repeat liker/buyer*, serta *Adaptive Room Pacing*); serta merancang arsitektur database komentar 3-lapis (SQLite custom + seed 100+ kalimat terkurasi + generator kombinatorial 4-slot + *Weighted LRU* anti-basi) yang tetap patuh batas `S20` (`<= 78` karakter) dan batas `< 1.000` baris per berkas. Tidak mengubah perilaku runtime atau klaim kelulusan LIVE.
- **Berkas utama:** `docs/plans/warung-bakso-psikologi-interaksi-dan-database-komentar.md`, `docs/STATUS.md`.
- **Pemeriksaan:** verifikasi fakta terhadap kode `v4.2.1`, kelengkapan tautan/referensi, dan `git diff --check` sebelum commit & push (hanya perubahan dokumentasi).
- **Keterbatasan:** seluruh mekanik V5 dan database komentar masih berupa rancangan; belum ada implementasi kode, tes perilaku, atau pengukuran A/B LIVE nyata. **Satu langkah berikutnya:** kunci 3 keputusan Fase 0 bersama pemilik (preset gaya bahasa koki, aktivasi opsional event `JOIN`, dan interval *Drama Acak*), lalu mulai Fase 1 pada branch terpisah dari `origin/main` dengan TDD (`dialogue-seed.ts` & `dialogue-engine.ts`); lulus bila 50 pemanggilan beruntun mencapai `>= 90%` kalimat unik, panjang selalu `<= 78` karakter, filter kata terlarang lulus, dan seluruh 322 unit test lama tetap hijau.

## 27 Desember 2026 · Penguncian Fase 0 V5 & Rancangan Logika API Key Audio TTS Multi-Provider (Azure · Edge · Browser)

- **Branch perencanaan:** `main` (basis `f049b33`); belum ada perubahan kode runtime, kredensial, atau versi game.
- **Selesai:**
  - Mengunci dan menyimpan keputusan Fase 0 pemilik di [blueprint psikologi interaksi & database komentar](plans/warung-bakso-psikologi-interaksi-dan-database-komentar.md): gaya bahasa bawaan **`Heboh-Sultan`**, sambutan **`JOIN` opsional dapat dimodifikasi lewat Dashboard**, dan interval **Drama Warung Acak setiap `2 menit` (`120 detik`)**.
  - Menyusun [rancangan audio TTS multi-provider & API Key Azure](plans/rancangan-audio-tts-multi-provider-dan-apikey-azure.md) yang mencakup: penyimpanan API Key *write-only* terenkripsi AES-256-GCM lokal (loopback + token operator, tolak Cloudflare Tunnel, anti-SSRF, tidak pernah masuk Git/overlay/log), router 3-engine (`azure-tts` REST API Node 24 native `fetch` · `neural-edge` · `browser`) dengan *Circuit Breaker* auto-fallback, katalog suara dinamis (`id-ID` native + Multilingual Neural via `<lang xml:lang="id-ID">`), 6 *Voice Profile* + rotasi otomatis suara berbeda setiap sesi LIVE, serta L1+L2 Disk Cache + *Quota Guard*.
- **Berkas utama:** `docs/plans/warung-bakso-psikologi-interaksi-dan-database-komentar.md`, `docs/plans/rancangan-audio-tts-multi-provider-dan-apikey-azure.md`, `docs/STATUS.md`.
- **Pemeriksaan:** kesesuaian terhadap arsitektur `apps/server/tts*.ts`, `apps/server/cli.ts`, dan `games/warung-bakso/preset.ts`, serta `git diff --check` sebelum commit & push (hanya dokumentasi).
- **Keterbatasan:** masih tahap rancangan diskusi; belum ada implementasi endpoint API Key, enkripsi lokal, provider Azure, atau UI modal Dashboard. **Satu langkah berikutnya:** selesaikan konfirmasi 4 poin diskusi rancangan audio bersama pemilik (region vs custom endpoint, paket kuota F0/S0, rotasi suara otomatis vs manual, dan urutan pengerjaan Azure TTS vs Database Komentar V5), lalu mulai implementasi pada branch terpisah dari `origin/main` dengan TDD.

## 27 Desember 2026 · Plan Eksekusi `S21` — Setup Azure Multi-Provider TTS (`southeastasia`, F0 500rb) & Kontrak Multi-Kolom `ttsRoles`

- **Branch perencanaan:** `main` (basis `a6cfa6f`); belum ada perubahan kode runtime atau versi aplikasi.
- **Selesai:**
  - Mendokumentasikan kontrak multi-game **`S21`** (status *Rancangan · Belum Aktif*) di `docs/SRS.md`: setiap game di `games/registry.ts` mendeklarasikan `ttsRoles` sehingga Dashboard otomatis merender **2 kolom berdampingan** untuk game dengan 2 audio saling berinteraksi (`warung-bakso` & `panjat-pinang`) dan `1–3` kolom dinamis untuk `gameId` masa depan.
  - Menyusun plan implementasi TDD 6 fase pada [plan_setup_azure_tts_multi_provider.md](plans/plan_setup_azure_tts_multi_provider.md) dan menyelaraskan [rancangan-audio-tts-multi-provider-dan-apikey-azure.md](plans/rancangan-audio-tts-multi-provider-dan-apikey-azure.md) dengan parameter terkunci pemilik: region default **`southeastasia`**, *Quota Guard* Free F0 **`450.000 / 500.000` kar/bulan** (auto-fallback ke `neural-edge`), mode pilih **Manual + Acak** (termasuk `🎲 Acak Sekarang` & rotasi otomatis per sesi LIVE), serta penetapan **Database Komentar & `Heboh-Sultan` V5** sebagai milestone berikutnya sesudah `S21`.
- **Berkas utama:** `docs/plans/plan_setup_azure_tts_multi_provider.md`, `docs/plans/rancangan-audio-tts-multi-provider-dan-apikey-azure.md`, `docs/SRS.md`, `docs/STATUS.md`.
- **Pemeriksaan:** audit ukuran baris seluruh berkas target (`< 1.000` baris), kesesuaian kontrak `games/registry.ts` & `apps/server/tts*.ts`, dan `git diff --check` sebelum commit & push (hanya dokumentasi).
- **Keterbatasan:** belum ada implementasi kode, tes baru, atau verifikasi Azure nyata. **Satu langkah berikutnya:** buat branch `feat/azure-tts-multi-provider` dari `origin/main` terbaru dan eksekusi Fase 1–6 pada [plan S21](plans/plan_setup_azure_tts_multi_provider.md) secara TDD; **arahan pemilik: pertahankan branch kerja (jangan dihapus lokal maupun remote) untuk `S21` maupun plan-plan lainnya (termasuk V5 Database Komentar & `Heboh-Sultan`)** sampai UAT pemilik di Windows lokal selesai dan pemilik memberi persetujuan eksplisit. Lulus bila seluruh tes unit/integrasi mock Azure + fallback F0 + audit zero-scroll 2 kolom Dashboard lulus tanpa kebocoran API Key.

## 27 Desember 2026 · Kebijakan Global Git — Tanpa Auto-Merge ke `main` & Tanpa Hapus Branch Otomatis

- **Selesai:** memperbarui `AGENTS.md` dan `.agents/skills/git-workflow/SKILL.md` dengan aturan global baru atas arahan pemilik: **dilarang langsung merge branch fitur/sementara ke `main`** dan **dilarang menghapus branch sementara (lokal maupun `origin`) secara otomatis**, karena pemilik dapat sedang mengerjakan tugas/fitur lain pada branch berbeda berbasis `main`. Seluruh hasil kerja dan tes disimpan pada `origin/<nama-branch>`; merge ke `main` dan penghapusan branch hanya boleh dilakukan setelah stabil, diuji coba oleh pemilik (UAT), dan ada perintah eksplisit dari pemilik.
- **Berkas utama:** `AGENTS.md`, `.agents/skills/git-workflow/SKILL.md`, `docs/STATUS.md`.
- **Pemeriksaan:** `git diff --check` dan sinkronisasi antar panduan global & skill `git-workflow` (hanya pembaruan panduan, tanpa perubahan runtime).
- **Satu langkah berikutnya:** buat branch `feat/azure-tts-multi-provider` dari `origin/main` terbaru saat pemilik memberi aba-aba eksekusi `S21`, push seluruh progres ke `origin/feat/azure-tts-multi-provider`, dan tunggu UAT serta perintah eksplisit pemilik sebelum merge ke `main` atau menghapus branch.

## 27 Desember 2026 · Implementasi `S21` — Setup Azure AI Speech TTS Multi-Provider & Pemilih Multi-Kolom Dinamis (`feat/azure-tts-multi-provider`)

- **Branch kerja:** `feat/azure-tts-multi-provider` (dibuat langsung dari `origin/main` `db59baf`; **belum di-merge ke `main` dan tidak dihapus** sesuai kebijakan global pemilik menunggu UAT Windows & izin eksplisit).
- **Selesai:**
  - **Kontrak Multi-Game `ttsRoles` (`games/registry.ts` `188` baris):** deklarasi `GameTtsRoleSpec` (2 peran saling berinteraksi pada `warung-bakso` [`chef` + `customer`] & `panjat-pinang` [`chef`/MC + `customer`/Warga]), diteruskan di `listGames()`, serta perluasan `TtsEngine` (`'azure-tts' | 'neural-edge' | 'browser'`) pada preset, client, renderer, dan `.gitignore` (`cache/`, `settings.secrets.*`).
  - **Keamanan API Key & Klien Azure (`apps/server/tts-secrets.ts` `269` baris, `apps/server/tts-azure.ts` `278` baris):** penyimpanan *write-only* terenkripsi **AES-256-GCM** lokal (`settings.secrets.enc`, fallback ENV `AZURE_SPEECH_KEY`), region bawaan **`southeastasia`** (+ dukungan Custom Endpoint & anti-SSRF whitelist host Microsoft Azure), masking `••••••<last4>`, pembangun SSML `escapeXml` + otomatis `<lang xml:lang="id-ID">` untuk suara Multilingual, dan penyaring katalog suara `GET .../voices/list` (`native-id` + `multilingual-id`).
  - **Profil Suara Multi-Slot, L2 Cache, Quota Guard F0 & Circuit Breaker (`apps/server/tts-profiles.ts` `334` baris, `apps/server/tts-router.ts` `478` baris, `apps/server/tts-edge.ts` `158` baris):** isolasi `<gameId>/tts-voice-v1`, 5 profil cepat + mode **Manual** & **Acak** (kontras gender, anti-dobel antar kolom, rotasi otomatis saat `start` sesi baru), L1 RAM + L2 Disk Cache (`cache/tts/`, cap 150 MB), *Quota Guard* Free F0 **`450.000 / 500.000` kar/bulan**, dan *Circuit Breaker* auto-fallback ke `neural-edge` saat `401/403`, `429`, soft cap tercapai, atau 3× timeout.
  - **Endpoint Aman & Integrasi Server (`apps/server/audio-routes.ts` `246` baris, `apps/server/index.ts` `652` baris, `tts.ts`, `tts-panjat.ts`, `packaging/stage.ts`):** seluruh `/api/audio/*` wajib token operator + loopback lokal (menolak `x-forwarded-proto` / `cf-connecting-ip`), pratinjau MP3 1 peran maupun **Duet 2 arah** (`/api/audio/tts/preview`), rotasi suara sesi saat `POST /api/session/start`, dan fallback aman ke `neural-edge` saat key dihapus.
  - **UI Dashboard (`apps/dashboard/tts-setup-modal.tsx` `222` baris, `tts-voice-picker.tsx` `297` baris, `config.ts`, `settings.tsx`, `warung-bakso/workspace.tsx`, `panjat-pinang/workspace.tsx`, `index.tsx` `740` baris, `theme.css`):** Modal Setup API Key Azure (region default `southeastasia`, meter kuota F0, tombol Simpan & Tes Koneksi, Muat Suara, Hapus Key) dan **Studio Suara dinamis `N` kolom** (`2` kolom berdampingan otomatis untuk `warung-bakso` dan `panjat-pinang`) pada tab Suasana.
- **Bukti verifikasi di VM Linux (Node `v22.23.5`, pnpm `11.25.0`, `/usr/bin/google-chrome`):**
  - `pnpm check` (`tsc --noEmit`) & `pnpm build`: **Lulus (`0` error)**.
  - Suite tes `S21` & terkait (`tests/{registry,tts-secrets-azure,tts-router-profiles,audio-routes,server,server-tts,panjat-audio-tts,packaging}.test.ts`): **100% lulus** (`0` gagal).
  - `pnpm test` penuh: **327/329 pass, 0 fail** (2 subtest bawaan `tests/live-studio-streamdeck.test.ts` `cancelled` karena mismatch Node `22.23.5` di VM cloud vs syarat `node >= 24` Windows; tidak disentuh oleh `S21`).
  - Verifikasi Playwright Headless Chrome nyata: **Warung Bakso** (`1440×900` `scroll=900/900` & `1366×768` `scroll=768/768`, 2 kolom berdampingan, Modal Azure `southeastasia` / `450000`, simpan key ter-mask `••••••c7e1` tanpa plaintext di DOM, hapus key bersih) & **Panjat Pinang** (`Suara 1 · MC Panjat Pinang | Suara 2 · Warga Desa`) — **0 page error**.
  - Audit batas `< 1.000` baris: **0 pelanggaran** (berkas terbesar pada cakupan ini: `apps/dashboard/index.tsx` `740` baris).
- **Keterbatasan:** belum diuji di PC Windows Node 24 pemilik dan belum diuji dengan API Key Azure AI Speech nyata ke internet Microsoft. **Satu langkah berikutnya:** checkout `feat/azure-tts-multi-provider` di PC Windows lokal, jalankan `pnpm check && pnpm build && pnpm test`, masukkan API Key Azure asli Anda (`southeastasia`, F0) pada Modal Dashboard (`Tab Suasana → 🔑 Setup API Key Azure`), klik **Simpan & Tes Koneksi**, lalu uji **2 kolom Manual**, **`🎲 Acak`**, dan **`🔊 Tes Duet`** sebelum memberi perintah merge ke `main` (dan lanjut milestone berikutnya: Database Komentar & `Heboh-Sultan` V5).

## 27 Desember 2026 · Perbaikan Tombol Stop Urutan 13 Gift Warung Bakso (`fix/bakso-gift-seq-stop`)

- **Branch kerja:** `fix/bakso-gift-seq-stop` (dibuat langsung dari `origin/main` `db59baf`; **belum di-merge ke `main` dan tidak dihapus** menunggu validasi pemilik & izin eksplisit). Catatan pemilik: **`S21` audio Azure di branch `feat/azure-tts-multi-provider` sudah di-ACC pemilik** (tetap belum di-merge ke `main` sampai ada perintah eksplisit).
- **Akar masalah:**
  1. Saat **`⏹ Stop`** diklik selama `Auto 1→13`, `GiftSequencePanel` menghentikan pengiriman *gift baru* dari browser, tetapi antrean **`giftPending` & efek visual aktif di server** (`games/warung-bakso/play.ts`, termasuk `HypeBurst` V4.1) tetap berjalan berurutan selama puluhan detik sehingga terlihat tidak berhenti.
  2. `stopSequence()` belum mengosongkan `runnerRef.current` dan `progress.running` secara sinkron (rentan *race condition* bila `Stop` ditekan saat `await onSend` atau disusul `Play` cepat).
- **Perbaikan:**
  - `games/warung-bakso/play.ts`: menambah `hostAction('clear-gifts')` untuk langsung menghentikan `giftActive`, mengosongkan `giftPending`, membersihkan `giftCompact`/`giftReceipt`/`thanks` gift, dan menolkan efek visual gift (`rain`, `flower`, `coffee`, `party`, `turbo`, `cheer`) **tanpa** menghapus skor, pelanggan, meja, atau aktivitas koki.
  - `apps/server/index.ts`: mengizinkan `action: 'clear-gifts'` pada `POST /api/host` (tetap terlindungi token operator, loopback, dan deduplikasi `requestId`).
  - `apps/dashboard/components/gift-sequence-panel.tsx` & `apps/dashboard/games/warung-bakso/workspace.tsx`: `stopSequence()` langsung mereset UI secara sinkron, menjaga `runnerRef.current === runner` di `onProgress`, mengirim `clear-gifts` ke server, dan menampilkan tombol **`⏹ Stop Gift (N)`** selama antrean gift server masih aktif.
- **Bukti verifikasi di VM Linux (Node `v22.23.5`, pnpm `11.25.0`, `/usr/bin/google-chrome`):**
  - `node --test tests/gift-sequence-stop.test.ts tests/dashboard-multigame.test.ts`: **10/10 lulus** (TDD Red → Green).
  - `pnpm check` & `pnpm build`: **Lulus (`0` error)**.
  - Playwright Headless Chrome (`1440×900`): klik `▶ Auto 1→13` (interval `3 dtk`) → `⏹ Stop (1/13)` → antrean server bersih (`remainingStopBtns=0`), setelah tunggu `3,3 dtk` tetap `Dicoba: 1/13 ✓`, **`0` page error**.
- **Keterbatasan:** belum divalidasi langsung oleh pemilik di Windows Node 24. **Satu langkah berikutnya:** validasi tombol Stop pada `fix/bakso-gift-seq-stop` di PC Windows lokal (`git fetch origin`, `git checkout fix/bakso-gift-seq-stop`, `corepack pnpm build`, `corepack pnpm start -- open`); setelah terkonfirmasi, beri perintah eksplisit jika ingin menggabungkan `feat/azure-tts-multi-provider` dan `fix/bakso-gift-seq-stop` ke `main`.

## 27 Desember 2026 · Merge `feat/azure-tts-multi-provider` & `fix/bakso-gift-seq-stop` ke `main`

- **Selesai:** atas perintah eksplisit pemilik (`Siap gabungkan`), menggabungkan branch **`feat/azure-tts-multi-provider`** (`e1eb4fa`) dan **`fix/bakso-gift-seq-stop`** (`04dc9a0`) ke **`main`** dengan `--no-ff`. Konflik tunggal di `docs/STATUS.md` diselesaikan dengan mempertahankan kedua catatan.
- **Kebijakan branch:** kedua branch (`feat/azure-tts-multi-provider` dan `fix/bakso-gift-seq-stop`) **dipertahankan (tidak dihapus lokal maupun remote)** sesuai instruksi pemilik.
- **Verifikasi integrasi di `main`:** dijalankan pasca-merge (`pnpm check`, `pnpm build`, serta suite tes `S21`, `gift-sequence-stop`, `dashboard-multigame`, `server`, `server-tts`, `panjat-audio-tts`, dan `packaging`).
- **Satu langkah berikutnya:** pemilik dapat menarik `main` di PC Windows lokal (`git checkout main`, `git pull origin main`, `corepack pnpm build`, `corepack pnpm start -- open`). Milestone berikutnya saat siap: **Database Komentar & `Heboh-Sultan` V5** ([plan psikologi](plans/warung-bakso-psikologi-interaksi-dan-database-komentar.md)).

## 28 Desember 2026 · `P15` / `S22` — S.A.N.J.U.N.G. V5 Fase 1, bank dialog dan pemilih kalimat

- **Branch kerja:** `feat/warung-bakso-psikologi-v5-dialogue` dibuat dari `origin/main` `8958c0f`; commit dan SHA remote dicocokkan saat serah terima. Branch tetap tersedia untuk UAT pemilik; belum digabung ke `main`.
- **Selesai:** `games/warung-bakso/dialogue-seed.ts` menyediakan 150 kombinasi seed dari pembuka/penutup terkurasi pada 10 kategori serta fragmen 4 slot pada setiap kategori. `games/warung-bakso/dialogue-store.ts` menyiapkan dua tabel SQLite berindeks dan seed idempoten; pengaturan nonaktif dan kalimat custom bertahan setelah buka ulang. `games/warung-bakso/dialogue-engine.ts` memilih teks berdasarkan bobot, jeda ulang, memori sesi, sub-intent dan batas keamanan/panjang. `tests/dialogue-engine.test.ts` mencakup 5 perilaku baru, termasuk 50 ucapan per kategori ramai dengan ≥90% unik. Tes awal gagal saat empat slot belum ada di semua kategori, kemudian hijau setelah perbaikan.
- **Keputusan dan dampak:** modul Fase 1 sengaja belum dihubungkan ke `play.ts`/TTS/HUD; ucapan LIVE dan snapshot V4.2.1 tetap memakai jalur lama. Kontrak penyimpanan internal ditulis di `docs/SRS.md` (`S22`), tujuan produk di `docs/PRD.md` (`P15`), dan status Fase 1 di plan V5. Versi rilis tidak dinaikkan karena kontrak runtime/API belum berubah. Tidak ada data penonton atau media referensi yang masuk repo.
- **Tes Windows lokal Node 24.13.0:** `node --test tests/dialogue-engine.test.ts` **5/5 lulus**; `pnpm check` **lulus**; `pnpm build` **lulus**; `pnpm test` **337/337 lulus**; `pnpm run e2e` **lulus**; `node scripts/check-ui-symmetry.mjs` **lulus pada 270/591/1080 px**; `npm run audit:interactions warung-bakso` **24/24 lulus, 0 page error**. Pengujian ini memakai simulator/mock, tanpa koneksi TikFinity/TikTok LIVE nyata.
- **Keterbatasan:** bank dialog belum terdengar/terlihat di game, belum ada editor Dashboard, pengarah psikologi, event JOIN, drama acak, duet, atau pengukuran sesi LIVE. **Satu langkah berikutnya:** mulai Fase 2 pada branch baru dari `origin/main` terbaru setelah arah integrasi ditentukan pemilik; lulus bila simulasi 10 menit membuktikan batas ajakan gift 3:1, rem kejenuhan 90 detik, dan transisi `quiet`/`normal`/`hype` tanpa regresi perilaku lama. Merge/penghapusan branch menunggu UAT dan perintah eksplisit pemilik.

## 28 Desember 2026 · `P15` / `S23` — Lanjutan kode S.A.N.J.U.N.G. V5 Fase 2–6 pada branch dialog

- **Branch dan keputusan:** pemilik meminta melanjutkan pekerjaan pada `feat/warung-bakso-psikologi-v5-dialogue` dan merangkum tes pada akhir pekerjaan; branch tetap terpisah dari `main`. Kontrak snapshot v1 ditambah field opsional dan versi naik menjadi engine `0.9.0-beta.7.11`, Warung Bakso `5.0.0-beta.1`; mode V5 tetap `OFF` bawaan agar sesi lama kompatibel. Keputusan gaya bawaan `Heboh-Sultan`, JOIN opsional, dan drama tiap 120 detik dipertahankan.
- **Selesai pada kode:** `games/warung-bakso/{dialogue-seed,dialogue-engine,director,random-events,play,preset}.ts` menyediakan 255 kombinasi seed pada 17 kategori, pemilihan gaya, batas teks 78/55 karakter, rasio ajakan 3:1, rem kejenuhan 90 detik, JOIN TikFinity `member` ber-ID valid/cooldown 20 detik, enam drama 30 detik, efek gift bonus 30%, dan gelar sesi enam tingkat. `apps/renderer/{hud,index,random-events-visual}.ts` serta `apps/renderer/style.css` menampilkan dialog/drama dan aksen 3D ringan; `apps/server/{index,tts,chat-eval}.ts` menghubungkan bank SQLite, TTS dua peran berurutan, editor terautentikasi, serta metrik anonim per sesi. `apps/dashboard/games/warung-bakso/sanjung-panel.tsx` menyediakan sakelar, gaya, jeda drama, tambah/nonaktif/import/ekspor kalimat. `packages/connectors/tikfinity/index.ts` memetakan JOIN tanpa mengarang ID. `packaging/stage.ts` memuat sumber runtime baru.
- **Tes akhir Windows lokal Node 24:** `pnpm check` **lulus**; `pnpm test` **346/346 lulus** (termasuk `tests/sanjung-v5.test.ts` untuk 10 menit Director, 6 drama, JOIN, TTS duet, API, metrik, dan aksen 3D); `pnpm build` **lulus**; `pnpm run e2e` **lulus**; `node scripts/check-ui-symmetry.mjs` **lulus pada 270/591/1080 px**; `npm run audit:interactions warung-bakso` **24/24, 0 page error**. `pnpm record:eval warung-bakso --mock-tikfinity --sanjung-v5 --duration=30` membuat `recordings/warung-bakso/latest-sanjung-v5.webm`, diverifikasi `ffprobe` tepat **30.000 detik** dan frame teks V5 diperiksa; rekaman hanya video tanpa audio dan diabaikan Git.
- **Keterbatasan:** tes simetri otomatis kini mencakup dialog dan banner drama V5 pada 270/591/1080 px, tetapi video 30 detik belum memperlihatkan drama yang dijadwalkan pada 120 detik. Tidak ada uji audio TTS nyata di OBS, payload `member` dari akun LIVE asli, sesi 60 menit, atau data A/B nyata; target peningkatan KPI belum dinyatakan lulus. **Satu langkah berikutnya:** pemilik menguji branch ini di PC Windows dengan TikFinity/LIVE Studio dan TTS yang dipilih, khususnya JOIN, 6 drama, duet, editor, serta keterbacaan 270/591/1080; syarat lulus adalah tidak ada teks terpotong/duet tumpang tindih, seluruh interaksi valid mendapat reaksi, dan metrik 60 menit tersedia untuk perbandingan sebelum keputusan merge.

## 28 Desember 2026 · `P15` / `S23` — Audit selisih plan V5 dan serah terima agen berikutnya

- **Branch dan commit dasar:** audit dilakukan pada `feat/warung-bakso-psikologi-v5-dialogue`, kode terakhir `170899b6d1fa89b1e08a6c0144c6f45899d5fb3f` (fondasi sebelumnya `2669abb`). Branch dan `origin` cocok sebelum perubahan dokumentasi; tidak ada merge ke `main`.
- **Selesai pada serah terima ini:** [§8A plan S.A.N.J.U.N.G.](plans/warung-bakso-psikologi-interaksi-dan-database-komentar.md) memetakan pekerjaan tersisa R1–R4 beserta bukti kode, berkas, dependensi, tes, dan syarat lulus. Klaim Fase 1 yang menyebut “belum terhubung” diberi konteks historis agar tidak dibaca sebagai keadaan branch sekarang. Tidak ada perubahan perilaku/kontrak aplikasi pada audit dokumentasi ini.
- **Temuan dan dampak keputusan:** R1 ajakan gift berbasis momen serta pemisahan rasio gift/follow belum selesai; R2 enam drama baru mempunyai reaksi dasar dan kategori sanjungan gelar belum dipanggil; R3 kontrol cooldown JOIN, statistik bank, bukti duet bersuara dan audit Dashboard masih terbuka; R4 baseline serta UAT/A-B LIVE 60 menit belum ada. Karena itu status kode V5 opt-in tetap “implementasi parsial terhadap plan penuh”, bukan lulus 100%. Lanjutkan branch ini; keputusan pengaktifan LIVE dan merge tetap pada pemilik.
- **Pemeriksaan Windows lokal untuk perubahan dokumentasi:** `git diff --check` **lulus**; `pnpm check` **lulus**. Tes runtime 346/346, build, E2E, audit tampilan dan video pada entri sebelumnya adalah bukti commit kode `170899b`, bukan tes yang diulang untuk audit dokumen ini. **Keterbatasan:** tidak ada tes TikFinity/LIVE nyata atau video dengan audio pada serah terima ini.
- **Satu langkah berikutnya:** agen berikutnya mengerjakan **R1** di branch aktif dengan tes perilaku terlebih dahulu; syarat lulus: ajakan gift kontekstual terpisah dari ajakan follow/gratis, rasio 3:1 dihitung dari ucapan gift yang benar-benar tampil, rem 90 detik dan mode V5 OFF terbukti, lalu commit/push dan cocokkan SHA remote sebelum R2.

## 28 Desember 2026 · `P15` / `S23` — R1 CTA dan pacing selesai di branch V5

- **Perubahan:** `director.ts` menyimpan intent CTA `gift`/`follow`/`free`; hanya CTA gift dihitung pada rasio 3:1 dan rem overload. `dialogue-seed.ts` memberi intent pada bank `SOFT_CTA`, `dialogue-engine.ts` memilih intent yang diminta, dan `play.ts` memilih gift saat room hype/ego cukup lalu memakai follow/gratis ketika syarat gift belum terpenuhi. Mode V5 OFF tetap melewati jalur dialog lama.
- **Tes:** tes baru R1 membuktikan CTA non-gift tidak mengurangi kuota hiburan gift, CTA gift tertahan sebelum tiga hiburan, dan diterima setelah tiga hiburan. `node --test tests/sanjung-v5.test.ts --test-name-pattern='R1|S22 director'` lulus 10/10; `pnpm check`, `pnpm build`, dan `git diff --check` lulus.
- **Video validasi:** [latest-sanjung-v5.webm](/workspace/liveplay-engine/recordings/warung-bakso/latest-sanjung-v5.webm) berdurasi 90 detik menurut `ffprobe`, berisi video simulator 540×960 SANJUNG V5. Audio TTS tidak tersedia pada recorder ini. Video diperpanjang dari rekaman mock 45 detik; perilaku CTA R1 divalidasi melalui tes runtime karena pemicu CTA bawaan berada pada interval 180 detik.
- **Batasan:** full suite environment ini masih memiliki kegagalan tes aset server karena bundle `dist` tidak tersedia pada jalur test. Pengujian Windows, TikFinity nyata, OBS, dan UAT LIVE belum dilakukan.

## 28 Desember 2026 · `P15` / `S15` — HUD Warung Bakso menghindari dua banner saat penutupan

- **Branch:** `feat/warung-bakso-psikologi-v5-dialogue`; tidak mengubah branch atau game lain.
- **Temuan:** pada fase `liveSession.phase === 'closing'`, `closing-overlay` dan slot teks HUD (`.spotlight` / `.cook-pill` / `.chef-bubble`) sama-sama dapat tampil di area vertikal yang sama. HUD dialog/ucapan masih aktif selama sesi berjalan, sehingga terbentuk dua banner bertumpuk.
- **Perbaikan:** renderer Warung Bakso menonaktifkan semua teks slot HUD selama fase penutupan; overlay penutupan tetap menjadi satu banner visual dan alur audio penutup tidak diubah. Setelah fase bukan `closing`, render HUD normal kembali.
- **Tes:** `tests/hud.test.ts` menambahkan regresi dengan sesi closing dan dialog aktif; tes baru gagal sebelum perbaikan dan lulus setelahnya. `node --test tests/hud.test.ts` lulus 12/12.
- **Pemeriksaan/keterbatasan:** `pnpm check` wrapper berhenti sebelum TypeScript karena pnpm meminta konfirmasi penghapusan `node_modules` pada sesi tanpa TTY (`ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY`); pemeriksaan tipe setara dijalankan langsung lewat `node_modules/.bin/tsc.cmd --noEmit` dan **lulus**, demikian juga `node scripts/build.mjs`, tes HUD 12/12, dan `git diff --check`. Belum ada verifikasi browser/UAT LIVE. **Satu langkah berikutnya:** UAT pemilik di simulator/overlay Windows; lulus bila hanya satu banner terlihat selama fase penutupan dan HUD normal kembali setelah penutupan berakhir.

## 28 Desember 2026 · `P18` — Rencana backend siklus LIVE dan pergantian game Warung Bakso

- **Branch:** `feat/warung-bakso-psikologi-v5-dialogue`; perubahan dokumentasi saja, tidak mengubah runtime, Panjat Pinang, mapping gift, atau mengaktifkan loop.
- **Temuan audit:** `sessionDurationSec` mengatur timer game dan `autoKillLiveStudio` default `false`; bila preset efektif mengaktifkannya, `apps/server/index.ts` memanggil controller setelah game berstatus closed. `apps/server/live-studio.ts` dapat menutup Studio setelah End LIVE atau menjalankan `taskkill /T /F` bila kanal Stream Deck gagal. Gejala durasi 30 menit konsisten dengan kemungkinan konfigurasi 1800 detik + autoKill, tetapi penyebab sesi pemilik belum dibuktikan dari preset/log lokal.
- **Selesai:** `docs/plans/warung-bakso-live-cycle-dan-game-switch.md` menetapkan 7 fase: audit, end-stream-only, state machine, loop LIVE→jeda→LIVE, gift allowlist kosong, pergantian game saat offline, lalu ketahanan/simulator/UAT. Klarifikasi pemilik: game harus menyelesaikan closing/animasi/salam sebelum LIVE berakhir; setelah cooldown game di-reset dan dijalankan lebih dulu, tunnel yang sama dan URL `/game` yang sama diverifikasi, baru LIVE Studio memulai stream lagi. PRD menambah target `P18`. Nilai 30 menit atau 1 jam LIVE/5 menit jeda masih usulan untuk dikonfirmasi.
- **Keputusan keselamatan:** pisahkan end LIVE dari close-app, larang taskkill sebagai fallback end-only, fail-closed pada status unknown, jangan auto-start setelah server restart, default loop off, batasi siklus/runtime, dan jangan memetakan gift atau game sebelum katalog pemilik tersedia. Protokol Stream Deck sekarang bersifat lokal dan kompatibilitas start/end belum dianggap jaminan vendor; perlu Practice Mode/UAT.
- **Pemeriksaan:** audit kode `apps/server/live-studio.ts`, `live-studio-streamdeck.ts`, `apps/server/index.ts`, `apps/server/tunnel.ts`, endpoint sesi dan preset Warung Bakso; branch lokal cocok dengan origin sebelum edit. Dokumentasi diverifikasi terhadap implementasi; `git diff --check` lulus.
- **Keterbatasan:** sesi yang menutup aplikasi belum dikorelasikan dengan preset/log aktual. Tidak ada implementasi, perubahan SRS kontraktual, uji LIVE Studio, atau peta gift. **Satu langkah berikutnya:** jalankan Fase 0 read-only untuk mengonfirmasi preset efektif, jam/trigger, durasi LIVE (30 menit atau 1 jam), dan jeda; lulus bila penyebab diberi tingkat kepastian berdasarkan bukti dan kebijakan siklus disepakati sebelum perubahan runtime.
# 28 Desember 2026 · Panduan operasional start/stop TikTok LIVE Studio lewat terminal

- **Branch:** `feat/warung-bakso-psikologi-v5-dialogue`; perubahan dokumentasi, tanpa mengubah perilaku runtime.
- **Selesai:** menambahkan [panduan terminal LIVE Studio](LIVE_STUDIO_TERMINAL.md) dengan prasyarat Browser Source `/game`, urutan server/tunnel → pemeriksaan offline → satu perintah start → verifikasi status live, pemetaan status `0/1/2`, stop yang membiarkan Studio terbuka, troubleshooting, batas bukti status, dan peringatan token dashboard. README menautkan prosedur detail.
- **Keputusan/dampak:** membedakan status stream lokal Studio (`streamStatus: 2`) dari bukti bahwa penonton menerima audio/video; operator diminta memeriksa adegan/preview sebelum start. Quick Tunnel dapat berubah URL sehingga sumber browser wajib disesuaikan sebelum mengirim LIVE.
- **Pemeriksaan:** validasi contoh perintah terhadap `scripts/live-studio-ctl.mjs`, package scripts dan `apps/server/live-studio-streamdeck.ts`; `git diff --check` (dijalankan sebelum commit).
- **Keterbatasan:** tidak ada perubahan kode atau pengujian ulang siaran; dokumentasi merujuk perilaku CLI yang sudah ada. **Satu langkah berikutnya:** pemilik dapat mengikuti panduan saat UAT dan memastikan Browser Source serta preview TikTok Studio menampilkan/mengirim game dan audio yang benar sebelum penggunaan rutin.

## 28 Desember 2026 · `P18` — Pembaruan kesiapan plan siklus LIVE dan pergantian game

- **Branch:** `feat/warung-bakso-psikologi-v5-dialogue`; dokumentasi saja, tanpa mengubah kode runtime atau menyalakan/mematikan LIVE.
- **Selesai:** plan P18 kini membedakan bukti start LIVE tunggal S19.5 dari fitur yang belum tersedia. Tabel kesiapan mencatat start terminal berhasil dengan `streamStatus: 2`, endpoint game/tunnel HTTP 200, tetapi Fase 0 masih parsial, Fase 1 end-only belum aman, Fase 2–3 loop belum ada, Fase 4–5 gift/game switch rancangan, dan Fase 6 simulator/UAT belum lulus. Gate urutan Fase 0 → 1 → 2 → 3 dijelaskan; gift allowlist tetap kosong.
- **Keputusan/dampak:** `stop --no-close` belum boleh dipakai scheduler sebagai end-only fail-safe karena fallback stop saat Stream Deck gagal dapat menjalankan `taskkill`. Status `live` lokal membuktikan kanal Studio melaporkan live, bukan bukti independen penonton menerima video/audio. Penyebab penutupan sekitar 30 menit tetap belum terkonfirmasi sampai preset efektif/log sesi tersedia.
- **Berkas utama:** `docs/plans/warung-bakso-live-cycle-dan-game-switch.md`, `docs/STATUS.md`.
- **Pemeriksaan:** cek silang klaim terhadap `apps/server/live-studio.ts`, `apps/server/live-studio-streamdeck.ts`, `scripts/live-studio-ctl.mjs`, `docs/SRS.md`, dan bukti start/tunnel pada sesi lokal; `git diff --check`.
- **Keterbatasan:** tidak ada diagnosis baru atas log sesi lama, pengujian kode, Practice Mode, atau UAT penonton. **Satu langkah berikutnya:** selesaikan Fase 0 dengan preset efektif/log yang menjelaskan penutupan dan keputusan pemilik untuk durasi/jeda/batas siklus; lulus bila sebab atau status belum terkonfirmasi tercatat serta kebijakan loop disepakati sebelum implementasi scheduler.

## 28 Desember 2026 · `S19.6` / `P18` Fase 1 — End LIVE saja dan panel kontrol Warung

- **Branch:** `feat/warung-bakso-psikologi-v5-dialogue`; engine `0.9.0-beta.7.14`; Panjat Pinang tidak diubah.
- **Temuan Fase 0 pada run lokal:** sesi masuk closing `21:09:42`, jalur auto-kill aktif `21:10:14`, dan Studio offline/tertutup `21:10:22`. Ini mengonfirmasi flag efektif aktif dan mekanisme pada instance run tersebut, bukan rekonstruksi insiden lama pemilik atau pengukuran timer stream.
- **Perubahan backend:** `LiveStudioController.endStream()` hanya memanggil Stream Deck; jalur `end` tidak menjalankan runner, close-app, atau `taskkill`. End mengirim toggle maksimal satu kali hanya ketika status awal `live`; `offline` tidak toggle, `paused` menolak, status unknown/kanal hilang fail-closed. Ditambahkan API lokal terkonfirmasi `/api/live-studio/start` dan `/end`; start membutuhkan game berjalan. Auto-end Warung saat game mencapai `closed` menggunakan stream-only; legacy `/stop` tetap khusus close-app.
- **UI/UX Dashboard Warung:** badge status lokal diperbarui berkala; Mulai LIVE hanya saat offline + game berjalan; Akhiri LIVE saja saat live; dialog konfirmasi menjelaskan efek; paused/unknown tidak memberi tombol toggle; kartu selalu menunjukkan loop otomatis OFF. Setting lama diberi label baru dan tidak mengubah perilaku Panjat Pinang.
- **Berkas utama:** `apps/server/{live-studio,live-studio-streamdeck,index}.ts`, `apps/dashboard/{index.tsx,theme.css}`, `scripts/live-studio-ctl.mjs`, `tests/{live-studio-coins,live-studio-streamdeck}.test.ts`, `scripts/browser.mjs`, `docs/{SRS,STATUS,LIVE_STUDIO_TERMINAL}.md`, plan P18, `README.md`, `package.json`.
- **Tes:** TDD baru merah sebelum implementasi pada endStream, status paused dan endpoint. Setelahnya `node --test tests/live-studio-streamdeck.test.ts tests/live-studio-coins.test.ts` **17/17**; `node --test --test-reporter=dot tests/*.test.ts` lulus **380/380**; `node_modules\\.bin\\tsc.cmd --noEmit` lulus; `node scripts/build.mjs` lulus; `node scripts/browser.mjs` lulus termasuk UI status → start/end dengan mock dan Studio tidak ditutup; `node scripts/audit-interactions.mjs warung-bakso` **24/24**, 0 page error; `git diff --check` lulus. `pnpm run e2e` wrapper gagal sebelum jalan karena pnpm meminta sinkronisasi node_modules tanpa TTY; browser suite langsung lulus.
- **Keputusan/keterbatasan:** key lama `autoKillLiveStudio` dipertahankan kompatibel; untuk Warung kini berarti akhiri stream, bukan aplikasi. `stop` legacy masih berisiko menutup Studio bila kanal gagal dan dilarang untuk siklus end-only. LIVE Studio sekarang tertutup; pengujian ini memakai mock, belum UAT end-only perangkat. Instance terpisah port `3211` PID `23068` masih berjalan karena Windows mengembalikan `Access is denied` saat dihentikan dari sesi ini. Loop LIVE/jeda/LIVE, batas durasi, cooldown, gift mapping, dan game switch belum dibuat.
- **Satu langkah berikutnya:** pemilik membuka LIVE Studio untuk UAT Practice Mode: status offline → start → end-only, pastikan aplikasi tetap hidup. Setelah end-only perangkat lulus, sepakati durasi/jeda/batas loop sebelum Fase 2 state machine dan Fase 3 scheduler.

## 28 Desember 2026 · `P18` / `S19.5` — Primitive End LIVE saja dan panel kontrol Warung

- **Branch:** `feat/warung-bakso-psikologi-v5-dialogue`; engine dinaikkan ke `0.9.0-beta.7.14`. Panjat Pinang tidak diubah.
- **Temuan Fase 0:** pada instance lokal run ini, Warung mulai closing `21:09:42`, server memicu jalur auto-kill `21:10:14`, lalu LIVE Studio offline/tertutup `21:10:22`. Cabang kode hanya berjalan ketika flag efektif `autoKillLiveStudio` true; ini menjelaskan penutupan instance run ini, belum merekonstruksi insiden lama pemilik atau menetapkan durasi interval yang diinginkan.
- **Implementasi Fase 1:** `LiveStudioController.endStream()` memanggil kanal Stream Deck tanpa pemanggilan runner/close process. End hanya toggle dari `live`; `paused`, `unknown`, atau kanal hilang tidak mengirim toggle. Ditambahkan API lokal terkonfirmasi `/api/live-studio/start` dan `/end`, CLI `end` / `npm run live-studio:end`, dan auto-end Warung setelah game closed kini membiarkan Studio terbuka. Jalur legacy `stop` tetap berarti close-app dan tidak dipakai untuk Warung.
- **UI/UX:** kartu Dashboard Warung menampilkan status lokal, tombol Mulai LIVE hanya saat game running + stream offline, Akhiri LIVE saja hanya saat live, konfirmasi sebelum aksi, panduan khusus paused/unknown, serta label **Siklus otomatis: OFF**. Flag lama Warung diberi label baru “Akhiri LIVE saat sesi tutup (Studio tetap terbuka)”.
- **Tes:** TDD merah lebih dulu untuk end-only yang belum ada dan paused yang masih toggle; setelah implementasi `node --test tests/live-studio-streamdeck.test.ts tests/live-studio-coins.test.ts` lulus **16/16**. Tes mencakup API auth/tunnel/confirm, auto-end game-close tanpa `stop()`, dan kontrol tidak memanggil runner. `node_modules\\.bin\\tsc.cmd --noEmit` lulus; `node scripts/build.mjs` lulus; `node scripts/browser.mjs` lulus termasuk dashboard status → start/end terkonfirmasi → loop OFF → Studio tidak ditutup. `pnpm run e2e` wrapper gagal sebelum tes karena pnpm meminta sinkronisasi `node_modules` pada sesi no-TTY; browser suite yang sama dijalankan langsung dan lulus. `git diff --check`.
- **Keterbatasan:** TikTok LIVE Studio saat ini tertutup akibat jalur lama sebelum patch; uji perangkat terhadap primitive baru belum dilakukan. Instance terpisah yang sebelumnya mendengarkan port `3211` (PID `23068`) menolak dihentikan dari sesi ini (`Access is denied`). Tidak ada loop otomatis, timer stream, cooldown, gift trigger, atau game switch.
- **Satu langkah berikutnya:** tinjau diff dan jalankan pemeriksaan integrasi penuh; setelah commit/push, pemilik membuka kembali LIVE Studio dan menguji status offline → start → end-only dalam Practice Mode, memastikan aplikasi tetap hidup. Fase 2/3 tetap menunggu UAT end-only dan keputusan durasi/jeda/batas siklus.
