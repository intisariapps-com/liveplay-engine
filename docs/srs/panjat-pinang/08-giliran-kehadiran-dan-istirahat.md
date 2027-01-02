# SRS 08 — Giliran peserta, konfirmasi hadir, dan sesi istirahat

Implementasi tersedia pada plugin Panjat Pinang 3.3.0. Verifikasi simulator, browser dan fixture koneksi tersedia pada bagian bukti. UAT perangkat operator dan LIVE aktual masih diperlukan.

## Pemetaan kode

`session-control.ts` mengatur fase dan waktu server. `queue.ts` menyimpan reservasi dan panggilan ulang tiket. `play.ts` menghubungkan entry point game, filter komentar, penghitung LIKE, buffer gift dan snapshot publik. `preset.ts` serta registry menyimpan konfigurasi sessionBreak. Panel Sesi Istirahat mengendalikan runtime melalui API operator, sedangkan HUD dan bus TTS membaca snapshot yang sama.

Rincian domain terkait ada di [gameplay](01-gameplay-tiang-oli-antrean-fase.md), [chat](02-parser-chat-angka-emote-cuaca.md), [like](03-gift-6tier-hype-dan-animasi-3d.md), [overlay](04-visual-3d-kamera-hud-dan-zona-aman.md), [TTS](05-dialog-mc-sanjung-dan-audio-tts.md), dan [Dashboard](06-dashboard-preset-dan-simulator.md).

## PP08-01 — Pergantian giliran

| Tahap | Tampilan dan aturan |
| --- | --- |
| Menunggu peserta | Registrasi mengikuti aturan antrean yang ada. Bot demo dapat tampil sesuai preset. Saat peserta nyata tersedia, tiang kosong atau bot demo masuk ke alur panggilan peserta. |
| Panggil peserta | Cadangkan satu tiket sesuai urutan antrean saat panggilan dimulai. Tampilkan **@nama, ketik HADIR dalam 15 detik** dengan waktu tersisa. Tiket baru tidak membatalkan panggilan yang sedang berlangsung. |
| Hitung mundur | Sesudah respons sah, tampilkan nama peserta dan **3–2–1**, masing-masing satu detik. Timer giliran dan fisika panjat dimulai setelah angka terakhir. |
| Memanjat | Jalankan mekanik yang ada, termasuk bonus tiket dan shield. Bot demo tidak menambah hitungan giliran istirahat. |
| Hasil dan pergantian | Selesaikan animasi menang/jatuh yang sudah ada. `KELUAR` dan habis waktu juga melewati pergantian. Beri jeda visual `HANDOVER` sesuai preset, bawaan 2 detik. Setelah itu putuskan apakah istirahat jatuh tempo atau panggil peserta berikutnya. |

Tidak boleh ada jalur dari komentar, gift, follow, share, tick, atau tombol simulator yang melompati konfirmasi peserta nyata. Selama panggilan, hitung mundur, dan istirahat, pertahankan aturan penerimaan tiket dan buffer gift yang sudah berlaku. Efek fisik untuk pemanjat diproses saat pemanjat aktif sesuai aturan buffer. Lindungi slot yang dicadangkan dari duplikasi tiket dan kehilangan manfaat tiket karena update gift bersamaan.

## PP08-02 — Kehadiran dan panggilan ulang

