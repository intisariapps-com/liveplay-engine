# Rencana Backend Siklus TikTok LIVE dan Pergantian Game — Warung Bakso

Status: **Fase 1 end-stream-only tersedia di branch, menunggu UAT perangkat; loop tetap OFF dan belum siap diaktifkan**. Cakupan hanya Warung Bakso pada branch `feat/warung-bakso-psikologi-v5-dialogue`; Panjat Pinang tidak berubah dan gift mapping tidak diaktifkan. Start tunggal sebelumnya tercatat sebagai S19.5.

## Kesiapan saat ini dan bukti

| Bagian | Status | Bukti / sisa syarat |
|---|---|---|
| Start LIVE tunggal dari terminal | **Siap terbatas** | `node scripts/live-studio-ctl.mjs start --no-close` membaca `offline`, mengirim satu aksi, dan menunggu `streamStatus: 2`. Uji perangkat pada 28 Desember 2026 berhasil; status sesudahnya `live`. Tidak menguji pemulihan otomatis atau kualitas yang diterima penonton. |
| Game dan tunnel untuk satu start | **Endpoint terjangkau; source Studio belum terbukti independen** | `/game` lokal dan tunnel merespons HTTP 200. Operator tetap harus memastikan Browser Source Studio menunjuk URL `/game` yang sama dan preview menampilkan game benar. HTTP 200 bukan bukti preview/stream yang benar. |
| Fase 0: penyebab tutup di sekitar 30 menit | **Parsial; mekanisme teramati di instance lokal** | Log run ini menunjukkan sesi Warung masuk closing `21:09:42`, auto-end dipanggil `21:10:14`, lalu Studio ditutup `21:10:22`. Itu mengonfirmasi jalur `autoKillLiveStudio=true → stop()` pada instance run ini, bukan membuktikan nilai/durasi atau penyebab sesi lama pemilik. Durasi LIVE/jeda/retry/batas siklus belum disepakati. |
| Fase 1: End LIVE saja, Studio tetap terbuka | **Implementasi + tes lokal lulus; menunggu UAT perangkat** | Ada `endStream()` langsung ke Stream Deck tanpa runner proses, `/api/live-studio/end`, CLI `end`, dan panel manual status/start/end Warung. Status paused gagal-aman. Auto-end Warung setelah game closed diarahkan ke end-only. Perintah legacy `stop` masih terpisah untuk close-app dan bisa memakai `taskkill`; jangan pakai untuk auto-cycle. |
| Fase 2–3: state machine dan loop | **Belum dimulai** | Belum ada scheduler, arm/disarm, cycle state, fake-clock test, atau auto-restart game/stream. UI menampilkan `Siklus otomatis: OFF`; tidak ada loop yang boleh diaktifkan. |
| Fase 4–5: gift dan game switch | **Rancangan saja** | Allowlist gift harus tetap kosong; belum ada trigger stop atau pemetaan gift-ke-game. Registry target bukan izin untuk switch saat stream live/unknown. |
| Fase 6: simulator/UAT | **Belum lulus** | Belum ada audit siklus 3 putaran, Practice Mode, atau UAT pemilik. Koneksi LIVE nyata dan penerimaan stream penonton tidak disimpulkan dari tes simulator/status lokal. |

**Gate urutan:** jangan mulai scheduler Fase 2/3 sebelum Fase 0 selesai dan Fase 1 menyediakan primitive `end-stream-only` tanpa jalur kill. Jangan aktifkan loop publik sebelum simulator tiga siklus dan UAT Practice Mode lulus. Gift/game-switch tetap nonaktif sampai allowlist/katalog dan gate keselamatan masing-masing disetujui.

## Tujuan

1. Menjelang akhir durasi siaran yang dikonfigurasi (kebutuhan awal: 30 menit atau 1 jam), game tetap berjalan dan menampilkan fase closing, animasi, serta salam perpisahan. Setelah closing game selesai, akhiri **siaran TikTok LIVE saja**; jangan keluar atau meluncurkan ulang aplikasi TikTok LIVE Studio.
2. Tunggu interval offline yang dapat diatur (usulan awal: 5 menit). Siapkan game dengan urutan reset → ready → start → verifikasi running, pastikan tunnel lama masih hidup dengan URL `/game` yang persis sama, baru mulai LIVE lagi.
3. Ulangi siklus saat operator secara eksplisit mengaktifkan loop; operator selalu dapat menghentikan loop. Default loop mati.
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

### Fase 2 — Kontrak dan state machine siklus (belum ada loop tanpa pengawasan)

**Prasyarat:** Fase 0 kebijakan siklus sudah disepakati dan Fase 1 end-only lulus. API state/arm tidak boleh membuka loop bila salah satunya belum terpenuhi.

**State usulan:** `disarmed → ready → game_closing → ending → cooldown → preparing_game → starting → live`, dengan terminal `stopped` dan `fault`. `unknown`/timeout masuk `fault` dan tidak auto-toggle. Pisahkan `gameSession`, `streamSession`, dan `tunnelSession`/URL; closing game adalah tahap nyata dalam siklus, bukan sinonim End LIVE.

