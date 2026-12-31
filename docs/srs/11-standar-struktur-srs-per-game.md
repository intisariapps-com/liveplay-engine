# Standar Struktur SRS Per Game

Standar ini berlaku untuk setiap game yang terdaftar di `games/registry.ts`. Dokumen harus menjelaskan perilaku yang benar-benar ada di kode pada branch aktif. Rancangan yang belum diterapkan diberi label `TARGET` dan ditautkan ke PRD/TODO; jangan tulis sebagai perilaku aktif.

## Struktur direktori

Setiap game memiliki `docs/srs/<gameId>/README.md` sebagai indeks dan peta sumber kode. Pecah spesifikasi ke berkas bernomor menurut domain perilaku, bukan menurut urutan implementasi. Gunakan berkas tambahan bila domain cukup besar atau memiliki kontrak mandiri; README harus mencantumkan semuanya.

README setiap game wajib memiliki urutan berikut:

1. **Identitas dan versi:** `gameId`, versi plugin dari registry, kontrak engine terkini, serta tautan SRS induk.
2. **Peta sumber kode lengkap:** kelompokkan modul game, renderer, Dashboard, server/persistensi, dan kontrak bersama yang relevan. Sebut tanggung jawab dan nomor bagian SRS. Jangan pakai jumlah berkas yang mudah usang; daftarkan nama berkas atau direktori yang benar-benar dicakup.
3. **Indeks bagian:** nomor, domain, cakupan, ID kebutuhan, dan tautan berkas SRS.
4. **Indeks spesifikasi mandiri:** gift, tombol, alur, atau kontrak terpisah yang memiliki berkas sendiri.
5. **Peta verifikasi:** tes yang membuktikan domain utama dan tautan ke bukti terbaru di `docs/STATUS.md`.

## Isi minimum tiap bagian domain

- Header menyebut sumber kode aktual dan ID kebutuhan/SRS terkait.
- Uraikan pemicu, state/transisi, hasil yang terlihat, aturan Dashboard/API, persistensi, dan batas validasi bila berlaku.
- Jelaskan perilaku gagal, deduplikasi, batas sesi, kompatibilitas, atau isolasi data yang relevan.
- Sertakan kriteria penerimaan yang dapat diuji dan tautkan tes spesifik. Bedakan bukti simulator/tes dari UAT LIVE.
- Tandai klaim `TARGET` yang belum ada di kode. Perbarui atau hapus klaim lama ketika kode berubah.

## Pemeliharaan dan pemeriksaan

- Perubahan lintas-lapisan memperbarui semua bagian domain terkait, indeks game, dan indeks master `docs/SRS.md` bila ada bagian/berkas baru.
- Peta sumber kode wajib cocok dengan berkas yang ada; rujukan file dan anchor wajib valid.
- Sebelum serah terima, cocokkan angka, default, enum, label UI, dan aturan limit langsung dengan kode serta tes terkait. Catat selisih di `docs/STATUS.md` sebelum mengubah klaim.
- SRS menyatakan kebutuhan/perilaku; `docs/STATUS.md` mencatat hasil implementasi dan bukti. README tidak menggantikan rincian perilaku domain.
