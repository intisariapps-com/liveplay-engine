# Plan Detail Implementasi (`S21`): Setup Azure AI Speech TTS Multi-Provider, Keamanan API Key & Pemilih Multi-Slot Suara Per-Game

> **Status:** Rencana siap eksekusi (belum ada perubahan kode runtime).
> **Branch kerja implementasi (wajib dari `origin/main` terbaru):** `feat/azure-tts-multi-provider` (**WAJIB DIPERTAHANKAN / JANGAN DIHAPUS** baik lokal maupun remote selama sesi `S21` hingga pemilik selesai UAT dan memberi izin eksplisit).
> **Prioritas:** **Fokus utama saat ini.** (Pengembangan *Database Komentar & Setup `Heboh-Sultan` V5* pada [blueprint V5](warung-bakso-psikologi-interaksi-dan-database-komentar.md) dijadwalkan sebagai **milestone berikutnya** setelah `S21` selesai dan terverifikasi).

---

## 1. Keputusan Pemilik yang Sudah Dikunci (27 Desember 2026)

| Parameter | Keputusan Final | Catatan Implementasi |
|---|---|---|
| **Region Default Azure** | **`southeastasia`** | Pilihan bawaan di Dashboard; tetap mendukung pilihan region resmi Azure lainnya & mode Custom Endpoint (Foundry). |
| **Paket Kuota Azure** | **Free Tier F0 (`500.000` karakter/bulan)** | *Quota Guard Soft Cap* bawaan **`450.000` kar/bulan** (dapat diubah operator; mencapai batas → otomatis fallback ke `neural-edge` tanpa henti LIVE). |
| **Mode Pemilihan Suara** | **Manual + Acak tersedia bersamaan** | Operator bisa memilih suara tiap peran secara **Manual**, memilih **Profil Cepat**, klik **`🎲 Acak Sekarang`**, atau menyalakan **`Acak otomatis tiap sesi LIVE baru`**. |
| **Kolom Pemilih Suara Multi-Game** | **Dinamis sesuai jumlah peran audio game (`ttsRoles`)** | Game dengan **2 audio saling berinteraksi** (`warung-bakso` & `panjat-pinang`) **wajib menampilkan 2 kolom pemilih berdampingan** (Peran 1 & Peran 2), dan game baru di masa depan otomatis merender `1 / 2 / 3` kolom sesuai deklarasi `ttsRoles` di `games/registry.ts` (terdokumentasi permanen di `docs/SRS.md` §`S21`). |
| **Urutan Pengerjaan** | **Fokus `S21` Azure Multi-Provider dulu** | *Database Komentar + Setup `Heboh-Sultan` V5* dikerjakan pada milestone berikutnya agar langsung menikmati suara Azure/Edge multi-karakter. |

---

## 2. Kontrak Standar Multi-Game `ttsRoles` (Wajib untuk Semua `gameId`)

Agar setiap `gameId` lama maupun baru otomatis mendapat jumlah kolom pemilih suara yang tepat di Dashboard dan routing suara yang tepat di server tanpa pernah melakukan hardcode nama game di `apps/server` atau `apps/dashboard`:

### 2.1 Deklarasi di `games/registry.ts`
Setiap entri `RegisteredGame` mendeklarasikan properti standar `ttsRoles`:

```ts
export type GameTtsRoleSpec = {
  /** ID role internal yang dikirim ke TtsProvider (mis. 'chef', 'customer', 'narrator'). */
  id: string
  /** Label kolom yang tampil di Dashboard (mis. 'Suara 1 · Koki Warung'). */
  label: string
  /** Deskripsi singkat peran audio (1 baris) untuk membantu operator memilih karakter. */
  description: string
  /** Voice bawaan aman (tersedia di Azure & Edge). */
  defaultVoice: string
  /** Preferensi gender saat mode Acak agar pasangan suara saling kontras. */
  preferredGender?: 'Male' | 'Female' | 'Any'
  /** Kalimat pratinjau pendek (<= 75 char) untuk tombol "Tes" per kolom & Tes Duet. */
  sampleText: string
}
```

### 2.2 Pemetaan Bawaan untuk Game Aktif & Panduan Game Masa Depan

