# Rencana Kerja Mendalam — Sistem Audio SFX Komedi, Cuaca/Sorak, Ambience & TTS Komentator 17-an Panjat Pinang 3D

> [!IMPORTANT]
> Dokumen ini merupakan hasil **audit aktual kode** pada branch `antigravity` (`HEAD 3729fcb`, sinkron dengan `main`). Eksekusi kode baru akan dimulai **setelah Anda menyetujui rencana ini**.

---

## 1. Konteks, Audit Aktual & Mitigasi Risiko Audio LIVE

### 1.1 Rekam Jejak (*Contextual Baseline*)
Panjat Pinang 3D saat ini sudah memiliki visual Chibi Gemas `v1.1.0`, mesin V3 Dual-Layer (`TLG-002`), Buka/Tutup Tirai Merah-Putih, dan URL Dasbor Tetap (`S17`). Namun, **lapisan audionya masih sangat minimal dibandingkan Warung Bakso Nusantara** sehingga momen komedi visual (jatuh ke lumpur, bebek karet terpental, cabai berasap, angin topan, petir, sorak kemenangan, dan bacaan nama penonton) terasa "sepi" atau terdengar seperti bunyi *beep* 8-bit sederhana.

### 1.2 Audit Aktual Kode: 8 Gap Kritis Audio & TTS Panjat Pinang

