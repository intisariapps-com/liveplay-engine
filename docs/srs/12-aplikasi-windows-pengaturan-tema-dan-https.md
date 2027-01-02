# SRS 12 — Aplikasi Windows, Pengaturan Dashboard, HTTPS Lokal, dan Tema

> **Status: IMPLEMENTASI BERTAHAP.** Tab Pengaturan Aplikasi, tema Terang/Gelap, helper setup HTTPS, route loopback ber-token, penyimpanan cert user-data, verifikasi ACL, diagnostik tahap error, dan status `needs-restart` telah diimplementasikan. Launcher Operator kini memuat Dashboard dalam jendela WebView2 dan memiliki lifecycle server sampai jendela ditutup. Setup membawa Microsoft-signed WebView2 Evergreen Bootstrapper untuk runtime yang belum terpasang. `npm run build:setup` lulus dengan smoke WebView2; instalasi bersih, browser/CEF/WSS, dan UAT pemilik tetap perlu bukti. Log HTTPS lama pemilik tidak mencatat tahap gagal sehingga sebab percobaan itu belum dapat dipastikan. Rencana audit UI/UX ada di [plan audit Dashboard](../plans/plan-audit-ui-ux-tema-dashboard.md); rencana produk/installer ada di [plan aplikasi Windows](../plans/plan-aplikasi-windows-pengaturan-https-tema.md). ID produk terkait: `P27`; kebutuhan sistem: `S30`; transport HTTPS runtime tetap mengikuti `S20`.

## Sumber kode aktual dan selisih

