# Plan Detail: Hapus Energi Tangki Hype Bersama & Fokus Energi Pribadi (`WB-VIP-ENERGY`)

> **Status:** Draft diskusi — menunggu review & keputusan pemilik sebelum menyentuh kode runtime.
> **Branch target:** `dev` (lanjutan dari `4f6fedc`).
> **Cakupan:** **Warung Bakso** (`warung-bakso`). Game `panjat-pinang` tetap terisolasi dan tidak diubah tanpa perintah terpisah.

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline*)

- Saat ini di **Warung Bakso** terdapat **2 sistem energi yang berjalan paralel**:
  1. **Energi Pribadi Per User (`user_session_energy` — SQLite, baru selesai di `4f6fedc`):**
     - Primary Key `(game_id, source, session_id, user_id)` → otomatis mulai **`0`** di setiap sesi baru.
     - Saat ini baru memetakan `LIKE` (`10 like = +1 energi`, `15 energi = 150 like` → memotong energi dan membuka **VIP `30 detik`**).
  2. **Energi Tangki Hype Bersama (`hype-tank.ts` / `HYPE_RULES_V41`):**
     - Menggabungkan energi seluruh penonton dalam 1 room (`GIFT +15/koin`, `FOLLOW +40`, `COMMENT +6`, `LIKE +25/milestone`) untuk memicu burst Level 1–5 (`100 / 300 / 700 / 1.500 / 3.000`), `overflowBank`, `FINALE_LOCK`, dan dropdown `⚡ Batas Overflow Hype (Anti-Spam Sultan)`.
- **Tujuan Perubahan:** Menghilangkan logika **gabungan 1 room (`HYPE_RULES_V41`)** agar seluruh mekanik energi di Warung Bakso **100% milik masing-masing penonton** (jelas, adil, mudah diaudit di database, dan tidak membingungkan antara 2 sistem energi).

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (< 1.000) | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| `games/warung-bakso/play.ts` | **999** | **1** | `-45` s/d `-70` baris (lebih ramping!) | Sangat Aman (~930) |
| `games/warung-bakso/hype-tank.ts` | 260 | 740 | Dihapus / disederhanakan penuh | Aman |
| `games/warung-bakso/hype-speech.ts` | 102 | 898 | `-40` baris (hapus `onSnipingCheck` Hype) | Aman (~62) |
| `games/warung-bakso/vip.ts` | 102 | 898 | `+25` baris (helper poin energi event) | Aman (~127) |
| `games/warung-bakso/viewer-store.ts` | 430 | 570 | `+15` baris (bila tambah helper event energi) | Aman (~445) |
| `games/warung-bakso/preset.ts` | 81 | 919 | `-5` baris (kompatibel mundur preset lama) | Aman (~76) |
| `apps/renderer/hud.ts` | 645 | 355 | `-35` baris (ganti bar Hype bersama) | Aman (~610) |
| `apps/dashboard/settings.tsx` | 482 | 518 | `-8` baris (hapus dropdown Overflow Hype) | Aman (~474) |
| `apps/dashboard/config.ts` | 224 | 776 | `-4` baris (`readLive`) | Aman (~220) |
| `packages/client/index.ts` | *(dicek sebelum edit)* | — | `-2` baris (opsional kompatibel `hype?:`) | Aman |

---

## 3. Arsitektur & Diagram Alur (Sesudah Hapus Hype Bersama)

```mermaid
flowchart LR
  subgraph Events["Event Masuk (Per User & Source)"]
    E1["LIKE"]
    E2["FOLLOW"]
    E3["COMMENT"]
    E4["SHARE / JOIN"]
    E5["GIFT (1 koin / besar)"]
  end
  Events -->|"Terisolasi (game_id, source, session_id, user_id)"| Energy["SQLite: user_session_energy (Mulai 0 tiap sesi)"]
  Energy -->|"Tercapai 15 energi"| VIP["VIP Meja +30 dtk (potong atomik 15 energi)"]
  E5 -->|"Gift langsung"| GiftFX["Animasi Gift Katalog + Poin Sultan (tanpa Tangki Wave)"]
```

