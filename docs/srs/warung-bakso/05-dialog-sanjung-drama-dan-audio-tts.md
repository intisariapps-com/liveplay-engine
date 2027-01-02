# Warung Bakso 05 — Dialog S.A.N.J.U.N.G. V5/V6, Drama, Tantangan & Audio TTS

> **Sumber Kode:** `games/warung-bakso/director.ts`, `dialogue-seed.ts`, `dialogue-store.ts`, `dialogue-engine.ts`, `random-events.ts`, `challenges.ts`, `viewer-store.ts`, `ambience.ts`, `apps/renderer-warung-bakso/random-events-visual.ts`, `apps/renderer-warung-bakso/ambience.ts`, `apps/renderer-warung-bakso/tts.ts`, `apps/server/tts.ts`  
> **ID Spesifikasi:** `S06`, `S21`, `S22`, `S23`, `S24`, `WB-SANJUNG-SESSION-ROTATION`

---

## 1. Bank Dialog S.A.N.J.U.N.G. V5/V6 (`S22`, `S23`)

Lima kategori `OTHER_OFF_MENU`, `OTHER_HOW_TO`, `OTHER_GREET_BYE`, `OTHER_PRAISE`, dan `OTHER_RANDOM_SAFE` telah ditambahkan ke bank SQLite Warung. Seed aditif menyediakan 100+ template aktif per kategori, empat tone, dan fragmen fallback. Respons hanya dipertimbangkan setelah parser komentar Warung tidak mengenali perintah dan operator mengaktifkan **Jawab chat di luar perintah** bersama dialog V5. Sakelar bawaan OFF. Respons dibuang saat gift, dialog lain, reminder, drama, tantangan, atau penutupan aktif; tidak ada antrean. Jeda minimal 18 detik antarrespons ruangan dan 45 detik per `(source,userId)` memakai jam sesi, lalu direset ketika sesi baru ditetapkan. Teks komentar mentah tidak masuk template TTS. Bank Panjat Pinang tidak berubah.

Aturan keyword operator berada di Dashboard Warung dan tabel `other_chat_keywords` pada `settings.db`. Operator dapat menambah, mengaktifkan/menonaktifkan, dan menghapus aturan lewat `/api/dialogue` (`keyword-list`, `keyword-add`, `keyword-toggle`, `keyword-delete`) dengan autentikasi operator. Pilihan bucket adalah lima `OTHER_*` atau `DROP_SILENT`. Pencocokan dibatasi ke kata utuh atau kalimat persis; mode substring ditolak sampai ada pratinjau tabrakan. Keyword dinormalisasi ke huruf kecil, 2–40 karakter, maksimal 5 kata, hanya huruf/angka/spasi, maksimal 100 aturan per game. Aturan `DROP_SILENT` aktif menang atas bucket lain; parser perintah tetap mendahului seluruh aturan. Perubahan berlaku untuk komentar berikutnya tanpa reset. Aturan tidak menyimpan teks chat penonton dan tidak tersedia pada API bank Panjat Pinang.

> **`WB-VIP-CTA-100`:** Kategori `BAKSO_FOLLOW_REQUIRED` dan `VIP_ACCESS_EXPLAIN` masing-masing memiliki 100 kalimat utuh unik aktif di SQLite. Penolakan order harus jujur; ajakan VIP bersifat opsional dan tidak menyiratkan gift menghapus syarat follow. Seed tetap aditif; dialog yang benar-benar dipilih masuk ledger tanpa-pengulangan sampai sesi berakhir. Lihat [SRS order follow](28-follow-gated-order-dan-prioritas.md).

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

### 1.2 Prioritas Dialog, TTS, dan Komentar (`play.ts`, `director.ts`, `apps/server/tts.ts`)

Bagian ini mendokumentasikan prioritas runtime yang benar-benar diterapkan. Prioritas bukan satu antrean universal: state dialog game, suara dari VoiceRule, komentar luar perintah, pengumuman penutupan, reminder, dan cue TTS memakai jalur serta aturan berbeda.

#### Prioritas saat memilih dialog game