- `packaging/release-folder.mjs` tetap menghasilkan folder rilis portable dan menjalankan check/build/test. Opsi `--setup` (perintah `pnpm build:setup`) menambahkan compile Inno Setup dari payload yang sama; `pnpm build:release` tidak mensyaratkan ISCC.
- `packaging/windows/LivePlay.iss` memasang payload Node 24 x64 secara per-user ke `%LOCALAPPDATA%\Programs\LivePlay`, membuat shortcut Start Menu/Desktop, dan menawarkan launch setelah setup. Setup memeriksa WebView2 Evergreen Runtime dan menjalankan bootstrapper Microsoft bertanda tangan bila runtime belum ada; tahap ini memerlukan internet hanya jika runtime belum terpasang. Metadata versi/file version berasal dari manifest; output setup mendapat `SETUP-SHA256.txt`.
- Setup publik (`npm run build:setup`) memasang **satu entrypoint aplikasi utama** (`LivePlay.Operator.exe`, WinForms + WebView2 tanpa console) pada shortcut Start Menu, Desktop, dan post-install. Berkas Dev/terminal (`Start LivePlay.cmd`, `Start LivePlay (Admin).cmd`, `Cek LivePlay.cmd`) dan dokumen internal (`MANUAL_TESTING.md`, `README.txt`, `VERSI.txt`, `RELEASE-MANIFEST.json`) tidak disertakan di folder instalasi `{app}` Setup publik (tetap tersedia pada build portable internal `npm run build:release`). Untuk installer internal bermode terminal terbuka, tersedia perintah terpisah `npm run build:setupdev` (`--setup --dev`) yang menghasilkan `LivePlay-Setup-Dev-vX.X.X.exe` dengan `dev/Start LivePlay.cmd`, `dev/Start LivePlay (Admin).cmd`, serta shortcut Start Menu **LivePlay Dev (Terminal)** di atas payload bundle `runtime/server.mjs` yang sama. Build Setup terbaru lulus; clean install belum dibuktikan.
- `packaging/windows/launcher/LivePlay.Operator.csproj` menargetkan .NET Framework 4.6.2 x64, mengunci SDK NuGet WebView2, dan memakai `App.config` (`<probing privatePath="bin" />`) sehingga assembly managed WebView2 (`Microsoft.Web.WebView2.*.dll`) ditempatkan rapi di `bin\` sementara `WebView2Loader.dll` tetap di samping `LivePlay.Operator.exe`. Build Setup memerlukan .NET SDK dan memverifikasi tanda tangan bootstrapper dengan Authenticode Microsoft. PC target memerlukan .NET Framework 4.6.2+ dan WebView2 Runtime.
- Operator menjalankan `runtime/node.exe runtime/server.mjs --no-open` (bundle tunggal `esbuild` yang di-minify; dengan fallback ke `apps/server/cli.ts` pada build portable) dengan `PORT=3210`, menunggu `/health`, lalu memuat Dashboard di jendela LivePlay sendiri. Sebelum memulai server, launcher membedakan health LivePlay yang telah aktif dari port 3210 yang dipakai layanan lain. Port bentrok tidak memicu fallback atau menghentikan proses asing. Stdout/stderr disimpan di `%LOCALAPPDATA%\.liveplay\logs`; file aktif dibatasi 2 MB dan maksimal lima file disimpan. Menutup jendela Dashboard meminta shutdown lewat named pipe random per-run dengan satu pesan tetap `shutdown`; bila proses belum berhenti setelah 10 detik, `taskkill /T /F` menutup child tree lalu `Process.Kill()` menjadi fallback terakhir.
- CLI hanya membuka Dashboard otomatis bila `stdin` dan `stdout` TTY interaktif. Menyembunyikan jendela `.cmd` saja tidak memenuhi mode Operator: prompt tidak dapat dipakai dan output/error tidak punya tujuan yang bisa dilihat.
- `packaging/installer-config.ts` memilih compiler melalui `INNO_SETUP_COMPILER` atau path standar Inno Setup 6/7 dan memetakan semver LivePlay ke metadata file version Windows. Inno Setup 6.7.3 berhasil mengompilasi source; `VersionInfoProductVersion` menggunakan versi numerik file Windows yang diturunkan dari versi manifest.
- `packaging/windows/LivePlay.iss` memakai `liveplay.ico` untuk Setup/Uninstall, icon executable dan shortcut; `wizard-small.png` untuk sudut wizard. `scripts/build.mjs` menyalin `apps/dashboard/favicon.ico` ke `dist` dan HTML Dashboard menautkannya; runtime menyajikan `/favicon.ico`. Tidak ada art portrait 164:314, jadi wizard memakai artwork besar bawaan. Asal/hash tercatat di `packaging/windows/assets/ASSET-SOURCES.md`; tampilan DPI masih UAT.
- `packaging/stage.ts` mengemas runtime secara allowlist untuk build portable internal (`npm run build:release`). Untuk Setup publik (`npm run build:setup`), `packaging/bundle-server.mjs` mem-bundle `apps/server/cli.ts` memakai `esbuild` (ESM, minified) menjadi satu berkas `runtime/server.mjs` sehingga `node_modules/` dan berkas `.ts` mentah (`apps/`, `games/`, `packages/`, `scripts/`) tidak masuk ke `{app}`. Folder `{app}` Setup publik hanya memuat `LivePlay.Operator.exe`, `LivePlay.Operator.exe.config`, `WebView2Loader.dll`, `bin/` (2 DLL WebView2), dan `runtime/` (`node.exe`, `server.mjs`, `dist/`, `assets/`, `tools/mkcert.exe`, `licenses/NODE-LICENSE.txt`, `licenses/MKCERT-LICENSE.txt`). `WebView2Bootstrapper.exe` diekstrak Inno Setup ke `{tmp}` dengan `deleteafterinstall` agar tidak tertinggal di `{app}`. Build Setup memverifikasi `mkcert` v1.4.4 dengan SHA-256 tetap dan tidak membawa CA maupun cert/key host. Bundling server bertujuan merapikan distribusi dan mengurangi jumlah berkas, bukan diklaim sebagai enkripsi/perlindungan kode anti-modifikasi.
- `scripts/setup-local-https.mjs` memerlukan `mkcert` di PATH, melakukan `mkcert -install`, lalu menulis `certs/localhost.pem` dan `certs/localhost-key.pem` di root proyek.
- `apps/server/local-https.ts` membaca pasangan cert/key pada startup dan fallback ke HTTP jika tidak ada atau invalid. `LIVEPLAY_LOCAL_HTTPS=0` dapat memaksa HTTP.
- `apps/server/local-https-setup.ts` memberi awalan `*` pada SID saat memanggil `icacls` (format SID yang diterima perintah), lalu membaca ulang DACL: pewarisan harus mati dan hanya akun aktif serta `NT AUTHORITY\\SYSTEM` yang mendapat full control. Error helper dipetakan ke tahap/kode stabil (`directory`, `acl-protect`, `mkcert-install`, `certificate-issue`, `certificate-validate`, `certificate-write`); `apps/server/cli.ts` menulis hanya tahap/kode ke log Operator dan UI menampilkan pesan aman yang mengarahkan perbaikan. Output alat, path akun, token, sertifikat, dan private key tidak direkam.
- `apps/dashboard/index.tsx` menampilkan tab global Pengaturan Aplikasi tanpa bergantung pada game aktif. `apps/dashboard/app-settings.tsx` menawarkan tema Terang/Gelap dan status transport HTTPS; `apps/dashboard/local-https-client.ts` mengirim setup dan langsung menyegarkan snapshot operator setelah berhasil.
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

### Implementasi source — entrypoint publik vs portable internal

1. **Setup publik (`LivePlay-Setup-vX.X.X.exe`):** hanya memasang entrypoint **LivePlay** (`LivePlay.Operator.exe`, tanpa console, WebView2 Dashboard) pada shortcut Start Menu, Desktop, dan post-install. Berkas `.cmd` terminal, dokumen QA internal (`MANUAL_TESTING.md`), `node_modules/`, dan source `.ts` mentah tidak ikut dipasang ke `{app}`.
2. **Build portable internal (`npm run build:release`):** tetap menyediakan `Start LivePlay.cmd`, `Start LivePlay (Admin).cmd`, dan `Cek LivePlay.cmd` dengan console/prompt CLI interaktif untuk kebutuhan diagnosis dan pengembangan internal.
3. **LivePlay (Operator):** executable Windows x64 tanpa console menjadi parent/manager server (`runtime/node.exe runtime/server.mjs`) dan jendela Dashboard WebView2. Pengguna tidak perlu membuka browser eksternal atau jendela terminal. Startup/error dan akses log tetap tersedia pada layar aplikasi.
4. Dashboard berjalan sampai jendela LivePlay ditutup. Close mengirim shutdown tertib pada server milik launcher dan tidak mengganggu server yang sudah aktif atau proses lain di port 3210. Stdout/stderr masuk log lokal yang dibatasi, tanpa token operator, private key, atau kredensial.
5. Mode Operator memakai UI Dashboard atau kontrol launcher yang telah ditetapkan; tidak boleh membuat endpoint shell/CLI arbitrer.
6. Lisensi open-source wajib (`NODE-LICENSE.txt`, `MKCERT-LICENSE.txt`) tetap disertakan secara rapi di `runtime/licenses/`.

**Bukti lokal:** `npm run build:setup` lulus `pnpm check`, `pnpm test` (717/717) dan pipeline packaging. Smoke Windows menjalankan launcher, menunggu server health, memuat Dashboard lokal dengan WebView2, dan menghentikan server melalui named pipe. Bootstrapper yang dimasukkan ke installer lulus Authenticode dengan signer Microsoft Corporation.
**Belum dibuktikan:** clean install/update/uninstall, startup error/port conflict secara visual pada paket terpasang, Shortcut Dev sesudah install, Setup runtime pada PC tanpa WebView2, dan UAT.

### Kriteria penerimaan launcher

- Build membuat satu installer dan kedua entrypoint; installer membuat shortcut bernama jelas dan menjalankan mode Operator setelah install bila opsi launch dipilih.
- Mode Dev menampilkan log dan menerima prompt; mode Operator tidak menampilkan terminal/browser eksternal, membuka Dashboard di WebView2 setelah readiness, serta menampilkan alasan bila startup gagal.
- Menutup jendela Dashboard menutup server milik launcher sesuai urutan tanpa child yatim. Server yang sudah aktif atau port milik aplikasi lain tidak dihentikan oleh launcher baru.
- Setup memastikan WebView2 Runtime ada: gunakan Runtime terpasang, atau jalankan bootstrapper Evergreen bertanda tangan Microsoft pada akun pengguna; bila pengunduhan/pemasangan gagal, launcher memberi arahan yang jelas.
- Log Operator berada di user-data, punya batas/rotasi yang ditentukan, dan tidak memuat rahasia.
- Kedua mode lulus smoke test Windows x64, clean install/update/uninstall, serta retensi data `%LOCALAPPDATA%\.liveplay`.

## S30-05 — Identitas visual dan feedback startup aplikasi

### Kondisi aktual

- Layar startup Operator memakai latar Midnight Navy `#0E1223`, kartu navy terang, ikon aplikasi, wordmark “Live” putih + “Play” cyan, judul status putih, detail Cool Silver, dan tombol log/tutup beraksen cyan/biru.
- Progress bar indeterminate WinForms tampil selama startup. Indikator disembunyikan ketika Dashboard siap atau startup gagal; pesan tahap aktual dan tombol log/tutup tetap tersedia.

