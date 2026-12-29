# Warung Bakso 06 — Modul 8: `BAYAR/KELUAR`, `DINE_AND_DASH` & 6 Animasi 3D Komedi

> **Sumber Kode:** `games/warung-bakso/payment-policy.ts`, `games/warung-bakso/play.ts`, `games/warung-bakso/types.ts`, `games/warung-bakso/viewer-store.ts`, `apps/renderer/dash-animations.ts`, `apps/renderer/index.ts`, `apps/dashboard/games/warung-bakso/workspace.tsx`  
> **ID Spesifikasi:** `WB-MOD8-PAY`, `WB-MOD8-DASH`, `WB-MOD8-RESCUE`

---

## 1. State Machine Pembayaran (`EATING → PAYING | DINE_AND_DASH → LEAVING`)

- **`EATING` (`paid = false`):** Pelanggan makan di meja (`15 dtk` pada `queueS08` / `5 dtk` non-S08). Pada detik ke-8 `queueS08`, reminder berbunyi natural: *"yuk ketik BAYAR biar sopan—atau ketik KELUAR kalau berani kabur!"*.
- **`PAYING` (`2.0 dtk`):** Dipicu saat pelanggan mengetik `BAYAR` / `LUNAS` atau mengirim Gift saat `EATING`. Mencatat `honest_pay_count +1`; mencapai `>= 5` menaikkan `reputation_status` menjadi **`TELADAN`**.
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

