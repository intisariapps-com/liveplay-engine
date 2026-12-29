# LivePlay Engine — SRS Sistem Terpadu & Matriks `CHANGE-IMPACT-GATE`

> **Versi Dokumen:** `1.0.0` (Disinkronkan dengan kode aktual branch `dev` @ `4540216`)  
> **Cakupan:** Seluruh arsitektur inti `liveplay-engine` (134 berkas sumber TypeScript/TSX/CSS) yang dibagi menjadi **8 Bagian Logika Terukur** berdasarkan standar **6 Lapisan `CHANGE-IMPACT-GATE`** (`Kontrak → Server/Persistensi → Transport/Klien → Konsumen UI → Paritas Multi-Game → Verifikasi`).  
> **Dokumen Terkait:** [SRS.md](SRS.md) (spesifikasi historis per milestone `S01–S25`), [ARCHITECTURE-PERMANENT-BOUNDARIES.md](ARCHITECTURE-PERMANENT-BOUNDARIES.md) (batas permanen Engine vs Plugin), [STATUS.md](STATUS.md) (matriks fitur teruji).

---

## Ringkasan Inventaris Kode Aktual & Kepatuhan Batas 1.000 Baris

- **Total berkas kode aktif:** 134 berkas di `apps/`, `games/`, `packages/`, `packaging/`.
- **Kepatuhan batas keras `< 1.000 baris`:** 100% berkas berada di bawah 1.000 baris, namun **4 berkas berada di zona waspada (`>= 850 baris`)**:
  1. `games/warung-bakso/play.ts` (**980 baris**, sisa 20)
  2. `apps/server/index.ts` (**917 baris**, sisa 83)
  3. `apps/dashboard/index.tsx` (**909 baris**, sisa 91)
  4. `games/panjat-pinang/play.ts` (**851 baris**, sisa 149)

---

## Bagian 1 · Inti Engine, Multi-Game Registry & Kontrak `GamePlugin`

| Aspek | Kondisi Aktual di Kode | Aturan & Syarat Terukur |
| :--- | :--- | :--- |
| **Kontrak SDK** | `packages/game-sdk/index.ts` (96 baris): `LiveEvent`, `GamePlugin<T>`, `SessionSnapshot<T>` (`version: 1`), `DisplayReport`, `CameraMode`, `normalizeViewerText()`, `shouldReloadOverlayForGame()`. | Seluruh plugin game wajib mengimplementasikan `GamePlugin<T>` tanpa mengimpor modul `apps/server`. |
| **Session Core** | `packages/core/index.ts` (129 baris): state machine `ready → running ↔ paused → destroyed`, deduplikasi `event.id`, dan monotonic `seq`. | Event hanya diproses saat `status === 'running'`; reset menghasilkan `sessionId` baru dan mereset `seq`. |
| **Registry Multi-Game** | `games/registry.ts` (208 baris): `defaultRegistry` mendaftarkan `warung-bakso` (`DEFAULT_GAME_ID`) dan `panjat-pinang`, lengkap dengan `ttsRoles` dan `capabilities` (`closedLabel`, `cameraModes`, `coreLimitField`). | `gameId` wajib cocok `^[a-z0-9]+(?:-[a-z0-9]+)*$` (maks 48 kar); persistensi SQLite terisolasi per `<gameId>/v1` & `<gameId>/audio-v1`. |
| **Perpindahan Game** | `POST /api/game/switch` (`apps/server/index.ts:758`): membongkar game lama, reset TTS & display, memuat preset SQLite game baru, dan broadcast snapshot `gameId` baru. | Overlay `/game` & `/game.html` reload otomatis (`Cache-Control: no-store`); iframe pratinjau (`?preview=1`) tidak self-reload. |
| **Gate Verifikasi** | `tests/registry.test.ts`, `tests/session.test.ts`, `tests/game-switcher.test.ts`, `tests/packaging.test.ts`. | **DRIFT-02 terdeteksi:** `/api/game/switch` & `/api/config` belum menolak (`409`) saat `liveCycle?.isActive()`. |

