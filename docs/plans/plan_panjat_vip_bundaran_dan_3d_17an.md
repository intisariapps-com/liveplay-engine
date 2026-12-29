# Plan Detail: Panjat Pinang 3D — VIP Bundaran Bersorak, Gelembung Komentar & Pembersihan 100% Tema 17-an

> **Status:** Menunggu Persetujuan Pemilik (*Review Gate*)  
> **Branch Aktif:** `dev` (basis `8d9c111`)  
> **Target Game:** `panjat-pinang` (`games/panjat-pinang/`, `apps/renderer-panjat/`, `packages/client/panjat-pinang.ts`)

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya

### Contextual Baseline
- Pada commit `9088f16` dan `8d9c111`, standarisasi inti **Panjat Pinang 3D** telah diselesaikan:
  - 5 dokumen SRS khusus game dibuat di `docs/srs/panjat-pinang/`.
  - `games/panjat-pinang/gifts.ts` telah dibersihkan menjadi **100% non-makanan bertema 17-an** (`Nusantara Coin`, `Botol Harapan`, `Topi`, `Konfeti`, `Kembang Api`, `Bundaran HI` + pemetaan 46 gift ke 14 efek).
  - Parser chat angka `1–6`, protes/curang, `hype-speech.ts` (`totalLikes` + poin bawaan), dan zona aman 9:19.5 di `style.css` telah aktif.
- Dari hasil capture **1 frame aktual 9:16** (`recordings/panjat-pinang/eval-1frame.png`) dan audit kode renderer, ditemukan **3 celah aktual (RCA)** plus **1 fitur kunci baru** untuk daya tarik VIP:
  1. **Drift HUD Menu Gift (`apps/renderer-panjat/hype-hud.ts`)**: Masih memanggil `curatedGiftMenu(...)` dengan label sisa Warung Bakso (`Lv.4 🐶`, `Corgi Tabrak`, `Parfum`, `Donat`), dan baris daftar menu gift tidak terlihat di layar 1 frame sehingga penonton tidak tahu gift apa yang bisa dikirim.
  2. **Drift Properti 3D (`apps/renderer-panjat/comedy-props.ts` & `effects.ts`)**: Masih memuat mesh makanan/hewan sisa Warung Bakso (`Es Krim` balok es, `Cabai` asap telinga, `Donat` glaze pink bermeises, `Parfum`, dan aktor `Corgi`).
  3. **Detail UI Frame**: Kartu `JUARA & SULTAN` membuat teks `(40 🏆 )` terpotong ke baris baru, dan area bundaran perlu pemetaan jelas agar karakter VIP tidak tertutup chat TikTok (kiri-bawah) maupun kartu `Antrian` (kanan-bawah).
  4. **Fitur Baru VIP Bundaran & Gelembung Komentar**: Penonton **VIP di antrean** wajib tampil langsung sebagai **karakter bersorak di bundaran lumpur** dengan **Mahkota 3D + Aura Emas + Label `👑 VIP #1 @Nama`**, dan **setiap kali VIP tersebut mengirim komentar**, muncul **gelembung teks (`💬`) tepat di atas kepala karakter VIP-nya**.
  5. **Logika Baru Batasan Waktu Bermain Per Giliran (*Turn Countdown Timer & Sudden Death*)**: Saat ini batas keras giliran di `play.ts` adalah `120` detik tanpa penghitung mundur visual maupun peringatan MC TTS. Jika duel `NAIK` vs `LICIN` atau gift Helper vs Troll terlalu ketat, giliran tidak kunjung selesai dan antrean VIP menjadi macet. Perlu batas waktu bermain per giliran yang ketat dan seru (**default `60` detik**), lengkap dengan **HUD countdown**, **peringatan FOMO `15` detik terakhir**, **Sudden Death `10` detik terakhir**, dan **auto-handover `'Waktu Habis'`** saat `0` detik.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (<1000) | Estimasi Dampak | Status Kepatuhan |
