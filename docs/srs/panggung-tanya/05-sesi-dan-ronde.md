# SRS Panggung Tanya 05 · Sesi dan ronde tanya jawab

**Game ID:** `panggung-tanya` · **Kebutuhan:** `P28`, `PT-SES-01`–`PT-SES-08` · **Status:** **TARGET**, belum ada plugin di `games/registry.ts`.

**Sumber saat ini:** `apps/renderer-panggung-tanya/host.ts`, `stage.ts`, `preview.ts` hanya pratinjau visual. **Sumber target:** `games/panggung-tanya/` untuk state server, `packages/client/panggung-tanya.ts` untuk snapshot, dan renderer game di `apps/renderer-panggung-tanya/`. Rincian moderasi ada di [06](06-komentar-dan-moderasi.md), kurasi di [07](07-kurasi-ai-dan-validasi.md), audio di [08](08-antrean-tts-dan-sinkronisasi.md).

## Prinsip waktu dan identitas

- Server adalah otoritas `sessionId`, `roundId`, `seq`, fase, deadline, serta hasil. Renderer dan Dashboard hanya membaca snapshot; jam lokal klien tidak memajukan ronde.
- Satu jendela pengumpulan aktif berdurasi **180 detik waktu sesi berjalan**. Pengumpulan berikutnya dimulai saat jendela sebelumnya ditutup, termasuk ketika batch sebelumnya sedang dikurasi atau ditayangkan; presentasi tidak menghentikan jam pengumpulan. Jeda membekukan deadline; resume melanjutkan sisa waktu. Reset/switch/destroy mengganti generasi dan mengakhiri seluruh pekerjaan lama.
- Satu ronde memuat **0–3 pasangan** pertanyaan dan jawaban yang tervalidasi. Setiap pasangan punya `questionId`, urutan, sumber komentar internal, teks pertanyaan bersih, jawaban, status audio, dan status tampil. ID internal penonton tidak ditampilkan.
- Tidak lebih dari satu pasangan yang ditayangkan dan tidak lebih dari satu batch hasil kurasi yang menunggu. Jika proses tayang lebih lambat daripada jendela berikutnya, calon batch baru tidak membuat antrean tak terbatas: rekam alasan penundaan/penolakan dan mulai jendela baru. Komentar kedaluwarsa tidak diputar belakangan. Snapshot membedakan **status pengumpulan** dan **fase presentasi** sehingga dua alur yang berjalan bersamaan tidak saling menimpa.

## Mesin state TARGET

| Fase | Pemicu masuk | Yang terlihat / tindakan server | Transisi |
| :--- | :--- | :--- | :--- |
| `ready` | Plugin dibuat atau reset | Kelas hidup secara visual; belum mengumpulkan komentar. | Operator mulai → `collecting`. |
| `collecting` | Mulai/resume jendela | Host `idle`/`listen` bila tidak sedang tayang; buffer komentar valid 180 detik, tetap berjalan di latar selama presentasi. | Deadline atau perintah kurasi operator → `curating` untuk batch tertutup; jendela berikutnya segera dimulai. |
| `curating` | Jendela ditutup | Bekukan kandidat ronde, kirim maksimal satu permintaan kurasi; perlihatkan status tanpa teks AI mentah. | 1–3 hasil lolos → `preparing`; nol/timeout/gagal → `interlude`. |
| `preparing` | Hasil diterima | Siapkan pasangan klip TTS secara serial atau bertahap dengan batas waktu; klip milik ronde saat ini saja. | Pasangan pertama siap → `presenting`; seluruhnya gagal → `interlude`. |
| `presenting` | Pertanyaan siap | Kartu pertanyaan → audio pertanyaan → jeda singkat → kartu jawaban/audio jawaban → pasangan berikutnya. | Semua selesai/skip → `interlude`. |
| `interlude` | Ronde kosong atau selesai | Host tetap bergerak, kamera/ambient berputar, tampil pesan aman tanpa mengarang pertanyaan penonton. | Setelah jeda singkat yang dapat dikonfigurasi → tampilan menunggu; pengumpulan latar tetap berjalan. |
| `paused` | Operator jeda dari fase berjalan | Simpan fase asal dan waktu tersisa; hentikan/mute pemutaran sesuai [08](08-antrean-tts-dan-sinkronisasi.md). | Lanjut → fase asal; reset → `ready`. |
| `ended` | Tutup sesi/ganti game | Batalkan timer, AI, TTS, dan kartu; tidak ada event baru yang diproses. | Sesi baru → `ready` dengan ID baru. |

`ready`, `running`, `paused`, dan `destroyed` mengikuti `SessionSnapshot.status` SDK. `ended` pada tabel adalah fase tampilan saat sesi dihentikan, bukan nilai status SDK baru. Snapshot juga menyimpan status pengumpulan dan fase presentasi. Bila audio sedang berjalan saat jeda, posisi lanjut atau pemutaran ulang klip ditetapkan oleh [08](08-antrean-tts-dan-sinkronisasi.md), bukan oleh jam renderer.

## Kontrak penerimaan

| ID | Kondisi yang wajib lulus |
| :--- | :--- |
| `PT-SES-01` | `gameId` terdaftar dengan preset tervalidasi dan halaman `/game/panggung-tanya`; game lain tetap memakai rute dan presetnya sendiri. |
| `PT-SES-02` | Jendela 180 detik mengikuti waktu server dan terus bergulir selama presentasi; membeku saat pause, serta tidak menggandakan kurasi setelah resume/reconnect. |
| `PT-SES-03` | Snapshot membawa `sessionId`, `roundId`, `seq`, status/fase, deadline atau sisa waktu, indeks pasangan, dan status sidecar/audio yang dapat ditampilkan tanpa data pribadi. |
| `PT-SES-04` | Tidak ada lompatan `collecting → presenting` tanpa hasil valid dan audio siap; maksimal tiga pasangan setiap ronde. |
| `PT-SES-05` | Nol kandidat, seluruh hasil ditolak, AI offline, dan TTS gagal masuk jeda aktif; game tidak macet atau memutar konten lama. |
| `PT-SES-06` | Reset, ganti game, atau tutup LIVE membatalkan pekerjaan generasi lama; hasil yang datang terlambat tidak menimpa snapshot baru. |
| `PT-SES-07` | Kurasi dan tayang tidak membentuk antrean tanpa batas; penolakan karena ronde sibuk tercatat sebagai alasan operator, bukan sebagai pertanyaan fiktif. |
| `PT-SES-08` | Simulasi dan TikFinity memasok event melalui `GamePlugin.onEvent` yang sama, tetapi sesi dan data sumber tidak bercampur. |

**Verifikasi TARGET:** tes mesin state dengan jam sintetis untuk awal, jeda, resume, timeout, reset, duplikat, sidecar/TTS gagal dan reconnect; tes registry, build dan browser `/game/panggung-tanya`. Bukti akan dicatat di `docs/STATUS.md`. Pratinjau visual sekarang belum memenuhi kontrak ini.
