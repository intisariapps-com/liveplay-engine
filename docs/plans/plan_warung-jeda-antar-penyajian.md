# Plan — Jeda Antar Penyajian Warung Bakso

**ID:** `P26` / `WB-SERVE-INTERVAL-TTS` · **Branch:** `dev` · **Status:** implementasi simulator; UAT perangkat belum dilakukan · **SRS:** [SRS 29](../srs/warung-bakso/29-jeda-penyajian-dan-ucapan-pesanan.md) §4.1.

**Revisi 2027-01-01:** Jeda hanya berlaku pada reguler/NPC. VIP duduk melewati jeda tambahan, dan sajian VIP tidak memulai jeda reguler. Revisi ini menjaga akses Mawar 30 detik berguna untuk order berulang; delivery VIP tetap 4 detik, gate follow dan antrean maksimum tiga tetap berlaku. Riwayat bukti Beta 7.37 di bawah menggambarkan implementasi awal sebelum revisi.

## Tujuan dan keputusan

Tambahkan kontrol **Jeda antar penyajian (detik)** `0–120` di **3. Gameplay → Aturan Gameplay (tanpa reset)**. Ini mengukur jarak minimum antara dua sajian yang **selesai**, terpisah dari **Jeda pesanan** yang membatasi order baru per penonton. Bawaan `0` mempertahankan gameplay lama. Sajian pertama sesi baru tidak ditunda.

Satu clock dipakai oleh reguler dan NPC. Yang siap tetap di `RECEIVING`; VIP memakai delivery mandiri 4 detik dan tidak membaca/menulis clock jeda tersebut. Setelah sajian reguler/NPC sukses, waktu itu menjadi awal jeda berikutnya. Nilai baru berlaku langsung terhadap waktu sukses reguler/NPC terakhir; pause membekukan waktu game; reset membersihkan clock. Jeda ini tidak memperpanjang shot kamera 3 detik atau memaksa TTS baru.

## Berkas terdampak

| Lapisan | Berkas | Perubahan |
| --- | --- | --- |
| Kontrak dan penyimpanan | `games/warung-bakso/preset.ts`, `games/registry.ts`, `apps/server/index.ts` (konsumen, tidak diedit) | Batas `0–120`, bawaan `0`, merge preset di `POST /api/live`; server menyimpan preset melalui alur lama. |
| Gameplay | `games/warung-bakso/play.ts`, `serving-shot.ts`, `vip.ts` | Gerbang selesai sajian reguler/NPC; delivery VIP tidak diblokir dan tidak memulai ulang clock. |
| Dashboard | `apps/dashboard/config.ts`, `settings.tsx`, `games/warung-bakso/workspace.tsx` | Parse form, kontrol angka dan keterangan, tipe operator. `useOperator.applyLive` yang sudah ada menyinkronkan state tanpa polling. |
| Multi-game/visual | Panjat Pinang, renderer, pratinjau 9:16, modal Jadwal Siklus LIVE (konsumen tidak diedit) | Pengaturan hanya muncul pada form Warung Bakso; tidak ada kontrak snapshot visual baru. |
| Tes | `tests/serve-interval.test.ts`, `dashboard-multigame.test.ts`, `live-settings.test.ts`, `registry.test.ts`, `scripts/browser.mjs` | Jeda reguler/NPC, pengecualian VIP dua arah, validasi input, kontrol UI, persistensi/reset, versi, dan simpan form pada browser; suite terkait menjaga regresi. |
| Dokumen/versi | `docs/PRD.md`, `docs/srs/warung-bakso/29-jeda-penyajian-dan-ucapan-pesanan.md`, `docs/srs/warung-bakso/README.md`, `docs/srs/03-dashboard-live-cycle-coins.md`, `docs/SRS.md`, `docs/STATUS.md`, `README.md`, `package.json` | Tujuan, kontrak, bukti, versi engine/plugin. |

## Tahap dan syarat lulus

1. **Tes merah:** UI tidak memiliki field; validasi menolak field; dua sajian belum diberi jarak. Buktikan tes gagal pada kode lama.
2. **Kontrak dan gameplay:** field bertipe bilangan bulat `0–120`; selesai sajian reguler/NPC memakai clock bersama, VIP mandiri 4 detik. Tidak ada order yang hilang atau skor ganda saat menunggu. Nilai `0` bebas; ubah nilai live tanpa reset.
3. **UI dan persistensi:** field tampil di Tab 3, tersimpan lewat `POST /api/live`, langsung terlihat di operator dan bertahan setelah reset/restart. Input tak sah ditolak.
4. **Verifikasi:** `pnpm check`, `pnpm test`, `pnpm build`, tes browser Dashboard, `tests/packaging.test.ts`, audit interaksi Warung Bakso, review diff, commit/push `dev`, dan verifikasi SHA lokal/remote. UAT LIVE Studio milik pemilik tetap terpisah.

## Batas

TTS V5 masih mengikuti Director/bank dan dapat tidak mengucapkan setiap sajian. Shot kamera tetap berdurasi 3 detik. Pemeriksaan simulator tidak membuktikan respons audio/visual di perangkat LIVE Studio pemilik.

## Bukti lokal

- Tes target gagal lebih dahulu pada field UI, validasi bawaan, dan jarak sajian kedua; setelah implementasi tes target lulus.
- `pnpm check` lulus, `pnpm test` 668/668 lulus dengan `NODE_OPTIONS=--use-system-ca`, `pnpm build` lulus, dan `tests/packaging.test.ts` 2/2 lulus.
- `pnpm e2e` membuktikan field tampil dan nilai `12` tersimpan melalui form tanpa reset. Audit interaksi Warung Bakso exit 0; backend/DOM true, tanpa page error, frame diff 99,42%, FYP-Safe true.
- Browser/server yang sudah berjalan sebelum build perlu dimuat ulang atau dijalankan ulang untuk memuat bundle baru. UAT perangkat LIVE Studio belum dilakukan.