**API backend usulan:** status baca-only; `arm` dengan config tervalidasi; `stop-loop`; `end-now`; `start-now`. Semua command mengembalikan `operationId`, state, waktu tersisa, status kontrol, dan alasan penolakan. Endpoint privat lokal saja. Bentuk route dan kompatibilitas kontrak dikunci di SRS sebelum coding.

**Uji:** transisi legal/ilegal, operasi bersamaan, permintaan ganda, sesi stale, restart server, reset game, TTY disconnect, cancellation, timeout, dan jam simulasi. Status LIVE dari kanal kontrol lebih tinggi prioritasnya daripada timer game.

**Lulus:** state machine deterministik dengan fake clock dan fake Stream Deck; start tidak dilakukan saat state bukan `offline`, end tidak mengulang toggle saat state sudah `offline`, dan request operator stop membatalkan semua pekerjaan tertunda.

### Fase 3 — Siklus berulang LIVE → jeda → LIVE

**Prasyarat:** Fase 2 lulus dengan state machine fake-clock dan Fase 1 end-only lulus. Satu keberhasilan start manual S19.5 bukan bukti bahwa siklus otomatis aman.

**Cakupan:** backend-only. Konfigurasi loop memuat `liveDurationSec`, `offlineDurationSec`, `maxCycles` atau `maxTotalRuntimeSec`, dan policy retry. Durasi/jeda memakai nilai Fase 0; batas finite diperlukan untuk kandidat awal. UI Dashboard tidak termasuk fase ini; endpoint aman dan log status backend cukup untuk simulator.

**Alur:** operator arm → validasi Studio sudah terbuka, stream offline, tunnel ready, URL `/game` yang sama sudah terpasang di sumber browser Studio → reset/siapkan game → start game → verifikasi game running + URL yang sama menyajikan overlay → mulai stream LIVE lewat kontrol yang terverifikasi (bukan meluncurkan ulang Studio) → verifikasi live dan mulai jam LIVE. Sekitar 30 detik sebelum batas durasi LIVE, minta game menjalankan close-soon agar salam/animasi tampil ketika siaran masih tersambung. Setelah fase closing selesai, End LIVE sekali → verifikasi offline → cooldown tanpa mematikan Studio/tunnel → reset/start game lagi → verifikasi game running + tunnel/URL tetap sama → mulai stream LIVE di aplikasi Studio yang masih terbuka → verifikasi live → ulangi. Jika Studio/tunnel/Stream Deck hilang, URL berubah, status tidak diketahui, closing game tak selesai, atau start gagal: berhenti pada `fault`; jangan meluncurkan Studio, membuat tunnel baru, atau toggle berulang.

**Retry:** retry terbatas dengan backoff dan circuit breaker; setiap retry harus membaca status baru. Tidak ada retry start setelah akhir manual atau ketika loop di-disarm.

**Lulus:** simulasi fake-clock berulang minimal 3 siklus membuktikan urutan game-close/farewell → End LIVE → cooldown → game reset/start → tunnel URL sama → LIVE start; batas jumlah/waktu, cancel di setiap state, crash/restart server fail-closed, dan tidak ada perintah ganda pada boundary timer. UAT Practice Mode/akun pemilik dibutuhkan sebelum LIVE publik.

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
- UI kontrol loop, indikator cooldown, pengaturan gift dan game mapping adalah pekerjaan sesudah backend aman; jangan menampilkan kontrol yang belum didukung backend.

**Lulus keseluruhan:** tidak ada penghentian proses Studio oleh end-only; game menyelesaikan closing/farewell sebelum stream dihentikan; setiap status LIVE yang dilaporkan terverifikasi atau eksplisit `unknown`; minimal 3 siklus Practice Mode sukses dengan app tetap terbuka, game running sebelum tiap LIVE start, dan URL tunnel `/game` tetap persis sama; gift tak terpetakan tidak melakukan aksi; pergantian game hanya berlangsung setelah offline; manual stop selalu menang atas loop. UAT LIVE pemilik dan persetujuan eksplisit dibutuhkan sebelum merge/aktivasi.

## Urutan dependensi / scope awal

`Fase 0 → Fase 1 → Fase 2 → Fase 3 → Fase 4 → Fase 5 → Fase 6`.

Fase 4 dan 5 dapat menyiapkan kontrak/mock setelah Fase 2, tetapi aktivasi tetap menunggu Fase 3 dan UAT terkait. Pekerjaan pertama setelah plan disetujui adalah Fase 0 audit bukti/config, lalu Fase 1 pemisahan end-stream vs close-app. Tidak ada implementasi loop, auto-start, gift mapping, atau game switch pada perubahan dokumentasi ini.

## Kriteria review sebelum implementasi

- TDD: tes gagal lebih dulu untuk fallback `taskkill` dan ketidakadaan stop-only, lalu tes state/loop sebelum menulis runtime.
- Tinjau keamanan dan pengaruh pada konektor TikFinity, registry, perintah CLI, status/tunnel, packaging, serta reset/shutdown.
- Bila kontrak berubah, update SRS, tipe client/API, versi yang berlaku, simulator audit dan tes. Game tetap dipisahkan dari protocol Stream Deck/vendor.
- Catat per fase berkas utama, perintah dan hasil tes, keterbatasan, UAT yang belum dilakukan, dan satu langkah berikut dengan syarat lulus di `docs/STATUS.md`.
