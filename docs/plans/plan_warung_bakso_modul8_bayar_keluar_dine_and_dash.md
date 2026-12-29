# Plan Detail (Tahap 3): Warung Bakso Modul 8 — `BAYAR/KELUAR`, `DINE_AND_DASH` & 6 Animasi 3D Komedi

> **Status:** Menunggu Persetujuan Pemilik (*Review Gate*)  
> **Branch Aktif:** `dev`  
> **Prasyarat Dependensi:** Tahap 1 ([Anti-Shadowban TikTok LIVE](plan_panjat_anti_shadowban_integritas_tiktok.md)) & Tahap 2 ([Standar SQLite Multi-Game `S27` + Blueprint v2 Universal](plan_standar_database_sqlite_multigame.md))  
> **SRS Referensi:** `docs/srs/warung-bakso/` (modul baru `06-payment-dine-dash.md`), `docs/srs/09-database-sqlite.md`  
> **Cakupan:** Khusus `gameId = 'warung-bakso'` (**tidak** dicampur ke `packages/core` atau `games/panjat-pinang`)

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya

### Contextual Baseline
- Alur state pelanggan Warung Bakso saat ini di `games/warung-bakso/play.ts`:
  `SPAWN → WALK_TO_QUEUE → WAITING → ORDERING → RECEIVING → WALK_TO_SEAT → EATING (15d pada queueS08 / 5d non-S08) → LEAVING`.
- Saat ini perintah `KELUAR` (`parseLeaveCommand`) hanya mempercepat `finishEating(c)` tanpa membedakan apakah pelanggan sudah membayar (`BAYAR`) atau kabur tanpa bayar (`DINE_AND_DASH`).
- Dari dokumen referensi Blueprint v2 Modul 8, mekanisme **`BAYAR` vs `KELUAR` (Makan Kabur)** dirancang untuk meningkatkan komentar organik, interaksi penyelamatan (*Gift Rescue*), dan komedi 3D tanpa membuat 4 meja macet.
- **Guardrail Kritis TikTok LIVE (Anti-Shadowban):** Seluruh kalimat sindiran `DINE_AND_DASH`, `BURONAN_RETURN`, `BURONAN_REDEEM`, dan `DASH_RESCUE` wajib menggunakan gaya **komedi halus & hiburan (FYP-Safe)** — **dilarang** memakai nada memaksa atau transaksional (*"wajib kirim gift"*, *"harus bayar koin"*) agar 100% aman dari kebijakan *Integritas dan Keaslian* TikTok LIVE.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (<1000) | Estimasi Dampak | Strategi Modularisasi & Kepatuhan |
| :--- | :---: | :---: | :---: | :--- |
| **`games/warung-bakso/play.ts`** | **983** | **17** | **-110 baris (→ ~873)** — *WAJIB ekstrak logika `payment/dine-dash` & helper command ke modul terpisah sebelum menambah state baru!* | ⚠️ Kritis `>= 980` baris — **Wajib modularisasi proaktif dulu** |
| `games/warung-bakso/payment-policy.ts` *(Baru)* | 0 | 1000 | ~160 baris (parser `BAYAR/LUNAS`, evaluasi `auto_timeout_mode`, weighted-random 6 animasi anti-repeat, `payment_incidents`, Gift Rescue & Clean Record) | ✅ Modular Proaktif |
| `games/warung-bakso/types.ts` | 54 | 946 | +20 baris (phase `PAYING`, `DINE_AND_DASH`; field `paid`, `dashAnim`, `reputationBadge`, `autoTimeoutMode`) | ✅ Aman (~74 baris) |
| `games/warung-bakso/viewer-store.ts` | 132 | 868 | +45 baris (tabel `dash_animations`, `payment_incidents`, kolom `honest_pay_count`, `dine_dash_count`, `unpaid_bowls` khusus Warung Bakso) | ✅ Aman (~177 baris) |
| `apps/renderer/dash-animations.ts` *(Baru)* | 0 | 1000 | ~240 baris (6 animasi 3D Three.js: `CHEF_LADLE_CHASE`, `SLIP_FALL`, `DISHWASH_PENALTY`, `SNEAK_SPOTLIGHT`, `LEFT_SHOE_DASH`, `PET_CHASE` + badge 3D `Teladan` / `BURONAN`) | ✅ Modular Proaktif |
| `apps/renderer/index.ts` | 510 | 490 | +30 baris (hook update animasi `PAYING` & `DINE_AND_DASH` ke `dash-animations.ts`) | ✅ Aman (~540 baris) |
| `apps/dashboard/games/warung-bakso/workspace.tsx` | 360 | 640 | +55 baris (kontrol `auto_timeout_mode`: `NEUTRAL_LEAVE` / `GRACE_DASH` / `STRICT_PAY`, ambang `BURONAN`, toggle 6 animasi `dash_animations`, & tombol Reset Kuota Sesi) | ✅ Aman (~415 baris) |
| `packaging/stage.ts` | 29 | 971 | +2 entri (`games/warung-bakso/payment-policy.ts`, `apps/renderer/dash-animations.ts`) | ✅ Aman |

