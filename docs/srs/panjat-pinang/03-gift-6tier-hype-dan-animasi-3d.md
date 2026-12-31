# Panjat Pinang 03 — Gift 6-Tier 17-an (Non-Makanan), Hype V3 & Akurasi Like

> **Sumber Kode:** `packages/game-sdk/gift-catalog.ts`, `games/panjat-pinang/gifts.ts`, `games/panjat-pinang/hype-tank.ts`, `games/panjat-pinang/hype-speech.ts`  
> **ID Spesifikasi:** `S25`, `PP-GIFT-17AN`, `PP-LIKE-ACCURACY`

---

## 1. Identitas Gift Unggulan 100% Non-Makanan Khas Lomba 17-an

Panjat Pinang **tidak menggunakan nama/tema gift makanan atau ATM Warung Bakso** pada menu unggulannya. Seluruh 6 Tier unggulan memakai gift non-makanan resmi dari `packages/game-sdk/gift-catalog.ts`, sementara seluruh 46 gift TikTok tetap diterima otomatis berdasarkan tier koin (*zero lost coins*) dan dipetakan deterministik ke adegan 3D aktif melalui `visualKeyForPanjatResolved()`:

**Daftar 6 Gift Berurutan di simulator** tampil vertikal, bernomor, satu gift per baris; setiap baris menyebut efek animasi dan event simulator yang tepat: Nusantara Coin (1) → kapur putih + tiket antre; Botol Harapan (9) → aura VIP + perisai; Topi (99) → pusaran angin + oli; Konfeti (100) → ledakan kembang api 17-an; Kembang Api (1.088) → jetpack roket merah-putih + tangga; Bundaran HI (16.999) → jetpack roket + finale. Kembang Api memakai simulator key `fireworks` agar ID, koin, dan tier T5 tidak berubah menjadi Galaxy. Finale Bundaran HI memakai visual inti yang juga dipakai beberapa gift tier tinggi; keterangan daftar menyebut pemakaian ulang itu. Deskripsi UI berasal dari `panjatGiftSequenceCatalog()` agar nama gift, key simulator, nilai koin, dan teks animasi menjadi satu sumber.

| Tier | Rentang Koin | Gift Resmi TikTok (Non-Makanan) | Kubu | Efek Khas Panjat Pinang 17-an | Visual 3D Target |
| :---: | :---: | :--- | :---: | :--- | :--- |
| **T1** | `1` | `🪙 Nusantara Coin` / `⚡ Petir` | Helper / Troll | **Kapur Tangan & Antre (`+0.8m`)** / **Angin Kencang (`-1.0m`)** | `rose` / `petir` |
| **T2** | `2–29` | `🍾 Botol Harapan` (`9k`) / `🫰 Jari Hati` (`5k`) | Helper (VIP) | **Jalur VIP #1–#2 + Perisai 4 dtk** (salip antrean & kebal awal) | `parfum` / `jarihati` |
| **T3** | `30–99` | `🧢 Topi` (`99k`) | Troll | **Topan & Siram Ember Oli (`+35%` Oli → Cliffhanger!)** | `topi` / `donat` |
| **T4** | `100–499` | `🎉 Konfeti` (`100k`) / `🔥 Api Unggun` (`388k`) | Panggung / Helper | **Panggung 17-an 360°** / **Obor Bakar Oli 0% + Dorong `+4m`** | `kacamata` / `confetti` |
| **T5** | `500–9.999` | `🎆 Kembang Api` (`1.088k`) / `🏆 Juara` (`1.500k`) | Helper Sultan | **Tangga Bambu Sultan (`+6m`) & Roket Puncak** | `moneygun` / `galaxy` |
| **T6** | `10.000–44.999` | `🏛️ Bundaran HI` (`16.999k`) / `🪐 TikTok Universe` | Legenda 17-an | **Pesta Kemerdekaan Puncak (`15m` seketika + Hall of Fame!)** | `galaxy` |

