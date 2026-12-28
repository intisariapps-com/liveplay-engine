# Rencana Backend Siklus TikTok LIVE dan Pergantian Game — Warung Bakso

Status: rancangan, belum mengubah perilaku runtime. Cakupan awal hanya backend Warung Bakso pada branch `feat/warung-bakso-psikologi-v5-dialogue`. Tidak mengubah Panjat Pinang, tidak menutup/membuka LIVE otomatis, dan tidak mengaktifkan pemicu gift sebelum peta gift pemilik tersedia.

## Tujuan

1. Setelah durasi siaran yang dikonfigurasi (kebutuhan awal: sekitar 30 menit), akhiri **siaran TikTok LIVE saja** dan biarkan proses/jendela TikTok LIVE Studio tetap terbuka.
2. Tunggu interval offline yang dapat diatur (usulan awal: 5 menit), lalu mulai LIVE lagi hanya bila status offline sudah terverifikasi.
3. Ulangi siklus saat operator secara eksplisit mengaktifkan loop; operator selalu dapat menghentikan loop. Default loop mati.
4. Siapkan backend untuk menghentikan LIVE karena gift terpilih dan, kelak, mengganti game dengan aman. Sampai peta gift tersedia, allowlist gift kosong dan tidak ada gift yang dapat memicu tindakan.

Durasi 30 menit dan jeda 5 menit adalah nilai awal untuk didiskusikan/diatur, bukan asumsi permanen atau jaminan TikTok menerima sesi berulang. Implementasi tidak boleh memakai batas waktu sesi game saat ini sebagai pengganti durasi koneksi LIVE.

## Temuan kode dan risiko yang diketahui