### Standar visual LivePlay

| Elemen | Nama | HEX | RGB | Pemakaian |
| --- | --- | --- | --- | --- |
| Latar utama | Midnight Navy | `#0E1223` | `14, 18, 35` | Latar gelap aplikasi, sidebar, dan startup Operator |
| Highlight ikon | Electric Cyan | `#05E0FC` | `5, 224, 252` | Aksen primer dan sisi kiri-atas ikon |
| Wordmark/link | Bright Cyan | `#08E3FB` | `8, 227, 251` | Teks “Play”, link dan elemen interaktif |
| Faset biru | Ocean Blue | `#2894C9` | `40, 148, 201` | Faset ikon dan transisi gradasi |
| Transisi tengah | Deep Violet | `#6C5596` | `108, 85, 150` | Transisi gradasi cyan ke magenta |
| Faset plum | Berry Plum | `#C14685` | `193, 70, 133` | Faset dalam sisi magenta ikon |
| Status live/CTA | Live Magenta | `#FB2B6E` | `251, 43, 110` | Status LIVE dan aksen CTA penting |
| Teks utama | Pure White | `#FEFEFE` | `254, 254, 254` | Wordmark “Live” dan teks utama pada latar gelap |
| Teks sekunder | Cool Silver | `#9FB1CA` | `159, 177, 202` | Subjudul, keterangan sekunder, border halus |