1. **Pemeriksaan V5 dan bank.** `say()` menolak ucapan jika V5 mati, kecuali `PAY_HONEST`, atau jika engine dialog tidak tersedia. Kandidat harus berhasil dipilih dari bank SQLite dan lolos `director.speech()`; panggilan gagal tidak disimpan untuk dicoba ulang.
2. **Dialog aktif membatasi penggantian.** Selama `SOFT_CTA` atau `VIP_ACCESS_EXPLAIN` aktif, ucapan non-CTA baru ditolak kecuali pemanggil memberi flag `priority`. `CROWN_COUP` menahan kategori lain; hanya `CROWN_COUP` berikutnya yang dapat menggantikannya. Flag `priority` hanya melewati gerbang CTA dan bukan antrean prioritas umum.
   Peristiwa pelanggan `DINE_AND_DASH` dan `PAY_HONEST` memakai flag ini. Keduanya dapat mengganti ajakan rutin yang masih tampil setelah persiapan sajian 10 detik agar ucapan sesuai tindakan pelanggan yang baru terjadi.
3. **CTA gift tunduk pada anggaran Director.** CTA gift hanya lolos jika `canGiftCta()` mengizinkan berdasarkan overload, room band, serta rasio ucapan hiburan terhadap CTA gift. Ucapan lain yang ditolak tidak otomatis menunggu.
4. **Satu notice game aktif.** Ucapan yang lolos mengganti `dialogueNotice`, menaikkan ID, dan memulai timer tampilan: 4,2 detik untuk ucapan biasa, 8 detik untuk CTA. Ini state dialog/overlay, bukan buffer komentar.

#### Gerbang komentar non-perintah

Parser perintah game berjalan lebih dahulu. Komentar yang dikenali sebagai order, bayar, bersih, cuaca, emote, atau perintah lain mengikuti respons fitur tersebut. Komentar lain hanya mencoba balasan bank `OTHER_*` jika V5 dan `otherChatReplyEnabled` aktif, sesi masih fase `open`, serta tidak ada gift aktif/menunggu, dialog aktif, reminder, drama, atau challenge. Setelah klasifikasi, `DROP_SILENT` tidak diucapkan. Batas penerimaan ialah 18 detik antarbalasan ruangan dan 45 detik per `(source,userId)`. Komentar yang tertahan/ditolak tidak diantrikan untuk dibacakan nanti; teks mentahnya tidak dibacakan.

#### Urutan pemrosesan pemutar TTS server

Pada setiap pemeriksaan snapshot saat sesi berjalan dan TTS aktif, urutannya:

1. **Antrean VoiceRule**: keluarkan satu item FIFO lebih dahulu, lalu akhiri pemeriksaan itu. Kapasitas maksimal delapan; saat item kesembilan masuk, item terlama dibuang. Antrean ini hanya memuat teks hasil aturan VoiceRule, bukan semua komentar.
2. **Penutupan sesi**: `last-call` atau `farewell` baru dikirim sebelum ucapan rutin snapshot.
3. **Reminder S08**: reminder baru membatalkan epoch sintesis yang sedang berjalan, lalu dikirim sesuai teks yang tampil. Reminder yang sama tidak dikirim ulang pada setiap polling.
4. **Thanks dan dialog**: thanks baru diproses; thanks gift mengubah epoch. Dialog baru hanya dikirim jika ID berubah dan syarat hubungannya dengan thanks mengizinkan. Dialog dari event thanks yang sama dapat menggantikan thanks visual/audio. Balasan duet memakai peran pelanggan setelah jeda 500 ms, selama epoch belum berubah.
5. **Cue situasional**: cue TTS tambahan diproses bila belum ada pekerjaan sebelumnya pada pemeriksaan tersebut dan syarat cooldown/kesibukan terpenuhi.

Urutan ini **tidak** berarti penutupan selalu mengalahkan semua ucapan: VoiceRule dikeluarkan sebelum pemeriksaan penutupan dan reminder. Saat engine browser digunakan, item VoiceRule dikirim sebagai clip browser dan pemeriksaan berakhir; sintesis rutin server tidak dijalankan lewat cabang itu. Saat sesi berhenti atau TTS mati, antrean VoiceRule dibersihkan. Reset sesi mereset pelacakan TTS.

