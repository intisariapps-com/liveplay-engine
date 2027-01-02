# Plan Kerja: Local Gemini WebAPI Sidecar (`127.0.0.1:4981`) & Playwright Auto-Rolling Cookie Harvester

> **Status:** MENUNGGU PERSETUJUAN (*Review Gate*)<br>
> **ID Terkait:** `PP08-08` ([SRS 08 Panjat Pinang](../srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md))<br>
> **Referensi ATM:** `D:\INTISARI_SHORTMOVIE` (`gemini_session_manager.py`, `extract-gemini-cookies-txt.js`, `sync-gemini-cookies-txt.mjs`) & `blueprint-gemini-comment-loop-engine.md`

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline*)

### Yang Sudah Selesai di `liveplay-engine` (`dev @ 5118822`)
1. **Orkestrator & Kontrak Backend MC-QA (`PP08-08`) sudah selesai & lulus 748/748 unit test:**
   - `apps/server/mc-qa-core.ts`: validasi URL sidecar loopback-only (`127.0.0.1`/`localhost`), buffer + pre-filter komentar, prompt 1-shot dengan `<APPROVED_KNOWLEDGE_SOURCE>`, *Response Guard* 6 langkah, dan *Circuit Breaker*.
   - `apps/server/mc-qa-orchestrator.ts` & `apps/server/mc-qa-routes.ts`: siklus 3 menit non-blocking, mode `dryRunMode`, sintesis TTS via `tts-panjat.ts`, dan rute POST bertoken operator (`/api/panjat/mc-qa`, `/config`, `/trigger`, `/health`).
   - Integrasi `break-qa` pada `session-control.ts`, `renderer-panjat/tts.ts`, `renderer-panjat/hud.ts`, dan `<McQaPanel />` di Dashboard Panjat Pinang.
2. **Kebutuhan Tersisa (Celah Eksekusi Nyata):**
   - Backend LivePlay sudah siap memanggil `GET http://127.0.0.1:4981/v1/health` dan `POST http://127.0.0.1:4981/v1/chat/completions`, tetapi **proses sidecar lokal (`127.0.0.1:4981`) dan worker penyegar cookie Chromium belum ada** di repositori ini.

### Hasil Audit ATM dari `D:\INTISARI_SHORTMOVIE`
- **`apps\intisari-flow\runtime\src\tools\extract-gemini-cookies-txt.js` (221 baris):**
  - Filter ketat `KEEP_COOKIE_NAMES` (`__Secure-1PSID`, `__Secure-1PSIDTS`, `__Secure-1PSIDCC`, `__Secure-3PSID`, `__Secure-3PSIDTS`, `SID`, `HSID`, `SSID`, `APISID`, `SAPISID`, `OSID`, `NID`, dll.).
  - Membuang paksa `__Host-*`, `COMPASS`, domain non-`.google.com`, dan cookie kedaluwarsa.
  - Cek autentikasi DOM (`hasAccountChip && !hasSignInBtn`) sebelum mengekstrak cookie via CDP.
  - Penulisan atomik Netscape 7-kolom (`.tmp_*.txt` → `renameSync`).
- **`apps\intisari-flow\runtime\scripts\sync-gemini-cookies-txt.mjs` (135 baris):**
  - CLI runner `--single <profileId>`, `--profiles`, `--headed` (untuk login manual), `--cookie-dir`, dan `--reload-backend`.
- **`backend\utils\gemini_session_manager.py` (815 baris):**
  - `ManagedGeminiSession` dengan `asyncio.Lock` (`operation_lock`) per akun agar 1 akun tidak pernah menerima 2 request bersamaan.
  - Folder watcher tiap `3.0` detik (debounce `0.75` detik), `auto_refresh=True` (`>= 1` jam), deduplikasi akun berdasarkan `sha256("psid:" + psid)`, `_strip_gemini_ui_artifacts` (`<FollowUp .../>`), dan *atomic reload* (menolak file cookie rusak tanpa membunuh sesi lama yang sehat).