| # | Komponen Audio | Kondisi Aktual di Kode (`3729fcb`) | Dampak di Siaran TikTok LIVE | Solusi Target |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **Efek Jatuh, Lumpur, Bebek Karet & Ketawa** | `apps/renderer-panjat/sfx.ts` hanya memakai 1 *oscillator* `sine` turun (`fall_whistle`) & 2 `sawtooth` pendek (`splash`). **Tidak ada** suara cipratan lumpur ber-noise, **tidak ada** bunyi bebek karet *"SQUEAK!"*, dan **tidak ada** suara ketawa penonton desa. | Momen paling lucu (`FAIL_SPLASH`) terasa datar; bebek karet terpental & warga desa ketawa di 3D tidak didukung suara kocak. | Rangkaian slapstick 3-tahap: **Slide Whistle** → **BYUR! Lumpur (*bandpass noise* + gelembung)** + **Bebek Karet *SQUEAK!*** → **Ketawa Penonton Kocak (*multi-formant chorus* `crowd_laugh`)**. |
| **2** | **Sorak-Sorak Meriah 17-an & Kembang Api** | `win` & `fireworks` hanya arpeggio 4 nada `sine/triangle`. **Tidak ada** suara sorak-sorak/tepuk tangan meriah maupun ledakan kembang api *"WUUUSH... DUAR!"*. | Saat `WIN_SUMMIT` (15m) atau Lv.5 Grand Finale, suasana lomba 17-an kurang meriah. | Tambah **`crowd_cheer`** (*dual-bandpass pink noise* swell + tepuk tangan beruntun), **`fireworks`** (*whistle* naik → *DUAR!* + *crackle* percikan), dan **Fanfare Juara 17-an**. |
| **3** | **Angin Topan & Petir Menyambar** | Di `apps/renderer-panjat/index.ts`, `topi` (Angin Topan) dan `petir` **digabung ke 1 bunyi `thunder` yang sama** (`135→68Hz` 0,24 dtk). | Tidak bisa membedakan angin topan menderu vs sambaran petir menggelegar; terasa pendek & kaku. | Pisahkan penuh: **`wind_gust`** (*resonant bandpass pink noise sweep* `220→950→260 Hz` 1,8 dtk + swell `/angin.mp3`) & **`thunder_crack`** (*highpass crack* 35ms + *lowpass rumble* 1,2 dtk). |
| **4** | **SFX Komedi Spesifik & Ketegangan** | `donat`, `cabai`, dan `eskrim` semuanya memakai 1 bunyi `oil` yang sama! *Cliffhanger* & *Kudeta Takhta* tidak punya SFX. | Aksi *Cabai Pedas*, *Es Beku*, *Cliffhanger* 1 tangan, dan *Kudeta Sultan* kehilangan aksen audio. | Tambah **`spicy_sizzle`** (desis uap pedas), **`ice_freeze`** (kristal berkilau), **`cliff_heartbeat`** (detak jantung lembut `65 Hz`), **`crown_coup`** (fanfare takhta), serta **`like_chalk`**. |
| **5** | **Global Cooldown Tunggal (`200ms`)** | `lastPlayedAt` adalah 1 variabel global di `sfx.ts:81`. | Saat `fall_whistle` diikuti `splash`/`laugh`, atau `climb` diikuti `corgi_bonk`, suara penting **saling memblokir/hilang**. | Ganti menjadi **Per-Channel Cooldown** independen (`movement`, `comedy`, `weather`, `crowd`, `fanfare`) agar efek berlapis mengalir utuh. |
| **6** | **Suasana Latar / Cuaca (*Ambience*)** | Panjat Pinang **tidak memutar `/angin.mp3` atau `/hujan.mp3`** padahal kedua aset MP3 48kHz sudah ada di `assets/ambience/`. Tab `Suasana` di `apps/dashboard/games/panjat-pinang/workspace.tsx` hanya teks statis tanpa kontrol! | Arena hening total di antara event; operator tidak bisa mengatur volume suasana / badai / SFX. | Buat `apps/renderer-panjat/ambience.ts` (re-use `/angin.mp3` & `/hujan.mp3`, volume `0–100%`, mode `auto`/`calm`/`storm`/`off`, + tombol `#enable-sound` bila autoplay diblokir). |
| **7** | **Text-to-Speech (TTS) Komentator 17-an** | **100% BELUM ADA** untuk `panjat-pinang`! `apps/server/tts.ts` masih *hardcoded* ke `warung-bakso` (`customers`, `tables`, `chef`). `PanjatPreset` & `PanjatState` belum punya `tts` / `ttsEngine`. | Nama penonton (`@Dimas`, `@SultanRaka`) yang jatuh, menang puncak, atau merebut Takhta Sultan tidak pernah disebut secara audio — padahal *audio callout* adalah pemicu interaksi & gift terbesar di TikTok LIVE! | Bangun **Dual-Engine TTS Komentator 17-an**: **Neural Edge 48kHz** (`id-ID-ArdiNeural` MC Lomba + `id-ID-GadisNeural` Warga Desa) di `apps/server/tts-panjat.ts` + **Browser TTS fallback** di `apps/renderer-panjat/tts.ts`, lengkap dengan kontrol di Dashboard. |
| **8** | **Limiter, Ducking & Anti-Comb-Filtering** | `sfx.ts` langsung terhubung ke `audio.destination` tanpa `DynamicsCompressorNode` dan tanpa `setDucking()`. | Saat badai + sorak + TTS menyala bersamaan, suara berisiko **pecah (*clipping*)**, TTS tenggelam, atau bergema ganda bila OBS + Preview terbuka. | Pasang **Master Bus + `DynamicsCompressorNode`**, **Real-Time Audio Ducking** (Ambience → `35%`, SFX → `45%` saat TTS bicara), dan **`ownerDisplayId`** anti-comb-filtering. |

### 1.3 Matriks Mitigasi Risiko Audio Siaran LIVE
1. **Mitigasi *Audio Clipping* / Pecah di OBS:** Seluruh kanal Web Audio (`sfx` + `sfx-synth`) wajib masuk ke 1 **Master `GainNode` → `DynamicsCompressorNode`** (`threshold: -14dB, knee: 12, ratio: 6, attack: 0.005s, release: 0.15s`) dengan *cap gain* tenang per SFX `<= 0.18`.
2. **Mitigasi *TTS Spam / Antrean Menumpuk* saat FYP:**
   - **3 Tingkat Prioritas:** `P1` (*Jatuh Nyebur, Juara Puncak, Kudeta Sultan, Lv.5 Grand Finale*) > `P2` (*Cliffhanger, Gift Besar / Bypass, Ledakan Level*) > `P3` (*Sahutan Warga Desa, Ajakan Sepi*).
   - **Batas Antrean Ketat:** Maksimal `2` klip aktif di klien; jika penuh, antrean lama berprioritas lebih rendah dibuang (*drop-stale*) agar suara komentator selalu relevan *real-time* (tidak telat 20 detik!).
   - **Cooldown per Kategori:** `fail/win`: `3 dtk`, `coup/finale`: `3 dtk`, `gift/burst`: `4,5 dtk`, `cliffhanger`: `6 dtk`, `crowd_reaction`: `14 dtk`, `idle_call`: `18 dtk`.