### Peta Radius Dampak 6 Lapisan (`CHANGE-IMPACT-GATE`)
- **(a) Kontrak/Tipe:** `packages/client/index.ts` (`hype?:`), `games/warung-bakso/types.ts`, `games/warung-bakso/preset.ts`, `apps/dashboard/config.ts`.
- **(b) Server & Persistensi:** `games/warung-bakso/viewer-store.ts` (`user_session_energy`), `apps/server/database-routes.ts` (ekspor/impor + opsi tampil kolom energi di Dashboard).
- **(c) Klien/Transport:** Snapshot Warung Bakso tanpa ketergantungan Wave/Overflow (tetap aman bila klien lama membaca field opsional).
- **(d) Konsumen UI:** `apps/renderer/hud.ts` (bar Tangki Hype atas), `apps/dashboard/settings.tsx` (hapus dropdown `⚡ Batas Overflow Hype`).
- **(e) Paritas Multi-Game:** `panjat-pinang` **tidak disentuh** (tetap memakai `games/panjat-pinang/hype-tank.ts` miliknya sendiri).
- **(f) Tes & Dokumen:** `tests/hype-*.test.ts`, `tests/vip-user-energy.test.ts`, `tests/hud.test.ts`, `tests/warung-menu-book.test.ts`, `docs/srs/warung-bakso/*`, `docs/srs/09-database-sqlite.md`.

---

## 4. Keputusan Desain (Diperbarui Bertahap)

1. **Rumus Energi Pribadi Final (`user_session_energy`, reset `0` tiap sesi):**
   - **Target:** **`1.000 Energi` = `1× Akses Meja VIP 30 detik`** *(setara 1 Gift Rose / 1 koin; dipotong atomik `-1.000`, sisa energi tetap tersimpan).*
   - **Tabel Poin Per Event (Ditetapkan Pemilik):**
     | Event | Energi | Aturan / Anti-Spam | Maks per Sesi (per User) |
     | :--- | ---: | :--- | :--- |
     | **`GIFT` (1 koin / Rose)** | **`+1.000` / koin** | Langsung membuka VIP `+30 dtk` per unit | Tanpa batas |
     | **`FOLLOW` (pertama kali)** | **`+150`** | Anti-spam unfollow/refollow: **`1× seumur hidup per akun`** (dicek lewat `follow_bonus_at` / `viewer_profiles.follows`). Unfollow di luar sesi lalu follow lagi = **`+0`**. | `+150` (total seumur hidup) |
     | **Follower Lama (awal sesi)** | **`+10`** | Modal awal otomatis **`1× per sesi`** saat penonton terverifikasi `followStatus === 'following'` (dijaga flag `follower_bonus_given = 1`). | `+10` / sesi |
     | **`SHARE`** | **`+100`** | Cooldown per user (`30 dtk`) agar tidak spam | Tanpa batas / opsi cap `+300` |
     | **`COMMENT` (valid)** | **`+5`** | Trigger resmi game **atau** obrolan natural (`>= 3` huruf alfabet, bukan angka/emoji/tanda baca saja, tidak duplikat dalam `30 dtk`, cooldown **`1× / 5–10 dtk`** per user) | **Cap `+150`–`+250`** (`30–50` komentar) |
     | **`COMMENT` (random / duplikat)** | **`+0`** | `"p"`, `"."`, `"ok"`, angka acak di luar `1–6`, emoji saja, atau spam teks sama dalam `30 dtk` | `0` |
     | **`JOIN` (`member`)** | **`+2`** | Sekali saat pertama masuk sesi (`session_id` sama) | `+2` |
     | **`LIKE`** | **`+1` / like** | Tanpa cap; setiap tap dihitung utuh | Tanpa batas |
   - **Kriteria `COMMENT valid`:**
     - *Trigger game resmi:* order (`bakso`/`baso`/`pedas`/`jumbo`/`urat`/`komplit`/`1–4`), aksi/emote (`5`/`bersih`, `6`/`joget`, `lompat`, `mantap`), selesai makan (`bayar`/`pay`/`lunas`, `keluar`/`kabur`), gimmick & vote cuaca (`ngutang`/`kasbon`, `hujan`/`malam`/`pagi`).
     - *Obrolan natural:* minimal `3` huruf alfabet, bukan noise/angka acak/emoji saja, tidak duplikat dalam `30 dtk`, lolos cooldown `5–10 dtk`.
   - **Catatan kehadiran penonton:** TikFinity/TikTok tidak mengirim event `leave` maupun ping penonton pasif; `JOIN` (`member`) hanya dipakai 1× per sesi untuk bonus `+2`, sedangkan status aktif hanya memakai perkiraan timeout lokal.
   - **Dialog SQLite S.A.N.J.U.N.G. baru (SOP 5 Langkah — Zero Hardcode Speech):**
     - **`VIP_ENERGY_NEAR`** — memberi tahu penonton bahwa ia hampir mencapai `1.000` energi (`sub_intent: 'near_75'` pada `>= 750` energi, `'near_90'` pada `>= 900` energi; dipicu maks 1× per ambang per sesi dengan cooldown anti-spam). Placeholder: `{name}`, `{energy}`, `{remaining}`.
     - **`VIP_ENERGY_UNLOCK`** *(atau `VIP_ACCESS` `sub_intent: 'energy_opened'`)* — mengapresiasi penonton saat energi mencapai `1.000` dan membuka akses meja VIP `30 detik`.
     - Kategori lama **`SNIPING`** tidak lagi dipicu oleh Tangki Hype gabungan (baris SQLite tetap dibiarkan aman tanpa menghapus data kustom operator).