- **Lingkungan Windows Lokal Terverifikasi:** `Python 3.11.9`, `Node.js 24`, dan `playwright` sudah terpasang.

### Keputusan Batas Arsitektur & Keamanan
1. **Terisolasi di `services/gemini-sidecar/`:** tidak masuk `packaging/stage.ts` dan tidak masuk `LivePlay-Setup-*.exe` publik (installer publik tetap **23 berkas / 29,05 MB**).
2. **Zero Credential di Repositori:** seluruh profil Chrome (`chrome-profiles/prof_XX`) dan file cookie `.txt` (`cookies/profile_XX.txt`) disimpan privat di `%LOCALAPPDATA%\.liveplay\gemini-sidecar\` — tidak pernah ditulis ke folder proyek.
3. **Loopback-Only (`127.0.0.1:4981`):** FastAPI hanya bind pada `127.0.0.1` (bukan `0.0.0.0`).
4. **Sekuensial (`concurrency = 1`) untuk Harvester:** menyegarkan 1 profil Chrome per waktu agar tidak membebani CPU/RAM saat TikTok LIVE Studio aktif (berbeda dari `Promise.all` paralel di skrip referensi).

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

Seluruh modul baru dirancang modular dan ramping (`< 300` baris per berkas), tidak ada berkas yang mendekati batas 850/1.000 baris:

| Berkas Target | Status | Baris Saat Ini | Kuota Sisa | Estimasi Dampak | Catatan Modularisasi |
| :--- | :--- | ---: | ---: | ---: | :--- |
| `services/gemini-sidecar/cookie_parser.py` | Baru | 0 | 1.000 | ~110 baris | Parser Netscape `.txt`, filter cookie esensial, & strip `<FollowUp/>` |
| `services/gemini-sidecar/gemini_session_manager.py` | Baru | 0 | 1.000 | ~240 baris | ATM ramping: pool akun, `operation_lock`, watcher 3s, atomic reload, round-robin failover |
| `services/gemini-sidecar/local_server.py` | Baru | 0 | 1.000 | ~140 baris | FastAPI `127.0.0.1:4981` (`/v1/health`, `/v1/chat/completions`, `/v1/cookies/reload`) |
| `services/gemini-sidecar/requirements.txt` | Baru | 0 | 1.000 | ~10 baris | `fastapi`, `uvicorn`, `gemini-webapi`, `pytest`, `pytest-mock`, `httpx` |
| `services/gemini-sidecar/cookie-harvester/extract-gemini-cookies.mjs` | Baru | 0 | 1.000 | ~180 baris | ATM filter `KEEP_COOKIE_NAMES`, cek DOM auth, penulisan atomik Netscape `.txt` |
| `services/gemini-sidecar/cookie-harvester/sync-gemini-cookies.mjs` | Baru | 0 | 1.000 | ~140 baris | CLI sekuensial (`--headless`/`--headed`, `--profile`, `--reload-sidecar`) |
| `services/gemini-sidecar/tests/test_sidecar.py` | Baru | 0 | 1.000 | ~180 baris | Pytest + mock penuh (parser, atomic reload, failover, FastAPI endpoints) |
| `tests/gemini-cookie-harvester.test.ts` | Baru | 0 | 1.000 | ~110 baris | Unit test Node untuk filter cookie, format Netscape 7-kolom, & atomic write |
| `package.json` | Modifikasi | 56 | 944 | +3 baris | Tambah `sidecar:start`, `sidecar:sync`, `sidecar:login` |
| `docs/srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md` | Modifikasi | 110 | 890 | +15 baris | Lengkapi kontrak endpoint & path penyimpanan sidecar lokal |

---

## 3. Arsitektur & Diagram Alur

```mermaid
sequenceDiagram
    participant Op as "Operator / Scheduler"
    participant Harv as "Playwright Harvester (Node.js)"
    participant Disk as "%LOCALAPPDATA%\.liveplay\gemini-sidecar\"
    participant Sidecar as "Local Gemini Sidecar (127.0.0.1:4981)"
    participant LP as "LivePlay Server (mc-qa-orchestrator.ts)"
    participant Dash as "Dashboard & Renderer Panjat Pinang"

    Note over Op,Disk: "Mode Login (--headed) atau Auto-Roll (--headless=new, concurrency=1)"
    Op->>Harv: "npm run sidecar:sync / sidecar:login"
    Harv->>Harv: "Buka gemini.google.com -> cek DOM auth -> filter cookie CDP"
    Harv->>Disk: "Tulis atomik .tmp -> cookies/profile_01.txt"
    Harv->>Sidecar: "POST /v1/cookies/reload (opsional)"
    Disk-->>Sidecar: "Watcher 3 detik -> atomic reload GeminiClient"

    Note over LP,Dash: "Siklus 3 Menit / Klik Kurasi Sekarang"
    Dash->>LP: "Komentar LIVE masuk buffer (pre-filter)"
    LP->>Sidecar: "POST /v1/chat/completions (prompt 1-shot + knowledgeSource)"
    Sidecar-->>LP: "200 OK { text, account_id, latency_ms }"
    LP->>LP: "Response Guard 6 langkah -> sintesis TTS (max 3 klip)"
    LP-->>Dash: "Putar klip berurutan saat fase BREAK (break-qa)"