| `gameId` | Jumlah Kolom | Kolom 1 (`ttsRoles[0]`) | Kolom 2 (`ttsRoles[1]`) | Interaksi Duet |
|---|---:|---|---|---|
| **`warung-bakso`** | **2 Kolom** | `id: 'chef'` — **Suara 1 · Koki Warung** (`id-ID-ArdiNeural`, `Male`) | `id: 'customer'` — **Suara 2 · Pelanggan / Warga** (`id-ID-GadisNeural`, `Female`) | Koki menyapa/memuji ↔ Pelanggan menimpali |
| **`panjat-pinang`** | **2 Kolom** | `id: 'chef'` — **Suara 1 · MC Panjat Pinang** (`id-ID-ArdiNeural`, `Male`) | `id: 'customer'` — **Suara 2 · Warga Desa** (`id-ID-GadisNeural`, `Female`) | MC memandu lomba ↔ Warga bersorak |
| **`<game-baru>`** | **1–3 Kolom (Dinamis)** | Cukup deklarasikan `ttsRoles: [...]` di `games/registry.ts` | Otomatis dirender `N` kolom oleh `tts-voice-picker.tsx` | Jika `ttsRoles.length >= 2`, tombol **`🔊 Tes Interaksi 2 Arah`** aktif otomatis |

> **Aturan Mode Acak Anti-Bentrok:** Saat `ttsRoles.length >= 2` dan operator menekan **`🎲 Acak`** atau memulai sesi baru dengan **`Acak otomatis tiap sesi`**, sistem memastikan:
> 1. Suara Kolom 1 ≠ Suara Kolom 2 (jika katalog punya ≥ 2 voice).
> 2. Mengutamakan kecocokan `preferredGender` (`Male` vs `Female`) agar dialog saling berinteraksi langsung terdengar kontras dan tidak tertukar.
> 3. Pada engine `neural-edge` (hanya 2 voice native `id-ID`), mode Acak memvariasikan kombinasi `rate` (`-6%..+12%`), `pitch` (`-4%..+8%`), dan opsi tukar karakter agar tiap sesi LIVE tetap terasa berbeda.

---

## 3. Arsitektur Teknis & Diagram Alur (`S21`)

```mermaid
flowchart TD
  subgraph Registry["Kontrak Multi-Game (games/registry.ts)"]
    REG["ttsRoles per gameId\nwarung-bakso: 2 kolom (chef, customer)\npanjat-pinang: 2 kolom (chef, customer)\ngame baru: 1..3 kolom dinamis"]
  end

  subgraph Dashboard["Dashboard Operator (Loopback + Token)"]
    MODAL["tts-setup-modal.tsx\n- API Key Azure (password, write-only)\n- Region default: southeastasia (+ Custom Endpoint)\n- Quota Guard F0: 450k / 500k kar/bln\n- Tes Koneksi & Muat Katalog Suara"]
    PICKER["tts-voice-picker.tsx\n- Engine: Azure / Edge / Browser\n- Mode Manual (N kolom sesuai ttsRoles)\n- Mode Acak (🎲 Acak + Auto tiap sesi LIVE)\n- Profil Cepat + Tes Per Kolom + Tes Duet"]
  end

  subgraph Server["Server Lokal (apps/server)"]
    ROUTES["audio-routes.ts\n/api/audio/tts/* & /api/audio/azure/*\n(Wajib loopback + token · tolak Tunnel · anti-SSRF)"]
    SECRETS["tts-secrets.ts\nAES-256-GCM lokal (settings.secrets.enc)\nFallback ENV AZURE_SPEECH_KEY\nMasking key: ••••••a9f2"]
    PROFILES["tts-profiles.ts\nSQLite <gameId>/tts-voice-v1\nResolusi voice per (gameId, role)\nRotasi otomatis saat sesi baru"]
    ROUTER["tts-router.ts\nL1 RAM + L2 Disk Cache (cache/tts/)\nQuota Guard F0 + Circuit Breaker\nAuto-fallback Azure -> Edge"]
    AZ["tts-azure.ts\nREST API Node 24 fetch (0 SDK berat)\nSSML escapeXml + <lang id-ID> + prosody\nOutput 48kHz MP3"]
    EDGE["tts-edge.ts\nPython edge_tts (--voice/--rate/--pitch)\n+ ffmpeg 48kHz stereo"]
  end

  REG --> PICKER & PROFILES
  MODAL --> ROUTES
  PICKER --> ROUTES
  ROUTES --> SECRETS & PROFILES & ROUTER
  PROFILES --> ROUTER
  ROUTER --> AZ
  ROUTER -.->|"Fallback 401/429/Timeout/SoftCap"| EDGE
```

