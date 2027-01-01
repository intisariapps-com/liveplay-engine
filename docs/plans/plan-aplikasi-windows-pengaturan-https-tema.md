# Plan Aplikasi Windows LivePlay — Installer, HTTPS Lokal, dan Tema

**Status:** BERTAHAP. Tab global Pengaturan Aplikasi dan tema Terang/Gelap tersedia. `npm run build:setup` berhasil mengompilasi installer dengan Inno Setup 6.7.3 dan membuat checksum. Instalasi, upgrade, uninstall, DPI, HTTPS/UAC, dan audit tema menyeluruh belum diuji. Panel/setup HTTPS tetap TARGET. Rincian bukti ada di [STATUS](../STATUS.md) dan [SRS 12](../srs/12-aplikasi-windows-pengaturan-tema-dan-https.md).

## Tujuan

Berikan operator satu aplikasi Windows yang dapat dipasang, dibuka dari shortcut, dan dikonfigurasi dari Dashboard. Tab **Pengaturan Aplikasi** menyediakan status/setup HTTPS lokal dan tema terang/gelap. Setup sertifikat dilakukan satu kali dengan elevasi Windows; proses aplikasi sehari-hari berjalan sebagai pengguna biasa.

## Temuan aktual yang harus dihormati

- `npm run build:release` sekarang menghasilkan folder rilis, bukan installer `.exe`.
- Folder rilis menjalankan Node.js 24 melalui `Start LivePlay.cmd`; runtime Node belum dibundel sebagai aplikasi mandiri.
- `scripts/setup-local-https.mjs` memerlukan `mkcert` di PATH, memanggil `mkcert -install`, lalu membuat `certs/localhost.pem` dan `certs/localhost-key.pem` di root clone.
- `apps/server/local-https.ts` memeriksa berkas itu saat server mulai. Pembuatan sertifikat tidak mengaktifkan HTTPS pada proses server yang sudah berjalan.
- `packaging/stage.ts` memasukkan runtime `local-https.ts`, tetapi belum memasukkan helper setup/mkcert.
- Paket ikon pemilik tersedia di `C:\Users\ripal\Downloads\liveplay-icon-pack`: `liveplay.ico` dan `favicon.ico` identik (SHA-256 sama) dan berisi ukuran 16, 24, 32, 48, 64, 128, serta 256 px; PNG tersedia dari 16×16 sampai 1024×1024 dan Apple touch icon 180×180. Belum ada gambar wizard vertikal rasio 164:314 atau metadata asal/lisensi di folder.
- `packaging/windows/LivePlay.iss` saat ini hanya menetapkan `WizardStyle=modern`. Belum ada `SetupIconFile`, `UninstallDisplayIcon`, `WizardSmallImageFile`, `WizardImageFile`, atau `IconFilename`; Setup/Uninstall dan wizard masih memakai aset bawaan Inno Setup, sedangkan shortcut belum menentukan ikon LivePlay. Pencarian source juga belum menemukan favicon/manifest Dashboard yang terhubung. Belum ada aset dari Downloads yang disalin ke repo.
- Dashboard kini mempunyai tab Pengaturan Aplikasi dan preferensi tema terang/gelap yang tersimpan lokal. CSS gelap sudah diterapkan pada shell dan beberapa panel; semua tab, dialog/modal, status, notifikasi dan focus masih perlu diaudit.
- Source installer `packaging/windows/LivePlay.iss`, konfigurasi metadata, tes kontrak packaging, serta `pnpm build:setup` sudah tersedia. Jalur setup mengecek ISCC sebelum build, kemudian memakai payload release-folder dan menyimpan installer serta SHA-256 di folder rilis.
- Inno Setup 6.7.3 terdeteksi dan sudah berhasil mengompilasi `.iss`; versi metadata produk memakai versi numerik Windows hasil pemetaan manifest. Kompilasi bukan bukti instalasi, upgrade, uninstall, atau tampilan DPI.
- Referensi pemilik ditemukan di `D:\INTISARI_SHORTMOVIE\installer.iss` (bukan `D:\INTISARI\_SHORTMOVIE\installer.iss`). Aset yang dirujuk: `assets\logo.ico`, `assets\wizard.bmp` (164×314), dan `assets\wizard_small.bmp` (55×55).

## Perbandingan dengan installer Intisari ShortMovie