```

### Kontrak API Local Sidecar (`http://127.0.0.1:4981`)
| Endpoint | Method | Respons Sukses (`200`) | Kode Error Terstruktur |
| :--- | :--- | :--- | :--- |
| `/v1/health` | `GET` | `{ "ok": true, "active": 2, "expired": 0, "total": 2, "accounts": [...] }` | `503` jika manager belum siap |
| `/v1/cookies/reload` | `POST` | `{ "reloaded": true, "active": 2, "rejected": 0 }` | `500` jika error I/O |
| `/v1/chat/completions` | `POST` | `{ "text": "...", "account_id": "sha256_12", "latency_ms": 1820 }` | `400` prompt kosong, `502` `NO_ACTIVE_SESSIONS` / `UNAUTHENTICATED`, `504` `TIMEOUT` |

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: SRS & Dokumentasi Kontrak
- [ ] Perbarui bagian `PP08-08` di `docs/srs/panjat-pinang/08-giliran-kehadiran-dan-istirahat.md` dengan spesifikasi direktori `services/gemini-sidecar/`, path privat `%LOCALAPPDATA%\.liveplay\gemini-sidecar\`, dan kontrak endpoint `/v1/health`, `/v1/cookies/reload`, `/v1/chat/completions`.
- [ ] Buat `services/gemini-sidecar/README.md` berisi panduan instalasi venv Python 3.11 lokal, login profil pertama (`--headed`), dan troubleshooting status akun.
- [ ] Auto-commit pembaruan SRS (`docs(srs): lengkapi spesifikasi local gemini sidecar & cookie harvester`).

### Fase 2: TDD Pre-Flight (Test-First & 100% Mocked)
- [ ] Buat `tests/gemini-cookie-harvester.test.ts` (Node test runner):
  - [ ] Uji `filterGeminiCookies()` membuang `__Host-*`, `COMPASS`, domain asing, dan cookie kedaluwarsa, sambil mempertahankan `__Secure-1PSID` & `__Secure-1PSIDTS`.
  - [ ] Uji `formatNetscapeCookieTxt()` menghasilkan format 7-kolom valid tanpa prefix `#HttpOnly_`.
  - [ ] Uji `writeNetscapeCookiesAtomically()` menulis via `.tmp_*` → rename di direktori temp terisolasi.
  - [ ] Uji `isGeminiPageAuthenticated()` membedakan status login valid vs `LOGIN_REQUIRED`.
