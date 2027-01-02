# SRS Panggung Tanya 03 · Rencana integrasi kurasi AI dari `dev`

**Game ID:** `panggung-tanya` · **Kebutuhan:** `P19`, `PT-AI-01` sampai `PT-AI-06` · **Status:** analisis integrasi, belum ada kode AI/sidecar pada branch game ini.

## 1. Pemeriksaan acuan `origin/dev`

Pada pemeriksaan `origin/dev` **`735d9fb`**, Blueprint Local Gemini WebAPI telah diwujudkan untuk **Tanya Jawab MC Panjat Pinang (`PP08-08`)**:

- Commit [`5118822`](https://github.com/intisariapps-com/liveplay-engine/commit/5118822) menambahkan buffer komentar, kurasi maksimal tiga pertanyaan, validasi jawaban backend, orkestrator tiga menit, TTS, rute Dashboard, dan fase istirahat Q&A.
- Commit [`6f5d771`](https://github.com/intisariapps-com/liveplay-engine/commit/6f5d771) menambahkan sidecar Python lokal dan pengelola cookie Chrome; commit [`398c571`](https://github.com/intisariapps-com/liveplay-engine/commit/398c571) menambahkan kontrol start/stop sidecar dari Dashboard.
- Commit [`f05ec18`](https://github.com/intisariapps-com/liveplay-engine/commit/f05ec18) menambahkan kartu Q&A dua tingkat, animasi bicara MC, auto-resume, serta pemulihan kesalahan 502.
- **Commit terbaru `735d9fb`** hanya mengubah dokumen rencana mode hiburan AI saat sepi di Panjat Pinang; ini belum implementasi mode hiburan baru.

Kode acuan yang diperiksa: `apps/server/mc-qa-core.ts`, `mc-qa-orchestrator.ts`, `mc-qa-routes.ts`, `services/gemini-sidecar/`, `apps/renderer-panjat/tts.ts`, dan panel Dashboard Panjat Pinang pada `origin/dev`. Bukti yang dicatat oleh branch tersebut memakai mock sidecar/TTS. UAT akun Gemini, Chrome nyata, audio LIVE, dan mode game mandiri belum terbukti di branch ini.

**Batas integrasi:** branch `feat/tanya-jawab-live-host` berasal dari `origin/main` sebelum commit tersebut. Modul-modul AI di atas belum ada pada branch ini. Jangan mengklaim game Panggung Tanya sudah memakai Gemini atau menyalin rute `/api/panjat/mc-qa` sebagai rute game baru. Kode `mc-qa-routes.ts` saat ini menyimpan preset `panjat-pinang/mc-qa-v1`, memfilter `gameId !== 'panjat-pinang'`, dan memakai fase `break-qa`; default persona/knowledge di `mc-qa-core.ts` juga khusus Panjat Pinang.

## 2. Kontrak integrasi game mandiri

| ID | Kebutuhan dan syarat terima |
| :--- | :--- |
| `PT-AI-01` | Pakai kembali layanan sidecar lokal yang sama setelah tersedia pada basis branch, dengan pemeriksaan health, timeout, dan akses loopback. Tidak membuat salinan layanan atau menyimpan cookie di game. |
| `PT-AI-02` | Pisahkan inti buffer/kurasi/response guard yang memang generik dari aturan khusus Panjat Pinang. Konfigurasi, prompt persona, pengetahuan yang disetujui, blocked commands, dan sumber komentar dipasok per `gameId`. |
| `PT-AI-03` | Simpan konfigurasi dan ronde Panggung Tanya pada kunci SQLite `panggung-tanya/...` tersendiri. Reset/ganti sesi/ganti game membatalkan pekerjaan AI dan klip TTS lama secara idempoten. |
| `PT-AI-04` | Jendela 180 detik memilih 0–3 pertanyaan tervalidasi; saat kosong/gagal/sidecar offline, host masuk jeda aktif yang aman tanpa menampilkan teks AI mentah atau membekukan kamera. |
| `PT-AI-05` | Renderer menampilkan kartu pertanyaan, jawaban, dan host anime 3D yang bicara hanya ketika audio aktif. Satu klip diputar pada satu waktu; skip, timeout, dan jeda menghentikan mulut/equalizer serta menguras antrean yang kedaluwarsa. |
| `PT-AI-06` | Dashboard Panggung Tanya mempunyai status sidecar, Dry-Run, pilihan manual/skip, dan pratinjau 9:16 tanpa hardcode Panjat Pinang. Unit test, tes browser, audit S28, serta UAT LIVE dipisahkan dalam laporan. |

## 3. Urutan kerja

1. Integrasikan basis `dev` secara terencana ke branch kerja atau ekstrak commit terkait setelah memeriksa konflik dan seluruh tes. **Belum dilakukan** dalam dokumen ini.
2. Buat adaptor per game untuk komentar, persona, preset, sinkronisasi sesi, dan prioritas audio. Pertahankan perilaku Panjat Pinang sebagai tes regresi.
3. Sambungkan Panggung Tanya ke simulator dan model host 3D, lalu uji ronde normal, kosong, offline, respons AI tidak valid, reset, dan ganti game.
4. Setelah bukti simulator memadai, jalankan UAT login sidecar dan audio LIVE di perangkat operator. Fallback Gemini API resmi masih backlog terpisah di `dev`.
