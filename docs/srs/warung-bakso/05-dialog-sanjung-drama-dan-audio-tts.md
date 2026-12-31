# Warung Bakso 05 — Dialog S.A.N.J.U.N.G. V5/V6, Drama, Tantangan & Audio TTS

> **Sumber Kode:** `games/warung-bakso/director.ts`, `dialogue-seed.ts`, `dialogue-store.ts`, `dialogue-engine.ts`, `random-events.ts`, `challenges.ts`, `viewer-store.ts`, `ambience.ts`, `apps/renderer/random-events-visual.ts`, `apps/renderer/ambience.ts`, `apps/renderer/tts.ts`, `apps/server/tts.ts`  
> **ID Spesifikasi:** `S06`, `S21`, `S22`, `S23`, `S24`

---

## 1. Bank Dialog S.A.N.J.U.N.G. V5/V6 (`S22`, `S23`)

Lima kategori `OTHER_OFF_MENU`, `OTHER_HOW_TO`, `OTHER_GREET_BYE`, `OTHER_PRAISE`, dan `OTHER_RANDOM_SAFE` telah ditambahkan ke bank SQLite Warung. Seed aditif menyediakan 100+ template aktif per kategori, empat tone, dan fragmen fallback. Respons hanya dipertimbangkan setelah parser komentar Warung tidak mengenali perintah dan operator mengaktifkan **Jawab chat di luar perintah** bersama dialog V5. Sakelar bawaan OFF. Respons dibuang saat gift, dialog lain, reminder, drama, tantangan, atau penutupan aktif; tidak ada antrean. Jeda minimal 18 detik antarrespons ruangan dan 45 detik per `(source,userId)` memakai jam sesi, lalu direset ketika sesi baru ditetapkan. Teks komentar mentah tidak masuk template TTS. Bank Panjat Pinang tidak berubah.

Aturan keyword operator berada di Dashboard Warung dan tabel `other_chat_keywords` pada `settings.db`. Operator dapat menambah, mengaktifkan/menonaktifkan, dan menghapus aturan lewat `/api/dialogue` (`keyword-list`, `keyword-add`, `keyword-toggle`, `keyword-delete`) dengan autentikasi operator. Pilihan bucket adalah lima `OTHER_*` atau `DROP_SILENT`. Pencocokan dibatasi ke kata utuh atau kalimat persis; mode substring ditolak sampai ada pratinjau tabrakan. Keyword dinormalisasi ke huruf kecil, 2–40 karakter, maksimal 5 kata, hanya huruf/angka/spasi, maksimal 100 aturan per game. Aturan `DROP_SILENT` aktif menang atas bucket lain; parser perintah tetap mendahului seluruh aturan. Perubahan berlaku untuk komentar berikutnya tanpa reset. Aturan tidak menyimpan teks chat penonton dan tidak tersedia pada API bank Panjat Pinang.

> **`WB-VIP-CTA-100`:** Kategori `BAKSO_FOLLOW_REQUIRED` dan `VIP_ACCESS_EXPLAIN` masing-masing memiliki 100 kalimat utuh unik aktif di SQLite. Penolakan order harus jujur; ajakan VIP bersifat opsional dan tidak menyiratkan gift menghapus syarat follow. Seed aditif dan seleksi tetap memakai engine/cooldown/LRU. Lihat [SRS order follow](28-follow-gated-order-dan-prioritas.md).