Gradasi identitas bergerak diagonal 135°: `#05E0FC` → `#2894C9` → `#6C5596` → `#FB2B6E` pada stop 0%, 32%, 58%, dan 100%. Proporsi 70% permukaan gelap, 20% teks netral, dan 10% aksen adalah panduan komposisi, bukan batas hitung kaku. Teks kecil harus tetap memenuhi kontras aksesibilitas; jangan memakai cyan atau magenta terang sebagai paragraf kecil tanpa permukaan/warna teks yang lolos kontras.

Token CSS rujukan:

```css
:root {
  --lp-bg: #0E1223;
  --lp-cyan: #05E0FC;
  --lp-cyan-text: #08E3FB;
  --lp-blue-facet: #2894C9;
  --lp-violet: #6C5596;
  --lp-plum-facet: #C14685;
  --lp-magenta: #FB2B6E;
  --lp-text-primary: #FEFEFE;
  --lp-text-secondary: #9FB1CA;
  --lp-gradient: linear-gradient(135deg, #05E0FC 0%, #2894C9 32%, #6C5596 58%, #FB2B6E 100%);
}
```

### Perilaku visual startup

1. Panel startup memakai permukaan Midnight Navy dengan wordmark/icon LivePlay dan token warna di atas. Warna logo mengikuti palet; teks informatif tetap putih/perak.
2. Tampilkan indikator loading **indeterminate** yang halus, bukan progress persen. Indikator hanya tampil saat startup sedang bekerja dan berhenti saat Dashboard siap atau error ditampilkan.
3. Pertahankan pesan tahap nyata yang sudah dimiliki launcher, seperti “Memastikan WebView2 tersedia”, “Memeriksa port layanan”, “Menunggu layanan lokal siap”, dan “Membuka Dashboard”. Tidak membuat estimasi durasi atau persentase palsu.
4. Saat terjadi error, hentikan animasi, pertahankan sebab/actionable message, dan sediakan akses log serta tombol tutup.
5. Verifikasi ukuran jendela, high-DPI, keyboard focus, teks dan kontras; Dashboard setelah startup tetap mengikuti preferensi tema Dashboard yang tersimpan dan tidak dipaksa berubah oleh warna panel launcher.

