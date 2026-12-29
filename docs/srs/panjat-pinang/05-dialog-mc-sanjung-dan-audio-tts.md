# Panjat Pinang 05 — Komentator MC + Warga 17-an, Ambience & SFX

> **Sumber Kode:** `apps/server/tts-panjat.ts`, `apps/renderer-panjat/tts.ts`, `apps/renderer-panjat/ambience.ts`, `apps/renderer-panjat/sfx.ts`, `apps/renderer-panjat/sfx-synth.ts`  
> **ID Spesifikasi:** `S06`, `S21`, `PP-AUDIO-TTS`

---

## 1. TTS 2-Peran Lomba 17-an (`ttsRoles` pada `games/registry.ts`)
- **Suara 1 (`chef` → MC Panjat Pinang):** Komentator lomba, pengumuman VIP salip antrean, drama *Cliffhanger*, kudeta takhta Sultan, dan perayaan juara puncak.
- **Suara 2 (`customer` → Warga Desa):** Sorakan penonton, tawa saat pemanjat jatuh ke lumpur, dan reaksi lucu 17-an.
- **Sinkronisasi Multi-Provider (`S21`):** Menggunakan `Azure AI Speech` / `neural-edge` melalui `apps/server/tts-router.ts` dan disimpan pada kunci SQLite `panjat-pinang/audio-v1`.
- **Pengaturan Tab Khusus `3. Interaksi & S.A.N.J.U.N.G.` (`interaction` pada `PanjatPreset` & `PanjatLiveRules`):**
  - `mcEnabled` (boolean, default `true`): mengaktifkan/jeda komentar reaktif MC & Warga 17-an secara live tanpa reset.
  - `turnWarningTts` (boolean, default `true`): seruan FOMO MC otomatis saat timer giliran menyentuh `<= 15` detik terakhir.
  - `mcStyle` (`'heboh' | 'santai' | 'kompor'`, default `'heboh'`): gaya pembawaan MC 17-an.
  - `idleCallSec` (`10–60` detik, default `18`): jeda ajakan antre & kapur otomatis saat sepi.
  - `queueCueCooldownSec` (`5–60` detik, default `15`): cooldown sapaan antrean/VIP.

## 2. Ambience Sinkron & SFX 17-an
- **Ambience (`ambience.ts`):** Memutar `/angin.mp3` dan `/hujan.mp3` sinkron dengan cuaca aktif (`day/sunset/night/storm`) dan preset Dashboard (`3. Audio & Cuaca`).
- **SFX Sintesis (`sfx.ts`, `sfx-synth.ts`):** Efek bunyi panjatan, tabur kapur, siram oli, detak jantung *Cliffhanger*, cipratan lumpur, dan kembang api puncak dengan *auto-ducking* saat TTS berbicara.
- **Pelacakan Terminal & Evaluasi:** Setiap aksi animasi (`gift:<key>`, `panjat:<runState>`) tercatat pada `[Animasi]` + `logs/anim-eval-panjat-pinang.jsonl` dan `npm run eval:report panjat-pinang`.