#### Batas dan kriteria penerimaan

- Dialog yang ditolak oleh gerbang tidak menjadi pekerjaan tertunda dan tidak dijamin akan diucapkan kemudian.
- Komentar mentah tidak masuk VoiceRule queue; VoiceRule dievaluasi dari profil penonton setelah event diterima.
- Tidak ada jaminan FIFO untuk semua kategori dialog. Urutan aktual ditentukan oleh gerbang `say()`, state aktif, urutan `inspect()`, dan pembatalan epoch.
- Bukti runtime komentar luar perintah: `tests/other-chat-runtime.test.ts`; classifier/keyword: `tests/other-chat-classifier.test.ts` dan `tests/other-chat-keywords.test.ts`; antrean/pemilihan engine TTS: `tests/server-tts.test.ts` dan tes suite `tests/tts*.test.ts`.
- Spesifikasi ini menjelaskan implementasi lokal; tidak membuktikan UAT suara TikFinity atau keluaran speaker LIVE.

### 1.3 Rotasi Dialog Tanpa Pengulangan per Sesi (`WB-SANJUNG-SESSION-ROTATION`)

- **Cakupan:** Berlaku untuk kandidat yang dipilih dari bank S.A.N.J.U.N.G. dan kombinasi fragmen Warung Bakso. Dialog statis di luar engine bank—misalnya teks reminder S08 dan ucapan VoiceRule—tidak termasuk ledger ini.
- **Kelayakan kandidat:** Sebelum rotasi, engine tetap menerapkan kategori/sub-intent, `roomBand`, `ctaIntent`, tone pilihan, batas panjang, dan filter teks. Bila masih ada kandidat bernada sesuai, tone tersebut diprioritaskan. Setelah semua kandidat tone pilihan terpakai, engine memperluas pilihan ke tone lain yang masih eligible supaya bank yang lebih luas dapat terus dipakai.
- **Tanpa pengembalian:** Kandidat terpilih dicatat dalam dua set memori: fingerprint template ucapan Koki dan fingerprint teks hasil render. Fingerprint menormalkan Unicode, kapitalisasi, dan spasi. Pencegahan berlaku lintas kategori sehingga ID berbeda dengan template/teks sama tetap dianggap sudah dipakai. Balasan duet juga dilacak berdasarkan teks render; bila teks balasan sudah pernah digunakan, balasan itu dihilangkan sementara ucapan Koki yang unik tetap dapat dipakai.
- **Commit pemilihan:** Jalur `say()` membuat reservasi. Kandidat baru masuk ledger setelah Director menerima ucapan, tepat sebelum notice dialog disimpan. Jika Director menolak, reservasi yang tidak di-commit tidak menghabiskan kalimat. Pemanggil `next()` langsung (contoh bonus `PANTUN`) meng-commit saat hasil dipulangkan.
- **Pool habis:** Jika kategori dan konteks tidak punya kandidat yang belum terpakai, engine mengembalikan `null`. Pemicu yang tidak memiliki dialog eligible dilewati; fallback tidak boleh mengulang isi lama. Batas ini berlaku juga untuk kategori/intent yang punya kurang dari 100 kandidat setelah seluruh filter.
- **Batas sesi:** Ledger hidup di memori engine. `GamePlugin.setSessionId()` meresetnya saat core membuat ID sesi berbeda; tombol/perubahan V5 OFF→ON tidak mereset ledger di sesi yang sama. Reset game membuat sesi/plugin baru dan memulai putaran baru.
- **Persistensi dan kompatibilitas:** Tidak ada perubahan skema SQLite atau format LiveRules. Kolom `cooldown_sec` tetap tersimpan untuk kompatibilitas bank lama, tetapi tidak membuka kembali kalimat yang sudah dipakai dalam sesi; aturan satu kali per sesi lebih kuat daripada cooldown.
- **Bukti verifikasi:** `tests/dialogue-engine.test.ts` menguji pool habis, deduplikasi lintas kategori, balasan duet, dan reservasi gagal; `tests/dialogue-100.test.ts` menguji 100 kandidat unik termasuk pelebaran tone; `tests/sanjung-v5.test.ts` menguji reset hanya pada ID sesi baru; `tests/cta-regression.test.ts` dan `tests/warung-vip.test.ts` memverifikasi batas kandidat CTA serta dialog VIP.
- **Penerimaan:** Sampel 100 kandidat eligible memberi 100 teks unik dan panggilan berikutnya mengembalikan `null`; sesi baru mengizinkan rotasi ulang; teks duplikat lintas ID/kategori tidak keluar dua kali. Ini membuktikan seleksi dialog di simulator, bukan audio terdengar di perangkat LIVE.

