# Rencana Kerja: Backend Neural TTS Modular (`apps/server/tts.ts`)

> [!IMPORTANT]
> Dokumen ini disusun sebagai rencana teknis sebelum menyentuh kode aplikasi. Setelah dokumen ini diterbitkan, eksekusi menunggu persetujuan (*Proceed*) dari pemilik.

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya

### Rekam Jejak (*Contextual Baseline*)
- Basis kode berada di `main` @ `c9b4063` (**163/163 unit test + Playwright Chromium E2E lulus**).
- Pada `0c4c148`, sinkronisasi balon bicara `.chef-bubble` ke `apps/renderer/tts.ts` sudah selesai (`P1/P2/P3`, *hold* balon sajian 3 detik, `normalizeSpeechText`, `synth.resume()`, dan *real-time audio ducking*).
- Pada `28f2179` (`v0.9.0-beta.7`), Dashboard mendapatkan Simulator Acak, Suara Pratinjau *opt-in* anti-gema (`BroadcastChannel`), dan tombol Rekam Evaluasi AI.
- Pada `c9b4063`, investigasi awal gema TTS di LIVE Studio dicatat di `docs/STATUS.md`.

### Analisis Akar Masalah (RCA — Mengapa Suara TTS Terdengar Robot di LIVE Studio)
1. **Tidak Ada Voice `id-ID` Terpasang di Windows PC Ini**:
   - Pemeriksaan langsung pada Windows SAPI5 & OneCore menunjukkan hanya suara `en-US` yang terpasang (`Microsoft David`, `Microsoft Zira`, `Microsoft Mark`).
   - Browser Chrome biasa membundel suara cloud *Google Bahasa Indonesia*, sedangkan **embedded Chromium/CEF di TikTok LIVE Studio tidak membundelnya**. Akibatnya `idVoices` di `apps/renderer/tts.ts` kosong (`[]`) dan browser jatuh ke suara **SAPI5 `en-US`** yang membaca teks Indonesia dengan aksen Inggris + distorsi *pitch* (`0.96` / `1.18`).
2. **Keterbatasan `BroadcastChannel` Lintas Origin**:
   - Dashboard (`http://127.0.0.1:3210`) dan overlay LIVE Studio (`https://...trycloudflare.com/game`) berbeda origin & proses browser sehingga tidak saling membisukan otomatis.
3. **Solusi Permanen yang Dibutuhkan**:
   - Memindahkan sintesis suara ke **backend (`apps/server/tts.ts`)** dengan interface `TtsProvider` modular agar suara **Ardi (`id-ID-ArdiNeural`, Koki pria natural)** dan **Gadis (`id-ID-GadisNeural`, Pelanggan wanita natural)** dihasilkan seragam di server sebagai file `.mp3`, lalu diputar oleh renderer lewat jalur audio standar (`/tts/:id.mp3`) — bebas suara robot SAPI5 dan siap disambungkan ke **Azure Speech / Google Cloud TTS (`.env`)** atau **ONNX lokal** untuk rilis komersial.

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

Seluruh berkas baru dan berkas yang dimodifikasi terjaga jauh di bawah batas mutlak **1.000 baris per berkas**:

| Berkas Target | Status | Baris Saat Ini | Kuota Sisa (< 1.000) | Estimasi Dampak | Estimasi Akhir |
|---|---|---:|---:|---:|---:|
| `apps/server/tts.ts` | **Berkas Baru** | 0 | 1.000 | `+210` baris | ~210 baris |
| `apps/server/tts-edge.ts` | **Berkas Baru** | 0 | 1.000 | `+135` baris | ~135 baris |
| `apps/server/index.ts` | Modifikasi | 306 | 694 | `+36` baris | ~342 baris |
| `apps/renderer/tts.ts` | Modifikasi | 271 | 729 | `+68` baris | ~339 baris |
| `apps/renderer/index.ts` | Modifikasi | 393 | 607 | `+12` baris | ~405 baris |
| `games/warung-bakso/preset.ts` | Modifikasi | 41 | 959 | `+8` baris | ~49 baris |
| `games/registry.ts` | Modifikasi | 90 | 910 | `+2` baris | ~92 baris |
| `apps/dashboard/config.ts` | Modifikasi | 53 | 947 | `+6` baris | ~59 baris |
| `apps/dashboard/settings.tsx` | Modifikasi | 195 | 805 | `+10` baris | ~205 baris |
| `packages/client/index.ts` | Modifikasi | 68 | 932 | `+4` baris | ~72 baris |
| `packaging/stage.ts` | Modifikasi | 29 | 971 | `+2` baris | ~31 baris |
| `tests/server-tts.test.ts` | **Berkas Baru** | 0 | 1.000 | `+150` baris | ~150 baris |
| `tests/tts.test.ts` | Modifikasi | 341 | 659 | `+55` baris | ~396 baris |
| `tests/server.test.ts` | Modifikasi | 312 | 688 | `+45` baris | ~357 baris |

