# Fase 11 · Kerja paralel S13–S14

Status: **siap dibagi, belum dijalankan**. Dasar rencana: `main` pada `280b437` (Beta 6); saat pekerjaan dimulai, semua worktree dibuat dari SHA `main` terbaru yang sama setelah rencana ini ter-commit. [S13](SRS-HUD-WARUNG.md) mengatur papan informasi dan [S14](SRS-SUASANA-OTOMATIS.md) mengatur bersih otomatis, audio tenang dan variasi hujan/malam. S08 antrean sepuluh posisi tetap menunggu U01–U10 termasuk U09 60 menit; pekerjaan ini tidak mengaktifkannya.

## Kontrak bersama sebelum cabang kerja

- Pertahankan `SessionSnapshot.version: 1`, `state.tables`, `state.chef`, `state.ambience`, `state.scores`, endpoint yang ada, satu poin per pesanan selesai, dan `max 30` pelanggan nyata. Jangan mengubah format TikFinity atau memasukkan media referensi.
- Untuk prototipe bersih: preset baru dapat memakai `maxBowls: 3` dan `autoCleanSec: 5` sebagai angka uji; preset lama yang tersimpan dipertahankan sampai jalur migrasi terbukti. Bersih otomatis memilih meja **kosong** paling kotor, satu meja tumpah hanya menutup meja itu, dan aksi `bersih` saat semua meja kosong tidak memulai animasi atau menahan pelanggan. Angka uji boleh dikoreksi berdasarkan tes sebelum dijadikan bawaan rilis.
- Untuk audio: gunakan tiga klip lokal yang sudah ada. Tidak ada file musik/suara baru. Mode `off` tetap hening, volume operator tetap dihormati, pratinjau tetap senyap. Penyesuaian level per klip tidak mengubah pesan server. Uji dengar akhir tetap di PC target.
- Untuk visual: gunakan `state.ambience.scene` yang sudah ada; animasi cuaca bersifat presentasi saja, tidak memicu skor, pesanan atau event. Jam visual berhenti saat jeda/putus, dan objek Three.js dilepas saat halaman berakhir.
- Koordinator memiliki `apps/renderer/index.ts`, `apps/renderer/style.css`, `apps/dashboard/*`, `apps/server/*`, `packages/*`, `package.json`, `packaging/*`, `docs/*`, dan `scripts/browser.mjs` selama integrasi. Agen hanya mengubah berkas yang tercantum pada tugasnya. Usulan perubahan kontrak dikirim ke koordinator sebelum edit lintas area.

## Gelombang 1 · Tiga pekerja dapat berjalan bersamaan

| ID | Area eksklusif | Pekerjaan dan tes dahulu | Syarat lulus lokal |
|---|---|---|---|
| **11A · Bersih otomatis** | `games/warung-bakso/play.ts`, `games/warung-bakso/activity.ts`, `games/warung-bakso/preset.ts`, `tests/tables.test.ts`, tes baru `tests/auto-clean.test.ts` | Tulis tes gagal untuk meja kotor sebelum tumpah, satu meja tumpah ketika meja lain tersedia, semua meja penuh, meja diduduki/dipesan, komentar `bersih` saat kosong, spam, jeda/reset dan preset lama. Implementasikan pemilihan meja serta timer tanpa skor/kursi ganda. | Tes A dan tes warung terkait lulus; pelanggan nyata tetap dapat duduk di meja lain; otomatis berjalan tanpa klik host; kompatibilitas preset lama tercatat. |
| **11B · Audio tenang** | `apps/renderer/ambience.ts`, `tests/dashboard-sound.test.ts`, `scripts/check-sound.mjs`, tes baru `tests/ambience-playback.test.ts` | Tulis tes gagal untuk level relatif klip, transisi, volume nol, mode Mati, jeda, reconnect dan preview senyap. Batasi lonjakan guntur dan ratakan level pemutaran tanpa mengganti berkas suara. | Tes B dan uji browser suara lulus; tidak ada sumber audio ganda; pembatasan level dapat dilihat di tes. Kenyamanan dengar tetap memerlukan UAT. |
| **11C · Hujan/malam hidup** | `apps/renderer/weather.ts`, tes baru `tests/weather-motion.test.ts` | Tulis tes gagal untuk variasi terukur saat hujan/malam serta keadaan diam saat jam berhenti. Tambah perubahan ringan pada hujan, cahaya atau refleksi di modul cuaca saja. Jangan edit `index.ts`, `style.css`, `chef.ts` atau HUD. | Hasil visual berubah mengikuti waktu, berhenti saat jeda, dan penggunaan objek tetap terbatas; tes C lulus. Koordinator menyambungkan ke renderer dan menilai FPS setelah integrasi. |

Setiap pekerja membuat worktree terpisah dari SHA dasar yang sama, memakai branch sementara `codex/11a-clean`, `codex/11b-audio`, atau `codex/11c-weather`. Tulis tes → amati gagal → implementasikan → uji lulus; tinjau diff, commit dan push branch sendiri. Serahkan SHA remote, perintah/hasil tes, batasan dan apakah kontrak perlu berubah. Jangan merge ke `main` dari worktree pekerja.

## Gelombang 2 · Koordinator mengintegrasikan berurutan

| ID | Dependensi | Area dan hasil |
|---|---|---|
| **11D · Integrasi aturan dan kontrol** | 11A dan 11B lulus | Koordinator meninjau dan menggabungkan A/B. Sesuaikan `apps/server/index.ts`, dashboard serta preset baru/tersimpan dengan tes API dan browser. Sederhanakan UI menjadi bersih otomatis Aktif/Mati dan suara Tenang/Mati; simpan pengaturan lanjutan bila masih dibutuhkan. Perbarui SRS aktif, PRD bila tujuan berubah, versi, STATUS dan paket kandidat. |
| **11E · Integrasi visual + mockup S13** | 11C lulus, 11D stabil | Koordinator menggabungkan C lalu membuat mockup asli menu satu item, status antrean dan peringkat pada 1080 × 1920 dan 270 × 480. Periksa bersama hujan/malam, ucapan, alert dan kontrol LIVE. Hanya setelah tata letak lulus, ubah `apps/renderer/index.ts`/`style.css` dan tes browser. Jangan menambah menu bernomor atau aturan pesanan baru. |
| **11F · Verifikasi kandidat** | 11D–11E selesai | Jalankan `pnpm check`, `pnpm test`, `pnpm build`, `node scripts/browser.mjs`, `node scripts/check-sound.mjs`, smoke paket Windows dan uji beban yang terdampak pada Windows lokal. Tinjau seluruh diff, push `main`, lalu cocokkan SHA remote dengan commit yang diuji. Serahkan daftar UAT audio, gambar dan U09 60 menit; bukti lokal tidak menggantikan LIVE. |

Integrasi A/B/C boleh dilakukan sebelum UAT 60 menit sebagai kandidat simulator/rekaman lokal. **Aktivasi sebagai perilaku bawaan dan klaim rilis** menunggu tes kompatibilitas, paket baru dari Windows lokal dan UAT pada PC target. Bila salah satu tugas gagal, tugas lain dapat lanjut dalam area eksklusifnya; koordinator tidak menggabungkan hasil yang belum memenuhi tes. Setelah seluruh commit tercakup di `main`, tes lokal lulus dan worktree bersih, hapus hanya branch sementara yang dibuat untuk fase ini. `main` tetap satu-satunya branch permanen.
