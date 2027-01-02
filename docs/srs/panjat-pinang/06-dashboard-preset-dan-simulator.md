# Panjat Pinang 06 — Kontrol Dashboard, Preset Live & Simulator

> **Sumber Kode:** `apps/dashboard/games/panjat-pinang/workspace.tsx`, `games/panjat-pinang/preset.ts`, `games/panjat-pinang/gifts.ts`
> **ID Spesifikasi:** `TLG-002`, `PP-DASHBOARD-CONTROLS`, `PP-LIVE-RULES`

## 1. Panel Interaksi Simulator

- Panel menerima nama penonton dan satu perintah teks. `PINANG`, `NAIK`, `LICIN`, dan `KAPUR` dikirim sebagai komentar sintetis; gift dapat dipilih lewat urutan `#1–#6`, alias atau nama yang dikenali katalog Panjat Pinang. Semua aksi masuk melalui jalur simulator dan parser runtime yang sama.
- Tombol cepat komentar: **PINANG**, **HADIR**, **NAIK**, **LICIN**, **KAPUR**. Tombol sosial: **Like +1**, **Like +100**, **Follow**, **Share**, dan **Gabung**. Setiap tombol membuat event sintetis satu kali; efek akhirnya mengikuti aturan game pada SRS 02/03.
- Kontrol simulasi penonton: **Auto-ganti penonton** mengubah rotasi identitas sintetis setelah aksi; **Acak nama** memilih penonton lain. Aksi dinonaktifkan bila sesi bukan `running`, game server tidak cocok, atau input nama/perintah tidak tersedia.
- `GiftSequencePanel` memakai `panjatGiftSequenceCatalog()` sebagai sumber nama, key, tier, koin, key simulator, dan deskripsi efek. Panel mendukung kirim gift terpilih/berurutan, menandai gift yang sudah dicoba, serta reset penanda lokal. Reset penanda tidak menghapus state game atau data SQLite.
- Footer simulator menampilkan Hype/Wave jika aktif, energi dan ambang berikutnya, progres Like, tinggi/oli/run state, pemanjat dan ukuran antrean, serta skor Sultan teratas.

## 2. Aturan Gameplay Tanpa Reset

Form **Aturan Gameplay (tanpa reset)** mengirim `PanjatLiveRules` lewat `applyLive()` dan divalidasi oleh `isPanjatLiveRules()`. Nilai aktual Dashboard:

| Kontrol | Nilai/default | Batas dan dampak |
| :--- | :--- | :--- |
| Poin Gift | Aktif | Dropdown tampil aktif; panel mengirim `giftPoints: true`. |
| Auto-Cam | Aktif | Toggle state `autoCam`; kamera mengikuti tombol manual bila dimatikan. |
| Batas waktu giliran | `60` detik | Input `30–120`; state timer warning/sudden-death tetap memakai ambang konfigurasi game. |
| Tingkat licin oli | `1.0×` | Pilihan `0.7×`, `1.0×`, `1.4×`. |
| Perisai VIP awal | `4` detik | Input `0–10`; memengaruhi perlindungan awal pemanjat VIP. |
| Gelembung komentar VIP | Aktif | Toggle tampilan gelembung komentar VIP. |
| Gaya papan menu gift | `book-17an` | `book-17an`, `ticker-compact`, `minimal-fyp`. |
| Batas Hype overflow | `cap-1-wave` | `cap-1-wave`, `no-overflow`, `unlimited`. Berlaku pada Tangki Hype Panjat Pinang. |
| Durasi sesi | `60` menit | `4`, `30`, `60`, atau `120`; pilihan `120` memakai Wave Loop karena ambang konfigurasi `>= 90` menit. |
| Demo otomatis | Mati | Mengaktifkan pemanjat demo saat antrean kosong. |
| ⬆️ Naik per `NAIK` (`chatUpHeightM`) | `0.65` m | Input `0.10–3.00` (step `0.05`); tinggi dorongan komentar `NAIK` tanpa reset sesi. |
| 🛢️ Turun per `LICIN` (`chatDownHeightM`) | `0.45` m | Input `0.05–2.50` (step `0.05`); tinggi melorot komentar `LICIN` tanpa reset sesi. |
| 💧 Tambah Oli `LICIN` (`chatDownOilPct`) | `5` % | Input `0–20` (step `1`); persen tambahan oli komentar `LICIN`. |
| ❤️ Batch Tap Like (`likeBatchSize`) | `5` tap | Input `1–25` (step `1`); jumlah tap untuk 1× dorongan (`1` = tiap 1 tap langsung mendorong). |
| 🤝 Naik Tap Penonton (`likeSupporterBoostM`) | `0.08` m | Input `0.02–1.50` (step `0.02`); daya dorong per batch tap penonton lain. |
| 💪 Naik Tap Pemilik Avatar (`likeSelfBoostM`) | `0.15` m | Input `0.02–2.00` (step `0.02`); daya dorong *Self-Tap Boost* pemilik avatar aktif. |