## 2. Interaction Director & Rasio CTA 3:1 (`director.ts`)

- **Deteksi Suasana Ruangan (`roomBand`):** Mengklasifikasikan aktivitas ruangan ke `quiet`, `active`, atau `hype` berdasarkan laju chat, pesanan, like, dan gift.
- **Disiplin Rasio CTA 3:1:** Ajakan (`SOFT_CTA`) diseimbangkan ketat antara CTA gratis (`follow` / `free` seperti ketik `BAKSO` atau tap layar) dan CTA `gift`, dengan bukti pengiriman `shown`/`playback` serta fallback terukur saat klip neural `clip_ready` terkirim ke LIVE Studio (mencegah `SOFT_CTA:gift` terkunci `0×`).
- **Variasi CTA Gift:** Delapan seed `soft_cta_gift_var_001–008` menambah susunan ucapan dengan empat nada. Seed baru masuk SQLite tanpa mengubah teks atau status aktif entri lama milik operator. Teks terpilih tidak digunakan ulang dalam sesi; ambang pesanan, rasio director, dan frekuensi CTA tidak berubah.
- **Jeda Anti-Jenuh `ROUTINE_SUMMARY`:** Interval rekap rutin dinaikkan ke `55` detik (`ROUTINE_MS = 55000`) dan teks `challenges.ts` menggunakan pool variasi rotatif agar tidak repetitif.
- **Pembersihan Teks TTS & Evaluasi Permanen:** `normalizeSpeechText()` menghapus artefak `·`, pengumuman Hype Burst memakai kalimat natural tanpa kata `"kirim/atas"`, server menyimpan `logs/anim-eval-<gameId>.jsonl` + `sessionId` + `totalLikesRoom`, dan rapor sesi dapat dicetak kapan saja lewat `npm run eval:report [gameId]`.
- **Sapaan Penonton Masuk (`joinGreetEnabled`, `joinCooldownSec` default `20` dtk):** Menyambut penonton baru atau *returning viewer* tanpa menabrak dialog prioritas tinggi (`SOFT_CTA` / `RANDOM_EVENT` / `closingSpeech`).

---

## 3. Drama Warung Acak (`random-events.ts` & `random-events-visual.ts`)

- Diaktifkan lewat `dramaEnabled` dengan interval `dramaIntervalSec` (default `70` detik, minimum `60` detik).
- Menampilkan kejadian spontan khas warung bakso lengkap dengan dialog koki, aksen properti/animasi 3D di `random-events-visual.ts`, dan respons penonton. Katalog aktif menyisakan 3 drama naratif murni: `chef-sleepy`, `treat-warung`, dan `broth-fortune`, dengan memori `lastKind` agar jenis drama yang sama tidak pernah terpilih dua kali berturut-turut.
- Drama **Corgi Lapar** telah dihapus dari katalog acak, seed dialog, dan pemicu visual. Saat store dibuka, seed lama `hungry_corgi_*` dinonaktifkan; entri kustom operator tidak disentuh. Gift Corgi tetap tersedia sebagai mekanik gift tersendiri.
- Event acak `sultan-rivalry` dihapus dari katalog, pemilih drama, dan prop 3D `random-events-visual.ts`. Baris `DRAMA_EVENT/sultan_rivalry_*` bawaan yang sudah tersimpan dinonaktifkan saat store dibuka; data custom operator tetap disimpan tetapi tidak terpanggil dari jalur random drama. Tema rebutan takhta dan dua ucapan yang sebelumnya dipensiunkan kini menjadi seed `MICRO_CHALLENGE/sultan_*`.
- Event acak `flash-mission` (*Misi Kilat*) dipensiunkan dari Drama V5 dan dimigrasikan ke Micro-Challenge (`challenge-flash-mission`). Prop 3D torus statis `mission` (`sanjung-drama-3`) dihapus dari `random-events-visual.ts`, dan baris `DRAMA_EVENT/flash_mission_*` bawaan (`source='seed'`) dinonaktifkan otomatis saat store dibuka tanpa menghapus entri kustom operator. Seed ucapan baru FYP-Safe menggunakan `MICRO_CHALLENGE/flash-mission_*`.