- Terima komentar konfirmasi kehadiran dari ID akun yang dipanggil (`called.userId`) sebelum tenggat, tanpa membedakan kapital dan mengabaikan spasi/tanda baca pinggir. Selain kata utuh `HADIR`, terima variasi natural singkat seperti `hadir kak`, `hadirrr`, `siap`, `gas`, `gaskeun`, `oke`, `ok`, `yuk`, `ayo`, `ikut`, `masuk`, `mulai`, `aku`, `saya`, atau `1` melalui `isPanjatPresenceConfirmation()`, sambil tetap menolak pesan yang mengandung pembatalan (`keluar`, `batal`, `skip`). **Selain komentar, event tap layar (`LIKE`) dari ID akun yang dipanggil (`confirmByLike(userId)`) juga langsung mengonfirmasi kehadiran ke fase `COUNTDOWN` (3–2–1)**, sedangkan `LIKE` dari akun lain tidak memicu konfirmasi. Nama tampilan yang sama dari akun berbeda, respons ulang, event yang sudah diproses, dan balasan terlambat tidak memulai giliran.
- Konfirmasi menunjukkan akun merespons saat dipanggil. Jika tidak ada jawaban, tampilkan **Belum merespons** sebelum melanjutkan antrean.
- Peserta gratis yang melewatkan panggilan bisa daftar ulang dengan `PINANG`. Tiket gift/VIP mendapat satu panggilan ulang dengan manfaat tiket tetap utuh. Jadwalkan setelah tiket reguler yang sudah menunggu saat timeout mendapat kesempatan dipanggil atau keluar. Tiket baru tidak menunda kesempatan ulang tanpa batas. Bila tidak ada tiket lain yang menunggu, lakukan panggilan ulang setelah satu jeda `HANDOVER` yang baru.
- Setelah timeout kedua, tandai tiket berbayar **Terlewat** dan akhiri klaim tiket tersebut untuk sesi ini. `KELUAR` dari peserta yang sedang dipanggil atau dalam hitung mundur membatalkan tiket secara sukarela tanpa panggilan ulang atau hitungan giliran. Penonton lain tidak dapat membatalkan tiket itu.
- Batalkan panggilan, reservasi, dan hitung mundur saat sesi ditutup atau direset. Event sesi lama tidak dapat melanjutkan sesi baru.

## PP08-03 — Jadwal istirahat dan Dashboard

Sediakan panel **Sesi Istirahat** di Dashboard Panjat Pinang. Preset lama yang belum memuat konfigurasi menggunakan status nonaktif. Nilai di bawah merupakan default rancangan saat operator mengaktifkannya.

| Kontrol | Nilai awal dan validasi |
| --- | --- |
| Aktifkan sesi istirahat | Nonaktif |
| Istirahat setiap berapa peserta | 3, bilangan bulat 1–10 |
| Mode | Target tap atau Bacakan komentar. Pilihan awal Target tap. |
| Target tap pertama | 1.000, bilangan bulat minimal 1.000 |
| Kenaikan per istirahat | +250, bilangan bulat minimal 1 |
| Waktu target tap | 45 detik, bilangan bulat positif |
| Target komentar pengganti | 5, bilangan bulat positif |
| Waktu komentar pengganti | 30 detik, bilangan bulat positif |

Hitung satu giliran saat peserta nyata yang sudah mulai menyelesaikan giliran lewat menang, jatuh, habis waktu, atau keluar. Abaikan bot, pembatalan sebelum mulai, dan timeout kehadiran. Saat ambang tercapai, tampilkan sesi istirahat setelah hasil dan pergantian serta sebelum panggilan berikutnya. Satu giliran hanya bisa memicu satu istirahat. Hitung kembali dari nol setelah istirahat selesai. Istirahat yang jatuh tempo dapat berjalan saat antrean kosong dan kembali ke tahap menunggu jika masih kosong saat selesai.

Panel aktif menampilkan mode, urutan istirahat, waktu tersisa, target dan progres, serta aksi **Lanjut antrean** dan **Perpanjang waktu** untuk tahap bertimer. Aksi operator memakai kewenangan Dashboard yang berlaku dan terikat ID istirahat aktif. Perpanjangan 15 detik mempertahankan progres. Klik ulang dari panel lama diabaikan. Reset atau penutupan LIVE mengakhiri istirahat tanpa memanggil peserta lagi. Jam sesi LIVE tetap berjalan, sedangkan jam giliran peserta hanya berjalan saat memanjat.

Simpan pengaturan di preset khusus Panjat Pinang. Terapkan perubahan pada batas pergantian berikutnya. Istirahat yang sedang berjalan memakai konfigurasi saat dimulai. Validasi nilai sebelum menyimpan dan tampilkan kesalahan pada isian terkait. Simulator menyediakan event LIKE, COMMENT dan FOLLOW lewat jalur game yang sama. Event simulasi dipisahkan dari penghitungan LIVE.

## PP08-04 — Tap meningkat dan jalur komentar pengganti

