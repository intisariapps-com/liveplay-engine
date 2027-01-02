# SRS Panggung Tanya 09 · Dashboard operator dan simulator

**Game ID:** `panggung-tanya` · **Kebutuhan:** `P28`, `PT-OPS-01`–`PT-OPS-10` · **Status:** **TARGET**. Belum ada workspace Dashboard khusus game ini.

**Sumber saat ini:** `apps/dashboard/games/panjat-pinang/` menjadi contoh pola, bukan komponen yang boleh ditempeli aturan Panggung Tanya. **Sumber target:** `apps/dashboard/games/panggung-tanya/` dan rute operator khusus game; sumber snapshot di [05](05-sesi-dan-ronde.md), kontrak AI [07](07-kurasi-ai-dan-validasi.md).

## Tampilan operator TARGET

| Panel | Informasi dan kontrol minimum |
| :--- | :--- |
| Sesi | `ready/running/paused/ended`, fase ronde, sisa waktu kumpul, `roundId`, indeks pasangan, **Mulai**, **Jeda/Lanjut**, **Lewati pasangan**, **Akhiri/Reset**. Aksi destruktif memakai dialog konfirmasi bersama. |
| Komentar | Jumlah kandidat, kandidat bersih, alasan penolakan agregat, pilih/tolak manual, waktu jendela, serta opsi atribusi `@username` untuk pertanyaan terpilih. Teks mentah hanya pada panel operator yang berizin dan tidak pada preview publik. |
| AI | Sakelar aktif, *dry-run*, status sidecar/kuota, mode kurasi, persona/pengetahuan yang disetujui, **Kurasi sekarang**, hasil preview 0–3 dan alasan ditolak. Cookie dan rahasia tidak pernah ditampilkan. |
| Audio | Status synth/playback per pasangan, pilihan suara host, level, hasil gagal/timeout, tombol tes suara sintetis yang jelas diberi label tes. |
| Pratinjau | Iframe 9:16 menuju game aktif, status koneksi, kamera, teks/kartu aktual, serta URL **Salin/Buka game** yang memakai `gameId` ini. |

Pengaturan yang aman diubah saat sesi berjalan berlaku pada batas ronde berikutnya jika dapat mengubah moderasi, prompt, suara, atau jumlah pertanyaan. Snapshot ronde yang sedang ditayangkan tidak ditulis ulang diam-diam. Dashboard harus menunjukkan kapan perubahan berlaku. Mutasi `POST /api/*` segera memperbarui state operator induk sehingga panel dan pratinjau sinkron tanpa menunggu polling.

## Simulator dan izin

- Simulator dapat mengirim COMMENT dari akun sintetis, menentukan kondisi sidecar mock sukses/kosong/gagal, dan memicu hasil TTS sintetis untuk pengujian. Nama demo memakai sumber global `GLOBAL_FAKE_VIEWER_NAMES`; tidak meniru akun penonton nyata.
- Tombol simulator menggunakan jalur `GamePlugin.onEvent` yang sama dengan LIVE. Data simulator dan LIVE terpisah menurut `source`; reset simulator tidak mengubah data LIVE.
- Rute mutasi memakai token operator, perlindungan anti-tunnel/loopback yang berlaku, validasi body dan `roundId`/`sessionId`. Hanya GET yang memang publik boleh diakses overlay. Penonton tidak dapat memakai URL game untuk kurasi, memilih pertanyaan, atau mengubah preset.
- Dashboard menolak aksi dari tab lama dengan ID ronde usang; klik ganda tidak menggandakan kurasi, klip, maupun reset. Galat disampaikan jelas tanpa membeberkan cookie atau isi respons AI mentah.

## Kontrak penerimaan

| ID | Skenario yang wajib lulus |
| :--- | :--- |
| `PT-OPS-01` | Workspace Panggung Tanya muncul hanya ketika game ini dipilih, dengan status sesi/siklus yang benar. |
| `PT-OPS-02` | Mulai, jeda, lanjut, skip, reset dan perubahan preset memiliki validasi, izin dan respons langsung pada semua konsumen UI. |
| `PT-OPS-03` | Daftar kandidat/hasil *dry-run* hanya untuk operator; preview publik tidak menampilkan teks mentah atau rahasia. |
| `PT-OPS-04` | Status sidecar membedakan sehat, offline, kuota, timeout, dan proses berjalan; tidak menjanjikan audio saat provider gagal. |
| `PT-OPS-05` | Tombol *dry-run* tidak menayangkan kartu atau audio ke penonton. |
| `PT-OPS-06` | Iframe, **Salin**, dan **Buka game** menuju `/game/panggung-tanya` yang benar. |
| `PT-OPS-07` | Aksi klik ganda/tab lama tidak mengeksekusi ronde atau reset dua kali. |
| `PT-OPS-08` | Simulasi memakai nama global, akun sintetis, dan isolasi sumber; LIVE tetap utuh. |
| `PT-OPS-09` | Pengaturan yang tertunda jelas menyebut mulai ronde mana ia berlaku. |
| `PT-OPS-10` | Tata CSS radio/checkbox tidak melebar; modal, panel dan preview terbaca pada ukuran Dashboard yang didukung. |

**Verifikasi TARGET:** tes komponen/rute operator, tes izin dan stale round, browser 9:16 serta Dashboard, tes anti-stretched input, audit semua tombol, dan simulator end-to-end. UAT operator pada Windows dilakukan terpisah.