---

## Bagian 2 · Transport, Keamanan Loopback, HTTPS Lokal (`mkcert`) & 3 Mode Tautan Siaran

| Aspek | Kondisi Aktual di Kode | Aturan & Syarat Terukur |
| :--- | :--- | :--- |
| **Keamanan & Akses** | `apps/server/index.ts:300–345`, `apps/server/local-https.ts` (52 baris), `apps/server/operator-token.ts` (26 baris). | Endpoint sensitif (`/api/recording`, `/api/live-studio/*`, `/api/live-cycle/*`, `/api/game/switch`, `/api/audio/*`, `/api/tunnel/config`) wajib menolak header tunnel (`x-forwarded-proto`/`cf-connecting-ip`) dengan `403`. |
| **HTTPS Lokal (`mkcert`)** | `resolveLocalHttps()` otomatis aktif jika `certs/localhost.pem` & `certs/localhost-key.pem` valid (`LIVEPLAY_LOCAL_HTTPS=auto`), fallback aman ke HTTP bila belum ada atau `--http`. | Alias `GET /game.html` setara `GET /game` (keduanya `Cache-Control: no-store`); WS otomatis naik ke `wss://`. Folder `certs/` diabaikan Git. |
| **3 Mode Tautan (`linkMode`)** | `apps/server/tunnel-config.ts` (183 baris): menyimpan `mode: 'local-https' | 'quick' | 'named'` terenkripsi AES-256-GCM (`tunnel.secrets.enc`) dan diekspos sebagai `linkMode` di `POST /api/operator`. | Pilihan mode di `TunnelPanel` langsung memperbarui state `operator.linkMode` di induk Dashboard (**zero polling lag**) sehingga tombol `Salin`, `Buka game` (`href={shareUrl}`), dan modal **Jadwal Siklus LIVE** berubah seketika. |
| **Verifikasi Quick/Named Tunnel** | `apps/server/tunnel.ts` (166 baris): status `ready` hanya diberikan setelah `GET <url>/game` publik mengembalikan HTTP 200 dengan root HTML LivePlay (batas tunggu DNS 12 menit). | Tidak ada status `ready` palsu sebelum hostname publik dapat diakses. |
| **Gate Verifikasi** | `tests/local-https.test.ts`, `tests/tunnel-config.test.ts`, `tests/tunnel.test.ts`, `tests/operator-token.test.ts`. | **DRIFT-05 terdeteksi:** `apps/server/terminal.ts:40` masih mencetak `origin + '/game'` (bukan `/game.html` saat HTTPS lokal aktif). |

---

## Bagian 3 · Lifecycle Sesi, Kontrol TikTok LIVE Studio & Jadwal Siklus LIVE

| Aspek | Kondisi Aktual di Kode | Aturan & Syarat Terukur |
| :--- | :--- | :--- |
| **Kontrol Sesi** | `POST /api/session/{start,pause,resume,reset,close}` (`apps/server/index.ts:859–875`). | Saat `liveCycle?.isActive()`, kontrol sesi manual ditolak (`409`) kecuali dari internal scheduler (`cycleInternalControl`). |
| **LIVE Studio & Siklus LIVE (Multi-Game)** | `apps/server/live-routes.ts` (107 baris), `apps/server/live-cycle.ts` (212 baris), `apps/server/live-studio.ts` (235 baris), `apps/server/live-studio-streamdeck.ts` (438 baris). | Seluruh endpoint `/api/live-studio/{status,start,end,stop}` dan `/api/live-cycle/{status,arm,stop}` aktif seragam untuk **semua `gameId`** (`warung-bakso`, `panjat-pinang`, dan game mendatang). |
| **Jadwal Terbatas (`S19.7` / `S20.1`)** | State machine `idle → scheduled → preparing_game → live → closing → ending → scheduled/completed`, terminal `stopped/fault`. Mendukung 2–12 slot, maks total 24 jam, horizon 7 hari, sumber `'local-https' | 'tunnel'`. | Tidak ada retry/start ulang otomatis bila slot terlewat, status Stream Deck `unknown/paused`, atau URL/tunnel berubah. |
| **Konsumen UI** | `apps/dashboard/components/live-studio-panel.tsx` (177 baris) & `live-cycle-modal.tsx` (172 baris) ditempatkan khusus di tab global `📡 Siaran LIVE`. | Modal jadwal otomatis mengisi `cycleSource` dari `operator.linkMode`. |
| **Gate Verifikasi** | `tests/live-cycle.test.ts`, `tests/live-cycle-server.test.ts`, `tests/live-studio-coins.test.ts`, `tests/live-studio-streamdeck.test.ts`. | **DRIFT-01 (KRITIS) terdeteksi:** Auto-end saat sesi tutup (`apps/server/index.ts:563`) masih mengecek `const warungEndOnly = entry.gameId === 'warung-bakso'`, sehingga game lain masih memanggil `liveStudio.stop()` (tutup aplikasi) alih-alih `endStream()` meski label UI menjanjikan Studio tetap terbuka! |

