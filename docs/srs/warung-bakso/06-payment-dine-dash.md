# Warung Bakso 06 — Modul 8: `BAYAR/KELUAR`, `DINE_AND_DASH` & 6 Animasi 3D Komedi

> **Sumber Kode:** `games/warung-bakso/payment-policy.ts`, `games/warung-bakso/play.ts`, `games/warung-bakso/types.ts`, `games/warung-bakso/viewer-store.ts`, `apps/renderer/dash-animations.ts`, `apps/renderer/index.ts`, `apps/dashboard/games/warung-bakso/workspace.tsx`  
> **ID Spesifikasi:** `WB-MOD8-PAY`, `WB-PAY-WALK`, `WB-PAY-DIALOG`, `WB-GIFT-ENTRY`, `WB-MOD8-DASH`, `WB-MOD8-RESCUE` · PRD `P22`

---

## 1. State Machine Pembayaran (`EATING → WALK_TO_CHEF → PAYING → LEAVING`)

- **`EATING` (`paid = false`):** Pelanggan makan di meja (`15 dtk` pada `queueS08` / `5 dtk` non-S08). Pada detik ke-8 `queueS08`, reminder berbunyi natural: *"yuk ketik BAYAR biar sopan—atau ketik KELUAR kalau berani kabur!"*.
- **Perintah bayar (`WB-PAY-WALK`):** Parser menerima `BAYAR`, variasi pemanjangan huruf, `BAYAL`, `PAY`, `PAYE`, `LUNAS`, `CASH`, `KASIR`, dan `BAYARIN` sebagai token utuh. Pelanggan harus sedang makan.
- **`WALK_TO_CHEF` (`2.0 dtk`):** Setelah perintah bayar valid, sistem menandai pembayaran dan mencatat `honest_pay_count +1`, lalu pelanggan meninggalkan kursi dan berjalan mengitari sisi luar meja menuju area depan konter. Jalur memakai waypoint supaya tidak memotong meja/gerobak.
- **`PAYING` (`1.8 dtk`):** Pelanggan berhenti di depan koki, menghadap koki, lalu koki memilih ucapan `PAY_HONEST` dari bank SQLite S.A.N.J.U.N.G. dan TTS memakai alur audio aktif. Kategori bayar tetap aktif walau sakelar dialog V5 dimatikan; toggle audio TTS tetap mengendalikan pemutaran. Jika percobaan ucapan tertahan, fase ini mencoba lagi saat giliran pelanggan diproses. Setelah pose bayar selesai pelanggan masuk `LEAVING`.
- **Bank bayar (`WB-PAY-DIALOG`):** Minimal 100 template `PAY_HONEST` berbeda ditambahkan sebagai seed ber-ID unik ke `dialogue-seed.ts`. `dialogue-store.ts` memasukkannya dengan `INSERT OR IGNORE`, sehingga seed baru ditambahkan saat bank SQLite dimulai dan dialog operator yang sudah ada tetap dipertahankan. Tidak ada reset database.
- Gift saat `EATING` hanya menandai pesanan sudah dibayar sesuai logika lama; event itu tidak memicu animasi jalan ke koki.
- **`DINE_AND_DASH` (`3.5 dtk`):** Dipicu saat pelanggan mengetik `KELUAR` / `KABUR` ketika `paid === false`, atau saat timer `EATING` habis pada mode `STRICT_PAY` (atau 35% probabilitas pada `GRACE_DASH`). Memilih 1 dari 6 animasi 3D komedi secara acak berbobot tanpa mengulang `last_played_anim`, mencatat `dine_dash_count +1`, `unpaid_bowls +1`, serta `payment_incidents`. Mencapai `>= 3` kabur menetapkan `reputation_status = 'BURONAN'`.
- **3 Mode `auto_timeout_mode` (tanpa memacetkan 4 meja):**
  1. `NEUTRAL_LEAVE` (default aman): habis waktu → `LEAVING` normal.
  2. `GRACE_DASH`: habis waktu → 65% `LEAVING` normal, 35% `DINE_AND_DASH` animasi ringan.
  3. `STRICT_PAY`: habis waktu saat `paid === false` → langsung `DINE_AND_DASH`.

## 2. Gift Rescue & Clean Record (100% FYP-Safe)

