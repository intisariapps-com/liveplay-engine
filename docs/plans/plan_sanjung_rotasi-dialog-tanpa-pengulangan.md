# Plan: Rotasi Dialog S.A.N.J.U.N.G. Tanpa Pengulangan

**Game:** Warung Bakso (`warung-bakso`)
**Branch kerja:** `dev`
**Status:** Implementasi dan tes otomatis selesai; UAT simulator pemilik masih diperlukan.
**SRS:** [Bagian 1.3 — Rotasi Dialog Tanpa Pengulangan per Sesi](../srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md#13-rotasi-dialog-tanpa-pengulangan-per-sesi-wb-sanjung-session-rotation)

## Tujuan

Setiap teks yang dipilih dari bank dialog atau kombinasi fragmen S.A.N.J.U.N.G. hanya boleh dipakai satu kali dalam satu sesi Warung Bakso. Rotasi memakai kandidat lain yang eligible; saat semuanya habis, sistem melewati ucapan daripada mengulang. ID sesi baru memulai putaran baru.

## Keputusan perilaku

1. Simpan fingerprint template ucapan Koki dan fingerprint teks hasil render. Normalisasi Unicode, kapitalisasi, dan spasi agar duplikat beda ID tetap terdeteksi. Balasan duet dilacak sebagai teks tersendiri dan dihilangkan bila akan mengulang.
2. Terapkan ledger lintas kategori. Kalimat yang pernah dipakai untuk JOIN tidak boleh keluar lagi melalui kategori lain bila teks/template-nya sama.
3. Pertahankan filter kategori, sub-intent, `roomBand`, `ctaIntent`, tone, panjang, dan FYP-Safe. Tone aktif menjadi prioritas selama masih ada kandidat yang belum dipakai; setelah habis, rotasi melebar ke tone lain yang masih memenuhi filter.
4. Reservasi kandidat tidak menghabiskan teks sebelum Director menerima ucapan; `say()` commit tepat sebelum menyimpan notice dialog. API `next()` tetap commit langsung bagi pemanggil yang memang mengambil hasil untuk dipakai.
5. Tidak ada fallback pengulangan saat pool habis. Pemicu tanpa kandidat menghasilkan `null`/melewati ucapan.
6. Ledger tidak disimpan ke SQLite. Reset saat `setSessionId()` menerima ID baru; V5 OFF/ON di sesi yang sama tidak membuka ulang kalimat.
7. `cooldown_sec` tetap ada di DB untuk kompatibilitas, tetapi tidak mengizinkan reuse dalam satu sesi karena aturan sesi lebih ketat.

## Berkas dan pekerjaan

| Tahap | Berkas | Hasil | Syarat lulus |
|---|---|---|---|
| 1 — Tes gagal dulu | `tests/dialogue-engine.test.ts`, `tests/dialogue-100.test.ts`, `tests/sanjung-v5.test.ts` | Fixture kecil menguji kandidat habis, duplicate text lintas ID/kategori, 100 kandidat, dan reset sesi; jalankan sebelum implementasi untuk membuktikan kegagalan lama. | Tes baru gagal karena engine mengulang atau tidak mereset pada ID sesi baru. |
| 2 — Selektor tanpa pengembalian | `games/warung-bakso/dialogue-engine.ts` | Fingerprint template/hasil render, kandidat terpakai dikeluarkan, reserve/commit, dan hasil `null` bila tak ada kandidat unik. | 100 kandidat fixture menghasilkan 100 teks berbeda; kandidat ke-101 `null`; kandidat reservasi yang belum di-commit masih dapat dipilih. |
| 3 — Siklus sesi | `games/warung-bakso/play.ts` | Reset ledger pada perubahan ID sesi; hilangkan reset akibat V5 OFF agar sesi yang sama tetap menjaga riwayat. | Tes game membuktikan teks tidak kembali di sesi sama, lalu boleh dipilih lagi setelah ID sesi berubah. |
| 4 — SRS/PRD dan peta modul | `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md`, `08-tap-layar-like-tts.md`, `28-follow-gated-order-dan-prioritas.md`, `README.md`, `docs/SRS.md`, `docs/PRD.md` | Catat aturan rotasi aktual, cakupan tone/intent, exhaustion, lifecycle sesi, dan bukti tes; hapus klaim LRU yang sudah usang. | Rujukan konsisten dengan implementasi; batas audio LIVE dibedakan dari seleksi simulator. |
| 5 — Verifikasi dan serah terima | `docs/STATUS.md`, dokumen ini | Rekam hasil tes, keterbatasan, dan UAT yang tersisa. Review diff, commit, push ke `dev`, bandingkan SHA remote. | Tes terkait, check, build, dan `git diff --check` lulus; HEAD cocok dengan `origin/dev`. |

## Implementasi yang sudah dilakukan

- Selektor menyaring template dan hasil render yang telah dipakai pada sesi tersebut. Riwayat bukan lagi LRU 50 ID; ia bertahan sepanjang sesi.
- Balasan duet tidak memblokir pemakaian teks Koki yang unik; balasan identik yang sudah pernah dipakai tidak disertakan lagi.
- `reserve()` dan `commit()` mencegah kandidat terpakai ketika Director menolak panggilan.
- `play.ts` mengosongkan ledger hanya ketika core memberi ID sesi baru. Mematikan lalu mengaktifkan V5 tidak mereset ledger.
- Semua kandidat tone aktif yang belum dipakai digunakan dahulu. Setelah tone itu habis, tone lain yang masih eligible menjadi fallback; tidak ada fallback yang memakai teks terpakai.
- Seed tidak diubah karena audit dan tes bank menunjukkan minimal 100 template unik aktif per kategori; coverage spesifik sub-intent tetap bergantung jumlah kandidat yang tersedia.

## Verifikasi

- **Tes terarah:** `node --test tests/dialogue-engine.test.ts tests/dialogue-100.test.ts tests/sanjung-v5.test.ts`.
- **Gate penuh:** `pnpm check`, `pnpm test`, `pnpm build`, `pnpm e2e`, dan `node --test tests/packaging.test.ts`.
- **UAT simulator 10–15 menit:** mulai sesi baru, aktifkan eval logging/TTS, picu beberapa kategori, lalu jalankan `npm run eval:report -- warung-bakso`. Hasil harus menunjukkan 0% pengulangan pada teks terpilih untuk sesi yang diuji. Uji 100 kandidat lengkap dilakukan otomatis, sebab durasi live tidak menjamin semua kategori/intent terpanggil.
- **Batas bukti:** laporan `speech-eval` mencatat dialog yang dipilih dan bukti player. Tes tidak membuktikan suara terdengar di perangkat LIVE; itu memerlukan rekaman penerima/perangkat kedua.

## Risiko dan batas

- Pool yang disaring oleh kategori/sub-intent/konteks dapat lebih kecil dari 100. Bila habis, dialog dilewati sesuai kontrak.
- Fingerprint sumber juga mencegah template yang sama dipakai lagi walaupun placeholder menghasilkan nama berbeda. Ini menjaga variasi kalimat, bukan hanya mencegah dua teks render identik.
- Dialog statis di luar engine S.A.N.J.U.N.G. seperti reminder S08 dan VoiceRule tidak masuk ledger ini.
- Custom entry baru yang diimpor saat sesi berjalan dapat dipilih jika fingerprint-nya belum dipakai; entry yang pernah dipakai tetap dilarang walau dinonaktifkan lalu diaktifkan kembali.
