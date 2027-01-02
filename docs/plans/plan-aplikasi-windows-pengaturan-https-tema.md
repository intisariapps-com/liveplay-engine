# Plan Aplikasi Windows LivePlay — Installer, HTTPS Lokal, dan Tema

**Status:** BERTAHAP. Tab Pengaturan, tema Terang/Gelap, tombol setup HTTPS lokal, route loopback ber-token, helper mkcert terpin, validasi cert, ACL direktori user-data, status `needs-restart`, dan launcher Dashboard WebView2 sudah diimplementasikan. `build:setup` lulus; instalasi, trust browser/CEF, dan UAT pemilik masih terbuka. Audit tema penuh serta install/upgrade/uninstall juga tetap terbuka.

## Tujuan

Berikan operator satu aplikasi Windows yang dapat dipasang, dibuka dari shortcut, dan dikonfigurasi dari Dashboard. Tab **Pengaturan Aplikasi** menyediakan status/setup HTTPS lokal dan tema terang/gelap. Setup berjalan sebagai akun operator aktif tanpa elevasi otomatis; trust CA mengikuti akun Windows yang menjalankan LivePlay.

## Temuan aktual yang harus dihormati

- `npm run build:release` sekarang menghasilkan folder rilis, bukan installer `.exe`.
- Folder rilis menjalankan Node.js 24 melalui `Start LivePlay.cmd`; runtime Node belum dibundel sebagai aplikasi mandiri.
- `scripts/setup-local-https.mjs` memerlukan `mkcert` di PATH, memanggil `mkcert -install`, lalu membuat `certs/localhost.pem` dan `certs/localhost-key.pem` di root clone.
- `apps/server/local-https.ts` memeriksa berkas itu saat server mulai. Pembuatan sertifikat tidak mengaktifkan HTTPS pada proses server yang sudah berjalan.
- `packaging/stage.ts` mengemas runtime `local-https-setup.ts`; Setup menambahkan mkcert v1.4.4 setelah versi/hash diverifikasi. Cert/CA tetap tidak masuk payload.
- Paket ikon pemilik tersedia di `C:\Users\ripal\Downloads\liveplay-icon-pack`: `liveplay.ico` dan `favicon.ico` identik (SHA-256 sama) dan berisi ukuran 16, 24, 32, 48, 64, 128, serta 256 px; PNG tersedia dari 16×16 sampai 1024×1024 dan Apple touch icon 180×180. Belum ada gambar wizard vertikal rasio 164:314 atau metadata asal/lisensi di folder.
- `packaging/windows/LivePlay.iss` menetapkan ikon Setup/Uninstall, ikon shortcut, dan wizard-small; favicon Dashboard disalin ke `dist`. Wizard besar masih memakai artwork bawaan Inno karena tidak ada aset portrait 164:314. Sumber/hash aset ada di `packaging/windows/assets/ASSET-SOURCES.md`.
- Dashboard kini mempunyai tab Pengaturan Aplikasi dan preferensi tema terang/gelap yang tersimpan lokal. CSS gelap sudah diterapkan pada shell dan beberapa panel; semua tab, dialog/modal, status, notifikasi dan focus masih perlu diaudit.
- Source installer `packaging/windows/LivePlay.iss`, konfigurasi metadata, tes kontrak packaging, serta `pnpm build:setup` sudah tersedia. Jalur setup mengecek ISCC sebelum build, kemudian memakai payload release-folder dan menyimpan installer serta SHA-256 di folder rilis.
- Sebelum Tahap 1A, semua shortcut menunjuk ke `.cmd`. Source sekarang menambah `LivePlay.Operator.exe` dan shortcut `LivePlay Dev (Terminal)`; build dan instalasi belum diuji setelah perubahan.
- `apps/server/cli.ts` tetap menjadi jalur Dev dan mempertahankan prompt. Operator memakai WinForms .NET Framework GUI-subsystem untuk menjalankan Node tanpa console, menunggu `/health` di port tetap 3210, lalu membuka Dashboard pada browser eksternal. Port konflik menyebabkan gagal startup tanpa mencoba port lain. Perilaku browser eksternal dan pesan konflik generik telah digantikan oleh Tahap 1B di bawah.
- Operator menulis stdout/stderr ke `%LOCALAPPDATA%\\.liveplay\\logs`, membatasi file aktif 2 MB dan mempertahankan paling banyak lima log. Shutdown memakai named pipe per-run `LivePlay-<GUID>` yang hanya menerima `shutdown`; jika child tidak berhenti dalam 10 detik, launcher memakai `taskkill /T /F` pada PID child, lalu `Process.Kill()` bila perlu.
- Inno Setup 6.7.3 terdeteksi dan sudah berhasil mengompilasi `.iss`; versi metadata produk memakai versi numerik Windows hasil pemetaan manifest. Kompilasi bukan bukti instalasi, upgrade, uninstall, atau tampilan DPI.
- Referensi pemilik ditemukan di `D:\INTISARI_SHORTMOVIE\installer.iss` (bukan `D:\INTISARI\_SHORTMOVIE\installer.iss`). Aset yang dirujuk: `assets\logo.ico`, `assets\wizard.bmp` (164×314), dan `assets\wizard_small.bmp` (55×55).

