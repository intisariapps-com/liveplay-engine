# Rencana Audit dan Perbaikan UI/UX Dashboard dalam Dua Tema

**Status:** BERJALAN — perbaikan tahap awal tema sudah diterapkan dan diuji. Audit UI/UX menyeluruh lintas modal, viewport, keyboard, serta GenericGameWorkspace masih terbuka. ID terkait: `P27`, `S30-04`.

## Hasil implementasi 2027-01-01

- Token tema kini memisahkan permukaan kontrol biasa dan disabled; gaya tombol Dashboard dibatasi ke panel operator/sidebar agar tidak mewarnai preview/game. Teks tombol disabled tidak lagi diredupkan melalui opacity.
- Teks metadata ringkasan koin, kontrol simulasi, dan keterangan Studio Suara Multi-Provider dipertahankan minimal 12 px dan memakai warna gelap yang terbaca.
- Sweep E2E kini mengukur kontras tombol terlihat pada setiap tab Warung Bakso dan Panjat Pinang di dua tema, termasuk warna stop gradient, serta membuka modal jadwal LIVE, Setup Azure, dan konfirmasi pengosongan bank.
- Sweep menemukan tombol `Simpan Saja` dan `Muat Suara` di modal Setup Azure masih rendah kontras pada tema Gelap. Gaya aksi modal ditambahkan; disabled modal kini memiliki token state sendiri.
- Matriks responsive pada lebar 390 px melewati seluruh tab kedua game tanpa overflow horizontal atau tombol keluar viewport. Tes keyboard Tab membuktikan focus-visible 2 px dan kontras ring minimal 3:1 pada kedua tema.
- **Bukti:** `node --test tests/dashboard-theme.test.ts` (4/4), `pnpm check`, `pnpm test` dengan `LIVEPLAY_LOCAL_HTTPS=0` (695/695), `pnpm build`, `pnpm e2e` (lulus), dan `git diff --check`.
- **Cakupan yang belum dibuktikan:** audit komponen generik sebagai game aktif, semua modal/error/toast, ukuran selain 390 px dan zoom, serta peninjauan screenshot sebelum/sesudah. Tidak ada klaim UAT pemilik.

## Tujuan

Membuat Dashboard LivePlay konsisten dan mudah dibaca pada tema Terang maupun Gelap. Perbaikan meliputi hierarki teks, kontrol, tombol, status, fokus keyboard, dan dialog tanpa mengubah arti aksi, alur gameplay, data, atau tampilan siaran 9:16.

## Temuan awal

- Sweep browser lokal mencakup delapan tab Dashboard Warung Bakso dalam dua tema: Koneksi & Link, Siaran LIVE, Gameplay, Dialog & Reaksi, Audio & Cuaca, Simulator & Pantau, Database Penonton, dan Pengaturan Aplikasi. Sweep menemukan 235 kemunculan tombol yang terlihat; hitungan mencakup kontrol bersama yang tampil ulang saat tab berpindah, bukan 235 tombol unik.
- Pada tema Gelap, sebagian tombol gulir/simulasi dan tombol generik seperti **Pakai** masih memakai latar putih dengan teks terang. Ini membuat kontras rendah. Sejumlah kontrol nonaktif juga terlalu redup karena opacity.
- Screenshot menunjukkan teks sekunder ringkasan koin dan panel **Studio Suara Multi-Provider** kurang menonjol. Label bantuan, status, metadata, dan isi kartu juga memakai tingkat kontras/warna yang tidak seragam.
- Sweep visual awal belum mencakup seluruh dialog/modal, seluruh aksi tombol, seluruh game dalam kedua tema, atau ukuran layar yang berbeda. Daftar itu tetap menjadi pekerjaan audit, bukan dianggap lulus.

## Prinsip visual yang harus dipertahankan