| Area | Referensi ShortMovie | Penerapan untuk LivePlay |
|---|---|---|
| Mode instalasi | `PrivilegesRequired=lowest`, target `{localappdata}\IntisariShortMovie` | Pertahankan pemasangan per-user tanpa UAC; target `{localappdata}\Programs\LivePlay`. Elevasi HTTPS tetap aksi helper terpisah, bukan level installer. |
| Versi dan metadata | `AppVersion` serta `VersionInfo*` ditulis literal | Ambil versi dari manifest/package LivePlay supaya nama Setup, versi file, dan aplikasi tidak berbeda saat rilis. |
| Payload | EXE PyInstaller, `updater.exe`, dan `_internal\*` dari `dist\intisariShortMovie` | Jangan pakai layout PyInstaller. Sumber harus folder hasil `packaging/release-folder.mjs` yang berisi Node portable, `apps/`, `packages/`, aset web, dan launcher yang sudah lolos smoke test. |
| Ikon/wizard | `logo.ico`, panel wizard BMP 164×314, gambar kecil BMP 55×55 | Pakai ICO LivePlay pemilik untuk ikon Setup/Uninstall dan shortcut setelah aset masuk payload. PNG persegi bisa menjadi `WizardSmallImageFile`. `WizardImageFile` adalah ilustrasi sisi kiri halaman Welcome/Setup Completed dengan rasio 164:314; paket saat ini tidak memilikinya, jadi buat ilustrasi terpisah atau pertahankan artwork modern bawaan Inno. Uji DPI dan catat asal/lisensi. |
| Shortcut | Start Menu selalu dibuat; Desktop melalui task `desktopicon`, bawaan tidak dicentang | Start Menu wajib; Desktop tetap dapat diatur saat instalasi. Default pilihan Desktop mengikuti keputusan backlog LivePlay yang menargetkan shortcut Desktop. |
| Peluncuran | `[Run]` menawarkan menjalankan EXE setelah selesai, tidak untuk silent install | Tawarkan buka Dashboard setelah setup lewat launcher LivePlay; server perlu dikelola dengan lifecycle yang jelas dan tidak boleh berhenti ketika installer selesai. Jangan menjalankan CLI/argumen bebas dari UI HTTPS. |
| Dependensi | Cek registry VC++ dan jalankan redistributable opsional secara silent | Jangan bawa VC++ redist otomatis tanpa bukti Node/paket LivePlay memerlukannya. Node portable dipaketkan; dependency tambahan harus ditetapkan, diverifikasi lisensi/hash, dan diuji dulu. |
| Upgrade/uninstall | `[InstallDelete]` membersihkan path FFmpeg lama; `[UninstallDelete]` menghapus semua `{app}` | Cleanup versi lama hanya boleh menghapus path aplikasi yang diketahui. Hindari recursive delete yang bisa menyentuh file operator; data LivePlay tetap di `%LOCALAPPDATA%\.liveplay` dan tidak dihapus saat uninstall normal. |
| Arsitektur/kompresi | `ArchitecturesInstallIn64BitMode=x64compatible`, `lzma2/max`, solid compression | Pertahankan kompresi jika waktu build dan ukuran lolos; tegaskan dukungan x64 di directive allowed/install mode dan uji installer di Windows x64 bersih. |

**Alur adaptasi:** `npm run build:setup` menjalankan release pipeline untuk check/test/build dan menghasilkan folder payload LivePlay → validasi manifest dan allowlist → panggil Inno Setup Compiler pada `packaging/windows/LivePlay.iss` memakai path/version payload eksplisit → hasilkan `LivePlay-Setup-vX.X.X.exe` dan `SETUP-SHA256.txt` di folder release → uji install per-user, shortcut, first launch, update/uninstall dan retensi `%LOCALAPPDATA%\.liveplay` → baru lakukan UAT HTTPS/UAC secara terpisah. `pnpm build:setup` adalah alias yang setara; `pnpm build:release` tetap menghasilkan folder portable tanpa mensyaratkan Inno Setup. Installer tidak menjalankan setup sertifikat otomatis.

## Keputusan desain yang direncanakan

