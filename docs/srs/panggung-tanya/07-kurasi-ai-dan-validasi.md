# SRS Panggung Tanya 07 · Kurasi AI dan validasi jawaban

**Game ID:** `panggung-tanya` · **Kebutuhan:** `P28`, `PT-AI-01`–`PT-AI-06`, `PT-CUR-01`–`PT-CUR-09` · **Status:** **TARGET** untuk game ini. Sidecar/orkestrator yang ada baru melayani Panjat Pinang. Lihat [03 · batas integrasi dari dev](03-integrasi-kurasi-ai-dari-dev.md).

**Sumber saat ini:** `apps/server/mc-qa-core.ts`, `mc-qa-orchestrator.ts`, `mc-qa-routes.ts`, `services/gemini-sidecar/`. **Sumber target:** adaptor game dan rute operator Panggung Tanya yang memakai inti generik tanpa mengubah persona, preset, atau fase Panjat Pinang.

## Siklus dan kontrak keluaran

1. Saat jendela komentar 180 detik dibekukan, server memilih kandidat lolos moderasi dan membuat **satu** permintaan kurasi untuk `sessionId`/`roundId`/generasi itu. Mode awal AI **OFF** dan *dry-run* **ON** sampai operator mengaktifkannya; nilai ini harus dinyatakan jelas di Dashboard.
2. Prompt menaruh persona Bu Guru Nara dan sumber pengetahuan yang disetujui pada bagian terpisah dari teks komentar tak tepercaya. Komentar tidak boleh mengubah instruksi sistem. Gunakan sidecar loopback yang tersedia; cookie/API key tetap di fasilitas operator lokal, tidak di preset, snapshot, log, atau frontend.
3. AI mengembalikan daftar **0–3** pilihan dengan ID kandidat asli, pertanyaan yang ditulis ulang tanpa mengubah maksud, jawaban ringkas, tingkat keyakinan, dan alasan tolak internal. AI boleh memilih nol. Urutan hasil menjadi urutan tayang, tanpa menggandakan akun/komentar.
4. Backend memvalidasi bentuk JSON, ID yang benar-benar ada pada batch, keunikan, jumlah, panjang, keyakinan minimum, sanitasi HTML/URL, kesesuaian pertanyaan, larangan topik, dan teks aman FYP. Jawaban tidak boleh mengeklaim fakta luar sumber yang disetujui sebagai pasti; bila tidak cukup informasi, pilih jawaban aman yang jujur atau tolak pertanyaan.
5. Hasil valid baru boleh masuk antrean TTS. *Dry-run* menyimpan ringkasan hanya untuk operator dan **tidak** tampil pada overlay atau menyintesis audio. Pilihan manual operator juga melewati guard keluaran.

## Kegagalan dan kuota

- Timeout, HTTP/JSON salah, confidence rendah, semua kandidat ditolak, atau sidecar offline menghasilkan ronde kosong/jeda aktif. Kamera dan pengumpulan berikutnya tetap berjalan. Jangan meneruskan respons mentah AI ke penonton.
- Gunakan batas panggilan per jam, satu permintaan aktif, circuit breaker, timeout, dan pembatalan pada reset/switch/stop. Hasil terlambat dengan generasi/round berbeda dibuang walau permintaan jaringan tidak berhasil dihentikan.
- Mode pengisi saat sepi, jika diaktifkan nanti, menggunakan kategori dialog aman yang terpisah dan menyebut dirinya sebagai topik/narasi host; tidak disajikan sebagai komentar penonton. Bank dialog rutin mengikuti S28.
- Fallback penyedia AI resmi dapat ditambahkan melalui kontrak provider tersendiri; tidak boleh menyalin cookie sidecar ke cloud. Jika jalur AI yang dipilih tidak tersedia pada perangkat operator, LIVE Q&A tidak dinyatakan siap.

## Kontrak penerimaan

| ID | Skenario yang wajib lulus |
| :--- | :--- |
| `PT-CUR-01` | Satu siklus menghasilkan 0–3 ID kandidat asli yang unik dan urutan stabil. |
| `PT-CUR-02` | Prompt injection, ID rekaan, teks tidak aman, format salah, dan duplikasi ditolak backend. |
| `PT-CUR-03` | Pertanyaan yang ditulis ulang menjaga maksud; jawaban tidak melampaui sumber pengetahuan yang disetujui. |
| `PT-CUR-04` | *Dry-run* tidak mengeluarkan audio/kartu publik; aktivasi nyata membutuhkan kontrol operator. |
| `PT-CUR-05` | Timeout/offline/kuota/circuit breaker memberi status operator dan jeda aktif tanpa membekukan scene. |
| `PT-CUR-06` | Reset/ganti game di tengah fetch atau sintesis membuang seluruh hasil lama. |
| `PT-CUR-07` | Cookie, token, dan prompt privat tidak muncul di snapshot, UI penonton, atau log evaluasi. |
| `PT-CUR-08` | Perubahan adaptor tidak mengubah hasil tes Panjat Pinang; konfigurasi/kunci SQLite dipisahkan per game. |
| `PT-CUR-09` | Skenario nol kandidat dan nol pilihan AI berakhir dengan status jujur, bukan Q&A fiktif. |

**Verifikasi TARGET:** mock sidecar sukses, nol pilihan, salah JSON, injection, confidence rendah, timeout, pembatalan, kuota; browser memastikan hanya hasil guard tampil. UAT provider nyata dan latensi dicatat terpisah di `docs/STATUS.md`.
