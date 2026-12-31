# SRS Khusus Game: Warung Bakso Nusantara (`warung-bakso`)

> **ID Game:** `warung-bakso` · **Versi Plugin:** `v5.0.0-beta.3` · **Kontrak Engine:** `LivePlay v0.9.0-beta.7.19`
> **Indeks Master Engine:** [`docs/SRS.md`](../../SRS.md) · **Aturan Wajib Update:** Setiap perubahan logika, animasi, HUD, kamera, parser, atau audio pada `warung-bakso` **WAJIB** memperbarui bagian SRS terkait di folder ini (lihat `AGENTS.md` — `CHANGE-IMPACT-GATE` #6).

---

## 1. Peta Modul Sumber Kode (`warung-bakso`)

### A. Lapisan Logika & Simulasi (`games/warung-bakso/` — 17 berkas)

| Berkas | Tanggung Jawab Utama | Bagian SRS |
| :--- | :--- | :---: |
| `index.ts` | Pendaftaran metadata plugin (`gameId`, `version`, `ttsRoles`, `capabilities`) | `01`, `05` |
| `types.ts` | Kontrak tipe `Restaurant`, `Customer`, `Phase`, `TableState`, `Score` | `01`, `06` |
| `preset.ts` | Konfigurasi `defaults`, validasi `isLiveRules` (aturan langsung tanpa reset) | `01`, `04` |
| `play.ts` | Mesin state utama antrean, bayar-jalan-ke-koki, gift masuk/keluar, meja, mangkuk, cuaca, S08, closing 30d | `01`–`06` |
| `activity.ts` | State aktivitas koki (`idle/cooking/serving/cleaning/fever`) | `01`, `04` |
| `npc.ts` | Generator NPC acak (`36` nama × `8` warna baju, anti-duplikat nama aktif) | `01` |
| `phrases.ts` | Parser chat pintar (Unicode, angka pesanan, varian, emote, bersih/keluar, vote cuaca) | `02` |
| `gifts.ts` | Katalog `V3_GIFTS` (13 visual key 3D), resolusi 6-Tier (`visualKeyForResolved`), poin & durasi | `03` |
| `hype-tank.ts` | Mesin Tangki Hype V4.1 (`Wave`, 5 Level, `overflowBank`, `sniping`, `likeTarget`) | `03` |
| `ambience.ts` | Siklus suasana otomatis (`pagi/siang/sore/malam/angin/hujan`) & validasi mix | `02`, `05` |
| `director.ts` | Interaction Director: metrik ruangan (`quiet/active/hype`), kuota bicara & rasio CTA 3:1 | `05` |
| `dialogue-seed.ts` | Bank S.A.N.J.U.N.G. V5/V6 termasuk 100+ dialog bayar + kategori & variabel | `05`, `06` |
| `dialogue-store.ts` | Persistensi SQLite bank dialog, moderasi kata blokir, deteksi intent CTA | `05` |
| `dialogue-engine.ts` | Selektor kalimat anti-repetisi berbasis `roomBand`, `tone`, dan `ctaIntent` | `05` |
| `random-events.ts` | 6 Drama Warung Acak (interval dinamis + cooldown + efek state) | `05` |
| `challenges.ts` | Micro-Challenge interaktif (`joget`, `pedas`, `tap-wake`, `clean`) | `05` |
| `viewer-store.ts` | Profil penonton lokal SQLite (kunjungan, pesanan, returning viewer, Sultan) | `05` |

### B. Lapisan Visual 3D, HUD & Audio Klien (`apps/renderer/` — 28 berkas)

| Kelompok | Berkas | Bagian SRS |
| :--- | :--- | :---: |
| **Adegan 3D & Karakter** | `index.ts`, `art.ts`, `tables.ts`, `chef.ts`, `sky-props.ts`, `weather.ts`, `stage-life.ts`, `resources.ts`, `display.ts` | `04` |
| **Animasi Gift & SFX** | `gifts3d.ts`, `gift-weather.ts`, `gift-comedy.ts`, `gift-premium.ts`, `hologram.ts`, `gift-sfx.ts` | `03` |
| **Kamera & Tata Letak 9:16** | `camera.ts`, `layout.ts`, `safe-zone.ts`, `shop-text-bounds.ts` | `04`, `06` |
| **HUD, Board & Penutupan** | `hud.ts`, `hype-hud.ts`, `board.ts`, `closing.ts`, `style.css` | `03`, `04` |
| **Drama 3D & Audio Klien** | `random-events-visual.ts`, `ambience.ts`, `tts.ts` | `05` |

---

## 2. Indeks Bagian SRS Warung Bakso (`docs/srs/warung-bakso/`)

| # | Bagian | Cakupan Utama | Berkas |
| :-: | :--- | :--- | :--- |
| **01** | **Gameplay, Alur Antrean, Meja & Penutupan** | State machine 9 fase pelanggan, 4 meja, mangkuk/tumpah (`S11`), auto-clean (`S14`), teguran S08 (`8d/15d`), NPC acak, timer & rolling shutter 30d | [01-gameplay-alur-antrean-meja.md](01-gameplay-alur-antrean-meja.md) |
| **02** | **Parser Chat, Emote, Perintah & Vote Cuaca** | Normalisasi teks, deteksi pesanan & varian, emote aktif, sorak non-aktif, `bersih`/`keluar`, vote cuaca 3 voter unik, filter kata blokir | [02-parser-chat-interaksi-cuaca.md](02-parser-chat-interaksi-cuaca.md) |
| **03** | **Gift 6-Tier, Tangki Hype V4.1 & Animasi 3D** | Pemetaan 46 gift (`T1`–`T6`) → 13 adegan 3D (`visualKeyForResolved`), Tangki Hype V4.1, `overflowBank`, FEVER 2×, `Poin Gift`, Hologram, SFX | [03-gift-6tier-hype-dan-animasi-3d.md](03-gift-6tier-hype-dan-animasi-3d.md) |
| **04** | **Visual 3D, Kamera 4-Mode, HUD & Zona Aman** | Dunia 3D warung, Animasi Hidup (`S15`), Auto-Director + 4 mode kamera (`Auto/Wide 3D/Hero/Orbit`), HUD 9:16, zona aman, batas teks kanopi (`S20`) | [04-visual-3d-kamera-hud-dan-zona-aman.md](04-visual-3d-kamera-hud-dan-zona-aman.md) |
| **05** | **Dialog S.A.N.J.U.N.G., Drama, Tantangan & Audio** | Bank dialog V5/V6, Director rasio CTA 3:1, 6 Drama + visual 3D, Micro-Challenge, Profil Penonton lokal, Ambience sinkron, TTS 2-peran (`S21`) | [05-dialog-sanjung-drama-dan-audio-tts.md](05-dialog-sanjung-drama-dan-audio-tts.md) |
| **06** | **Peta Rasio Posisi & Koordinat Animasi (Single Source of Truth)** | Batas horizontal Buku Menu (`6%..94%`), zona vertikal anti-bentrok Banner vs Hologram 3D, Sultan Bakso rata kiri (`left: 6%`), dan jangkar 3D semua animasi | [06-peta-rasio-posisi-dan-animasi.md](06-peta-rasio-posisi-dan-animasi.md) |
| **07** | **Akses Meja VIP Gift 1 Koin** | Durasi akses aditif 30 detik per unit gift, antrean prioritas saat meja penuh, order dari meja, jalur cepat satu komentar cuaca, animasi dan acceptance criteria | [07-vip-meja-gift-one-coin.md](07-vip-meja-gift-one-coin.md) |
| **08** | **Tap Layar / LIKE Menjadi TTS** | Satu klik Suka simulator = satu LIKE; burst ditutup setelah 1 detik tanpa tap per pengguna, dihitung terpisah, dan mendapat satu TTS dari bank minimal 100 kalimat (`P23`, `WB-TAP-TTS-100`) | [08-tap-layar-like-tts.md](08-tap-layar-like-tts.md) |
| **09** | **Interaksi Penonton Dashboard** | Indeks panel Interaksi penonton dan 18 SRS mandiri, satu untuk tiap tombol aksi cepat; tiap tombol mencatat hasil, animasi/visual, status dialog SQLite, prasyarat dan acceptance criteria (`WB-INTERACTION-CONTROLS`) | [09-interaksi-penonton-dashboard.md](09-interaksi-penonton-dashboard.md) |
| **28** | **Order Berulang, Follow & Prioritas (target)** | Dua order diterima tanpa follow per sesi; mulai order ketiga wajib follow termasuk VIP; layanan VIP → follower → lainnya, FIFO; dua bank dialog ≥100 kalimat per kategori (`P24`) | [28-follow-gated-order-dan-prioritas.md](28-follow-gated-order-dan-prioritas.md) |

SRS aksi cepat per tombol (lihat [indeks dan daftar kontrol lengkap](09-interaksi-penonton-dashboard.md)): [Suka](10-suka.md) · [Ikuti](11-ikuti.md) · [Bagikan](12-bagikan.md) · [Gabung](13-gabung.md) · [Bersih](14-bersih.md) · [10 pesanan](15-sepuluh-pesanan.md) · [Bakso](27-bakso.md) · [Pedas](16-pedas.md) · [Jumbo](17-jumbo.md) · [Ngutang](18-ngutang.md) · [Joget](19-joget.md) · [Lompat](20-lompat.md) · [Mantap](21-mantap.md) · [Bayar](22-bayar.md) · [Keluar](23-keluar.md) · [Hujan](24-hujan.md) · [Malam](25-malam.md) · [Pagi](26-pagi.md).