- Pada istirahat pertama yang memakai mode tap, target adalah nilai dasar. Pada setiap istirahat mode tap berikutnya dalam LIVE yang sama, gunakan nilai terbesar antara target dasar terbaru dan target tap sebelumnya ditambah kenaikan yang disetel. Contoh **1.000 → 1.250 → 1.500**. Kenaikan tetap berlaku setelah target gagal atau operator melewati istirahat. Mode Bacakan komentar tidak mengubah riwayat target tap. Sesi LIVE baru mulai kembali dari target dasar.
- Mulai hitungan dari nol. Jumlahkan pertambahan like sah yang diterima selama tahap tap, termasuk batch beberapa like. Jangan menambahkan total kumulatif LIVE ke progres. Abaikan event duplikat, event di luar tahap aktif, dan lompatan total akibat sinkronisasi ulang koneksi. Tampilkan **Tap layar · 420 / 1.000** dan waktu tersisa. Penghitung istirahat tidak menambah efek panjat.
- Jika target tercapai, tampilkan hasil singkat dan lanjut ke pemilihan peserta. Bila timer habis, otomatis buka tahap **Komentar pengganti**. Tampilkan **Target tap belum tercapai. Kirim 5 komentar baru untuk lanjut**, dengan jumlah mengikuti preset. Setelah tahap berganti, tambahan tap tidak menyelesaikan tantangan komentar.
- Hitung komentar yang diterima selama tahap komentar pengganti, lolos moderasi yang berlaku dan mengandung teks. Hitung maksimal satu komentar per ID penonton per tahap untuk mengurangi spam. Abaikan pengiriman duplikat, komentar sebelum tahap ini, pesan sistem, dan perintah game seperti `PINANG`, `KELUAR`, dan `HADIR`. Perintah tetap diproses untuk fungsi asalnya selama aturan fase mengizinkan. Contoh **3 / 5 komentar baru dari penonton**.
- Saat target komentar tercapai, lanjut otomatis. Jika waktunya habis, tampilkan hasil parsial dan lanjut otomatis setelah 2 detik agar antrean tetap berjalan saat chat sepi atau terputus. Operator masih dapat memperpanjang sebelum tenggat atau melanjutkan lebih awal. Event menyelesaikan tahap hanya bila diterima sebelum tenggat tahap aktif. Batasi perpindahan fase ke satu kali untuk setiap istirahat, termasuk saat target, tick, dan aksi operator datang berdekatan.

## PP08-05 — Bacakan komentar dan ajakan follow

- Dalam mode **Bacakan komentar**, tampilkan komentar baru yang lolos moderasi pada panel operator. Operator memilih komentar untuk dibacakan lewat TTS MC, lalu menekan **Lanjut antrean**. Izinkan lanjut saat chat kosong atau TTS bermasalah. Batalkan permintaan audio yang masih menunggu ketika istirahat berakhir. Beri batas cadangan 60 detik agar mode ini tetap selesai jika operator tidak bertindak.
- Tampilkan ajakan umum di semua mode istirahat, misalnya **Belum follow? Follow akun ini supaya tidak ketinggalan LIVE berikutnya.** Tampilkan sekali saat mulai istirahat, dengan opsi satu pembacaan oleh MC. Jangan menimpa ucapan konfirmasi peserta atau mengulang ajakan ketika fase berubah ke komentar pengganti.
- Ajakan bersifat opsional untuk penonton. Follow tidak mengunci progres, tidak dihitung sebagai tap atau komentar, dan tidak mengubah aturan fast-track yang sudah ada. Ucapan terima kasih boleh muncul dari event FOLLOW yang sah, sekali per akun per istirahat. Status follow yang tidak diketahui tetap tidak diketahui.

## PP08-06 — Snapshot dan penerimaan

Snapshot Panjat Pinang menyediakan fase, waktu tersisa, dan nama peserta yang dipanggil untuk overlay. Untuk istirahat, sertakan ID, urutan, mode, tahap, target, progres, waktu tersisa dan hasil akhir. Dashboard dan overlay membaca progres yang sama dari runtime. Sambung ulang overlay menampilkan progres aktif tanpa mereset waktu. Jangan tampilkan ID internal akun penonton di overlay.