## Perbandingan dengan installer Intisari ShortMovie

| Area | Referensi ShortMovie | Penerapan untuk LivePlay |
|---|---|---|
| Mode instalasi | `PrivilegesRequired=lowest`, target `{localappdata}\IntisariShortMovie` | Pertahankan pemasangan per-user tanpa UAC; target `{localappdata}\Programs\LivePlay`. Setup HTTPS memakai ROOT store akun pemanggil, bukan helper elevated. |
| Versi dan metadata | `AppVersion` serta `VersionInfo*` ditulis literal | Ambil versi dari manifest/package LivePlay supaya nama Setup, versi file, dan aplikasi tidak berbeda saat rilis. |
| Payload | EXE PyInstaller, `updater.exe`, dan `_internal\*` dari `dist\intisariShortMovie` | Jangan pakai layout PyInstaller. Sumber harus folder hasil `packaging/release-folder.mjs` yang berisi Node portable, `apps/`, `packages/`, aset web, dan launcher yang sudah lolos smoke test. |
| Ikon/wizard | `logo.ico`, panel wizard BMP 164×314, gambar kecil BMP 55×55 | Pakai ICO LivePlay pemilik untuk ikon Setup/Uninstall dan shortcut setelah aset masuk payload. PNG persegi bisa menjadi `WizardSmallImageFile`. `WizardImageFile` adalah ilustrasi sisi kiri halaman Welcome/Setup Completed dengan rasio 164:314; paket saat ini tidak memilikinya, jadi buat ilustrasi terpisah atau pertahankan artwork modern bawaan Inno. Uji DPI dan catat asal/lisensi. |
| Shortcut | Start Menu selalu dibuat; Desktop melalui task `desktopicon`, bawaan tidak dicentang | Start Menu wajib; Desktop tetap dapat diatur saat instalasi. Default pilihan Desktop mengikuti keputusan backlog LivePlay yang menargetkan shortcut Desktop. |
| Peluncuran | `[Run]` menawarkan menjalankan EXE setelah selesai, tidak untuk silent install | Pertahankan satu Setup installer dan sediakan dua mode aplikasi setelah install: `LivePlay Dev` menampilkan terminal/log/prompt CLI; `LivePlay` untuk operator tidak menampilkan console dan menyediakan Dashboard, status, penghentian tertib, serta akses log. Shortcut dan post-install default mengarah ke mode operator. Jangan sekadar menyembunyikan `.cmd` yang bergantung pada prompt CLI atau menjalankan argumen bebas dari UI HTTPS. |
| Dependensi | Cek registry VC++ dan jalankan redistributable opsional secara silent | Jangan bawa VC++ redist otomatis tanpa bukti Node/paket LivePlay memerlukannya. Node portable dipaketkan; dependency tambahan harus ditetapkan, diverifikasi lisensi/hash, dan diuji dulu. |
| Upgrade/uninstall | `[InstallDelete]` membersihkan path FFmpeg lama; `[UninstallDelete]` menghapus semua `{app}` | Cleanup versi lama hanya boleh menghapus path aplikasi yang diketahui. Hindari recursive delete yang bisa menyentuh file operator; data LivePlay tetap di `%LOCALAPPDATA%\.liveplay` dan tidak dihapus saat uninstall normal. |
| Arsitektur/kompresi | `ArchitecturesInstallIn64BitMode=x64compatible`, `lzma2/max`, solid compression | Pertahankan kompresi jika waktu build dan ukuran lolos; tegaskan dukungan x64 di directive allowed/install mode dan uji installer di Windows x64 bersih. |

