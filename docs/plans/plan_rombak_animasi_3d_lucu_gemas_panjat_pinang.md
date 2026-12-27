# Plan Detail: Rombak Animasi 3D Panjat Pinang Menjadi Lucu, Gemas & Ekspresif (`v1.1.0`)

> [!IMPORTANT]
> **Branch Kerja**: `feat/panjat-pinang-3d` (aktif kembali di `@ 7d179b5`).
> **Tujuan Utama**: Menghilangkan kesan kaku/robot pada Panjat Pinang 3D dengan menerapkan **Prinsip Animasi Kartun (*Squash & Stretch*, *Spring Overshoot*, *Anticipation*, *Secondary Motion*)**, proporsi **Chibi Gemoy**, **wajah kartun ekspresif**, **reaksi slapstick per gift**, **penonton chibi bersorak**, dan **properti 17-an 3D yang lucu & hidup** — tetap 100% Three.js prosedural ringan (tanpa `.glb`, `ParticlePool <= 120`, 60 FPS aman).
> **Protokol Jeda Review**: Tidak ada kode aplikasi yang diubah sebelum rencana ini disetujui.

---

## 1. Konteks, Diagnosis Kekakuan (RCA Aktual Kode) & Riset Teknik Animasi

### Diagnosis Akar Masalah di Kode Aktual (`apps/renderer-panjat/`)
1. **Karakter Pemanjat (`climber.ts` · 243 baris) Terlihat Kaku & Tanpa Jiwa**:
   - Proporsi silinder kaku (`head 0.28`, tangan & kaki pipa lurus) **tanpa wajah sama sekali** (tidak ada mata, tidak berkedip, tidak ada pipi merona, tidak ada mulut panik/senang/pusing).
   - Pergerakan naik tiang hanya `lerp` linear + ayunan `Math.sin()` datar tanpa *anticipation* (jongkok ancang-ancang), tanpa *volume-preserving squash & stretch* ($\text{Scale}_{XZ} = 1/\sqrt{\text{Scale}_Y}$), dan tanpa *spring bounce* saat mendarat atau kena dorongan.
   - Belum ada reaksi komedi visual untuk gift (`Cabai`, `Es Krim`, `Petir`, `Donat`, `Topi`, `Kopi`).
2. **Penonton Desa (`arena.ts` · 219 baris) Hanya Tabung Polos**:
   - `panjat-crowd` saat ini cuma 6 `CylinderGeometry` polos tanpa kepala, mata, maupun tangan — terlihat seperti pin boling melompat.
   - Kolam lumpur masih polos datar tanpa gelembung lumpur atau maskot pengundang tawa.
3. **Corgi 3D (`effects.ts` · 305 baris) Terlalu Kotak & Kaku**:
   - Belum punya mata bulat berbinar, hidung, **lidah pink menjulur**, telinga memantul (*secondary motion*), maupun goyangan bokong (*butt wiggle*) dan efek gepeng saat **BONK!** tiang.
4. **Roda 5 Hadiah 17-an (`pole.ts` · 147 baris) Masih Berupa Kotak Polos**:
   - 4 dari 5 hadiah di puncak tiang hanya `BoxGeometry` warna-warni tanpa bentuk ikonik (sepeda, kipas, TV retro, kado berpita, piala emas) dan tidak berayun elastis saat tiang diguncang.

### Hasil Riset Teknik Animasi Prosedural Three.js (Ringan & 60 FPS)
Berdasarkan praktik terbaik animasi komedi *low-poly* Three.js (12 Prinsip Animasi Disney):
1. **Hooke's Law Spring Damper (`F = -k·x - d·v`)**: Menghasilkan efek *overshoot* & memantul elastis alami pada loncatan panjat, benturan Corgi, pantulan lumpur, dan ayunan hadiah tanpa perlu *keyframe* berat.
2. ***Volume-Preserving Squash & Stretch***: Setiap kali karakter meloncat/naik cepat (`scaleY > 1`) atau nyebur/mendarat (`scaleY < 1`), sumbu horizontal otomatis mengimbangi (`scaleXZ = 1 / Math.sqrt(scaleY)`) sehingga badan terasa kenyal & gemas seperti animasi kartun.
3. **Hirarki Modular Chibi + *Secondary Motion***: Kepala membesar (proporsi chibi ~1:1,8), telinga/pita ikat kepala/ekor dipasang sebagai *child group* dengan fase delay (`Math.sin(t - lag)`) agar terus bergoyang lucu mengikuti gerak tubuh.
4. **Wajah Kartun Prosedural 5 Ekspresi**: Mata bulat + titik kilau putih (*eye sparkle*) + pipi merona (*blush*) + mulut & alis yang berganti ekspresi dinamis: **Normal (kedip otomatis)**, **Semangat (`NAIK`/`Kopi`)**, **Panik `O_O` (`Cliffhanger`/Oli tinggi)**, **Pusing `X_X` (`FAIL_SPLASH` lumpur)**, dan **Bahagia `^_^` (`WIN_SUMMIT`)**!

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

