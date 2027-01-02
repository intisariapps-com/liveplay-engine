# Warung Bakso 06 — Modul 8: `BAYAR/KELUAR`, `DINE_AND_DASH` & 6 Animasi 3D Komedi

> **Sumber Kode:** `games/warung-bakso/dash-animation-config.ts`, `games/warung-bakso/payment-policy.ts`, `games/warung-bakso/play.ts`, `games/warung-bakso/types.ts`, `games/warung-bakso/viewer-store.ts`, `apps/renderer-warung-bakso/dash-animations.ts`, `apps/renderer-warung-bakso/index.ts`, `apps/dashboard/settings.tsx`
> **ID Spesifikasi:** `WB-MOD8-PAY`, `WB-PAY-WALK`, `WB-PAY-DIALOG`, `WB-GIFT-ENTRY`, `WB-MOD8-DASH`, `WB-MOD8-RESCUE` · PRD `P22`

---

## 1. State Machine Pembayaran (`EATING → WALK_TO_CHEF → PAYING → LEAVING`)

- **`EATING` (`paid = false`):** Durasi dapat diubah lewat Aturan Gameplay (`eatDurationSec`, bilangan bulat `5–60` detik). Nilai default efektif adalah `15` detik bila `queueS08` aktif dan `5` detik bila mati; NPC tetap 5 detik. Operator dapat mengganti durasi tanpa reset; pelanggan yang sedang makan mempertahankan timer yang sudah dimulai dan nilai baru berlaku pada pelanggan yang mulai makan berikutnya. Reminder S08 tetap hanya aktif bila `queueS08` aktif dan muncul pada 8/15 dari durasi (minimal 3 detik), sehingga default lama tetap mengingatkan pada detik ke-8.
- **Perintah bayar (`WB-PAY-WALK`):** Parser menerima `BAYAR`, variasi pemanjangan huruf, `BAYAL`, `PAY`, `PAYE`, `LUNAS`, `CASH`, `KASIR`, dan `BAYARIN` sebagai token utuh. Pelanggan harus sedang makan.
- **`WALK_TO_CHEF` (`2.0 dtk`):** Setelah perintah bayar valid, sistem menandai pembayaran dan mencatat `honest_pay_count +1`, lalu pelanggan meninggalkan kursi dan berjalan mengitari sisi luar meja menuju area depan konter. Jalur memakai waypoint supaya tidak memotong meja/gerobak.
- **`PAYING` (`1.8 dtk`):** Pelanggan berhenti di depan koki, menghadap koki, lalu koki memilih ucapan `PAY_HONEST` dari bank SQLite S.A.N.J.U.N.G. dan TTS memakai alur audio aktif. Kategori bayar tetap aktif walau sakelar dialog V5 dimatikan; toggle audio TTS tetap mengendalikan pemutaran. Jika percobaan ucapan tertahan, fase ini mencoba lagi saat giliran pelanggan diproses. Setelah pose bayar selesai pelanggan masuk `LEAVING`.
- **Bank bayar (`WB-PAY-DIALOG`):** Minimal 100 template `PAY_HONEST` berbeda ditambahkan sebagai seed ber-ID unik ke `dialogue-seed.ts`. `dialogue-store.ts` memasukkannya dengan `INSERT OR IGNORE`, sehingga seed baru ditambahkan saat bank SQLite dimulai dan dialog operator yang sudah ada tetap dipertahankan. Tidak ada reset database.
- Gift saat `EATING` hanya menandai pesanan sudah dibayar sesuai logika lama; event itu tidak memicu animasi jalan ke koki.
- **`DINE_AND_DASH` (`3.5 dtk`):** Dipicu saat pelanggan mengetik `KELUAR` / `KABUR` ketika `paid === false`, atau saat timer `EATING` habis pada mode `STRICT_PAY` (atau 35% probabilitas pada `GRACE_DASH`) selama gaya pose tidak `off`. Gaya pose Dashboard dapat memilih `random` (default, memilih enam kunci pose tanpa mengulang pose sebelumnya), salah satu dari enam kunci pose secara spesifik, atau `off`. `off` membuat pelanggan keluar normal tanpa pose, insiden kabur, atau penalti reputasi; pada timeout `STRICT_PAY`/roll `GRACE_DASH` hasilnya juga keluar normal. Gaya pose spesifik menentukan `dashAnim` di snapshot dan merekam kunci yang sama ke `payment_incidents`. Animasi dasar dan gerak terperinci tercantum di bagian 3.
- **3 Mode `auto_timeout_mode` (tanpa memacetkan meja; gaya pose `off` tetap keluar normal):**
  1. `NEUTRAL_LEAVE` (default aman): habis waktu → `LEAVING` normal.
  2. `GRACE_DASH`: habis waktu → 65% `LEAVING` normal, 35% `DINE_AND_DASH` animasi ringan.
  3. `STRICT_PAY`: habis waktu saat `paid === false` → langsung `DINE_AND_DASH`.

## 2. Gift Rescue & Clean Record (100% FYP-Safe)