**Status:** palet dan tampilan startup diimplementasikan. Build dan smoke launcher lulus; pemeriksaan manual visual pada resolusi/DPI pemilik masih termasuk UAT installer.

### Kriteria penerimaan

- Instalasi bersih Windows x64 membuat shortcut yang menjalankan aplikasi.
- Build menghasilkan satu Setup `.exe` repeatable; identitas ikon tampil pada Setup/Uninstall dan shortcut, sedangkan aset wizard tampil benar pada DPI yang diuji atau memakai fallback bawaan bila aset opsional belum disediakan.
- Upgrade tidak merusak data lokal; uninstall memisahkan aplikasi dari data user.
- Payload, versi, shortcut dan lifecycle menjalankan aplikasi cocok dengan manifest LivePlay; update/uninstall tidak menghapus database, token operator, sertifikat atau preferensi di user-data.
- Setup diuji pada akun Windows operator; mkcert trust disimpan oleh akun pemanggil tanpa elevasi otomatis. Akun CEF yang berbeda harus diuji tersendiri.

## S30-02 — Setup HTTPS lokal satu kali

### Implementasi saat ini

1. Tab **Pengaturan Aplikasi** menampilkan transport runtime (`HTTP`/`HTTPS`) dan state: `not-installed`, `setup-running`, `needs-restart`, `active`, `failed`, `unavailable`, atau `disabled`. Status aktif diturunkan dari listener yang berjalan, bukan hanya keberadaan cert.
2. Tombol setup mengirim POST `/api/local-https/setup` dengan token operator. Route menolak permintaan forwarded/non-loopback, request tanpa token, menjalankan hanya callback tetap yang disediakan CLI, dan menolak setup bersamaan. Tidak ada endpoint shell, executable, path, atau argumen bebas.
3. Setup mengemas mkcert Windows v1.4.4 yang dipin lewat SHA-256 `D2660B50A9ED59EADA480750561C96ABC2ED4C9A38C6A24D93E30E0977631398`. Build Setup hanya menerima binary dengan versi dan hash tersebut, tidak mengunduh binary secara otomatis, dan menyertakan lisensi BSD. Build portable/dev repo dapat menggunakan skrip `npm run setup:https` yang sudah ada.
4. Helper menaruh `CAROOT` di `%LOCALAPPDATA%\\.liveplay\\mkcert-ca`, menjalankan `mkcert -install`, lalu menerbitkan SAN tetap `127.0.0.1`, `localhost`, dan `::1`. Implementasi mkcert Windows membuka Windows ROOT store proses pemanggil; aksi dijalankan sebagai akun operator yang sedang login, tanpa elevasi otomatis/UAC. Setup browser/CEF untuk akun lain tidak dijamin.
5. Sertifikat/key aktif berada di `%LOCALAPPDATA%\\.liveplay\\certs\\localhost.pem` dan `localhost-key.pem`. ACL folder dibatasi ke SID akun Windows aktif dan SYSTEM; private key tidak ada di paket, Program Files, atau repo. CA root private key disimpan terpisah di `mkcert-ca` dengan ACL serupa. Test injeksi menguji bahwa dua direktori diproteksi; bukti ACL Windows aktual menunggu UAT.
6. Pasangan cert dicek terhadap expiry, SAN dan kecocokan cryptographic key. Cert baru dibuat ke subfolder sementara lalu divalidasi sebelum mengganti file aktif. Penanda fingerprint CA mencegah penerbitan ulang bila CA dan pasangan valid masih sama. Kegagalan/hasil parsial mempertahankan pasangan sebelumnya dan dapat dicoba kembali.
7. Setup tidak restart server atau mengganggu sesi. Sukses melaporkan `needs-restart`; setelah LivePlay ditutup/dibuka lagi, resolver lebih memilih cert user-data dan status menjadi `active` hanya jika server benar-benar memuat HTTPS. HTTP fallback tetap tersedia bila file tidak ada/invalid atau `LIVEPLAY_LOCAL_HTTPS=0`.
8. Helper terpaketkan hanya di Setup dan route tidak melakukan tindakan trust pada build tanpa helper. Helper/CA/cert tidak dibawa ke ZIP release. Setup ulang tidak mencabut CA otomatis. Cert legacy folder proyek masih dipakai sebagai fallback dev ketika belum ada cert user-data; migrasi otomatis tidak dilakukan.

