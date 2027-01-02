# SRS 13 — Perbandingan & Paritas Fitur Multi-Game (`S31` · `PARITY-MATRIX`)

- **Versi acuan:** `LivePlay v0.9.0-beta.7.43` (`warung-bakso v5.0.0-beta.12` vs `panjat-pinang v3.3.0`)
- **Tanggal audit:** `2027-01-02`
- **Tujuan:** Menjadi acuan resmi pemantauan celah fitur (*feature gap*), paritas pengalaman operator/penonton, serta kesehatan kode (*code health*) lintas game agar peningkatan berikutnya dapat dikerjakan terukur tanpa merusak batas arsitektur core vs plugin.
- **Sumber kode aktual:**
  - Registry & kontrak preset: `games/registry.ts`, `games/warung-bakso/preset.ts`, `games/panjat-pinang/preset.ts`
  - Engine gameplay: `games/warung-bakso/play.ts`, `games/panjat-pinang/play.ts`
  - Dialog & AI: `games/warung-bakso/dialogue-seed.ts`, `games/warung-bakso/dialogue-engine.ts`, `games/panjat-pinang/dialogue-store.ts`, `apps/server/mc-qa-orchestrator.ts`, `apps/server/mc-qa-routes.ts`
  - Dashboard & Renderer: `apps/dashboard/games/warung-bakso/`, `apps/dashboard/games/panjat-pinang/`, `apps/renderer-warung-bakso/`, `apps/renderer-panjat-pinang/`

---

## 1. Perbandingan Mendalam (8 Dimensi Utama)

| # | Dimensi | Warung Bakso Nusantara (`warung-bakso`) | Panjat Pinang 3D (`panjat-pinang`) |
| :-: | :--- | :--- | :--- |
| **1** | **Core Loop & Gaya LIVE** | Simulasi manajemen warung santai-interaktif: penonton pesan menu (`bakso`/nomor), koki memasak & mengantar, penonton makan/bayar/kabur (*dine-dash*), bersih-bersih meja. | Lomba vertikal kompetitif & sabotase: penonton antre panjat (`NAIK`/Rose), naik lewat dorongan *Like Fuel* & *Gift*, dijatuhkan oli/sabotase, berebut puncak & juara. |
| **2** | **Event `JOIN` (Sapaan Masuk)** | **Aktif penuh:** `JOIN` (penonton baru) & `JOIN_RETURN` (penonton lama via SQLite `viewer-store.ts`), punya sakelar Dashboard **`Sambut penonton masuk`** (`joinEnabled`, default `false`) & jeda `joinCooldownSec: 20` dtk (`games/warung-bakso/play.ts`, `apps/dashboard/games/warung-bakso/sanjung-panel.tsx`). | **Aktif penuh (`S31-02`):** `JOIN_NEW` (`12` seed SQLite) & `JOIN_RETURNING` (`12` seed SQLite via `viewerStore`) lintas 3 gaya MC (`heboh`/`santai`/`kompor`), sakelar Dashboard **`Sambut penonton masuk (JOIN)`** (`joinEnabled`, default **ON**) & `joinCooldownSec: 20` dtk (`games/panjat-pinang/play-social.ts`, `apps/server/tts-panjat.ts`, `panjat-sanjung-panel.tsx`). |
| **3** | **Event `COMMENT` (Chat)** | Pesan menu/nomor, `bayar`, `kabur`/`pergi`, `bersih`, emote, vote cuaca, chat gimmick, **plus `Other Chat Reply`** (membalas chat di luar trigger lewat `packages/game-sdk/other-chat-router.ts` & `other-chat-keywords-panel.tsx`, default OFF). | `NAIK`/`HADIR`/nomor menu, emote penonton, vote cuaca, chat gimmick, **VIP Chat Bubbles** (`apps/renderer-panjat-pinang/vip-crowd-hud.ts`), dan masuk buffer **AI MC Q&A**. Belum ada `Other Chat Reply` reguler saat lomba berlangsung. |
| **4** | **Event `LIKE`, `FOLLOW`, `SHARE`** | • `LIKE`: progres *Like Party* (target 500) + poin VIP.<br>• `FOLLOW`: ucapan + **Follow-Gated Order** (`nonFollowerOrderLimit`: `0` / `2` / `unlimited` di `order-gate.ts`).<br>• `SHARE`: ucapan apresiasi & efek panggung. | • `LIKE`: **Like Fuel** (`like-fuel.ts`) mendorong pemanjat naik + *Like Milestone*.<br>• `FOLLOW` & `SHARE`: bonus dorongan & sorakan. Belum ada kebijakan *Follow-Gated* untuk antrean gratis. |
| **5** | **Sistem Dialog & TTS (S.A.N.J.U.N.G.)** | **S.A.N.J.U.N.G. V5 penuh** (`dialogue-engine.ts`, `director.ts`): `102+` seed, adaptif keramaian ruangan (*roomBand*), 4 gaya bawaan + gaya custom dinamis, **Duet 2 suara** (Koki ↔ Pelanggan), **Drama berkala**, & **Pantun**. | Bank SQLite `89` seed (`dialogue-store.ts`) dengan 3 gaya MC (`heboh`, `santai`, `kompor`), **tanpa Director adaptif**, tanpa Drama berkala, dan Duet 2 suara masih terbatas pada sorakan warga (`WARGA_SORAK`). |
| **6** | **AI & Interaksi Jeda (*Break*)** | **Belum punya AI MC Q&A** dan **belum punya mekanisme `Session Break` + `Gift Buffer`**. Mengandalkan **Micro-Challenges** (`challenges.ts`) & **Random Events** (`random-events.ts`) untuk menjaga ritme. | **Unggul di AI & Break:** punya **AI MC Q&A (Local Gemini Sidecar)** (`mc-qa-panel.tsx`, kartu 2-baris `.pp-qa-card`, equalizer bicara 4-bar), **Session Break** (`tap` / `comments` / `mc-qa` di `session-control.ts`), serta **Gift Buffer** agar gift saat jeda tidak hilang. |
| **7** | **Ekonomi Gift, VIP & Retensi** | Gift V4 Hype + 3 gaya papan menu (`book`, `ticker-compact`, `minimal-fyp`), VIP kursi khusus + badge `VIP · MM:SS`, *Auto-Timeout Payment* (`NEUTRAL_LEAVE`/`GRACE_DASH`/`STRICT_PAY`), animasi *Dine-Dash*, antrean S08, & NPC (`npcCount 0–15`). | Gift V2 Hype (`hype-tank.ts`) + 3 gaya papan (`book-17an`, `ticker-compact`, `minimal-fyp`), **Antrean 1 koin Rose + VIP Salip 20 koin + VIP Shield**, fisika oli (`oilScale`), fase makro 4 tahap (siang → sore → malam → puncak), & `autoDemo` saat sepi. |
| **8** | **Visual 3D, Audio & Dashboard** | `29` modul renderer (`apps/renderer-warung-bakso/`): hologram, cuaca, *stage-life*, *sky-props*, *dash-animations*. Dashboard punya panel S.A.N.J.U.N.G. V5, Keyword Chat Luar, dan Tes Cepat SFX. Belum ada slider volume SFX & mode Ambience langsung di Gameplay. | `22` modul renderer (`apps/renderer-panjat-pinang/`): fisika pegas (`spring.ts`), properti komedi 17-an, siklus desa (`village-cycle.ts`), kartu Q&A 2-baris + equalizer, serta **SFX Synth + kontrol `sfxVolume`, `ambienceMode`, `ambienceVolume`** langsung di Dashboard tanpa reset. |