---

## Bagian 4 · Konektor TikFinity, Simulator, Normalisasi Input & Evaluasi Data

| Aspek | Kondisi Aktual di Kode | Aturan & Syarat Terukur |
| :--- | :--- | :--- |
| **Konektor TikFinity** | `packages/connectors/tikfinity/index.ts` (160 baris): WebSocket lokal `ws://127.0.0.1:<port>/` (bawaan `21213`, rebind dinamis via `setPort`), memetakan 7 kelas event (`chat`, `like`, `follow`, `share`, `member`, `gift` tunggal & `gift` streak final). | Hanya memproses streak final (`repeatEnd === true` atau `giftType !== 1`); meneruskan `diamondCount` asli sebagai `coins`; menormalisasi teks Unicode via `normalizeViewerText()`. |
| **Diagnostik Anonim** | `apps/server/index.ts:670`: `/api/operator` mengekspos `framesReceived`, `eventsMapped`, `lastFrameAt`, `lastEventAt`, `lastInvalidFrame` tanpa raw payload atau identitas penonton. | Membedakan socket terhubung (0 frame), frame malformed, dan event valid. |
| **Paritas Simulator** | `POST /api/simulate` & `POST /api/simulate/tikfinity-frame` (khusus mode `simulator`, memakai `mapTikFinity` produksi sambil mengunci `source: 'simulator'`). | Data sesi, profil, dan metrik simulator terisolasi total dari TikFinity LIVE. |
| **Evaluasi & Profil Lokal** | `apps/server/chat-eval.ts` (264 baris) menulis log anonim `logs/chat-eval-<gameId>.jsonl`; `games/warung-bakso/viewer-store.ts` (132 baris) menyimpan profil lokal di `settings.db` (retensi 90 hari, `scripts/viewer-data.mjs`). | Folder `logs/`, `recordings/`, dan `backups/` dilarang di-commit ke Git. |
| **Gate Verifikasi** | `tests/tikfinity.test.ts`, `tests/chat-eval.test.ts`, `tests/viewer-history.test.ts`, `scripts/audit-interactions.mjs`. | Lulus 100% pada mock TikFinity & simulator; koneksi TikFinity LIVE nyata tetap terpisah sebagai UAT perangkat. |

---

## Bagian 5 · Ekonomi Gift & Psikologi Saweran 6-Tier (`S25`)

