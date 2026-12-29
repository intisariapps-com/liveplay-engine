# Panduan melanjutkan LivePlay
Mulai dari README.md dan bagian terbaru docs/STATUS.md. Baca bagian terkait di docs/PRD.md dan docs/SRS.md sesuai tugas. Tidak perlu riwayat chat. Instruksi terbaru pemilik menentukan tujuan. PRD menyatakan kebutuhan, SRS menyatakan desain dan STATUS mencatat progres. Periksa kode dan tes untuk kemampuan aktual. Catat selisih sebelum memperbarui klaim.

Kerjakan pekerjaan berikutnya dari STATUS sesuai urutan dependensi. Pertahankan perubahan pengguna. Pisahkan logika game dari core dan format vendor dari SDK. Gunakan simulator untuk pengujian lokal. Jangan masukkan kredensial, data penonton nyata atau media referensi ke repositori.

Setiap serah terima harus memperbarui STATUS dengan bagian yang selesai, ID kebutuhan terkait, file utama, perintah dan hasil tes, keterbatasan dan satu langkah berikutnya beserta syarat lulus. Catat alasan dan dampak keputusan baru. Jika kontrak berubah, perbarui SRS, versi dan tes terkait. Jika tujuan berubah, sinkronkan PRD. Jangan tandai target selesai tanpa bukti. Serahkan commit dan tautan berkas sumber untuk dijalankan langsung dari repo; jangan membuat ZIP atau paket portabel kecuali pemilik memintanya secara khusus.

## Skill wajib sesuai pekerjaan
Gunakan petunjuk di .agents/skills/<nama>/SKILL.md sesuai cakupan berikut. Bila klien tidak mendeteksi skill, baca berkas yang relevan langsung. Jangan memuat semua skill tanpa kebutuhan.

- token-efficiency untuk setiap tugas. Pilih konteks minimum, simpan hasil tes ringkas dan perluas hanya saat perlu.
- coding-standards dan test-driven-development saat mengubah kode atau perilaku.
- git-workflow dan code-review untuk setiap perubahan sebelum commit dan saat integrasi.
- multi-agent-workflow untuk koordinasi paralel bila tugas independen dan delegasi diizinkan.

Untuk pindah komputer atau cek prasyarat, lihat docs/LOCAL.md. Periksa branch di awal. Jangan gabungkan pekerjaan lokal lain secara otomatis.

## Wajib commit dan push setiap perubahan
Pemilik mengizinkan commit dan push rutin ke repo privat intisariapps-com/liveplay-engine. Segera setelah setiap perubahan proyek oleh agen, sekecil apa pun, termasuk dokumentasi, konfigurasi dan tes, tinjau diff, jalankan pemeriksaan yang relevan, commit berkas terkait dan push ke branch kerja di origin. Jangan menunggu akhir sesi atau milestone. Jangan sertakan rahasia atau perubahan pengguna yang tidak terkait.

Setelah setiap push, cocokkan git rev-parse HEAD dengan git ls-remote origin pada branch tersebut. Periksa git status termasuk berkas baru sebelum serah terima. Laporkan branch dan hash terverifikasi. Jika gagal, perbaiki dan coba lagi tanpa force push. Jika tetap terblokir, jelaskan penyebab, hash dan perubahan yang masih lokal. Jangan menyatakan sinkron sebelum terverifikasi.

## Multi-agent, TDD, build Windows lokal dan UAT
Koordinator menetapkan kontrak dan area berkas tiap agen. Gunakan `main` sebagai branch dasar utama yang stabil. Untuk setiap fitur baru, refactor, atau tugas paralel, gunakan branch kerja terpisah dari `origin/main` (dan worktree bila perlu). Tulis tes perilaku dahulu, amati kegagalan, implementasikan lalu uji ulang. Koordinator menguji integrasi di Windows lokal: `pnpm check`, `pnpm test`, `pnpm build`, tes browser yang relevan, dan `npm run build:release` bila membuat kandidat rilis. Jangan memanggil perintah pemantauan workflow GitHub atau mengandalkan GitHub Actions; GitHub dipakai untuk menyimpan kode, commit, branch dan PR. **DILARANG langsung merge branch fitur/sementara ke `main` dan DILARANG menghapus branch sementara (lokal maupun remote `origin`) secara otomatis**, karena pemilik dapat sedang mengerjakan tugas atau fitur lain di branch berbeda dengan dasar awal `main`. Push seluruh commit terverifikasi ke branch kerja (`origin/<nama-branch>`); merge ke `main` dan/atau penghapusan branch hanya boleh dilakukan setelah seluruhnya dipastikan stabil, telah diuji coba oleh pemilik (UAT), dan ada perintah eksplisit dari pemilik. Bedakan hasil simulator lokal dari UAT perangkat pemilik.

Lanjutkan fase yang dependensinya siap tanpa meminta izin rutin. Koordinator memperbarui STATUS saat serah terima. Sisakan UAT pengguna untuk kandidat rilis terintegrasi dengan daftar uji manual. Jangan menyatakan koneksi LIVE atau kompatibilitas Windows lulus tanpa bukti.