1. Terang tetap sebagai tampilan bawaan dan tidak berubah tanpa alasan UX yang terdokumentasi.
2. Warna, ukuran, bobot, jarak, border, hover, active, focus, dan disabled dikelola melalui token/kelas semantik bersama; jangan menambah override per panel jika pola kontrolnya sama.
3. Teks isi umum minimal 14 px; teks metadata padat minimal 12 px dengan kontras yang cukup. Label penting, nilai, dan status tidak boleh dibedakan hanya lewat warna.
4. Tombol dibagi menurut makna: aksi utama (oranye dengan teks gelap yang terbaca), aksi sekunder, aksi aman/positif, dan destruktif. Aksi **Kirim**, **Simpan**, **Mulai**, **Reset**, dan tombol mini tetap mempertahankan makna dan tingkat prioritasnya.
5. Disabled harus terbaca sebagai nonaktif, tetap terbaca teksnya, dan tidak tampak seperti kontrol aktif. Focus-visible harus jelas pada keyboard.
6. Tema operator tidak mengubah iframe pratinjau, `/game`, warna game, atau overlay siaran.

## Tahapan kerja

### Tahap 1 — Inventaris dan aturan desain

- Catat setiap tab, panel, modal, dropdown, jenis tombol, input, status, empty/error/success state, dan kontrol disabled.
- Jalankan matriks tema Terang/Gelap untuk Warung Bakso, Panjat Pinang, dan `GenericGameWorkspace`; catat viewport desktop dan ukuran sempit yang didukung.
- Tetapkan token semantik untuk teks utama/sekunder, permukaan, border, tombol per peran, status, focus ring, dan disabled.
- Tandai kontras atau label yang gagal dengan screenshot/lokasi CSS dan perilaku yang diharapkan.

**Lulus:** setiap permukaan interaktif punya pemilik komponen, tema, keadaan, dan bukti sebelum/sesudah; tidak ada tab atau modal yang luput dari daftar. **Status saat ini: belum lulus**; cakupan inventaris modal/viewport/generic masih tersisa.

### Tahap 2 — Tipografi, tombol, dan kontrol bersama

- Rapikan hierarki teks kecil pada header ringkasan koin, subtitle Studio Suara Multi-Provider, helper text, metadata, label dan badge.
- Samakan tombol berdasar peran semantik, termasuk tombol generik tanpa kelas, tombol mini, pemilih simulasi, aksi utama oranye, serta gaya disabled/hover/active/focus.
- Samakan input, select, checkbox, range, tabel/list, badge dan indikator status di dua tema.
- Pertahankan kontrak aksi dan selektor/aksesibilitas yang digunakan tes; perubahan tampilan tidak boleh mengirim aksi ganda atau mengubah nilai.

**Lulus:** pada semua tab yang memakai komponen bersama, teks dan kontrol terbaca di dua tema; warna aksi tidak rancu; klik dan keyboard menghasilkan perilaku lama. **Status saat ini: sebagian**; sweep tombol dan focus-visible lulus, tetapi kontrol selain tombol serta generik belum tercakup.

### Tahap 3 — Penerapan lintas panel, game, dan dialog

- Terapkan aturan bersama pada seluruh panel Dashboard Warung Bakso, Panjat Pinang, dan tampilan generik.
- Audit dialog/modal konfirmasi, setup Azure/TTS, gift berurutan, siklus LIVE, impor/ekspor, peringatan, toast, error, dan konfirmasi reset.
- Perbaiki overflow, wrap teks panjang, tinggi/scroll panel, tabel, breakpoint, dan posisi dialog agar kontrol tidak tertutup atau keluar viewport.
- Pastikan pratinjau 9:16 serta game sumber tetap terisolasi dari tema Dashboard.

**Lulus:** seluruh panel/modal yang terinventarisasi bisa dibaca dan dioperasikan di dua tema pada viewport yang didukung, tanpa perubahan perilaku aksi. **Status saat ini: sebagian**; tiga modal utama yang diuji lulus dan perilaku interaksi E2E lulus, modal lain serta viewport sempit masih terbuka.

### Tahap 4 — Regresi visual dan perilaku