| Aspek | Kondisi Aktual di Kode | Aturan & Syarat Terukur |
| :--- | :--- | :--- |
| **Single Source of Truth** | `packages/game-sdk/gift-catalog.ts` (209 baris): memuat **46 gift ikonik & lokal Indonesia** dari `daftar-gift-tiktok-koin.md` (1 koin hingga 44.999 koin) dan mengklasifikasikannya ke **6 Tier Psikologi**: `T1` (1), `T2` (2–29), `T3` (30–99), `T4` (100–499), `T5` (500–9.999), `T6` (10.000–44.999). | Prioritas nilai koin: `explicitCoins` (dari TikFinity) → kamus `TIKTOK_GIFT_CATALOG` → fallback 1 koin (`T1`). |
| **Menu Kurasi FYP-Safe** | `curatedGiftMenu()` menghasilkan **6 kartu ringkas** (1 per tier: Mawar, Parfum, Donat, Corgi, Galaxy, TikTok Universe) tanpa harga Rupiah/USD dan tanpa teks memaksa gift. | Digunakan oleh `giftMenu()` (Warung), `panjatGiftMenu()` (Panjat), `GiftSequencePanel` di kedua workspace Dashboard, `GenericGameWorkspace`, dan `apps/dashboard/simulator.ts`. |
| **Poin Gift Tunggal** | `👑 Poin Gift` ditampilkan sebagai 1 pilihan tunggal aktif (`+2 s/d +500 poin · 6-Tier T1–T6`) di seluruh workspace Dashboard; dropdown legacy `V3 Klasik` / `V1 Klasik` sudah dihapus dari UI. | Coin Strip global mencatat `totalCoins`, `verifiedCoins`, `giftCount`, `giftEvents`, dan `topGift`. |
| **Gate Verifikasi** | `tests/gift-catalog-v2.test.ts`, `tests/gift-catalog.test.ts`, `tests/ui-symmetry.test.ts`, `tests/panjat-renderer.test.ts`. | **DRIFT-03 & DRIFT-04 terdeteksi:** (a) `play.ts` kedua game belum meneruskan `e.data.coins` ke `resolveGift()`/`resolvePanjatGift()` dan masih menyimpan cabang dead-code `v3-legacy`/`v1-legacy`; (b) `apps/renderer/hype-hud.ts` & `apps/renderer-panjat/hype-hud.ts` masih memakai teks/opsi statis lama saat `giftBoard` 6-tier disembunyikan. |

---

## Bagian 6 · Audio, Ambience & TTS Multi-Provider (`S21`)

| Aspek | Kondisi Aktual di Kode | Aturan & Syarat Terukur |
| :--- | :--- | :--- |
| **Router Multi-Provider** | `apps/server/tts-router.ts` (478 baris), `tts-azure.ts` (278), `tts-edge.ts` (158), `tts-profiles.ts` (334), `tts-secrets.ts` (269), `audio-routes.ts` (246). | Mendukung `azure-tts`, `neural-edge`, dan `browser`. Dilengkapi L1 RAM + L2 Disk Cache (`cache/tts/`), Quota Guard F0 (`450.000/500.000` kar/bulan), dan Circuit Breaker fallback otomatis ke `neural-edge`. |
| **Keamanan Kredensial** | API Key Azure *write-only* via loopback + token operator (anti-tunnel `403`, anti-SSRF host Azure), terenkripsi AES-256-GCM di `settings.secrets.enc`; respons UI hanya menerima `maskedKey`. | API Key tidak pernah dikirim ke `/ws`, `/game`, terminal monitor, atau `logs/`. |
| **Peran Suara Dinamis** | `games/registry.ts` mendeklarasikan `ttsRoles` per game (`warung-bakso`: Koki + Pelanggan; `panjat-pinang`: MC + Warga); `TtsVoicePicker` merender kolom suara secara dinamis. | Mode Manual & Acak (termasuk rotasi otomatis per sesi baru dengan suara kontras antar-peran), disimpan per game di `<gameId>/tts-voice-v1`. |
| **Gate Verifikasi** | `tests/tts-secrets-azure.test.ts`, `tests/tts-router-profiles.test.ts`, `tests/audio-routes.test.ts`, `tests/tts.test.ts`, `tests/panjat-audio-tts.test.ts`. | **DRIFT-06 terdeteksi:** `apps/server/index.ts:600` masih mem-branch `if (snapshot.gameId === 'panjat-pinang')` untuk TTS server (game ke-3 belum punya hook TTS generik), dan L503 masih mem-branch `entry.gameId === 'warung-bakso'` saat kunci Azure dihapus. |