---

## 4. Keamanan Kredensial & Penyimpanan Data

1. **Pemisahan Penyimpanan:**
   - **Rahasia Global (`settings.secrets.enc`, di sebelah `settings.db`):** Menyimpan `azureKey`, `azureRegion` (default `'southeastasia'`), `endpointMode` (`'regional' | 'custom'`), `customEndpoint`, dienkripsi **AES-256-GCM** memakai kunci lokal mesin (`settings.secrets.key` dengan izin terbatas / `0600`). Kedua berkas **wajib di `.gitignore`** dan **tidak pernah masuk `releases/`**!
   - **Penggunaan & Katalog Global (SQLite `settings.db`):**
     - `global/tts-usage-v1`: `{ monthKey: 'YYYY-MM', charsUsedMonth, dayKey: 'YYYY-MM-DD', charsUsedToday, monthlySoftCap: 450000, hardTierLimit: 500000, autoFallback: true }`.
     - `global/tts-voices-v1`: cache daftar suara hasil `GET .../cognitiveservices/voices/list` (`id-ID` native + Multilingual Neural pendukung `id-ID`), sehingga Dashboard langsung cepat saat dibuka ulang tanpa panggil API setiap refresh.
   - **Konfigurasi Suara Per-Game (SQLite `settings.db`):**
     - `<gameId>/tts-voice-v1`:
       ```ts
       type GameVoiceConfig = {
         selectionMode: 'manual' | 'random-per-session'
         presetId: string // 'heboh-sultan' | 'tongkrongan-komedi' | 'sultan-elegan' | 'ceria-fyp' | 'warung-adem' | 'custom'
         roles: Record<string, { voice: string; ratePct: number; pitchPct: number; style?: string }>
         lastRandomSignature?: string
       }
       ```
     - Disimpan di kunci SQLite terpisah agar **100% kompatibel mundur** dengan preset lama (`warung-bakso/v1`, `panjat-pinang/v1`) dan seluruh 322 unit test yang ada!
2. **Aturan Anti-Kebocoran Mutlak:**
   - Endpoint `/api/audio/azure/*` **menolak** seluruh request non-loopback dan seluruh request dengan header `x-forwarded-proto` / `cf-connecting-ip` (`HTTP 403`).
   - Validasi endpoint Azure **hanya mengizinkan** `https://*.tts.speech.microsoft.com`, `https://*.cognitiveservices.azure.com`, atau `https://*.api.cognitive.microsoft.com` (mencegah SSRF).
   - `apiKey` **tidak pernah** dicetak ke console/monitor, **tidak pernah** dikirim ke `/ws` / `/game`, **tidak pernah** masuk `logs/chat-eval-*.jsonl`, dan **tidak pernah** dikembalikan utuh ke response HTTP (hanya `maskedKey: "••••••" + last4`).
   - `.gitignore` menambahkan: `settings.secrets.*` dan `cache/`.

---

## 5. Analisis Metrik Berkas & Kepatuhan Batas `< 1.000` Baris