Untuk menjaga setiap berkas tetap ramping (`<< 1.000` baris), utilitas fisika pegas dan properti komedi dipisah ke 2 modul baru (`spring.ts` dan `comedy-props.ts`):

| Berkas Target | Status | Baris Saat Ini | Sisa Kuota (<1.000) | Estimasi Dampak | Estimasi Akhir |
|---|---|---:|---:|---:|---:|
| `apps/renderer-panjat/spring.ts` | **Baru (Modular)** | 0 | 1.000 | +85 | ~85 |
| `apps/renderer-panjat/comedy-props.ts` | **Baru (Modular)** | 0 | 1.000 | +230 | ~230 |
| `apps/renderer-panjat/climber.ts` | Modifikasi | 243 | 757 | +170 / -45 | ~368 |
| `apps/renderer-panjat/arena.ts` | Modifikasi | 219 | 781 | +150 / -35 | ~334 |
| `apps/renderer-panjat/pole.ts` | Modifikasi | 147 | 853 | +110 / -20 | ~237 |
| `apps/renderer-panjat/effects.ts` | Modifikasi | 305 | 695 | +95 / -25 | ~375 |
| `apps/renderer-panjat/index.ts` | Modifikasi | 208 | 792 | +45 / -8 | ~245 |
| `tests/panjat-renderer.test.ts` | Modifikasi | 264 | 736 | +90 / -0 | ~354 |

*(0 perubahan pada `games/warung-bakso/`, `apps/renderer/`, maupun logika server!)*

---

## 3. Arsitektur & Diagram Alur Animasi Lucu & Gemas Panjat Pinang

```mermaid
flowchart TD
    SNAP["Snapshot Panjat Pinang (runState, heightM, oilLevel, cliffhanger, activeGift)"] --> IDX["apps/renderer-panjat/index.ts"]
    IDX --> SPR["spring.ts (Hooke Spring + Volume-Preserving Squash & Stretch)"]
    IDX --> CLM["climber.ts (Chibi Gemoy + 5 Ekspresi Wajah + Pita Berkibar + Victory Wiggle)"]
    IDX --> PRP["comedy-props.ts (Balok Es, Donat Pink, Api Cabai, Zap Petir, Bebek Karet Lumpur)"]
    IDX --> ARN["arena.ts (6 Penonton Chibi Bersorak + Bendera Mini + Gelembung Lumpur + Awan/Lampion)"]
    IDX --> POL["pole.ts (5 Hadiah 17-an Ikonik + Ayunan Pendulum Elastis)"]
    IDX --> CRG["effects.ts (Chibi Corgi Gemoy: Mata, Lidah Pink, Telinga Flop, Butt Wiggle, BONK!)"]
    SPR --> CLM
    SPR --> POL
    SPR --> CRG
```

---

## 4. Pembagian Pengerjaan Bertahap (5 Fase Khusus di Branch `feat/panjat-pinang-3d`)

Setiap fase lulus TDD `npm run test:panjat` + `npm run check` + `npm run build` + screenshot 1080p dan **di-commit & di-push terpisah** ke `origin/feat/panjat-pinang-3d`!

### 🔹 Fase A — Mesin Fisika Kartun `spring.ts` & Karakter Pemanjat Chibi Ekspresif (`climber.ts`)
- [ ] Buat `apps/renderer-panjat/spring.ts` (`createSpring(stiffness, damping)`, `applySquashStretch(group, scaleY)` menjaga volume $1/\sqrt{s_y}$, dan helper delay *secondary motion*).
- [ ] Rombak `apps/renderer-panjat/climber.ts` menjadi **Chibi Gemoy**:
  - [ ] Proporsi kepala lebih bulat-besar (`0.38`), tubuh gembul lucu, telapak tangan bulat & sepatu mungil, serta **2 ekor pita ikat kepala berkibar** di belakang kepala (*secondary motion*).
  - [ ] **Wajah Kartun 5 Ekspresi Prosedural**: 2 mata bulat hitam + titik kilau putih + kedip otomatis tiap ~3 dtk + 2 pipi merona pink + mulut & alis ekspresif (**Normal**, **Semangat** saat naik cepat, **Panik `O_O` + keringat** saat *cliffhanger*/melorot, **Pusing `X_X`** saat jatuh di lumpur, **Bahagia `^_^`** saat menang puncak!).
  - [ ] Terapkan **Squash & Stretch + Spring Bounce**: melar saat ditarik naik, gepeng memantul saat jatuh **BYUR!** ke kolam lumpur, goyang pinggul lucu (*victory wiggle*) saat mengangkat piala di puncak, serta jalan jinjit kikuk saat *walk of shame* belepotan lumpur!
- [ ] Tulis tes TDD di `tests/panjat-renderer.test.ts` (uji `spring.ts`, volume-preserving squash-stretch, 5 ekspresi wajah, `dispose()` 0 sisa mesh).
- [ ] Verifikasi screenshot 1080p close-up pemanjat Chibi, commit & push Fase A.

