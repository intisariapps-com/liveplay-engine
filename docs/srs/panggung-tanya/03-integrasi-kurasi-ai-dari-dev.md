# SRS Panggung Tanya 03 · Rencana integrasi kurasi AI dari `dev`

**Game ID:** `panggung-tanya` · **Kebutuhan:** `P28`, `PT-AI-01` sampai `PT-AI-06` · **Status:** kode sidecar tersedia setelah merge `origin/dev` `2e269fc`; branch fitur telah menyerap refactor `14d97e8`. Adaptor untuk game mandiri belum dibuat. Kontrak kurasi terperinci ada di [SRS 07](07-kurasi-ai-dan-validasi.md).

## 1. Pemeriksaan acuan `origin/dev`

Setelah `origin/dev` **`2e269fc`** ditarik ke branch fitur, Blueprint Local Gemini WebAPI tersedia untuk **Tanya Jawab MC Panjat Pinang (`PP08-08`)**:

- Commit [`5118822`](https://github.com/intisariapps-com/liveplay-engine/commit/5118822) menambahkan buffer komentar, kurasi maksimal tiga pertanyaan, validasi jawaban backend, orkestrator tiga menit, TTS, rute Dashboard, dan fase istirahat Q&A.
- Commit [`6f5d771`](https://github.com/intisariapps-com/liveplay-engine/commit/6f5d771) menambahkan sidecar Python lokal dan pengelola cookie Chrome; commit [`398c571`](https://github.com/intisariapps-com/liveplay-engine/commit/398c571) menambahkan kontrol start/stop sidecar dari Dashboard.
- Commit [`f05ec18`](https://github.com/intisariapps-com/liveplay-engine/commit/f05ec18) menambahkan kartu Q&A dua tingkat, animasi bicara MC, auto-resume, serta pemulihan kesalahan 502.
- Commit [`2e269fc`](https://github.com/intisariapps-com/liveplay-engine/commit/2e269fc) mengimplementasikan fisika oli, konfirmasi `HADIR` fleksibel, sapaan `JOIN`, pemicu Q&A otomatis, dan mode hiburan AI saat sepi yang sebelumnya baru direncanakan di `735d9fb`.

Kode acuan yang tersedia: `apps/server/mc-qa-core.ts`, `mc-qa-orchestrator.ts`, `mc-qa-routes.ts`, `services/gemini-sidecar/`, `apps/renderer-panjat-pinang/tts.ts`, dan panel Dashboard Panjat Pinang. Status historis `dev` mencatat uji satu kali dengan cookie/Gemini Web nyata, sementara tes otomatis memakai mock sidecar/TTS; alur audio LIVE lengkap dan mode game mandiri belum terbukti.

**Batas integrasi:** modul AI kini ada pada branch ini, tetapi **Panggung Tanya belum memakainya**. Jangan menyalin rute `/api/panjat/mc-qa` sebagai rute game baru. Kode `mc-qa-routes.ts` saat ini menyimpan preset `panjat-pinang/mc-qa-v1`, memfilter `gameId !== 'panjat-pinang'`, dan memakai fase `break-qa`; default persona/knowledge di `mc-qa-core.ts` juga khusus Panjat Pinang.

## 2. Kontrak integrasi game mandiri

| ID | Kebutuhan dan syarat terima |
| :--- | :--- |
| `PT-AI-01` | Pakai kembali layanan sidecar lokal yang tersedia pada basis branch, dengan pemeriksaan health, timeout, dan akses loopback. Tidak membuat salinan layanan atau menyimpan cookie di game. |
| `PT-AI-02` | Pisahkan inti buffer/kurasi/response guard yang memang generik dari aturan khusus Panjat Pinang. Konfigurasi, prompt persona, pengetahuan yang disetujui, blocked commands, dan sumber komentar dipasok per `gameId`. |
| `PT-AI-03` | Simpan konfigurasi dan ronde Panggung Tanya pada kunci SQLite `panggung-tanya/...` tersendiri. Reset/ganti sesi/ganti game membatalkan pekerjaan AI dan klip TTS lama secara idempoten. |
| `PT-AI-04` | Jendela 180 detik memilih 0–3 pertanyaan tervalidasi; saat kosong/gagal/sidecar offline, host masuk jeda aktif yang aman tanpa menampilkan teks AI mentah atau membekukan kamera. |
| `PT-AI-05` | Renderer menampilkan kartu pertanyaan, jawaban, dan host anime 3D yang bicara hanya ketika audio aktif. Satu klip diputar pada satu waktu; skip, timeout, dan jeda menghentikan mulut/equalizer serta menguras antrean yang kedaluwarsa. |
| `PT-AI-06` | Dashboard Panggung Tanya mempunyai status sidecar, Dry-Run, pilihan manual/skip, dan pratinjau 9:16 tanpa hardcode Panjat Pinang. Unit test, tes browser, audit S28, serta UAT LIVE dipisahkan dalam laporan. |

## 3. Urutan kerja

1. Integrasikan basis `dev` secara terencana ke branch kerja. **Merge dari `origin/dev` `2e269fc` telah dilakukan**; hasil tes integrasi dicatat di `docs/STATUS.md`.
2. Buat adaptor per game untuk komentar, persona, preset, sinkronisasi sesi, dan prioritas audio. Pertahankan perilaku Panjat Pinang sebagai tes regresi.
3. Sambungkan Panggung Tanya ke simulator dan model host 3D, lalu uji ronde normal, kosong, offline, respons AI tidak valid, reset, dan ganti game.
4. Setelah bukti simulator memadai, jalankan UAT login sidecar dan audio LIVE di perangkat operator. Fallback Gemini API resmi masih backlog terpisah di `dev`.