- **Gift Rescue:** Jika penonton lain mengirim Gift saat ada pelanggan dalam fase `DINE_AND_DASH`, aksi kabur langsung dihentikan menjadi selebrasi traktiran, mencatat insiden `RESCUED_BY_OTHER`, dan pelanggan keluar dengan gembira.
- **Clean Record:** Jika pelanggan berstatus `BURONAN` mengirim Gift (berapapun koinnya), `unpaid_bowls` di-reset ke `0` dan status `BURONAN` dicabut menjadi `NETRAL` (atau `TELADAN` bila memenuhi syarat).
- **Guardrail Anti-Shadowban:** Seluruh kalimat TTS `DINE_AND_DASH`, `BURONAN_RETURN`, `BURONAN_REDEEM`, dan `DASH_RESCUE` wajib bergaya komedi hiburan — dilarang keras memuat paksaan gift/koin.

## 3. Katalog 6 Animasi 3D Komedi (`apps/renderer-warung-bakso/dash-animations.ts`)

1. `CHEF_LADLE_CHASE` — Ayunan badan dan kaki zig-zag panik.
2. `SLIP_FALL` — Badan miring bergoyang seolah terpeleset.
3. `DISHWASH_PENALTY` — Kedua tangan bergerak cepat seperti menggosok.
4. `SNEAK_SPOTLIGHT` — Badan condong dan tangan bergerak pelan seperti mengendap.
5. `LEFT_SHOE_DASH` — Ayunan badan terpincang.
6. `PET_CHASE` — Badan melompat berulang dengan tangan terangkat.
- Enam pose di atas menggerakkan rig karakter melalui `apps/renderer-warung-bakso/dash-animations.ts`; pose tidak menambahkan objek fisik centong, mangkuk, lampu sorot, sandal, atau kucing. Efek properti 3D tambahan memerlukan implementasi dan SRS terpisah sebelum ditampilkan sebagai kemampuan UI.
- **Sinkronisasi Snapshot → Renderer 3D (`apps/renderer-warung-bakso/index.ts`):** Renderer wajib menyalin `p.dashAnim` dan `p.reputationBadge` dari snapshot ke objek karakter `v` setiap pembaruan, memutar animasi sesuai `v.dashAnim`, serta menempelkan label `⭐ Teladan` / `🚨 BURONAN` (`formatReputationBadgeLabel`) pada nameplate `v.label`.

## 4. Persistensi SQLite Khusus Warung Bakso (`settings.db`)

- Kolom tambahan di `viewer_profiles`: `honest_pay_count`, `dine_dash_count`, `unpaid_bowls`.
- Tabel `dash_animations(anim_key PK, weight, enabled, last_played_at)`.
- Tabel `payment_incidents(id PK, game_id, source, session_id, user_id, incident_type, anim_key, rescuer_user_id, occurred_at)`.
- **Kontrol Dashboard (`settings.tsx`, `workspace.tsx`):** Menyediakan `eatDurationSec` (`5–60` detik), `autoTimeoutMode`, serta `dashAnimationMode` (`random`, enam pose khusus, `off`). `dashAnimsEnabled` lama tetap dibaca untuk kompatibilitas preset: `false` tampil sebagai `off`; nilai baru memakai enum pose. Pengaturan tersimpan tanpa reset dan langsung memperbarui preset operator. Tombol **Reset Kuota Sesi** (`POST /api/viewer/quota/reset`) tetap di Database Penonton.

## 5. Urutan Masuk dan Adegan Gift (`WB-GIFT-ENTRY`)

- Setiap gift yang diterima mengaitkan adegan dengan identitas sumber dan ID pengirim. Jika pengirim belum direpresentasikan, sistem membuat karakter presentasi sementara (`giftGuest`) yang masuk lewat jalur spawn; karakter ini tidak dihitung sebagai pelanggan layanan, tidak mengambil kursi, dan tidak menerima pesanan gratis.
- Adegan gift menunggu karakter keluar dari `SPAWN`/`WALK_TO_QUEUE`. Saat adegan mulai, karakter pengirim bergerak ke area tengah panggung, termasuk VIP yang sedang duduk; efek gift katalog atau efek wave mengikuti adegan pengirim. Setelah adegan, VIP kembali ke kursinya dan guest sementara keluar. Gift diantrekan FIFO dan kapasitas antrean tetap 20; receipt memperlihatkan status `queued` hingga adegan mulai.
- Karakter presentasi sementara keluar sesudah adegan gift terakhirnya. Jika penonton mengirim komentar/interaksi pelanggan selama hadir, karakter dipromosikan menjadi pelanggan biasa dan mengikuti aturan gameplay yang ada.
- Enam gift unggulan memakai aturan sesi VIP: T1–T6 menambah 30/60/90/180/300/600 detik per unit, saldo maksimal 30 menit. Karakter VIP langsung menuju kursi kosong atau menunggu FIFO. Gift VIP tidak memberi order/mangkuk gratis; gift non-unggulan memakai adegan presentasi sementara bagi pengirim yang belum menjadi pelanggan. Alur efek tidak menggandakan hitungan akses.
