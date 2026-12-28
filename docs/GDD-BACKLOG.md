# Warung Bakso Nusantara • Ide hiburan penonton

**S07 · Tugas terakhir setelah fase 9 · Ditunda**

Pemilik ingin menjaga permainan tetap sederhana. Simpan ide ini untuk ditinjau setelah pekerjaan utama selesai. Jangan menjadwalkan implementasi otomatis atau memasukkan ide ini ke syarat kelulusan UAT. Semua contoh perintah, angka dan hadiah di bawah merupakan usulan yang bisa diubah atau dibatalkan.

## Titik awal

Di beta pertama, penonton mengetik `bakso` atau `bakso 1`. Jika diterima, karakter muncul, antre, memesan, menerima makanan, duduk dan makan. Pemain mendapat satu poin per pesanan yang selesai dan bisa memesan kembali setelah keluar. Like memengaruhi uap, follow menyalakan lampu dan gift akhir memicu hujan bakso. JOIN dan SHARE belum memberi efek. Integrasi TikFinity masih eksperimental. Lihat [SRS](SRS.md) untuk kontrak dan [STATUS](STATUS.md) untuk hasil pengujian.

## Pertanyaan untuk ditinjau nanti

**Bagaimana penonton tahu pesanan mereka diterima?** Dalam [uji beban](PERFORMANCE.md) dengan 1.000 komentar selama satu menit, 45 pesanan masuk dan 955 ditolak karena 30 tempat aktif penuh. Pertimbangkan umpan balik singkat saat penuh, posisi antrean lewat `status`, atau perkiraan giliran. Antrean virtual perlu batas waktu dan kapasitas. Ukur waktu tunggu sebelum menambah loket, rotasi pemain atau kegiatan di ruang tunggu. Antrean lebih panjang saja tidak mempercepat pelayanan.

**Apa yang menarik bagi penonton yang tidak ikut bermain?** Pertimbangkan kejadian lucu singkat yang terlihat tanpa membaca chat. Jaga agar instruksi bermain, nama dan skor tetap terbaca di layar ponsel saat antarmuka TikTok muncul.

## Pilihan interaksi

| Momen | Contoh masukan | Respons yang diusulkan |
|---|---|---|
| Masuk LIVE | JOIN jika tersedia | Sambutan terbatas dan petunjuk gratis. Karakter baru muncul setelah pemain memesan. |
| Menunggu | `joget`, `dadah`, `lompat`, `lapar`, `marah`, `duduk`, `foto` | Animasi singkat dengan jeda antaraksi. Posisi antrean tetap. |
| Memesan | `urat`, `telur`, `mercon`, `jumbo`, `mie`, `es teh`, `pedas 5` | Pilihan menu dengan ekspresi khas. Bakso mercon membuat karakter kepedasan, es teh memberi efek dingin. |
| Dilayani | Pesanan siap | Penjual menyiapkan mangkuk, menyebut nama dan menu melalui dialog yang dimoderasi. TTS opsional. |
| Makan | Menu pilihan | Meniup kuah, menyeruput, menangis karena sambal, kekenyangan, tertidur atau menari. |
| Bertemu | `sapa @budi`, `tos @budi`, `duduk @budi`, `joget @budi`, `foto @budi` | Interaksi antarkarakter. Minta persetujuan untuk aksi bersama dan batasi pengulangan. |
| Bermain bersama | `traktir @budi`, `tantang @budi` | Traktiran melalui koin virtual atau undangan mini-game yang bisa ditolak. |
| Kembali | `profil`, `saldo`, `koleksi`, `toko`, `beli topi`, `pakai topi` | Tampilkan avatar, gelar, rekor, kunjungan dan aksesori. |

## Perkembangan pemain dan koleksi

- Pertahankan ciri avatar seperti pakaian, rambut dan aksesori jika identitas pemain stabil dan kebijakan retensi serta penghapusan data sudah ditetapkan.
- Contoh gelar berdasarkan level meliputi Pelanggan Baru (1), Pelanggan Setia (5), Pecinta Bakso (10), Raja Sambal (15), Sultan Bakso (20), Juragan Bakso (30), Legenda Bakso (50) dan Dewa Bakso (100).
- Contoh setelah makan adalah 10 XP, 5 koin dan satu mangkuk tercatat. Contoh bonus koin untuk kunjungan harian 10, misi 20, acara 15, kemenangan mini-game 30 dan naik level 50.
- Contoh harga kosmetik dalam koin meliputi topi 50, kacamata 100, batik 150, helm 200, kostum ayam 500, kostum bakso 750 dan motor klasik 1.000.
- Pertahankan akses bermain gratis. Koin tidak dapat diuangkan. Hindari taruhan, pengeluaran tanpa persetujuan dan keuntungan kompetitif dari gift.