| Berkas Target | Baris Saat Ini | Estimasi Perubahan | Proyeksi Akhir | Status |
|---|---:|---:|---:|---|
| `games/registry.ts` | 132 | +42 (`GameTtsRoleSpec` + `ttsRoles` di 2 game) | ~174 | Aman |
| `games/warung-bakso/preset.ts` | 55 | +4 (`'azure-tts'` pada `TtsEngine`) | ~59 | Aman |
| `games/panjat-pinang/preset.ts` | 140 | +4 (`'azure-tts'` pada `PanjatTtsEngine`) | ~144 | Aman |
| `apps/server/tts-secrets.ts` *(BARU)* | 0 | +150 | ~150 | Aman |
| `apps/server/tts-azure.ts` *(BARU)* | 0 | +220 | ~220 | Aman |
| `apps/server/tts-profiles.ts` *(BARU)* | 0 | +210 | ~210 | Aman |
| `apps/server/tts-router.ts` *(BARU)* | 0 | +240 | ~240 | Aman |
| `apps/server/audio-routes.ts` *(BARU)* | 0 | +180 | ~180 | Aman |
| `apps/server/tts-edge.ts` | 142 | +22 (dukung `voice`, `ratePct`, `pitchPct` via CLI) | ~164 | Aman |
| `apps/server/tts.ts` | 252 | +18 (`TtsEngine` terima `'azure-tts'` & `gameId` ctx) | ~270 | Aman |
| `apps/server/tts-panjat.ts` | 204 | +15 (`TtsEngine` terima `'azure-tts'` & `gameId` ctx) | ~219 | Aman |
| `apps/server/index.ts` | 593 | +28 (pasang `ttsRouter`, `audioRoutes`, rotasi saat `start`) | ~621 | Aman |
| `apps/dashboard/tts-setup-modal.tsx` *(BARU)* | 0 | +230 (Modal API Key Azure, `southeastasia`, Quota F0, Tes) | ~230 | Aman |
| `apps/dashboard/tts-voice-picker.tsx` *(BARU)* | 0 | +220 (Pemilih **N kolom dinamis** Manual + Acak + Tes Duet) | ~220 | Aman |
| `apps/dashboard/config.ts` | 128 | +14 (`'azure-tts'` + tipe state `ttsAudio`) | ~142 | Aman |
| `apps/dashboard/settings.tsx` | 396 | +18 (opsi `Azure AI Speech` + tombol buka panel suara) | ~414 | Aman |
| `apps/dashboard/games/warung-bakso/workspace.tsx` | 296 | +14 (pasang `TtsVoicePicker` & tombol `🔑 Azure TTS`) | ~310 | Aman |
| `apps/dashboard/games/panjat-pinang/workspace.tsx` | 353 | +14 (pasang `TtsVoicePicker` & tombol `🔑 Azure TTS`) | ~367 | Aman |
| `apps/dashboard/index.tsx` | 667 | +22 (state modal & handler fetch `/api/audio/*`) | ~689 | Aman |
| `packaging/stage.ts` & `.gitignore` | ~45 | +8 (daftarkan 5 modul server baru + abaikan `cache/`, `settings.secrets.*`) | ~53 | Aman |

Seluruh berkas jauh di bawah batas mutlak **1.000 baris**.

---

## 6. Roadmap Implementasi Bertahap (6 Fase · TDD-Ready)

### Fase 1 — Persiapan Branch, Kontrak `ttsRoles` & `.gitignore`
- [ ] Buat branch bersih dari `origin/main` terbaru: `git fetch origin && git checkout -b feat/azure-tts-multi-provider origin/main`.
- [ ] Tambah `cache/` dan `settings.secrets.*` ke `.gitignore`.
- [ ] Perbarui `games/registry.ts` (`GameTtsRoleSpec`, `ttsRoles` pada `warung-bakso` [2 peran] & `panjat-pinang` [2 peran], dan ekspor di `listGames()`).
- [ ] Perluas tipe `TtsEngine` menjadi `'browser' | 'neural-edge' | 'azure-tts'` di `games/warung-bakso/preset.ts`, `games/panjat-pinang/preset.ts`, dan `apps/dashboard/config.ts`.
- [ ] **Tes TDD (`tests/registry.test.ts`):** verifikasi `warung-bakso` & `panjat-pinang` masing-masing mengekspor tepat 2 `ttsRoles` dengan `id`, `label`, `defaultVoice`, dan `sampleText` valid.