- **Bank Awal (`WB-SANJUNG-100`):** Ke-35 kategori Warung Bakso memiliki sedikitnya 100 template utuh unik aktif setelah seed SQLite dimuat, termasuk `PAY_HONEST`. Setiap kategori memiliki sedikitnya 25 entri untuk setiap tone `warm`, `flattery`, `comedy`, dan `hype`; kategori dengan 100 seed lama dapat berisi lebih dari 100 baris karena penambahan tone bersifat aditif. Variasi disusun dari inti kejadian di `dialogue-variety.ts`, didaftarkan melalui `dialogue-seed.ts`, lalu dimasukkan dengan `INSERT OR IGNORE` oleh `dialogue-store.ts`. Teks kustom, status nonaktif, dan izin kata operator tidak ditimpa. Hitungan ini berlaku untuk bank awal setelah inisialisasi; operator tetap boleh menonaktifkan atau mengosongkan bank.
- **Seleksi Gaya:** Saat tone gaya tersedia dalam kandidat yang lolos konteks, batas panjang, dan filter, engine hanya memilih tone itu. Fragmen dipakai sebagai fallback saat kategori belum punya 100 kandidat template yang cocok; sub-intent VIP, tantangan, drama, rekap, dan hasil interaksi tetap disaring lebih dulu. Kategori `SNIPING` serta sub-intent `hype_burst` lama tetap tersimpan tanpa pemicu runtime aktif.
- **Pengelolaan:** Kategori `CHAT_GIMMICK` dan lima kategori Modul 8 lain tetap mengikuti SOP 5 Langkah *Zero Hardcode Speech*; Dashboard mendukung tambah, nonaktifkan, ekspor JSON, dan pengelolaan per kategori pada tab Dialog & Reaksi. Sesuai keputusan pemilik, bagian impor khusus di Gameplay dihapus dan kontrol impor tidak tampil pada tab Dashboard Warung Bakso. Endpoint impor server dan validasinya tetap ada.
- **Ketetapan Logika Database:** Mengikuti spesifikasi lintas-game `S27` di [07-sanjung-dialogue-viewer-history.md](../07-sanjung-dialogue-viewer-history.md).
- **Impor JSON:** Kontrak endpoint menerima satu batch maksimal 500 entri dan body 512 KB. Kata yang diblokir, termasuk `pelit`, ditolak secara bawaan; izin eksplisit hanya berlaku untuk entri terfilter yang diajukan ulang dan disimpan di `dialogue_entries.allow_banned`, sehingga engine dapat memutar TTS entri itu. Opsi endpoint `replaceSeed` hanya mematikan seed pada kategori dengan minimal satu entri custom yang berhasil diimpor; baris seed tidak dihapus, kategori lain tidak berubah, dan opsi default OFF. Batas panjang, placeholder, kategori, dan ID tetap divalidasi. Kontrol impor Dashboard Warung Bakso saat ini dihapus.
- **Popup konfirmasi bank:** aksi `Kosongkan Bank` menggunakan `DashboardConfirmDialog` berpenampilan Dashboard, dengan Escape/batal, fokus keyboard, serta pilihan konfirmasi yang jelas; tidak memakai popup browser. Konfirmasi impor tetap menjadi kontrak endpoint, tetapi tidak tersedia lewat kontrol Dashboard Warung Bakso saat ini.
- **Gaya Koki (`dialogueStyle`):** empat pilihan bawaan dan nama gaya custom dinamis disimpan sebagai slug lowercase (`[a-z0-9][a-z0-9_-]{1,31}`). Pilihan bawaan tetap:
  - `heboh-sultan` → tone `hype`
  - `lucu-tongkrongan` → tone `comedy`
  - `hangat-ramah` → tone `flattery`
  - `tenang` → tone `warm`
  *(Impor JSON custom memetakan `speaker` dan `tone`/`dialogueStyle` ke nilai SQLite. Tone custom dinormalisasi menjadi slug; gaya aktif memprioritaskan entri bank dengan tone yang sama.)*
- Dropdown gaya membaca tone aktif dari bank SQLite; gaya custom yang sedang digunakan tetap muncul walau tidak lagi ada pada daftar tone aktif. **Tambah gaya custom** mengaktifkan slug baru tanpa reset sesi; impor entri dengan `tone` yang sama menyediakan variasi ucapan untuk gaya itu. Jika belum ada entri aktif dengan tone sama, engine mempertahankan ketersediaan ucapan dan memakai kandidat yang tersedia sampai bank berisi tone tersebut.

### 1.1 Logika TTS `BAKSO_FOLLOW_REQUIRED` & Bank Kosong (`TARGET`)
- **Prioritas & Pemicu:** `BAKSO_FOLLOW_REQUIRED` (`{name}`) dipanggil dengan `priority: true` saat order ke-3+ (reguler/VIP) ditolak karena belum follow (`gate === 'follow_required'`).
- **Anti-Spam Per User:** Ucapan penolakan beruntun dibatasi 15 detik per `(source, userId)` sejak ucapan berhasil dipilih. Order tetap ditolak selama syarat follow belum terpenuhi. Penonton lain dapat menerima ucapan sendiri; sesi baru menghapus batas sebelumnya.
- **Bank Kosong (`0` kalimat):** Jika bank dialog kategori tertentu dikosongkan (`Kosongkan Bank` / mode rilis kosong), game tetap berjalan normal tanpa crash dan tidak memutar TTS statis hardcode.
- **Duet 2 Peran (`duetEnabled`):** Bila kalimat terpilih memiliki `reply`, Koki (Suara 1) dan Pelanggan/Gadis Warung (Suara 2) saling bersahutan di gelembung dialog & TTS.
- **Anti-Repetisi & Variasi Variabel:** `dialogue-engine.ts` mengisi variabel dinamis (`freeSeats`, `dirtyBowls`, `servedTotal`, `nextMilestone`, `toMilestone`, `lastGuest`, `weatherNow`, `totalLikes`, `userLikes`, `points`) dan melacak tingkat kejenuhan (*saturation*) agar kalimat tidak monoton. Variabel lama `level` dan `wave` masih dapat dibaca pada entri SQLite kustom lama, tetapi tidak diisi dari Tangki Hype bersama.
- **Pemicu skor pribadi dan FEVER (`hype-speech.ts`):** `CROWN_COUP` dipicu saat pemimpin `#1 Sultan Bakso` berganti (`cooldown 15 dtk`); `EGO_SPARK` dengan `subIntent: 'fever_active'` dipicu saat FEVER 2× aktif. Pemicu `SNIPING` dan `hype_burst` dari Tangki Hype bersama telah dihentikan. Kalimat lama di SQLite tetap disimpan agar data operator tidak hilang.

