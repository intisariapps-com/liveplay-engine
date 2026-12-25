# Rencana Kerja: Sinkronisasi Suara Pemilik Toko & Balon Bicara Loket (`.chef-bubble`)

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya

### Rekam Jejak (*Contextual Baseline*)
- Pada sesi sebelumnya (`main` @ `6b1fbfe`, **142/142 unit test + Chromium E2E lulus**), spesifikasi **`S15` (Gelombang 1–4)** telah selesai diintegrasikan:
  - **Gelombang 1 (`d5ef359`)**: Kamera panggung `(0.9, 11.2, 28.05)`, kursi belakang meja menghadap kamera (`z - 0.92`), rig mata/tangan `actorRig`, dan gerak otomatis koki saat `ORDERING`/`RECEIVING`.
  - **Gelombang 2 (`fc8bf60`)**: Pil status racikan `.cook-pill` (`Sedang diracik` → `Baru matang ✓`) dan balon bicara putih berekor pemilik toko `.chef-bubble` di kanan atas panci kuah bakso (`top: 31.2%; right: 4.8%`).
  - **Gelombang 3 (`cb2a3b1`)**: Karakter asisten pengipas kuah dari `LIKE` (`7 detik`) & progres 5 bohlam milestone kanopi.
  - **Gelombang 4 (`6b1fbfe`)**: Maskot kucing warung *low-poly*, SFX denting saji `ding()`, serta pemisahan suara karakter **Koki** (`pitch: 0.96`) vs sahutan **Pelanggan** (`pitch: 1.18`) di `apps/renderer/tts.ts`.

### Analisis Mendalam Akar Masalah (RCA — 5 Temuan Kode Aktual)

1. **`RCA-1` · Balon Bicara `.chef-bubble` Terputus Total dari Mesin Suara `tts.ts`**:
   - Di `apps/renderer/hud.ts`, `resolveChefBubble(snapshot, online, timeSec)` menghasilkan teks balon bicara di kanan atas kuah bakso (baik sapaan sajian *"Bakso hangat buat Budi, monggo!"* / *"Siap Budi, langganan balik lagi!"* maupun panggilan sepi *"Kuah kaldu segar siap diracik, ketik BAKSO!"*).
   - Namun `hud.ts` hanya menyetel `chefBubbleEl.textContent` ke DOM tanpa pernah meneruskan teks tersebut ke `tts.ts`. Di sisi lain, `tts.update(...)` di `apps/renderer/index.ts` hanya membaca `state.thanks` (Gift/Follow/Like/Share), `state.reminder` (teguran 8d), dan `spilled` (meja tumpah). Akibatnya **seluruh teks di balon kanan atas kuah bakso 100% bisu**.
2. **`RCA-2` · Durasi Tampil Balon Sajian (`1,0 Detik`) Lebih Pendek dari Durasi Ucapan Suara (`~2,6 Detik`)**:
   - Di `games/warung-bakso/play.ts`, fase `RECEIVING` pelanggan hanya berdurasi `1000 ms` (1 detik). Begitu pelanggan melangkah ke meja (`WALK_TO_SEAT`), balon `.chef-bubble` langsung lenyap dari layar dalam 1 detik — tidak selaras dengan kalimat suara pemilik toko yang membutuhkan `~2,5–3,0 detik` untuk diucapkan sampai tuntas.
3. **`RCA-3` · Kata Kapital Penuh (`BAKSO`, `JUMBO`) & Kurangnya Variasi Sapaan + Aksi `inspect` Bisu**:
   - Teks visual balon mengandung kata huruf besar penuh (`ketik BAKSO`, `BAKSO JUMBO`) yang pada sebagian engine Web Speech API (`id-ID`) berisiko dieja kaku per huruf, serta `CHEF_CALLS` baru memiliki 3 kalimat statis.
   - Saat penonton mengetik `bersih` padahal meja sudah bersih (`action.phase === 'inspect'`), teks peringatan muncul di layar tetapi suara pemilik toko belum ikut menegur secara ramah.