### 🔹 Fase B — Properti Komedi Slapstick per Gift (`comedy-props.ts`)
- [ ] Buat modul `apps/renderer-panjat/comedy-props.ts` (semua mesh dialokasi sekali & di-reuse — zero `new THREE.Mesh` di loop gift!):
  - [ ] **`🍦 Es Krim`**: Membungkus pemanjat dalam **Balok Es Kristal Biru Transparan** sambil menggigil bergetar cepat!
  - [ ] **`🌶️ Cabai`**: Wajah pemanjat memerah padam + **2 kepulan asap/api kartun** menyembur dari kanan-kiri telinga sambil loncat kepedasan!
  - [ ] **`🍩 Donat`**: **Donat Glaze Pink Bermeises Raksasa** jatuh dari atas dan nyangkut goyang di pinggang/kepala pemanjat!
  - [ ] **`⚡ Petir`**: Efek **Zap Kilat Kartun Kuning** berkedip di sekeliling tubuh + rambut/pita berdiri kaget!
  - [ ] **`🧢 Topi / Topan`**: Angin pusaran kartun mini + tubuh pemanjat miring berkibar seperti tertiup kipas raksasa!
  - [ ] **`🦆 Bebek Karet Kolam Lumpur`**: Bebek karet kuning 3D mengapung santai di pinggir kolam lumpur — **terpental melambung & berputar lucu** setiap kali pemanjat jatuh **BYUR!** (`FAIL_SPLASH`)!
- [ ] Hubungkan ke `apps/renderer-panjat/index.ts`, tambah tes TDD di `tests/panjat-renderer.test.ts`, commit & push Fase B.

### 🔹 Fase C — 6 Penonton Chibi Desa Hidup, Gelembung Lumpur & Suasana 17-an (`arena.ts`)
- [ ] Rombak 6 penonton tabung polos di `apps/renderer-panjat/arena.ts` menjadi **6 Penonton Chibi Mini Berkarakter** (kepala bulat + mata berkedip + pipi merona + 2 tangan mungil + bendera merah-putih mini / pom-pom):
  - [ ] Reaksi kontekstual sesuai `runState`: lompat bersorak + lambaikan bendera saat `WIN_SUMMIT`, goyang ketawa heboh saat pemanjat jatuh `FAIL_SPLASH`, tepuk tangan ritmis saat `CLIMBING`!
- [ ] Tambahkan **gelembung lumpur (*mud bubbles*)** yang membesar lalu meletup pelan di permukaan kolam lumpur, **awan low-poly melayang** di langit siang, serta **lampion merah-putih hangat** di gapura bambu yang menyala saat senja/malam.
- [ ] Verifikasi tes `arena` & screenshot 1080p, commit & push Fase C.

### 🔹 Fase D — Chibi Corgi Gemoy (`effects.ts`) & 5 Hadiah 17-an Ikonik Berayun (`pole.ts`)
- [ ] Rombak `createCorgiActor` di `apps/renderer-panjat/effects.ts`:
  - [ ] Bentuk Corgi gemoy membulat dengan **2 mata berbinar**, hidung bulat hitam, **lidah pink menjulur goyang**, 2 telinga segitiga mengayun (*flop*), ekor pom-pom putih + **goyangan bokong (*butt wiggle*)** saat berlari, serta *squash-stretch* + ekspresi pusing lucu saat **BONK!** tiang!
- [ ] Rombak 5 hadiah kotak polos di `apps/renderer-panjat/pole.ts` menjadi **5 Properti 3D Ikonik 17-an** dengan **ayunan pendulum pegas** saat tiang bergetar:
  1. **Sepeda Mini Merah** (2 roda torus + rangka + setang)
  2. **Kipas Angin 17-an** (jaring bulat + baling-baling berputar!)
  3. **TV Retro Lucu** (layar biru menyala + antena kelinci `V`)
  4. **Kado Sultan Pita Emas** (kotak kado merah + pita silang emas + simpul atas)
  5. **Piala Emas Raksasa** (cawan emas + 2 gagang lengkung + kilau berputar)
- [ ] Verifikasi tes `pole` & `effects` (`ParticlePool <= 120` tetap terjaga!), commit & push Fase D.

### 🔹 Fase E — Validasi Penuh, Video Demo Showcase Animasi Gemas & Sign-Off
- [ ] Jalankan seluruh gerbang validasi: `npm run check`, `npm run build`, `npm run test:panjat`, `npm run test:core`, dan regresi penuh `npm test`.
- [ ] Rekam **video demo 9:16 lengkap (MP4 H.264)** menampilkan close-up & full-shot seluruh animasi lucu baru (pemanjat Chibi 5 ekspresi, Balok Es, Api Cabai, Donat Raksasa, Zap Petir, Chibi Corgi BONK!, Bebek Karet terpental saat BYUR!, 6 Penonton Chibi bersorak, dan 5 Hadiah 17-an berayun di puncak!).
- [ ] Audit batas `< 1.000` baris, perbarui `docs/STATUS.md`, commit & push final ke `origin/feat/panjat-pinang-3d`.