## Hiburan komunitas

| Pemicu | Ide visual atau kegiatan |
|---|---|
| Target like | Kompor (500), lampu dekorasi (1.000), penjual berjoget (2.500), efek bersama (5.000), festival (10.000), pesta (25.000), parade (50.000), perayaan kota (100.000). Sesuaikan skala dengan jumlah penonton. |
| Follow dan share | Ucapan terima kasih, balon, kembang api kecil, kendaraan promosi atau pergantian dekorasi. |
| Gift | Rose memicu hujan bakso, Heart memunculkan hati, Coffee mempercepat animasi penjual, Donut menggelinding, Sunglasses mengubah aksesori, Motor atau Car datang, Galaxy mengubah langit, Lion memesan bakso dan Universe memicu perayaan. Verifikasi katalog, ID dan kebijakan platform dahulu. |
| Saat sepi | Kucing mencuri bakso, ayam masuk, hujan, mati lampu, ojek datang, mangkuk tumpah, polisi memesan, UFO mengangkat bakso, sambal meledak, sapi lewat, hantu lapar atau dinosaurus memesan jumbo. Batasi frekuensi dan pertahankan pesanan aktif. |
| Mini-game | `lomba` membuka pendaftaran lomba makan, tantangan pedas, tebak jumlah bakso atau voting menu dengan angka 1–3. Batasi input per pemain dan berikan kesempatan setara. |

## Dunia dan tampilan LIVE

Contoh siklus 30 menit, dengan perubahan cahaya pagi, siang, sore, malam dan tengah malam.

| Menit | Suasana |
|---|---|
| 0–5 | Warung buka, pelanggan datang dan memesan |
| 5–10 | Kucing mencuri bakso, lalu voting menu |
| 10–15 | Tantangan pedas dan suasana sore |
| 15–20 | Festival komunitas dan lomba makan |
| 20–25 | Lampu malam dan kedatangan UFO |
| 25–30 | Papan peringkat, perkembangan warung dan pergantian siklus |

Jumlah pesanan bersama bisa mengembangkan gerobak menjadi tenda, warung permanen, restoran, restoran mewah dan kerajaan bakso. Susun peringkat dan target komunitas di atas, aksi warung di tengah dan petunjuk bermain di area aman di atas kolom komentar. Periksa keterbacaan pada ponsel.

## Cara menutup tugas ini

1. Setelah fase 9, tinjau bukti UAT. Catat masalah nyata yang ingin diatasi, misalnya pemain tidak tahu apakah pesanan masuk.
2. Pilih paling banyak satu percobaan sederhana atau arsipkan seluruh ide. Urutan lama Beta 2–9 tidak menjadi jadwal rilis.
3. Jika ada ide terpilih, buat tugas terpisah dengan ukuran keberhasilan dan uji penerimaan. Pertimbangkan pemakaian ulang profil, level, koleksi, emote, peringkat, voting dan acara di game balapan atau arena hanya bila ada kebutuhan konkret.
4. Catat keputusan dan alasannya di STATUS. Tugas peninjauan selesai meskipun tidak ada fitur yang dipilih.

## TODO Evaluasi Chat Alami (28 Des 2026)

Temuan anonim dari log LIVE `mode=tikfinity` (150 chat berstatus `outcome: other`, tanpa identitas penonton):

- [ ] **Evaluasi & tambah trigger menu minuman/sampingan**: banyak penonton mengetik `es teh` (termasuk `mw es teh`, `es teh hangat 1`), `es krim` / `eskrim` (termasuk `mau eskrim`), dan `coffee 1` namun belum dikenali sebagai pesanan.
- [ ] **Evaluasi chat ajakan pendek**: kata `aku`, `aku mau`, `mau`, `beli` sering muncul tanpa nama menu—pertimbangkan respons ramah/petunjuk singkat (bukan otomatis membuat pesanan) jika tidak memicu spam.
- [ ] **Evaluasi kata pemicu hiburan**: `cabai` dan `kucing` muncul berulang dan selaras dengan ide tantangan pedas / acara saat sepi di atas.
- **Syarat sebelum dikerjakan**: pastikan tidak mengganggu alur utama `bakso`/`bakso 1`, jaga kesederhanaan, dan tetap lolos audit interaksi mock TikFinity (`24/24`).
