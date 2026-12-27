# Rancangan Arsitektur & Logika API Key Audio TTS Multi-Provider (Browser · Edge · Azure AI Speech) & Variasi Suara Setiap LIVE

> **Status dokumen:** Rancangan diskusi teknis & keamanan (belum mengubah kode runtime).
> **Cakupan:** Berlaku **lintas semua game** LivePlay (`warung-bakso`, `panjat-pinang`, dan game masa depan) dengan kredensial API Key tersimpan global lokal dan profil suara dapat diatur per game maupun diacak otomatis di setiap sesi LIVE.
> **Terkait:** [Blueprint Psikologi Interaksi & Database Komentar Warung Bakso V5](warung-bakso-psikologi-interaksi-dan-database-komentar.md) (Fase 0 terkunci: gaya bawaan **`Heboh-Sultan`**, `JOIN` opsional via Dashboard, Drama Acak setiap **`2 menit / 120 detik`**).

---

## 1. Latar Belakang & Tujuan

### Kondisi Saat Ini (`v0.9.0-beta.7.10`)
- LivePlay sudah memiliki antarmuka provider bersih [`TtsProvider`](file:///home/antigravity/intisariapps-com/liveplay-engine/apps/server/tts.ts#L36-L39), namun saat ini baru mendukung 2 engine:
  1. `browser` (`window.speechSynthesis` di browser lokal).
  2. `neural-edge` (Python CLI `edge_tts` pada [`apps/server/tts-edge.ts`](file:///home/antigravity/intisariapps-com/liveplay-engine/apps/server/tts-edge.ts#L8-L11) yang mengunci suara `chef = id-ID-ArdiNeural` dan `customer = id-ID-GadisNeural` secara statis).
- **Keterbatasan saat ini:**
  - Suara di setiap sesi LIVE selalu sama persis (2 karakter & intonasi tetap).
  - `edge_tts` bergantung pada endpoint tidak resmi Microsoft Edge + proses Python eksternal (berisiko *rate-limit* atau latensi naik saat trafik tinggi).
  - Belum ada jalur resmi **Azure AI Speech TTS** memakai API Key pribadi operator via Dashboard.

### Target Baru yang Dirancang
1. **Setup API Key Azure TTS langsung dari Dashboard** (aman, *write-only*, terenkripsi lokal, tidak pernah masuk Git/overlay/log).
2. **Multi-Provider TTS yang Fleksibel** (`azure-tts` · `neural-edge` · `browser`) dengan **Auto-Fallback Circuit Breaker** agar audio tidak pernah bisu mendadak saat LIVE.
3. **Audio & Karakter Suara Berbeda di Setiap Sesi LIVE**: operator bisa memilih pasangan suara & gaya bicara (*voice profile*) dari katalog suara Azure (Native `id-ID` + Multilingual Neural yang fasih Bahasa Indonesia via `<lang xml:lang="id-ID">`) + variasi SSML (`rate`, `pitch`, `style`), atau menyalakan mode **"Otomatis Ganti Profil Setiap Sesi LIVE"**.
4. **Penghematan Kuota Azure (L1 RAM + L2 Disk Cache + Quota Guard)** agar kuota Free Tier F0 (500.000 karakter/bulan) maupun S0 sangat irit dan terkontrol.

---

## 2. Arsitektur Router Audio TTS & Fallback (*Fail-Soft*)

Seluruh logika pemilihan engine dipusatkan pada satu modul router baru **`apps/server/tts-router.ts`** yang mengimplementasikan kontrak `TtsProvider` sehingga [`apps/server/tts.ts`](file:///home/antigravity/intisariapps-com/liveplay-engine/apps/server/tts.ts) dan [`apps/server/tts-panjat.ts`](file:///home/antigravity/intisariapps-com/liveplay-engine/apps/server/tts-panjat.ts) tetap ramping dan otomatis mewarisi Azure TTS!

```mermaid
flowchart TD
  REQ["Permintaan Ucapan\n(gameId, role: chef/customer,\ntext, mood, activeVoiceProfile)"]
  CACHE["Cache Audio 2-Lapis\nL1: RAM (64 entri)\nL2: Disk lokal cache/tts/ (hash SSML)"]
  ROUTER["TTS Provider Router\n(Cek engine pilihan + Quota Guard\n+ Circuit Breaker)"]
  AZ["Azure AI Speech REST API\n(Node 24 native fetch · 0 SDK berat\nSSML prosody/lang/style · 48kHz MP3)"]
  EDGE["Fallback 1: Neural Edge\n(Python edge_tts + ffmpeg 48kHz)"]
  BRW["Fallback 2: Browser TTS\n(Client SpeechSynthesis)"]
  OUT["Klip MP3 /tts/:id.mp3\n(Sinkron subtitle + ducking ambience)"]

  REQ --> CACHE
  CACHE -->|"Cache Hit (0 ms · 0 kuota!)"| OUT
  CACHE -->|"Cache Miss"| ROUTER
  ROUTER -->|"engine=azure-tts & Key valid & Sehat"| AZ
  ROUTER -->|"engine=neural-edge atau Azure Degraded"| EDGE
  AZ -->|"Sukses 200 OK"| CACHE
  AZ -->|"Gagal 401/403/429/Timeout"| EDGE
  EDGE -->|"Sukses"| CACHE
  EDGE -->|"Gagal"| BRW
```

### Logika *Circuit Breaker* (Anti-Bisu Saat LIVE)
- Jika `azure-tts` dipilih:
  - **Gagal 1×** (mis. timeout jaringan sementara): langsung fallback sekali itu ke `neural-edge` agar ucapan tetap bunyi.
  - **Gagal 3× beruntun** atau kena **`HTTP 401/403`** (key salah/dicabut) atau **`HTTP 429`** (kuota habis):
    - Status Azure berubah menjadi `degraded` (atau `quota_exceeded` / `auth_error`) dan tampil sebagai **lencana peringatan jelas di Dashboard**.
    - Selama **90 detik** (atau sampai operator klik *Tes Ulang* / memperbaiki key), seluruh ucapan otomatis dialihkan ke `neural-edge` tanpa menunggu timeout Azure berulang-ulang.
    - Untuk error sementara (`429`/`5xx`/timeout), setelah 90 detik router mencoba 1 panggilan uji (*half-open*). Bila sukses, Azure otomatis aktif kembali!

---

## 3. Logika Keamanan & Penyimpanan API Key Azure di Dashboard

Keamanan kredensial adalah prioritas tertinggi (sesuai kebijakan `AGENTS.md`: **dilarang keras** menyimpan kredensial di repo Git atau mengeksposnya ke publik).

### 3.1 Prinsip "Write-Only Secret" (Kunci Hanya Masuk, Tidak Pernah Keluar Utuh)
1. **Input di Dashboard:**
   - Operator mengisi form di panel **Setup Audio & API Key (Lokal Only)**:
     - **Mode Koneksi Azure:**
       - `Regional (Umum)` → isi **Region** (dropdown/input seperti `southeastasia`, `eastasia`, `eastus`, `japaneast`, `australiaeast`) + **API Key (`Key 1` / `Key 2`)**.
       - `Custom Endpoint (Microsoft Foundry / Multi-Service)` → isi **Endpoint URL** (`https://<nama>.cognitiveservices.azure.com`) + **API Key**.
     - Field API Key menggunakan `<input type="password" autoComplete="off" spellCheck={false} />` — tidak pernah di-autofill browser dan tidak disimpan di `localStorage` / `sessionStorage` browser!
2. **Validasi Batas Akses Server (3 Lapis Perlindungan):**
   - Endpoint kredensial (`POST /api/audio/azure/config`, `POST /api/audio/azure/test`, `DELETE /api/audio/azure/key`, `POST /api/audio/azure/voices/refresh`):
     1. **Wajib token operator sah** (sama seperti kontrol sesi).
     2. **Wajib loopback lokal murni (`127.0.0.1` / `::1`) dan BUKAN melalui Cloudflare Tunnel** (menolak request yang memiliki header `x-forwarded-proto` / `cf-connecting-ip` dengan `HTTP 403`).
     3. **Validasi URL ketat (Anti-SSRF):** hanya mengizinkan host resmi Microsoft Azure Speech (`*.tts.speech.microsoft.com`, `*.cognitiveservices.azure.com`, `*.api.cognitive.microsoft.com`) dengan protokol `https://`.
3. **Penyimpanan Lokal Terenkripsi (Di Luar Git & Di Luar Folder Rilis Publik):**
   - API Key **TIDAK** disimpan bersama preset game biasa (`warung-bakso/v1`) dan **TIDAK** ikut tersalin saat `npm run build:release`!
   - Disimpan pada berkas rahasia lokal terpisah di direktori runtime lokal (`settings.secrets.enc` di sebelah `settings.db`, **diabaikan `.gitignore`**) atau tabel `local_secrets` dengan **enkripsi simetris AES-256-GCM** (di Windows dapat diperkuat memakai DPAPI / kunci mesin lokal otomatis).
   - **Alternatif Environment Variable:** bila operator lebih suka menyetel `AZURE_SPEECH_KEY` & `AZURE_SPEECH_REGION` di environment Windows, server otomatis mendeteksinya dengan prioritas: `Key Dashboard (terenkripsi lokal)` → fallback `ENV AZURE_SPEECH_KEY`.
4. **Apa yang Dikembalikan ke UI & Log?**
   - Response `POST /api/operator` **HANYA** mengembalikan metadata aman:
     ```json
     {
       "azure": {
         "configured": true,
         "source": "dashboard",
         "maskedKey": "••••••••••••a9f2",
         "region": "southeastasia",
         "endpointMode": "regional",
         "status": "ready",
         "lastTestedAt": 1766840000000,
         "availableVoicesCount": 24,
         "charsUsedToday": 12450,
         "charsUsedMonth": 84200,
         "monthlySoftCap": 450000
       }
     }
     ```
   - **Dilarang mutlak** mengirim API Key ke:
     - Snapshot WebSocket `/ws` atau halaman overlay `/game`.
     - Terminal monitor (`apps/server/monitor.ts`).
     - Log evaluasi (`logs/chat-eval-*.jsonl`).
     - Pesan error HTTP (jika Azure membalas error, hanya kirim kode status & pesan bersih tanpa header `Ocp-Apim-Subscription-Key`).

---

## 4. Cara Membuat Audio Setiap Sesi LIVE Bisa Berbeda-Beda

Inilah nilai tambah terbesar dari menggabungkan **Azure AI Speech API Key** + **Edge TTS** + **SSML**: setiap kali Anda siaran LIVE, nuansa suara warung tidak monoton!

### 4.1 Katalog Suara Dinamis (`GET .../cognitiveservices/voices/list`)
Saat operator klik **"Tes Koneksi & Muat Daftar Suara"**, server memanggil endpoint resmi Azure Voices List (`GET https://<region>.tts.speech.microsoft.com/cognitiveservices/voices/list`) dan menyaring otomatis suara yang fasih Bahasa Indonesia menjadi 2 grup:
1. **Grup A — Native Indonesia (`Locale === 'id-ID'`)**:
   - `id-ID-ArdiNeural` (Pria Indonesia natural)
   - `id-ID-GadisNeural` (Wanita Indonesia natural)
   - *(Otomatis ikut menangkap suara `id-ID` baru yang dirilis Azure di region akun operator, mis. seri `MAI-Voice` / HD jika tersedia di region tersebut!)*
2. **Grup B — Azure Multilingual Neural (Fasih Bahasa Indonesia via `<lang xml:lang="id-ID">`)**:
   - Suara seperti `en-US-AndrewMultilingualNeural`, `en-US-AvaMultilingualNeural`, `en-US-BrianMultilingualNeural`, `en-US-EmmaMultilingualNeural`, `en-US-SteffanMultilingualNeural`, `en-US-PhoebeMultilingualNeural`, dsb. yang tercantum mendukung `SecondaryLocaleList` mengandung `id-ID`!
   - **Hasilnya:** Anda mendadak punya **10–20+ karakter suara pria & wanita yang benar-benar berbeda** (bukan cuma Ardi & Gadis!), tinggal dibungkus tag SSML `<lang xml:lang="id-ID">...</lang>`!

### 4.2 Sistem "Voice Profile" (Paket Karakter Suara Per Sesi LIVE)

Setiap sesi LIVE memilih **1 Voice Profile** yang menentukan suara **Peran Utama (`chef` / MC)**, **Peran Pendamping (`customer` / Warga)**, kecepatan (`rate`), nada (`pitch`), serta gaya ekspresi (`style` opsional bila didukung voice tersebut):

| ID Profil | Nama Profil Suara | Suara Utama (`chef`) | Suara Pendamping (`customer`) | Karakter SSML | Cocok Untuk LIVE |
|---|---|---|---|---|---|
| `heboh-sultan` | **🔥 Heboh Sultan (Bawaan)** | `id-ID-ArdiNeural` (`rate +10%`, `pitch +4%`) | `id-ID-GadisNeural` (`rate +8%`, `pitch +6%`) | Cepat, cerah, antusias, cocok teriak "HORMAT GRAK!" | Jam ramai / target gift tinggi |
| `tongkrongan-komedi` | **😂 Tongkrongan Kocak** | `id-ID-ArdiNeural` (`rate +4%`, `pitch -3%`) | `id-ID-GadisNeural` (`rate +12%`, `pitch +9%`) | Koki santai ngebas + Gadis cerewet cepat | Drama acak & pantun komedi |
| `sultan-elegan` | **👑 Sultan Elegan (Multilingual)** | `AndrewMultilingual` (`id-ID`, `rate +3%`) | `AvaMultilingual` (`id-ID`, `rate +4%`) | Berwibawa, mahal, sangat mulus & modern | Live malam / audiens dewasa |
| `ceria-fyp` | **⚡ Ceria FYP (Multilingual)** | `BrianMultilingual` (`id-ID`, `rate +8%`) | `EmmaMultilingual` (`id-ID`, `rate +8%`) | Ringan, ekspresif, energi tinggi | Memancing penonton baru FYP |
| `warung-adem` | **🌙 Warung Malam Adem** | `id-ID-ArdiNeural` (`rate -4%`, `pitch -2%`) | `id-ID-GadisNeural` (`rate -3%`, `pitch 0%`) | Lembut, hangat, tidak melelahkan telinga | Sesi santai / larut malam |
| `custom` | **🎛️ Kustom Operator** | Pilih bebas dari daftar voice Azure/Edge + slider `rate` (`-15%..+20%`) & `pitch` (`-10%..+10%`) | Pilih bebas dari daftar voice Azure/Edge | Fleksibel penuh | Eksperimen suara unik |

### 4.3 Mode Rotasi Suara Antar-Sesi LIVE (`sessionVoiceMode`)
Di Dashboard tersedia 3 pilihan sederhana agar setiap LIVE bisa berbeda otomatis:
1. **Tetap (`fixed`):** Selalu pakai 1 profil yang dipilih operator.
2. **Beda Setiap Sesi LIVE (`rotate-per-session`):** Setiap kali operator menekan **`Mulai` pada sesi baru** (atau `Reset` → `Mulai`), sistem otomatis memilih profil suara berikutnya yang **berbeda dari sesi terakhir** (hanya dari profil yang didukung engine aktif — misal jika pakai Edge gratis, tetap memutar variasi `rate`/`pitch` & profil native `id-ID`; jika pakai Azure, memutar seluruh profil termasuk Multilingual!).
3. **Acak Manual 1-Klik (Tombol `🎲 Ganti Suara Sesi Ini`):** Operator bisa langsung ganti warna suara di tengah persiapan sebelum Go Live, lalu klik **`🔊 Tes Suara Duet`** untuk mendengar contoh dialog Ardi + Gadis selama 3 detik sebelum disiarkan!

### 4.4 Sinkronisasi SSML Berdasarkan Emosi Kalimat (Dari Rumus `S.A.N.J.U.N.G.`)
Saat menggunakan Azure TTS, mesin `dialogue-engine` dapat mengirimkan metadata `tone` (`warm`, `flattery`, `playful_ego`, `comedy`, `hype`, `soft_cta`) ke Azure Provider untuk menyesuaikan prosody mikro otomatis:
- `hype` / `GIFT_SULTAN` / `CROWN_COUP`: tambahan `rate +5%`, `pitch +3%` (semakin bersemangat!).
- `warm` / `JOIN` / `FOLLOW`: prosody normal ramah.
- `comedy` / `PANTUN`: jeda `<break time="220ms"/>` di antara baris pantun agar punchline-nya mengena!
- **Pengaman XML Injection:** Seluruh teks & username wajib melewati `escapeXml()` sebelum dimasukkan ke SSML agar karakter `&`, `<`, `>`, `"` dari nama penonton TikTok tidak pernah merusak request SSML!

---

## 5. Logika Hemat Kuota Azure & Performa (L1 + L2 Cache + Quota Guard)

Azure AI Speech menghitung biaya/kuota berdasarkan **jumlah karakter teks yang dikirim** (di luar tag SSML tertentu; untuk keamanan kita hitung konservatif termasuk teks inti).

### Estimasi Pemakaian Kuota per Jam LIVE
- Misal rata-rata 1 ucapan = `65 karakter`, frekuensi rata-rata = `6–9 ucapan/menit` = `360–540 ucapan/jam`.
- **Tanpa Cache:** `~23.000 – 35.000 karakter / jam`.
- **Dengan Cache L2 Disk (untuk frasa non-nama: Drama Acak, Idle Fun, Ramalan Kuah, Balasan Gadis umum, Meja Tumpah):** ~40–50% panggilan menjadi **Cache Hit (0 karakter!)** → turun menjadi **`~12.000 – 20.000 karakter / jam`**.
- **Artinya:**
  - Pada **Azure Free Tier F0 (500.000 karakter / bulan)** → bisa dipakai gratis untuk **±25 hingga 40 jam siaran LIVE per bulan**!
  - Jika suatu hari menyentuh batas bulanan (*Soft Cap*), **Quota Guard** otomatis mengalihkan suara ke **Edge Neural TTS gratis** sehingga siaran tetap jalan mulus dan tagihan tidak pernah membengkak!

### Desain Cache & Pengaman Kuota
1. **Kunci Cache Deterministik:** `sha256(provider + '|' + voiceName + '|' + rate + '|' + pitch + '|' + style + '|' + lang + '|' + normalizedText)`.
2. **Cache L1 (RAM):** 64 klip terakhir (`Buffer`) untuk respons instan `< 2 ms`.
3. **Cache L2 (Disk Lokal `cache/tts/`, masuk `.gitignore`):**
   - Khusus frasa yang **tidak mengandung nama penonton unik** (atau frasa yang sudah muncul ≥ 2×), dibatasi maksimal `150 MB` dengan pembersihan otomatis LRU (*oldest-first*).
4. **Quota Guard di SQLite (`global/tts-usage-v1`):**
   - Mencatat `charsUsedToday`, `charsUsedMonth`, `monthKey` (`YYYY-MM`).
   - Operator bisa atur **Batas Aman Bulanan** (bawaan `450.000` karakter untuk F0, atau `0` = tanpa batas untuk S0) + opsi **"Otomatis pindah ke Edge saat mendekati batas"**.

---

## 6. Rancangan UX Dashboard & Kontrak API

### 6.1 Tata Letak di Dashboard (Ringkas, Aman, Tanpa Merusak Zero-Scroll)
Karena pengaturan API Key adalah konfigurasi **sekali setup (global)**, tempat paling rapi agar tidak memenuhi panel harian adalah **Modal / Drawer "🔑 Setup Audio & Azure TTS"** yang dibuka dari tombol di tab **Suasana / Audio**:

1. **Bagian Utama di Tab Suasana (Harian / Cepat):**
   - Dropdown **Engine TTS**:
     - `Azure AI Speech (API Key · Multi-Suara HD)` *(aktif bila Key terpasang)*
     - `Neural Edge (Gratis · Ardi & Gadis)`
     - `Browser SpeechSynthesis (Offline)`
   - Dropdown **Profil Suara LIVE**: `🔥 Heboh Sultan` | `😂 Tongkrongan Kocak` | `👑 Sultan Elegan` | `⚡ Ceria FYP` | `🌙 Warung Malam Adem` | `🎛️ Kustom`
   - Toggle **Ganti Profil Otomatis Tiap Sesi LIVE** (`ON/OFF`) + tombol cepat **`🎲 Acak`** & **`🔊 Tes Duet`**.
   - Indikator status kompak: `🟢 Azure Ready (southeastasia · 84k/450k kar)` + tombol **`🔑 Atur API Key Azure`**.
2. **Modal "Setup API Key Azure TTS" (Sekali Pakai / Edit):**
   - Radio Mode: `Region Standar` (`southeastasia`, dll.) vs `Custom Endpoint (Foundry)`.
   - Input API Key (`type="password"`, placeholder menunjukkan masked key `••••••a9f2` jika sudah tersimpan).
   - Input Batas Aman Kuota Bulanan (default `450.000` kar) + checkbox *Auto-fallback ke Edge bila kuota/koneksi bermasalah*.
   - Tombol aksi: **`Simpan & Tes Koneksi`** | **`Muat Ulang Daftar Suara`** | **`Hapus API Key`**.
   - Panel **Suara Kustom** (jika profil `Kustom` dipilih): dropdown Suara Utama (Koki/MC), Suara Pendamping (Warga), slider Kecepatan (`-15%..+20%`), slider Nada (`-10%..+10%`).

### 6.2 Kontrak Endpoint Server (Loopback + Operator Token Only)

| Method & Path | Fungsi | Pengaman |
|---|---|---|
| `GET /api/audio/tts/status` *(atau bagian dari `POST /api/operator`)* | Mengambil status provider, masked key, daftar profil suara, katalog voice yang di-cache, & meter kuota. | Operator Auth + Loopback |
| `POST /api/audio/azure/config` | Menyimpan API Key terenkripsi lokal, region/endpoint, & soft cap kuota. | Operator Auth + Loopback + Tolak Tunnel + Validasi Host Azure |
| `POST /api/audio/azure/test` | Menguji koneksi ke Azure (memanggil `voices/list` + opsional sintesis 1 kalimat pendek `"Halo, Warung Bakso siap!"`), mengembalikan daftar suara `id-ID` + Multilingual. | Operator Auth + Loopback + Tolak Tunnel |
| `DELETE /api/audio/azure/key` | Menghapus API Key tersimpan secara permanen dan otomatis memindah engine ke `neural-edge` bila sebelumnya memakai `azure-tts`. | Operator Auth + Loopback + Tolak Tunnel |
| `POST /api/audio/tts/preview` | Memainkan pratinjau suara 1 kalimat / duet pada Profil Suara yang dipilih sebelum Go Live (tanpa harus memulai sesi). | Operator Auth + Loopback |

### 6.3 Peta Modularisasi Berkas (Tetap `< 1.000` Baris)

| Berkas | Tanggung Jawab | Estimasi Baris |
|---|---|---:|
| `apps/server/tts-secrets.ts` *(BARU)* | Enkripsi/dekripsi AES-256-GCM lokal, masking key, baca fallback ENV, validasi host Azure anti-SSRF. | ~140 |
| `apps/server/tts-azure.ts` *(BARU)* | Klien REST API Azure AI Speech (Node 24 native `fetch`, pembangun SSML aman `escapeXml`, `voices/list`, output `audio-48khz-192kbitrate-mono-mp3`). | ~210 |
| `apps/server/tts-profiles.ts` *(BARU)* | Definisi 5+ Voice Profiles (`heboh-sultan`, dll.), logika rotasi suara berbeda tiap sesi LIVE, pemetaan prosody per mood. | ~170 |
| `apps/server/tts-router.ts` *(BARU)* | Router `azure-tts` ↔ `neural-edge`, L1+L2 Disk Cache, *Circuit Breaker*, dan *Quota Guard*. | ~230 |
| `apps/dashboard/tts-modal.tsx` *(BARU)* | Modal Setup API Key Azure, tombol Tes Koneksi, pemilih Voice Profile & Kustom suara, meter kuota. | ~240 |
| `apps/server/index.ts` & `apps/server/tts.ts` | Sambungkan endpoint aman & terima `ttsEngine: 'azure-tts' \| 'neural-edge' \| 'browser'` + `voiceProfile`. | +45 / +35 |

---

## 7. Urutan Implementasi yang Direkomendasikan

Agar sinkron dengan rencana **Warung Bakso V5 (Psikologi `S.A.N.J.U.N.G.` & Database Komentar)**:
1. **Tahap A — Fondasi Keamanan Key & Engine Azure (`tts-secrets.ts`, `tts-azure.ts`, `tts-router.ts`)** + unit test mock HTTP Azure (0 panggilan internet asli di tes otomatis; uji 200 OK, 401 fallback, 429 circuit breaker, masking key, penolakan tunnel & SSRF).
2. **Tahap B — Sistem Profil Suara & Rotasi Per Sesi (`tts-profiles.ts` + L2 Disk Cache + Quota Guard)** + integrasi ke `warung-bakso` dan `panjat-pinang` sekaligus.
3. **Tahap C — UI Dashboard Modal Setup API Key & Pemilih Profil Suara (`tts-modal.tsx`)** + uji zero-scroll & pratinjau suara.
4. **Tahap D — Lanjut Integrasi ke Fase 1–4 Warung Bakso V5** (*Fresh Dialogue Database* + *Heboh-Sultan* + *Drama Acak 2 Menit* + *Duet Ardi/Gadis* yang langsung memanfaatkan variasi prosody SSML Azure!).

---

## 8. Poin Diskusi Sebelum Mulai Implementasi

Mohon konfirmasi 4 hal singkat berikut agar implementasi langsung pas dengan akun Azure & kebiasaan LIVE Anda:

1. **Jenis Resource Azure Anda:** Apakah Anda punya **API Key + Region standar** (contoh: `southeastasia`, `eastus`, dll.) atau **Custom Endpoint dari Microsoft AI Foundry**? *(Rancangan di atas mendukung keduanya, kita bisa jadikan Region Standar sebagai tab default agar paling simpel).*
2. **Paket Kuota Azure:** Apakah akun Anda memakai **Free Tier F0 (500.000 karakter/bulan)** atau **Standard S0 (Pay-as-you-go)**? Ini menentukan angka default *Soft Cap* pengaman kuota (mis. `450.000` kar/bulan agar otomatis pindah ke Edge sebelum kena limit/tagihan).
3. **Perilaku Variasi Suara Tiap LIVE:** Apakah Anda ingin **otomatis ganti profil suara setiap sesi baru** aktif secara default, atau **pilih manual + tombol `🎲 Acak`** di Dashboard?
4. **Urutan Pengerjaan:** Ingin kita bangun **Tahap A–C (Setup API Key Azure + Multi-Provider Audio)** lebih dulu supaya suara sudah siap & bisa langsung Anda tes, lalu lanjut ke **Fase 1 Warung Bakso V5 (Database Komentar Heboh-Sultan + Drama 2 Menit)** — atau kerjakan **Database Komentar V5 dulu** baru Azure TTS?
