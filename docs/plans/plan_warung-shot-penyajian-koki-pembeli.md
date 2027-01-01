# Plan — Shot Kamera Penyajian Koki dan Pembeli

**ID:** `WB-SERVE-CAMERA` / `P25` · **Branch:** `dev` · **Status:** implementasi dan verifikasi lokal selesai · **Dasar:** [SRS 29](../srs/warung-bakso/29-jeda-penyajian-dan-ucapan-pesanan.md) §2.4/§4.4.

## Tujuan dan keputusan implementasi

Saat satu sajian **benar-benar berhasil** (kursi tersedia, skor/order bertambah), kirim event sajian singkat yang menunjuk pelanggan penerima. Kamera mode Auto bergerak ke framing medium Koki, mangkuk, dan pelanggan; setelah sekitar 3 detik kembali ke sudut Auto. Event ini juga menjadi pemicu ucapan sajian lama saat V5 mati sehingga suara tidak mendahului mangkuk yang belum tersaji. V5 tetap memakai bank/Director dan rotasi dialog yang berlaku; kamera tidak memaksa ucapan baru ketika slot TTS tidak tersedia.

Keputusan tetap: shot hanya di mode kamera Auto dengan sakelar Auto-Cam aktif; mode manual, gift cinematic, dan penutupan mengambil prioritas. Event yang tertutup gift dilewati, tidak dimainkan terlambat. Satu shot aktif disimpan sementara; sajian lain selama shot itu dilewati. Shot dibatalkan saat reset/sesi berubah. VIP mendapat event saat delivery selesai, dengan framing pelanggan di kursi; durasi dan prioritas sama. Gameplay tetap berjalan ketika TTS mati atau gagal.

## Radius dampak dan berkas

| Lapisan | Berkas yang diubah | Alasan |
| --- | --- | --- |
| Kontrak game | `games/warung-bakso/types.ts`, `packages/client/index.ts` | Tipe snapshot `servingShot` berisi ID event, target sumber/penonton, jenis reguler/VIP, sisa waktu, dan ID dialog bila tersedia. |
| Game & persistensi | `games/warung-bakso/play.ts`, `games/warung-bakso/serving-shot.ts` | Terbitkan event tepat setelah penyajian reguler/VIP sukses, kurangi timer dengan clock game, reset saat sesi baru. Tidak mengubah skor, kursi, SQLite, atau gate follow. |
| Server TTS dan paket runtime | `apps/server/tts.ts`, `packaging/stage.ts` | Fallback sajian V5 OFF membaca event sukses; modul event baru wajib masuk daftar berkas rilis. |
| Klien dan visual | `apps/renderer/camera.ts`, `apps/renderer/index.ts`, `apps/renderer/hud.ts` | Shot medium dengan blend aman 9:16, target berasal dari event; fallback bubble/browser TTS memakai event yang sama. |
| UI lain/paritas | Tidak perlu edit Dashboard, `GenericGameWorkspace`, Panjat Pinang, registry multi-game, atau endpoint. | Tidak ada kontrol baru atau perubahan format vendor; mode kamera operator yang sudah ada tetap dipakai. |
| Tes | `tests/warung-serving-camera.test.ts`, `tests/queue.test.ts`, `tests/hud.test.ts`, `tests/server-tts.test.ts`, `tests/registry.test.ts`; tes `gift-safe-zone`, `renderer`, `anti-static-gate`, `packaging` dijalankan | Event satu kali, kursi penuh, VIP, reset, prioritas kamera, target 9:16, fallback TTS, versi dan paket. |
| Dokumen/versi | `docs/PRD.md`, `docs/srs/warung-bakso/29-jeda-penyajian-dan-ucapan-pesanan.md`, `docs/srs/warung-bakso/04-visual-3d-kamera-hud-dan-zona-aman.md`, `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md`, `docs/srs/warung-bakso/README.md`, `docs/SRS.md`, `docs/STATUS.md`, `README.md`, `package.json`, `games/registry.ts` | Rekam tujuan, kontrak, perilaku aktual, keputusan, dan versi setelah bukti lulus. |

## Tahapan dan syarat lulus

1. **Tes gagal dahulu:** skenario sajian sukses menghasilkan satu event ber-ID; `RECEIVING` yang tertahan tidak menghasilkan event/suara; kamera Auto fokus target sementara, manual/gift/Auto-Cam OFF tetap menguasai. Tes harus gagal pada kode lama karena perilaku sasaran belum ada.
2. **Event game dan pemicu suara:** terbitkan snapshot yang stabil selama 3 detik waktu game. Hubungkan fallback HUD/server TTS pada event sukses; V5 tetap berbicara sesuai kebijakan bank dan mengaitkan ID dialog bila benar-benar dipilih. Lulus bila tidak ada skor ganda dan tidak ada ucapan prematur.
3. **Kamera 9:16:** framing medium dan blend pulang aman; prioritas gift > shot layanan > Auto berkala, dengan manual dan Auto-Cam OFF menonaktifkan shot. Lulus bila target terlihat dan papan/nama penting tidak terpotong pada simulasi proyeksi.
4. **Sinkron dokumen dan validasi:** perbarui SRS, versi dan STATUS. Jalankan `pnpm check`, `pnpm test`, `pnpm build`, tes browser terkait, `node --test tests/packaging.test.ts`, dan `npm run audit:interactions -- warung-bakso --json`. Tinjau diff, `git diff --check`, commit/push `dev`, cocokkan SHA lokal/remote. UAT perangkat LIVE tetap terpisah.

## Batas dan risiko

Shot tidak menyatakan TTS audio terdengar di perangkat pemilik. Durasi 3 detik dipilih agar tidak mengunci Auto-Director. Ketersediaan kursi dapat menunda penyajian; gift dan shot aktif lain dapat membuat satu sajian tidak mendapat shot kamera. Jika kalimat V5 diblokir Director/pool habis, visual tetap muncul tanpa ucapan; ini perlu terlihat jelas saat UAT simulator.

## Hasil dan bukti lokal

- Tes target mula-mula gagal pada event snapshot yang belum ada dan kamera yang belum fokus. Setelah implementasi, `node --test tests/warung-serving-camera.test.ts tests/queue.test.ts` lulus 10/10.
- `pnpm check` lulus; `pnpm test` lulus 664/664 dengan `NODE_OPTIONS=--use-system-ca` untuk sertifikat HTTPS lokal Windows; `pnpm build` lulus.
- `node --test tests/packaging.test.ts` lulus 2/2; tes visual terkait (`gift-safe-zone`, `renderer`, `anti-static-gate`) lulus 22/22; `pnpm e2e` lulus.
- `npm run audit:interactions -- warung-bakso --json` exit 0; seluruh kasus backend/DOM yang dilaporkan bernilai true, `wbPageErrors=0`, `wbEvalAnonOk=true`, frame diff 99,40% dan FYP-Safe true.
- Bukti ini berasal dari simulator/browser lokal. Shot dan suara pada perangkat LIVE Studio pemilik belum UAT.
