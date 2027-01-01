# SRS Khusus Game: Warung Bakso Nusantara (`warung-bakso`)

> **ID Game:** `warung-bakso` · **Versi Plugin:** `v5.0.0-beta.6` · **Kontrak Engine:** `LivePlay v0.9.0-beta.7.36`
> **Indeks Master Engine:** [`docs/SRS.md`](../../SRS.md) · **Aturan Wajib Update:** Setiap perubahan logika, animasi, HUD, kamera, parser, atau audio pada `warung-bakso` **WAJIB** memperbarui bagian SRS terkait di folder ini (lihat `AGENTS.md` — `CHANGE-IMPACT-GATE` #6).
> **Standar Struktur:** [`Standar Struktur SRS Per Game`](../11-standar-struktur-srs-per-game.md)

---

## 1. Peta Modul Sumber Kode (`warung-bakso`)

### A. Lapisan Logika & Simulasi (`games/warung-bakso/`)

| Berkas | Tanggung Jawab Utama | Bagian SRS |
| :--- | :--- | :---: |
| `index.ts` | Pendaftaran metadata plugin (`gameId`, `version`, `ttsRoles`, `capabilities`) | `01`, `05` |
| `types.ts` | Kontrak tipe `Restaurant`, `Customer`, `Phase`, `TableState`, `Score` | `01`, `06` |
| `preset.ts` | Konfigurasi `defaults`, validasi `isLiveRules` (aturan langsung tanpa reset) | `01`, `04` |
| `play.ts` | Mesin state utama antrean, bayar-jalan-ke-koki, gift masuk/keluar, meja, mangkuk, cuaca, S08, closing 30d | `01`–`06`, `28`, `29` |
| `activity.ts` | State aktivitas koki (`idle/cooking/serving/cleaning/fever`) | `01`, `04` |
| `npc.ts` | Generator NPC acak (`36` nama × `8` warna baju, anti-duplikat nama aktif) | `01` |
| `phrases.ts` | Parser chat pintar (Unicode, angka pesanan, varian, emote, bersih/keluar, vote cuaca) | `02` |
| `payment-policy.ts`, `presentation.ts`, `vip.ts` | Kebijakan bayar, state presentasi sementara, dan akses VIP | `06`, `07`, `29` |
| `dash-animation-config.ts` | Katalog enam pose DINE_AND_DASH, mode `random`/pose khusus/`off`, dan validator | `06` |
| `gifts.ts` | Katalog `V3_GIFTS` (13 visual key 3D), resolusi 6-Tier (`visualKeyForResolved`), poin & durasi | `03` |
| `ambience.ts` | Siklus suasana otomatis (`pagi/siang/sore/malam/angin/hujan`) & validasi mix | `02`, `05` |
| `director.ts` | Interaction Director: metrik ruangan (`quiet/active/hype`), kuota bicara & rasio CTA 3:1 | `05` |
| `dialogue-seed.ts` | Bank S.A.N.J.U.N.G. V5/V6 termasuk 100+ dialog bayar + kategori & variabel | `05`, `06` |
| `dialogue-store.ts` | Persistensi SQLite bank dialog, moderasi kata blokir, deteksi intent CTA | `05` |
| `dialogue-engine.ts`, `dialogue-variety.ts` | Selektor tanpa pengembalian per sesi lintas kategori, fingerprint template/hasil render, pelebaran tone saat pool utama habis, dan variasi kalimat | `05` |
| `random-events.ts` | 6 Drama Warung Acak (interval dinamis + cooldown + efek state) | `05` |
| `challenges.ts` | Micro-Challenge interaktif (`joget`, `pedas`, `tap-wake`, `clean`) | `05` |
| `viewer-store.ts` | Profil penonton lokal dan energi pribadi sesi SQLite untuk VIP dari like | `05`, `07` |
| `hype-speech.ts`, `order-gate.ts` | Akumulasi like dan gate kuota order/follow per sesi | `08`, `28`, `29` |
| `serving-shot.ts` | Receipt kamera/suara selama 3 detik waktu game setelah penyajian berhasil | `29` |

### B. Lapisan Visual 3D, HUD & Audio Klien (`apps/renderer/`)

| Kelompok | Berkas | Bagian SRS |
| :--- | :--- | :---: |
| **Adegan 3D & Karakter** | `index.ts`, `art.ts`, `tables.ts`, `chef.ts`, `sky-props.ts`, `weather.ts`, `stage-life.ts`, `resources.ts`, `display.ts` | `04` |
| **Animasi Gift & SFX** | `gifts3d.ts`, `gift-weather.ts`, `gift-comedy.ts`, `gift-premium.ts`, `hologram.ts`, `gift-sfx.ts` | `03` |
| **Kamera & Tata Letak 9:16** | `camera.ts`, `layout.ts`, `safe-zone.ts`, `shop-text-bounds.ts` | `04`, `06` |
| **HUD, Board & Penutupan** | `hud.ts`, `board.ts`, `closing.ts`, `menu-book.ts`, `style.css` | `03`, `04` |
| **Drama 3D & Audio Klien** | `random-events-visual.ts`, `ambience.ts`, `tts.ts` | `05` |

### C. Dashboard Game (`apps/dashboard/games/warung-bakso/`)

| Berkas | Tanggung Jawab Utama | Bagian SRS |
| :--- | :--- | :---: |
| `workspace.tsx` | Tab interaksi, aturan gameplay, dialog, audio/cuaca, simulator, dan pratinjau game | `01`–`09`, `28` |
| `sanjung-panel.tsx` | Kontrol S.A.N.J.U.N.G. dan pengelolaan bank pada Dialog & Reaksi | `05` |
| `sanjung-bank-io.tsx` | Tampilan pengelolaan bank pada Dialog & Reaksi; kontrol impor tidak dipasang pada Dashboard Warung Bakso | `05` |

### D. Integrasi server dan verifikasi

Kontrak registry/SDK, route Dashboard, SQLite, dan transport bersama dijelaskan pada [SRS master](../../SRS.md) serta bagian domain tertaut di atas.

| Domain | Tes utama |
| :--- | :--- |
| Order, VIP, pembayaran, dan antrean | `follow-gated-order`, `warung-vip`, `warung-payment-dine-dash` |
| Gift dan isolasi Hype | `warung-no-shared-hype`, `gift-catalog`, `gift-scenes` |
| Dialog, impor/ekspor bank, dan standar teks | `dialogue-multigame-io`, `anti-static-gate` |
| Dashboard lintas-game dan tampilan | `dashboard-multigame`, `warung-menu-book`, `ui-symmetry` |
| Bukti run dan batas UAT | [STATUS](../../STATUS.md) |

---

## 2. Indeks Bagian SRS Warung Bakso (`docs/srs/warung-bakso/`)

| # | Bagian | Cakupan Utama | Berkas |
| :-: | :--- | :--- | :--- |
| **01** | **Gameplay, Alur Antrean, Meja & Penutupan** | State machine 9 fase pelanggan, 4 meja, mangkuk/tumpah (`S11`), auto-clean (`S14`), teguran S08 (`8d/15d`), NPC acak, timer & rolling shutter 30d | [01-gameplay-alur-antrean-meja.md](01-gameplay-alur-antrean-meja.md) |
| **02** | **Parser Chat, Emote, Perintah & Vote Cuaca** | Normalisasi teks, deteksi pesanan & varian, emote aktif, sorak non-aktif, `bersih`/`keluar`, vote cuaca 3 voter unik, filter kata blokir | [02-parser-chat-interaksi-cuaca.md](02-parser-chat-interaksi-cuaca.md) |
| **03** | **Gift 6-Tier & Animasi 3D** | Pemetaan 46 gift (`T1`–`T6`) → 13 adegan 3D (`visualKeyForResolved`), adegan gift langsung, FEVER 2×, Poin Gift, Hologram, SFX; Tangki Hype bersama dihapus | [03-gift-6tier-hype-dan-animasi-3d.md](03-gift-6tier-hype-dan-animasi-3d.md) |
| **04** | **Visual 3D, Kamera 4-Mode, HUD & Zona Aman** | Dunia 3D warung, Animasi Hidup (`S15`), Auto-Director + 4 mode kamera (`Auto/Wide 3D/Hero/Orbit`), HUD 9:16, zona aman, batas teks kanopi (`S20`) | [04-visual-3d-kamera-hud-dan-zona-aman.md](04-visual-3d-kamera-hud-dan-zona-aman.md) |
| **05** | **Dialog S.A.N.J.U.N.G., Drama, Tantangan & Audio** | Bank dialog V5/V6, Director rasio CTA 3:1, 5 Drama + visual 3D, Micro-Challenge, Profil Penonton lokal, Ambience sinkron, TTS 2-peran (`S21`) | [05-dialog-sanjung-drama-dan-audio-tts.md](05-dialog-sanjung-drama-dan-audio-tts.md) |
| **06** | **Peta Rasio Posisi & Koordinat Animasi (Single Source of Truth)** | Batas horizontal Buku Menu (`6%..94%`), zona vertikal anti-bentrok Banner vs Hologram 3D, Sultan Bakso rata kiri (`left: 6%`), dan jangkar 3D semua animasi | [06-peta-rasio-posisi-dan-animasi.md](06-peta-rasio-posisi-dan-animasi.md) |
| **07** | **Akses Meja VIP Enam Gift Unggulan** | Durasi akses T1–T6 berbasis katalog, cap akumulasi 30 menit, langsung ke kursi kosong/FIFO saat penuh, order dari meja, jalur cepat satu komentar cuaca dan acceptance criteria | [07-vip-meja-gift-one-coin.md](07-vip-meja-gift-one-coin.md) |
| **08** | **Tap Layar / LIKE Menjadi TTS** | Satu klik Suka simulator = satu LIKE; burst ditutup setelah 1 detik tanpa tap per pengguna, dihitung terpisah, dan mendapat satu TTS dari bank minimal 100 kalimat (`P23`, `WB-TAP-TTS-100`) | [08-tap-layar-like-tts.md](08-tap-layar-like-tts.md) |
| **09** | **Interaksi Penonton Dashboard** | Indeks panel Interaksi penonton dan 18 SRS mandiri, satu untuk tiap tombol aksi cepat; tiap tombol mencatat hasil, animasi/visual, status dialog SQLite, prasyarat dan acceptance criteria (`WB-INTERACTION-CONTROLS`) | [09-interaksi-penonton-dashboard.md](09-interaksi-penonton-dashboard.md) |
| **28** | **Order Berulang, Follow & Prioritas** | Opsi `0`/`2`/tanpa batas order non-follower; prioritas layanan VIP → follower → lainnya tetap terpisah dan FIFO; dua bank dialog ≥100 kalimat per kategori (`P24`) | [28-follow-gated-order-dan-prioritas.md](28-follow-gated-order-dan-prioritas.md) |
| **29** | **Jeda Penyajian, Shot Kamera, dan Ucapan Pesanan** | Peta layanan/TTS, cooldown penerimaan per penonton, lane reguler/VIP, shot penyajian Auto yang telah diterapkan (`WB-SERVE-CAMERA`); rancangan jeda/ucapan kuota yang belum diterapkan (`WB-SERVE-INTERVAL-TTS`) | [29-jeda-penyajian-dan-ucapan-pesanan.md](29-jeda-penyajian-dan-ucapan-pesanan.md) |

### SRS mandiri — Daftar 6 Gift Berurutan

| Urutan | Gift / tier / contoh koin | SRS mandiri |
| :-: | :--- | :--- |
| 1 | Mawar / T1 / 1 | [gift-mawar.md](gift-mawar.md) |
| 2 | Parfum / T2 / 20 | [gift-parfum.md](gift-parfum.md) |
| 3 | Donat / T3 / 30 | [gift-donat.md](gift-donat.md) |
| 4 | Corgi / T4 / 299 | [gift-corgi.md](gift-corgi.md) |
| 5 | Galaxy / T5 / 1.000 | [gift-galaxy-t5.md](gift-galaxy-t5.md) |
| 6 | TikTok Universe / T6 / 44.999 | [gift-tiktok-universe-t6.md](gift-tiktok-universe-t6.md) |

Setiap nilai koin di tabel adalah contoh katalog; event yang membawa nilai koin aktual mempertahankan nilai itu pada skor dan receipt. Galaxy T5 dan TikTok Universe T6 berbagi visual key `galaxy`, dengan tier dan identitas receipt masing-masing tetap terpisah.

SRS aksi cepat per tombol (lihat [indeks dan daftar kontrol lengkap](09-interaksi-penonton-dashboard.md)): [Suka](10-suka.md) · [Ikuti](11-ikuti.md) · [Bagikan](12-bagikan.md) · [Gabung](13-gabung.md) · [Bersih](14-bersih.md) · [10 pesanan](15-sepuluh-pesanan.md) · [Bakso](27-bakso.md) · [Pedas](16-pedas.md) · [Jumbo](17-jumbo.md) · [Ngutang](18-ngutang.md) · [Joget](19-joget.md) · [Lompat](20-lompat.md) · [Mantap](21-mantap.md) · [Bayar](22-bayar.md) · [Keluar](23-keluar.md) · [Hujan](24-hujan.md) · [Malam](25-malam.md) · [Pagi](26-pagi.md).