4. **`RCA-4` · *Real-Time Audio Ducking* Belum Disambungkan ke Siklus Bicara `tts.ts`**:
   - `apps/renderer/ambience.ts` sudah memiliki metode `sound.setDucking(active)`, tetapi belum pernah dipanggil oleh `tts.ts` / `index.ts` ketika `SpeechSynthesisUtterance` mulai dan selesai berbicara. Akibatnya suara latar (`warung.mp3` / `hujan.mp3`) tidak langsung merendah saat pemilik toko berbicara.
5. **`RCA-5` · Kebutuhan Hirarki Prioritas Suara (`P1 > P2 > P3`) Agar Tidak Menumpuk Saat *Burst***:
   - Apabila 10 pesanan masuk bersamaan dengan Gift/Follow, membacakan seluruh balon sajian tanpa filter antrean akan membuat suara pemilik toko tertinggal jauh dari kejadian visual di layar. Diperlukan sistem prioritas 3 tingkat dan *cooldown* sajian agar suara selalu terasa *real-time* dan alami.

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

Seluruh berkas target berada jauh di bawah ambang batas mutlak **1.000 baris per berkas**:

| Berkas Target | Baris Saat Ini | Kuota Sisa (< 1.000) | Estimasi Dampak Baris | Estimasi Akhir |
|---|---:|---:|---:|---:|
| `games/warung-bakso/phrases.ts` | 177 | 823 | `+24` baris | ~201 baris |
| `apps/renderer/tts.ts` | 178 | 822 | `+58` baris | ~236 baris |
| `apps/renderer/index.ts` | 336 | 664 | `+10` baris | ~346 baris |
| `apps/renderer/hud.ts` | 381 | 619 | `+34` baris | ~415 baris |
| `tests/tts.test.ts` | 222 | 778 | `+65` baris | ~287 baris |
| `tests/hud.test.ts` | 302 | 698 | `+30` baris | ~332 baris |

---

## 3. Arsitektur & Diagram Alur Suara Pemilik Toko

```mermaid
flowchart TD
    A["Snapshot WS / Detik Frame (hud.update & hud.tick)"] --> B["resolveChefSpeech di hud.ts"]
    B --> C{"Jenis Balon Kanan Atas (.chef-bubble)"}
    C -->|"Sajian RECEIVING"| D["Tahan Visual Balon 3 Detik (Hold Serve Bubble)"]
    C -->|"Warung Sepi (Slot 7..10 / 18d)"| E["6 Variasi Ajakan Hangat Pemilik Toko"]
    D --> F["Kirim ChefSpeech {key, text, kind: 'serve'}"]
    E --> G["Kirim ChefSpeech {key, text, kind: 'idle'}"]

    H["Event Penting: Gift / Follow / Share / Like / Teguran 8d / Meja Tumpah / Inspect"] --> P1["Prioritas P1 (Utama): Selalu Masuk Antrean (MAX_QUEUE = 2)"]
    F --> P2["Prioritas P2 (Sajian): Masuk jika queue kosong + Cooldown 4,5 dtk"]
    G --> P3["Prioritas P3 (Senggang): Masuk hanya jika idle penuh (!current & queue=0) + Cooldown 14 dtk"]

    P1 --> N["normalizeSpeechText (BAKSO -> bakso) + synth.resume()"]
    P2 --> N
    P3 --> N

    N --> S["Mulai Bicara (role: 'chef', pitch: 0.96, rate: 1.05)"]
    S --> DUCK_ON["onSpeakingChange(true) -> sound.setDucking(true) (Musik/Hujan Merendah)"]
    DUCK_ON --> END["Utterance Selesai / Fallback Timer"]
    END --> DUCK_OFF["onSpeakingChange(false) -> sound.setDucking(false) (Musik/Hujan Pulih)"]
```

