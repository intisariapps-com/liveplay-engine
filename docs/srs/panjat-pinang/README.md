# SRS Khusus Game: Panjat Pinang 3D (`panjat-pinang`)

> **ID Game:** `panjat-pinang` · **Versi Plugin:** `v3.3.0` (`TLG-002`, dari registry) · **Kontrak Engine:** `LivePlay v0.9.0-beta.7.27`
> **Indeks Master Engine:** [`docs/SRS.md`](../../SRS.md) · **Aturan Wajib Update:** Setiap perubahan logika, animasi 3D, gift 17-an, HUD, kamera, parser, atau audio pada `panjat-pinang` **WAJIB** memperbarui bagian SRS terkait di folder ini (`AGENTS.md` — `CHANGE-IMPACT-GATE` #6).
> **Standar Struktur:** [`Standar Struktur SRS Per Game`](../11-standar-struktur-srs-per-game.md)

---

## 1. Peta Modul Sumber Kode (`panjat-pinang`)

### A. Lapisan Logika & Simulasi (`games/panjat-pinang/`)

| Berkas | Tanggung Jawab Utama | Bagian SRS |
| :--- | :--- | :---: |
| `config.ts` | Konstanta V3: antrean, interaksi gratis, poin/energi, shield, dan ambang fase | `01`, `03` |
| `play.ts` | Mesin state utama lomba 15m, antrean, interaksi, gift, like, cuaca, dan penutupan sesi | `01`–`06` |
| `physics.ts` | Fisika ketinggian tiang `0–15m`, kadar oli, slip, dan transisi cliffhanger 1 tangan | `01` |
| `queue.ts` | Antrean terbatas 8 slot aktif + 25 Waiting Pool; prioritas sumber VIP/berbayar/gratis | `01` |
| `pacing.ts` | 4 fase lomba 17-an (`warmup`, `rivalry`, `chaos`, `final_push`) & pengali skor | `01` |
| `phrases.ts` | Parser chat Unicode (`PINANG/NAIK/LICIN/KAPUR/KELUAR`), angka cepat `1–6`, gimmick `PROTES/CURANG`, cuaca | `02` |
| `gifts.ts` | Katalog gift unggulan **100% non-makanan khas 17-an** + pemetaan 46 gift 6-Tier → 14 animasi 3D | `03` |
| `hype-tank.ts`, `hype-speech.ts`, `like-fuel.ts` | Tangki Hype, total/carry like, milestone, dan bahan bakar mikro | `03` |
| `dialogue-store.ts` | Seed, pemilihan, cooldown, dan penyimpanan dialog game di SQLite | `05` |
| `preset.ts` | Default, validasi preset dan aturan yang dapat diubah tanpa reset | `01`, `04`, `05`, `06` |

### B. Lapisan Visual 3D, HUD & Audio Klien (`apps/renderer-panjat-pinang/`)

| Kelompok | Berkas | Bagian SRS |
| :--- | :--- | :---: |
| **Arena, Aktor, Efek & Properti 3D** | `index.ts`, `arena.ts`, `pole.ts`, `climber.ts`, `comedy-props.ts`, `effects.ts`, `spring.ts` | `03`, `04` |
| **Kamera, HUD & Penutupan** | `camera.ts`, `hud.ts`, `hype-hud.ts`, `vip-crowd-hud.ts`, `closing.ts`, `menu-book.ts`, `style.css` | `03`, `04` |
| **Audio, Ambience & TTS klien** | `ambience.ts`, `sfx.ts`, `sfx-synth.ts`, `tts.ts` | `05`, `06` |

### C. Dashboard Game (`apps/dashboard/games/panjat-pinang/`)

| Berkas | Tanggung Jawab Utama | Bagian SRS |
| :--- | :--- | :---: |
| `workspace.tsx` | Simulator, aksi cepat, gift berurutan, gameplay, S.A.N.J.U.N.G., audio/cuaca, status dan skor | `02`, `03`, `05`, `06` |

### D. Integrasi server, SDK, dan verifikasi

| Area | Tanggung Jawab Utama | Bagian SRS |
| :--- | :--- | :---: |
| `apps/server/tts-panjat.ts`, `apps/server/monitor.ts` | TTS spesifik Panjat Pinang dan ringkasan aktivitas terminal | `05` |
| `packages/client/panjat-pinang.ts`, `packages/game-sdk/gift-catalog.ts`, kontrak kamera/SQLite bersama | Snapshot, katalog gift, transport dan persistensi lintas game | `01`–`06`; rujuk SRS master |
| `tests/panjat-*.test.ts`, `tests/dashboard-multigame.test.ts`, `tests/camera-sync.test.ts` | Uji perilaku game, renderer, audio, Dashboard dan integrasi | `01`–`06` |

---

## 2. Indeks Bagian SRS Panjat Pinang (`docs/srs/panjat-pinang/`)

| # | Bagian | Cakupan Utama | Berkas |
| :-: | :--- | :--- | :--- |
| **01** | **Gameplay, Tiang Oli 15m, Antrean VIP & 4 Fase** | Fisika tiang 15m, oli, cliffhanger, 8 slot aktif + pool 25, prioritas VIP dan shield 4d, 4 fase, penutupan sesi | [01-gameplay-tiang-oli-antrean-fase.md](01-gameplay-tiang-oli-antrean-fase.md) |
| **02** | **Parser Chat, Angka Cepat `1–6`, Gimmick & Cuaca** | `PINANG/NAIK/LICIN/KAPUR/KELUAR`, tombol cepat simulator Dashboard, angka `1–6`, gimmick `PROTES/CURANG`, emote, vote cuaca | [02-parser-chat-angka-emote-cuaca.md](02-parser-chat-angka-emote-cuaca.md) |
| **03** | **Gift 6-Tier 17-an (Non-Makanan), Hype V3 & Akurasi Like** | Identitas gift 100% non-makanan khas 17-an, pemetaan 46 gift → 3D, Tangki Hype V3, `totalLikes` + *carry* poin | [03-gift-6tier-hype-dan-animasi-3d.md](03-gift-6tier-hype-dan-animasi-3d.md) |
| **04** | **Visual 3D Arena 17-an, Kamera 4-Mode & Safe Zone HP** | Arena & kapur 3D, 4 mode kamera sinkron LIVE Studio (`POST /api/camera`), standar `1080×1920` HP `9:19.5` | [04-visual-3d-kamera-hud-dan-zona-aman.md](04-visual-3d-kamera-hud-dan-zona-aman.md) |
| **05** | **Dialog MC + Warga 17-an, SQLite, TTS, Ambience & SFX** | Bank SQLite, gaya/cooldown dialog, TTS dua peran, ambience, SFX dan tes audio | [05-dialog-mc-sanjung-dan-audio-tts.md](05-dialog-mc-sanjung-dan-audio-tts.md) |
| **06** | **Kontrol Dashboard, Preset Live & Simulator** | Tombol/aksi cepat, gift simulator, aturan tanpa reset, kontrol interaksi dan pengaturan audio | [06-dashboard-preset-dan-simulator.md](06-dashboard-preset-dan-simulator.md) |
| **07** | **Peta Tombol Interaksi Dashboard** | Kontrol identitas, Kirim, tujuh aksi cepat, enam gift, dan kontrol runner; tiap tombol memiliki SRS mandiri | [07-tombol-interaksi-dashboard.md](07-tombol-interaksi-dashboard.md) |
| **08** | **Giliran Peserta, Konfirmasi Hadir & Sesi Istirahat** | Panggilan peserta, hitung mundur, jadwal istirahat, target tap meningkat, komentar pengganti, dan ajakan follow | [08-giliran-kehadiran-dan-istirahat.md](08-giliran-kehadiran-dan-istirahat.md) |

### Peta verifikasi

| Domain | Tes utama |
| :--- | :--- |
| Gameplay, antrean, fisika, fase, penutupan | `panjat-v3-queue`, `panjat-queue`, `panjat-physics`, `panjat-pacing`, `panjat-closing` |
| Parser, gift, Hype, dan aturan aman | `panjat-hype`, `gift-catalog`, `gift-catalog-v2`, `panjat-safe-fyp`, `anti-static-gate` |
| Dashboard, kamera, renderer, audio | `panjat-e2e`, `panjat-renderer`, `dashboard-multigame`, `camera-sync`, `panjat-audio-tts`, `panjat-queue-tts` |
| Giliran dan istirahat | `panjat-session-control`, `panjat-session-integration`, `panjat-session-audio`, `scripts/test-panjat-session.mjs` |
| Hasil run dan batas UAT | [STATUS](../../STATUS.md) |

Kontrol SRS 08 terintegrasi melalui `session-control.ts`, `play.ts`, reservasi `queue.ts`, panel Dashboard, HUD dan TTS. Tes unit, integrasi dan browser mengikuti [rencana implementasi](../../plans/plan-panjat-pinang-srs08.md).