---

## 4. Micro-Challenge Interaktif (`challenges.ts`)

Micro-challenge adalah tantangan gameplay singkat yang berdurasi aktif 30 detik dan menampilkan banner pada snapshot game. Tantangan dijadwalkan oleh server Warung Bakso, bukan oleh renderer atau klien simulator. Setiap tantangan memakai `id` berurutan, `kind`, `progress`, `goal`, `remainingMs`, `status`, `label`, dan teks banner; sumber kebenaran hasil adalah state `challenges.ts`.

### 4.1 Syarat buka, pemilihan, dan siklus hidup

Tantangan hanya dapat dibuka jika sesi berada pada fase open/running, dialog V5 aktif, `microChallengesEnabled=true`, tidak ada gift aktif atau reminder S08, tidak ada ajakan CTA/drama yang sedang memblokir pembukaan, ruangan bukan `hype`, jeda minimum terpenuhi, dan sedikitnya satu kandidat layak tersedia. Ketika beberapa kandidat layak, engine memilih kandidat pertama menurut prioritas tabel di bawah yang berbeda dari jenis terakhir; bila hanya jenis terakhir yang layak, jenis itu boleh terulang.

| Urutan | Jenis | Syarat kandidat aktual saat tick | Target dan event yang menambah progres | Hasil/efek |
|---|---|---|---|---|
| 1 | `challenge-clean` | `spilledCount > 0` (pada game, ada setidaknya satu meja penuh/tumpah). Jika konteks tidak mengirim `spilledCount`, fallback ialah `dirtyBowls >= 2`. | Satu event `CLEAN` yang diterima dari perintah `bersih`; target 1. Menang saat perintah mulai diterima, bukan setelah animasi mencuci selesai. | Menang memberi lampu 4 dtk. Jika waktu tantangan habis tanpa perintah dan meja kotor masih ada, koki mulai membersihkan sendiri; bila koki sibuk, pekerjaan ditandai tertunda. |
| 2 | `challenge-sultan` | Ada pergantian pemimpin papan poin setelah setidaknya satu pemimpin sebelumnya (`sultanRivalryReady`). Pemicu berasal dari `addScore`, saat sajian atau poin gift membuat pemimpin berubah. Kandidat ditahan sampai jeda pembukaan challenge terpenuhi dan penghalang biasa hilang. | Target 2 pergantian pemimpin tambahan saat challenge aktif (`LEADER_CHANGE`). Skor naik tanpa mengubah pemimpin tidak dihitung. | Menang memberi lampu dan sorak 5 dtk. Jika tidak ada dua pergantian selama 30 dtk, challenge kedaluwarsa. |
| 3 | `challenge-tap-wake` | `quietDurationMs >= 90.000`. | Target 10 poin: LIKE menambah `max(1,count)`, COMMENT non-order menambah 5, ORDER diterima menambah 5. | Menang memberi sorak 4 dtk. |
| 4 | `challenge-joget` | `roomBand=quiet` dan ada setidaknya satu pelanggan nyata aktif (`realCount >= 1`). | Target 2 event EMOTE valid: `dance`, `jump`, `joget`, atau `lompat`. | Menang memberi lampu dan sorak 5 dtk. Penghitung saat ini menambah progres per event; nama peserta hanya dideduplikasi untuk teks hasil, jadi satu penonton dapat menyumbang dua event. Banner menyebut “2 orang”; penyelarasan aturan jumlah peserta memerlukan keputusan terpisah. |
| 5 | `challenge-pedas` | `roomBand` quiet/normal dan `freeSeats > 0`. | Target 2 ORDER yang lolos penerimaan order dengan varian `spicy` atau `jumbo`; order normal tidak menambah progres. | Menang memberi sorak 4 dtk. |
| 6 | `challenge-weather` | `weatherAgeMs >= 120.000`. Kandidat saat ini tidak memeriksa `mix.mode`; permintaan cuaca hanya diterima saat mode cuaca `auto`. | Target 1 vote cuaca valid (`hujan`/`malam`). Saat challenge aktif, vote pertama langsung menerapkan perubahan cuaca. | Menang mengikuti perubahan cuaca yang diterima. Jika challenge terbuka ketika mode bukan `auto`, input cuaca tidak diproses; kondisi ini perlu diperbaiki atau dikunci oleh kontrak sebelum klaim semua mode dapat menyelesaikan tantangan. |
| 7 | `challenge-flash-mission` | `roomBand` `quiet` atau `normal` (berotasi adil dengan kandidat lain via `lastKind`). | Target 3 interaksi (`LIKE`, `FOLLOW`, `GIFT`, `COMMENT` non-order, atau `ORDER` diterima; masing-masing menambah `+1` progres). Teks banner & seed SQLite bebas frasa engagement-bait (*FYP-Safe `S28`*). | Menang menyalakan pesta lampu panggung (`effects.lamp` 6 dtk, `effects.party` 6 dtk, `effects.cheer` 4 dtk). Jika waktu habis, status kedaluwarsa 5 dtk tanpa pesta lampu. |