*(Catatan: `apps/server/tts.ts` dan `apps/server/tts-edge.ts` dipisah agar masing-masing modul tetap ramping, single-purpose, dan mudah diganti ke adapter Azure/Google/ONNX).*

---

## 3. Arsitektur & Diagram Alur Sistem

```mermaid
flowchart TD
    SNAP["Snapshot Sesi di broadcast() (status === 'running' & tts === true)"] --> ENGINE["apps/server/tts.ts (Server TTS Coordinator)"]
    ENGINE -->|"ttsMode === 'browser'"| WS_B["Renderer pakai Web Speech API (Perilaku Lama)"]
    ENGINE -->|"ttsMode === 'neural-edge' / adapter lain"| PRI["Deteksi Event Baru: P1 (Thanks/Reminder/Spilled/Inspect) > P2 (Serve) > P3 (Idle/Praise)"]

    PRI --> NORM["Moderasi & normalizeSpeechText (Ardi=chef, Gadis=customer)"]
    NORM --> CACHE{"Ada di LRU Cache Memori? (Termasuk Frasa Statis)"}
    CACHE -->|"Ya (0 ms)"| STORE["Ambil Buffer MP3 dari Cache (UUID Clip)"]
    CACHE -->|"Tidak (Timeout 2,5 dtk)"| PROV["TtsProvider.synthesize() -> Edge Neural / Azure (.env) / ONNX"]
    PROV -->|"Sukses"| STORE
    PROV -->|"Gagal / Timeout (Fail-Soft)"| SKIP["Lewati suara tanpa mengganggu game"]

    STORE --> WS_N["Broadcast WS: snapshot + ttsClip {id, url: '/tts/<uuid>.mp3', role}"]
    WS_N --> REND["apps/renderer/tts.ts (Mode Audio Klip)"]
    REND --> PLAY["HTMLAudioElement (/tts/<uuid>.mp3 via localhost atau Tunnel HTTPS)"]
    PLAY --> DUCK["onSpeakingChange(true/false) -> sound.setDucking()"]
```

### Rincian Desain Teknis & Keamanan
1. **Interface `TtsProvider` Modular (`apps/server/tts.ts`)**:
   - Mendukung mode pilihan operator di preset/aturan langsung (`ttsMode`: `'off' | 'browser' | 'neural-edge'` — atau tetap memakai toggle `tts: boolean` + pilihan `ttsEngine: 'browser' | 'neural-edge'` agar 100% kompatibel mundur dengan preset SQLite lama).
   - Kontrak provider bersih:
     ```ts
     export type TtsRole = 'chef' | 'customer'
     export interface TtsProvider {
       readonly id: string
       synthesize(text: string, role: TtsRole, signal: AbortSignal): Promise<Buffer>
     }
     ```
   - **Provider Uji Cepat (`apps/server/tts-edge.ts`)**:
     - Memetakan `chef` → `id-ID-ArdiNeural` (pria ramah) dan `customer` → `id-ID-GadisNeural` (wanita ekspresif).
     - Memakai protokol WebSocket/HTTP murni di Node 24 (atau fallback ke CLI `edge-tts` lokal bila tersedia) dengan batas timeout `2.500 ms` agar tidak pernah memblokir loop server `100 ms`.
   - **Kesiapan Komersial**: Interface yang sama siap menerima adapter `azure` (`LIVEPLAY_TTS_KEY`, `LIVEPLAY_TTS_REGION` dari `.env`), `google`, atau `onnx` lokal tanpa mengubah `server/index.ts`, `renderer`, maupun `game`.
2. **Cache Frasa Statis & Memori Terbatas (`apps/server/tts.ts`)**:
   - **Cache Teks → MP3 (LRU maks 64 entri)**: Kalimat statis (`CHEF_CALLS`, `spilledPhrases`, `inspectGrumbles`, `CUSTOMER_PRAISES`) hanya disintesis **1 kali** lalu disajikan instan (`0 ms`) di pemanggilan berikutnya.
   - **Store Klip Aktif (`Map<uuid, Buffer>`, maks 32 klip / ~8 MB)**: Menghasilkan URL `/tts/<uuid>.mp3`.
3. **Keamanan Endpoint & Cloudflare Tunnel (`apps/server/index.ts`)**:
   - Route `GET /tts/:id.mp3` hanya menerima ID UUID valid (`^[a-f0-9-]{36}$`), mengembalikan `404` bila tidak ada/kedaluwarsa, dan `Cache-Control: no-store`.
   - Ditambahkan ke whitelist `overlayPaths` (hanya `GET`) agar langsung dapat diputar oleh browser sumber di TikTok LIVE Studio melalui `--tunnel` tanpa pernah membuka kontrol operator atau mengizinkan publik men-trigger sintesis teks baru.
