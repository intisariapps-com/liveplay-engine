# P13 · Rencana audit teks Warung Bakso selebar toko

**Status:** implementasi lokal di `feat/bakso-teks-selebar-toko`; UAT LIVE menunggu pemilik. **Basis:** `main` pada 27 Desember 2026, foto LIVE 591 × 1280 yang diberikan pemilik, kode renderer dan SRS `S13`, `S18`, `S19`, `S20`. Foto adalah bahan evaluasi lokal; jangan salin foto, nama penonton, komentar, atau media referensi ke repo. Cakupan hanya `warung-bakso`; Panjat Pinang dan UI asli TikTok di luar kendali renderer ini.

## 1. Masalah yang tampak dan penyebab di kode

| Area pada foto | Temuan visual | Sumber sekarang | Dampak |
|---|---|---|---|
| Atas: poin/Wave | Papan poin dan strip informasi hampir selebar frame, sementara toko lebih sempit. Informasi angka, level, dan ajakan berebut ruang. | `.hype-hud` lebar `95%` (`style.css`); alternatif V3 `.gift-board` juga `95%`. | Hierarki poin menyita perhatian sebelum aksi pelanggan; pada mode V3, mempersempit 13 gift tanpa menata label bisa membuat teks tidak terbaca. |
| Tengah: “PESTA LIKE TERCAPAI!” | Banner dan huruf terasa dominan; bagian bawahnya sangat dekat/menimpa papan nama warung. | `.spotlight` lebar `90%`, tinggi `5.2%`; judul `3.8cqw`, isi `3.2cqw`; `.caption .sp-text span` `4.3cqw`. `resolveSpotlight()` memakai area yang sama untuk Like, gift, teguran, tumpahan, dan subtitle TTS. | Mengecilkan lebar saja tidak menyelesaikan tabrakan vertikal dengan papan nama. Teks panjang perlu disunting dan ditata ulang. |
| Koki dan pelanggan | Balon koki/pil layanan melebar; label bantuan kipas dan nama pelanggan di tepi frame berisiko terpotong. | `.chef-bubble`/`.cook-pill` lebar `90%`; `.label` maks `30%`, `.helper-tag` maks `36%`; proyeksi memakai `safe-zone.ts`. | Pesan aktor perlu tetap dekat aktornya, tetapi seluruh kotak harus aman di viewport dan tidak beradu dengan banner. |
| Bawah: ajakan dan papan Sultan | CTA tampak besar dekat komentar LIVE, sedangkan papan peringkat di kanan menyita ruang dan sebagian konten sulit dibaca pada foto. | `#call` `4cqw` dengan maks lebar `87%`; `.boards` di kanan, lebar `45%`; isi peringkat `4.1cqw`. | Perlu uji bersama lapisan TikTok nyata; batas lebar saja tidak menjamin posisi aman. |
| Teks 3D/penutup | Hologram gift, papan LED toko, badge Corgi, banner tutup, plakat dan rail shutter memakai jalur render berbeda. | `hologram.ts`, `board.ts`, `closing.ts`; sebagian elemen CSS, sebagian tekstur 3D. | Aturan lebar harus berlaku juga untuk proyeksi teks 3D dan teks penutup; latar shutter boleh memenuhi layar. |

Foto memperlihatkan hasil LIVE yang penting untuk menilai kesan, tetapi koordinat foto mencakup chrome TikTok dan kemungkinan penskalaan video. Angka batas di bawah dihitung dalam **piksel CSS bidang `#root`**, kemudian diverifikasi lagi pada hasil tangkapan LIVE. Jangan mengukur dari lebar foto lalu menanam angka tetap `591px` di CSS.

## 2. Kontrak lebar yang harus dipakai semua teks game

**Keputusan ukuran: tambahan tepat `16px` total** di atas lebar toko, yaitu maksimal **`8px` di kiri + `8px` di kanan**. Ini berada di tengah rentang 10–20 piksel yang diminta. Yang dihitung adalah tepi luar kotak teks, termasuk padding dan border (`box-sizing: border-box`), bukan panjang karakter saja.