- Tambahkan tes kontrak token/kelas dan pengecekan kontras untuk pasangan teks-latar penting pada kedua tema; tes harus meliputi default, hover/focus, disabled, status dan dialog.
- Perluas E2E untuk mengganti tema, berpindah semua tab/game, membuka modal penting, mengaktifkan tombol dan memverifikasi state/action yang relevan.
- Bandingkan screenshot sebelum/sesudah pada viewport desktop dan sempit; verifikasi tab, preview iframe, overflow dan console error.
- Jalankan `pnpm check`, `pnpm test`, `pnpm build`, `pnpm e2e`, tes tema/multigame terkait, serta `git diff --check`.

**Lulus:** tes otomatis lulus, tidak ada regresi aksi, seluruh matriks visual ditinjau, focus-visible dan kontras lolos kriteria di bawah. Hasil simulator/browser lokal dilaporkan terpisah dari UAT operator. **Status saat ini: sebagian**; check/test/build/E2E, focus-visible dua tema, serta lebar 390 px lulus lokal, tetapi matriks screenshot, ukuran lain/zoom, generic, dan UAT belum lengkap.

## Kriteria penerimaan visual dan aksesibilitas

- Teks normal memenuhi rasio kontras minimal 4.5:1; teks besar minimal 3:1; batas/fokus kontrol dan indikator non-teks minimal 3:1 terhadap permukaan bersebelahan.
- Teks tidak diperkecil untuk mengejar muat; metadata padat tetap minimal 12 px dan tidak kehilangan kontras.
- Focus keyboard selalu tampak, tidak tertutup overflow, dan urutan Tab mengikuti urutan baca.
- Aksi utama, sekunder, aman, destruktif, hover, active, dan disabled mudah dibedakan dengan teks/ikon selain warna.
- Tidak ada tombol dengan teks/latar kontras rendah, termasuk tombol generic, mini, atau state disabled.
- Semua tab dan modal terdaftar diuji di dua tema; game/preview tetap independen.
- Konten panjang, nama panjang, resolusi sempit, dan zoom browser tidak membuat teks penting atau tombol terpotong.

## File yang diperkirakan terdampak saat implementasi

| Area | Kandidat file |
|---|---|
| Token tema dan styling global | `apps/dashboard/theme.css`, `apps/dashboard/dashboard-theme.ts` |
| Shell, navigasi, ringkasan koin, layout tab | `apps/dashboard/index.tsx`, `apps/dashboard/app-settings.tsx`, komponen ringkasan terkait |
| Workspace game | `apps/dashboard/games/warung-bakso/workspace.tsx`, `apps/dashboard/games/panjat-pinang/workspace.tsx`, `apps/dashboard/games/generic-workspace.tsx` |
| Tombol/panel/modal | `apps/dashboard/components/live-studio-panel.tsx`, `gift-sequence-panel.tsx`, `live-cycle-modal.tsx`, `dashboard-confirm-dialog.tsx`, `sanjung-bank-io.tsx`, `apps/dashboard/tts-voice-picker.tsx`, `apps/dashboard/tts-setup-modal.tsx` — finalisasi setelah inventaris |
| Tes | `tests/dashboard-theme.test.ts`, `tests/dashboard-multigame.test.ts`, browser flow di `scripts/browser.mjs`, dan tes kontrak CSS/kontras baru bila diperlukan |
| Dokumen | `docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md`, `docs/SRS.md`, `docs/TODO.md`, `docs/STATUS.md`, plan ini, serta plan aplikasi Windows terkait |

Daftar ini adalah radius kandidat, bukan janji semua file akan diubah. Tahap 1 harus mengunci sumber yang benar sebelum edit; perubahan runtime tetap mengikuti TDD dan CHANGE-IMPACT-GATE.

## Risiko dan batas

- Menyamakan semua tombol ke satu warna akan menghapus hirarki aksi; gunakan peran semantik.
- Selector global yang terlalu luas bisa mengubah checkbox/range atau tampilan game. Lindungi tipe kontrol dan iframe.
- Komponen bersama dapat dipakai lintas game; perubahan harus diuji untuk ketiganya.
- Syarat kontras dihitung pada warna final termasuk opacity dan overlay, bukan hanya token warna mentah.
- Audit lokal tidak membuktikan kenyamanan pada perangkat LIVE pemilik; sisakan UAT visual setelah kandidat selesai.
