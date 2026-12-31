# Warung Bakso 05 — Dialog S.A.N.J.U.N.G. V5/V6, Drama, Tantangan & Audio TTS

> **Sumber Kode:** `games/warung-bakso/director.ts`, `dialogue-seed.ts`, `dialogue-store.ts`, `dialogue-engine.ts`, `random-events.ts`, `challenges.ts`, `viewer-store.ts`, `ambience.ts`, `apps/renderer/random-events-visual.ts`, `apps/renderer/ambience.ts`, `apps/renderer/tts.ts`, `apps/server/tts.ts`  
> **ID Spesifikasi:** `S06`, `S21`, `S22`, `S23`, `S24`

---

## 1. Bank Dialog S.A.N.J.U.N.G. V5/V6 (`S22`, `S23`)

- **Bank Awal:** `344+` kalimat terkurasi di `dialogue-seed.ts`, termasuk sekurangnya 100 variasi `PAY_HONEST` berbeda untuk ucapan koki sesudah pelanggan berjalan ke konter. Baris baru dimasukkan secara aditif ke SQLite melalui `dialogue-store.ts` tanpa menimpa dialog operator. Kategori `CHAT_GIMMICK` dan lima kategori Modul 8 lain tetap mengikuti SOP 5 Langkah *Zero Hardcode Speech*; Dashboard mendukung tambah, nonaktifkan, impor/ekspor JSON, serta tombol **Salin Prompt AI**.
- **Ketetapan Logika Database:** Mengikuti spesifikasi lintas-game `S27` di [07-sanjung-dialogue-viewer-history.md](../07-sanjung-dialogue-viewer-history.md).
- **4 Gaya Koki (`dialogueStyle`):**
  - `heboh-sultan` → tone `hype`
  - `lucu-tongkrongan` → tone `comedy`
  - `hangat-ramah` → tone `flattery`
  - `tenang` → tone `warm`
- **Duet 2 Peran (`duetEnabled`):** Bila kalimat terpilih memiliki `reply`, Koki (Suara 1) dan Pelanggan/Gadis Warung (Suara 2) saling bersahutan di gelembung dialog & TTS.
- **Anti-Repetisi & Variasi Variabel:** `dialogue-engine.ts` mengisi variabel dinamis (`freeSeats`, `dirtyBowls`, `servedTotal`, `nextMilestone`, `toMilestone`, `lastGuest`, `weatherNow`, `totalLikes`, `userLikes`, `points`, `level`, `wave`) dan melacak tingkat kejenuhan (*saturation*) agar kalimat tidak monoton.
- **Integrasi 4 Pemicu Hype V4.1 & Akurasi Like (`hype-speech.ts`):**
  1. **`CROWN_COUP` (`TAKHTA BARU`):** Dipicu otomatis saat pemimpin `#1 Sultan Bakso` berganti (`cooldown 15 dtk`) menyebut nama & skor akurat pemimpin baru.
  2. **`SNIPING` (`≥ 85%` ambang level):** Dipicu saat energi Hype masuk zona sniping (`cooldown 35 dtk` / 1× per level) agar penonton mendengar eskalasi meski overlay `.hype-hud` tidak ditampilkan.
  3. **`HYPE_BURST` (`Lv.1 → Lv.5` / Wave Rollover):** Dipicu untuk burst tertinggi per batch (baik dari Like, Follow, Chat, Gift, maupun `overflowBank`) dengan `subIntent: 'hype_burst'`.
  4. **`FEVER 2×` Aktif:** Dipicu 1× saat `feverRemainingMs` bertransisi `0 → 15.000 ms` dengan `subIntent: 'fever_active'`.

## 1.1 Tap Layar / Like Menjadi TTS (`P23`, `WB-TAP-TTS-100`)

### Kebutuhan
- Tap layar TikTok diterima game sebagai event `LIKE`. Jika connector mengirim `count > 1`, hitungan itu adalah satu batch tap dari pengirim, bukan permintaan untuk memutar satu TTS per tap mentah.
- Setiap batch LIKE yang diterima harus mendapat pengakuan suara TTS saat suara dan S.A.N.J.U.N.G. aktif. Kalimat menyapa pengirim dan menyebut jumlah tap bila tersedia. Event ganda ditolak dengan deduplikasi `(source, eventId)`.
- Sediakan sekurangnya **100 template kalimat unik yang aktif** pada `dialogue_entries` SQLite, gabungan kategori `LIKE` dan `LIKE_STREAK`. Angka 100 harus berasal dari baris kalimat utuh yang tersimpan, bukan hanya jumlah kombinasi fragmen. Seed ditambahkan aditif dan tidak mengubah dialog operator yang sudah ada.
- Pilih kalimat secara acak dari kandidat yang lolos tone/roomBand dan cooldown; gunakan LRU/anti-repetisi engine. Template mendukung variabel `{name}`, `{count}`, `{totalLikes}`, dan `{userLikes}`. Ucapan harus FYP-Safe dan hasil setelah substitusi tetap tunduk pada batas panjang serta validasi bank S.A.N.J.U.N.G.
- Like yang masuk saat suara lain/adegan gift berprioritas diproses tidak boleh hilang. Simpan sebagai batch tertunda; gabungkan hitungan selama antrean penuh, lalu ucapkan pada slot berikutnya. Jika batch gabungan mencakup beberapa pengirim, jangan mengaitkan seluruh hitungan kepada satu nama; gunakan sapaan umum dan jumlah total.
- TTS satu batch tidak mengubah hitungan like, Hype, FEVER, leaderboard, maupun event challenge yang telah berjalan. Pengaturan suara mati atau V5 nonaktif tetap menghormati mute/disable operator; event tetap dihitung sesuai aturan game.