4. **Pemutaran Klip & *Ducking* Presisi di Renderer (`apps/renderer/tts.ts`)**:
   - Ketika snapshot membawa `ttsClip` baru (deduplikasi berdasarkan `ttsClip.id`), `tts.ts` memutar audio MP3 tersebut melalui antrean non-potong (`MAX_QUEUE = 2`), menghormati `previewMuted`, `running && online`, `dispose`/`pagehide`, serta memicu `onSpeakingChange(true/false)` untuk `sound.setDucking()`.
   - Jika `ttsEngine === 'browser'`, perilaku Web Speech API yang ada tetap berjalan normal seperti biasa.

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Pembaruan Spesifikasi SRS & Dokumentasi
- [ ] Perbarui bagian `S06` pada `docs/SRS.md` untuk mendokumentasikan arsitektur `TtsProvider` modular (`browser` vs `neural-edge`), cache frasa statis, field opsional `ttsEngine` & `ttsClip`, serta route baca-saja `/tts/:id.mp3` pada jalur tunnel.
- [ ] Periksa aturan `.env` / non-hardcode rahasia serta `packaging/stage.ts`.
- [ ] Commit otomatis pembaruan SRS (`"docs(srs): spesifikasi backend neural TTS modular S06"`) dan push ke `origin/main`.

### Fase 2: TDD Pre-Flight (Penulisan Unit Test Gagal / *RED*)
- [ ] Buat `tests/server-tts.test.ts` dengan *mock* `TtsProvider` (tanpa panggilan jaringan nyata!) untuk menguji:
  - Prioritas `P1/P2/P3`, pemilihan suara `chef` (`Ardi`) vs `customer` (`Gadis`), dan `normalizeSpeechText`.
  - Cache frasa statis/berulang (provider hanya dipanggil 1× untuk teks identik).
  - Fail-soft saat provider error/timeout (tidak melempar exception dan tidak menahan sesi).
  - Pembersihan store klip saat `reset` / `dispose` dan batas LRU cache.
- [ ] Tambahkan unit test di `tests/tts.test.ts` untuk pemutaran `ttsClip` URL MP3 pada mode neural (antrean non-potong, `previewMuted`, jeda/putus menghentikan audio, dan `onSpeakingChange` ducking).
- [ ] Tambahkan unit test di `tests/server.test.ts` untuk `GET /tts/:id.mp3` (validasi UUID, `audio/mpeg`, diizinkan via header tunnel HTTPS `x-forwarded-proto: https`, `404` untuk ID asing) serta `ttsEngine` pada `POST /api/live`.
- [ ] Jalankan unit test terkait dan pastikan gagal pada perilaku baru (*TDD RED*).

### Fase 3: Implementasi Kode Runtime (*GREEN*)
- [ ] Buat `apps/server/tts.ts` (koordinator antrean `P1/P2/P3`, LRU cache frasa, store klip UUID, dan interface `TtsProvider`).
- [ ] Buat `apps/server/tts-edge.ts` (adapter `neural-edge` untuk `id-ID-ArdiNeural` & `id-ID-GadisNeural` dengan timeout `2.500 ms` dan zero-hardcode secret).
- [ ] Perbarui `games/warung-bakso/preset.ts`, `games/registry.ts`, `apps/dashboard/config.ts`, dan `apps/dashboard/settings.tsx` untuk menambahkan pilihan `ttsEngine` (`Browser (bawaan)` vs `Neural Backend (Ardi & Gadis)`) pada aturan langsung tanpa reset.
- [ ] Perbarui `packages/client/index.ts`, `apps/renderer/tts.ts`, dan `apps/renderer/index.ts` untuk memutar `ttsClip` MP3 dengan antrean non-potong dan *ducking* real-time.
- [ ] Perbarui `apps/server/index.ts` (integrasi `serverTts`, lampiran `ttsClip` pada broadcast WS, route `GET /tts/:id.mp3` di `overlayPaths`, dan cleanup `onClose`) serta tambahkan modul baru ke `packaging/stage.ts`.

### Fase 4: Validasi, Build & Pengujian E2E
- [ ] Jalankan `node --test tests/server-tts.test.ts tests/tts.test.ts tests/server.test.ts tests/packaging.test.ts` hingga 100% lulus (*GREEN*).
- [ ] Jalankan pemeriksaan penuh: `corepack pnpm check`, `corepack pnpm test`, `corepack pnpm build`, `node scripts/check-sound.mjs`, dan `node scripts/browser.mjs`.
- [ ] Verifikasi seluruh berkas kode yang disentuh tetap di bawah batas 1.000 baris.

### Fase 5: Pembaruan Status, Commit Akhir & Push Terverifikasi
- [ ] Perbarui `docs/STATUS.md` dan tandai seluruh checklist selesai pada `docs/plans/plan_backend_neural_tts.md`.
- [ ] Tinjau `git diff --check` dan `git status -sb`.
- [ ] Commit perubahan, push ke `origin/main`, verifikasi `git rev-parse HEAD` cocok dengan `git ls-remote origin refs/heads/main`, dan cek status GitHub Actions CI.
