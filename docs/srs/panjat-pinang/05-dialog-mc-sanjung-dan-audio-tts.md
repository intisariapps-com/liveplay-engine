# Panjat Pinang 05 — Komentator MC + Warga 17-an, Ambience & SFX

> **Sumber Kode:** `apps/server/tts-panjat.ts`, `apps/renderer-panjat-pinang/tts.ts`, `apps/renderer-panjat-pinang/ambience.ts`, `apps/renderer-panjat-pinang/sfx.ts`, `apps/renderer-panjat-pinang/sfx-synth.ts`  
> **ID Spesifikasi:** `S06`, `S21`, `PP-AUDIO-TTS`

---

## 1. TTS 2-Peran Lomba 17-an (`ttsRoles` pada `games/registry.ts`)
- **Suara 1 (`chef` → MC Panjat Pinang):** Komentator lomba, pengumuman VIP salip antrean, drama *Cliffhanger*, kudeta takhta Sultan, dan perayaan juara puncak.
- **Suara 2 (`customer` → Warga Desa):** Sorakan penonton, tawa saat pemanjat jatuh ke lumpur, dan reaksi lucu 17-an.
- **Sinkronisasi Multi-Provider (`S21`):** Menggunakan `Azure AI Speech` / `neural-edge` melalui `apps/server/tts-router.ts` dan disimpan pada kunci SQLite `panjat-pinang/audio-v1`.
- **Pengaturan Tab Khusus `4. Interaksi & S.A.N.J.U.N.G.` (`interaction` pada `PanjatPreset` & `PanjatLiveRules`):**
  - `mcEnabled` (boolean, default `true`): mengaktifkan/jeda komentar reaktif MC & Warga 17-an secara live tanpa reset.
  - `turnWarningTts` (boolean, default `true`): seruan FOMO MC otomatis saat timer giliran menyentuh `<= 15` detik terakhir.
  - `mcStyle` (`'heboh' | 'santai' | 'kompor'`, default `'heboh'`): gaya pembawaan MC 17-an.
  - `idleCallSec` (`6–60` detik, default `12`): jeda ajakan antre dan fokus pemanjat otomatis. Tanpa pemanjat nyata, jeda minimal 36 detik untuk kedua jalur TTS. Neural menahan ajakan idle dan sorak tambahan setelah delapan permintaan klip dalam satu menit. Ucapan utama tetap mengikuti prioritas masing-masing.
  - `queueCueCooldownSec` (`5–60` detik, default `8`): cooldown sapaan antrean/VIP.
  - **Kecepatan Bicara (`ratePct`):** slider di `5. Audio & Cuaca` mendukung **`-20%` s/d `+44%`** (backend clamp `-25%..+45%`) serta profil cepat **`🎙️ Komentator 17-an Ngebut` (`+22%` MC, `+18%` Warga)**.

## 2. Ambience Sinkron & SFX 17-an
- **Ambience (`ambience.ts`):** Memutar `/angin.mp3` dan `/hujan.mp3` sinkron dengan cuaca aktif (`day/sunset/night/storm`) dan preset Dashboard (`3. Audio & Cuaca`).
- **SFX Sintesis (`sfx.ts`, `sfx-synth.ts`):** Efek bunyi panjatan, tabur kapur, siram oli, detak jantung *Cliffhanger*, cipratan lumpur, dan kembang api puncak dengan *auto-ducking* saat TTS berbicara.
- **Pelacakan Terminal & Evaluasi:** Setiap aksi animasi (`gift:<key>`, `panjat:<runState>`) tercatat pada `[Animasi]` + `logs/anim-eval-panjat-pinang.jsonl` dan `npm run eval:report panjat-pinang`.
- **Database S.A.N.J.U.N.G. Panjat Pinang (`games/panjat-pinang/dialogue-store.ts` → SQLite `dialogue_entries`):**
  - Menggunakan tabel `dialogue_entries` di `settings.db` terisolasi pada `game_id = 'panjat-pinang'`.
  - Impor JSON menerima maksimal 50 entri dan body 64 KB, serta menampilkan alasan penolakan per entri; kata tekanan gift hanya dapat dilewati setelah izin eksplisit operator di Dashboard. Validasi ID, kategori, panjang, dan bobot tetap berlaku.
  - Dialog izin impor kata terblokir memakai popup bersama `DashboardConfirmDialog` dengan penjelasan dampak, fokus keyboard, Escape/batal, dan konfirmasi eksplisit; popup browser tidak digunakan.
  - Menyediakan **60+ kalimat 17-an unik** lintas-tone (`heboh | santai | kompor`) untuk kategori **`MC_CLIMB`**, **`MC_CLIMB_NEAR`** (`>= 10m`), **`MC_CLIMB_OIL`** (`oli >= 30%`), **`MC_CLIMB_RIVAL`** (ada VIP di bundaran), `MC_CLIFFHANGER`, `MC_FAIL`, `MC_WIN`, `MC_VIP_WELCOME`, `MC_FOMO_15S`, `WARGA_SORAK`, `SOFT_CTA` dengan algoritma **anti-jenuh (LRU 12 kalimat terakhir)** dan fallback lintas-tone agar tidak terjebak pengulangan audio fingerprint.
  - **Nama Pemanjat Demo Natural (`PP-NATURAL-BOT`):** pemanjat demo menggunakan pool 36 nama natural Indonesia acak tanpa angka belakang (tetap bertanda `id.startsWith('demo-')` secara internal).
  - **Peredam Spam TTS Bot Demo (`apps/server/tts-panjat.ts`):** saat pemanjat yang jatuh adalah bot demo (`demo-*`), `MC_FAIL` & `WARGA_SORAK` menerapkan cooldown ekstra `>= 25` detik agar siaran sepi tidak memicu pola loop audio berulang; untuk penonton nyata tetap instan (`2.2` detik).
  - **Context-Aware Moderator Fokus Pemanjat:** pada pemicu rutin `P3`, MC memprioritaskan menyebut nama pemanjat aktif `{climber}`, ketinggian `{height}m`, dan kadar oli `{oil}%` sambil mengajak penonton mendukung aksi lomba secara FYP-safe (70% fokus pemanjat, 30% rotasi `SOFT_CTA` umum).
  - **Hidrasi Riwayat Lintas-Sesi (`S27`):** `games/panjat-pinang/play.ts` menerima `viewerStore` opsional untuk menghidrasi `attempts` penonton dari SQLite `viewer_profiles` (`visits + orders`) sehingga deteksi `QUEUE_CUE_2ND` / `QUEUE_CUE_3RD` tetap konsisten lintas restart server.
  - Setiap klip TTS yang dihasilkan `apps/server/tts-panjat.ts` menyertakan metadata kategori & `entryId` pada log `[TTS]` terminal.