### Keadaan Implementasi Saat Ini
- Parser event `LIKE` dan bank kategori `LIKE`/`LIKE_STREAK` sudah ada; engine juga mempunyai template SQLite dan komposisi fragmen. Namun runtime saat ini hanya mencoba ucapan langsung ketika V5 aktif dan director mengizinkan; jika tidak, jumlah like masuk ke rekap rutin. Tidak ada kriteria atau tes yang memastikan 100 baris kalimat utuh khusus respons tap, dan respons per batch belum dijamin saat dialog prioritas menahan ucapan.
- Bagian ini menetapkan target perubahan; **belum berarti perilaku runtime sudah memenuhi `WB-TAP-TTS-100`**.

### Kriteria Penerimaan
1. Saat V5 dan TTS aktif, satu batch LIKE menghasilkan tepat satu respons TTS; `count=25` tidak menghasilkan 25 klip.
2. Tes database membuktikan ada minimal 100 template aktif, unik, valid, FYP-Safe, dan terisolasi untuk `warung-bakso`.
3. Pemilihan dari bank bervariasi dan anti-repeat; setiap kalimat menyebut nama/count dengan tepat bila hanya satu pengirim.
4. Beberapa batch yang datang saat dialog gift/prioritas berjalan dikumpulkan dan akhirnya diucapkan tanpa kehilangan hitungan atau menggandakan TTS.
5. Dengan V5 atau TTS dimatikan, tidak ada playback suara; hitungan like, Hype, FEVER, dan challenge tetap sesuai perilaku sebelumnya.
6. Restart game tidak menghapus seed operator; tes audit membuktikan kategori dan placeholder tersedia dinamis di Bank S.A.N.J.U.N.G./impor-ekspor.

---

## 2. Interaction Director & Rasio CTA 3:1 (`director.ts`)

- **Deteksi Suasana Ruangan (`roomBand`):** Mengklasifikasikan aktivitas ruangan ke `quiet`, `active`, atau `hype` berdasarkan laju chat, pesanan, like, dan gift.
- **Disiplin Rasio CTA 3:1:** Ajakan (`SOFT_CTA`) diseimbangkan ketat antara CTA gratis (`follow` / `free` seperti ketik `BAKSO` atau tap layar) dan CTA `gift`, dengan bukti pengiriman `shown`/`playback` serta fallback terukur saat klip neural `clip_ready` terkirim ke LIVE Studio (mencegah `SOFT_CTA:gift` terkunci `0×`).
- **Variasi CTA Gift:** Delapan seed `soft_cta_gift_var_001–008` menambah susunan ucapan dengan empat nada. Seed baru masuk SQLite tanpa mengubah teks atau status aktif entri lama milik operator. Mesin dialog tetap memakai cooldown/LRU yang sama; ambang pesanan, rasio director, dan frekuensi CTA tidak berubah.
- **Jeda Anti-Jenuh `ROUTINE_SUMMARY`:** Interval rekap rutin dinaikkan ke `55` detik (`ROUTINE_MS = 55000`) dan teks `challenges.ts` menggunakan pool variasi rotatif agar tidak repetitif.
- **Pembersihan Teks TTS & Evaluasi Permanen:** `normalizeSpeechText()` menghapus artefak `·`, pengumuman Hype Burst memakai kalimat natural tanpa kata `"kirim/atas"`, server menyimpan `logs/anim-eval-<gameId>.jsonl` + `sessionId` + `totalLikesRoom`, dan rapor sesi dapat dicetak kapan saja lewat `npm run eval:report [gameId]`.
- **Sapaan Penonton Masuk (`joinGreetEnabled`, `joinCooldownSec` default `20` dtk):** Menyambut penonton baru atau *returning viewer* tanpa menabrak dialog prioritas tinggi (`SOFT_CTA` / `RANDOM_EVENT` / `closingSpeech`).

