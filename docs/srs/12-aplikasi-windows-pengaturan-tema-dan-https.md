# SRS 12 — Aplikasi Windows, Pengaturan Dashboard, HTTPS Lokal, dan Tema

> **Status: IMPLEMENTASI BERTAHAP.** Tab global Pengaturan Aplikasi dan tema Dashboard Terang/Gelap tersedia. Dua source launcher kini terpasang pada satu Setup: Operator tanpa console dan Dev terminal. `npm run build:setup` lulus dengan Inno Setup 6.7.3; pipeline juga men-smoke launcher Operator untuk server readiness dan shutdown. Tes install/upgrade/uninstall/shortcut belum dilakukan. Audit seluruh kontrol, semua modal, ukuran lain/zoom, GenericGameWorkspace, dan UAT tema masih terbuka. Setup HTTPS masih TARGET. Rencana audit UI/UX ada di [plan audit Dashboard](../plans/plan-audit-ui-ux-tema-dashboard.md); rencana produk/installer ada di [plan aplikasi Windows](../plans/plan-aplikasi-windows-pengaturan-https-tema.md). ID produk terkait: `P27`; kebutuhan sistem: `S30`; transport HTTPS runtime tetap mengikuti `S20`.

## Sumber kode aktual dan selisih

- `packaging/release-folder.mjs` tetap menghasilkan folder rilis portable dan menjalankan check/build/test. Opsi `--setup` (perintah `pnpm build:setup`) menambahkan compile Inno Setup dari payload yang sama; `pnpm build:release` tidak mensyaratkan ISCC.
- `packaging/windows/LivePlay.iss` memasang payload Node 24 x64 secara per-user ke `%LOCALAPPDATA%\Programs\LivePlay`, membuat shortcut Start Menu/Desktop, dan menawarkan launch setelah setup. Metadata versi/file version berasal dari manifest; output setup mendapat `SETUP-SHA256.txt`.
- Setup tetap satu installer `.exe`, tetapi source memiliki dua entrypoint: `LivePlay.Operator.exe` (WinForms GUI-subsystem) dan `Start LivePlay.cmd` (Dev/terminal). Shortcut Start Menu/Desktop dan post-install menjalankan Operator; shortcut tambahan **LivePlay Dev (Terminal)** tetap menjalankan `.cmd`. Build Setup terbaru lulus; clean install belum dibuktikan.
- `packaging/release-folder.mjs --setup` mengompilasi launcher Operator melalui compiler C# .NET Framework yang tersedia pada Windows build host. Launcher memerlukan .NET Framework 4.5+ pada PC target; Inno Setup menolak pemasangan bila Release key prasyarat tidak memenuhi batas. Executable launcher kecil dan tidak membundel runtime .NET kedua.
- Operator menjalankan `node.exe apps/server/cli.ts --no-open` dengan `PORT=3210`, menunggu `/health`, lalu membuka Dashboard. Port bentrok tidak memicu fallback ke port lain. Stdout/stderr disimpan di `%LOCALAPPDATA%\.liveplay\logs`; file aktif dibatasi 2 MB dan maksimal lima file disimpan. Close meminta shutdown lewat named pipe random per-run dengan satu pesan tetap `shutdown`; bila proses belum berhenti setelah 10 detik, `taskkill /T /F` menutup child tree lalu `Process.Kill()` menjadi fallback terakhir.
- CLI hanya membuka Dashboard otomatis bila `stdin` dan `stdout` TTY interaktif. Menyembunyikan jendela `.cmd` saja tidak memenuhi mode Operator: prompt tidak dapat dipakai dan output/error tidak punya tujuan yang bisa dilihat.
- `packaging/installer-config.ts` memilih compiler melalui `INNO_SETUP_COMPILER` atau path standar Inno Setup 6/7 dan memetakan semver LivePlay ke metadata file version Windows. Inno Setup 6.7.3 berhasil mengompilasi source; `VersionInfoProductVersion` menggunakan versi numerik file Windows yang diturunkan dari versi manifest.
- `packaging/windows/LivePlay.iss` memakai `liveplay.ico` untuk Setup/Uninstall, icon executable dan shortcut; `wizard-small.png` untuk sudut wizard. `scripts/build.mjs` menyalin `apps/dashboard/favicon.ico` ke `dist` dan HTML Dashboard menautkannya; runtime menyajikan `/favicon.ico`. Tidak ada art portrait 164:314, jadi wizard memakai artwork besar bawaan. Asal/hash tercatat di `packaging/windows/assets/ASSET-SOURCES.md`; tampilan DPI masih UAT.
- `packaging/stage.ts` mengemas runtime secara allowlist, termasuk `apps/server/local-https.ts`; skrip `scripts/setup-local-https.mjs` dan `mkcert` belum masuk paket.
- `scripts/setup-local-https.mjs` memerlukan `mkcert` di PATH, melakukan `mkcert -install`, lalu menulis `certs/localhost.pem` dan `certs/localhost-key.pem` di root proyek.
- `apps/server/local-https.ts` membaca pasangan cert/key pada startup dan fallback ke HTTP jika tidak ada atau invalid. `LIVEPLAY_LOCAL_HTTPS=0` dapat memaksa HTTP.
- `apps/dashboard/index.tsx` menampilkan tab global Pengaturan Aplikasi tanpa bergantung pada game aktif. `apps/dashboard/app-settings.tsx` menawarkan tema Terang/Gelap dan placeholder HTTPS yang menyatakan setup belum tersedia.
- `apps/dashboard/dashboard-theme.ts` membaca/menyimpan preferensi `liveplay:dashboard-theme` di localStorage dan memakai Terang sebagai fallback. `apps/dashboard/theme.css` menyediakan styling gelap untuk Dashboard; audit semua panel, notifikasi, modal dan focus belum selesai.
- `tests/local-https.test.ts` meliputi fallback, pasangan cert invalid, pemaksaan HTTP, serta validasi origin. `tests/dashboard-theme.test.ts` dan browser E2E memeriksa pilihan tema, persistensi reload, dan cakupan yang tidak menyentuh iframe game. Tes kontrak installer memeriksa konfigurasi staging dan metadata; tes otomatis install/upgrade/uninstall belum tersedia.
- Referensi installer pemilik `D:\INTISARI_SHORTMOVIE\installer.iss` memakai pemasangan per-user (`PrivilegesRequired=lowest`), aset `logo.ico`, `wizard.bmp` 164×314 dan `wizard_small.bmp` 55×55, shortcut desktop opsional, serta run-after-install. Payload-nya PyInstaller; pola itu bukan bentuk payload LivePlay.