3. **Mitigasi *Ejaan Aneh & Username Spam*:** Gunakan `normalizeSpeechText()` melunakkan kapital penuh (`NAIK`, `LICIN`, `PINANG`, `VIP`, `FEVER`, `FYP`) dan sanitasi `@username` (maks 14 karakter alfanumerik, potong simbol berulang).
4. **Mitigasi *Comb-Filtering* Multi-Layar & *Preview Leak*:**
   - `previewMuted = true` secara bawaan pada `iframe` Dashboard (opt-in lewat tombol `Suara` di panel Pratinjau).
   - Paket `ttsClip` membawa `ownerDisplayId` dari server sehingga bila 2 layar `/game` terbuka bersamaan, hanya layar utama yang memutar TTS.
5. **Mitigasi *GC Spike* / Drop FPS 3D:** Shared *White Noise* & *Pink Noise* `AudioBuffer` (durasi 2 detik) dialokasikan **sekali saja** saat `AudioContext` pertama kali dibuat dan dipakai ulang (*zero allocation* per event) oleh seluruh efek lumpur, angin topan, petir, sorak, dan kembang api.
6. **Mitigasi *Fail-Soft* Edge TTS & Autoplay Browser:** Jika Python `edge_tts` gagal/timeout (`10 dtk`), server fail-soft tanpa mengganggu game; operator dapat memilih `neural-edge` atau `browser` di Dashboard. Jika browser menahan audio (`suspended`), tampil tombol ramah `#enable-sound` di layar `/game`.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

Seluruh fitur baru dipecah menjadi modul-modul kecil dan terfokus agar tidak ada satu pun berkas yang mendekati batas 1.000 baris (`play.ts` dijaga di ~665 baris, `apps/server/index.ts` ~530 baris).

| Berkas Target | Baris Saat Ini | Sisa Kuota (<1.000) | Estimasi Dampak | Proyeksi Akhir | Status Kepatuhan |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `games/panjat-pinang/phrases.ts` *(BARU)* | 0 | 1.000 | +130 | ~130 | ✅ Aman (Modular) |
| `apps/server/tts-panjat.ts` *(BARU)* | 0 | 1.000 | +155 | ~155 | ✅ Aman (Modular) |
| `apps/renderer-panjat/sfx-synth.ts` *(BARU)* | 0 | 1.000 | +220 | ~220 | ✅ Aman (Modular) |
| `apps/renderer-panjat/ambience.ts` *(BARU)* | 0 | 1.000 | +165 | ~165 | ✅ Aman (Modular) |
| `apps/renderer-panjat/tts.ts` *(BARU)* | 0 | 1.000 | +195 | ~195 | ✅ Aman (Modular) |
| `apps/renderer-panjat/sfx.ts` | 126 | 874 | +65 / -35 | ~156 | ✅ Aman |
| `apps/renderer-panjat/index.ts` | 215 | 785 | +65 / -15 | ~265 | ✅ Aman |
| `apps/renderer-panjat/style.css` | 100 | 900 | +16 / -0 | ~116 | ✅ Aman |
| `games/panjat-pinang/preset.ts` | 106 | 894 | +18 / -2 | ~122 | ✅ Aman |
| `games/panjat-pinang/play.ts` | 648 | 352 | +22 / -4 | ~666 | ✅ Aman (< 700) |
| `games/registry.ts` | 120 | 880 | +6 / -0 | ~126 | ✅ Aman |
| `packages/client/panjat-pinang.ts` | 115 | 885 | +22 / -4 | ~133 | ✅ Aman |
| `apps/server/index.ts` | 512 | 488 | +20 / -4 | ~528 | ✅ Aman |
| `apps/dashboard/games/panjat-pinang/workspace.tsx` | 275 | 725 | +68 / -10 | ~333 | ✅ Aman |
| `packaging/stage.ts` | 29 | 971 | +2 / -0 | ~31 | ✅ Aman |