- **Log Ringkasan 15 Detik Multi-Game (`apps/server/monitor.ts`):** Saat `gameId === 'panjat-pinang'`, terminal menampilkan metrik Panjat Pinang (`aksi diterima`, `tinggi`, `oli`, `antre`, `juara`) tanpa label `kursi` / `pelanggan aktif` milik Warung Bakso.

## Kriteria penerimaan dan verifikasi

1. Ucapan game dipilih dari SQLite dengan kategori, speaker, tone, cooldown, dan placeholder yang tersedia melalui Dashboard.
2. Pengaturan MC, provider TTS, ambience, dan volume menerima nilai valid serta tidak mengirim ucapan palsu saat audio tidak berhasil dibuat/diputar.
3. SFX terpicu pada state game yang sesuai dan diturunkan volumenya saat TTS berjalan.
4. Evaluasi audio/log Panjat Pinang tetap terisolasi dari label ringkasan Warung Bakso.

**Tes terkait:** `tests/panjat-audio-tts.test.ts`, `tests/panjat-queue-tts.test.ts`, `tests/server-tts.test.ts`, `tests/dialogue-multigame-io.test.ts`, `tests/tts.test.ts`.

Bank SQLite menambah 102 variasi kalimat bertema kampung untuk ajakan umum, komentar pemanjat, dan sorakan warga. Seed mempertahankan status nonaktif pilihan operator dan seleksi memakai LRU 12 per kategori.

## Ucapan sesi SRS 08

Kategori SQLite `MC_CALL`, `MC_BREAK`, `MC_BREAK_COMMENTS`, `MC_READ_COMMENT`, **`MC_INTRO_RULES`** (6+ seed penjelasan alur permainan 15 detik pertama & berkala, FYP-Safe), dan **`MC_ENTERTAIN_IDLE`** (8+ seed pantun/trivia 17-an FYP-Safe sebagai fallback lokal saat AI Sidecar offline) mengikuti ekspor/impor bank & Prompt AI dinamis yang sama (SOP 5 Langkah S.A.N.J.U.N.G.). Seed `MC_CALL` menyebut opsi konfirmasi *"ketik hadir atau tap layar"*. Pilihan ucapan mewarisi tone dan riwayat LRU. Kategori yang seluruh entrinya dinonaktifkan tidak diucapkan. `MC_BREAK` mengajak follow satu kali saat istirahat dimulai.

Server memberi setiap klip ruang lingkup sesi, ID fase, tahap dan pilihan komentar. Sintesis yang selesai setelah konteks berubah dibuang. Renderer menghentikan audio dan mengosongkan antreannya saat fase berubah, sesi dijeda/ditutup, atau TTS dimatikan. Browser menerima teks hasil pemilihan SQLite, sedangkan provider neural menerima permintaan sintesis. Pembacaan hanya dimulai saat operator memilih komentar yang lolos filter dan berada dalam daftar istirahat aktif.

Indikator berbicara dan ducking mengikuti playback mulai/berakhir/gagal. Ucapan tambahan gameplay ditahan selama panggilan, countdown dan istirahat. Kegagalan audio tetap mengikuti timer game. Tes tambahan ada di `tests/panjat-session-audio.test.ts`.