| :--- | :---: | :---: | :---: | :--- |
| `packages/client/panjat-pinang.ts` | 172 | 828 | +20 baris (`vipBubbles`, `PanjatVipBubble`, `turnRemainingSec`, `turnMaxSec`, `turnUrgency`) | ✅ Aman |
| `games/panjat-pinang/config.ts` | ~95 | ~905 | +5 baris (`turnHardCapSec: 60`, `turnWarningSec: 15`, `turnSuddenDeathSec: 10`) | ✅ Aman |
| `games/panjat-pinang/play.ts` | **864** | **136** | +24 baris (emit `vipBubbles` + `turnRemainingSec`/`turnUrgency` + trigger `'Waktu Habis'` & peringatan `15d`) | ⚠️ `>= 850` baris — **Dilarang menumpuk logika baru di sini**; jaga tetap `< 895` baris |
| `apps/renderer-panjat/arena.ts` | 425 | 575 | +55 baris (mahkota 3D + cincin aura emas + `syncVipSlots()` + `getVipAnchorWorldPos()`) | ✅ Aman |
| `apps/renderer-panjat/vip-crowd-hud.ts` *(Baru)* | 0 | 1000 | ~130 baris (proyeksi 3D→2D label `👑 VIP #N @Nama` + gelembung komentar `💬` + auto-fade) | ✅ Modular Proaktif |
| `apps/renderer-panjat/comedy-props.ts` | 327 | 673 | ±0 baris (ganti prop makanan Es Krim/Cabai/Donat/Parfum → prop 17-an: Ember Oli, Obor/Petasan, Semprotan Lumpur, Kapur 3D, Pusaran Topi, Jetpack 17-an) | ✅ Aman |
| `apps/renderer-panjat/effects.ts` | 362 | 638 | -25 baris / ±0 (ganti referensi visual Corgi → Petasan/Bola 17-an / efek 17-an non-hewan) | ✅ Aman |
| `apps/renderer-panjat/hype-hud.ts` | 217 | 783 | +15 baris (sinkron 100% ke `PANJAT_CURATED_GIFTS` 17-an & pastikan strip menu gift tampil rapi) | ✅ Aman |
| `apps/renderer-panjat/hud.ts` | 358 | 642 | +5 baris (perbaikan layout `JUARA & SULTAN` agar tidak wrap aneh) | ✅ Aman |
| `apps/renderer-panjat/index.ts` | 363 | 637 | +20 baris (wiring `vipCrowdHud` di render loop `step()`) | ✅ Aman |
| `apps/renderer-panjat/style.css` | 135 | 865 | +55 baris (gaya `.pp-vip-tag`, `.pp-vip-bubble`, animasi pop-in, fix `.pp-hof-card` nowrap) | ✅ Aman |
| `docs/srs/panjat-pinang/03-*.md` & `04-*.md` | 28 & 22 | 972 & 978 | +35 baris (kontrak `vipBubbles`, slot bundaran VIP, dan 100% prop 3D 17-an) | ✅ Aman |

---

## 3. Arsitektur & Diagram Alur

### A. Pemetaan Posisi Bundaran VIP (Bebas Overlap Chat & Kartu Antrian)
Dari 6 warga di sekeliling bundaran lumpur (`crowdBase` di `arena.ts`):
- **VIP Slot #1** → Indeks `4` (**Kanan-Tengah `[+3.8, -1.6]`**) — zona paling bersih & menonjol di sisi kanan bundaran.
- **VIP Slot #2** → Indeks `1` (**Kiri-Tengah `[-3.8, -1.6]`**) — sejajar simetris di sisi kiri bundaran.
- **VIP Slot #3** → Indeks `3` (**Kanan-Belakang `[+2.5, -3.2]`**) — aktif jika ada 3+ VIP mengantre.
- **VIP Slot #4** → Indeks `2` (**Kiri-Belakang `[-2.5, -3.2]`**) — aktif jika ada 4+ VIP mengantre.
- **Slot NPC Tetap** → Indeks `0` (`[-4.3, +1.4]`, dekat chat TikTok) & Indeks `5` (`[+4.3, +1.4]`, dekat kartu `Antrian`) **tetap warga biasa** agar label VIP tidak pernah tertimpa UI.

### B. Alur Data Real-Time VIP Bundaran & Gelembung Komentar