2. **Pengganti bar Tangki Hype 5-Level di bagian atas layar 9:16 (`apps/renderer/hud.ts`):**
   - **Opsi 1:** Hapus bar Tangki Hype sepenuhnya (layar 3D makin lega).
   - **Opsi 2:** Ganti dengan **bar ringkas progres sesi** (mis. Total Like Room resmi + jumlah VIP aktif / nama VIP terdekat).
3. **Animasi `chili / lightning / coffee / snow / giantbakso / tornado / antigrav / corgi / drone / galaxy`:**
   - Tetap dipicu langsung dari **Gift katalog (6-Tier)** & milestone VIP, hanya membuang pemicu otomatis dari **Wave Tangki Hype gabungan**.
4. **Pengganti dropdown `⚡ Batas Overflow Hype (Anti-Spam Sultan)` di Dashboard (`Aturan Gameplay (tanpa reset)`):**
   - **Ditetapkan pemilik:** diganti menjadi **2 opsi saja** (berlaku live tanpa reset, saldo SQLite dijeda bukan dihapus saat dimatikan):
     - **`Mode Energi (Aktif — VIP 1.000 Energi)`:** seluruh event organik (`LIKE`, `JOIN`, `COMMENT valid`, `SHARE`, `FOLLOW`) dan `GIFT` mengisi `user_session_energy`, memicu dialog `VIP_ENERGY_NEAR` / `VIP_ENERGY_UNLOCK`, dan membuka **VIP `30 detik`** di `1.000` energi.
     - **`Mode Non-Energi (VIP Khusus Gift)`:** akumulasi energi organik & dialog `VIP_ENERGY_NEAR` / `VIP_ENERGY_UNLOCK` dimatikan; akses **VIP `30 detik`** hanya dibuka lewat **Gift** (`1 koin` / Rose dan seterusnya). Order biasa `bakso` tetap berjalan normal.
   - **Kompatibilitas SQLite lama:** nilai lama `hypeOverflowCap` (`cap-1-wave` / `no-overflow` / `unlimited`) tetap diterima saat baca preset lama dan otomatis dipetakan ke **`Mode Energi`** agar database operator tidak pernah error/reset.
5. **Tampilan kolom Energi di tab `Database Penonton`:**
   - Apakah ingin sekalian menampilkan kolom **`Energi Sesi`** / **`VIP Unlock`** di tabel `Profil penonton`?

---

## 5. TODO / Checklist Detail Bertingkat (Diperbarui Terus Selama Diskusi & Eksekusi)

### Fase 0: Diskusi & Penguncian Keputusan
- [x] Telusuri seluruh pemakaian `hype-tank`, `hypeOverflowCap`, `HypeSnapshot`, dan metrik baris berkas.
- [x] Terbitkan dokumen rencana ini & arsipkan ke `docs/plans/plan_hapus_hype_bersama_warung_bakso.md`.
- [ ] Pemilik menjawab 5 keputusan terbuka di Bagian 4.