### Kriteria penerimaan

- HTTP fallback tetap berjalan jika setup belum dilakukan atau cert rusak.
- Pada Windows target, tombol membuat CA/cert untuk akun saat ini dan listener aktif setelah restart; browser target dan CEF LIVE Studio mempercayainya. Status HTTPS server saja tidak membuktikan trust CEF.
- Operasi harian tidak menjalankan UAC. Jika ACL/trust store menolak akses, UI melaporkan kegagalan aman; langkah manual yang diperlukan akan dicatat dari hasil UAT, bukan mengklaim elevasi satu kali.
- Tes otomatis membuktikan helper missing, validasi cert gagal, retry/idempotensi, route auth, penolakan request forwarded, dan `needs-restart`. UAT Windows/CEF masih menunggu.

## S30-03 — Tab Pengaturan Aplikasi

### Implementasi saat ini

- Tab global **Pengaturan Aplikasi** tersedia di sidebar untuk seluruh pilihan game.
- Panel **Tema Dashboard** menyediakan pilihan Terang/Gelap yang langsung diterapkan dan dipulihkan dari localStorage setelah reload.
- Panel **HTTPS Lokal** menampilkan transport aktual, state, pesan hasil dan restart, serta tombol setup yang nonaktif bila helper tidak ada, listener sudah HTTPS, sertifikat telah siap, atau setup sedang berjalan.
- Panel **AI & Profil Chrome Gemini** menampilkan status Local Sidecar (`127.0.0.1:4981`), daftar profil Chrome yang tersimpan di `%LOCALAPPDATA%\.liveplay\gemini-sidecar\profiles.json`, badge status 4-mode anti-false-alarm (`active`, `syncing`, `cookie_expired_sync_only`, `login_required`) serta status `Cookies: Tersimpan` saat sidecar offline, cooldown polling cerdas (`300 dtk` aktif / `25 dtk` non-aktif), tombol **Nyalakan/Hentikan Sidecar** (mengelola proses Python lokal dan otomatis berhenti bersih saat LivePlay ditutup tanpa proses yatim), **Tambah Profil**, **Buka Chrome Login (`--headed`)**, **Sync Semua (Headless)**, **Cek Ulang**, dan **Hapus** melalui rute POST bertoken & anti-tunnel (`/api/gemini-setup/*`, validasi `profileId` `^[a-z0-9_-]{2,24}$`, `execFile` tanpa shell, tanpa membocorkan isi cookie).
- API setup memakai timeout frontend 60 detik dan token operator; status operator ikut diperbarui sesudah aksi.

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

## S30-06 — Standar Layout Sub-Tab Horizontal (*Zero-Scroll*) & Penyelarasan Penuh Mode Gelap

Standar permanen komposisi panel Dashboard LivePlay untuk seluruh game aktif maupun game baru:

