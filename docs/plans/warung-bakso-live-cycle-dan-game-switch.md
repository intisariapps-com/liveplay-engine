# Rencana Backend Siklus TikTok LIVE dan Pergantian Game — Warung Bakso

Status: **implementasi Fase 2–3 tersedia, jadwal tetap disarmed sampai operator meng-arm; UAT perangkat belum lulus**. Cakupan hanya Warung Bakso pada branch `feat/warung-bakso-psikologi-v5-dialogue`; Panjat Pinang tidak berubah dan gift mapping tidak diaktifkan. Jadwal mengutamakan slot jam mulai lokal, lalu memenuhi jeda offline minimum.

## Kesiapan saat ini dan bukti

| Bagian | Status | Bukti / sisa syarat |
|---|---|---|
| Start LIVE tunggal dari terminal | **Siap terbatas** | `node scripts/live-studio-ctl.mjs start --no-close` membaca `offline`, mengirim satu aksi, dan menunggu `streamStatus: 2`. Uji perangkat pada 28 Desember 2026 berhasil; status sesudahnya `live`. Tidak menguji pemulihan otomatis atau kualitas yang diterima penonton. |
| Game dan tunnel untuk satu start | **Endpoint terjangkau; source Studio belum terbukti independen** | `/game` lokal dan tunnel merespons HTTP 200. Operator tetap harus memastikan Browser Source Studio menunjuk URL `/game` yang sama dan preview menampilkan game benar. HTTP 200 bukan bukti preview/stream yang benar. |
| Fase 0: penyebab tutup di sekitar 30 menit | **Parsial; mekanisme teramati di instance lokal** | Log run ini menunjukkan sesi Warung masuk closing `21:09:42`, auto-end dipanggil `21:10:14`, lalu Studio ditutup `21:10:22`. Itu mengonfirmasi jalur `autoKillLiveStudio=true → stop()` pada instance run ini, bukan membuktikan nilai/durasi atau penyebab sesi lama pemilik. Durasi LIVE/jeda/retry/batas siklus belum disepakati. |
| Fase 1: End LIVE saja, Studio tetap terbuka | **Implementasi + tes lokal lulus; menunggu UAT perangkat** | Ada `endStream()` langsung ke Stream Deck tanpa runner proses, `/api/live-studio/end`, CLI `end`, dan panel manual status/start/end Warung. Status paused gagal-aman. Auto-end Warung setelah game closed diarahkan ke end-only. Perintah legacy `stop` masih terpisah untuk close-app dan bisa memakai `taskkill`; jangan pakai untuk auto-cycle. |
| Fase 2–3: state machine, slot waktu dan loop terbatas | **Implementasi + tes simulator lulus; UAT perangkat belum lulus** | State machine `scheduled → preparing_game → live → closing → ending → scheduled/completed`, popup 2–12 sesi, jam mulai lokal per sesi, durasi LIVE/jeda minimum, arm/stop operator, verifikasi Stream Deck dan URL tunnel yang sama. Plan default disarmed. Bila slot lewat, jeda kurang, status unknown, atau dependensi gagal, tidak ada auto-start ulang. |
| Fase 4–5: gift dan game switch | **Rancangan saja** | Allowlist gift harus tetap kosong; belum ada trigger stop atau pemetaan gift-ke-game. Registry target bukan izin untuk switch saat stream live/unknown. |
| Fase 6: simulator/UAT | **Belum lulus** | Belum ada audit siklus 3 putaran, Practice Mode, atau UAT pemilik. Koneksi LIVE nyata dan penerimaan stream penonton tidak disimpulkan dari tes simulator/status lokal. |

**Gate operasional:** primitive end-only tersedia, tetapi Fase 0 masih butuh jam ramai pilihan pemilik dan Fase 1 belum UAT perangkat. Kode scheduler dapat diuji via simulator/mock; jangan arm untuk LIVE publik sebelum Fase 1 UAT end-only serta simulator multi-siklus dan Practice Mode lulus. Gift/game-switch tetap nonaktif sampai allowlist/katalog dan gate keselamatan masing-masing disetujui.