### Fase 1: Auto-SRS & Arsip Keputusan Final
- [ ] Perbarui `docs/srs/warung-bakso/03-gift-6tier-hype-dan-animasi-3d.md` (hapus mekanik Tangki Hype gabungan, catat pemicu langsung gift + energi pribadi).
- [ ] Perbarui `docs/srs/warung-bakso/07-vip-meja-gift-one-coin.md` & `docs/srs/09-database-sqlite.md` sesuai rumus energi pribadi final.
- [ ] Perbarui `docs/srs/warung-bakso/04-visual-3d-kamera-hud-dan-zona-aman.md` sesuai keputusan bar HUD atas.
- [ ] Commit & push pembaruan SRS sebelum menyentuh kode aplikasi.

### Fase 2: TDD Pre-Flight
- [ ] Perluas `tests/vip-user-energy.test.ts` untuk seluruh event yang disepakati + isolasi sumber & sesi baru = `0`.
- [ ] Tambahkan tes regresi yang memastikan event chat/like/follow/gift **tidak lagi** memicu `overflowBank` / `bursts` Wave gabungan.
- [ ] Sesuaikan/pensiunkan tes khusus `hype-tank` Warung Bakso yang tidak relevan lagi.

### Fase 3: Implementasi Kode (Bertahap & Ramping)
- [ ] Perluas `games/warung-bakso/vip.ts` & `viewer-store.ts` untuk aturan energi pribadi final (`1.000` energi = VIP `30 dtk`, `LIKE +1`, `JOIN +2`, `COMMENT valid +5` dengan saringan random/cooldown/cap, `SHARE +100`, `FOLLOW +150` **1× seumur hidup**, **Follower Lama `+10` awal sesi**, `GIFT 1 koin = +1.000`, kolom aditif `follow_bonus_at` di `viewer_profiles` & `follower_bonus_given` di `user_session_energy`).
- [ ] Tambahkan kategori seed FYP-Safe **`VIP_ENERGY_NEAR`** (`near_75`, `near_90`) & **`VIP_ENERGY_UNLOCK`** di `dialogue-seed.ts` / `dialogue-store.ts` (aditif `INSERT OR IGNORE`, otomatis muncul di Tab `Interaksi & S.A.N.J.U.N.G.` & **Salin Prompt AI**).
- [ ] Lepaskan `createHypeTank()`, `queueHypeBursts()`, `hype.add*()`, dan `hypeOverflowCap` runtime dari `games/warung-bakso/play.ts` (turun dari `999` → ~`930` baris).
- [ ] Sesuaikan `games/warung-bakso/hype-speech.ts` (hapus `onSnipingCheck` Tangki Hype; pertahankan tracker yang masih dipakai).
- [ ] Ganti dropdown `hypeOverflowCap` di `apps/dashboard/settings.tsx` & `apps/dashboard/config.ts` menjadi **2 opsi (`Mode Energi` vs `Mode Non-Energi`)**, sambil menjaga kompatibilitas mundur nilai lama di `preset.ts`.
- [ ] Perbarui `apps/renderer/hud.ts` (hapus atau ganti bar Tangki Hype sesuai keputusan #2) dan pastikan `apps/renderer/menu-book.ts` tetap rapi.
- [ ] (Bila dipilih di keputusan #5) Tampilkan kolom `Energi Sesi` & `VIP Unlock` di `Database Penonton`.

### Fase 4: Validasi Lintas-Lapisan & Visual
- [ ] `node node_modules/typescript/bin/tsc --noEmit` (0 error).
- [ ] `node scripts/build.mjs` (lulus).
- [ ] `NODE_OPTIONS=--use-system-ca node --test tests/*.test.ts` (100% lulus).
- [ ] `node --test tests/packaging.test.ts` (lulus; perbarui `packaging/stage.ts` bila `hype-tank.ts` dihapus).
- [ ] `node scripts/audit-interactions.mjs warung-bakso --json` (lulus, `pageErrors=0`, Anti-Static Gate lulus).
- [ ] Cek visual 1-frame `9:16` HUD atas setelah penghapusan/penggantian bar Hype.
- [ ] Perbarui `docs/STATUS.md` dengan hasil bukti lengkap.

### Fase 5: Final Commit & Push
- [ ] Audit residu (`Zero Orphaned Consumer` di Warung Bakso; pastikan `panjat-pinang` tetap utuh).
- [ ] Commit & push ke `origin/dev`, verifikasi `git rev-parse HEAD === git ls-remote origin refs/heads/dev`.