---

## 3. Arsitektur Multi-Bus Audio & TTS Panjat Pinang 3D

```mermaid
flowchart TD
    subgraph SRV["Backend Server (apps/server/)"]
      SNAP["PanjatSnapshot (runState, activeGift, cliffhanger, crownCoup, hype, tts, audio)"]
      TTS_P["tts-panjat.ts (Priority P1/P2/P3 + Cooldown + LRU Cache)"]
      EDGE["tts-edge.ts (id-ID-ArdiNeural MC & id-ID-GadisNeural Warga · 48kHz MP3)"]
      MP3["GET /tts/:id.mp3 + /angin.mp3 + /hujan.mp3"]
      WS["WebSocket /ws (+ ttsClip & ownerDisplayId)"]
    end

    subgraph CLI["Renderer Panjat Pinang 9:16 (apps/renderer-panjat/)"]
      TTS_C["tts.ts (Neural MP3 / Browser Speech · Queue ≤ 2 · Subtitle)"]
      DUCK{"onSpeakingChange(true/false)<br/>Real-Time Ducking"}
      AMB["ambience.ts (Auto/Calm/Storm/Off · /angin.mp3 & /hujan.mp3 · Duck 35%)"]
      SFX["sfx.ts (Per-Channel Cooldown · Duck 45%)"]
      SYNTH["sfx-synth.ts (Pre-Allocated Noise Buffer + Formant/Filter)<br/>Jatuh+Byur+Bebek+Ketawa · Sorak+Kembang Api · Angin Topan+Petir · Cabai/Es/Jantung"]
      COMP["Master Gain -> DynamicsCompressorNode (Anti-Clipping Limiter) -> Output"]
    end

    SNAP --> TTS_P --> EDGE --> MP3
    TTS_P --> WS
    SNAP --> WS
    WS --> TTS_C
    WS --> AMB
    WS --> SFX
    SFX --> SYNTH --> COMP
    TTS_C --> DUCK
    DUCK -->|"Duck 35%"| AMB
    DUCK -->|"Duck 45%"| SFX
    AMB --> COMP
```

---

## 4. Rencana Pengerjaan Bertahap & Checklist Detail (5 Fase)

### Fase 1 — Pembaruan SRS Audio & TTS Panjat Pinang (Auto-SRS + Auto-Commit)
- [x] Perbarui `docs/SRS-PANJAT-PINANG.md` menambahkan spesifikasi **Sistem Audio Multi-Bus Panjat Pinang (`v3.1.0`)**:
  - [x] Katalog 17 SFX berlapis + 5 kanal cooldown independen + Master `DynamicsCompressorNode`.
  - [x] Suasana cuaca/latar (`auto`/`calm`/`storm`/`off`, volume `0–100%`, re-use `/angin.mp3` & `/hujan.mp3`, `#enable-sound`).
  - [x] Dual-Engine TTS Komentator 17-an (`neural-edge` Ardi/Gadis + `browser`), Priority Queue `P1/P2/P3`, cooldown anti-spam, `ownerDisplayId` anti-comb-filtering, dan Real-Time Audio Ducking (`35%` ambience / `45%` SFX).
- [x] Commit & push otomatis perubahan `docs/SRS-PANJAT-PINANG.md` (`48110e2`) di branch `antigravity`.