1. Definisikan “lebar toko” sebagai jarak horizontal proyeksi **tepi luar kanopi depan** dari model `market()` (`art.ts`: ujung garis kanopi kira-kira `x = ±3.73` pada `y = 3.86`, `z = -1.46`). Ukur sekali dari **kamera default** `camera.ts` untuk ukuran viewport berjalan; jangan hitung ulang dari kamera gift/orbit agar banner tidak berdenyut atau menyusut saat kamera bergerak. Uji proyeksi terhadap tepi kanopi aktual sebelum menetapkan titik tepatnya.
2. Hitung `Wmaks = min(Wtoko + 16px, Wroot - 24px)`. Batas `24px` menjaga margin luar paling sedikit `12px` pada frame sempit. Bidang pesan pusat mengikuti pusat proyeksi toko default; panel peringkat boleh di sisi kanan asalkan tepi kanannya tidak melewati `storeRight + 8px`. Bila isi tidak memuat, ringkas copy atau susun ulang isi, jangan menaikkan batas.
3. Berlaku untuk `.hype-hud`, `.gift-board`, `.spotlight` (termasuk caption), `.cook-pill`, `.chef-bubble`, `#call`, `.boards`/papan peringkat, `.closing-banner`, `.closed-plaque`, teks rail shutter, serta kotak global lain yang muncul nanti. `.fever-bar` dan `.live-timer` tetap lebih kecil. Latar penuh layar seperti `.closing-shutter`, kilat cuaca dan frame efek boleh penuh; **isi teksnya** tetap dalam `Wmaks`.
4. Teks yang melekat pada aktor atau benda 3D (`.label`, `.helper-tag`, hologram, badge Corgi, papan LED) dan pill viewfinder Drone tetap dekat objeknya, dengan lebar masing-masing tidak melebihi `Wmaks` dan seluruh huruf berada dalam batas aman viewport. Mereka tidak dipaksa ke tengah toko. Foto menunjukkan perlunya penjepit posisi kanan/kiri untuk label bantuan dan nama pelanggan.
5. Aturan ini tidak menyentuh header, chat, ikon dan tombol TikTok. Titik potong dengan UI platform tetap diperiksa pada komposit LIVE. Mode V4.1 dan V3 lama memakai batas yang sama.

Contoh penerimaan matematis pada setiap viewport: `right - left <= Wmaks + 1px`; untuk bidang global `left >= storeLeft - 8px - 1px` dan `right <= storeRight + 8px + 1px`, kecuali penjepit `Wroot - 24px` lebih ketat. Untuk label aktor: tepi kotak tetap di dalam viewport dengan margin aman `8px`. Ukur dengan `getBoundingClientRect()` untuk DOM dan proyeksi kamera untuk sprite 3D.

## 3. Aturan isi dan skala huruf

| Kelas teks | Arah perbaikan | Batas baca yang diuji |
|---|---|---|
| Judul peristiwa (`.sp-text b`) | Target sekitar `3.2cqw` dengan batas bawah `12px` pada pratinjau 270px; satu baris bila mungkin. Pendekkan “PESTA LIKE TERCAPAI!” menjadi “Pesta Like!” tanpa mengubah arti event. | Tidak meluber dan tidak menutup papan nama pada 270×480, 591×1051, 1080×1920. |
| Isi banner dan ucapan koki | Target sekitar `2.7cqw`, batas bawah `11px`; maksimal dua baris dengan tinggi bidang sesuai isi. Satu bidang pesan, tanpa judul dan kalimat yang mengulang arti yang sama. | Tidak ada huruf terpotong; kontras tetap jelas di atas konfeti/cuaca. |
| Subtitle TTS aktif | Target sekitar `2.8cqw`, batas bawah `12px`; teks harus sama dengan ucapan yang benar-benar diputar. Jika terlalu panjang, ringkas **naskah sumber** atau bagi tampilan mengikuti audio; jangan diam-diam memotong bagian akhir. | Caption muncul saat audio dimulai, hilang saat selesai/gagal/jeda, tidak bercampur dengan banner lain. |
| HUD poin dan peringkat | Angka energi, target, Wave dan skor mendapat prioritas lebar; deskripsi sekunder dipersingkat atau dipindah baris. Turunkan ukuran isi peringkat dari `4.1cqw` setelah uji; jangan mengecilkan angka sampai tidak terbaca. | Nilai numerik lengkap, nama panjang boleh elipsis, maksimal tiga peringkat tetap jelas. |
| CTA dan status koki | CTA pendek, satu aksi per tampilan; target sekitar `3.0cqw` dengan batas bawah `12px`. Pil layanan/koki menyingkat nama dan menu tanpa mengubah siapa yang dilayani. | CTA berada di atas chat/tombol LIVE dan tidak menutup meja/karakter. |