Tersedia pula **3 tombol Preset Cepat** (**⚖️ Standar**, **🚀 Cepat Naik**, **🔥 Ekstrem Oli**) yang langsung menerapkan ke-6 parameter tuning tersebut via `POST /api/live` tanpa mereset sesi.

Perubahan memakai aturan langsung saat sesi berjalan dan tidak mereset sesi. Server menolak update bila game aktif tidak cocok atau input tidak lolos validasi. Persistensi preset dan kontrak endpoint mengikuti SRS master; klaim ini tidak menyatakan UAT LIVE.

Tombol **Reset Kuota Sesi Penonton** mengirim `POST /api/viewer/quota/reset`. Efek dan cakupan sumber mengikuti SRS SQLite; tombol hanya tersedia ketika Dashboard tidak sedang mismatch atau unavailable.

## 3. Kontrol Dialog dan Audio

- Panel S.A.N.J.U.N.G. mengelola bank dialog game melalui komponen Dashboard khusus. Kategori, placeholder, impor/ekspor, izin kata terlarang, serta SQLite mengikuti [SRS dialog Panjat Pinang](05-dialog-mc-sanjung-dan-audio-tts.md).
- Tab suara mengatur TTS, provider/voice, gaya MC, volume SFX, mode dan volume ambience. Tombol uji SFX mencakup **Jatuh + Ketawa**, **Sorak Juara**, **Angin Topan**, **Petir**, **Cabai**, dan **Corgi**. Uji tombol hanya memutar preview lokal dan tidak mengirim event game.
- Pengaturan audio dan dialog mengikuti skema `PanjatPreset`/`PanjatLiveRules`; nilai angka dan enum divalidasi di `games/panjat-pinang/preset.ts`.

## Kriteria penerimaan

1. Tombol simulator menghasilkan event sintetis yang sesuai label dan semua perintah komentar tetap melewati parser game.
2. Gift simulator memakai metadata katalog Panjat Pinang; tombol uji/penanda lokal tidak mengubah kuota atau data penonton.
3. Setiap kontrol Gameplay mengirim field yang benar, nilai berada dalam rentang enum/angka, dan update tidak mereset sesi.
4. Status server/game yang tidak tersedia menonaktifkan aksi simulasi dan mencegah perubahan preset.
5. Kontrol audio mengubah pengaturan yang dipilih; tombol preview SFX tidak mengirim event ke server.

**Tes terkait:** `tests/panjat-e2e.test.ts`, `tests/dashboard-multigame.test.ts`, `tests/panjat-audio-tts.test.ts`, `tests/panjat-renderer.test.ts`, `tests/panjat-standard-sync.test.ts`.

**Batas bukti:** Tes otomatis memverifikasi simulator/browser lokal dan kontrak Dashboard. Penggunaan TikFinity LIVE, mutu audio yang diterima penonton, dan kecocokan perangkat pemilik tetap memerlukan UAT.

## Panel Sesi Istirahat

Panel pada tab Gameplay menyimpan sessionBreak melalui POST /api/live dan pembaruan operator yang sama. Interval menerima 1–10 peserta, target awal minimal 1.000, dan kenaikan minimal 1. Pilihan mode tap atau bacakan komentar serta timeout dan target komentar divalidasi saat disimpan. Preset lama menggunakan istirahat nonaktif. Mode dan nilai yang disimpan berlaku pada batas fase berikutnya, sedangkan istirahat aktif memakai konfigurasi ketika dimulai.

Panel utama dan Gameplay menampilkan fase, nomor istirahat, progres dan waktu. Tombol Lanjut antrean, Perpanjang 15 detik dan Bacakan memakai POST /api/host dengan sessionId, requestId serta ID istirahat aktif. Aksi pp-resume-ID, pp-extend-ID dan pp-read-ID-COMMENT_ID melewati otorisasi operator dan validasi sesi yang sudah ada. Daftar kandidat komentar menyimpan maksimal 20 komentar baru yang lolos filter. Satu komentar hanya dipilih sekali pada istirahat yang sama. Saat jeda atau sesi ditutup, tombol aksi tidak aktif.

Uji browser alur lengkap dijalankan melalui `node scripts/test-panjat-session.mjs`, setelah build.