| Skenario | Hasil yang harus terlihat |
| --- | --- |
| PINANG saat tiang kosong atau diisi bot | Panggilan 15 detik, konfirmasi sah, lalu 3–2–1 dan memanjat. |
| Menang, jatuh, keluar, atau habis waktu | Animasi yang sesuai dan jeda pergantian sebelum peserta berikutnya. |
| Akun berbeda memakai nama yang sama atau balasan telat | Panggilan tidak dikonfirmasi. |
| Peserta gratis/VIP tidak merespons | Gratis bisa mendaftar ulang. VIP/gift menerima sekali panggilan ulang sesuai urutan yang ditentukan, dengan bonus tetap utuh. |
| Interval 1 atau 10, diselingi bot dan timeout | Istirahat muncul tepat sesuai jumlah giliran nyata yang selesai. |
| Tap 1.000, gagal kedua, LIVE baru | Target mengikuti kenaikan setiap istirahat tap, lalu kembali ke nilai dasar untuk LIVE baru. |
| Tap hampir tercapai saat waktu habis | Komentar pengganti mulai dari nol. Komentar lama, duplikat, dan spam akun sama tidak menuntaskan target. |
| Komentar pengganti tercapai atau chat kosong | Lanjut otomatis tepat sekali. Chat kosong lanjut setelah timeout dan jeda hasil. |
| Follow saat istirahat | Ajakan tampil tanpa syarat follow, pengakuan dari event sah, aturan fast-track tetap berlaku. |
| TTS gagal, koneksi pulih, atau operator klik ganda | Game dapat lanjut, penghitung tidak ganda, dan state lama tidak membuka giliran kedua. |
| LIVE ditutup saat panggilan, hitung mundur atau istirahat | Timer berhenti dan peserta berikutnya tidak dimulai. |

## PP08-07 — Komposisi kamera warga selama istirahat

- Saat `runState=BREAK`, Auto-Cam memakai dua komposisi yang menyorot warga bergerak di sisi kiri dan kanan arena. Setiap komposisi bertahan 12 detik lalu berpindah dengan easing kamera yang sudah ada.
- Pergantian diturunkan dari `liveSession.elapsedSec` server, bukan timer lokal renderer. Jeda sesi membekukan sisi yang sedang ditampilkan; reconnect memilih sisi dari snapshot waktu sesi terkini tanpa mengubah state istirahat.
- Kamera manual operator dan kamera gift tetap berprioritas. Bila override aktif, shot warga ditangguhkan dan kamera kembali ke komposisi istirahat pada slot sisi yang sedang berlaku setelah override selesai.
- Shot tidak mengubah timer istirahat, target tap/komentar, antrean, fase, atau prioritas audio. HUD tetap memuat progres dan waktu istirahat; peserta yang mengantre tidak dijadikan fokus komposisi.
- Sesudah BREAK, renderer kembali memakai kamera sesuai fase lomba dan aturan Auto-Cam sebelumnya.
- **Sinkronisasi Durasi Ronde (`sessionDurationSec` → `buildSessionConfig`):** bila `sessionDurationSec > 0` diatur oleh operator atau `liveCycle`, `configure()` menyelaraskan `sessionCfg = buildSessionConfig(Math.max(4, Math.round(sessionDurationMs / 60_000)))` agar kurva 4 fase dan oli mengikuti durasi ronde aktual, bukan tetap terpaku pada `durationMinutes` lama.

Kriteria penerimaan tambahan: pasangan shot kiri/kanan harus memiliki target visual berbeda; perpindahan halus; pause tidak memajukan pergantian sisi; override manual/gift menang; setelah override kamera masuk kembali ke sisi yang dihitung dari sesi.

Verifikasi implementasi dengan simulator, tes transisi dan batas waktu, serta UAT dari event LIVE aktual untuk batching like, komentar, dan latensi respons. Pisahkan hasil simulator dari hasil UAT.

## PP08-08 — Mode Tanya Jawab MC berbantuan AI (Local Sidecar)