Contoh copy **usulan untuk diuji**, bukan kontrak ucapan aktif: banner Like “Pesta Like!” + “500 suka terkumpul”; koki berbicara “Wah, 500 suka! Makasih semua!”; pesanan “Bakso pedas untuk Budi, siap!”; teguran “Budi, kursinya ditunggu. Ketik KELUAR, ya.”; CTA “Ketik BAKSO PEDAS atau JUMBO”. Hindari huruf kapital penuh di seluruh kalimat, pengulangan emoji, dan frasa panjang yang membuat font diperkecil sampai kabur. Nama penonton yang panjang ditampilkan secara aman dengan aturan pemotongan yang konsisten.

**Sumber teks suara:** `games/warung-bakso/phrases.ts`, `apps/server/tts.ts`, `apps/renderer/hud.ts`, dan `apps/renderer/tts.ts` sekarang berperan dalam variasi ucapan, balon dan caption. Dalam implementasi, satu fungsi frasa Warung Bakso harus menghasilkan naskah per kejadian untuk backend Neural dan fallback browser; caption tetap berasal dari klip/audio yang sedang dimainkan (`ttsClip.text` atau utterance aktif). Banner event boleh berupa ringkasan singkat yang berbeda, tetapi saat TTS aktif subtitle menggantikannya di slot tunggal. Jangan menyingkat hanya teks layar jika itu membuat subtitle berbeda dari audio. Teks dari penonton tetap diperlakukan sebagai data dan ditulis melalui `textContent`.

## 4. Urutan pengerjaan di branch terpisah

| Fase | Pekerjaan utama | Syarat lulus |
|---|---|---|
| A · Baseline | Dari `origin/main` terbaru buat branch `feat/bakso-teks-selebar-toko`. Rekam matriks screenshot simulator V4.1/V3: idle, Like, Follow, gift dan 13 kamera, teguran, sajian koki, subtitle Neural/browser, poin finale, penutup, nama panjang, jeda/putus. Ukur kanopi, kotak teks dan overlap pada 270/591/1080. | Tabel ukuran awal dan kegagalan pertama tersimpan di laporan lokal; foto pemilik tetap di luar repo. Tes relevan pada baseline dicatat. |
| B · Satu batas lebar | Tambah helper proyeksi kanopi default di renderer Warung Bakso dan CSS variable untuk `Wmaks`/pusat. Terapkan ke seluruh bidang global; jangan ubah core, SDK atau konektor TikFinity. Atur posisi vertikal banner agar tidak menutup papan nama; pertahankan lapisan gift/label `S18`. | Setiap kotak global memenuhi rumus `Wmaks`, tidak ada overlap kritis dengan papan nama, header poin, hologram atau area chat. |
| C · Copy, tipografi, suara | Audit seluruh teks HUD/TTS; ringkas judul dan ajakan, susun ulang angka poin, tentukan skala huruf, selaraskan naskah koki dengan subtitle dan prioritas slot pesan. Uji nama panjang, Unicode, angka besar, gift beruntun. | Teks penting tidak terpotong; caption sama dengan audio aktif; tidak ada ucapan ganda atau perubahan mekanik game. |
| D · Teks lokal dan penutup | Perbaiki penjepit label aktor/helper, badge/hologram/LED dan semua teks penutup; lebar latar efek boleh tetap penuh. Cek semua sudut kamera tanpa denyut ukuran karena orbit. | Proyeksi sprite dan DOM berada dalam viewport; label tetap menunjuk aktor; teks rail/plakat tidak melewati batas toko. |
| E · Bukti dan integrasi | Tes perilaku dahulu bila copy/kontrak berubah, lalu `npm run check`, `npm test`, `npm run build`, `npm run e2e`, `node scripts/check-ui-symmetry.mjs`; tambah pengukuran browser `getBoundingClientRect()` dan review screenshot 9:16 serta komposit LIVE. Update `SRS`, versi, tes dan `STATUS` jika kontrak teks/format berubah. Commit dan push tiap perubahan pada branch; tinjau CI untuk SHA yang sama. | Nol overflow/overlap kritis pada matriks, angka poin tetap lengkap, subtitle cocok, review visual pemilik pada hasil LIVE; baru integrasikan branch ke `main` setelah bukti lulus. |