### Fase 2 — Penyimpanan Rahasia Lokal & Klien REST Azure (`tts-secrets.ts`, `tts-azure.ts`)
- [ ] **Tulis tes gagal dulu (`tests/tts-secrets-azure.test.ts`):**
  - Enkripsi & dekripsi AES-256-GCM lokal berhasil, file di disk tidak berisi plaintext API Key, dan `maskKey()` hanya menampilkan 4 karakter terakhir.
  - Fallback ke `process.env.AZURE_SPEECH_KEY` bekerja jika file lokal kosong; hapus key menghapus permanen.
  - Validasi host menolak URL non-Azure (anti-SSRF seperti `http://127.0.0.1` atau `https://evil.test`).
  - Pembangun SSML `buildAzureSsml()` menyandikan karakter khusus XML (`& < > " '`), menyisipkan `<lang xml:lang="id-ID">` otomatis untuk suara Multilingual (`!voice.startsWith('id-ID-')`), dan menerapkan `<prosody rate="..." pitch="...">`.
  - Klien `createAzureTtsProvider()` (diuji dengan mock `fetch`, 0 jaringan internet) menangani `200 OK` (MP3 Buffer), `401/403` (`auth_error`), `429` (`quota_exceeded`), dan `GET .../voices/list` menyaring `id-ID` native + Multilingual pendukung `id-ID`.
- [ ] Implementasikan `apps/server/tts-secrets.ts` dan `apps/server/tts-azure.ts` sampai seluruh tes lulus (TDD Green).

### Fase 3 — Profil Suara Multi-Slot, Mode Manual/Acak & Router Fallback (`tts-profiles.ts`, `tts-router.ts`, `tts-edge.ts`)
- [ ] **Tulis tes gagal dulu (`tests/tts-router-profiles.test.ts`):**
  - `tts-profiles.ts` menyimpan & memuat `<gameId>/tts-voice-v1` per game secara independen (`warung-bakso` vs `panjat-pinang` tidak saling timpa).
  - Mode Acak (`randomizeRoles`) selalu menghasilkan `roles[0].voice !== roles[1].voice` (bila katalog ≥ 2 voice) dan membedakan pasangan dari sesi sebelumnya (`lastRandomSignature`).
  - `tts-router.ts`:
    - Saat `engine === 'azure-tts'` sehat & di bawah Soft Cap (`< 450.000`), memanggil Azure & menambah counter `charsUsedMonth` / `charsUsedToday`.
    - **Cache L2 Disk:** panggilan ke-2 untuk teks + profil identik mengembalikan Buffer dari cache dengan **0 panggilan Azure** dan **0 penambahan karakter kuota**!
    - **Quota Guard F0:** saat `charsUsedMonth >= monthlySoftCap` (`450.000`), otomatis fallback ke `neural-edge` tanpa memanggil Azure.
    - **Circuit Breaker:** 3× kegagalan beruntun atau `401`/`429` memindah ke status `degraded`/`auth_error`/`quota_exceeded` dan langsung fallback ke `neural-edge`.
- [ ] Perbarui `apps/server/tts-edge.ts` agar menerima parameter opsional `{ voice, ratePct, pitchPct }` (`--voice`, `--rate`, `--pitch`) supaya Mode Manual & Acak juga terasa hidup saat memakai Edge gratis!
- [ ] Implementasikan `apps/server/tts-profiles.ts` dan `apps/server/tts-router.ts` sampai seluruh tes lulus.

### Fase 4 — Endpoint Server Aman & Integrasi Sesi (`audio-routes.ts`, `apps/server/index.ts`, `tts.ts`, `tts-panjat.ts`)
- [ ] **Tulis tes gagal dulu (`tests/audio-routes.test.ts`):**
  - `POST /api/audio/azure/config` menolak tanpa token operator (`401/403`) dan **menolak request dengan `x-forwarded-proto: https`** (`403` anti-tunnel!).
  - Response `POST /api/operator` dan `GET /api/audio/tts/status` **tidak pernah mengandung plaintext API Key** (hanya `maskedKey`).
  - `POST /api/audio/voice-config` memvalidasi dan menyimpan 2 slot peran suara (`chef` + `customer`) untuk `gameId` aktif; `POST /api/audio/voice-randomize` mengacak pasangan baru dan mengembalikannya.
  - `POST /api/audio/tts/preview` menghasilkan klip pratinjau MP3 1 peran atau Duet 2 peran tanpa harus memulai sesi.
  - Saat `POST /api/session/start` dipanggil pada sesi baru dengan `selectionMode === 'random-per-session'`, profil suara otomatis berganti sebelum ucapan pertama.
- [ ] Implementasikan `apps/server/audio-routes.ts` dan integrasikan ke `apps/server/index.ts`, `apps/server/tts.ts`, `apps/server/tts-panjat.ts`, dan `packaging/stage.ts`.