---

## 3. Arsitektur & Diagram Alur (State Machine `BAYAR` vs `DINE_AND_DASH`)

```mermaid
stateDiagram-v2
    [*] --> EATING: Duduk & makan (15d S08 / 5d) [paid=false]
    EATING --> PAYING: Chat BAYAR / LUNAS atau kirim Gift [paid=true]
    PAYING --> LEAVING: 2.0 dtk (lempar uang + koki hormat · honest_pay +1)

    EATING --> DINE_AND_DASH: Chat KELUAR / KABUR saat paid=false
    EATING --> TIMEOUT_CHECK: Timer 15d habis saat paid=false

    TIMEOUT_CHECK --> LEAVING: NEUTRAL_LEAVE atau 65% GRACE_DASH
    TIMEOUT_CHECK --> DINE_AND_DASH: 35% GRACE_DASH (anim ringan) atau STRICT_PAY

    DINE_AND_DASH --> RESCUED: Penonton lain kirim Gift (Gift Rescue!)
    RESCUED --> LEAVING: Selebrasi traktiran + catat RESCUED_BY_OTHER
    DINE_AND_DASH --> LEAVING: 3.5 dtk (1 dari 6 animasi 3D acak anti-repeat · dine_dash +1)
```

### Katalog 6 Animasi Komedi 3D (`apps/renderer/dash-animations.ts`)
1. `CHEF_LADLE_CHASE` — Lari zig-zag dikejar koki bawa centong kuah.
2. `SLIP_FALL` — Terpeleset kuah + bintang berputar di atas kepala.
3. `DISHWASH_PENALTY` — Ditarik ke samping gerobak cuci mangkok + gelembung sabun 3D.
4. `SNEAK_SPOTLIGHT` — Jalan jinjit ketahuan lampu sorot merah + sirine lucu.
5. `LEFT_SHOE_DASH` — Kabur ngebut meninggalkan 1 sandal 3D di dekat meja.
6. `PET_CHASE` — Dikejar kucing/satpam warung 3D sampai tepi layar.

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumen SRS & Kontrak (Auto-SRS)
- [ ] Buat berkas SRS khusus `docs/srs/warung-bakso/06-payment-dine-dash.md` (state `PAYING`/`DINE_AND_DASH`, 3 mode `auto_timeout_mode`, 6 animasi 3D, `payment_incidents`, Gift Rescue, Clean Record, serta aturan wording FYP-Safe).
- [ ] Perbarui indeks `docs/SRS.md` & `docs/srs/09-database-sqlite.md` untuk tabel `dash_animations` & `payment_incidents`.
- [ ] Commit `docs(srs): tambah spesifikasi modul 8 warung bakso bayar keluar dan dine and dash` sebelum menyentuh kode aplikasi.

