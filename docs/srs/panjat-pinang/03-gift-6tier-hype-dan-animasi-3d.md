# 03 · Gift, hype, dan adegan komedi 3D (P19)

## Keputusan produk

Pertahankan **dua lapis yang sudah aktif**: gift yang dikenali dapat memicu adegan langsung menurut tier/fase, sementara setiap gift juga menyumbang energi bersama untuk ledakan lima level. Ledakan hype dapat mengambil prioritas atas adegan key gift; jadi efek visual spesifik tidak selalu muncul. Menghapus salah satunya sekarang akan mencampur perubahan aturan dengan standarisasi tampilan. Komentar tetap gratis. Tier koin adalah klasifikasi efek game, bukan harga LIVE yang telah diverifikasi.

## Aktif di dasar branch

`gifts.ts` berisi 14 key (6 Helper, 8 Troll), resolver ID/alias dan fallback `unknown`; `play.ts` mengisi hype, mengatur antrean/skor/fisika, dan menyiarkan `activeGift`. `hype-tank.ts` memiliki lima ambang, `overflowBank`, lock finale, `likeCount` **sisa menuju milestone**, dan sejak `3.2.1` `totalLikes` **kumulatif sesi** yang tidak di-reset saat milestone/wave. `totalLikes` ditambahkan pada snapshot hype tanpa mengubah envelope WS v1; Dashboard menampilkannya terpisah. Carry poin Like per penonton **belum aktif**. `apps/renderer-panjat/index.ts` memicu prop komedi, partikel, kamera, dan SFX per key; Jari Hati kini memiliki lingkar kapur 3D sementara yang berputar dan hilang. Katalog bersama 46 gift/6 tier belum ada pada `origin/main`; klaim cakupan 46/46 tidak sah di branch ini.

## Menu gift dan antrean aktif di branch `panjat-pinang`

Dashboard mengelompokkan **14 konsep gift simulator** menjadi Bantu (6) dan Gimik & ganggu (8). `panjatGiftDisplayAction` menyesuaikan deskripsi dengan mode aktif: pada `v2-hype`, gift non-signature dengan total event di bawah 10 koin memberi tiket antre, dorongan kecil saat pendakian, dan energi bersama. Petir/Es Krim termasuk: visualnya gangguan, tetapi aturan tier saat ini justru mendorong pemanjat. Cabai, Donat, Corgi adalah signature langsung. Gift lain dapat menampilkan efek menurut key bila tidak digantikan ledakan hype. Label menu tidak menjanjikan setiap prop selalu muncul pada setiap fase. Alat tes 14 gift berurutan dilipat di Dashboard, bukan menu penonton.

Jalur VIP `v2-hype` berlaku untuk **total koin event aktual ≥10**, dengan 2 slot VIP dari 8 slot aktif; angka koin konsep simulator bukan katalog atau harga TikTok LIVE akun pemilik. VIP berarti prioritas antrean dan pelindung, bukan jaminan urutan #1 atau menang. Follow/Share tetap fast-track reguler. `v1-legacy` tetap tersedia dengan tiket khusus Rose/Parfum; logika/skor/alias tidak diubah dalam fase menu ini. Alasan dan batas inferensi riset ada di [memo bukti](../../plans/panjat-pinang-menu-evidence.md).

## Storyboard respons yang harus tetap terbaca tanpa suara

| Beat | Trigger aktif | Siluet/gerak utama | Dampak yang harus terbaca |
|---|---|---|---|
| Tiket & kapur | Rose, Coffee, Jari Hati, Parfum | Nama antrean/aura; debu putih/emas dari kaki pemanjat | Daftar/VIP atau cengkeraman pulih |
| Dorongan besar | Money Gun, Galaxy | Tangga/roket atau lintasan naik ke puncak; kamera mengikuti, lalu kembali | Tinggi bertambah/puncak; tidak sekadar konfeti |
| Gangguan kecil | Cabai, Petir, Es Krim | Muka merah/asap, hentakan kuning, beku biru; tubuh bereaksi | Cabai mengganggu; Petir/Es Krim 1 koin pada V3 justru dorong kecil. Kontras ini perlu ditinjau sebagai aturan terpisah, bukan disamarkan oleh menu. |
| Kekacauan | Donat, Topi, Kacamata, Corgi | Oli menetes, angin memutar, orbit, tabrak Corgi; kamera kembali aman | Oli/cliffhanger/rotasi terbaca tanpa kehilangan subjek |
| Perayaan | Confetti, hype Lv.1–5, summit | Eskalasi warna, sorak, hadiah fiktif di puncak, lalu handover | Penonton tahu siapa memicu dan siapa juara |

Sebagian prop/partikel/SFX sudah aktif, tetapi **kesepadanan penuh storyboard belum diuji**. Fase animasi target: antisipasi singkat → aksi sebab-akibat → label hasil → kembali ke kamera normal; tidak mengunci input atau menutupi instruksi. Tiap `activeGift.eventId` hanya memicu sekali. Gift beruntun, reset, pause, dan kualitas rendah harus diuji agar efek tidak hilang atau menggantung.

## Gap yang dikerjakan kemudian

Petakan katalog 46 gift ke 14 adegan hanya setelah katalog dan ID/alias sumber tersedia di branch ini; tes harus memverifikasi setiap entri, termasuk unknown. Tambahkan carry poin per penonton (`15+20+15=50` like → satu poin) pada fase terpisah tanpa mengubah aturan gift secara diam-diam. Katalog/harga akun target memerlukan verifikasi operator; jangan menyebutnya resmi sebelum itu.