## 5. Batasan dan keputusan penting

- Batas lebar yang lebih kecil akan menekan 13 chip gift V3 dan teks angka V4.1. Prioritaskan angka dan arti tindakan; perpendek label sekunder atau gunakan dua baris terkontrol. Jangan menyembunyikan gift atau mengubah pemetaan gift hanya agar muat.
- Banner Like pada foto juga bermasalah secara **tinggi/posisi**. Fase B harus mengukur jarak ke papan nama toko dan menyesuaikan tinggi/slot, bukan hanya mengganti `width`.
- Font terlalu kecil sama buruknya dengan font terlalu besar. Uji keterbacaan pada 270px dan hasil TikTok nyata; gunakan `clamp()`/token skala, bukan `transform: scale()` pada seluruh HUD.
- Foto LIVE saja tidak membuktikan ukuran DOM atau kualitas suara karena ada penskalaan/kompresi platform. Perlu rekaman simulator terukur dan UAT LIVE/OBS sebelum menyatakan hasil final.
- Target ini adalah tata teks Warung Bakso (`P13`). Rencana komentar pelanggan dan keluar manual (`P12`) tetap terpisah; balon baru dari P12 kelak harus mengikuti batas dan hirarki teks yang sama.

**Langkah berikutnya:** mulai Fase A di branch terpisah. Lulus bila batas kanopi terukur dan semua kondisi baseline punya angka lebar/overlap, lalu implementasikan Fase B bertahap.

## 6. Hasil implementasi lokal, 27 Desember 2026

- **Fase A–D:** `shop-text-bounds.ts` mengukur kanopi kamera default dan mengirim batas ke CSS. Pada bidang 591×1051, kanopi ≈378px dan batas teks ≈394px; tambahan tepat 16px. Kamera default dinaikkan arah pandangnya ke `y=2.8` agar papan nama terlihat di bawah slot banner. Chip V3 dibuat lebih rapat; pada pratinjau ≤320px baris aksi sekunder disembunyikan agar 13 nama tetap tampil. Hologram gift diperkecil menjadi maksimal 50% viewport dan dipusatkan di 42% tinggi frame, di bawah papan nama. Label aktor dijepit pada 21%–79%; plakat dan rail penutup mengikuti pusat proyeksi toko.
- **Fase C:** banner Like memakai “Pesta Like!” / “500 suka terkumpul”; CTA dan V4 pada layar sempit memakai frasa ringkas dengan angka utuh. `formatServeSpeech()` menjadi sumber naskah sajian yang sama untuk Neural dan fallback browser; caption tetap mengikuti audio aktif. Pemotongan nama panjang tetap disengaja pada nama, bukan angka atau perintah.
- **Fase E lokal:** `tests/shop-text-bounds.test.ts`, `tests/gift-safe-zone.test.ts`, dan `scripts/check-ui-symmetry.mjs` menguji rumus serta kotak DOM V3/V4/penutup pada 270, 591, 1080 px. `pnpm check`, `pnpm build`, `pnpm test` (322/322), `pnpm e2e`, audit Mock TikFinity (24/24), dan pemeriksaan screenshot lulus. Rekaman Mock TikFinity 30,000 detik ada di `recordings/warung-bakso/latest-mock-tikfinity.webm` dan diabaikan Git. Rekaman Playwright tanpa audio; tidak membuktikan keterbacaan komposit TikTok atau TTS di OBS.
- **Sisa UAT:** pemilik memeriksa komposit LIVE 9:16 dengan UI TikTok nyata, subtitle TTS beserta audio, dan keterbacaan chip V3 pada layar target. Lulus bila papan toko, header, banner, hologram, label dan area chat tidak saling menutup serta teks ucapan identik dengan suara.
