# SRS Panggung Tanya 04 · Latar studio 3D awal

**Game ID target:** `panggung-tanya` · **ID:** `PT-VIS-01`–`PT-VIS-05` · **Status:** modul latar dan pratinjau simulator lokal tersedia; game belum terdaftar di registry.

**Sumber kode aktual:** [`stage.ts`](../../../apps/renderer-panggung-tanya/stage.ts), [`preview.ts`](../../../apps/renderer-panggung-tanya/preview.ts), [`preview.css`](../../../apps/renderer-panggung-tanya/preview.css), [`build-panggung-preview.mjs`](../../../scripts/build-panggung-preview.mjs), [`serve-panggung-preview.mjs`](../../../scripts/serve-panggung-preview.mjs).

## Konsep panggung

Latar aktif kini berupa teras bincang low-poly dengan meja kayu besar berpanel teal, jendela lanskap, kanopi belang, tanaman, lampu gantung, buku, dan cangkir. Kamera hero medium dekat menonjolkan host dan properti seperti rasa skala layanan Warung, dengan tiga shot setiap 14 detik. Set lama berupa arena cincin neon sudah diganti. Host prosedural sementara dipasang di belakang meja untuk menunjukkan skala; model wanita anime final tetap TARGET.

## Perilaku yang sudah ada

| ID | Kontrak dan bukti |
| :--- | :--- |
| `PT-VIS-01` | `createPanggungStage(scene)` menambah mesh panggung, layar, area host, dinding, lampu, dan ornamen 3D. Objek diberi nama untuk pengujian serta pemasangan host berikutnya. Bukti: `tests/panggung-stage.test.ts`. |
| `PT-VIS-02` | `update(elapsedSec)` menggerakkan daun tanaman, lampu gantung, partikel, dan warna lampu pada tiga fase berulang 40 detik. Jeda waktu tidak valid ditangani aman; `dispose()` melepas geometri/material dari scene. Bukti: tes unit dan dua frame browser berbeda. |
| `PT-VIS-03` | `getPanggungCameraPose(elapsedSec)` memakai `pickAutoCamAngle(..., 14)` dari S28 untuk rotasi `wide → host → question`. Pratinjau menghaluskan perpindahan kamera; layar pertanyaan tetap di dalam frame 9:16 pada ketiga shot dan teks contoh mengikuti proyeksi posisi layar 3D. Bukti: tes unit dan tangkapan browser. |
| `PT-VIS-04` | `npm run preview:tanya` membangun berkas lokal di `recordings/panggung-tanya/stage-preview/` dan melayani pratinjau di loopback `127.0.0.1` dengan port acak. Berkas rekaman/pratinjau tidak di-commit. Bukti: HTTP 200, satu canvas, tanpa page error pada Chromium 540×960. |
| `PT-VIS-05` | HUD pratinjau hanya menampilkan judul, status ruang, teks contoh layar, dan caption bawah; tidak meminta follow/gift atau menampilkan komentar mentah. Bukti: inspeksi teks dan frame browser. |

## TARGET berikutnya

- Tambah karakter Kak Nara anime wanita 3D yang sebenarnya pada `panggung-host-anchor`, dengan rig dan ekspresi sesuai [SRS 02](02-karakter-anime-wanita-3d.md). Host yang tampak sekarang adalah prototipe prosedural, bukan karakter anime final.
- Daftarkan plugin game di `games/registry.ts`, sediakan `/game/panggung-tanya`, dashboard, preset, SQLite terisolasi, bank TTS ≥40 dengan LRU ≥10, dan audit interaksi/anti-static penuh sesuai [SRS 10](../10-standar-game-baru-anti-static.md). Pratinjau ini belum memenuhi seluruh gerbang game aktif.
- Integrasikan Q&A sidecar dari basis `dev` melalui adapter per game sesuai [SRS 03](03-integrasi-kurasi-ai-dari-dev.md), lalu ganti teks contoh dengan kartu pertanyaan tervalidasi.

**Batas verifikasi:** tes browser simulator lokal membuktikan scene tampil dan bergerak. Belum ada UAT perangkat LIVE, audio, karakter final, atau siklus komentar nyata.

## Kualitas permukaan dan pencahayaan — revisi visual

Latar memakai `RoundedBoxGeometry` untuk bevel pada furnitur dan rangka; mesh lengkung memakai segmen lebih rapat. `materials.ts` menghasilkan tekstur kayu deterministik dengan color map sRGB, bump halus, dan roughness. Cangkir memakai material fisik keramik dengan clearcoat. Pratinjau memakai environment lighting PMREM/RoomEnvironment, output sRGB, ACES tone mapping, serta shadow bias dan resolusi yang disetel untuk mengurangi artefak bayangan kanopi. Resource tekstur dan environment dilepas ketika pratinjau ditutup.

Acuan teknis: [Three.js MeshStandardMaterial](https://threejs.org/docs/#api/en/materials/MeshStandardMaterial), [RoundedBoxGeometry](https://threejs.org/docs/#examples/en/geometries/RoundedBoxGeometry), dan [Filament PBR](https://google.github.io/filament/Filament.html). Ini pedoman teknis, bukan sertifikasi kualitas profesional.

Kriteria review: bevel menangkap highlight, kayu/keramik/kain dapat dibedakan, tidak ada faceting mencolok di kepala, tidak ada shadow acne besar, kartu tetap terbaca pada kamera hero, dan tidak ada page error. TARGET: benchmark FPS pada perangkat operator dan model wanita final dengan rig/wajah lebih terperinci. Gaya aktif masih stylized, belum fotorealistis.
