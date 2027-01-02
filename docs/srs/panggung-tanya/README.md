# SRS khusus game `panggung-tanya`

**Identitas:** `gameId=panggung-tanya` · **PRD:** [`P28`](../../PRD.md#p28--usulan-game-panggung-tanya) · **Versi plugin:** belum ada, belum terdaftar di `games/registry.ts` · **Kontrak engine:** LivePlay `v0.9.0-beta.7.43` pada branch ini · **Indeks master:** [SRS](../../SRS.md).

Game ini masih tahap pengembangan. Host Bu Guru Nara dan kelas Nusantara tersedia sebagai pratinjau 3D mandiri; belum ada plugin game, Q&A runtime, audio TTS, Dashboard khusus, atau `/game/panggung-tanya`. Bagian bertanda **TARGET** adalah kontrak yang belum diimplementasikan, bukan klaim fitur aktif. `P19` tetap milik VIP Warung Bakso.

## Peta sumber kode dan tanggung jawab

| Lapisan | Sumber aktual | Sumber TARGET dan bagian SRS |
| :--- | :--- | :--- |
| Logika game/registry | `games/registry.ts` belum memuat game ini. | `games/panggung-tanya/` untuk preset, state ronde, intake, dialog; registry untuk plugin. [05](05-sesi-dan-ronde.md), [06](06-komentar-dan-moderasi.md), [08](08-antrean-tts-dan-sinkronisasi.md). |
| Renderer dan host | `apps/renderer-panggung-tanya/{host,materials,stage,preview}.ts`, `preview.css` adalah pratinjau; `scripts/{build,serve}-panggung-preview.mjs` untuk build/serve lokal. | `index.ts`, HUD, playback, CSS game. [02](02-karakter-anime-wanita-3d.md), [04](04-latar-studio-3d.md), [08](08-antrean-tts-dan-sinkronisasi.md). |
| Dashboard | Belum ada workspace khusus. | `apps/dashboard/games/panggung-tanya/` untuk sesi, moderasi, AI, audio dan pratinjau. [09](09-dashboard-dan-simulator.md). |
| Server, AI, data | `apps/server/mc-qa-{core,orchestrator,routes}.ts` dan `services/gemini-sidecar/` tersedia untuk Panjat Pinang. | Adaptor/rute Panggung Tanya, TTS khusus game dan penyimpanan game terisolasi. [03](03-integrasi-kurasi-ai-dari-dev.md), [07](07-kurasi-ai-dan-validasi.md), [10](10-data-api-dan-isolasi.md). |
| Kontrak bersama | `packages/game-sdk/anti-static.ts` dipakai kamera pratinjau; `packages/game-sdk/index.ts` memuat `GamePlugin`/`SessionSnapshot`. | `packages/client/panggung-tanya.ts`, snapshot/rute/build/packaging. [05](05-sesi-dan-ronde.md), [10](10-data-api-dan-isolasi.md), [11](11-penerimaan-dan-peluncuran.md). |

## Indeks domain

| # | Domain dan kebutuhan | Status | Spesifikasi |
| :---: | :--- | :--- | :--- |
| 01 | Konsep, alur tiga menit, `P28` | Rancangan | [Konsep host dan alur](01-konsep-host-dan-alur.md) |
| 02 | Bu Guru Nara, `PT-CHAR-*`, `PT-GURU-NUSANTARA` | Prototipe prosedural; VRM opsional | [Karakter 3D](02-karakter-anime-wanita-3d.md) |
| 03 | Batas reuse sidecar dari dev, `PT-AI-*` | Referensi kode Panjat, adaptor TARGET | [Integrasi AI dari dev](03-integrasi-kurasi-ai-dari-dev.md) |
| 04 | Kelas, kamera, HUD pratinjau, `PT-VIS-*` | Pratinjau aktif; game HUD TARGET | [Latar studio 3D](04-latar-studio-3d.md) |
| 05 | State sesi, ronde dan snapshot, `PT-SES-*` | TARGET | [Sesi dan ronde](05-sesi-dan-ronde.md) |
| 06 | Intake dan moderasi komentar, `PT-MOD-*` | TARGET | [Komentar dan moderasi](06-komentar-dan-moderasi.md) |
| 07 | Kurasi dan response guard, `PT-CUR-*` | TARGET | [Kurasi AI dan validasi](07-kurasi-ai-dan-validasi.md) |
| 08 | Antrean audio dan animasi, `PT-AUD-*` | TARGET | [Antrean TTS dan sinkronisasi](08-antrean-tts-dan-sinkronisasi.md) |
| 09 | Panel operator dan simulator, `PT-OPS-*` | TARGET | [Dashboard dan simulator](09-dashboard-dan-simulator.md) |
| 10 | Registry, API, SQLite, username, reconnect, `PT-DATA-*` | TARGET | [Data, API dan isolasi](10-data-api-dan-isolasi.md) |
| 11 | Simulator, LIVE, distribusi, `PT-REL-*` | TARGET | [Penerimaan dan peluncuran](11-penerimaan-dan-peluncuran.md) |

## Spesifikasi mandiri dan lintas game

- [SRS 07 · Kurasi AI](07-kurasi-ai-dan-validasi.md) merinci aturan yang tidak ditentukan oleh dokumen referensi sidecar [03](03-integrasi-kurasi-ai-dari-dev.md).
- [SRS 08 · Audio](08-antrean-tts-dan-sinkronisasi.md) mengikat klip, subtitle, kartu, dan pose host pada sesi/ronde yang sama.
- [SRS 11 · Gerbang](11-penerimaan-dan-peluncuran.md) membedakan simulator, UAT LIVE, dan distribusi. Standar seluruh game: [SRS 10 anti-static](../10-standar-game-baru-anti-static.md), [struktur SRS](../11-standar-struktur-srs-per-game.md).

## Peta verifikasi

| Domain | Bukti saat ini | Bukti TARGET |
| :--- | :--- | :--- |
| Host dan kelas | `tests/tanya-host.test.ts`, `tests/panggung-stage.test.ts`, build preview dan render Chromium; hasil di [STATUS](../../STATUS.md). | Uji pose dengan TTS aktual dan viewport/performa perangkat. |
| Plugin/sesi/moderasi | Belum ada. | Unit dengan jam/event sintetis, tes registry dan browser game aktif. |
| AI/TTS/Dashboard/data | Hanya komponen Panjat Pinang sebagai referensi. | Mock sidecar/TTS, tes izin, SQLite, playback, reconnect, Dashboard dan packaging. |
| Peluncuran | Belum ada. | `pnpm check`, build, suite penuh, audit S28 semua game, rekaman eval dan UAT LIVE operator sesuai [11](11-penerimaan-dan-peluncuran.md). |

Backlog implementasi ada di [TODO](../../TODO.md); STATUS hanya memuat hasil yang benar-benar teruji. Rujukan file di kolom TARGET adalah lokasi yang akan dibuat, bukan berkas yang telah tersedia.