## Tujuan

1. Operator memilih 2–12 jam mulai lokal prioritas, durasi LIVE tiap sesi dan jeda offline minimum. Contoh pemilik: sesi pertama LIVE 1 jam, jeda minimum 30 menit; sesi kedua LIVE 1 jam, jeda minimum 1 jam sebelum sesi selanjutnya. Jam populer akun diisi pemilik dari analitik; aplikasi tidak menebak.
2. Menjelang akhir durasi slot, game menampilkan closing, animasi, dan salam; setelah game closed, akhiri **siaran TikTok LIVE saja**. Jeda minimum dihitung setelah offline terverifikasi. Sebelum slot berikutnya reset → ready → start → verifikasi game running serta tunnel/URL `/game` yang sama, baru mulai LIVE lagi.
3. Loop hanya berjalan setelah operator meng-arm jadwal finite; stop tersedia dan default disarmed. Slot yang terlewat tidak memulai LIVE terlambat.
4. Siapkan backend untuk menghentikan LIVE karena gift terpilih dan, kelak, mengganti game dengan aman. Sampai peta gift tersedia, allowlist gift kosong dan tidak ada gift yang dapat memicu tindakan.

Durasi LIVE 30 menit atau 1 jam dan jeda 5 menit adalah nilai awal untuk didiskusikan/diatur, bukan asumsi permanen atau jaminan TikTok menerima sesi berulang. Timer stream dihitung dari status LIVE terverifikasi. Timer game dipakai untuk memulai closing sekitar 30 detik sebelum batas LIVE; durasi game tidak boleh menjadi sumber kebenaran durasi siaran.

## Temuan kode dan risiko yang diketahui