### Fase 2 — TDD Pre-Flight (Test-First untuk Phrases, SFX Multi-Kanal, Ambience & Server/Client TTS)
- [x] Tulis unit test gagal terlebih dahulu (TDD Red → Green) di `tests/panjat-audio-tts.test.ts`:
  - [x] **Phrases & Normalisasi (`games/panjat-pinang/phrases.ts`)**: variasi kalimat MC & Warga, sanitasi username, pelunakan huruf kapital.
  - [x] **SFX Multi-Kanal & Ducking (`apps/renderer-panjat/sfx.ts` + `sfx-synth.ts`)**: 17 jenis SFX, per-channel cooldown, ducking `45%`, `previewMuted`, master compressor, dan `dispose()`.
  - [x] **Ambience Cuaca (`apps/renderer-panjat/ambience.ts`)**: `/angin.mp3` & `/hujan.mp3`, mode `off`/volume `0`, ducking `35%`, `previewMuted`.
  - [x] **Server TTS Panjat Pinang (`apps/server/tts-panjat.ts`)**: prioritas `P1`/`P2`/`P3`, cooldown anti-spam, cache LRU, fail-soft, serta `POST /api/live`.
  - [x] **Client TTS Panjat Pinang (`apps/renderer-panjat/tts.ts`)**: `ttsClip` MP3 + `ownerDisplayId`, fallback browser `speechSynthesis`, batas antrean `<= 2`, `onSpeakingChange` ducking, dan `dispose()`.

### Fase 3 — Implementasi SFX Komedi/Cuaca/Sorak & Ambience (`sfx-synth.ts`, `sfx.ts`, `ambience.ts`)
- [x] Buat `apps/renderer-panjat/sfx-synth.ts` (shared pre-allocated White/Pink Noise Buffer + 17 resep SFX berlapis).
- [x] Perbarui `apps/renderer-panjat/sfx.ts` (Master `GainNode` + `DynamicsCompressorNode`, 5 kanal cooldown independen, `setVolume`, `setDucking`).
- [x] Buat `apps/renderer-panjat/ambience.ts` (re-use `/angin.mp3` & `/hujan.mp3`, ducking `35%`, `#enable-sound`).
- [x] Jalankan `npm run check && npm run test:panjat`, lalu commit & push Fase 3 (`0bf808c`).

### Fase 4 — Implementasi Dual-Engine TTS Komentator 17-an, Wiring Renderer & Tab Audio Dasbor
- [x] Buat `games/panjat-pinang/phrases.ts` & `apps/server/tts-panjat.ts` (terdaftar di `packaging/stage.ts`).
- [x] Perbarui `games/panjat-pinang/preset.ts`, `play.ts`, `games/registry.ts`, `packages/client/panjat-pinang.ts`, dan `apps/server/index.ts`.
- [x] Buat `apps/renderer-panjat/tts.ts` & hubungkan seluruh bus audio (SFX + Ambience + TTS + Ducking + Subtitle + `#enable-sound`) di `apps/renderer-panjat/index.ts` & `style.css`.
- [x] Perbarui Tab **Suasana** di `apps/dashboard/games/panjat-pinang/workspace.tsx` (kontrol live TTS/SFX/Ambience + 6 tombol Tes Bunyi, tetap zero-scroll).
- [x] Jalankan `npm run check && npm run build && npm run test:panjat && npm run test:core`, lalu commit & push Fase 4 (`82fb1c2`).

### Fase 5 — Validasi Penuh, Audit Zero-Scroll, Uji Audio & Video Demo 9:16 + Sign-Off
- [x] Jalankan regresi penuh: `npm run check`, `npm run build`, `npm test` (279/279 lulus), `npm run e2e`, `node scripts/check-ui-symmetry.mjs`.
- [x] Audit zero-scroll Dasbor Panjat Pinang (Tab Utama & Tab Suasana/Audio) pada `1440×900` & `1366×768` (`0` overflow, `0` console error).
- [x] Jalankan uji browser Playwright nyata pada `/game/panjat-pinang` dengan audio aktif (`0` error, dual-role MC + Warga + subtitle `.pp-tts-caption` terverifikasi).
- [x] Audit batas `< 1.000` baris pada seluruh berkas tersentuh (`0` pelanggaran), perbarui `docs/STATUS.md`, centang checklist plan ini, commit & push final ke `origin/antigravity`, lalu verifikasi `HEAD === origin/antigravity`.
