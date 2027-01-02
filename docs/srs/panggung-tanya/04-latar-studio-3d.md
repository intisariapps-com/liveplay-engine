# SRS Panggung Tanya 04 · Latar studio 3D awal

**Game ID target:** `panggung-tanya` · **Kebutuhan:** `P28`, `PT-VIS-01`–`PT-VIS-05` · **Status:** modul latar dan pratinjau simulator lokal tersedia; game belum terdaftar di registry.

**Sumber kode aktual:** [`stage.ts`](../../../apps/renderer-panggung-tanya/stage.ts), [`preview.ts`](../../../apps/renderer-panggung-tanya/preview.ts), [`preview.css`](../../../apps/renderer-panggung-tanya/preview.css), [`build-panggung-preview.mjs`](../../../scripts/build-panggung-preview.mjs), [`serve-panggung-preview.mjs`](../../../scripts/serve-panggung-preview.mjs).

## Konsep panggung

Latar aktif kini berupa **studio kelas Nusantara modern**: dinding gelap dengan kisi kayu dan lampu hangat, peta Indonesia bergaya ilustrasi prosedural, jam dinding bergerak, papan tulis hijau untuk pertanyaan, podium bundar, dan tanaman. Bu Guru Nara berdiri di sisi kiri, papan di kanan; kamera hero mempunyai tiga shot setiap 14 detik. Teras bincang sebelumnya telah diganti. Model VRM final tetap opsi lanjutan.

## Perilaku yang sudah ada

| ID | Kontrak dan bukti |
| :--- | :--- |
| `PT-VIS-01` | `createPanggungStage(scene)` menambah mesh panggung, layar, area host, dinding, lampu, dan ornamen 3D. Objek diberi nama untuk pengujian serta pemasangan host berikutnya. Bukti: `tests/panggung-stage.test.ts`. |
| `PT-VIS-02` | `update(elapsedSec)` menggerakkan daun, partikel, jarum jam, emisi lampu, dan warna lampu pada tiga fase berulang 40 detik. Waktu tidak valid ditangani aman; `dispose()` melepas geometri/material/tekstur dari scene. Bukti: tes unit dan frame browser. |
| `PT-VIS-03` | `getPanggungCameraPose(elapsedSec)` memakai `pickAutoCamAngle(..., 14)` dari S28 untuk rotasi `wide → host → question`. Pratinjau menghaluskan perpindahan kamera; layar pertanyaan tetap di dalam frame 9:16 pada ketiga shot dan teks contoh mengikuti proyeksi posisi layar 3D. Bukti: tes unit dan tangkapan browser. |
| `PT-VIS-04` | `npm run preview:tanya` membangun berkas lokal di `recordings/panggung-tanya/stage-preview/` dan melayani pratinjau di loopback `127.0.0.1` dengan port acak. Berkas rekaman/pratinjau tidak di-commit. Bukti: HTTP 200, satu canvas, tanpa page error pada Chromium 540×960. |
| `PT-VIS-05` | HUD pratinjau hanya menampilkan judul, status ruang, teks contoh layar, dan caption bawah; tidak meminta follow/gift atau menampilkan komentar mentah. Bukti: inspeksi teks dan frame browser. |

## TARGET berikutnya

- Evaluasi host prosedural Bu Guru Nara pada perangkat operator; bila memilih jalur VRM, siapkan sumber edit, lisensi, rig dan ekspresi sesuai [SRS 02](02-karakter-anime-wanita-3d.md).
- Daftarkan plugin game di `games/registry.ts`, sediakan `/game/panggung-tanya`, dashboard, preset, SQLite terisolasi, bank TTS ≥40 dengan LRU ≥10, dan audit interaksi/anti-static penuh sesuai [SRS 10](../10-standar-game-baru-anti-static.md). Pratinjau ini belum memenuhi seluruh gerbang game aktif.
- Integrasikan Q&A sidecar dari basis `dev` melalui adapter per game sesuai [SRS 03](03-integrasi-kurasi-ai-dari-dev.md), lalu ganti teks contoh dengan kartu pertanyaan tervalidasi.

**Batas verifikasi:** tes browser simulator lokal membuktikan scene tampil dan bergerak. Belum ada UAT perangkat LIVE, audio, karakter final, atau siklus komentar nyata.

## Kontrak visual `PT-GURU-NUSANTARA`

1. Pose host `idle`, `listen`, `think`, `speak`, `celebrate` berjalan pada model prosedural yang sama tanpa memuat scene ulang. Pratinjau memutar lima pose untuk evaluasi visual; gerak mulut demo memakai amplitudo sintetis dan **bukan bukti TTS tersambung**.
2. Jam, tanaman, partikel, dan cahaya terus bergerak ketika tidak ada pertanyaan. Kamera `wide → host → question` tetap berganti setiap 14 detik; papan dan host tidak boleh hilang dari bingkai 9:16.
3. Teks pertanyaan di pratinjau hanyalah placeholder lokal yang diproyeksikan ke papan. Pada game aktif nanti, papan hanya menerima hasil pertanyaan yang telah dimoderasi backend. Identitas dan komentar mentah tidak dipasang langsung.
4. Judul, papan, dan bagian wajah harus terbaca pada 540×960 serta lebar ponsel yang lebih kecil. Warna/tekstur tidak bergantung pada berkas jaringan. Melepas scene harus membebaskan geometri dan tekstur latar.

## Kualitas permukaan dan pencahayaan — revisi visual

Latar memakai `RoundedBoxGeometry` untuk bevel papan dan podium; mesh lengkung memakai segmen lebih rapat. `materials.ts` menghasilkan tekstur kayu, batik, dan peta dekoratif secara deterministik tanpa aset luar. Kayu memakai color map sRGB dan bump halus. Pratinjau memakai environment lighting PMREM/RoomEnvironment, output sRGB, ACES tone mapping, key/rim light, serta shadow bias. Resource latar dan environment dilepas ketika pratinjau ditutup. Host berbagi material selama umur modul agar instansiasi pose tidak mengalokasikan material baru per frame.

Acuan teknis: [Three.js MeshStandardMaterial](https://threejs.org/docs/#api/en/materials/MeshStandardMaterial), [RoundedBoxGeometry](https://threejs.org/docs/#examples/en/geometries/RoundedBoxGeometry), dan [Filament PBR](https://google.github.io/filament/Filament.html). Ini pedoman teknis, bukan sertifikasi kualitas profesional.

Kriteria review: bevel menangkap highlight, kayu/batik/papan dapat dibedakan, tidak ada faceting mencolok di kepala, tidak ada shadow acne besar, papan dan judul tetap terbaca pada kamera hero 9:16, dan tidak ada page error. TARGET: benchmark FPS pada perangkat operator dan penyambungan audio/state Q&A. Gaya aktif masih stylized, belum fotorealistis.