Mode opsional ketiga pada **Sesi Istirahat** (`sessionBreak.mode = 'mc-qa'`, fase `'break-qa'`) yang mengadopsi arsitektur **100% Local Gemini WebAPI Comment Loop Engine** (`http://127.0.0.1:4981/v1/chat/completions`) tanpa ketergantungan server VM eksternal:

- **Pengumpulan & siklus 3 menit non-blocking:** saat sesi berjalan dan fitur `mc-qa` aktif, komentar penonton masuk ke buffer lokal (`apps/server/mc-qa-core.ts`), disaring dari spam, emoji-only, URL, duplikat per `userId`, *per-user cooldown* (`10` menit default), dan perintah game (`PINANG`, `HADIR`, `KELUAR`, `NAIK`, `LICIN`, `KAPUR`). Orkestrator (`apps/server/mc-qa-orchestrator.ts`) memakai state machine anti-overlap (`IDLE → COLLECTING → DISPATCHING → COOLDOWN / DEGRADED`) dengan *self-scheduling* `180` detik (`60–600` detik) dan *in-flight lock* tanpa menahan gameplay atau pendaftaran antrean.
- **Kurasi 1-Shot & Response Guard backend:** orkestrator mengirim maksimal `20` kandidat komentar beserta **sumber jawaban yang disetujui operator** (`knowledgeSource`) ke sidecar lokal `http://127.0.0.1:4981/v1/chat/completions` (hanya loopback `127.0.0.1`/`localhost`). AI diminta memilih `0` hingga maksimal `3` pertanyaan (`maxRepliesPerCycle`), merapikan pertanyaan tanpa mengubah maksud, dan menulis jawaban lisan singkat. Backend memvalidasi seluruh hasil (bersihkan `<FollowUp/>`/fence, pastikan `selected_id` cocok dengan batch asli, cek `confidence >= minConfidence`, sanitasi `blockedWords`/URL/panjang karakter) sebelum memesan TTS.
- **Sintesis TTS & pemutaran saat istirahat:** saat `dryRunMode = false`, setiap pasangan Q&A valid disintesis menjadi satu klip melalui jalur TTS Panjat Pinang (`apps/server/tts-panjat.ts`) terikat `sessionId` & `panjatScope` (atau dikirim dengan `engine: 'browser'` bila operator memilih SpeechSynthesis browser). Ketika fase `'break-qa'` dimulai — baik karena ambang giliran peserta nyata (`every`) tercapai **maupun** melalui pemicu otomatis *ready-clip* (`triggerReadyQaBreak()`) setelah transisi `handover` selesai saat `sessionBreak.enabled && mode === 'mc-qa'` dan `readyClipCount > 0` (termasuk ketika ruang sedang memakai `autoDemo` karena giliran peserta nyata masih sedikit) — klip yang siap diputar satu per satu tanpa tumpang tindih; renderer menampilkan kartu khusus `.pp-qa-card` 2-tingkat di zona aman `9:16` (baris atas: `💬 @username · i/N` + pertanyaan bersih; baris bawah: `🎙️ MC` + equalizer bicara animasi aktif + teks jawaban), menyalakan animasi bicara saat audio mulai, dan menghentikannya saat klip selesai, gagal, atau dibatalkan. Setelah estimasi durasi seluruh klip Q&A selesai (plus jeda singkat 2 detik) atau waktu istirahat habis, `break-qa` otomatis kembali memanggil peserta berikutnya (`HADIR` → `3–2–1`) tanpa menunggu sisa 60 detik kosong, sambil tetap mempertahankan tombol manual **Lanjut antrean** dan **Perpanjang 15 detik**.
- **Fail-safe, Reactive Auto-Heal, Auto-Roll 3 Jam & Circuit Breaker:** bila sidecar membalas `502 UNAUTHENTICATED` atau `NO_ACTIVE_SESSIONS`, orkestrator memicu 1x *Reactive Auto-Heal* (sync headless lokal) dengan cooldown anti-thrashing `20` menit. Scheduler lokal juga menyegarkan cookie profil aktif setiap `3` jam secara sekuensial (`concurrency = 1`) dan dibersihkan pada `onClose`. Bila sidecar tetap gagal `3` siklus beruntun, *Circuit Breaker* pindah ke `OPEN` (`10` menit) dan gameplay tetap berjalan normal. Bila klip datang terlambat, TTS gagal, istirahat selesai, sesi direset, atau LIVE ditutup, klip lama dibatalkan oleh guard `panjatScope`/`generation` dan tidak pernah ikut diputar pada giliran berikutnya.
- **Kontrol Dashboard:** panel **Tanya Jawab MC (AI Sidecar)** pada Dashboard Panjat Pinang menyimpan konfigurasi di SQLite (`panjat-pinang/mc-qa-v1`) secara live tanpa reset, menyediakan toggle ON/OFF (default OFF), `dryRunMode` (default ON), `idleBanterEnabled` (Mode Hiburan AI Saat Sepi, default ON saat MC-QA aktif), `cacheEnabled` (Database Cadangan Jawaban SQLite, default ON), dropdown **Mode Respon AI (`selectionMode`)** (`balanced` default *Santai & Hiburan*, `questions_only` *Ketat Sumber Jawaban*, `engagement` *Fokus Pancing Obrolan*), input **Topik Terlarang (`blockedTopics`)**, `sidecarUrl` (default `http://127.0.0.1:4981`), waktu pengumpulan **`2–10` menit (`120–600` detik)**, maksimal **`1–5` pertanyaan per siklus**, `knowledgeSource`, tombol **Cek Sidecar**, **Kurasi Sekarang**, dan **Kosongkan Cache** (via `DashboardConfirmDialog`), preview hasil Dry-Run, serta banner peringatan kesiapan LIVE bila `Dry-Run = ON`, `TTS = OFF`, atau mode istirahat belum disetel ke `mc-qa`.
- **Mode Respon AI, Kurasi On-Demand & Database Cadangan Jawaban (`PP08-08-V2`):**
  - Mode default `balanced` (*Santai & Hiburan*) menjadikan `Knowledge Source` acuan utama untuk pertanyaan aturan/jadwal, sekaligus mengizinkan Gemini menanggapi pertanyaan santai/curhat/hiburan penonton dengan gaya MC 17-an yang hangat dan FYP-Safe (bebas `blockedTopics`/`blockedWords`/URL).
  - Bila fase `'break-qa'` dimulai sementara `readyClipCount === 0` namun `bufferCount > 0` (atau `idleBanterEnabled = true`), backend menjalankan **Kurasi On-Demand** secara non-blocking lalu memutar klip yang dihasilkan di sesi `'break-qa'` yang sama agar sesi istirahat tidak terlewat kosong.
  - Tabel SQLite lokal `mc_qa_cache(id, game_id, question_norm, tokens_json, question_clean, reply_text, mode, hit_count, created_at, last_used_at)` menabung pasangan pertanyaan & jawaban valid (bebas `@username` spesifik). Sebelum menghubungi Gemini Sidecar, orkestrator mencocokkan komentar baru terhadap `mc_qa_cache` memakai kemiripan token lokal (*Jaccard* `>= 0.65`) dengan rem LRU `15` menit; bila cocok (*cache hit*), jawaban langsung disintesis ke TTS tanpa memanggil Gemini WebAPI dan tetap berfungsi sebagai cadangan saat Sidecar offline / *Circuit Breaker OPEN*.
