# 03 · Gift, hype, dan adegan komedi 3D (P19)

## Keputusan produk

Pertahankan **dua lapis yang sudah aktif**: efek gift yang dikenali terjadi langsung, sementara setiap gift juga menyumbang energi bersama untuk ledakan lima level. Ini bukan pilihan biner “efek langsung atau energi bersama”; menghapus salah satunya sekarang akan mencampur perubahan aturan dengan standarisasi tampilan. Komentar tetap gratis. Tier koin adalah klasifikasi efek game, bukan harga LIVE yang telah diverifikasi.

## Aktif di dasar branch

`gifts.ts` berisi 14 key (6 Helper, 8 Troll), resolver ID/alias dan fallback `unknown`; `play.ts` mengisi hype, mengatur antrean/skor/fisika, dan menyiarkan `activeGift`. `hype-tank.ts` memiliki lima ambang, `overflowBank`, lock finale, `likeCount` **sisa menuju milestone**, dan sejak `3.2.1` `totalLikes` **kumulatif sesi** yang tidak di-reset saat milestone/wave. `totalLikes` ditambahkan pada snapshot hype tanpa mengubah envelope WS v1; Dashboard menampilkannya terpisah. Carry poin Like per penonton **belum aktif**. `apps/renderer-panjat/index.ts` memicu prop komedi, partikel, kamera, dan SFX per key; Jari Hati kini memiliki lingkar kapur 3D sementara yang berputar dan hilang. Katalog bersama 46 gift/6 tier belum ada pada `origin/main`; klaim cakupan 46/46 tidak sah di branch ini.

## Storyboard respons yang harus tetap terbaca tanpa suara

| Beat | Trigger aktif | Siluet/gerak utama | Dampak yang harus terbaca |
|---|---|---|---|
| Tiket & kapur | Rose, Coffee, Jari Hati, Parfum | Nama antrean/aura; debu putih/emas dari kaki pemanjat | Daftar/VIP atau cengkeraman pulih |
| Dorongan besar | Money Gun, Galaxy | Tangga/roket atau lintasan naik ke puncak; kamera mengikuti, lalu kembali | Tinggi bertambah/puncak; tidak sekadar konfeti |
| Gangguan kecil | Cabai, Petir, Es Krim | Muka merah/asap, hentakan kuning, beku biru; tubuh bereaksi | Turun/terhenti dengan sebab yang terlihat |
| Kekacauan | Donat, Topi, Kacamata, Corgi | Oli menetes, angin memutar, orbit, tabrak Corgi; kamera kembali aman | Oli/cliffhanger/rotasi terbaca tanpa kehilangan subjek |
| Perayaan | Confetti, hype Lv.1–5, summit | Eskalasi warna, sorak, hadiah fiktif di puncak, lalu handover | Penonton tahu siapa memicu dan siapa juara |

Sebagian prop/partikel/SFX sudah aktif, tetapi **kesepadanan penuh storyboard belum diuji**. Fase animasi target: antisipasi singkat → aksi sebab-akibat → label hasil → kembali ke kamera normal; tidak mengunci input atau menutupi instruksi. Tiap `activeGift.eventId` hanya memicu sekali. Gift beruntun, reset, pause, dan kualitas rendah harus diuji agar efek tidak hilang atau menggantung.

## Gap yang dikerjakan kemudian

Petakan katalog 46 gift ke 14 adegan hanya setelah katalog dan ID/alias sumber tersedia di branch ini; tes harus memverifikasi setiap entri, termasuk unknown. Tambahkan carry poin per penonton (`15+20+15=50` like → satu poin) pada fase terpisah tanpa mengubah aturan gift secara diam-diam. Katalog/harga akun target memerlukan verifikasi operator; jangan menyebutnya resmi sebelum itu.