- **Gift Rescue:** Jika penonton lain mengirim Gift saat ada pelanggan dalam fase `DINE_AND_DASH`, aksi kabur langsung dihentikan menjadi selebrasi traktiran, mencatat insiden `RESCUED_BY_OTHER`, dan pelanggan keluar dengan gembira.
- **Clean Record:** Jika pelanggan berstatus `BURONAN` mengirim Gift (berapapun koinnya), `unpaid_bowls` di-reset ke `0` dan status `BURONAN` dicabut menjadi `NETRAL` (atau `TELADAN` bila memenuhi syarat).
- **Guardrail Anti-Shadowban:** Seluruh kalimat TTS `DINE_AND_DASH`, `BURONAN_RETURN`, `BURONAN_REDEEM`, dan `DASH_RESCUE` wajib bergaya komedi hiburan — dilarang keras memuat paksaan gift/koin.

## 3. Katalog 6 Animasi 3D Komedi (`apps/renderer/dash-animations.ts`)

1. `CHEF_LADLE_CHASE` — Lari zig-zag dikejar koki bawa centong kuah.
2. `SLIP_FALL` — Terpeleset kuah + bintang berputar di atas kepala.
3. `DISHWASH_PENALTY` — Ditarik ke samping gerobak cuci mangkok + gelembung sabun 3D.
4. `SNEAK_SPOTLIGHT` — Jalan jinjit ketahuan lampu sorot merah + sirine lucu.
5. `LEFT_SHOE_DASH` — Kabur ngebut meninggalkan 1 sandal 3D di dekat meja.
6. `PET_CHASE` — Dikejar kucing/satpam warung 3D sampai tepi layar.
- **Sinkronisasi Snapshot → Renderer 3D (`apps/renderer/index.ts`):** Renderer wajib menyalin `p.dashAnim` dan `p.reputationBadge` dari snapshot ke objek karakter `v` setiap pembaruan, memutar animasi sesuai `v.dashAnim`, serta menempelkan label `⭐ Teladan` / `🚨 BURONAN` (`formatReputationBadgeLabel`) pada nameplate `v.label`.

## 4. Persistensi SQLite Khusus Warung Bakso (`settings.db`)

- Kolom tambahan di `viewer_profiles`: `honest_pay_count`, `dine_dash_count`, `unpaid_bowls`.
- Tabel `dash_animations(anim_key PK, weight, enabled, last_played_at)`.
- Tabel `payment_incidents(id PK, game_id, source, session_id, user_id, incident_type, anim_key, rescuer_user_id, occurred_at)`.
- **Kontrol Dashboard (`workspace.tsx`):** Menyediakan pemilih `autoTimeoutMode`, toggle `dashAnimsEnabled`, dan tombol **Reset Kuota Sesi** (`POST /api/viewer/quota/reset`).

## 5. Urutan Masuk dan Adegan Gift (`WB-GIFT-ENTRY`)

- Setiap gift yang diterima mengaitkan adegan dengan identitas sumber dan ID pengirim. Jika pengirim belum direpresentasikan, sistem membuat karakter presentasi sementara (`giftGuest`) yang masuk lewat jalur spawn; karakter ini tidak dihitung sebagai pelanggan layanan, tidak mengambil kursi, dan tidak menerima pesanan gratis.
- Adegan gift menunggu karakter keluar dari `SPAWN`/`WALK_TO_QUEUE`. Saat adegan mulai, karakter pengirim bergerak ke area tengah panggung, termasuk VIP yang sedang duduk; efek gift katalog atau efek wave mengikuti adegan pengirim. Setelah adegan, VIP kembali ke kursinya dan guest sementara keluar. Gift diantrekan FIFO dan kapasitas antrean tetap 20; receipt memperlihatkan status `queued` hingga adegan mulai.
- Karakter presentasi sementara keluar sesudah adegan gift terakhirnya. Jika penonton mengirim komentar/interaksi pelanggan selama hadir, karakter dipromosikan menjadi pelanggan biasa dan mengikuti aturan gameplay yang ada.
- Enam gift unggulan memakai aturan sesi VIP: T1–T6 menambah 30/60/90/180/300/600 detik per unit, saldo maksimal 30 menit. Karakter VIP langsung menuju kursi kosong atau menunggu FIFO. Gift VIP tidak memberi order/mangkuk gratis; gift non-unggulan memakai adegan presentasi sementara bagi pengirim yang belum menjadi pelanggan. Alur efek tidak menggandakan hitungan akses.