1. **Bentuk distribusi:** ikuti keputusan backlog yang sudah ada: Inno Setup menghasilkan `LivePlay-Setup-vX.X.X.exe`, memasang ke `%LOCALAPPDATA%\Programs\LivePlay\`, dan membuat shortcut Desktop. Validasi upgrade/uninstall sebelum implementasi final.
2. **Runtime aplikasi:** bundel Node.js 24 x64 portabel bersama rilis sebagai runtime sidecar/launcher, sesuai backlog installer. Installer tidak boleh diam-diam mengandalkan `node` di PATH.
3. **Sumber Inno Setup dan skrip:** simpan skrip proyek sebagai `packaging/windows/LivePlay.iss`, dipanggil dari pipeline release yang sudah ada. Jangan menyalin seluruh `installer.iss` aplikasi lain tanpa audit; ambil pola yang relevan saja (mode install per-user, shortcut, metadata, aset wizard, launch post-install) dan pastikan nama produk, direktori data, lifecycle update/uninstall, serta UAC cocok untuk LivePlay.
4. **Identitas visual installer dan aplikasi:** validasi lalu adopsi `liveplay.ico` dari paket pemilik sebagai `packaging/windows/assets/liveplay-setup.ico`; ICO sudah memuat ukuran multi-resolusi dan tidak perlu direkonstruksi dari PNG. Gunakan `SetupIconFile` untuk ikon Setup/Uninstall, `UninstallDisplayIcon` untuk entri uninstall, dan `IconFilename` pada shortcut Start Menu/Desktop dengan file ikon yang ikut terpasang. Tambahkan favicon Dashboard melalui entry/static serving yang benar. PNG persegi dari pack menjadi kandidat `WizardSmallImageFile` setelah preview. `WizardImageFile` butuh ilustrasi panel rasio 164:314 yang belum tersedia: buat aset terpisah atau biarkan artwork bawaan Inno Setup. Simpan aset di `packaging/windows/assets/`, catat asal/pembuat/lisensi, dan jangan membuat placeholder.
5. **mkcert:** paketkan versi Windows yang tervalidasi atau rancang prasyarat eksplisit. Jangan melakukan download/eksekusi arbitrary saat tombol diklik. Catat versi, lisensi, checksum, dan jalur fallback.
6. **Penyimpanan sertifikat:** pindahkan sertifikat terbitan ke `%LOCALAPPDATA%\.liveplay\certs` dengan ACL hanya untuk akun Windows pengguna. Installer tidak menulis private key ke folder program/repo. Migrasi harus tetap dapat memakai sertifikat legacy lokal yang valid tanpa menghapusnya.
7. **Batas elevasi:** helper installer yang ditandatangani/tervalidasi hanya menerima operasi tetap `install-local-https`; Dashboard tidak menyediakan endpoint shell atau argumen bebas. UAC cancellation/failure menjadi status gagal yang bisa dicoba ulang.
8. **Aktivasi:** sertifikat dipasang dan dipercaya lebih dahulu, kemudian server di-restart secara eksplisit. UI tidak menyebut HTTPS aktif sampai proses baru melaporkan transport aktual `https`.
9. **Tema:** hanya Dashboard/operator UI. Dua pilihan **Terang** dan **Gelap**, default Terang agar tampilan kini tidak berubah bagi pengguna lama. Simpan preferensi lokal per browser, bukan preset game atau database LIVE. Pratinjau/game 3D dan Browser Source tidak ikut berganti tema.

## Tahapan implementasi

### Tahap 1 — Spike Inno Setup dan lifecycle sertifikat

- Audit entry point Windows, packaging allowlist, Node 24 portable, `mkcert`, lokasi user-data, manifest, dan cara aplikasi mendapat URL.
- [x] Tambahkan `packaging/windows/LivePlay.iss` dan perintah terpisah `npm run build:setup`; output bernama `LivePlay-Setup-vX.X.X.exe` memakai versi manifest dan checksum SHA-256 di file samping. `build:release` tetap menghasilkan folder portable tanpa Inno Setup.
- [ ] Integrasikan paket ikon pemilik untuk Setup/Uninstall, shortcut, dan favicon Dashboard. ICO sudah diperiksa identik dan multi-resolusi; salin hanya aset yang dipakai ke repo, catat asal/lisensi, lalu masukkan aset runtime ke stage allowlist.
- [ ] Pilih PNG persegi sebagai `WizardSmallImageFile` setelah preview. Siapkan ilustrasi 164:314 untuk `WizardImageFile` atau pertahankan artwork modern bawaan Inno. Periksa welcome/finish di DPI normal dan tinggi.
- [x] Source Inno Setup menggunakan mode per-user `%LOCALAPPDATA%\Programs\LivePlay\`, shortcut Desktop/Start Menu, dan tawaran meluncurkan launcher setelah instalasi. Kompilasi Inno Setup 6.7.3 lulus; install belum diuji pada akun admin/standar.
- Adaptasi hanya pola relevan dari `D:\INTISARI_SHORTMOVIE\installer.iss`; audit seluruh path, `[Run]`, `[InstallDelete]`, dan `[UninstallDelete]` terhadap struktur payload LivePlay serta retensi data.
- Putuskan mekanisme helper elevated yang dibatasi allowlist serta cara memastikan root CA dipercaya oleh akun yang menjalankan LIVE Studio. Uji kasus UAC meminta kredensial admin lain; jangan mengklaim setup satu kali berhasil bila trust store berada di akun yang salah.
- Tetapkan migrasi cert legacy, validasi SAN/masa berlaku/key pair, izin private key, dan perilaku sertifikat invalid.

**Status syarat lulus:** kompilasi dari staging lulus dan aset wizard bawaan Inno dipakai. Tahap belum lulus penuh sampai install/launch/upgrade/uninstall diuji pada Windows x64 bersih, perilaku DPI diverifikasi, prasyarat mkcert/helper ditetapkan, dan trust store akun dibuktikan.

### Tahap 2 — Installer HTTPS satu kali dan status runtime

- Installer menyiapkan helper mkcert yang tervalidasi; aksi Pengaturan hanya memulai operasi `install-local-https` tetap.
- Operasi idempotent: bila CA dan sertifikat sesuai masih valid, laporkan sudah siap tanpa menerbitkan ulang. Jangan menghapus trust/sertifikat pada retry biasa.
- Buat sertifikat untuk `127.0.0.1`, `localhost`, dan `::1`; simpan private key di direktori user-data dan batasi akses.
- Tambah state terpisah: `not-installed`, `setup-running`, `needs-restart`, `active`, `failed`. `active` harus berasal dari listener aktual, bukan hanya file sertifikat.
- Cegah operasi bersamaan, cek hasil proses/exit code, bersihkan file parsial yang dibuat operasi gagal, dan tampilkan langkah pemulihan aman.
- Setelah setup sukses, jangan restart server otomatis ketika sesi berjalan. Tawarkan instruksi/tombol restart hanya saat sesi berhenti; server baru membaca cert saat startup.

**Lulus:** UAC setuju/batal, mkcert hilang, sertifikat parsial, retry, aplikasi sudah aktif HTTPS, dan proses HTTP berjalan menghasilkan status yang benar; tidak ada false-positive.

### Tahap 3 — Tab Pengaturan Aplikasi dan tema

- [x] Tambah tab global **Pengaturan Aplikasi** yang tersedia tanpa tergantung game terpilih.
- [x] Bagian **HTTPS Lokal** secara jujur menandai setup belum tersedia dan menjelaskan lokasi pengaturan link saat ini. Belum ada status transport/listener atau aksi sistem.
- [x] Bagian **Tema Dashboard** menyediakan Terang/Gelap, tersimpan lokal, berlaku seketika dan setelah reload.
- [x] Tambahkan token warna utama dan styling gelap untuk shell serta panel yang divalidasi. Perbaiki kontras ringkasan koin dan panel bank S.A.N.J.U.N.G.; game/preview tidak ikut berubah.
- [ ] Audit panel seluruh tab, modal, dropdown, tabel, badge, status, fokus keyboard, disabled/error, scrollbar, kontras dan responsive layout.
- Rincian inventaris, tahapan, standar kontras dan file kandidat audit UI/UX ada di [plan audit UI/UX tema Dashboard](plan-audit-ui-ux-tema-dashboard.md); audit tersebut mencakup semua game dan tombol, bukan hanya panel Settings.
- [ ] Setelah helper HTTPS tersedia, tampilkan transport proses saat ini, status setup sertifikat, kebutuhan restart, dan detail error tanpa private key/path sensitif; implementasikan tindakan allowlisted dengan feedback.
- [x] Tambahkan UI tab Settings tanpa mengubah urutan dan nomor tab game.

**Lulus fase tema saat ini:** setting global dan pilihan tema tersedia; tema tersimpan lintas reload, diterapkan langsung, dan iframe game tetap mandiri. Tes otomatis dan review visual lokal telah dijalankan. **Lulus target keseluruhan Tahap 3:** setelah audit seluruh Dashboard dan integrasi status HTTPS aktual selesai.

### Tahap 4 — Uji release Windows dan dokumentasi pengguna

- Validasi installer dari build bersih Windows x64 pada akun admin dan akun standar, termasuk pasang, update, peluncuran ulang, uninstall, dan retensi preset/database.
- Uji browser Dashboard dan CEF LIVE Studio dengan HTTPS loopback serta `wss://`; uji fallback HTTP dan siklus LIVE yang memakai `local-https`.
- Audit artefak dan manifest: tidak ada `.env`, token, database, log, atau private key; installer dan helper memiliki hash/versi.
- Perbarui README, LOCAL, WINDOWS, SRS, TODO dan STATUS. Catat UAT perangkat sebagai bukti terpisah dari tes simulator.