---

## 3. 6 Drama Warung Acak (`random-events.ts` & `random-events-visual.ts`)

- Diaktifkan lewat `dramaEnabled` dengan interval `dramaIntervalSec` (default `120` detik, minimum `60` detik).
- Menampilkan kejadian spontan khas warung bakso lengkap dengan dialog koki, aksen properti/animasi 3D di `random-events-visual.ts`, dan respons penonton.

---

## 4. Micro-Challenge Interaktif (`challenges.ts`)

Tantangan singkat berdurasi terbatas (~30 detik) yang muncul sebagai banner di bawah Tangki Hype untuk memancing partisipasi chat/tap:
- `challenge-clean`: Minta penonton mengetik `bersih` saat mangkuk kotor menumpuk (`>= 2` mangkuk).
- `challenge-joget`: Minta penonton mengetik `joget` untuk pesta lampu & sorak.
- `challenge-pedas`: Minta pesanan/emote `pedas` untuk bonus sorak koki.
- `challenge-tap-wake`: Ajak penonton tap layar saat ruangan sunyi (`quiet`).

### 4.1 Ucapan Tantangan dari Bank SQLite (`WB-SANJUNG-CHALLENGE`)

- Teks banner tantangan tetap mengikuti status dan variabel tantangan aktual (jenis, progres, pemenang, jumlah mangkuk); ucapan TTS untuk pembukaan, progres, kemenangan, dan kedaluwarsa harus dipilih dari bank S.A.N.J.U.N.G. SQLite, bukan dari string speech langsung di `challenges.ts`.
- Pilihan bank memakai sub-intent per jenis tantangan dan fase. Variabel penonton diproses lewat sanitizer dialog yang ada; ucapan tidak boleh menyebut tantangan berhasil bila hasil belum terjadi.
- Dialog tantangan tunduk pada V5, filter FYP-Safe, giliran bicara, cooldown, anti-repetisi, dan batas TTS yang sama. Satu interaksi tidak menghasilkan beberapa ucapan.
- Setiap sub-intent memiliki beberapa seed berbeda agar tidak mengulang teks identik; Dashboard dapat mengelolanya melalui Bank S.A.N.J.U.N.G.

### 4.2 Event dan hasil interaksi dari SQLite (`WB-SANJUNG-EVENTS`)

- Dialog buka/hasil/selesai dari Drama Warung Acak memakai kategori `DRAMA_EVENT` dengan sub-intent berdasarkan event dan fase; teks HUD drama tetap mencerminkan event aktual.
- Ucapan perubahan cuaca hanya diputar setelah override aktif (VIP atau quorum 3 voter), bukan pada setiap vote. Selesai membersihkan meja hanya diucapkan setelah animasi koki selesai membersihkan meja yang diminta penonton.
- Rekap like/pesanan memakai teks hasil seleksi bank `ROUTINE_SUMMARY`; runtime tidak mengganti teks terpilih dengan kalimat statis.
- Seluruh event hasil tunduk pada giliran bicara, prioritas, cooldown, V5, filter FYP-Safe, dan anti-repetisi; aksi yang gagal/ditolak tidak boleh diumumkan sebagai berhasil.

---

## 5. Profil Penonton Lokal & Privasi (`S24` — `viewer-store.ts`)

- Menyimpan jejak interaksi ringan di SQLite lokal (`visits`, `orders`, `likes`, `coins`, `lastSeen`) untuk mengenali *returning viewer* dan menghitung gelar ego 6 tingkat (`Tamu Baru` → `Warga Warung` → `Jempol Sakti` → `Juragan Kuah` → `Bos Muda` → `Sultan Warung`).
- Data penonton bersifat **lokal-only** dan dilarang di-commit ke repositori.

---

## 6. Ambience Sinkron & TTS 2-Peran (`S06`, `S21`)

- **Ambience (`ambience.ts`):** Memutar audio latar `/angin.mp3` dan `/hujan.mp3` yang volumenya menyesuaikan suasana aktif (`tenang/angin/hujan/malam`) dan preset operator di `3. Audio & Cuaca`.
- **TTS 2-Peran (`ttsRoles` pada `games/warung-bakso/index.ts`):**
  - **Suara 1 (Koki Warung):** Narasi utama, sambutan, pengumuman gift, drama, dan pamitan 30d.
  - **Suara 2 (Pelanggan / Gadis):** Sahutan duet (`reply`) & reaksi pelanggan.
  - **Mesin Multi-Provider:** Mendukung `Azure AI Speech` (multi-suara & kuota terpantau) maupun fallback Web Speech / lokal melalui `apps/server/tts.ts` & `apps/renderer/tts.ts`, disinkronkan lewat kunci SQLite `warung-bakso/audio-v1`.