---

## 2. Peta Celah Paritas (*Feature Gap Matrix* — `S31-01` s.d. `S31-08`)

Tabel berikut digunakan untuk melacak pengerjaan paritas lintas game secara bertahap:

| ID | Fitur / Perbaikan | Target Game | Status Saat Ini | Prioritas | Syarat Lulus Ringkas |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **`S31-01`** | **Modularisasi `games/panjat-pinang/play.ts` (`< 1.000` baris)** | `panjat-pinang` | **Selesai** (`961` baris; ekstraksi `play-social.ts` + `mergePanjatLiveRules`) | **Tinggi (Prasyarat)** | `play.ts` turun di bawah `1.000` baris tanpa mengubah kontrak/perilaku; `npm run check`, `npm test`, dan `audit:interactions panjat-pinang` lulus 100%. |
| **`S31-02`** | **Mode Sapaan Penonton Masuk (`JOIN_NEW` / `JOIN_RETURNING`)** | `panjat-pinang` | **Selesai** (`joinEnabled: true` default ON, `12+12` seed SQLite, TTS, toggle Dashboard & tombol cepat `👋 Gabung` di Simulator) | **Tinggi** | Handler `e.type === 'JOIN'` aktif saat `joinEnabled = true` dengan cooldown (`joinCooldownSec`), membedakan penonton baru vs returning via `viewerStore`, toggle live tanpa reset di Dashboard Panjat Pinang, tombol cepat `Gabung` (`JOIN`) di Simulator, dan tidak memotong gift/turn/Q&A. |
| **`S31-03`** | **Ekspansi AI Q&A (Local Gemini Sidecar)** | `warung-bakso` | Belum (baru ada di Panjat Pinang `PP08-08`) | **Menengah** | Koki Warung Bakso dapat memutar 1–3 klip Q&A terkurasi saat momen *idle* di bawah prioritas order/gift/drama V5, berbagi kartu global Setup AI & Sidecar yang sama. |
| **`S31-04`** | **Balas Komentar Luar Trigger (`Other Chat Reply`)** | `panjat-pinang` | Belum (baru ada di Warung Bakso) | **Menengah** | Komentar di luar trigger game memakai `other-chat-router.ts` dengan sakelar default OFF di Dashboard Panjat Pinang, cooldown aman, dan tidak bentrok dengan buffer AI MC Q&A. |
| **`S31-05`** | **Kontrol Volume SFX & Mode Ambience Live di Dashboard** | `warung-bakso` | Belum (baru ada di Panjat Pinang) | **Menengah** | Operator Warung Bakso dapat mengatur volume SFX dan mode/volume ambience langsung tanpa reset sesi, tersinkron ke renderer 3D. |
| **`S31-06`** | **Follow-Gated Queue Policy (`nonFollowerOrderLimit`)** | `panjat-pinang` | Belum (baru ada di Warung Bakso `SRS 28`) | **Rendah** | Opsi kebijakan follow untuk antrean gratis (`NAIK`) tanpa mengubah jalur VIP/Rose berbayar; default tetap terbuka (kompatibel mundur). |
| **`S31-07`** | **Micro-Challenges & Drama/Duet Berkala** | `panjat-pinang` | Belum (baru ada di Warung Bakso) | **Rendah** | Tantangan mini berkala (tap/sorak/cuaca) dengan sakelar mandiri ON/OFF tanpa reset untuk menjaga interaksi saat ronde panjang. |
| **`S31-08`** | **Modularisasi Proaktif `games/warung-bakso/play.ts` (`< 900` baris)** | `warung-bakso` | Waspada (`993` baris, sisa kuota `7` baris) | **Menengah (Prasyarat fitur WB baru)** | Ekstrak sub-modul helper sebelum menambah fitur baru di `warung-bakso` agar tidak pernah menembus batas `1.000` baris. |