1. **Pola Navigasi 2-Lapis Tanpa Scroll Vertikal Panjang & Paritas Sidebar Lintas Game:**
   - Sidebar kiri menampilkan **Domain Utama yang seragam 1:1 untuk seluruh game** (`1. Koneksi & Link`, `2. Siaran LIVE`, `3. Gameplay`, `4. Dialog & Reaksi`, `5. Audio & Cuaca`, `6. Simulator & Pantau`, `Database Penonton`, `Panduan Fitur`, `Pengaturan Aplikasi`) tanpa tombol sidebar duplikat/khusus per game.
   - Setiap domain yang memiliki `>= 2` sub-bagian wajib menampilkan **Sub-Tab Horizontal *In-Place*** (`.panel-subtabs` dengan `role="tablist"`, `role="tab"`, `aria-selected`, mengikuti pola `Database Penonton`) di bagian atas panel agar operator dapat berpindah sub-fitur langsung tanpa menggulir panjang ke bawah.
   - Pemetaan standar: `2. Siaran LIVE` (`Siaran & Jadwal LIVE` | `Portal Switcher`), `3. Gameplay` Panjat Pinang (`Aturan Gameplay` | `Sesi Istirahat` | `Tanya Jawab MC (AI)`), `Panduan Fitur` global (`Perintah Chat` | `Fitur Otomatis` + status `AKTIF`/`MATI` live & tombol pintasan `Atur →` | `Daftar Gift` | `Kamus Log Terminal`), `Pengaturan Aplikasi` (`Tema & Tampilan` | `HTTPS Lokal` | `AI & Profil Chrome`), `Audio & Cuaca` (`Suara Ucapan (TTS)` | `Suasana Latar & SFX`), `Dialog & Reaksi` Warung Bakso (`Kontrol & Gaya` | `Bank SQLite` | `Keyword Chat Luar`), dan `Koneksi / Sumber` (`Sumber & Pengaturan` | `Diagnostik TikFinity`).
2. **Penyelarasan Penuh Token Mode Gelap & Terang Lintas Seluruh Tab:**
   - Seluruh **label input/form, deskripsi kartu, dan status operasional** pada seluruh tab di Mode Gelap — termasuk **Koneksi & Link** (`.tunnel-meta`, `.tunnel-row span`), **Siaran LIVE** (`.live-cycle-heading`, `.live-cycle-card > p`, `.cycle-summary`, `.sim-toggle`, `.kill-note.studio-standard-note`), **Audio & Cuaca** (`.tts-* label`, `.tts-role-desc`, `.tts-check-row`), **Simulator & Pantau** (`.unified-cmd label`, `.sim-follow-choice`, `.gift-note-line`, `.gi-sub`), **Tanya Jawab MC**, dan **Pengaturan Aplikasi** (`.app-settings-*`, `.gemini-profile-row`) — wajib memakai **`var(--dashboard-text)` (`#e0ebe5`)** agar tajam & seragam, sedangkan `var(--dashboard-muted)` (`#a9bcb2`) hanya dipakai untuk placeholder, kontrol disabled, atau sub-tab nonaktif.
   - Tombol aksi primer (`.send`) memakai `--dashboard-primary-bg`, dan tema tidak pernah menyentuh permukaan `/game` atau pratinjau `9:16`.

## Matriks verifikasi TARGET

| Domain | Bukti yang dibutuhkan |
|---|---|
| Dashboard/theme | tes preferensi persist, lintas game/tab, storage failure, semua kontrol/dialog di dua tema, browser E2E |
| Transport/setup | tes state status, route auth/forwarding, cert pairing, SAN, expiry, ACL protector, repeat setup, server restart dan HTTP fallback |
| Installer | packaging allowlist, manifest hash, Windows clean install/update/uninstall, akun standar/admin, Node/mkcert dependency path |
| LIVE Studio | UAT perangkat membuktikan root trust pada CEF, `https://127.0.0.1:<port>/game.html` dan `wss://` setelah setup satu kali |

Semua hasil simulator/otomasi harus dibedakan dari UAT Windows pemilik dan TikFinity/LIVE nyata. Sampai tes implementasi lulus, butir di dokumen ini tetap TARGET.