## S30-01 — Installer aplikasi Windows

### Implementasi source dan build (install dan UAT masih menunggu)

1. `build:setup` menyediakan satu `LivePlay-Setup-vX.X.X.exe` untuk Windows x64. Installer bukan aplikasi harian; source sudah mendefinisikan Operator tanpa terminal dan Dev terminal.
2. Installer memakai Inno Setup, memasang ke `%LOCALAPPDATA%\Programs\LivePlay\`, membuat shortcut Desktop, dan membundel Node.js 24 x64 portable sebagai runtime sidecar.
3. Skrip sumber Inno Setup berada di `packaging/windows/LivePlay.iss`. `npm run build:setup` menggunakan `packaging/release-folder.mjs --setup`; compiler menerima payload dan versi dari manifest rilis lalu menghasilkan `LivePlay-Setup-vX.X.X.exe` serta `SETUP-SHA256.txt` di folder release.
4. Source pemilik dipakai langsung: Setup/Uninstall, executable dan shortcut menggunakan `liveplay.ico`; Dashboard menggunakan favicon yang sama; gambar wizard kecil memakai PNG 256×256. Wizard image besar tetap bawaan Inno karena pack tidak menyertakan panel 164:314. File source/hash ada di `packaging/windows/assets/ASSET-SOURCES.md`.
5. Berkas build mempunyai manifest versi/hash. Artefak tidak boleh menyertakan `.env`, token, SQLite pengguna, logs, recordings, atau private key sertifikat.
6. Update mempertahankan database, preset, bank dialog, sertifikat lokal dan preferensi. Uninstall tidak menghapus data/cert user tanpa pilihan eksplisit.
7. Alur compiler menerima payload hasil `release-folder.mjs` dan metadata manifest sebagai input; sumber file tidak mengacu `dist\intisariShortMovie` atau struktur PyInstaller aplikasi lain. Versi Setup dan `VersionInfo*` diambil dari versi rilis yang sama.
8. Installer tidak menjalankan instalasi VC++ redist atau dependency lain tanpa bukti kebutuhan LivePlay. `[Run]` menawarkan Operator setelah install; HTTPS CA setup tidak otomatis berjalan saat install dan tetap memerlukan aksi operator terpisah.
9. Update/uninstall hanya menghapus file aplikasi yang dimiliki paket. Direktif cleanup legacy harus berupa daftar path eksplisit dan tidak boleh menghapus `%LOCALAPPDATA%\.liveplay`; hindari penghapusan recursive `{app}` tanpa jaminan folder itu steril dari file operator.

### Implementasi source — dua mode launcher aplikasi (build/UAT belum terverifikasi)

1. Satu installer `LivePlay-Setup-vX.X.X.exe` memasang dua mode aplikasi; jangan membuat dua installer penuh dengan payload duplikat.
2. **LivePlay Dev (Terminal):** console terlihat, log server realtime dan prompt CLI aktif. Menutup terminal mengirim shutdown tertib. Ini jalur diagnosis/dev.
3. **LivePlay (Operator):** executable Windows tanpa console menjadi parent/manager server, membuka Dashboard saat server siap, memberi status startup/error, dan menyediakan stop/keluar tertib serta akses log di `%LOCALAPPDATA%\.liveplay\logs`.
4. Mode Operator mengalihkan stdout/stderr ke log lokal yang dibatasi aksesnya dan tidak mencatat token operator, private key, atau kredensial. Startup gagal harus tampil dalam launcher walau server tidak pernah siap.
5. Hanya mode Dev menerima perintah terminal. Mode Operator memakai UI Dashboard atau kontrol launcher yang telah ditetapkan; tidak boleh membuat endpoint shell/CLI arbitrer.
6. Shortcut `LivePlay` dan post-install default meluncurkan mode Operator; shortcut `LivePlay Dev (Terminal)` meluncurkan mode console. Kedua mode memakai payload/runtime dan user-data yang sama tanpa menjalankan dua server bersamaan.

**Bukti lokal:** `npm run build:setup` lulus setelah memasukkan kedua launcher. Pipeline menjalankan TypeScript check, build, semua unit test, portable smoke, compile launcher, smoke start/readiness/shutdown, dan Inno Setup. `LivePlay.Operator.exe --smoke` hanya lulus bila server health-ready lalu berhenti lewat named pipe dalam batas waktu.
**Belum dibuktikan:** startup error/port conflict UI, batas/rotasi log, mode Dev setelah install, shortcut, clean install/upgrade/uninstall, dan UAT.

### Kriteria penerimaan launcher

- Build membuat satu installer dan kedua entrypoint; installer membuat shortcut bernama jelas dan menjalankan mode Operator setelah install bila opsi launch dipilih.
- Mode Dev menampilkan log dan menerima prompt; mode Operator tidak menampilkan terminal, membuka Dashboard setelah readiness, serta menampilkan alasan bila startup gagal.
- Stop/close menutup server sesuai urutan, menutup child yang dimiliki tanpa proses yatim, dan tidak mengganggu server lain/port yang sudah dipakai.
- Log Operator berada di user-data, punya batas/rotasi yang ditentukan, dan tidak memuat rahasia.
- Kedua mode lulus smoke test Windows x64, clean install/update/uninstall, serta retensi data `%LOCALAPPDATA%\.liveplay`.

### Kriteria penerimaan

- Instalasi bersih Windows x64 membuat shortcut yang menjalankan aplikasi.
- Build menghasilkan satu Setup `.exe` repeatable; identitas ikon tampil pada Setup/Uninstall dan shortcut, sedangkan aset wizard tampil benar pada DPI yang diuji atau memakai fallback bawaan bila aset opsional belum disediakan.
- Upgrade tidak merusak data lokal; uninstall memisahkan aplikasi dari data user.
- Payload, versi, shortcut dan lifecycle menjalankan aplikasi cocok dengan manifest LivePlay; update/uninstall tidak menghapus database, token operator, sertifikat atau preferensi di user-data.
- Instalasi dapat diuji pada akun admin dan akun standar dengan petunjuk elevasi yang benar.

## S30-02 — Setup HTTPS lokal satu kali

### TARGET

1. Tab **Pengaturan Aplikasi** menampilkan transport runtime saat ini (`HTTP` atau `HTTPS`) serta status setup (`Belum dipasang`, `Sedang disiapkan`, `Siap—perlu mulai ulang`, `Aktif`, `Gagal`). Keberadaan cert file saja tidak berarti listener sudah HTTPS.
2. Aksi **Pasang sertifikat HTTPS lokal** hanya dapat meminta helper aplikasi menjalankan operasi allowlisted `install-local-https`. Dashboard tidak menjalankan command, path, executable, atau argumen arbitrer.
3. Helper menggunakan mkcert/runtime yang sudah diverifikasi dan meminta UAC hanya untuk memasang trust CA. Setup sukses membuat sertifikat SAN untuk `127.0.0.1`, `localhost`, dan `::1`.
4. Operasi idempotent: retry dengan CA/cert valid melaporkan siap tanpa memasang ulang atau mengganti cert tanpa alasan. UAC cancel, dependency missing, trust store salah akun, cert invalid, atau proses gagal dilaporkan sebagai gagal; tidak boleh mengklaim sukses.
5. Cert dan private key berada di user-data lokal (`%LOCALAPPDATA%\.liveplay\certs`) dengan izin hanya untuk akun pengguna. Tidak ditulis di Program Files atau repository. Perilaku migrasi cert legacy dari folder `certs/` dijelaskan sebelum transisi.
6. Setup tidak merestart server secara paksa ketika sesi berjalan. Setelah sukses, status `Siap—perlu mulai ulang`; listener hanya menjadi `Aktif` setelah proses server baru memuat pasangan cert valid.
7. API/IPC setup hanya loopback dan terikat otorisasi operator/aplikasi. Tidak diekspos melalui tunnel. Helper memvalidasi path tujuan dan tidak menerima input bebas dari UI.
8. Setup ulang tidak mencabut Root CA atau menghapus cert otomatis. Pencabutan/penghapusan trust harus menjadi alur uninstall/perbaikan terpisah dengan konfirmasi dan hak admin.

### Kriteria penerimaan

- HTTP fallback tetap berjalan jika setup belum dilakukan atau cert rusak.
- Pada Windows target, sertifikat dipercaya oleh akun dan browser/CEF yang membuka LivePlay; keberhasilan server HTTPS saja tidak membuktikan kepercayaan CEF.
- Setup satu kali tidak meminta UAC lagi saat aplikasi sehari-hari dibuka. Bila cert/trust hilang, status dan tindakan perbaikan menjelaskan kebutuhan elevasi.
- UAC batal, mkcert tidak ada, cert parsial, retry, dan server yang sudah HTTPS semua diuji.

## S30-03 — Tab Pengaturan Aplikasi

### Implementasi saat ini

- Tab global **Pengaturan Aplikasi** tersedia di sidebar untuk seluruh pilihan game.
- Panel **Tema Dashboard** menyediakan pilihan Terang/Gelap yang langsung diterapkan dan dipulihkan dari localStorage setelah reload.
- Panel **HTTPS Lokal** baru berisi status **Belum tersedia** dan petunjuk ke pengaturan link. Belum ada tombol setup, status listener, helper, atau UAC.

### TARGET

- Tab global tetap muncul tanpa tergantung game terpilih.
- Bagian HTTPS menunjukkan status yang dapat dibedakan dari pilihan `linkMode`; `local-https` sebagai pilihan link tidak menyatakan listener/trust aktif.
- Tindakan setup memiliki feedback busy/sukses/gagal dan tidak mengubah aturan gameplay, sesi, mode sumber, atau jadwal LIVE.
- Status tidak menampilkan private key, isi cert, token operator, atau kredensial.
- Perubahan tab tidak menggeser/mengubah makna tab game yang sudah ada.

### Kriteria penerimaan

- Pengaturan dapat dibuka untuk Warung Bakso, Panjat Pinang, serta generic game.
- Pergantian game tidak menghilangkan status HTTPS atau preferensi tema.
- Kontrol setup nonaktif bila runtime/helper tidak tersedia dan menampilkan alasan yang aman.

## S30-04 — Tema terang dan gelap Dashboard

### Implementasi saat ini

- Pilihan Terang/Gelap, default Terang, penyimpanan lokal browser, penerapan langsung, dan pemulihan reload sudah diterapkan.
- Tema diarahkan ke Dashboard operator dan tidak masuk ke iframe preview/game.
- `tests/dashboard-theme.test.ts` memeriksa preferensi tema, scope CSS, tombol umum, tombol S.A.N.J.U.N.G., TTS dan disabled. `scripts/browser.mjs` mengukur rasio tombol terlihat termasuk stop warna gradient pada setiap tab Warung Bakso dan Panjat Pinang di kedua tema; tes juga membuka modal jadwal LIVE, Setup Azure, dan konfirmasi bank, serta memeriksa metadata koin/TTS dan isolasi iframe.
- E2E lokal membuktikan semua tombol yang disweep memenuhi rasio teks 4.5:1 pada kedua tema. Sweep menemukan lalu memperbaiki tombol `Simpan Saja` dan `Muat Suara` pada modal Setup Azure. `pnpm test` lulus 695/695 dengan `LIVEPLAY_LOCAL_HTTPS=0`; override diperlukan karena sertifikat dev lokal di mesin tidak dipercaya Node test fetch. `pnpm check`, `pnpm build`, dan `pnpm e2e` juga lulus.
- Audit semua kontrol selain tombol, dialog/notifikasi/error yang belum dibuka, viewport selain 390 px/zoom, GenericGameWorkspace, screenshot before/after, dan UAT pemilik masih terbuka. Tes kontras ini membuktikan tombol yang terukur dan focus ring pada target keyboard, bukan seluruh teks atau permukaan.

### TARGET

1. Sediakan dua pilihan eksplisit: **Terang** dan **Gelap**. Bawaan awal `terang` menjaga pengalaman lama.
2. Simpan pilihan di `localStorage` browser/operator, bukan preset game, SQLite runtime, data penonton, atau setting LIVE. Terapkan segera dan pulihkan saat reload.
3. Tema berlaku ke seluruh Dashboard: header, sidebar, panel, kartu, modal, tombol, input/select, tabel, badge, status, pesan sukses/error, focus ring dan scrollbar.
4. Permukaan Preview 9:16 dan halaman `/game` tidak ikut berubah tema karena tema mengatur alat operator, bukan permainan siaran.
5. Kedua tema mempertahankan rasio kontras teks/kontrol dan indikator state. Pilihan tidak boleh mengandalkan warna saja.
6. Sistem visual menetapkan hierarki teks dan peran semantik tombol yang konsisten. Teks isi umum tidak kurang dari 14 px; metadata padat tidak kurang dari 12 px. Warna final termasuk opacity harus memenuhi WCAG 2.2 AA: teks normal 4.5:1, teks besar 3:1, dan komponen/fokus non-teks 3:1.
7. Panel dan dialog lintas Warung Bakso, Panjat Pinang, serta `GenericGameWorkspace` mengikuti token tema bersama; tidak ada aturan global yang meregangkan checkbox/radio/range atau mewarnai iframe game.
8. Tombol utama, sekunder, aman, destruktif dan disabled mempunyai state hover, active, keyboard focus, serta disabled yang terlihat dan terbaca. Aksi tombol tidak berubah karena audit styling.

### Kriteria penerimaan

- Terang tetap sama secara visual dengan tampilan sekarang.
- Gelap berlaku tanpa reload; reload dan perpindahan game tetap memakai pilihan terakhir.
- Semua tab dan dialog tetap terbaca serta focus-visible jelas dalam kedua mode.
- Matriks seluruh tab/panel/modal lintas game dan viewport yang didukung punya bukti visual; pemeriksaan kontras dan tes aksi keyboard/pointer terkait lulus.
- Browser storage kosong, rusak, atau tidak tersedia jatuh ke tema Terang tanpa menghalangi Dashboard.

## Matriks verifikasi TARGET

| Domain | Bukti yang dibutuhkan |
|---|---|
| Dashboard/theme | tes preferensi persist, lintas game/tab, storage failure, semua kontrol/dialog di dua tema, browser E2E |
| Transport/setup | tes state status, cert pairing, SAN, expiry, UAC cancel/fail, repeat setup, server restart dan HTTP fallback |
| Installer | packaging allowlist, manifest hash, Windows clean install/update/uninstall, akun standar/admin, Node/mkcert dependency path |
| LIVE Studio | UAT perangkat membuktikan root trust pada CEF, `https://127.0.0.1:<port>/game.html` dan `wss://` setelah setup satu kali |

Semua hasil simulator/otomasi harus dibedakan dari UAT Windows pemilik dan TikFinity/LIVE nyata. Sampai tes implementasi lulus, butir di dokumen ini tetap TARGET.
