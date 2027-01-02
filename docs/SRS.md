# LivePlay • Indeks Master SRS (`v0.9.0-beta.7.17`)

> **Struktur Modular:** Dokumen SRS telah dipecah bagian demi bagian di folder [`docs/srs/`](srs/) agar mudah diindeks, dicari, dan dibaca selektif per domain tanpa memuat berkas monolitik.  
> **Bukti Pengujian Aktual:** Lihat [STATUS.md](STATUS.md) (*Verified-Only*).  
> **Peta Arsitektur & Audit `CHANGE-IMPACT-GATE`:** Lihat [SRS-SYSTEM-BLUEPRINT.md](SRS-SYSTEM-BLUEPRINT.md) dan [ARCHITECTURE-PERMANENT-BOUNDARIES.md](ARCHITECTURE-PERMANENT-BOUNDARIES.md).

---

## Indeks Bagian SRS (`docs/srs/`)

| # | Bagian / Domain | Kode Spesifikasi | Berkas |
| :-: | :--- | :--- | :--- |
| **01** | **Inti Engine, Registry Multi-Game & Kontrak Sesi** | `S01–S04`, `U09` | [01-core-session-registry.md](srs/01-core-session-registry.md) |
| **02** | **Transport, CLI, Loopback, Tunnel & HTTPS Lokal** | `S17`, `S20` (HTTPS), `linkMode` | [02-transport-tunnel-https.md](srs/02-transport-tunnel-https.md) |
| **03** | **Dashboard Permanen, Siaran LIVE, Alur 1→5 & Koin Harian** | `S09`, `S19.6–S19.7`, `S20.1`, `S25`, `S26` | [03-dashboard-live-cycle-coins.md](srs/03-dashboard-live-cycle-coins.md) |
| **04** | **Ekonomi Gift, Psikologi Saweran 6-Tier & Visual 9:16** | `S12`, `S16`, `S18`, `S25` | [04-gift-economy-6tier.md](srs/04-gift-economy-6tier.md) |
| **05** | **Audio, Ambience Sinkron & TTS Multi-Provider** | `S06`, `S21` (`ttsRoles`) | [05-audio-tts-ambience.md](srs/05-audio-tts-ambience.md) |
| **06** | **Warung Bakso: SRS Khusus 6 Bagian (Gameplay, Parser, Gift 3D, Visual, Dialog, Modul 8 Bayar/Kabur)** | `S08`, `S11–S16`, `S18–S24`, `WB-MOD8` | [warung-bakso/README.md](srs/warung-bakso/README.md) · [Modul 8](srs/warung-bakso/06-payment-dine-dash.md) |
| **07** | **Bank Dialog S.A.N.J.U.N.G. V5/V6 & Profil Penonton** | `S22`, `S23`, `S24` | [07-sanjung-dialogue-viewer-history.md](srs/07-sanjung-dialogue-viewer-history.md) |
| **08** | **Peta Status, Revisi Historis Beta 7 & Roadmap** | `S05`, `S07`, `S10`, Fase 9 | [08-roadmap-and-revisions.md](srs/08-roadmap-and-revisions.md) |
| **09** | **Arsitektur & Skema Database SQLite Lokal (`12+` Tabel)** | `S22–S27`, `eval-store`, `settings.db` | [09-database-sqlite.md](srs/09-database-sqlite.md) |
| **10** | **Standar Permanen Game Baru — Anti-Static & Blueprint Kode/Animasi** | `S28`, `ANTI_STATIC_CONTRACT` | [10-standar-game-baru-anti-static.md](srs/10-standar-game-baru-anti-static.md) |

---

## Lampiran SRS Khusus & Referensi Teknis Lainnya

- **Game `panggung-tanya` (`P19`, alur Q&A dan karakter anime wanita 3D):** [Indeks SRS khusus Panggung Tanya](srs/panggung-tanya/README.md) · [01 · Konsep dan alur](srs/panggung-tanya/01-konsep-host-dan-alur.md) · [02 · Karakter anime wanita](srs/panggung-tanya/02-karakter-anime-wanita-3d.md) · [03 · Integrasi AI dari dev](srs/panggung-tanya/03-integrasi-kurasi-ai-dari-dev.md). Saat ini baru modul karakter prosedural; belum terdaftar sebagai game aktif.

- **Blueprint Sistem 6 Lapisan (`CHANGE-IMPACT-GATE`):** [SRS-SYSTEM-BLUEPRINT.md](SRS-SYSTEM-BLUEPRINT.md)
- **Batas Permanen Engine Core vs Game Plugin:** [ARCHITECTURE-PERMANENT-BOUNDARIES.md](ARCHITECTURE-PERMANENT-BOUNDARIES.md)
- **Game Kedua (Panjat Pinang 3D — SRS 5 Bagian):** [panjat-pinang/README.md](srs/panjat-pinang/README.md) · [Arsip Lama](SRS-PANJAT-PINANG.md)
- **Konektor TikFinity & Paritas Simulator:** [SRS-TIKFINITY.md](SRS-TIKFINITY.md) · [SIMULATOR-LIVE-PARITY.md](SIMULATOR-LIVE-PARITY.md)
- **Lampiran Warung Bakso:** [SRS-HUD-WARUNG.md](SRS-HUD-WARUNG.md) · [SRS-ANIMASI-HIDUP.md](SRS-ANIMASI-HIDUP.md) · [SRS-ANTREAN.md](SRS-ANTREAN.md) · [SRS-SUASANA-OTOMATIS.md](SRS-SUASANA-OTOMATIS.md)
- **Cloud VM & Performa:** [SRS-CLOUD-VM.md](SRS-CLOUD-VM.md) · [PERFORMANCE.md](PERFORMANCE.md) · [UI-UX.md](UI-UX.md)