---

## Bagian 7 · Dashboard Permanen 3-Grup Sidebar, Pratinjau 9:16 & Kamera 4-Mode

| Aspek | Kondisi Aktual di Kode | Aturan & Syarat Terukur |
| :--- | :--- | :--- |
| **Sidebar 3 Grup Permanen** | `apps/dashboard/index.tsx` (909 baris) & `registry-meta.ts` (42 baris): **1. Pilih Game** (nama utuh tanpa badge versi/slot kosong), **2. Menu Game** (`🎮 Interaksi`, `⚙️ Gameplay`, `🔊 Audio & Cuaca`), **3. Siaran & Sistem** (`📡 Siaran LIVE`, `🔌 Sumber & Tunnel`). | Konsisten di semua `gameId`; `gameId` baru otomatis dilayani `GenericGameWorkspace` (149 baris) tanpa mengubah `apps/dashboard/index.tsx`. |
| **Pratinjau 9:16 & Kamera Permanen** | `apps/dashboard/theme.css:20` menghitung lebar kolom `aside` langsung dari tinggi viewport (`clamp(290px, calc((100dvh - 200px) * 9 / 16 + 24px), 460px)`) sehingga iframe `9:16` pas atas–bawah. | Bar kamera 4 mode standar (`Auto`, `Wide 3D`, `Hero`, `Orbit` via `postMessage({type:'liveplay:camera-mode'})`) tampil permanen di **semua game** dan sudah terhubung di kedua renderer (`apps/renderer/index.ts` & `apps/renderer-panjat/index.ts`). |
| **Audio Pratinjau & Recorder** | Tombol `Suara: Aktif/Mati` mengirim `liveplay:preview-audio`; tombol `Rekam (AI)` merekam kanvas + audio 9:16 (`POST /api/recording`, khusus mode simulator + loopback). | Mencegah *comb-filtering* multi-layar melalui `BroadcastChannel` / `ownerDisplayId`. |
| **Gate Verifikasi** | `tests/dashboard-multigame.test.ts`, `tests/dashboard.test.ts`, `tests/dashboard-sound.test.ts`, `tests/recorder.test.ts`. | **DRIFT-07 terdeteksi:** `CoreSettingsPanel` (`settings.tsx:70,302`), `readCoreConfig` (`config.ts:145`), dan `updateSessionControl`/`switchTtsEngine` (`index.tsx:362,422`) masih mem-branch `warung-bakso` alih-alih memakai `capabilities.coreLimitField` dan membuat `cooldown` opsional di `warung-bakso/preset.ts`. |

---

## Bagian 8 · Spesifikasi Terisolasi per Game Plugin & Register Drift Terukur

### 8.1 Batas Plugin Game Aktif
- **`warung-bakso` (`games/warung-bakso/*` + `apps/renderer/*`):** Antrean 30 pelanggan + maks 15 NPC (36 username acak + 8 warna baju), 4 meja + mangkuk tumpah + auto-clean, S08 reminder (8d/15d), emote (`JOGET/LOMPAT/MANTAP`), vote cuaca 3×, dialog S.A.N.J.U.N.G. V5/V6 state-aware + micro-challenge + drama 3D, serta profil penonton lokal (`evalChat`).
- **`panjat-pinang` (`games/panjat-pinang/*` + `apps/renderer-panjat/*`):** Tiang 15m + fisika oli 0–100%, antrean reguler (`PINANG`/Rose) & VIP (Parfum/koin tinggi), duel chat (`NAIK`/`LICIN`/`KAPUR`), cliffhanger penyelamatan 1 tangan, 4 fase makro, audio SFX/TTS 17-an, dan mode HUD aman FYP (`[PP-SAFE-FYP]`).
- **`gameId` Mendatang:** Cukup mendaftarkan `RegisteredGame` di `games/registry.ts` (dengan `ttsRoles` + `capabilities`) serta bundle renderer `/game-<gameId>.html` yang menerima `liveplay:camera-mode` & `liveplay:preview-audio` dan memanggil `shouldReloadOverlayForGame()`.