Semua challenge aktif selama 30 detik. Jika target tercapai, status `won` dan banner hasil bertahan 5 detik; bila waktu aktif habis, status `expired` dan banner kedaluwarsa bertahan 5 detik. Kegagalan tidak menambah progres. Nama pemenang untuk teks hasil dibatasi ke dua nama pertama; sanitasi dialog tetap berlaku.

Penjadwalan minimum dihitung start-to-start. Pembukaan pertama menunggu 20 detik sejak state challenge dibuat/reset. Sesudah itu, jarak minimum default 120 detik (batas operator 60–600 detik). Waktu jeda terakumulasi selama fase aktif/hasil dan saat ruangan hype, tetapi berhenti saat gift/reminder atau CTA/drama memblokir tick; keadaan tanpa kandidat layak dapat membuat pembukaan berikutnya lebih lambat. Challenge yang sedang aktif tetap memproses waktu; pemblokiran CTA/drama ditujukan pada pembukaan baru.

Untuk Rebutan Sultan, event pergantian pemimpin disimpan sebagai pemicu tertunda bila interval minimum atau challenge lain masih menghalangi. Pending dibuang saat micro-challenge OFF, V5 OFF, atau sesi masuk fase penutupan. Challenge tidak dimulai hanya karena ada dua nama di papan; harus ada pergantian pemimpin nyata. Pemimpin awal dari data papan tidak dianggap pergantian. Jika satu tantangan lain sedang aktif saat papan berganti, pemicu Sultan menunggu jadwal pembukaan berikutnya.

### 4.2 Kontrol operator dan interaksi event

Kontrol live tersedia di **Aturan Gameplay (tanpa reset)** dan tidak mengubah `v5Dialogue` atau `dramaEnabled`:
- `microChallengesEnabled` bawaan `true`; OFF membatalkan challenge aktif dan menghapus banner/status pada snapshot berikutnya tanpa ucapan menang/kedaluwarsa. OFF juga membatalkan efek bersih tertunda dari challenge. Status ON/OFF dan interval disimpan bersama preset agar pembacaan operator setelah penyimpanan tidak mengembalikan nilai lama. Dialog V5, drama, antrean, serta sesi tetap berjalan.
- `microChallengeIntervalSec` bawaan `120`, valid `60–600` detik. Interval mengukur jarak minimum dari awal satu challenge ke awal berikutnya; durasi aktif/hasil termasuk dalam hitungan. Kondisi yang belum layak, ruang hype, gift/reminder sibuk, atau sesi tertutup dapat memperpanjang jarak.
- Ketika ON kembali setelah OFF, challenge yang dibatalkan tidak dipulihkan. Challenge baru menunggu interval penuh dan kondisi pembuka yang layak. Pengaturan berlaku langsung tanpa reset sesi.
- Pada sesi baru, pembuka pertama tetap memiliki jeda awal 20 detik. Kontrol ini hanya berlaku ketika V5 aktif karena engine challenge berada di alur V5.