**Alur build:** `npm run build:setup` menjalankan check/test/build → stage payload dan Node portable → validasi dua entrypoint → smoke start/readiness/shutdown Operator → salin mkcert v1.4.4 hanya bila versi dan SHA-256 tetap cocok, sertakan lisensi BSD → Inno Setup menghasilkan satu `LivePlay-Setup-vX.X.X.exe` dan checksum. Build portable tidak menyertakan mkcert. Operator menyiapkan HTTPS hanya setelah klik di Settings; CA/cert/key dibuat di user-data. Uji clean install/upgrade/uninstall dan trust browser/CEF tetap UAT terpisah.

## Keputusan desain yang direncanakan

1. **Bentuk distribusi:** ikuti keputusan backlog yang sudah ada: Inno Setup menghasilkan `LivePlay-Setup-vX.X.X.exe`, memasang ke `%LOCALAPPDATA%\Programs\LivePlay\`, dan membuat shortcut Desktop. Validasi upgrade/uninstall sebelum implementasi final.
2. **Runtime aplikasi:** bundel Node.js 24 x64 portabel bersama rilis sebagai runtime sidecar/launcher, sesuai backlog installer. Installer tidak boleh diam-diam mengandalkan `node` di PATH.
3. **Sumber Inno Setup dan skrip:** simpan skrip proyek sebagai `packaging/windows/LivePlay.iss`, dipanggil dari pipeline release yang sudah ada. Jangan menyalin seluruh `installer.iss` aplikasi lain tanpa audit; ambil pola yang relevan saja (mode install per-user, shortcut, metadata, aset wizard, launch post-install) dan pastikan nama produk, direktori data, lifecycle update/uninstall, serta UAC cocok untuk LivePlay.
4. **Identitas visual installer dan aplikasi:** validasi lalu adopsi `liveplay.ico` dari paket pemilik sebagai `packaging/windows/assets/liveplay-setup.ico`; ICO sudah memuat ukuran multi-resolusi dan tidak perlu direkonstruksi dari PNG. Gunakan `SetupIconFile` untuk ikon Setup/Uninstall, `UninstallDisplayIcon` untuk entri uninstall, dan `IconFilename` pada shortcut Start Menu/Desktop dengan file ikon yang ikut terpasang. Tambahkan favicon Dashboard melalui entry/static serving yang benar. PNG persegi dari pack menjadi kandidat `WizardSmallImageFile` setelah preview. `WizardImageFile` butuh ilustrasi panel rasio 164:314 yang belum tersedia: buat aset terpisah atau biarkan artwork bawaan Inno Setup. Simpan aset di `packaging/windows/assets/`, catat asal/pembuat/lisensi, dan jangan membuat placeholder.
5. **mkcert:** Setup membundel mkcert Windows v1.4.4 dengan lisensi BSD dan SHA-256 tetap `D2660B50A9ED59EADA480750561C96ABC2ED4C9A38C6A24D93E30E0977631398`. Build gagal dengan pesan prasyarat jika binary tervalidasi tidak ada; tidak ada download saat tombol diklik. Build repo dev tetap bisa memakai `npm run setup:https`.
6. **Penyimpanan sertifikat:** pindahkan sertifikat terbitan ke `%LOCALAPPDATA%\.liveplay\certs` dengan ACL hanya untuk akun Windows pengguna. Installer tidak menulis private key ke folder program/repo. Migrasi harus tetap dapat memakai sertifikat legacy lokal yang valid tanpa menghapusnya.
7. **Trust dan elevasi:** mkcert Windows membuka ROOT store milik proses pemanggil. Aksi dilakukan di akun operator yang aktif, tanpa helper/UAC otomatis. Ini menghindari dialog elevasi/admin dan membuat trust akun sesuai sesi LivePlay; akun LIVE Studio yang berbeda bukan target terjamin. Dashboard memanggil route ber-token yang hanya menjalankan callback setup tetap dan menolak request forwarded. Kegagalan ACL/trust menjadi status aman yang bisa dicoba ulang.
8. **Aktivasi:** sertifikat dipasang dan dipercaya lebih dahulu, kemudian server di-restart secara eksplisit. UI tidak menyebut HTTPS aktif sampai proses baru melaporkan transport aktual `https`.
9. **Tema:** hanya Dashboard/operator UI. Dua pilihan **Terang** dan **Gelap**, default Terang agar tampilan kini tidak berubah bagi pengguna lama. Simpan preferensi lokal per browser, bukan preset game atau database LIVE. Pratinjau/game 3D dan Browser Source tidak ikut berganti tema.
10. **Dua mode launcher Windows (TARGET):** satu Setup `.exe` memasang dua entrypoint aplikasi, bukan dua installer dengan payload duplikat. `LivePlay Dev` mempertahankan terminal terlihat untuk log realtime dan perintah CLI. `LivePlay` adalah launcher Windows tanpa console untuk operator; Dashboard menjadi antarmuka utama, sementara launcher memberi status startup/error, membuka Dashboard, menghentikan server dengan tertib, dan membuka log lokal. Cara membangun executable/IPC diputuskan lewat spike sebelum implementasi. Hindari proses yatim, error yang tertelan, dan endpoint shell umum.

## Tahapan implementasi

### Tahap 1 — Spike Inno Setup dan lifecycle sertifikat

- Audit entry point Windows, packaging allowlist, Node 24 portable, `mkcert`, lokasi user-data, manifest, dan cara aplikasi mendapat URL.
- [x] Tambahkan `packaging/windows/LivePlay.iss` dan perintah terpisah `npm run build:setup`; output bernama `LivePlay-Setup-vX.X.X.exe` memakai versi manifest dan checksum SHA-256 di file samping. `build:release` tetap menghasilkan folder portable tanpa Inno Setup.
- [x] Integrasikan paket ikon pemilik untuk Setup/Uninstall, shortcut, dan favicon Dashboard. ICO multi-resolusi dipakai langsung; `icon-256x256.png` menjadi `WizardSmallImageFile`. Asal, hash, dan keterbatasan metadata lisensi dicatat pada `packaging/windows/assets/ASSET-SOURCES.md`; ikon app ikut `LivePlay.Operator.exe` dan favicon ada di staging.
- [x] Pertahankan artwork modern bawaan Inno untuk `WizardImageFile`: source pack tidak memiliki ilustrasi 164:314. Gambar wizard kecil bersifat persegi 256×256 dan Inno melakukan scaling DPI; tampilan wizard pada mesin pemilik tetap perlu UAT.
- [x] Source Inno Setup menggunakan mode per-user `%LOCALAPPDATA%\Programs\LivePlay\`, shortcut Desktop/Start Menu, dan tawaran meluncurkan launcher setelah instalasi. Kompilasi Inno Setup 6.7.3 lulus; install belum diuji pada akun admin/standar.
- Adaptasi hanya pola relevan dari `D:\INTISARI_SHORTMOVIE\installer.iss`; audit seluruh path, `[Run]`, `[InstallDelete]`, dan `[UninstallDelete]` terhadap struktur payload LivePlay serta retensi data.
- [x] Putuskan dan implementasikan setup per-user tanpa UAC otomatis: mkcert menyimpan trust di Windows ROOT store akun pemanggil. UAT tetap harus membuktikan browser/CEF LIVE Studio akun target mempercayainya; jika aplikasi dijalankan pada akun berbeda, desain ini tidak menjanjikan trust silang-akun.
- Tetapkan migrasi cert legacy, validasi SAN/masa berlaku/key pair, izin private key, dan perilaku sertifikat invalid.

**Status syarat lulus:** compile Setup sebelumnya dan aset wizard bawaan Inno telah dibuktikan. Setup HTTPS source dan bundling helper kini diimplementasikan; tahap belum lulus penuh sampai build kandidat baru, install/launch/upgrade/uninstall diuji pada Windows x64 bersih, perilaku DPI diverifikasi, dan trust store browser/CEF akun target dibuktikan.

### Tahap 1A — Dua mode launcher aplikasi

**Temuan aktual:** `build:setup` menghasilkan satu installer Inno Setup. Instalasi menaruh `node.exe` sidecar dan `Start LivePlay.cmd`; shortcut Start Menu/Desktop serta post-install `[Run]` semuanya memanggil file itu. CLI berjalan dengan console, menulis log ke stdout dan memasang prompt; Dashboard otomatis dibuka hanya saat TTY interaktif. Belum ada executable aplikasi tanpa console.

**Target alur:**

1. **Dev — terminal terlihat:** jalankan CLI dengan console terpasang; terminal menampilkan log server dan menerima `mulai`, `jeda`, `lanjut`, `status`, `eval`, `link`, `tunnel`, dan `Ctrl+C`. Jalur ini mempertahankan perilaku `.cmd` sekarang untuk dev/diagnosis.
2. **Operator — tanpa terminal:** launcher Windows GUI-subsystem memulai server tanpa jendela console, membuka Dashboard, menampilkan startup/error, menyediakan stop/exit tertib, dan akses ke log aman di `%LOCALAPPDATA%\.liveplay\logs`. Launcher tetap hidup atau memiliki mekanisme kepemilikan proses yang jelas agar server tidak yatim. Startup normal tidak meminta UAC.
3. **Installer:** satu `LivePlay-Setup-vX.X.X.exe` memasang dua entrypoint dan shortcut bernama jelas. `LivePlay` adalah mode Operator dan target post-install default; `LivePlay Dev (Terminal)` menjalankan mode console. Installer tetap berbeda dari executable aplikasi.

**Keputusan spike awal (digantikan Tahap 1B):** satu form WinForms kecil menjadi parent/status UI. Implementasi sekarang menggantinya dengan satu jendela WebView2 yang menampilkan Dashboard langsung; tidak memakai service atau tray. Launcher memakai .NET Framework 4.6.2 x64 dan SDK WebView2 yang dikunci. Setup memastikan Evergreen Runtime tersedia melalui bootstrapper Microsoft bertanda tangan, dipakai hanya bila runtime belum terpasang. Node tetap menerima named pipe acak; hanya `shutdown\n` yang menjalankan stop. Port 3210 diperiksa sebelum server dimulai dan konflik tidak menghentikan proses asing.

**File terdampak yang diperkirakan:** `packaging/release-folder.mjs`, `packaging/stage.ts`, `packaging/windows/LivePlay.iss`, `packaging/Start LivePlay.cmd`, source launcher baru di `packaging/windows/`, kemungkinan lifecycle/argumen `apps/server/cli.ts` dan `apps/server/cli-args.ts`, `packaging/release-meta.ts`, `tests/installer-config.test.ts`, `tests/packaging.test.ts`, tes/smoke Windows launcher baru, `docs/WINDOWS.md`, `docs/LOCAL.md`, `README.md`, `docs/MANUAL_TESTING.md`, SRS 12, TODO, dan STATUS.

**Bukti source/build Tahap 1A:** compiler launcher dan Inno Setup berhasil; smoke pipeline menjalankan server, menunggu `/health`, lalu meminta shutdown lewat named pipe dan menunggu proses keluar. Tes unit menolak nama pipe non-LivePlay dan pesan selain `shutdown`. Belum ada bukti install/shortcut, konflik port terpasang, fail UI, batas log, atau UAT.
**Syarat lulus Tahap 1A:** uji clean install membuktikan shortcut Operator dan Dev, post-install launch, startup gagal terlihat, mode Dev interaktif, serta penghentian tanpa child yatim. UAT install/update/uninstall tetap Tahap 4.

### Tahap 1B — Dashboard dalam jendela LivePlay (implementasi dan build lulus; UAT menunggu)

**Alur produk yang dipilih:** klik LivePlay langsung menampilkan Dashboard di jendela native WebView2. Server hidup selama jendela LivePlay terbuka; menutup jendela mengirim shutdown tertib ke child yang dimiliki launcher. Dashboard bukan tab browser eksternal. Mode Dev tetap memakai terminal dan CLI seperti sebelumnya. Tidak ada mode tray pada lingkup ini.

**Diagnosis startup:** sebelum spawn, launcher memeriksa apakah port 3210 sudah merespons endpoint health atau sedang dipakai proses lain. Karena endpoint health generik tidak membuktikan identitas produk, pesannya hanya menyatakan ada server yang merespons; launcher tidak mengambil alih/menutup instance terdahulu dan memberi pesan konflik segera. Jika child mati saat mulai, kegagalan dicatat sebagai proses berhenti awal dan stdout/stderr berada di log; timeout 45 detik hanya dipakai ketika server tetap hidup tetapi health belum siap.

**Runtime desktop:** source WebView2 memakai SDK NuGet yang versinya dikunci dalam `packaging/windows/launcher/packages.lock.json`, target .NET Framework 4.6.2 x64, assembly terkelola dan `WebView2Loader.dll` x64. Build Setup mengunduh Evergreen Bootstrapper dari Microsoft dan hanya menerimanya bila Authenticode valid dengan signer Microsoft Corporation. Installer memeriksa registry runtime; jika belum terpasang, menjalankan bootstrapper `/silent /install` sebagai akun pengguna. Jaringan dibutuhkan hanya saat runtime belum ada; gagal menyiapkan runtime harus tampak sebagai error aplikasi.

**File terdampak aktual:** `packaging/windows/launcher/Program.cs`, `LivePlay.Operator.csproj`, `packages.lock.json`, `packaging/release-folder.mjs`, `packaging/windows/LivePlay.iss`, `tests/installer-config.test.ts`, `docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md`, `docs/WINDOWS.md`, `docs/MANUAL_TESTING.md`, `README.md`, `docs/SRS.md`, `docs/STATUS.md`, `package.json`.

**Bukti lokal:** project launcher net462 x64 berhasil dibangun tanpa warning/error. `node packaging/release-folder.mjs --setup --skip-tests` menghasilkan Setup dan smoke WebView2 memulai server, memuat halaman Dashboard lokal, lalu menghentikan server lewat named pipe. `npm run build:setup` menjalankan check dan 717 tes lulus, kemudian membangun ulang Setup setelah pemeriksaan Authenticode bootstrapper Microsoft diperbaiki.
**Syarat lulus:** kontrak tes launcher lulus; `build:setup` mengompilasi satu Setup; smoke test membuka route Dashboard melalui WebView2 dan menghentikan server lewat named pipe; source menunjukkan tidak ada pembukaan URL Dashboard eksternal; installer menyertakan assembly x64/bootstrapper bertanda tangan; UAT Windows membuktikan single-window, buka-tutup, runtime yang sudah ada, startup conflict, Shortcut Dev, update/uninstall dan tidak ada proses yatim. UAT pemilik masih terpisah dari smoke otomatis.

### Tahap 2 — Installer HTTPS satu kali dan status runtime

- [x] Build Setup mencari mkcert v1.4.4, memverifikasi versi dan SHA-256 tetap, memasang binary serta lisensi BSD ke payload `tools/`; build tidak mengunduh binary. Build portable tidak menyertakan helper.
- [x] Aksi Pengaturan mengirim POST `/api/local-https/setup` dengan token operator. Route hanya loopback, menolak header forwarded, tidak menerima input pengguna, menahan duplikasi operasi, dan hanya menjalankan callback tetap dari CLI.
- [x] Helper menjalankan mkcert di konteks akun Windows saat ini, membuat CA/cert di user-data, dan menerbitkan SAN loopback. Windows ROOT trust store yang dipakai adalah store akun proses; tidak ada elevasi/UAC otomatis. Setup tidak menjanjikan trust lintas akun Windows.
- [x] Batasi ACL direktori CA dan cert ke SID akun aktif dan SYSTEM; private key tidak masuk folder paket/repo. Validasi expiry, SAN dan pasangan cert/key sebelum aktivasi; temp output menjaga pasangan lama bila penerbitan gagal.
- [x] Verifikasi ulang ACL root setelah `icacls`: SID wajib memakai prefiks `*`, inheritance mati, hanya akun aktif/SYSTEM yang memiliki akses, dan full control berlaku. Petakan error setup ke tahap/kode aman, catat tahap di log lokal tanpa output sensitif, dan tampilkan arahan sesuai kegagalan. Tes injeksi folder, ACL, CA install, penerbitan, validasi, dan simpan lulus; tes Windows nyata menemukan/mengonfirmasi format SID.
- [x] Status UI memisahkan transport runtime dan setup: `not-installed`, `setup-running`, `needs-restart`, `active`, `failed`, `unavailable`, `disabled`. Setup idempotent memakai fingerprint CA dan pasangan valid.
- [x] Resolver memprioritaskan user-data; legacy repo `certs/` tetap fallback dev jika pasangan user-data belum ada. Tidak ada migrasi/penghapusan cert otomatis.
- Operasi idempotent: bila CA dan sertifikat sesuai masih valid, laporkan sudah siap tanpa menerbitkan ulang. Jangan menghapus trust/sertifikat pada retry biasa.
- [ ] Uji clean Setup, akun Windows standar/admin, trust browser dan CEF LIVE Studio, restart server, sertifikat aktif, WSS, retry, HTTP fallback dan akun Windows berbeda. Konfirmasi ACL aktual dari Windows.

**Lulus implementasi:** tes route/helper/status dan build setup lulus. **Lulus UAT:** sertifikat akun target dipercaya browser dan CEF setelah restart, URL `/game.html` serta WSS berjalan, HTTP fallback tetap benar, tidak ada false-positive, dan ACL hanya memberi akses akun aktif/SYSTEM.

### Tahap 3 — Tab Pengaturan Aplikasi dan tema

- [x] Tambah tab global **Pengaturan Aplikasi** yang tersedia tanpa tergantung game terpilih.
- [x] Bagian **HTTPS Lokal** menampilkan transport/status runtime, aksi setup ber-feedback, dan instruksi restart tanpa menampilkan path/secret.
- [x] Bagian **Tema Dashboard** menyediakan Terang/Gelap, tersimpan lokal, berlaku seketika dan setelah reload.
- [x] Tambahkan token warna utama dan styling gelap untuk shell serta panel yang divalidasi. Perbaiki kontras ringkasan koin dan panel bank S.A.N.J.U.N.G.; game/preview tidak ikut berubah.
- [ ] Audit panel seluruh tab, modal, dropdown, tabel, badge, status, fokus keyboard, disabled/error, scrollbar, kontras dan responsive layout.
- Rincian inventaris, tahapan, standar kontras dan file kandidat audit UI/UX ada di [plan audit UI/UX tema Dashboard](plan-audit-ui-ux-tema-dashboard.md); audit tersebut mencakup semua game dan tombol, bukan hanya panel Settings.
- [x] Tampilkan transport proses, state setup, kebutuhan restart, pesan error aman dan tombol dengan feedback tanpa private key/path sensitif.
- [x] Tambahkan UI tab Settings tanpa mengubah urutan dan nomor tab game.

**Lulus fase tema saat ini:** setting global dan pilihan tema tersedia; tema tersimpan lintas reload, diterapkan langsung, dan iframe game tetap mandiri. Tes otomatis dan review visual lokal telah dijalankan. **Lulus target keseluruhan Tahap 3:** setelah audit seluruh Dashboard dan integrasi status HTTPS aktual selesai.

### Tahap 4 — Uji release Windows dan dokumentasi pengguna

- Validasi installer dari build bersih Windows x64 pada akun admin dan akun standar, termasuk pasang, update, peluncuran ulang, uninstall, dan retensi preset/database.
- Uji kedua shortcut: Dev menampilkan terminal/perintah CLI; Operator tanpa console membuka Dashboard dalam jendela WebView2, menunjukkan startup gagal, dan berhenti tanpa menyisakan server.
- Uji browser Dashboard dan CEF LIVE Studio dengan HTTPS loopback serta `wss://`; uji fallback HTTP dan siklus LIVE yang memakai `local-https`.
- Audit artefak dan manifest: tidak ada `.env`, token, database, log, atau private key; installer dan helper memiliki hash/versi.
- Perbarui README, LOCAL, WINDOWS, SRS, TODO dan STATUS. Catat UAT perangkat sebagai bukti terpisah dari tes simulator.

