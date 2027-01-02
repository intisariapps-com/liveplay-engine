# SRS Panggung Tanya 11 · Gerbang penerimaan dan peluncuran

**Game ID:** `panggung-tanya` · **Kebutuhan:** `P28`, `PT-REL-01`–`PT-REL-09` · **Status:** **TARGET**. Ini daftar syarat lulus; tidak ada klaim rilis atau UAT LIVE sekarang.

**Sumber saat ini:** pratinjau dan tes `tests/tanya-host.test.ts`, `tests/panggung-stage.test.ts`. **Sumber target:** tes game/server/UI, `scripts/audit-interactions.mjs`, pipeline build/packaging, serta catatan bukti di `docs/STATUS.md`. Aturan umum: [SRS 10 anti-static](../10-standar-game-baru-anti-static.md), [standar SRS per game](../11-standar-struktur-srs-per-game.md).

## Tahap dan syarat kelulusan

| Tahap | Gerbang wajib | Yang boleh diklaim |
| :--- | :--- | :--- |
| **A · Simulator game aktif** | Registry, route, snapshot, Dashboard dasar, 3 menit ronde sintetis, 0–3 pertanyaan, satu klip aktif, reset/jeda/reconnect, HUD 9:16, check/build/unit/browser/packaging dan audit S28. | “Game simulator dapat diuji”; belum LIVE. |
| **B · Kandidat LIVE tertutup** | Sidecar/provider nyata siap di perangkat operator, moderasi dan response guard, suara nyata sinkron, operator dapat memutus/melompati jawaban, error offline/timeout pulih, semua audit regresi hijau, rekaman evaluasi audio/video. | “Kandidat UAT LIVE”; belum lulus UAT. |
| **C · UAT LIVE operator** | Sesi TikFinity/Studio nyata pada perangkat pemilik, suara terdengar oleh penonton, teks aman, restart/reconnect/pause, latensi dan kinerja terukur, tidak ada pertanyaan/klip sesi lama, log insiden dan perbaikan. | “Lulus UAT LIVE” hanya setelah bukti dicatat. |
| **D · Distribusi** | Paket Windows/installer memuat game tanpa cookie/rahasia, instalasi/upgrade/uninstall diuji, lisensi aset/layanan dan kebijakan platform diperiksa, catatan rilis dan rollback tersedia. | “Siap distribusi” setelah semua syarat dan persetujuan rilis terpenuhi. |

## Matriks uji minimum

| ID | Uji penerimaan |
| :--- | :--- |
| `PT-REL-01` | `pnpm check`, `pnpm build`, `pnpm test`, tes packaging, dan audit interaksi semua game aktif lulus pada commit yang sama. |
| `PT-REL-02` | Alur normal 3 menit memilih tiga pertanyaan, memutar enam bagian audio berurutan, lalu kembali mengumpulkan. |
| `PT-REL-03` | Nol komentar, nol hasil AI, AI offline, JSON salah, TTS gagal, dan playback ditolak tidak menghasilkan layar beku atau teks tak tervalidasi. |
| `PT-REL-04` | Jeda/reset/switch/reconnect/duplikat event dan dua overlay tidak menggandakan ronde, klip, atau komentar. |
| `PT-REL-05` | Audit S28: auto-cam ≤15 detik, gerak ambient/fase, teks FYP-safe, bank TTS SQLite ≥40 + LRU ≥10, berkas sumber <1.000 baris, audit frame 9:16. Audit membuktikan perilaku teknis, bukan jaminan kebijakan platform. |
| `PT-REL-06` | Browser ponsel pada 270×480 dan 540×960 menjaga host, kartu, subtitle dan zona aman terbaca; tidak ada page error atau input Dashboard melebar. |
| `PT-REL-07` | Sesi panjang simulator mengukur FPS, memori, antrian audio dan latensi; ambang target ditetapkan dari perangkat operator dan dicatat sebelum rilis. |
| `PT-REL-08` | UAT LIVE nyata menguji audio yang didengar, koneksi TikFinity, provider AI, moderasi operator, pause/reconnect dan penghentian tertib; bukti berbeda dari hasil mock. |
| `PT-REL-09` | Paket rilis tidak memuat cookie/API key, komentar mentah, atau media referensi; rollback dapat kembali ke game lama tanpa mengubah data game lain. |

## Keputusan visual dan cakupan

Model prosedural Bu Guru Nara yang sudah ada dapat menjadi karakter awal jika lolos pembacaan ekspresi dan kinerja pada perangkat operator. Penggantian dengan VRM tidak otomatis menjadi syarat rilis: bila dipilih, sumber edit, lisensi, rig, animasi dan fallback diuji sesuai [SRS 02](02-karakter-anime-wanita-3d.md). Pratinjau visual sekarang tidak membuktikan TTS, AI, halaman game aktif, atau kelayakan LIVE.

Setiap hasil pengujian mengisi `docs/STATUS.md` dengan commit, perintah, angka lulus/gagal, batas bukti, risiko, dan langkah berikutnya. UAT pemilik tetap keputusan terpisah dari penggabungan branch atau publikasi.
