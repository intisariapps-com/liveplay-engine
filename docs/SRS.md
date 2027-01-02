# LivePlay • Indeks Master SRS (`v0.9.0-beta.7.43`)

> **Struktur Modular:** Dokumen SRS telah dipecah per domain di folder [`docs/srs/`](srs/). README setiap game mengikuti [Standar Struktur SRS Per Game](srs/11-standar-struktur-srs-per-game.md), dengan peta kode, indeks domain, spesifikasi mandiri, dan verifikasi.
> **Bukti Pengujian Aktual:** Lihat [STATUS.md](STATUS.md) (*Verified-Only*).  
> **Peta Arsitektur & Audit `CHANGE-IMPACT-GATE`:** Lihat [SRS-SYSTEM-BLUEPRINT.md](SRS-SYSTEM-BLUEPRINT.md) dan [ARCHITECTURE-PERMANENT-BOUNDARIES.md](ARCHITECTURE-PERMANENT-BOUNDARIES.md).

---

## Indeks Bagian SRS (`docs/srs/`)

| # | Bagian / Domain | Kode Spesifikasi | Berkas |
| :-: | :--- | :--- | :--- |
| **01** | **Inti Engine, Registry Multi-Game & Kontrak Sesi** | `S01–S04`, `U09` | [01-core-session-registry.md](srs/01-core-session-registry.md) |
| **02** | **Transport, CLI, Loopback, Tunnel & HTTPS Lokal** | `S17`, `S20` (HTTPS), `linkMode` | [02-transport-tunnel-https.md](srs/02-transport-tunnel-https.md) |
| **03** | **Dashboard Permanen, Siaran LIVE, Alur Setup & Koin Harian** | `S09`, `S19.6–S19.8`, `S20.1`, `S25`, `S26`, `S29` | [03-dashboard-live-cycle-coins.md](srs/03-dashboard-live-cycle-coins.md) |
| **04** | **Ekonomi Gift, Psikologi Saweran 6-Tier & Visual 9:16** | `S12`, `S16`, `S18`, `S25` | [04-gift-economy-6tier.md](srs/04-gift-economy-6tier.md) |
| **05** | **Audio, Ambience Sinkron & TTS Multi-Provider** | `S06`, `S21` (`ttsRoles`) | [05-audio-tts-ambience.md](srs/05-audio-tts-ambience.md) |
| **06** | **Warung Bakso: SRS Gameplay, Parser, Gift 3D, Visual, Dialog, Modul 8, VIP Meja, Tap TTS, Interaksi & Order Follow** | `S08`, `S11–S16`, `S18–S24`, `WB-MOD8`, `WB-PAY-WALK`, `WB-PAY-DIALOG`, `WB-GIFT-ENTRY`, `WB-VIP-SEAT-1COIN`, `WB-VIP-SEAT-ALL-6-GIFTS`, `WB-TAP-TTS-100`, `WB-INTERACTION-CONTROLS`, `WB-QUICK-BAKSO`, `WB-BAKSO-FOLLOW-GATE`, `WB-ORDER-PRIORITY`, `WB-VIP-CTA-100`, `WB-SANJUNG-SESSION-ROTATION`, `WB-SERVE-INTERVAL-TTS`, `WB-SERVE-CAMERA`, `WB-SERVE-HANDOFF-CAM` | [warung-bakso/README.md](srs/warung-bakso/README.md) · [Order Follow](srs/warung-bakso/28-follow-gated-order-dan-prioritas.md) · [Jeda penyajian & ucapan pesanan](srs/warung-bakso/29-jeda-penyajian-dan-ucapan-pesanan.md) · [Indeks tombol Aksi Cepat](srs/warung-bakso/09-interaksi-penonton-dashboard.md) · [Enam SRS gift per item](srs/warung-bakso/README.md#srs-mandiri--daftar-6-gift-berurutan) · [Tombol Bakso](srs/warung-bakso/27-bakso.md) · [Tap/LIKE TTS](srs/warung-bakso/08-tap-layar-like-tts.md) · [VIP Meja](srs/warung-bakso/07-vip-meja-gift-one-coin.md) · [Modul 8](srs/warung-bakso/06-payment-dine-dash.md) · [Rotasi dialog](srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md#13-rotasi-dialog-tanpa-pengulangan-per-sesi-wb-sanjung-session-rotation) |
| **07** | **Bank Dialog S.A.N.J.U.N.G. V5/V6 & Profil Penonton** | `S22`, `S23`, `S24` | [07-sanjung-dialogue-viewer-history.md](srs/07-sanjung-dialogue-viewer-history.md) |
| **08** | **Peta Status, Revisi Historis Beta 7 & Roadmap** | `S05`, `S07`, `S10`, Fase 9 | [08-roadmap-and-revisions.md](srs/08-roadmap-and-revisions.md) |
| **09** | **Arsitektur & Skema Database SQLite Lokal (`13+` Tabel)** | `S22–S27`, `eval-store`, `settings.db` | [09-database-sqlite.md](srs/09-database-sqlite.md) |
| **10** | **Standar Permanen Game Baru — Anti-Static & Blueprint Kode/Animasi** | `S28`, `ANTI_STATIC_CONTRACT` | [10-standar-game-baru-anti-static.md](srs/10-standar-game-baru-anti-static.md) |
| **11** | **Standar Struktur SRS Per Game** | Struktur modular, peta sumber kode, kriteria penerimaan, dan verifikasi berbasis kode aktual | [11-standar-struktur-srs-per-game.md](srs/11-standar-struktur-srs-per-game.md) |
| **12** | **Aplikasi Windows, Pengaturan Dashboard, HTTPS Lokal, dan Tema** | `P27`, `S30` (Dashboard WebView2 dan lifecycle close diimplementasikan; palet dan tampilan startup terimplementasi; visual DPI/instalasi/UAT masih perlu divalidasi; audit tema menyeluruh berjalan) | [12-aplikasi-windows-pengaturan-tema-dan-https.md](srs/12-aplikasi-windows-pengaturan-tema-dan-https.md) · [plan aplikasi Windows](plans/plan-aplikasi-windows-pengaturan-https-tema.md) · [plan audit UI/UX tema](plans/plan-audit-ui-ux-tema-dashboard.md) |
| **13** | **Perbandingan & Paritas Fitur Multi-Game (`warung-bakso` vs `panjat-pinang`)** | `S31`, `PARITY-MATRIX` (`S31-01` s.d. `S31-08`) | [13-perbandingan-dan-paritas-multi-game.md](srs/13-perbandingan-dan-paritas-multi-game.md) |

Perbaikan jalur keluar pelanggan Warung Bakso (tepi kiri/kanan, belok di ujung meja, fase `LEAVING` 3 detik) tercatat pada [SRS gameplay Warung Bakso](srs/warung-bakso/01-gameplay-alur-antrean-meja.md).

Perilaku jangkar nameplate di atas kepala, slot spawn karakter, dan pencegahan tumpang tindih tercatat pada [SRS visual Warung Bakso](srs/warung-bakso/04-visual-3d-kamera-hud-dan-zona-aman.md); nameplate disembunyikan sampai seluruh kotaknya masuk viewport agar tidak tampak terpisah dari karakter saat spawn/keluar.

Pemicu bayar `PAY/BAYAL`, jalan pelanggan ke koki, bank minimal 100 dialog bayar SQLite, dan urutan karakter masuk → gift di pusat adegan → keluar tercatat pada [SRS Modul 8 Warung Bakso](srs/warung-bakso/06-payment-dine-dash.md). Enam gift unggulan membuka akses VIP T1–T6 dengan durasi 30/60/90/180/300/600 detik per unit dan cap 30 menit sesuai [SRS VIP](srs/warung-bakso/07-vip-meja-gift-one-coin.md); gift lain tidak otomatis memenuhi syarat. Nameplate VIP menampilkan saldo snapshot sebagai `VIP · MM:SS` (pecahan detik dibulatkan ke atas), tidak berkurang saat antre/jeda, serta tetap berada dalam pengukuran safe-zone 9:16.

Kontrol gift pada tab Interaksi penonton Warung Bakso hanya memakai Daftar 6 Gift Berurutan; spesifikasi visual key dan perilaku gift runtime tetap di [SRS gift Warung Bakso](srs/warung-bakso/03-gift-6tier-hype-dan-animasi-3d.md).

Rincian mandiri untuk setiap baris Daftar 6 Gift Berurutan tersedia melalui [indeks SRS gift per item](srs/warung-bakso/README.md#srs-mandiri--daftar-6-gift-berurutan): Mawar, Parfum, Donat, Corgi, Galaxy T5, dan TikTok Universe T6. Galaxy T5/T6 memakai visual key yang sama, tetapi mempertahankan tier dan identitas receipt sendiri.

Kartu Daftar 6 Gift Berurutan menjelaskan animasi yang dipakai dan ditampilkan sebagai daftar vertikal bernomor satu gift per baris, bukan grid kartu. Katalog Panjat Pinang memakai metadata khusus yang menyelaraskan gift simulator, koin/tier, dan label efek, termasuk keterangan saat visual inti dipakai bersama. Rinciannya di [SRS gift Warung Bakso](srs/warung-bakso/03-gift-6tier-hype-dan-animasi-3d.md) dan [SRS gift Panjat Pinang](srs/panjat-pinang/03-gift-6tier-hype-dan-animasi-3d.md).

Tangki Hype bersama Warung Bakso sudah dihapus; gift kini memicu satu adegan langsung dan energi pribadi like tetap tersimpan di SQLite. Mode `hypeOverflowCap=no-overflow` tetap berlaku khusus Panjat Pinang. Lihat [SRS gift Warung Bakso](srs/warung-bakso/03-gift-6tier-hype-dan-animasi-3d.md) dan [SRS gift Panjat Pinang](srs/panjat-pinang/03-gift-6tier-hype-dan-animasi-3d.md).

Bukti kegagalan pemutaran TTS dan pemeriksaan audio siaran dijelaskan pada [SRS audio](srs/05-audio-tts-ambience.md); variasi ajakan gift tercatat pada [SRS dialog Warung Bakso](srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md).

Popup konfirmasi Dashboard memakai standar bersama [DashboardConfirmDialog](../apps/dashboard/components/dashboard-confirm-dialog.tsx), termasuk izin kata dan pengosongan bank S.A.N.J.U.N.G.; jangan menambah `window.alert`, `window.confirm`, atau `window.prompt` untuk alur Dashboard baru.

Bank awal S.A.N.J.U.N.G. Warung Bakso berisi sedikitnya 100 kalimat utuh unik aktif per kategori dan sedikitnya 25 entri untuk tiap Gaya Koki. Dialog bank dirotasi tanpa pengembalian per sesi lintas kategori; setelah tone utama habis, tone eligible lain dapat dipakai, dan pool habis tidak mengulang teks. Aturan seleksi dan batas intent dijelaskan pada [SRS dialog Warung Bakso](srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md#13-rotasi-dialog-tanpa-pengulangan-per-sesi-wb-sanjung-session-rotation).

Tab Gameplay menyediakan sakelar micro-challenge dan jarak minimum pembukaan-ke-pembukaan tanpa reset atau mematikan fitur V5 lainnya; [SRS dialog Warung Bakso](srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md#4-micro-challenge-interaktif-challenges.ts) memetakan enam jenis, kandidat pemicu, event progres/menang/kedaluwarsa, prioritas buka, jeda, dan efek. Rebutan Sultan kini muncul sebagai challenge setelah pergantian pemimpin papan skor; drama acak dan prop 3D `sultan-rivalry` dihapus.

Durasi makan Warung Bakso (`5–60` detik) serta pilihan pose DINE_AND_DASH (`random`, enam pose spesifik, atau `off` untuk keluar normal) tersimpan tanpa reset; nilai default durasi mengikuti S08 dan teguran tetap proporsional. Lihat [SRS Modul 8 Warung Bakso](srs/warung-bakso/06-payment-dine-dash.md).

Jatah order non-follower Warung Bakso dapat dipilih `0`, `2` (default), atau `unlimited`; prioritas antrean VIP → follower → lainnya tetap berdiri sendiri. Lihat [SRS order follow dan prioritas](srs/warung-bakso/28-follow-gated-order-dan-prioritas.md).

Pilihan `menuStyle` Warung Bakso kini memiliki tiga konten terpetakan: `book` tetap default, `ticker-compact` merotasi tiga gift dinamis per halaman, dan `minimal-fyp` merotasi satu dari enam perintah warung. Detail interval 6 detik sesi, fallback katalog, jeda rotasi, dan animasi HUD ada di [SRS visual Warung Bakso](srs/warung-bakso/04-visual-3d-kamera-hud-dan-zona-aman.md).

Empat gaya koki bawaan tetap tersedia; gaya custom kini dapat ditambahkan dari panel S.A.N.J.U.N.G. dan memilih entri SQLite dengan tone slug yang sama. Batas dan alur impor tercatat pada [SRS dialog Warung Bakso](srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md#1-bank-dialog-sanjung-sqlite-zero-hardcode-speech).

Tab Dialog & Reaksi Warung Bakso mempertahankan kontrol ucapan dan pengelolaan isi SQLite. Bagian khusus impor bank di Gameplay dihapus atas permintaan pemilik; endpoint impor server tetap tersedia tanpa kontrol impor di Dashboard Warung Bakso. Rincian perilaku ada pada [SRS dialog Warung Bakso](srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md#1-bank-dialog-sanjung-sqlite-zero-hardcode-speech).

Respons chat di luar perintah Warung Bakso memakai lima kategori bank tersebut dan sakelar operator yang bawaan OFF. Prioritas serta jeda ucapan tercatat pada [SRS dialog Warung Bakso](srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md).

Aturan keyword operator disimpan per game di SQLite; kontrak validasi dan API Warung ada di [SRS dialog](srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md) dan [SRS database](srs/09-database-sqlite.md).

---

## Lampiran SRS Khusus & Referensi Teknis Lainnya

- **Game target `panggung-tanya` (`P28`, `PT-GURU-NUSANTARA`):** [Indeks SRS khusus Panggung Tanya](srs/panggung-tanya/README.md) · [01 · Konsep](srs/panggung-tanya/01-konsep-host-dan-alur.md) · [02 · Karakter](srs/panggung-tanya/02-karakter-anime-wanita-3d.md) · [03 · Integrasi sidecar](srs/panggung-tanya/03-integrasi-kurasi-ai-dari-dev.md) · [04 · Studio 3D](srs/panggung-tanya/04-latar-studio-3d.md) · [05 · Sesi](srs/panggung-tanya/05-sesi-dan-ronde.md) · [06 · Moderasi](srs/panggung-tanya/06-komentar-dan-moderasi.md) · [07 · Kurasi AI](srs/panggung-tanya/07-kurasi-ai-dan-validasi.md) · [08 · TTS](srs/panggung-tanya/08-antrean-tts-dan-sinkronisasi.md) · [09 · Dashboard](srs/panggung-tanya/09-dashboard-dan-simulator.md) · [10 · Data/API](srs/panggung-tanya/10-data-api-dan-isolasi.md) · [11 · Peluncuran](srs/panggung-tanya/11-penerimaan-dan-peluncuran.md). Pratinjau kelas Nusantara tersedia; domain 05–11 masih TARGET dan game belum terdaftar.

- **Blueprint Sistem 6 Lapisan (`CHANGE-IMPACT-GATE`):** [SRS-SYSTEM-BLUEPRINT.md](SRS-SYSTEM-BLUEPRINT.md)
- **Batas Permanen Engine Core vs Game Plugin:** [ARCHITECTURE-PERMANENT-BOUNDARIES.md](ARCHITECTURE-PERMANENT-BOUNDARIES.md)
- **Game Kedua (Panjat Pinang 3D — SRS 7 Bagian):** Kontrol umum di [bagian 06](srs/panjat-pinang/06-dashboard-preset-dan-simulator.md); peta tombol Interaksi dan spesifikasi mandiri tiap tombol di [bagian 07](srs/panjat-pinang/07-tombol-interaksi-dashboard.md); indeks lengkap ada di [panjat-pinang/README.md](srs/panjat-pinang/README.md) · [Arsip Lama](SRS-PANJAT-PINANG.md)
- **Konektor TikFinity & Paritas Simulator:** [SRS-TIKFINITY.md](SRS-TIKFINITY.md) · [SIMULATOR-LIVE-PARITY.md](SIMULATOR-LIVE-PARITY.md)
- **Lampiran Warung Bakso:** [SRS-HUD-WARUNG.md](SRS-HUD-WARUNG.md) · [SRS-ANIMASI-HIDUP.md](SRS-ANIMASI-HIDUP.md) · [SRS-ANTREAN.md](SRS-ANTREAN.md) · [SRS-SUASANA-OTOMATIS.md](SRS-SUASANA-OTOMATIS.md)
- **Cloud VM & Performa:** [SRS-CLOUD-VM.md](SRS-CLOUD-VM.md) · [PERFORMANCE.md](PERFORMANCE.md) · [UI-UX.md](UI-UX.md)

Siklus visual kampung 17 Agustus, pose pemanjat memeluk tiang dengan kepala terlihat, overlay, dan pacing TTS Panjat Pinang tercatat di [SRS visual Panjat Pinang](srs/panjat-pinang/04-visual-3d-kamera-hud-dan-zona-aman.md) dan [SRS dialog Panjat Pinang](srs/panjat-pinang/05-dialog-mc-sanjung-dan-audio-tts.md).

Implementasi giliran/istirahat Panjat Pinang 3.3.0 tercatat pada [SRS 08](srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md) dan [rencana integrasi](plans/plan-panjat-pinang-srs08.md).