**Lulus:** build installer repeatable; aplikasi dapat dibuka dari shortcut; HTTPS trusted di browser target setelah satu setup; update mempertahankan data; penghapusan aplikasi tidak menghapus cert/database tanpa pilihan eksplisit.

## Radius file yang diperkirakan

| Area | Kandidat file |
|---|---|
| Sumber kebutuhan/desain | `docs/PRD.md`, `docs/TODO.md`, `docs/STATUS.md`, `docs/SRS.md`, `docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md`, file plan ini |
| Installer/runtime | `packaging/release-folder.mjs`, `packaging/stage.ts`, `packaging/windows/LivePlay.iss`, `packaging/windows/assets/{liveplay-setup.ico,wizard-small.png,wizard-large.png}`, manifest/launcher Dev dan Operator baru, `packaging/Start LivePlay.cmd`, kemungkinan lifecycle `apps/server/cli.ts`/`cli-args.ts`, `scripts/setup-local-https.mjs`, helper elevated baru, konfigurasi cert path di `apps/server/local-https.ts`, startup `apps/server/index.ts` |
| Ikon web/aplikasi | Entry HTML/static asset Dashboard yang akan dipetakan saat implementasi, favicon ICO/PNG, `packaging/windows/LivePlay.iss` shortcut directives, stage allowlist dan tes packaging |
| Dashboard/theme | `apps/dashboard/index.tsx`, state tab/settings baru (kemungkinan `apps/dashboard/app-settings.tsx`), `apps/dashboard/theme.css`, possibly storage helper |
| API/IPC security | transport status di `apps/server/index.ts`/`operator` snapshot; helper/IPC installer hanya bila perlu. Jangan tambah arbitrary command route. |
| Tests | `tests/local-https.test.ts`, `tests/dashboard-multigame.test.ts`, test tema/settings baru, `tests/packaging.test.ts`, release/install smoke tests Windows |
| User docs | `docs/LOCAL.md`, `docs/WINDOWS.md`, `README.md`, `docs/MANUAL_TESTING.md` |