**Lulus:** build installer repeatable; aplikasi dapat dibuka dari shortcut; HTTPS trusted di browser target setelah satu setup; update mempertahankan data; penghapusan aplikasi tidak menghapus cert/database tanpa pilihan eksplisit.

## Radius file yang diperkirakan

| Area | Kandidat file |
|---|---|
| Sumber kebutuhan/desain | `docs/PRD.md`, `docs/TODO.md`, `docs/STATUS.md`, `docs/SRS.md`, `docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md`, file plan ini |
| Installer/runtime | `packaging/release-folder.mjs`, `packaging/stage.ts`, `packaging/windows/LivePlay.iss`, `packaging/windows/assets/{liveplay-setup.ico,wizard-small.png,wizard-large.png}`, manifest/launcher baru, `scripts/setup-local-https.mjs`, helper elevated baru, konfigurasi cert path di `apps/server/local-https.ts`, startup `apps/server/index.ts` |
| Ikon web/aplikasi | Entry HTML/static asset Dashboard yang akan dipetakan saat implementasi, favicon ICO/PNG, `packaging/windows/LivePlay.iss` shortcut directives, stage allowlist dan tes packaging |
| Dashboard/theme | `apps/dashboard/index.tsx`, state tab/settings baru (kemungkinan `apps/dashboard/app-settings.tsx`), `apps/dashboard/theme.css`, possibly storage helper |
| API/IPC security | transport status di `apps/server/index.ts`/`operator` snapshot; helper/IPC installer hanya bila perlu. Jangan tambah arbitrary command route. |
| Tests | `tests/local-https.test.ts`, `tests/dashboard-multigame.test.ts`, test tema/settings baru, `tests/packaging.test.ts`, release/install smoke tests Windows |
| User docs | `docs/LOCAL.md`, `docs/WINDOWS.md`, `README.md`, `docs/MANUAL_TESTING.md` |