---

## 3. Audit Kesehatan Kode (*Code Health* · Batas 1.000 Baris)

Snapshot metrik berkas inti pada `2027-01-02`:

| Berkas | Baris Saat Ini | Kuota Sisa (`1.000`) | Status Kepatuhan |
| :--- | :---: | :---: | :--- |
| `games/panjat-pinang/play.ts` | `961` | `39` | **Selesai (`S31-01`)** — di bawah batas `1.000` (`play-social.ts` = `232` baris) |
| `apps/server/index.ts` | `996` | `4` | **Kritis** — semua rute/logika baru wajib di modul terpisah |
| `games/warung-bakso/play.ts` | `993` | `7` | **Waspada (`S31-08`)** — wajib pecah modul sebelum fitur baru |
| `apps/dashboard/index.tsx` | `904` | `96` | **Waspada** — jaga komponen baru di berkas terpisah |
| `apps/renderer-warung-bakso/hud.ts` | `646` | `354` | Aman |
| `apps/renderer-panjat-pinang/arena.ts` | `577` | `423` | Aman |

---

## 4. Aturan Pemeliharaan Dokumen Ini

1. Setiap kali satu item `S31-xx` selesai diimplementasikan dan lulus gerbang pengujian (`npm run check`, `npm run build`, `npm test`, serta `audit:interactions`), perbarui statusnya di tabel Bagian 2, centang di `docs/TODO.md`, dan catat bukti di `docs/STATUS.md`.
2. Bila `gameId` ketiga ditambahkan di masa depan, tambahkan kolom game baru ke matriks Bagian 1 dengan tetap mematuhi [SRS 10 — Standar Game Baru Anti-Static](10-standar-game-baru-anti-static.md) dan [SRS 11 — Standar Struktur SRS Per Game](11-standar-struktur-srs-per-game.md).
3. **Standar Global Tombol Like Simulator (`SIM-LIKE-1`):** seluruh workspace Simulator (`warung-bakso`, `panjat-pinang`, dan `GenericGameWorkspace`) wajib menyediakan tombol **`Like +1` (`Suka ×1`)** melalui `simulateLike(name, 1)` berdampingan dengan **`Like +100` (`Suka ×100`)** — mengikuti sakelar `Auto-ganti penonton` (`autoRandom`) agar operator dapat mengukur tap tunggal presisi maupun burst 100 tap secara konsisten lintas game.
