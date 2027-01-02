# SRS Panggung Tanya 08 · Antrean TTS, subtitle, dan animasi bicara

**Game ID:** `panggung-tanya` · **Kebutuhan:** `P28`, `PT-AUD-01`–`PT-AUD-10` · **Status:** **TARGET**. Host prosedural sudah menerima `speechLevel`, tetapi pratinjau memakai amplitudo sintetis; belum ada audio game ini.

**Sumber saat ini:** `apps/renderer-panggung-tanya/host.ts`, `preview.ts`, kontrak `TtsClip` di `apps/server/tts.ts`, contoh `apps/server/tts-panjat.ts`. **Sumber target:** `apps/server/tts-panggung-tanya.ts`, antrean state game, serta pemutar dan HUD di `apps/renderer-panggung-tanya/`. [SRS 05](05-sesi-dan-ronde.md) menetapkan ronde; [SRS 07](07-kurasi-ai-dan-validasi.md) menetapkan teks yang boleh disuarakan.

## Unit tayang dan urutan

Setiap pasangan memiliki urutan `question → answer`. Untuk setiap bagian, backend menyiapkan `clipId`, `utteranceId`, `sessionId`, `roundId`, `questionId`, jenis bagian, teks yang telah dijaga, dan URL audio yang terikat sesi. Hanya satu klip boleh berstatus `playing`. Kartu pertanyaan tampil sebelum/during audio pertanyaan; kartu jawaban tampil saat jawaban. Subtitle mengikuti teks klip aktif, bukan respons AI mentah.

| Langkah | Audio dan pose | Transisi |
| :--- | :--- | :--- |
| Kartu pertanyaan masuk | Host `listen`; tidak ada gerak mulut. | Klip pertanyaan siap dan pemutar mengakui mulai. |
| Pertanyaan dibaca | Host `speak`, mulut mengikuti amplitudo klip aktif. | Laporan selesai atau timeout/gagal. |
| Jeda berpikir singkat | Host `think`, mulut tertutup. | Klip jawaban siap. |
| Jawaban dibaca | Host `speak`, kartu dan subtitle jawaban aktif. | Selesai/gagal/skip → pasangan berikutnya atau jeda. |
| Ronde selesai | Host `idle`/`celebrate` sesuai isi aman; audio berhenti. | Jendela berikutnya. |

Tidak ada TTS rutin yang disimpan sebagai array kalimat keras di renderer/play; kategori dan seed dialog berasal dari SQLite khusus game sesuai S28. Target minimum **40 kalimat unik aktif** dan LRU sekurangnya **10 ID** untuk sapaan, status, transisi, dan pengisi saat sepi. Jawaban AI dinamis diberi identitas klip/ronde dan tidak dihitung sebagai pemenuhan bank 40 kalimat.

## Playback, jeda, dan kegagalan

- Klip mulai setelah audio benar-benar siap dan pemutar melaporkan `playback_started`; tidak hanya karena snapshot menyebut `speak`. Amplitudo `0..1` berasal dari audio/analisis pemutar. Saat klip berhenti, ditolak browser, di-skip, dijeda, atau sesi berubah, amplitudo menjadi nol dan mulut kembali netral.
- Pause menghentikan audio dan timer. Resume melanjutkan klip yang sama bila pemutar mendukung posisi valid; jika tidak, ulang dari awal klip dengan `utteranceId` yang sama, tanpa melompat ke jawaban atau memainkan dua audio. Kebijakan yang dipakai harus terlihat dalam tes browser.
- Gagal sintesis pertanyaan: pasangan tidak ditayangkan sebagai Q&A lengkap. Gagal sintesis jawaban: jangan membaca pertanyaan saja lalu diam; lewati pasangan atau tampilkan pesan aman yang berasal dari bank dialog, dan catat alasan. Gagal playback/timeout: hentikan klip, beri status operator, lanjut terkontrol ke pasangan berikutnya; jangan menahan ronde selamanya.
- Tetapkan satu `displayId` sebagai pemegang audio aktif untuk sesi. Acknowledge `playback_started`/`finished`/`failed` hanya diterima untuk klip, sesi, dan display pemegang itu. Event duplikat atau dari overlay lama tidak memajukan antrean dua kali. Reconnect/ambil alih display membaca klip aktif dan posisi/logika pemulihan dari snapshot server tanpa memulai dua pemutar.
- Audio Q&A punya prioritas atas dialog pengisi. Tidak boleh dipotong oleh ucapan rutin; aksi operator skip/stop dapat memotongnya. Semua resource audio/URL dilepas saat reset, switch dan destroy.

## Kontrak penerimaan

| ID | Skenario yang wajib lulus |
| :--- | :--- |
| `PT-AUD-01` | Pertanyaan 1 → jawaban 1 → pertanyaan 2 → jawaban 2 → pasangan 3 berjalan serial tanpa overlap. |
| `PT-AUD-02` | Kartu, subtitle, teks TTS, dan identitas pasangan berasal dari hasil guard yang sama. |
| `PT-AUD-03` | Mulut bergerak hanya selama playback nyata; `speechLevel=0` menutup rongga mulut. |
| `PT-AUD-04` | Pause/resume, skip, reset, dan switch menghentikan klip tepat sekali tanpa memutar klip sesi lama. |
| `PT-AUD-05` | Kegagalan sintesis pertanyaan/jawaban dan penolakan playback tidak mengunci ronde. |
| `PT-AUD-06` | Acknowledge duplikat/terlambat dari display lama tidak menggeser indeks dua kali. |
| `PT-AUD-07` | Bank rutin SQLite memiliki ≥40 kalimat aktif, LRU ≥10, dan tes variasi S28 lulus. |
| `PT-AUD-08` | Teks yang sangat panjang dipotong menjadi subtitle aman tanpa menutup wajah atau papan pada 9:16. |
| `PT-AUD-09` | Klip yang sudah kedaluwarsa tidak bisa diambil melalui URL audio setelah sesi berganti. |
| `PT-AUD-10` | Simulator mencatat bukti `playback_started` dan `playback_finished`/`failed`; UAT perangkat memeriksa audio yang benar-benar terdengar. |

**Verifikasi TARGET:** unit queue dan fake TTS, tes browser pemutaran/penolakan/jeda/reconnect pada viewport 9:16, rekaman audio evaluasi, kemudian UAT perangkat operator. Tangkapan visual tanpa suara tidak membuktikan audio.
