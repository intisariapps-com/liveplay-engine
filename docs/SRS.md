# LivePlay • Indeks Master SRS (`v0.9.0-beta.7.30`)

> **Struktur Modular:** Dokumen SRS telah dipecah bagian demi bagian di folder [`docs/srs/`](srs/) agar mudah diindeks, dicari, dan dibaca selektif per domain tanpa memuat berkas monolitik.  
> **Bukti Pengujian Aktual:** Lihat [STATUS.md](STATUS.md) (*Verified-Only*).  
> **Peta Arsitektur & Audit `CHANGE-IMPACT-GATE`:** Lihat [SRS-SYSTEM-BLUEPRINT.md](SRS-SYSTEM-BLUEPRINT.md) dan [ARCHITECTURE-PERMANENT-BOUNDARIES.md](ARCHITECTURE-PERMANENT-BOUNDARIES.md).

---

## Indeks Bagian SRS (`docs/srs/`)

| # | Bagian / Domain | Kode Spesifikasi | Berkas |
| :-: | :--- | :--- | :--- |
| **01** | **Inti Engine, Registry Multi-Game & Kontrak Sesi** | `S01–S04`, `U09` | [01-core-session-registry.md](srs/01-core-session-registry.md) |
| **02** | **Transport, CLI, Loopback, Tunnel & HTTPS Lokal** | `S17`, `S20` (HTTPS), `linkMode` | [02-transport-tunnel-https.md](srs/02-transport-tunnel-https.md) |
| **03** | **Dashboard Permanen, Siaran LIVE, Alur Setup & Koin Harian** | `S09`, `S19.6–S19.7`, `S20.1`, `S25`, `S26`, `S29` | [03-dashboard-live-cycle-coins.md](srs/03-dashboard-live-cycle-coins.md) |
| **04** | **Ekonomi Gift, Psikologi Saweran 6-Tier & Visual 9:16** | `S12`, `S16`, `S18`, `S25` | [04-gift-economy-6tier.md](srs/04-gift-economy-6tier.md) |
| **05** | **Audio, Ambience Sinkron & TTS Multi-Provider** | `S06`, `S21` (`ttsRoles`) | [05-audio-tts-ambience.md](srs/05-audio-tts-ambience.md) |
| **06** | **Warung Bakso: SRS Gameplay, Parser, Gift 3D, Visual, Dialog, Modul 8, VIP Meja, Tap TTS, Interaksi & Order Follow** | `S08`, `S11–S16`, `S18–S24`, `WB-MOD8`, `WB-PAY-WALK`, `WB-PAY-DIALOG`, `WB-GIFT-ENTRY`, `WB-VIP-SEAT-1COIN`, `WB-TAP-TTS-100`, `WB-INTERACTION-CONTROLS`, `WB-QUICK-BAKSO`, `WB-BAKSO-FOLLOW-GATE`, `WB-ORDER-PRIORITY`, `WB-VIP-CTA-100` | [warung-bakso/README.md](srs/warung-bakso/README.md) · [Order Follow](srs/warung-bakso/28-follow-gated-order-dan-prioritas.md) · [Indeks tombol Aksi Cepat](srs/warung-bakso/09-interaksi-penonton-dashboard.md) · [Enam SRS gift per item](srs/warung-bakso/README.md#srs-mandiri--daftar-6-gift-berurutan) · [Tombol Bakso](srs/warung-bakso/27-bakso.md) · [Tap/LIKE TTS](srs/warung-bakso/08-tap-layar-like-tts.md) · [VIP Meja](srs/warung-bakso/07-vip-meja-gift-one-coin.md) · [Modul 8](srs/warung-bakso/06-payment-dine-dash.md) |
| **07** | **Bank Dialog S.A.N.J.U.N.G. V5/V6 & Profil Penonton** | `S22`, `S23`, `S24` | [07-sanjung-dialogue-viewer-history.md](srs/07-sanjung-dialogue-viewer-history.md) |
| **08** | **Peta Status, Revisi Historis Beta 7 & Roadmap** | `S05`, `S07`, `S10`, Fase 9 | [08-roadmap-and-revisions.md](srs/08-roadmap-and-revisions.md) |
| **09** | **Arsitektur & Skema Database SQLite Lokal (`13+` Tabel)** | `S22–S27`, `eval-store`, `settings.db` | [09-database-sqlite.md](srs/09-database-sqlite.md) |
| **10** | **Standar Permanen Game Baru — Anti-Static & Blueprint Kode/Animasi** | `S28`, `ANTI_STATIC_CONTRACT` | [10-standar-game-baru-anti-static.md](srs/10-standar-game-baru-anti-static.md) |

Perbaikan jalur keluar pelanggan Warung Bakso (tepi kiri/kanan, belok di ujung meja, fase `LEAVING` 3 detik) tercatat pada [SRS gameplay Warung Bakso](srs/warung-bakso/01-gameplay-alur-antrean-meja.md).

Perilaku jangkar nameplate di atas kepala, slot spawn karakter, dan pencegahan tumpang tindih tercatat pada [SRS visual Warung Bakso](srs/warung-bakso/04-visual-3d-kamera-hud-dan-zona-aman.md); nameplate disembunyikan sampai seluruh kotaknya masuk viewport agar tidak tampak terpisah dari karakter saat spawn/keluar.

Pemicu bayar `PAY/BAYAL`, jalan pelanggan ke koki, bank minimal 100 dialog bayar SQLite, dan urutan karakter masuk → gift di pusat adegan → keluar tercatat pada [SRS Modul 8 Warung Bakso](srs/warung-bakso/06-payment-dine-dash.md). Akses VIP satu koin tetap 30 detik per unit sesuai [SRS VIP](srs/warung-bakso/07-vip-meja-gift-one-coin.md).

Kontrol gift pada tab Interaksi penonton Warung Bakso hanya memakai Daftar 6 Gift Berurutan; spesifikasi visual key dan perilaku gift runtime tetap di [SRS gift Warung Bakso](srs/warung-bakso/03-gift-6tier-hype-dan-animasi-3d.md).

Rincian mandiri untuk setiap baris Daftar 6 Gift Berurutan tersedia melalui [indeks SRS gift per item](srs/warung-bakso/README.md#srs-mandiri--daftar-6-gift-berurutan): Mawar, Parfum, Donat, Corgi, Galaxy T5, dan TikTok Universe T6. Galaxy T5/T6 memakai visual key yang sama, tetapi mempertahankan tier dan identitas receipt sendiri.

Kartu Daftar 6 Gift Berurutan menjelaskan animasi yang dipakai dan ditampilkan sebagai daftar vertikal bernomor satu gift per baris, bukan grid kartu. Katalog Panjat Pinang memakai metadata khusus yang menyelaraskan gift simulator, koin/tier, dan label efek, termasuk keterangan saat visual inti dipakai bersama. Rinciannya di [SRS gift Warung Bakso](srs/warung-bakso/03-gift-6tier-hype-dan-animasi-3d.md) dan [SRS gift Panjat Pinang](srs/panjat-pinang/03-gift-6tier-hype-dan-animasi-3d.md).

Tangki Hype bersama Warung Bakso sudah dihapus; gift kini memicu satu adegan langsung dan energi pribadi like tetap tersimpan di SQLite. Mode `hypeOverflowCap=no-overflow` tetap berlaku khusus Panjat Pinang. Lihat [SRS gift Warung Bakso](srs/warung-bakso/03-gift-6tier-hype-dan-animasi-3d.md) dan [SRS gift Panjat Pinang](srs/panjat-pinang/03-gift-6tier-hype-dan-animasi-3d.md).

Bukti kegagalan pemutaran TTS dan pemeriksaan audio siaran dijelaskan pada [SRS audio](srs/05-audio-tts-ambience.md); variasi ajakan gift tercatat pada [SRS dialog Warung Bakso](srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md).

Popup konfirmasi Dashboard memakai standar bersama [DashboardConfirmDialog](../apps/dashboard/components/dashboard-confirm-dialog.tsx), termasuk izin kata dan pengosongan bank S.A.N.J.U.N.G.; jangan menambah `window.alert`, `window.confirm`, atau `window.prompt` untuk alur Dashboard baru.

Bank awal S.A.N.J.U.N.G. Warung Bakso berisi sedikitnya 100 kalimat utuh unik aktif per kategori dan sedikitnya 25 entri untuk tiap Gaya Koki; aturan pemilihan dan pengecualian entri operator dijelaskan pada [SRS dialog Warung Bakso](srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md).

Respons chat di luar perintah Warung Bakso memakai lima kategori bank tersebut dan sakelar operator yang bawaan OFF. Prioritas serta jeda ucapan tercatat pada [SRS dialog Warung Bakso](srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md).

Aturan keyword operator disimpan per game di SQLite; kontrak validasi dan API Warung ada di [SRS dialog](srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md) dan [SRS database](srs/09-database-sqlite.md).

---

## Lampiran SRS Khusus & Referensi Teknis Lainnya

- **Blueprint Sistem 6 Lapisan (`CHANGE-IMPACT-GATE`):** [SRS-SYSTEM-BLUEPRINT.md](SRS-SYSTEM-BLUEPRINT.md)
- **Batas Permanen Engine Core vs Game Plugin:** [ARCHITECTURE-PERMANENT-BOUNDARIES.md](ARCHITECTURE-PERMANENT-BOUNDARIES.md)
- **Game Kedua (Panjat Pinang 3D — SRS 5 Bagian):** Parser chat dan aksi cepat simulator `KAPUR` didokumentasikan pada [panjat-pinang/README.md](srs/panjat-pinang/README.md) · [Arsip Lama](SRS-PANJAT-PINANG.md)
- **Konektor TikFinity & Paritas Simulator:** [SRS-TIKFINITY.md](SRS-TIKFINITY.md) · [SIMULATOR-LIVE-PARITY.md](SIMULATOR-LIVE-PARITY.md)
- **Lampiran Warung Bakso:** [SRS-HUD-WARUNG.md](SRS-HUD-WARUNG.md) · [SRS-ANIMASI-HIDUP.md](SRS-ANIMASI-HIDUP.md) · [SRS-ANTREAN.md](SRS-ANTREAN.md) · [SRS-SUASANA-OTOMATIS.md](SRS-SUASANA-OTOMATIS.md)
- **Cloud VM & Performa:** [SRS-CLOUD-VM.md](SRS-CLOUD-VM.md) · [PERFORMANCE.md](PERFORMANCE.md) · [UI-UX.md](UI-UX.md)

Siklus visual kampung 17 Agustus, pose pemanjat memeluk tiang dengan kepala terlihat, overlay, dan pacing TTS Panjat Pinang tercatat di [SRS visual Panjat Pinang](srs/panjat-pinang/04-visual-3d-kamera-hud-dan-zona-aman.md) dan [SRS dialog Panjat Pinang](srs/panjat-pinang/05-dialog-mc-sanjung-dan-audio-tts.md).