### Sinkronisasi Properti 3D & HUD Menu Gift (`comedy-props.ts`, `effects.ts`, `hype-hud.ts`)
- **Zero Aset Makanan/Hewan:** Seluruh properti 3D di `comedy-props.ts` dan `effects.ts` wajib bertema 17-an (Cincin **Kapur Putih 3D**, **Aura & Mahkota VIP**, **Ember Oli Hitam 3D**, **Obor/Petasan 17-an 3D**, **Kilat Zap**, **Pusaran Angin Topi 3D**, **Jetpack Roket Merah-Putih 3D**, serta **Bebek Karet Kolam Lumpur**). Dilarang menyisakan label atau mesh `Donat`, `Es Krim`, `Cabai`, `Parfum`, atau `Corgi`.
- **HUD Menu Gift 17-an (`hype-hud.ts`):** Mengambil langsung 6 gift unggulan dari `panjatGiftMenu()` / `PANJAT_CURATED_GIFTS` dan menampilkan baris aksi 17-an secara ringkas dan terbaca jelas di bawah tangki Hype (`Lv.1 🪙`, `Lv.2 🍾`, `Lv.3 🛢️`, `Lv.4 🧨`, `Lv.5 🎆`).

---

## 2. Formula 3-Lapis Bahan Bakar, Tangki Hype V3 & Akurasi `totalLikes` (`like-fuel.ts`, `hype-speech.ts`)
- **Formula 3-Lapis Bahan Bakar (*Everyone Plays Instantly — Zero Waiting*):**
  1. **❤️ Tap Like — Bahan Bakar Mikro Instan (`like-fuel.ts`):** Setiap akumulasi `5` tap like langsung memicu dorongan mikro **`+0.06m`** + percikan kapur halus (`likeFuelPulse`) saat `CLIMBING`, dengan batas anti-spam **`<= +0.36m/detik`** agar jari penonton tetap menempel di layar tanpa mengalahkan Komentar atau Gift.
  2. **💬 Komentar — Bahan Bakar Menengah Dua Sisi:** `NAIK`/`KAPUR` (`+0.65m`) vs `LICIN` (`-0.45m` & `+5%` oli) + `PINANG` (daftar antre).
  3. **🎁 Gift (T1–T6) — Bahan Bakar Turbo & Status VIP:** Dominasi instan (`+2m` s/d puncak `15m` / Oli `+35%` Cliffhanger) + karakter VIP bermahkota & gelembung komentar di bundaran.
- **Konversi Universal:** `1 koin = +15⚡` & `+2` skor Sultan; `Follow = +40⚡`; `Chat = +6⚡`; `Like` per milestone (`50`→`73`→maks `1.000`) = `+25⚡` + kurangi oli `-8%` + dorong `+0.5m`.
- **Proteksi Anti-Infinite-Loop (`hypeOverflowCap` — Opsional Live Tanpa Reset):** Mendukung 3 mode pada `3. Gameplay` (`cap-1-wave` default aman LIVE maks 1 Wave cadangan, `no-overflow` satu ledakan level tertinggi per aksi dan tanpa cadangan, serta `unlimited` khusus mode pesta/demo). Level yang dilewati tetap terbuka, tetapi tidak membuat rentetan burst. Skor Sultan & koin SQLite selalu tercatat 100% utuh.
- **Akurasi `totalLikes` & Carry Poin Like (`likePerPoint = 50`):**
  - `totalLikes` kumulatif sesi disimpan utuh di `state.totalLikes` (tidak pernah ter-reset oleh milestone).
  - Setiap penonton memiliki akumulator sisa (*carry*): tap kecil `15 + 20 + 15 = 50` menghasilkan **tepat `+1` poin** ke papan Sultan (`×2` saat fase bonus), tanpa hangus.
- **`Poin Gift` Tunggal:** Mengikuti toggle permanen lintas-game di Dashboard (`3. Gameplay`).