- [ ] Buat `services/gemini-sidecar/tests/test_sidecar.py` (Pytest + mock penuh, tanpa pemanggilan jaringan Google/browser nyata):
  - [ ] Uji `parse_netscape_cookies()` memuat `__Secure-1PSID`/`__Secure-1PSIDTS` dan menolak file tanpa cookie wajib.
  - [ ] Uji `GeminiSessionManager` melakukan deduplikasi akun, *round-robin* failover saat akun pertama gagal, dan *atomic reload* (mempertahankan sesi lama bila file baru rusak).
  - [ ] Uji `local_server.py` (`TestClient` FastAPI): `/v1/health`, `/v1/cookies/reload`, `/v1/chat/completions` (`200`, `400`, `502 NO_ACTIVE_SESSIONS`, `502 UNAUTHENTICATED`).
- [ ] Jalankan kedua suite TDD dan pastikan merah sebelum implementasi.

### Fase 3: Implementasi Modul ATM (`services/gemini-sidecar/`)
- [ ] Buat `services/gemini-sidecar/requirements.txt` (`fastapi`, `uvicorn`, `gemini-webapi`, `pytest`, `pytest-mock`, `httpx`).
- [ ] Implementasikan `services/gemini-sidecar/cookie_parser.py` (Netscape parser, filter cookie esensial, `_strip_gemini_ui_artifacts`).
- [ ] Implementasikan `services/gemini-sidecar/gemini_session_manager.py` (ATM ramping dari `D:\INTISARI_SHORTMOVIE` — `ManagedGeminiSession`, `operation_lock`, watcher 3 detik debounce 0,75 detik, atomic reload, round-robin failover).
- [ ] Implementasikan `services/gemini-sidecar/local_server.py` (FastAPI bind ketat `127.0.0.1:4981`, lifespan startup/shutdown bersih, logging aman tanpa membocorkan nilai cookie).
- [ ] Implementasikan `services/gemini-sidecar/cookie-harvester/extract-gemini-cookies.mjs` (Playwright Chromium persistent context di `%LOCALAPPDATA%\.liveplay\gemini-sidecar\chrome-profiles\`, cek DOM auth, CDP `context.cookies()`, atomic write ke `cookies/`).
- [ ] Implementasikan `services/gemini-sidecar/cookie-harvester/sync-gemini-cookies.mjs` (eksekusi sekuensial `concurrency = 1`, flag `--headed`, `--profile <id>`, `--reload-sidecar`).
- [ ] Tambahkan skrip pintasan di `package.json`: `sidecar:start`, `sidecar:sync`, `sidecar:login`.

### Fase 4: Validasi & Pengujian
- [ ] Jalankan `node --test tests/gemini-cookie-harvester.test.ts` (lulus 100%).
- [ ] Jalankan `pytest services/gemini-sidecar/tests/test_sidecar.py` di venv/Python lokal (lulus 100%, tanpa network call nyata).
- [ ] Jalankan gerbang penuh LivePlay: `npm run check`, `npm run build`, `NODE_OPTIONS=--use-system-ca npm test`, dan `node --test tests/packaging.test.ts tests/installer-config.test.ts` (pastikan sidecar tidak bocor ke Setup publik).
- [ ] Verifikasi `git diff --check` dan pastikan tidak ada file cookie/profil Chrome masuk ke working tree Git.

### Fase 5: Final Commit, Push & Panduan UAT Pemilik
- [ ] Perbarui `docs/STATUS.md` dan `docs/TODO.md` dengan bukti tes otomatis serta batasan UAT nyata.
- [ ] Commit seluruh perubahan ke branch `dev`, push ke `origin/dev`, dan cocokkan `git rev-parse HEAD` vs `git ls-remote origin refs/heads/dev`.
- [ ] Sertakan panduan UAT singkat untuk pemilik: `npm run sidecar:login` → `npm run sidecar:start` → klik **Cek Sidecar** & **Kurasi Sekarang** (`Dry-Run`) di Dashboard Panjat Pinang.

---

> **Menunggu Persetujuan Pemilik:** Silakan tinjau rencana di atas. Jika sudah sesuai, klik **Proceed** atau balas setuju agar saya langsung mengeksekusi mulai dari Fase 1.