```mermaid
sequenceDiagram
    participant Viewer as Penonton VIP (di Antrean)
    participant Play as games/panjat-pinang/play.ts
    participant State as PanjatState (WebSocket)
    participant Arena as renderer-panjat/arena.ts
    participant Hud as renderer-panjat/vip-crowd-hud.ts

    Viewer->>Play: Kirim Gift VIP (Botol Harapan / dsb.)
    Play->>State: queue[] berisi {userId, username, vip: true}
    State->>Arena: syncVipSlots(vipQueue[0..3])
    Arena-->>Arena: Pasang Mahkota Emas 3D + Cincin Aura di slot bundaran
    State->>Hud: Proyeksi 3D→2D posisi kepala VIP
    Hud-->>Hud: Render kapsul "👑 VIP #1 @Nama" di atas karakter

    Viewer->>Play: Kirim Komentar Chat ("Gass naik bang!")
    Play->>Play: Cek apakah userId ada di queue.filter(q => q.vip)
    Play->>State: Tambah vipBubbles[] ({id, userId, username, text, until})
    State->>Arena: Trigger lompat/sorak ekstra pada karakter VIP tsb
    State->>Hud: Tampilkan gelembung "💬 Gass naik bang!" di atas VIP #1 (4.5 dtk)
```

### C. Sinkronisasi 100% Daftar Gift & Properti Komedi 3D 17-an (Zero Makanan/Hewan)

| Tier | Gift Kurasi 17-an (`gifts.ts`) | Aksi HUD (`hype-hud.ts`) | Properti / Efek 3D (`comedy-props.ts` & `effects.ts`) |
| :---: | :--- | :--- | :--- |
| **T1** | `Nusantara Coin` (1k) / `Mawar` | Dorong +⚡ / Kapur | Cincin **Kapur Putih 3D** berputar + percikan kapur |
| **T2** | `Botol Harapan` (10k) / `TikTok` | **👑 VIP Antre + Bundaran** | **Mahkota Emas 3D + Aura Kilau VIP** (di bundaran & pemanjat) |
| **T3** | `Topi` (99k) | **🌪️ Angin / Oli +30%** | **Ember Oli Hitam / Pusaran Angin Topi 3D** + percikan oli |
| **T4** | `Konfeti` (100k) | **🧨 Petasan / Chaos Tiang** | **Obor & Petasan 17-an 3D** (menggantikan Corgi/Donat/Cabai) |
| **T5** | `Kembang Api` (1088k) | **🚀 Roket Puncak 17-an** | **Jetpack Roket Merah-Putih 3D** + burst kembang api emas |
| **T6** | `Bundaran HI` (2000k+) | **🏆 Juara Nusantara** | **Kembang Api Nusantara + Kilat Juara + Sorak Massal** |

### D. Alur Batasan Waktu Bermain Per Giliran (*Turn Countdown & Sudden Death*)

```mermaid
flowchart LR
    START["Mulai Giliran\n(⏱ 60d · normal)"] --> MID["45d -> 16d\nDuel NAIK vs LICIN"]
    MID --> WARN["<= 15d (warning)\nTimer Kuning + TTS MC FOMO"]
    WARN --> SD["<= 10d (sudden-death)\nTimer Merah Berkedip + Kelelahan Ekstra"]
    SD -- "Tembus 15.0m" --> WIN["WIN_SUMMIT\n(Juara Puncak!)"]
    SD -- "Waktu = 0d" --> TIMEOUT["FAIL_SPLASH ('Waktu Habis')\nBYUR! + Auto-Handover ke Antrean Berikutnya"]
```

