# SRS Khusus Game: Panjat Pinang 3D (`panjat-pinang`)

> **ID Game:** `panjat-pinang` · **Versi Plugin:** `v3.2.0` (`TLG-002`) · **Kontrak Engine:** `LivePlay v0.9.0-beta.7.18`
> **Indeks Master Engine:** [`docs/SRS.md`](../../SRS.md) · **Aturan Wajib Update:** Setiap perubahan logika, animasi 3D, gift 17-an, HUD, kamera, parser, atau audio pada `panjat-pinang` **WAJIB** memperbarui bagian SRS terkait di folder ini (`AGENTS.md` — `CHANGE-IMPACT-GATE` #6).

---

## 1. Peta Modul Sumber Kode (`panjat-pinang`)

### A. Lapisan Logika & Simulasi (`games/panjat-pinang/`)

| Berkas | Tanggung Jawab Utama | Bagian SRS |
| :--- | :--- | :---: |
| `config.ts` | Konstanta tunggal V3 (`PANJAT_PINANG_V3_CONFIG`: 8 slot antrean, 2 VIP, shield 4d, energi, fatigue) | `01`, `03` |
| `play.ts` | Mesin state utama lomba tiang 15m, kubu Helper vs Troll, cliffhanger, 4 fase, penutupan sesi | `01`–`05` |
| `physics.ts` | Fisika ketinggian tiang `0–15m`, kadar oli, slip, dan transisi cliffhanger 1 tangan | `01` |
| `queue.ts` | Antrean terbatas 8 slot aktif (2 VIP `#1–#2` + 6 Reguler) + 25 Waiting Pool | `01` |
| `pacing.ts` | 4 fase lomba 17-an (`warmup`, `rivalry`, `chaos`, `final_push`) & pengali skor | `01` |
| `phrases.ts` | Parser chat Unicode (`PINANG/NAIK/LICIN/KAPUR/KELUAR`), angka cepat `1–6`, gimmick `PROTES/CURANG`, cuaca | `02` |
| `gifts.ts` | Katalog gift unggulan **100% non-makanan khas 17-an** + pemetaan 46 gift 6-Tier → 14 animasi 3D | `03` |
| `hype-tank.ts` | Mesin Tangki Hype V3 (`Wave`, 5 Level, `overflowBank`, `sniping`, `likeTarget`) | `03` |
| `hype-speech.ts` | Akumulator `totalLikes` sesi utuh + *carry* poin Like (`50` like = `+1` poin) + gimmick 17-an | `03`, `05` |
| `preset.ts` | Konfigurasi `defaults` dan aturan langsung tanpa reset | `01`, `04` |

### B. Lapisan Visual 3D, HUD & Audio Klien (`apps/renderer-panjat/` — 16 berkas)

| Kelompok | Berkas | Bagian SRS |
| :--- | :--- | :---: |
| **Arena & Aktor 3D** | `index.ts`, `arena.ts`, `pole.ts`, `climber.ts`, `comedy-props.ts`, `effects.ts`, `spring.ts` | `04` |
| **Kamera, HUD & Penutupan** | `camera.ts`, `hud.ts`, `hype-hud.ts`, `closing.ts`, `style.css` | `04` |
| **Audio, Ambience & TTS** | `ambience.ts`, `sfx.ts`, `sfx-synth.ts`, `tts.ts` (+ server `apps/server/tts-panjat.ts`) | `05` |

---

## 2. Indeks Bagian SRS Panjat Pinang (`docs/srs/panjat-pinang/`)

| # | Bagian | Cakupan Utama | Berkas |
| :-: | :--- | :--- | :--- |
| **01** | **Gameplay, Tiang Oli 15m, Antrean VIP & 4 Fase** | Fisika tiang 15m, oli, cliffhanger, 8 slot (2 VIP `#1–#2` + shield 4d), 4 fase 17-an, penutupan sesi | [01-gameplay-tiang-oli-antrean-fase.md](01-gameplay-tiang-oli-antrean-fase.md) |
| **02** | **Parser Chat, Angka Cepat `1–6`, Gimmick & Cuaca** | `PINANG/NAIK/LICIN/KAPUR/KELUAR`, tombol cepat simulator Dashboard, angka `1–6`, gimmick `PROTES/CURANG`, emote, vote cuaca | [02-parser-chat-angka-emote-cuaca.md](02-parser-chat-angka-emote-cuaca.md) |
| **03** | **Gift 6-Tier 17-an (Non-Makanan), Hype V3 & Akurasi Like** | Identitas gift 100% non-makanan khas 17-an, pemetaan 46 gift → 3D, Tangki Hype V3, `totalLikes` + *carry* poin | [03-gift-6tier-hype-dan-animasi-3d.md](03-gift-6tier-hype-dan-animasi-3d.md) |
| **04** | **Visual 3D Arena 17-an, Kamera 4-Mode & Safe Zone HP** | Arena & kapur 3D, 4 mode kamera sinkron LIVE Studio (`POST /api/camera`), standar `1080×1920` HP `9:19.5` | [04-visual-3d-kamera-hud-dan-zona-aman.md](04-visual-3d-kamera-hud-dan-zona-aman.md) |
| **05** | **Komentator MC + Warga 17-an, Ambience & SFX** | TTS 2-peran (`MC Panjat Pinang` + `Warga Desa`), Ambience `/angin.mp3` & `/hujan.mp3`, SFX 17-an | [05-dialog-mc-sanjung-dan-audio-tts.md](05-dialog-mc-sanjung-dan-audio-tts.md) |