## Gate wajib sebelum implementasi

- Buktikan Inno Setup mengemas Node 24 portable dan launcher secara repeatable serta menjaga data di luar folder aplikasi.
- Buktikan dua mode launcher dapat hidup berdampingan: Dev tetap interaktif di terminal; Operator tanpa console memiliki lifecycle, error, shutdown, dan log yang dapat diperiksa. Satu installer membuat shortcut yang benar bagi keduanya.
- [ ] Buktikan mkcert menaruh trust CA pada akun operator yang benar dan browser/CEF LIVE Studio menyukainya; source membuka Windows ROOT store akun pemanggil sehingga tidak meminta UAC. Uji ACL aktual Windows.
- Tentukan apakah dashboard tetap browser lokal yang dibuka launcher atau tampil dalam jendela desktop. Fitur HTTPS tidak boleh bergantung pada browser yang menjalankan perintah OS.
- Setelah keputusan itu terkunci, implementasikan per tahap; jalankan `pnpm check`, `pnpm test`, `pnpm build`, `pnpm e2e`, packaging test dan smoke test installer Windows. UAT CEF LIVE Studio terpisah.

## Referensi Inno Setup

- [SetupIconFile](https://jrsoftware.org/ishelp/topic_setup_setupiconfile.htm) — ikon Setup/Uninstall; disarankan menyertakan 16, 32, 48, 64, dan 256 px.
- [WizardSmallImageFile](https://jrsoftware.org/ishelp/topic_setup_wizardsmallimagefile.htm) — gambar wizard persegi, menerima BMP/PNG dan menyesuaikan DPI.
- [WizardImageFile](https://jrsoftware.org/ishelp/topic_setup_wizardimagefile.htm) — gambar sisi kiri halaman Welcome/Setup Completed, rasio 164:314, menerima BMP/PNG.