- **Durasi Maksimal Giliran (`turnHardCapSec`):** **`60` detik** (menggantikan `120` detik agar rotasi antrean VIP & reguler tetap cepat dan tidak membosankan).
- **Tampilan HUD (`hud.ts`):** Pil timer **`⏱ 45d`** tampil jelas di sisi meteran/pemanjat; berubah kuning saat `<= 15d` dan merah berkedip saat `<= 10d`.
- **Pemicu TTS MC (`tts.ts`):** Saat menyentuh `15` detik terakhir, MC otomatis berseru memicu komentar `NAIK` / gift penolong; saat `0` detik, MC mengumumkan *"Waktu habis!"* dan memanggil pemanjat berikutnya.

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Pembaruan SRS & Kontrak (Auto-SRS)
- [x] Perbarui `docs/srs/panjat-pinang/01-gameplay-tiang-oli-antrean-fase.md`: dokumentasikan logika **Batasan Waktu Bermain Per Giliran** (`60` dtk, peringatan `15` dtk, Sudden Death `10` dtk, auto-handover `'Waktu Habis'`, dan kontrak `turnRemainingSec`/`turnMaxSec`/`turnUrgency`).
- [ ] Perbarui `docs/srs/panjat-pinang/03-gift-6tier-hype-dan-animasi-3d.md`: dokumentasikan 100% pemetaan prop 3D 17-an non-makanan (menghapus sisa Es Krim/Cabai/Donat/Parfum/Corgi) dan tampilan strip menu gift 17-an di HUD.
- [ ] Perbarui `docs/srs/panjat-pinang/04-visual-3d-kamera-hud-dan-zona-aman.md`: dokumentasikan pemetaan 4 slot VIP di bundaran lumpur (`VIP #1..#4`), mahkota/aura 3D, label `👑 VIP #N @Nama` berbasis proyeksi 3D→2D, gelembung komentar live (`vipBubbles`, durasi 4.5 detik, maksimal 42 karakter), serta pil HUD countdown giliran.
- [ ] Commit perubahan SRS (`docs(srs): perbarui spesifikasi vip bundaran, batas waktu giliran & prop 3d 17an`) sebelum menyentuh kode.

### Fase 2: TDD Pre-Flight (Test-First)
- [ ] Tambahkan unit test di `tests/panjat-pinang.test.ts`:
  - [ ] Verifikasi komentar dari penonton berstatus `vip: true` di `queue` memunculkan entri pada `state.vipBubbles` dengan `userId`, `username`, dan `text` terpotong rapi (`<= 42` char) serta otomatis kedaluwarsa setelah TTL.
  - [ ] Verifikasi komentar dari penonton **non-VIP** tidak memunculkan `vipBubbles`.
  - [ ] Verifikasi **Batasan Waktu Giliran**: `turnRemainingSec` berkurang dari `60` → `turnUrgency === 'warning'` di `<= 15d` → `'sudden-death'` di `<= 10d` → otomatis `FAIL_SPLASH` (`reason/trollBy: 'Waktu Habis'`) dan berpindah ke pemanjat berikutnya saat `0d` meski pemain terus di-spam `NAIK`/`LICIN`.
  - [ ] Verifikasi `apps/renderer-panjat/hype-hud.ts` tidak mengandung label sisa makanan/hewan (`Corgi`, `Donat`, `Parfum`, `Es Krim`, `Cabai`) dan 100% memakai gift 17-an dari `games/panjat-pinang/gifts.ts`.
- [ ] Jalankan tes terkait untuk memastikan gagal (*Red*) sebelum implementasi.

### Fase 3: Modifikasi Kode (Kontrak, Backend, 3D Arena, Prop 17-an & HUD)
- [ ] **Kontrak (`packages/client/panjat-pinang.ts`)**:
  - [ ] Tambah tipe `PanjatVipBubble` (`{id: string; userId: string; username: string; text: string; createdAt: number; until: number}`) dan field `vipBubbles: PanjatVipBubble[]` pada `PanjatState`.
  - [ ] Tambah field `turnRemainingSec: number`, `turnMaxSec: number`, dan `turnUrgency: 'normal' | 'warning' | 'sudden-death'` pada `PanjatState`.
- [ ] **Backend Game (`games/panjat-pinang/config.ts` & `games/panjat-pinang/play.ts`)**:
  - [ ] Perbarui `config.ts`: `turnHardCapSec: 60`, `turnFatigueStartSec: 45`, `turnWarningSec: 15`, `turnSuddenDeathSec: 10`.
  - [ ] Saat event `COMMENT` diterima, cek apakah `ev.userId` berada di `queue` dengan `vip: true`; jika ya, masukkan ke `vipBubbles` (maksimal 4 aktif, 1 terbaru per `userId`, TTL `4500ms`) dan bersihkan otomatis pada `step()`.
  - [ ] Hitung `turnRemainingSec`, `turnMaxSec`, `turnUrgency` di `snapshot()`, dan pastikan saat `turnElapsedMs >= turnHardCapSec * 1000` langsung masuk `enterFailSplash('Waktu Habis')` agar duel ketat pasti selesai tepat waktu.
  - [ ] Jaga total baris `play.ts` tetap `< 895` baris (patuh batas `< 1000` baris).
