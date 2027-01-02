# LivePlay Local Gemini WebAPI Sidecar (`127.0.0.1:4981`)

Layanan sidecar lokal 100% di PC Windows Anda untuk fitur **Tanya Jawab MC (`PP08-08`)** Panjat Pinang tanpa biaya API dan tanpa VM eksternal.

> **Keamanan & Privasi:**
> - Layanan ini hanya berjalan lokal (`127.0.0.1:4981`) dan **tidak** dibundel ke `LivePlay-Setup-*.exe` publik.
> - Seluruh profil Chrome dan file cookie `.txt` disimpan privat di `%LOCALAPPDATA%\.liveplay\gemini-sidecar\`, tidak pernah disimpan di dalam folder repositori Git.

## 1. Prasyarat & Instalasi (Sekali Saja)

Pastikan **Python 3.11+** dan **Node.js 24** sudah terpasang di Windows.

```powershell
python -m venv services/gemini-sidecar/.venv
services/gemini-sidecar/.venv/Scripts/python.exe -m pip install -r services/gemini-sidecar/requirements.txt
```

## 2. Login Profil Chrome Pertama (`--headed`)

Buka profil Chrome pertama (`prof_01`) untuk login ke akun Google di `https://gemini.google.com/`:

```powershell
npm run sidecar:login -- --profile prof_01
```

Setelah login selesai dan halaman Gemini tampil normal, tutup jendela Chrome (atau tunggu ekstraksi otomatis selesai). Cookie Netscape akan ditulis secara atomik ke:
`%LOCALAPPDATA%\.liveplay\gemini-sidecar\cookies\profile_prof_01.txt`

## 3. Menyalakan Local Sidecar (`127.0.0.1:4981`)

```powershell
npm run sidecar:start
```

Endpoint lokal yang tersedia:
- `GET http://127.0.0.1:4981/v1/health` — status akun aktif & kesehatan sesi.
- `POST http://127.0.0.1:4981/v1/cookies/reload` — *atomic reload* folder cookie.
- `POST http://127.0.0.1:4981/v1/chat/completions` — kirim prompt 1-shot dari `mc-qa-orchestrator.ts`.

## 4. Penyegaran Cookie Otomatis (Headless, 0 Kuota Prompt)

Untuk menyegarkan `__Secure-1PSIDTS` seluruh profil secara sekuensial (`concurrency = 1`) tanpa mengganggu layar LIVE:

```powershell
npm run sidecar:sync
```

## 5. Pengujian Otomatis (100% Mock, Tanpa Jaringan)

```powershell
node --test tests/gemini-cookie-harvester.test.ts
services/gemini-sidecar/.venv/Scripts/python.exe -m pytest services/gemini-sidecar/tests/test_sidecar.py
```