- `games/warung-bakso/preset.ts`: `sessionDurationSec` maksimal 43.200 detik; `autoKillLiveStudio` default `false`.
- `apps/server/index.ts`: ketika state Warung Bakso mencapai `liveSession.phase === 'closed'` dan `autoKillLiveStudio === true`, server menunggu `liveStudioGraceMs` lalu memanggil `liveStudio.stop()`.
- `apps/server/live-studio.ts`: bila Stream Deck mengirim End LIVE dan status offline terverifikasi, opsi `closeApp` default `true` kemudian mencoba menutup proses. Bila Stream Deck gagal/tidak tersedia, ada fallback `taskkill.exe /IM ... /T /F`, yang dapat mematikan LIVE Studio tanpa verifikasi End LIVE.
- Dengan demikian, gejala “sekitar 30 menit lalu LIVE Studio tertutup” konsisten dengan `sessionDurationSec` sekitar 1800 dan `autoKillLiveStudio: true`, tetapi perlu konfirmasi preset/log lokal pemilik sebelum memastikan penyebab untuk sesi tertentu.
- Adaptor lokal Stream Deck yang ada menggunakan protokol/socket action `com.tiktok.livestudio.livestartend`; itu bukan kontrak API publik TikTok yang sudah dibuktikan stabil. Dokumentasi LIVE Manager TikTok menjelaskan penghentian lewat tombol **End Live** desktop, bukan API loop otomatis. Mulai ulang otomatis tetap berisiko kompatibilitas dan wajib UAT akun/perangkat pemilik. [Panduan LIVE Manager TikTok](https://seller-us.tiktok.com/university/essay?knowledge_id=1195537245292331)

## Kontrak keselamatan lintas fase

- Pisahkan perintah semantik `end-stream` dan `close-studio`; jangan biarkan fungsi “akhiri LIVE” punya fallback mematikan proses aplikasi.
- Status stream: `live | offline | starting | ending | unknown`. Tindakan toggle hanya boleh dikirim setelah status awal diketahui dan cocok; status `unknown`, timeout, disconnect, atau konflik membatalkan tindakan otomatis.
- Semua command memiliki `operationId`/`cycleId`, idempotensi, timeout, hasil `verified | unverified | failed`, dan audit lokal tanpa token/kredensial atau identitas penonton.
- Hanya satu operasi kontrol aktif. `stop-loop`, reset, pergantian sesi, server shutdown, dan kehilangan koneksi membatalkan timer tertunda. Timer memakai jam monotonic untuk durasi proses; wall clock hanya untuk catatan.
- Tidak ada auto-start setelah proses/server restart sampai operator meng-arm loop lagi. Tidak ada recovery yang menekan toggle buta.
- Backend loop default OFF. Batas total runtime/jumlah siklus dan manual stop ditentukan sebelum aktivasi; jangan mengklaim siaran tak terbatas aman.
- Tindakan hanya lokal Windows; endpoint control tetap loopback/operator-authenticated dan ditolak lewat tunnel publik. Jangan menambah perintah shell bebas, menyimpan cookie/session TikTok, atau memasukkan rahasia ke log.

## Fase berurutan

### Fase 0 — Konfirmasi gejala, konfigurasi, dan batas kontrol

**Cakupan:** audit read-only pada preset efektif, log waktu penutupan, `autoKillLiveStudio`, `sessionDurationSec`, status Stream Deck, serta proses TikTok LIVE Studio. Jangan menampilkan/menyalin token, cookie, atau data penonton. Konfirmasi interval LIVE/istirahat yang diinginkan; nilai usulan 30/5 menit. Pastikan apakah operator ingin batas siklus atau total jam.

**Keputusan:** “LIVE berhenti” tidak sama dengan “sesi game closed” dan tidak sama dengan “aplikasi Studio ditutup”. Fase berikut menggunakan status streaming aktual sebagai sumber kebenaran.

**Lulus:** ada rekonstruksi sesi yang menjelaskan apakah timer game/autoKill/aksi manual menjadi pemicu; kebijakan durasi/jeda, retry, batas maksimum, dan perilaku saat status tak diketahui dicatat. Jika bukti sesi tidak tersedia, penyebab ditandai belum terkonfirmasi.

### Fase 1 — Backend `end LIVE only` dan larangan kill fallback

**Area:** `apps/server/live-studio.ts`, `apps/server/live-studio-streamdeck.ts`, `apps/server/index.ts`, tes `tests/live-studio-control.test.ts` (nama final mengikuti pola repo), `docs/SRS.md`.

1. Tambah operasi backend terpisah untuk mengakhiri stream dan memverifikasi `offline`, tanpa menjalankan `taskkill` dalam jalur tersebut.
2. Pertahankan operasi menutup aplikasi hanya sebagai command eksplisit terpisah, dengan konfirmasi operator dan hasil yang jelas; jangan jadikan fallback End LIVE.
3. Ubah/migrasikan `autoKillLiveStudio` secara kompatibel agar opsi lama tidak lagi menyebabkan kill tak sengaja. Rencana default: deprecated/false, dengan log peringatan saat nilai lama `true` ditemukan; detail migrasi ditetapkan sebelum implementasi.
4. Uji streamDeck berhasil → offline + proses tetap hidup; streamDeck tidak ada/timeout/status unknown → tidak mengirim taskkill, lapor unverified; proses tidak ada; command duplikat; reset/cancel.

**Lulus:** tes membuktikan proses Studio tidak pernah ditarget oleh operasi end-only di seluruh jalur sukses/gagal; siaran hanya dinyatakan berhenti setelah status offline terverifikasi. Jalankan unit, check, build Windows lokal dan inspeksi diff.

### Fase 2 — Kontrak dan state machine siklus (belum ada loop tanpa pengawasan)

**State usulan:** `disarmed → ready → starting → live → ending → cooldown → ready`, dengan terminal `stopped` dan `fault`. `unknown`/timeout masuk `fault` dan tidak auto-toggle. Pisahkan `gameSession` dari `streamSession`.

**API backend usulan:** status baca-only; `arm` dengan config tervalidasi; `stop-loop`; `end-now`; `start-now`. Semua command mengembalikan `operationId`, state, waktu tersisa, status kontrol, dan alasan penolakan. Endpoint privat lokal saja. Bentuk route dan kompatibilitas kontrak dikunci di SRS sebelum coding.

**Uji:** transisi legal/ilegal, operasi bersamaan, permintaan ganda, sesi stale, restart server, reset game, TTY disconnect, cancellation, timeout, dan jam simulasi. Status LIVE dari kanal kontrol lebih tinggi prioritasnya daripada timer game.

**Lulus:** state machine deterministik dengan fake clock dan fake Stream Deck; start tidak dilakukan saat state bukan `offline`, end tidak mengulang toggle saat state sudah `offline`, dan request operator stop membatalkan semua pekerjaan tertunda.

### Fase 3 — Siklus berulang LIVE → jeda → LIVE

**Cakupan:** backend-only. Konfigurasi loop memuat `liveDurationSec`, `offlineDurationSec`, `maxCycles` atau `maxTotalRuntimeSec`, dan policy retry. Durasi/jeda memakai nilai Fase 0; batas finite diperlukan untuk kandidat awal. UI Dashboard tidak termasuk fase ini; endpoint aman dan log status backend cukup untuk simulator.

**Alur:** operator arm → pastikan Studio hidup dan stream offline → mulai → verifikasi live → catat waktu mulai → saat liveDuration tercapai kirim End LIVE sekali → verifikasi offline → cooldown → cek Studio dan koneksi → mulai lagi → verifikasi live → ulangi. Jika Studio ditutup, jaringan/Stream Deck putus, status tidak diketahui, atau start gagal: berhenti pada `fault`, tidak meluncurkan Studio dan tidak mencoba toggle berulang.

**Retry:** retry terbatas dengan backoff dan circuit breaker; setiap retry harus membaca status baru. Tidak ada retry start setelah akhir manual atau ketika loop di-disarm.

**Lulus:** simulasi fake-clock berulang minimal 3 siklus, batas jumlah/waktu, cancel di setiap state, crash/restart server fail-closed, dan tidak ada perintah ganda pada boundary timer. UAT Practice Mode/akun pemilik dibutuhkan sebelum LIVE publik.

### Fase 4 — Pemicu gift untuk menghentikan LIVE (allowlist belum diisi)

**Backend disiapkan:** kebijakan gift bertipe `exact giftId`, aksi hanya `end-stream`, sumber TikFinity, `final` streak, event dedupe, cooldown, serta satu operasi yang sedang berjalan. Jangan cocokkan substring nama gift; jangan menebak ID/harga/alias. Simulator memakai fixture sintetis dari mapper produksi.

**Sampai peta tersedia:** allowlist kosong, fitur nonaktif dan semua gift hanya menjalankan perilaku game normal. Admin/operator dapat menguji evaluasi “would trigger” pada data sintetis tanpa menghentikan LIVE.

**Lulus:** fixture ID allowlisted memicu paling banyak satu end operation setelah final/dedupe; ID tidak dikenal, alias nama saja, gift non-final, replay, cooldown dan sumber simulator tidak melakukan stop LIVE. Aktivasi nyata menunggu peta gift terverifikasi dan persetujuan pemilik.

### Fase 5 — Orkestrasi pergantian game saat offline

**Cakupan:** Warung Bakso sebagai origin backend; registry tetap sumber game tujuan. Belum memilih/menciptakan peta gift → game.

**Alur target:** pemicu/operator meminta target valid → disallow jika status LIVE `live` atau `unknown` → jika kebijakan mengizinkan, end-stream dan verifikasi `offline` → tunggu drain TTS/event → switch game lewat registry → verifikasi snapshot/display game target → baru start stream bila loop masih armed. Jika langkah apa pun gagal, jangan start stream; pertahankan state fault dengan game aktif diketahui.

**Lulus:** game tidak pernah berganti ketika LIVE/unknown; target registry invalid ditolak; duplikat event tidak memulai dua switch; kegagalan switch tidak menghidupkan LIVE dengan output lama; stream tetap offline sampai display/game target tervalidasi. Pemetaan gift-to-game ditunda hingga pemilik menyerahkan katalog.

### Fase 6 — Ketahanan, simulator parity, dan UAT berjenjang

- Tambah audit interaksi mock untuk state scheduler, event gift sintetik, dedupe, reconnect, countdown, log dan status. Jangan menyambungkan audit ke sesi LIVE nyata.
- Uji Windows lokal dengan LIVE Studio tetap terbuka: End LIVE only, verifikasi offline, jeda, start kembali, tiga siklus, operator stop, serta app/network/Stream Deck gagal. Awali Practice Mode; lakukan UAT LIVE nyata hanya oleh pemilik.
- Kumpulkan log lokal sintetis/teredaksi: transisi, operationId, status sebelum/sesudah, durasi dan error code. Tidak mencatat cookie, token, payload pribadi, atau chat penonton.
- UI kontrol loop, indikator cooldown, pengaturan gift dan game mapping adalah pekerjaan sesudah backend aman; jangan menampilkan kontrol yang belum didukung backend.

**Lulus keseluruhan:** tidak ada penghentian proses Studio oleh end-only; setiap status LIVE yang dilaporkan terverifikasi atau eksplisit `unknown`; minimal 3 siklus Practice Mode sukses dengan app tetap terbuka; gift tak terpetakan tidak melakukan aksi; pergantian game hanya berlangsung offline; manual stop selalu menang atas loop. UAT LIVE pemilik dan persetujuan eksplisit dibutuhkan sebelum merge/aktivasi.

## Urutan dependensi / scope awal

`Fase 0 → Fase 1 → Fase 2 → Fase 3 → Fase 4 → Fase 5 → Fase 6`.

Fase 4 dan 5 dapat menyiapkan kontrak/mock setelah Fase 2, tetapi aktivasi tetap menunggu Fase 3 dan UAT terkait. Pekerjaan pertama setelah plan disetujui adalah Fase 0 audit bukti/config, lalu Fase 1 pemisahan end-stream vs close-app. Tidak ada implementasi loop, auto-start, gift mapping, atau game switch pada perubahan dokumentasi ini.

## Kriteria review sebelum implementasi

- TDD: tes gagal lebih dulu untuk fallback `taskkill` dan ketidakadaan stop-only, lalu tes state/loop sebelum menulis runtime.
- Tinjau keamanan dan pengaruh pada konektor TikFinity, registry, perintah CLI, status/tunnel, packaging, serta reset/shutdown.
- Bila kontrak berubah, update SRS, tipe client/API, versi yang berlaku, simulator audit dan tes. Game tetap dipisahkan dari protocol Stream Deck/vendor.
- Catat per fase berkas utama, perintah dan hasil tes, keterbatasan, UAT yang belum dilakukan, dan satu langkah berikut dengan syarat lulus di `docs/STATUS.md`.