### Detail Desain Teknis
1. **Kontrak Terstruktur `ChefSpeech` & *Hold* Visual 3 Detik (`hud.ts`)**:
   - Ekspor `export type ChefSpeech = { key: string; text: string; kind: 'serve' | 'idle' }` dan `resolveChefSpeech(snapshot, online, timeSec)`.
   - Di `createHud(stage, onChefSpeech?)`: tahan balon `'serve'` selama `3 detik` simulasi agar tidak hilang dalam 1 detik saat pemilik toko sedang berbicara, dan panggil `onChefSpeech?.(speech)` setiap kali muncul balon baru.
2. **Normalisasi Pelafalan & 3 Prioritas Suara Pemilik Toko (`tts.ts` & `phrases.ts`)**:
   - `normalizeSpeechText(text)`: mengubah kata huruf besar penuh (`BAKSO`, `PEDAS`, `JUMBO`, `BERSIH`, `KELUAR`, dll.) menjadi huruf kecil wajar pada `SpeechSynthesisUtterance`.
   - Perluas `CHEF_CALLS` menjadi 6 variasi kalimat hangat dan tambahkan `formatInspect(variantIndex)` saat cek meja bersih.
   - `tts.chefSay(active, enabled, speech, nowMs?)`: prioritas `P2` untuk `'serve'` (`cooldown` 4,5 dtk) dan `P3` untuk `'idle'` (hanya saat `!current && queue.length === 0`, `cooldown` 14 dtk).
3. **Koneksi *Real-Time Ducking* & Pemulihan `synth.paused` (`tts.ts` & `index.ts`)**:
   - `createTts(isPreview, customSynth, onSpeakingChange)` memicu `sound.setDucking(true/false)` secara langsung dan memanggil `synth.resume()` bila `synth.paused` bernilai `true`.

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Pembaruan Spesifikasi SRS
- [ ] Perbarui bagian `S06` dan `S15.3` / `S15.7` pada `docs/SRS-ANIMASI-HIDUP.md` serta `docs/SRS.md`.
- [ ] Commit otomatis pembaruan SRS sebelum menyentuh kode runtime.

### Fase 2: TDD Pre-Flight (Penulisan Tes Gagal / *RED*)
- [ ] Tambahkan unit test baru di `tests/tts.test.ts` (`normalizeSpeechText`, `chefSay` untuk `idle` & `serve`, `inspecting`, `onSpeakingChange` ducking, dan `synth.resume()`).
- [ ] Tambahkan unit test baru di `tests/hud.test.ts` (*hold* visual 3 detik balon sajian `.chef-bubble` & callback `onChefSpeech`).
- [ ] Jalankan `node --test tests/tts.test.ts tests/hud.test.ts` dan amati kegagalan awal (*RED*).

### Fase 3: Modifikasi Kode Runtime (*GREEN*)
- [ ] Perbarui `games/warung-bakso/phrases.ts` (`CHEF_CALLS` 6 variasi & `formatInspect`).
- [ ] Perbarui `apps/renderer/tts.ts` (`normalizeSpeechText`, `ChefSpeech`, `chefSay`, `inspecting`, `synth.resume()`, `onSpeakingChange`).
- [ ] Perbarui `apps/renderer/hud.ts` (`resolveChefSpeech`, *hold* visual 3 detik, callback `onChefSpeech`).
- [ ] Perbarui `apps/renderer/index.ts` (integrasi `onSpeakingChange -> sound.setDucking`, `inspecting`, dan `onChefSpeech -> tts.chefSay`).

### Fase 4: Validasi, Build & Pengujian E2E
- [ ] Jalankan `node --test tests/tts.test.ts tests/hud.test.ts` hingga 100% lulus (*GREEN*).
- [ ] Jalankan `corepack pnpm check`, `corepack pnpm test`, `corepack pnpm build`, dan `node scripts/browser.mjs`.

### Fase 5: Sinkronisasi Dokumentasi Status, Commit & Push
- [ ] Perbarui `docs/STATUS.md` dan periksa `git diff --check`.
- [ ] Commit perubahan, push ke `origin/main`, dan verifikasi `git rev-parse HEAD` cocok dengan `git ls-remote origin refs/heads/main`.