### 8.2 Register Audit Drift Aktual (`CHANGE-IMPACT-GATE` Backlog Terukur)

| ID Drift | Prioritas | Lokasi Kode Aktual | Ketidaksinkronan (*Gap*) | Kriteria Lulus Perbaikan |
| :--- | :---: | :--- | :--- | :--- |
| **DRIFT-01** | 🔴 Kritis | `apps/server/index.ts:563` | Auto-end saat sesi tutup hanya end-only untuk `warung-bakso`; game lain masih `liveStudio.stop()` (tutup aplikasi) meski UI menyatakan Studio tetap terbuka. | Hapus `warungEndOnly`; semua game memakai `endStream()` saat sesi tutup + tes lulus untuk `panjat-pinang`. |
| **DRIFT-02** | 🟠 Tinggi | `apps/server/index.ts:758,782` | `/api/game/switch` & `/api/config` belum menolak (`409 cycle_active`) saat `liveCycle?.isActive()`. | Tambah guard `liveCycle?.isActive()` → `409` + tes di `tests/live-cycle-server.test.ts`. |
| **DRIFT-03** | 🟠 Tinggi | `games/warung-bakso/play.ts:834,851`, `games/panjat-pinang/play.ts:548,557,585` | `resolveGift`/`resolvePanjatGift` belum menerima `e.data.coins`; `panjat-pinang` belum cek `giftPoints`; cabang legacy `v3-legacy`/`v1-legacy` masih tersisa. | Teruskan `e.data.coins`, hormati `giftPoints`, hapus cabang legacy (turunkan `warung-bakso/play.ts` < 850 baris & `panjat-pinang/play.ts` < 800 baris). |
| **DRIFT-04** | 🟠 Tinggi | `apps/renderer/hype-hud.ts`, `apps/renderer-panjat/hype-hud.ts` | Daftar opsi gift di `hype-hud` masih hardcode lama sementara `giftBoard` 6-Tier tersembunyi. | Sinkronkan strip/opsi HUD dengan 6-Tier `gift-catalog.ts` (FYP-Safe, tanpa harga IDR/USD). |
| **DRIFT-05** | 🟡 Sedang | `apps/server/terminal.ts:40` | Terminal mencetak `/game` saat HTTPS lokal aktif, sedangkan Dashboard & `live-cycle` memakai `/game.html`. | Cetak `/game.html` saat `origin.startsWith('https://')` + tes di `tests/terminal.test.ts`. |
| **DRIFT-06** | 🟡 Sedang | `apps/server/index.ts:503,600` | Fallback hapus kunci Azure & TTS server masih hardcode `warung-bakso`/`panjat-pinang`. | Jadikan `cooldown` opsional di `warung-bakso/preset.ts` & delegasikan hook TTS per game via registry/adapter. |
| **DRIFT-07** | 🟡 Sedang | `apps/dashboard/{settings.tsx,config.ts,index.tsx}` | `CoreSettingsPanel`, `readCoreConfig`, `updateSessionControl`, dan `switchTtsEngine` masih mem-branch `warung-bakso`. | Baca `capabilities.coreLimitField` dan kirim patch minimal `{sessionDurationSec, autoKillLiveStudio}` / `{tts, ttsEngine}` yang seragam untuk semua game. |
| **DRIFT-08** | 🟡 Sedang | `warung-bakso/play.ts` (980), `server/index.ts` (917), `dashboard/index.tsx` (909), `panjat-pinang/play.ts` (851) | 4 berkas di zona `>= 850` baris mendekati batas keras 1.000 baris. | Modularisasi bersamaan dengan `DRIFT-03` & `DRIFT-07` agar seluruh berkas `< 850` baris. |