Event yang dapat menyelesaikan challenge masuk dari handler server: `LEADER_CHANGE` dari perubahan pemimpin papan skor; EMOTE joget/lompat; ORDER pedas/jumbo setelah lolos order gate; CLEAN setelah perintah bersih diterima; WEATHER setelah vote hujan/malam diterima; LIKE dengan jumlah event; FOLLOW & GIFT; COMMENT non-order; dan ORDER biasa untuk `tap-wake` serta `flash-mission`. Peristiwa sosial/chat tidak menyelesaikan jenis lain. Gift atau sajian hanya memengaruhi challenge Sultan jika hasil poinnya benar-benar mengganti pemimpin. Komentar yang ditolak, order yang ditolak follow-gate, varian order normal pada tantangan pedas, serta cuaca di luar mode auto tidak dihitung.

Challenge Sultan memakai intent `sultan_open`, `sultan_progress`, `sultan_won`, dan `sultan_expired` dari kategori SQLite `MICRO_CHALLENGE`. Ucapan “Mantap, rebutan takhta Sultan dimulai di warung.” dibacakan saat buka; “Wuih, cerita rebutan takhta Sultan selesai dulu.” hanya saat kedaluwarsa. Kemenangan memiliki seed tersendiri agar tidak mengklaim berhasil jika belum ada dua pergantian pemimpin. Efek prop mahkota `sanjung-drama-*` tidak lagi ditampilkan; payoff challenge memakai lampu dan sorak bersama.

### 4.3 Ucapan Tantangan dari Bank SQLite (`WB-SANJUNG-CHALLENGE`)

- Teks banner tantangan tetap mengikuti status dan variabel tantangan aktual (jenis, progres, pemenang, jumlah mangkuk); ucapan TTS untuk pembukaan, progres, kemenangan, dan kedaluwarsa harus dipilih dari bank S.A.N.J.U.N.G. SQLite, bukan dari string speech langsung di `challenges.ts`.
- Pilihan bank memakai sub-intent per jenis tantangan dan fase. Variabel penonton diproses lewat sanitizer dialog yang ada; ucapan tidak boleh menyebut tantangan berhasil bila hasil belum terjadi.
- Dialog tantangan tunduk pada V5, filter FYP-Safe, giliran bicara, cooldown, anti-repetisi, dan batas TTS yang sama. Satu interaksi tidak menghasilkan beberapa ucapan.
- Setiap sub-intent memiliki beberapa seed berbeda agar tidak mengulang teks identik; Dashboard dapat mengelolanya melalui Bank S.A.N.J.U.N.G.

### 4.4 Event dan hasil interaksi dari SQLite (`WB-SANJUNG-EVENTS`)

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
  - **Mesin Multi-Provider:** Mendukung `Azure AI Speech` (multi-suara & kuota terpantau) maupun fallback Web Speech / lokal melalui `apps/server/tts.ts` & `apps/renderer-warung-bakso/tts.ts`, disinkronkan lewat kunci SQLite `warung-bakso/audio-v1`.
  - **Ucapan sajian fallback:** Pada V5 OFF, HUD/browser dan server TTS memakai event `servingShot` sesudah mangkuk benar-benar tersaji; fase `RECEIVING` yang masih menunggu kursi tidak memicu ucapan selesai. V5 ON tetap memakai pemilihan bank/Director. Rincian ada pada [SRS 29](29-jeda-penyajian-dan-ucapan-pesanan.md#24-kamera-dan-gerak-koki-yang-berlaku-wb-serve-camera).