### Fase 2: TDD Pre-Flight (Test-First)
- [ ] Buat `tests/warung-payment-dine-dash.test.ts` (SQLite `:memory:` + mock clock):
  - [ ] Verifikasi `BAYAR`/`LUNAS` memicu state `PAYING` (`2.0 dtk`) lalu `LEAVING` dengan `honest_pay_count +1` dan status `TELADAN` pada `>= 5` bayar jujur.
  - [ ] Verifikasi `KELUAR`/`KABUR` saat `paid === false` memicu `DINE_AND_DASH` (`3.5 dtk`), memilih 1 dari 6 animasi tanpa mengulang `last_played_anim`, menambah `dine_dash_count +1` & `unpaid_bowls +1`, serta status `BURONAN` pada `>= 3` kabur.
  - [ ] Verifikasi 3 mode `auto_timeout_mode` (`NEUTRAL_LEAVE`, `GRACE_DASH`, `STRICT_PAY`) saat timer 15 detik habis tanpa memacetkan 4 meja `queueS08`.
  - [ ] Verifikasi **Gift Rescue** (gift dari penonton lain menghentikan `DINE_AND_DASH` dan mencatat `RESCUED_BY_OTHER`) serta **Clean Record** (gift dari `BURONAN` me-reset `unpaid_bowls = 0` & mencabut status `BURONAN`).
  - [ ] Verifikasi seluruh template TTS Modul 8 lulus filter **Anti-Shadowban / FYP-Safe** (tanpa kata pemaksaan gift).
  - [ ] Verifikasi `games/warung-bakso/play.ts` turun di bawah `< 920` baris.
- [ ] Jalankan tes untuk memastikan gagal (*Red*) sebelum implementasi.

### Fase 3: Modularisasi & Implementasi Kode
- [ ] **Modularisasi `games/warung-bakso/play.ts` (`983 → < 900` baris):** ekstrak helper pembayaran, parsing perintah `BAYAR/LUNAS`, dan transisi `DINE_AND_DASH` ke `games/warung-bakso/payment-policy.ts`.
- [ ] **`games/warung-bakso/types.ts` & `games/warung-bakso/viewer-store.ts`:** tambahkan fase `PAYING`/`DINE_AND_DASH`, migrasi non-destruktif `dash_animations`, `payment_incidents`, dan kolom `honest_pay_count`, `dine_dash_count`, `unpaid_bowls`.
- [ ] **`games/warung-bakso/play.ts`:** sambungkan state `PAYING` (2 dtk), `DINE_AND_DASH` (3.5 dtk), upgrade teks reminder `queueS08` detik ke-8 (*"yuk ketik BAYAR biar sopan—atau ketik KELUAR kalau berani kabur!"*), Gift Rescue, dan Clean Record.
- [ ] **`apps/renderer/dash-animations.ts` & `apps/renderer/index.ts`:** implementasikan 6 animasi 3D komedi Three.js + badge visual `⭐ Teladan` & `🚨 BURONAN`.
- [ ] **`apps/dashboard/games/warung-bakso/workspace.tsx` & `packaging/stage.ts`:** tambahkan kontrol live `auto_timeout_mode`, toggle 6 animasi `dash_animations`, dan daftarkan berkas baru di manifest staging.

### Fase 4: Validasi Lintas-Lapisan (`CHANGE-IMPACT-GATE`)
- [ ] Jalankan `npm run check` (`tsc --noEmit`) — 0 error.
- [ ] Jalankan `npm run build` (`node scripts/build.mjs`) — lulus.
- [ ] Jalankan `tests/warung-payment-dine-dash.test.ts`, `tests/play.test.ts`, `tests/dashboard-multigame.test.ts`, `tests/packaging.test.ts`, dan `npm run audit:interactions -- warung-bakso` — 100% lulus.
- [ ] Rekam evaluasi 1 frame / pendek lokal (`recordings/warung-bakso/`) untuk memastikan 6 animasi 3D dan badge tampil jelas tanpa tumpang tindih HUD 9:16.

### Fase 5: Update `STATUS.md`, Commit & Push ke `origin/dev`
- [ ] Perbarui `docs/STATUS.md` dengan hasil verifikasi Modul 8 Warung Bakso.
- [ ] Commit ke branch `dev`, `git push origin dev`, dan verifikasi `git rev-parse HEAD` === `git ls-remote origin refs/heads/dev`.