- `games/warung-bakso/preset.ts`: `sessionDurationSec` maksimal 43.200 detik; `autoKillLiveStudio` default `false`.
- `apps/server/index.ts`: untuk Warung Bakso, ketika state mencapai `closed` dan flag legacy `autoKillLiveStudio === true`, server menunggu grace period lalu memanggil operasi baru `endStream()`; proses Studio tidak disentuh. Perintah legacy stop/close-app tetap ada terpisah dan tidak dipakai oleh alur Warung ini. Panjat Pinang belum diubah.
- `apps/server/live-studio.ts`: legacy `stop()` masih dapat menutup proses setelah offline, dengan fallback `taskkill.exe /IM ... /T /F` saat kanal Stream Deck gagal. Primitive baru `endStream()` hanya mengakses Stream Deck dan tidak memanggil runner proses.
- Pada instance lokal yang dijalankan untuk validasi, sesi masuk closing `21:09:42`, jalur auto-kill legacy terpicu `21:10:14`, lalu LIVE Studio offline/tertutup `21:10:22`. Ini membuktikan mekanisme dan flag efektif pada run itu. Konfigurasi/preset serta log untuk insiden lama pemilik tetap perlu dicocokkan terpisah.
- Adaptor lokal Stream Deck yang ada menggunakan protokol/socket action `com.tiktok.livestudio.livestartend`; itu bukan kontrak API publik TikTok yang sudah dibuktikan stabil. Dokumentasi LIVE Manager TikTok menjelaskan penghentian lewat tombol **End Live** desktop, bukan API loop otomatis. Mulai ulang otomatis tetap berisiko kompatibilitas dan wajib UAT akun/perangkat pemilik. [Panduan LIVE Manager TikTok](https://seller-us.tiktok.com/university/essay?knowledge_id=1195537245292331)

## Kontrak keselamatan lintas fase

- Pisahkan perintah semantik `end-stream` dan `close-studio`; jangan biarkan fungsi “akhiri LIVE” punya fallback mematikan proses aplikasi.
- Status stream: `live | offline | starting | ending | unknown`. Tindakan toggle hanya boleh dikirim setelah status awal diketahui dan cocok; status `unknown`, timeout, disconnect, atau konflik membatalkan tindakan otomatis.
- Semua command memiliki `operationId`/`cycleId`, idempotensi, timeout, hasil `verified | unverified | failed`, dan audit lokal tanpa token/kredensial atau identitas penonton.
- Hanya satu operasi kontrol aktif. `stop-loop`, reset, pergantian sesi, server shutdown, dan kehilangan koneksi membatalkan timer tertunda. Timer memakai jam monotonic untuk durasi proses; wall clock hanya untuk catatan.
- Tidak ada auto-start setelah proses/server restart sampai operator meng-arm loop lagi. Tidak ada recovery yang menekan toggle buta.
- Tunnel yang sudah aktif tidak dihentikan/dibuat ulang pada end LIVE, cooldown, reset/start game, maupun pergantian game. Satu handle tunnel dan URL publik `/game` dipertahankan; sebelum stream start ulang, probe harus membuktikan URL sama masih melayani game yang berstatus running. Jika tunnel putus/URL berubah, jangan mulai stream dan masuk `fault` agar operator dapat memperbaiki tautan pada Studio.
- Backend loop default OFF. Batas total runtime/jumlah siklus dan manual stop ditentukan sebelum aktivasi; jangan mengklaim siaran tak terbatas aman.
- Tindakan hanya lokal Windows; endpoint control tetap loopback/operator-authenticated dan ditolak lewat tunnel publik. Jangan menambah perintah shell bebas, menyimpan cookie/session TikTok, atau memasukkan rahasia ke log.

## Fase berurutan

### Fase 0 — Konfirmasi gejala, konfigurasi, dan batas kontrol

**Status kini: parsial, belum lulus.** Satu run lokal kini membuktikan jalur penutupan lama: sesi masuk fase closing pada 21:09:42, log server memulai penghentian LIVE Studio pada 21:10:14, dan pada 21:10:22 status offline serta aplikasi ditutup. Ini membuktikan mekanisme pada instance run ini. Belum cukup untuk menyimpulkan nilai preset atau sebab insiden pemilik yang lebih lama.

**Cakupan:** audit read-only pada preset efektif yang benar-benar dipakai, log waktu penutupan, nilai runtime `autoKillLiveStudio`, `sessionDurationSec`, status Stream Deck, proses TikTok LIVE Studio, dan waktu transisi sesi/stream. Jangan menampilkan/menyalin token, cookie, atau data penonton. Konfirmasi interval LIVE/istirahat yang diinginkan; nilai usulan 30/5 menit belum disahkan. Tetapkan juga batas siklus/total jam, retry, dan kondisi manual stop.

**Keputusan:** “LIVE berhenti” tidak sama dengan “sesi game closed” dan tidak sama dengan “aplikasi Studio ditutup”. Fase berikut menggunakan status streaming aktual sebagai sumber kebenaran.

**Bukti yang sudah ada:** pada instance yang dijalankan melalui `npm.cmd run start:live`, timer game mencapai closing dan server menjalankan jalur `autoKillLiveStudio`; syarat cabang membuktikan flag efektif `true`. Implementasi baru mengubah tindakan Warung menjadi End LIVE saja, sedangkan penyebab/log insiden lama pemilik belum dikorelasikan. Durasi persis konfigurasi efektif masih harus dibaca dari preset/status lokal tanpa menyalin token atau data penonton.

**Lulus:** (a) rekonstruksi sesi menerangkan apakah timer game/autoKill/aksi manual menjadi pemicu, atau secara eksplisit menandai penyebab belum terkonfirmasi jika log/preset efektif tidak tersedia; (b) pemilik menetapkan durasi LIVE dan offline, kebijakan retry, batas maksimum, dan respons unknown/manual stop. Fase 1 boleh dipersiapkan setelah (a); implementasi scheduler menunggu seluruh butir lulus.

### Fase 1 — Backend `end LIVE only` dan larangan kill fallback

**Status kini: implementasi dan pemeriksaan lokal lulus; UAT perangkat masih wajib.** `endStream()` tidak memanggil close process; API/CLI `end` tersedia; end toggle dibatasi pada status `live`, dan paused tidak ditoggle. Tes unit/integrasi dan browser membuktikan jalur baru tidak memanggil runner/taskkill; UI status → start/end terkonfirmasi dan menampilkan loop OFF. Legacy `stop()` tetap dapat menutup Studio dan fallback kill, jadi harus selalu diberi label sebagai close-app, bukan end-only.

**Area:** `apps/server/live-studio.ts`, `apps/server/live-studio-streamdeck.ts`, `apps/server/index.ts`, `tests/live-studio-coins.test.ts`, `tests/live-studio-streamdeck.test.ts`, `scripts/browser.mjs`, `docs/SRS.md`.

1. Tambah operasi backend terpisah untuk mengakhiri stream dan memverifikasi `offline`, tanpa menjalankan `taskkill` dalam jalur tersebut. Pertahankan wrapper start S19.5; jangan mengubah semantik toggle menjadi retry buta.
2. Pertahankan operasi menutup aplikasi hanya sebagai command eksplisit terpisah, dengan konfirmasi operator dan hasil yang jelas; jangan jadikan fallback End LIVE.
3. Pertahankan key `autoKillLiveStudio` agar preset lama tetap terbaca, tetapi pada Warung Bakso interpretasikan `true` sebagai End LIVE saja; ubah label Dashboard. Jangan ubah perilaku Panjat Pinang pada fase ini. Migrasi ke nama field baru dapat dilakukan kemudian dengan pembacaan kompatibel dan tes.
4. Uji streamDeck berhasil → offline + proses tetap hidup; streamDeck tidak ada/timeout/status unknown → tidak mengirim taskkill, lapor unverified; proses tidak ada; command duplikat; reset/cancel.

**Lulus:** tes membuktikan proses Studio tidak pernah ditarget oleh operasi end-only di seluruh jalur sukses/gagal; siaran hanya dinyatakan berhenti setelah status offline terverifikasi. Jalankan unit, check, build Windows lokal dan inspeksi diff. Perangkat nyata/UAT end-only masih perlu dilakukan setelah Studio dibuka kembali. Sampai itu selesai, **jangan** menganggap legacy `stop --no-close` sebagai stop-only yang fail-safe jika kanal lokal gagal.

### Fase 2 — Kontrak dan state machine siklus

**Status kini:** backend dan tes state machine tersedia; operasional tetap disarmed secara default dan perlu UAT Practice Mode.

**State aktual:** `idle → scheduled → preparing_game → live → closing → ending → scheduled/completed`, dengan terminal `stopped` dan `fault`. `unknown`/timeout masuk `fault` dan tidak auto-toggle/start ulang. Game, status stream, dan URL tunnel diperiksa terpisah; closing game adalah tahap nyata sebelum End LIVE.

**API:** `POST /api/live-cycle/status`, `/arm`, `/stop`; semua privat lokal. Arm/stop memerlukan `confirm:true`. API memvalidasi plan, status stream offline, tunnel ready, dan slot waktu sebelum mengubah state.

**Uji:** transisi legal/ilegal, operasi bersamaan, permintaan ganda, sesi stale, restart server, reset game, TTY disconnect, cancellation, timeout, dan jam simulasi. Status LIVE dari kanal kontrol lebih tinggi prioritasnya daripada timer game.

**Lulus lokal:** tes deterministik membuktikan start hanya sesudah slot dan game running, closing mendahului End LIVE, status offline diverifikasi, invalid/unknown/tunnel berubah fail-closed, request stop membatalkan slot, dan tidak ada start ganda. Bukti perangkat masih menunggu.

### Fase 3 — Siklus berulang LIVE → jeda minimum → slot jam ramai

**Status kini:** jadwal finite dapat di-arm operator; bukan scheduler harian tak terbatas. Fase 1 end-only belum mendapat UAT perangkat, sehingga jangan gunakan LIVE publik sebelum Practice Mode.

**Cakupan aktual:** Dashboard menyediakan jumlah 2–12 sesi. Tiap sesi mempunyai `startAt` jam lokal, durasi LIVE 1–720 menit, dan jeda minimum 1–720 menit sebelum slot berikut. Total durasi LIVE dibatasi 24 jam; jadwal perlu memberi jarak slot minimal durasi + jeda minimum. Contoh yang dimasukkan pemilik: LIVE 60 menit, jeda minimum 30 menit; sesi berikut LIVE 60 menit, jeda minimum 60 menit sebelum sesi sesudahnya. Sesi terakhir tidak punya start lanjutan.

**Alur:** operator arm → validasi Studio sudah terbuka, stream offline, tunnel ready, URL `/game` yang sama sudah terpasang di sumber browser Studio → reset/siapkan game → start game → verifikasi game running + URL yang sama menyajikan overlay → mulai stream LIVE lewat kontrol yang terverifikasi (bukan meluncurkan ulang Studio) → verifikasi live dan mulai jam LIVE. Sekitar 30 detik sebelum batas durasi LIVE, minta game menjalankan close-soon agar salam/animasi tampil ketika siaran masih tersambung. Setelah fase closing selesai, End LIVE sekali → verifikasi offline → cooldown tanpa mematikan Studio/tunnel → reset/start game lagi → verifikasi game running + tunnel/URL tetap sama → mulai stream LIVE di aplikasi Studio yang masih terbuka → verifikasi live → ulangi. Jika Studio/tunnel/Stream Deck hilang, URL berubah, status tidak diketahui, closing game tak selesai, atau start gagal: berhenti pada `fault`; jangan meluncurkan Studio, membuat tunnel baru, atau toggle berulang.

**Retry:** implementasi awal tidak retry start/end secara otomatis. Tiap gagal atau status tidak pasti masuk `fault`; operator memeriksa status sebelum arm ulang. Ini mencegah toggle ganda dan sesi LIVE yang dimulai di luar slot.

**Lulus lokal:** 2-slot state-machine fake-clock dan API/UI arm/stop lulus; full 3-slot fake-clock proof dan failure matrix lanjutan masih perlu diperdalam sebelum status fase ditandai selesai penuh. UAT Practice Mode/akun pemilik dibutuhkan sebelum LIVE publik; restart server tidak memulihkan jadwal.

### Fase 4 — Pemicu gift untuk menghentikan LIVE (allowlist belum diisi)

**Backend disiapkan:** kebijakan gift bertipe `exact giftId`, aksi hanya `end-stream`, sumber TikFinity, `final` streak, event dedupe, cooldown, serta satu operasi yang sedang berjalan. Jangan cocokkan substring nama gift; jangan menebak ID/harga/alias. Simulator memakai fixture sintetis dari mapper produksi.

**Sampai peta tersedia:** allowlist kosong, fitur nonaktif dan semua gift hanya menjalankan perilaku game normal. Admin/operator dapat menguji evaluasi “would trigger” pada data sintetis tanpa menghentikan LIVE.

**Lulus:** fixture ID allowlisted memicu paling banyak satu end operation setelah final/dedupe; ID tidak dikenal, alias nama saja, gift non-final, replay, cooldown dan sumber simulator tidak melakukan stop LIVE. Aktivasi nyata menunggu peta gift terverifikasi dan persetujuan pemilik.

### Fase 5 — Orkestrasi pergantian game saat offline

**Cakupan:** Warung Bakso sebagai origin backend; registry tetap sumber game tujuan. Belum memilih/menciptakan peta gift → game.

**Alur target:** pemicu/operator meminta target valid → game menampilkan closing/farewell → end-stream dan verifikasi `offline` → tunggu cooldown → switch/reset game lewat registry → verifikasi snapshot/display game target berstatus running pada route `/game` → pastikan tunnel process dan URL persis sama tetap ready → baru start stream bila loop masih armed. Dilarang switch ketika LIVE masih `live` atau `unknown`. Jika langkah apa pun gagal, jangan start stream; pertahankan state fault dengan game aktif diketahui.

**Lulus:** game tidak pernah berganti ketika LIVE/unknown; target registry invalid ditolak; duplikat event tidak memulai dua switch; kegagalan switch tidak menghidupkan LIVE dengan output lama; stream tetap offline sampai game target running dan display tervalidasi; tunnel tidak direstart dan URL `/game` tidak berubah. Pemetaan gift-to-game ditunda hingga pemilik menyerahkan katalog.

### Fase 6 — Ketahanan, simulator parity, dan UAT berjenjang

- Tambah audit interaksi mock untuk state scheduler, event gift sintetik, dedupe, reconnect, countdown, log dan status. Jangan menyambungkan audit ke sesi LIVE nyata.
- Uji Windows lokal dengan LIVE Studio tetap terbuka: game closing + salam terlihat, End LIVE only, verifikasi offline, jeda, reset/start game, tunnel yang sama masih membuka `/game`, lalu mulai LIVE kembali; ulangi tiga siklus, operator stop, serta app/network/Stream Deck/tunnel gagal. Awali Practice Mode; lakukan UAT LIVE nyata hanya oleh pemilik.
- Kumpulkan log lokal sintetis/teredaksi: transisi, operationId, status sebelum/sesudah, durasi dan error code. Tidak mencatat cookie, token, payload pribadi, atau chat penonton.
- UI loop kini menyediakan popup jam mulai/durasi/jeda minimum. Pengaturan gift dan game mapping tetap pekerjaan terpisah; jangan aktifkan kontrol yang belum didukung backend.

**Lulus keseluruhan:** tidak ada penghentian proses Studio oleh end-only; game menyelesaikan closing/farewell sebelum stream dihentikan; setiap status LIVE yang dilaporkan terverifikasi atau eksplisit `unknown`; minimal 3 siklus Practice Mode sukses dengan app tetap terbuka, game running sebelum tiap LIVE start, dan URL tunnel `/game` tetap persis sama; gift tak terpetakan tidak melakukan aksi; pergantian game hanya berlangsung setelah offline; manual stop selalu menang atas loop. UAT LIVE pemilik dan persetujuan eksplisit dibutuhkan sebelum merge/aktivasi.

## Urutan dependensi / scope awal

`Fase 0 → Fase 1 → Fase 2 → Fase 3 → Fase 4 → Fase 5 → Fase 6`.

Fase 4 dan 5 tetap terpisah. Implementasi Fase 2–3 hanya Warung Bakso dan hanya dimulai dengan explicit operator arm; aktivasi LIVE publik tetap menunggu Practice Mode/UAT perangkat. Tidak ada gift mapping atau game switch pada perubahan ini.

## Kriteria review sebelum implementasi

- TDD: tes gagal lebih dulu untuk fallback `taskkill` dan ketidakadaan stop-only, lalu tes state/loop sebelum menulis runtime.
- Tinjau keamanan dan pengaruh pada konektor TikFinity, registry, perintah CLI, status/tunnel, packaging, serta reset/shutdown.
- Bila kontrak berubah, update SRS, tipe client/API, versi yang berlaku, simulator audit dan tes. Game tetap dipisahkan dari protocol Stream Deck/vendor.
- Catat per fase berkas utama, perintah dan hasil tes, keterbatasan, UAT yang belum dilakukan, dan satu langkah berikut dengan syarat lulus di `docs/STATUS.md`.