- **Mode Hiburan AI Saat Sepi (`idleBanterEnabled`) & Fallback Lokal SQLite (`MC_ENTERTAIN_IDLE`, `PP-ANTISTATIC-V2`):** bila siklus 3 menit selesai dengan `0` komentar valid di buffer dan `idleBanterEnabled = true`, orkestrator mengirim 1-shot prompt hiburan ke sidecar lokal menggunakan konteks arena aktif (fase/cuaca/oli), rotasi 4 tema (*Pantun 17-an*, *Tebak-tebakan Ringan*, *Komentar Spontan Arena*, *Sapaan Hangat Penonton*), dan memori anti-ulang 5 topik terakhir. Output wajib lulus *Response Guard* FYP-Safe (`<= 180` karakter, tanpa URL/hard-sell/kata terlarang), menghasilkan maksimal `1` klip TTS MC, dan tampil di kartu `.pp-qa-card` dengan label topik jujur (`🎭 MC 17-an · <Tema>`) tanpa memalsukan `@username` penonton. Bila sidecar offline (`fetch failed`), cooldown, atau *Circuit Breaker* `OPEN` sementara `idleBanterEnabled = true`, orkestrator otomatis memicu fallback bank lokal SQLite **`MC_ENTERTAIN_IDLE`** agar audio hiburan tetap hidup dan tahan offline.
- **Anti-Loop NPC (`npc-pacing.ts`), Self-Tap Boost (`like-fuel.ts`), & Intro Alur 15 Detik (`MC_INTRO_RULES`):** saat `antre === 0` dan pemanjat adalah bot demo (`demo-*`), profil target ketinggian & ritme divariasikan anti-repeat (`3.5m / 7.5m / 11.5m / 13.8m`) agar tidak mengulang loop identik 27 detik di pangkal tiang; saat penonton aktif chat, pacing oli memberi peluang realistis menuju `WIN_SUMMIT`. Tap layar (`LIKE`) dari pemilik avatar aktif (`e.user.id === climber.id`) mendapat **Self-Tap Boost** (`+0.15m/5 tap`, cap `0.75m/dtk`) sedangkan penonton lain mendapat **Supporter Tap** (`+0.08m/5 tap`, cap `0.48m/dtk` + kikis oli ringan), seluruhnya masuk ke `boostFeed` (4 pil simultan). Pada 15 detik pertama sesi baru dimulai, MC otomatis memutar `MC_INTRO_RULES` 1× dari SQLite untuk menjelaskan alur main kepada penonton.
- **Layanan Local Gemini Sidecar & Cookie Harvester (`services/gemini-sidecar/`):**
  - Terisolasi di `services/gemini-sidecar/` (tidak masuk `packaging/stage.ts` maupun `LivePlay-Setup-*.exe` publik).
  - Seluruh data privat (`chrome-profiles/prof_XX/`, `cookies/profile_XX.txt`, `profiles.json`) disimpan di `%LOCALAPPDATA%\.liveplay\gemini-sidecar\` — nol kredensial di repositori Git.
  - FastAPI (`local_server.py`) hanya bind ke `127.0.0.1:4981` dengan endpoint `GET /v1/health`, `POST /v1/cookies/reload`, dan `POST /v1/chat/completions` (`200`, `400`, `502 NO_ACTIVE_SESSIONS`/`UNAUTHENTICATED`, `504 TIMEOUT`).
  - `GeminiSessionManager` (`gemini_session_manager.py`) menjaga 1 `GeminiClient` persisten per akun terdeduplikasi (`sha256("psid:" + psid)`), `asyncio.Lock` per akun, folder watcher 3 detik (debounce 0,75 detik), *atomic reload* (menolak file cookie rusak tanpa membunuh sesi lama), dan *round-robin failover*.
  - Playwright Cookie Harvester (`cookie-harvester/extract-gemini-cookies.mjs` & `sync-gemini-cookies.mjs`) berjalan sekuensial (`concurrency = 1`), menyaring cookie ketat (pertahankan `__Secure-1PSID`/`__Secure-1PSIDTS` dan pelengkap `.google.com`, buang `__Host-*` & `COMPASS`), memeriksa DOM auth (`hasAccountChip && !hasSignInBtn`), dan menulis atomik format Netscape 7-kolom (`.tmp_*` → `renameSync`).

## Implementasi dan bukti

Tes transisi tersedia di `tests/panjat-session-control.test.ts`, integrasi entry point dan tiket di `tests/panjat-session-integration.test.ts`, bank dan pembatalan TTS di `tests/panjat-session-audio.test.ts`, serta prioritas dan komposisi kamera BREAK di `tests/panjat-renderer.test.ts`. Browser alur Dashboard dan overlay menggunakan `node scripts/test-panjat-session.mjs`. Audit interaksi memakai `node scripts/audit-interactions.mjs panjat-pinang` dengan fixture TikFinity sintetis. Hasil simulator dan fixture koneksi disimpan pada STATUS serta dibedakan dari UAT LIVE aktual.

Lihat [rencana dan radius dampak](../../plans/plan-panjat-pinang-srs08.md).