## Multi-game (`gameId`), perintah CLI & rekaman evaluasi AI
Setiap game wajib didaftarkan di `games/registry.ts` dengan `gameId` unik (`^[a-z0-9-]+$`, default `warung-bakso`), kunci SQLite `<gameId>/v1` serta `<gameId>/audio-v1`, dan dilayani melalui `/game` maupun `/game/<gameId>`. Jangan menambah hardcode nama game tunggal di `apps/server`.

- **Argumen CLI (`pnpm start` / `npm run start:tunnel`)**: mendukung kata kunci maupun flag `[gameId|--game=<id>]`, `startGame|--autostart` (otomatis `ready → running`), `open|--open` / `--no-open` (buka dashboard pribadi mode `--app` hanya pada TTY interaktif; bawaan `npm run start:tunnel` tidak membuka browser otomatis demi hemat CPU), `copy|--copy` (salin URL tunnel `/game` ke clipboard Windows), `evalChat|--eval-chat` / `--no-eval-chat` (bawaan aktif mencatat log komentar anonim ke `logs/`), dan `tikfinity|--mode=tikfinity` (opsional eksplisit; mode bawaan tanpa argumen wajib tetap `simulator`). Tersedia pintasan `npm run start:live`.
- **Perintah terminal interaktif**: `mulai`, `jeda`, `lanjut`, `reset`, `status`, `eval` (`eval on` / `eval off`), `link`, `tunnel`, `bersih`, `bantuan`, `Ctrl+C`. Folder `logs/` (sama seperti `recordings/`) hanya untuk evaluasi lokal dan dilarang di-commit ke Git.
- **Rekaman evaluasi visual AI (`npm run record:eval [gameId]` atau tombol `Rekam (AI)` di Dashboard)**: menjalankan `node scripts/record-eval.mjs` (Playwright Chromium `9:16` tanpa popup izin) atau merekam pratinjau interaktif beserta audio/TTS melalui `POST /api/recording` (khusus loopback + mode `simulator`) ke `recordings/<gameId>/latest-eval.webm`. Folder `recordings/` hanya untuk evaluasi lokal oleh AI/pengembang dan dilarang di-commit ke Git.
- **Audit interaksi end-to-end permanen (`npm run audit:interactions [warung-bakso|panjat-pinang] [--json]`)**: menjalankan `scripts/audit-interactions.mjs` (Mock TikFinity WS `port: 0` → LivePlay Server `port: 0` → Playwright Chromium `9:16`) untuk memvalidasi seluruh trigger chat, emote, vote cuaca, sosial, gift, DOM/3D, dan anonimitas `chat-eval-*.jsonl` tanpa mengganggu server LIVE. Gunakan perintah ini untuk validasi ulang sebelum merilis perubahan interaksi/game baru — jangan menulis ulang mock TikFinity sementara.

## Protokol Audit Dampak Perubahan (`CHANGE-IMPACT-GATE`)
Setiap kali mengubah state, konfigurasi, kontrak API, katalog, atau elemen UI, agen **WAJIB** menjalankan audit dampak 4 langkah sebelum commit:
1. **Peta Radius Dampak 6 Lapisan (Sebelum Edit):** telusuri seluruh produsen dan konsumen simbol/fitur terkait di (a) Kontrak/Tipe (`packages/game-sdk`, `games/registry.ts`, `apps/dashboard/config.ts`), (b) Server & Persistensi (`apps/server`, `packaging/stage.ts`), (c) Klien/Transport (`packages/client`, WS, cache), (d) Seluruh Konsumen UI (panel utama, header, sidebar, **Pratinjau 9:16** `Salin`/`Buka game`/kamera, serta modal terkait seperti Jadwal Siklus LIVE), (e) Paritas Multi-Game (`warung-bakso`, `panjat-pinang`, `GenericGameWorkspace`), dan (f) Tes & Dokumen (`tests/`, `docs/SRS.md`, `docs/STATUS.md`).
2. **Sinkronisasi Seketika (*Zero Polling Lag*):** setiap mutasi pengaturan di Dashboard (`POST /api/*`) wajib segera memperbarui state `operator` di induk Dashboard agar seluruh konsumen UI lain ikut berubah seketika tanpa menunggu polling 3 detik.
3. **Verifikasi Lintas-Lapisan:** wajib lulus `tsc --noEmit`, `node scripts/build.mjs`, unit test terkait, dan `tests/packaging.test.ts` bila menyentuh berkas runtime.
4. **Audit Residu (*Zero Orphaned Consumer*):** pastikan tidak ada tautan, tombol, dropdown lama, label usang, atau `gameId` lain yang tertinggal sebelum commit & push.
5. **Proteksi Gaya Kontrol Form CSS (*Anti-Stretched Input*):** dilarang menulis selektor lebar penuh generik seperti `.settings input { width: 100% }` tanpa `:not([type=checkbox]):not([type=radio])` agar kotak centang/radio tidak pernah melebar merusak tata letak UI; wajib dijaga oleh tes CSS di `tests/dashboard-multigame.test.ts`.