## Gate wajib sebelum implementasi

- Buktikan Inno Setup mengemas Node 24 portable dan launcher secara repeatable serta menjaga data di luar folder aplikasi.
- Buktikan mkcert dapat menaruh trust CA pada akun yang benar ketika UAC meminta elevasi; jika tidak, desain helper trust yang aman.
- Tentukan apakah dashboard tetap browser lokal yang dibuka launcher atau tampil dalam jendela desktop. Fitur HTTPS tidak boleh bergantung pada browser yang menjalankan perintah OS.
- Setelah keputusan itu terkunci, implementasikan per tahap; jalankan `pnpm check`, `pnpm test`, `pnpm build`, `pnpm e2e`, packaging test dan smoke test installer Windows. UAT CEF LIVE Studio terpisah.

## Referensi Inno Setup

- [SetupIconFile](https://jrsoftware.org/ishelp/topic_setup_setupiconfile.htm) — ikon Setup/Uninstall; disarankan menyertakan 16, 32, 48, 64, dan 256 px.
- [WizardSmallImageFile](https://jrsoftware.org/ishelp/topic_setup_wizardsmallimagefile.htm) — gambar wizard persegi, menerima BMP/PNG dan menyesuaikan DPI.
- [WizardImageFile](https://jrsoftware.org/ishelp/topic_setup_wizardimagefile.htm) — gambar sisi kiri halaman Welcome/Setup Completed, rasio 164:314, menerima BMP/PNG.