## 2. Interaction Director & Rasio CTA 3:1 (`director.ts`)

- **Deteksi Suasana Ruangan (`roomBand`):** Mengklasifikasikan aktivitas ruangan ke `quiet`, `active`, atau `hype` berdasarkan laju chat, pesanan, like, dan gift.
- **Disiplin Rasio CTA 3:1:** Ajakan (`SOFT_CTA`) diseimbangkan ketat antara CTA gratis (`follow` / `free` seperti ketik `BAKSO` atau tap layar) dan CTA `gift`, dengan bukti pengiriman `shown`/`playback` serta fallback terukur saat klip neural `clip_ready` terkirim ke LIVE Studio (mencegah `SOFT_CTA:gift` terkunci `0×`).
- **Variasi CTA Gift:** Delapan seed `soft_cta_gift_var_001–008` menambah susunan ucapan dengan empat nada. Seed baru masuk SQLite tanpa mengubah teks atau status aktif entri lama milik operator. Mesin dialog tetap memakai cooldown/LRU yang sama; ambang pesanan, rasio director, dan frekuensi CTA tidak berubah.
- **Jeda Anti-Jenuh `ROUTINE_SUMMARY`:** Interval rekap rutin dinaikkan ke `55` detik (`ROUTINE_MS = 55000`) dan teks `challenges.ts` menggunakan pool variasi rotatif agar tidak repetitif.
- **Pembersihan Teks TTS & Evaluasi Permanen:** `normalizeSpeechText()` menghapus artefak `·`, pengumuman Hype Burst memakai kalimat natural tanpa kata `"kirim/atas"`, server menyimpan `logs/anim-eval-<gameId>.jsonl` + `sessionId` + `totalLikesRoom`, dan rapor sesi dapat dicetak kapan saja lewat `npm run eval:report [gameId]`.
- **Sapaan Penonton Masuk (`joinGreetEnabled`, `joinCooldownSec` default `20` dtk):** Menyambut penonton baru atau *returning viewer* tanpa menabrak dialog prioritas tinggi (`SOFT_CTA` / `RANDOM_EVENT` / `closingSpeech`).

---

## 3. 5 Drama Warung Acak (`random-events.ts` & `random-events-visual.ts`)

- Diaktifkan lewat `dramaEnabled` dengan interval `dramaIntervalSec` (default `70` detik, minimum `60` detik).
- Menampilkan kejadian spontan khas warung bakso lengkap dengan dialog koki, aksen properti/animasi 3D di `random-events-visual.ts`, dan respons penonton.
- Drama **Corgi Lapar** telah dihapus dari katalog acak, seed dialog, dan pemicu visual. Saat store dibuka, seed lama `hungry_corgi_*` dinonaktifkan; entri kustom operator tidak disentuh. Gift Corgi tetap tersedia sebagai mekanik gift tersendiri.

---

## 4. Micro-Challenge Interaktif (`challenges.ts`)

Tantangan singkat berdurasi terbatas (~30 detik) yang muncul sebagai banner di bawah Tangki Hype untuk memancing partisipasi chat/tap:
- `challenge-clean`: Minta penonton mengetik `bersih` saat mangkuk kotor menumpuk (`>= 2` mangkuk).
- `challenge-joget`: Minta penonton mengetik `joget` untuk pesta lampu & sorak.
- `challenge-pedas`: Minta pesanan/emote `pedas` untuk bonus sorak koki.
- `challenge-weather`: Minta penonton mengetik permintaan cuaca (`hujan`/`malam`) untuk mengubah suasana.
- `challenge-tap-wake`: Ajak penonton tap layar saat ruangan sunyi (`quiet`).

Kontrol live tersedia di **Aturan Gameplay (tanpa reset)** dan tidak mengubah `v5Dialogue` atau `dramaEnabled`:
- `microChallengesEnabled` bawaan `true`; OFF membatalkan challenge aktif dan menghapus banner/status pada snapshot berikutnya tanpa ucapan menang/kedaluwarsa. OFF juga membatalkan efek bersih tertunda dari challenge. Status ON/OFF dan interval disimpan bersama preset agar pembacaan operator setelah penyimpanan tidak mengembalikan nilai lama. Dialog V5, drama, antrean, serta sesi tetap berjalan.
- `microChallengeIntervalSec` bawaan `120`, valid `60–600` detik. Interval mengukur jarak minimum dari awal satu challenge ke awal berikutnya; durasi aktif/hasil termasuk dalam hitungan. Kondisi yang belum layak, ruang hype, gift/reminder sibuk, atau sesi tertutup dapat memperpanjang jarak.
- Ketika ON kembali setelah OFF, challenge yang dibatalkan tidak dipulihkan. Challenge baru menunggu interval penuh dan kondisi pembuka yang layak. Pengaturan berlaku langsung tanpa reset sesi.
- Pada sesi baru, pembuka pertama tetap memiliki jeda awal 20 detik. Kontrol ini hanya berlaku ketika V5 aktif karena engine challenge berada di alur V5.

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