- [ ] **3D Bundaran VIP (`apps/renderer-panjat/arena.ts`)**:
  - [ ] Tambahkan mesh **Mahkota Emas 3D** dan **Cincin Aura Emas** (dialokasi sekali di init, *zero allocation* di loop) pada 4 slot warga bundaran prioritas VIP (`[4, 1, 3, 2]`).
  - [ ] Tambahkan `syncVipSlots(vips, activeBubbleUserIds)` untuk menyalakan mahkota, aura, aksen baju emas, dan loncatan sorak ekstra saat VIP berkomentar.
  - [ ] Tambahkan `getVipAnchors()` yang mengembalikan daftar `{slotIndex, rank, userId, username, headWorldPos}` untuk proyeksi 2D.
- [ ] **Overlay VIP Label & Gelembung Komentar (`apps/renderer-panjat/vip-crowd-hud.ts` + `index.ts` + `style.css`)**:
  - [ ] Buat modul `vip-crowd-hud.ts` untuk memproyeksikan `headWorldPos` ke koordinat layar `%` via kamera aktif Three.js (`vector.project(camera)`).
  - [ ] Render label permanen **`👑 VIP #1 @Nama`** di atas kepala karakter VIP, dan render gelembung komik **`💬 <pesan>`** tepat di atas label saat `vipBubbles` cocok dengan `userId` tersebut.
  - [ ] Pastikan posisi terjepit aman (*clamp*) di dalam kanvas 9:16 agar tidak terpotong tepi layar.
- [ ] **Pembersihan 100% Gift HUD & Prop 3D 17-an (`hype-hud.ts`, `comedy-props.ts`, `effects.ts`, `hud.ts`)**:
  - [ ] Sinkronkan `hype-hud.ts` agar mengambil langsung dari `PANJAT_CURATED_GIFTS` (`games/panjat-pinang/gifts.ts`), ganti `Lv.4 🐶` → `Lv.4 🧨` (Petasan/Konfeti), dan pastikan baris opsi gift 17-an tampil ringkas & terbaca jelas di layar.
  - [ ] Ganti visual prop makanan/hewan di `comedy-props.ts` & `effects.ts` menjadi prop 100% 17-an non-makanan (Ember Oli Hitam, Obor/Petasan 17-an, Semprotan Lumpur, Kapur Putih 3D, Pusaran Angin Topi, Jetpack Merah-Putih).
  - [ ] Rapikan CSS `.pp-hof-card` di `hud.ts` / `style.css` agar `Sultan #1: @Nama (40 🏆)` tetap 1 baris rapi tanpa *wrap* aneh.

### Fase 4: Validasi, Pengujian & Bukti Visual 1 Frame Ulang
- [ ] Jalankan `npm run check` (`tsc --noEmit`) — wajib 0 error.
- [ ] Jalankan `npm run build` (`node scripts/build.mjs`) — wajib sukses tanpa error.
- [ ] Jalankan `npm test` (termasuk `tests/panjat-pinang.test.ts` dan `tests/packaging.test.ts`) — wajib lulus 100%.
- [ ] Jalankan `npm run audit:interactions panjat-pinang` — wajib lulus 100%.
- [ ] Tangkap ulang **1 frame visual 9:16** (`recordings/panjat-pinang/eval-1frame.png`) dengan skenario VIP di antrean + VIP mengirim komentar chat, lalu inspeksi visual langsung untuk memverifikasi:
  - Karakter VIP bermahkota tampil di bundaran dengan label `👑 VIP #1 @Nama`,
  - Gelembung komentar muncul tepat di atas kepala karakter VIP,
  - Daftar gift 17-an terbaca jelas tanpa ikon makanan/hewan, dan
  - Kartu `JUARA & SULTAN` rapi.

### Fase 5: Final Commit, Push & Pembaruan `STATUS.md`
- [ ] Perbarui `docs/STATUS.md` dengan ringkasan fitur teruji, perintah & hasil tes, serta hash commit.
- [ ] Audit `CHANGE-IMPACT-GATE` (6 lapisan + zero orphaned consumer).
- [ ] Commit ke branch `dev`, `git push origin dev`, dan verifikasi `git rev-parse HEAD` identik dengan `git ls-remote origin refs/heads/dev`.