### Fase 5 — UI Dashboard: Modal API Key Azure & Pemilih Multi-Kolom Dinamis (`tts-setup-modal.tsx`, `tts-voice-picker.tsx`)
- [ ] Buat `apps/dashboard/tts-setup-modal.tsx`:
  - Form `type="password"` API Key Azure (`maskedKey` saat sudah tersimpan), Region default **`southeastasia`** (+ daftar region Azure lain & opsi Custom Endpoint), pengaturan **Quota Guard F0** (bawaan `450.000 / 500.000` kar + bar progres pemakaian bulan ini), checkbox *Auto-fallback ke Edge*, tombol **`Simpan & Tes Koneksi`**, **`Muat Ulang Suara`**, dan **`Hapus Key`**.
- [ ] Buat `apps/dashboard/tts-voice-picker.tsx`:
  - Membaca **`activeGame.ttsRoles`** secara dinamis:
    - Jika `ttsRoles.length === 2` (seperti `warung-bakso` & `panjat-pinang`) → merender **grid 2 kolom berdampingan** (`grid-template-columns: repeat(2, minmax(0, 1fr))`), masing-masing berisi: Label Peran, Dropdown Voice (Grup Native `id-ID` & Grup Multilingual `id-ID`), slider/select Kecepatan (`rate`) & Nada (`pitch`), serta tombol **`🔊 Tes`**.
    - Jika game masa depan punya `1` atau `3` peran → otomatis menyesuaikan `1` atau `3` kolom!
  - Baris kontrol atas: Dropdown **Engine TTS** (`Azure AI Speech` / `Neural Edge` / `Browser`), Dropdown **Profil Cepat**, Switch Mode **`Manual` vs `Acak Otomatis Tiap LIVE`**, tombol **`🎲 Acak Sekarang`**, dan tombol **`🔊 Tes Duet`** (aktif bila `ttsRoles.length >= 2`).
- [ ] Pasang pada Tab Suasana di `warung-bakso/workspace.tsx` & `panjat-pinang/workspace.tsx`, pastikan **zero-scroll** pada `1440×900` dan `1366×768` tetap terjaga (detail API Key ada di Modal).

### Fase 6 — Verifikasi Menyeluruh, Audit Keamanan & Penyimpanan Branch `S21` (Tanpa Hapus Branch)
- [ ] Jalankan penuh di lokal:
  - `pnpm check` (`tsc --noEmit`)
  - `pnpm build`
  - `pnpm test` (seluruh 322+ tes lama + suite tes baru `S21`)
  - `pnpm run e2e` & `node scripts/check-ui-symmetry.mjs`
  - `npm run audit:interactions` (verifikasi `warung-bakso` & `panjat-pinang` tetap 39/39 lulus & `evalAnon=true`)
  - Audit zero-scroll Playwright Dashboard (`1440×900` & `1366×768`) untuk tampilan **2 kolom pemilih suara** + buka/tutup **Modal Setup API Key Azure**.
  - Audit batas `< 1.000` baris & audit keamanan (`git status` memastikan tidak ada file `settings.secrets.*` atau `cache/` yang terlacak).
- [ ] Perbarui `docs/SRS.md` (ubah status `S21` dari *Rancangan* → *Aktif*) dan `docs/STATUS.md` dengan bukti pengujian lengkap.
- [ ] Push seluruh commit ke `origin/feat/azure-tts-multi-provider` dan verifikasi `git rev-parse HEAD` == `git ls-remote origin refs/heads/feat/azure-tts-multi-provider`.
- [ ] **JANGAN hapus branch `feat/azure-tts-multi-provider`** (baik lokal maupun di `origin`) selama sesi `S21`! Pertahankan branch tersebut agar pemilik dapat menguji/UAT langsung di PC Windows; merge ke `main` dan/atau penghapusan branch hanya dilakukan setelah pemilik memberi persetujuan eksplisit.
- [ ] **UAT Pemilik di PC Windows:** checkout `feat/azure-tts-multi-provider`, masukkan API Key Azure asli Anda (`southeastasia`, F0) langsung di Modal Dashboard, klik **Tes Koneksi & Muat Suara**, coba **2 kolom Manual** & **`🎲 Acak`**, lalu dengarkan **`🔊 Tes Duet`**!
