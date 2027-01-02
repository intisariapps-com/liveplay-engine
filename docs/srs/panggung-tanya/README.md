# SRS khusus game `panggung-tanya`

Game Panggung Tanya masih tahap pengembangan. Modul host prosedural dan pratinjau latar studio 3D sudah ada, tetapi `gameId` belum terdaftar dan belum ada game yang dapat dimainkan. Perubahan pada game ini dicatat di folder ini sebelum atau bersama implementasi.

| Dokumen | Isi | Status |
| :--- | :--- | :--- |
| [01 · Konsep host dan alur](01-konsep-host-dan-alur.md) | Ronde komentar tiga menit, kurasi, TTS, animasi, dan tahapan implementasi | Rancangan; modul host awal teruji |
| [02 · Karakter anime wanita 3D](02-karakter-anime-wanita-3d.md) | Pilihan aset, sumber/lisensi, identitas Kak Nara, rig, ekspresi, alur Blender → VRM → Three.js, dan kriteria lulus | Rancangan; aset belum diimpor |
| [03 · Integrasi kurasi AI dari dev](03-integrasi-kurasi-ai-dari-dev.md) | Status Blueprint Gemini WebAPI yang sudah ditarik dari `dev`, batas kode Panjat Pinang, dan kontrak adaptor Q&A game mandiri | Sidecar tersedia; adaptor game belum ada |
| [04 · Latar studio 3D awal](04-latar-studio-3d.md) | Arena 3D, kamera, cahaya, pratinjau lokal 9:16, batas game aktif | Modul dan pratinjau tersedia |

## Peta sumber kode dan verifikasi aktual

- **Game plugin/registry:** `panggung-tanya` belum terdaftar; belum ada `games/panggung-tanya/`.
- **Renderer:** `apps/renderer-panggung-tanya/host.ts` (host prosedural sementara), `stage.ts` (latar 3D), `preview.ts` dan `preview.css` (pratinjau mandiri). Kontrak: SRS 02 dan 04.
- **Dashboard/server:** belum ada rute atau workspace game khusus. Modul Gemini Sidecar dan orkestrator dari `dev` tersedia tetapi masih khusus Panjat Pinang; kontrak adapter: SRS 03.
- **Kontrak bersama:** `packages/game-sdk/anti-static.ts` dipakai oleh kamera pratinjau. Penerapan penuh S28 menunggu registrasi game.
- **Verifikasi:** `tests/tanya-host.test.ts`, `tests/panggung-stage.test.ts`, build preview dan Chromium 540×960. Bukti terbaru dicatat di [STATUS](../../STATUS.md).

Rujukan lintas game: [SRS 10 · Standar game baru anti-static](../10-standar-game-baru-anti-static.md) dan [indeks master SRS](../../SRS.md).
