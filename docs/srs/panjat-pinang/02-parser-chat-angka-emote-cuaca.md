# Panjat Pinang 02 — Parser Chat, Angka Cepat `1–6`, Gimmick 17-an & Vote Cuaca

> **Sumber Kode:** `games/panjat-pinang/phrases.ts`, `games/panjat-pinang/play.ts`  
> **ID Spesifikasi:** `PP-PARSER`, `PP-MENU-1-6`, `PP-GIMMICK`

---

## 1. Normalisasi & Pintasan Angka Cepat Fleksibel `1–6` (`parseMenuSlotNumber` · `packages/game-sdk/`)

Seluruh teks komentar penonton dinormalkan melalui `normalizeViewerText()` (menangani font bergaya Unicode TikTok) dan memakai helper standar lintas-game `parseMenuSlotNumber(message, 6)` yang menerima angka tunggal maupun frasa alami (`1`, `1.`, `no 1`, `nomor 2`, `pilih 3`, `menu 4`, `pesan 1`, `1 bang`, `2 dong`):

| Angka | Aksi Terpetakan | Padanan Kata Kunci Chat | Efek di Arena 17-an |
| :---: | :--- | :--- | :--- |
| **`1`** | Daftar Antre | `PINANG`, `IKUT`, `DAFTAR`, `GAS` | Mendaftar ke antrean pemanjat reguler (`+6⚡`, `+1` poin). |
| **`2`** | Dorong Naik (Helper) | `NAIK`, `DORONG`, `SEMANGAT` | Mendorong pemanjat aktif `+0.65m` & bantu selamatkan dari Cliffhanger. |
| **`3`** | Siram Oli (Troll) | `LICIN`, `OLI`, `JATUH`, `TURUN` | Menaikkan kadar oli tiang `+5%` & bikin pemanjat merosot `-0.45m`. |
| **`4`** | Tabur Kapur (Helper) | `KAPUR`, `LAP`, `KESAT` | Mengurangi oli tiang & memicu animasi **Kapur 3D** (`comedy-props.ts`). |
| **`5`** | Sorak / Joget 17-an | `JOGET`, `LOMPAT`, `HORE`, `WKWK` | Memicu emote warga desa 3D di sekeliling kolam lumpur. |
| **`6`** | Vote Cuaca Hujan/Badai | `HUJAN`, `BADAI`, `MALAM`, `SORE`, `PAGI` | Mencatat vote cuaca (3 voter unik mengubah suasana arena + audio `/hujan.mp3`). |

- **Aksi Cepat Dashboard Simulator:** panel Interaksi Panjat Pinang menampilkan chip `🧽 KAPUR` yang mengirim komentar `KAPUR` melalui alur simulator; petunjuk input juga mencantumkan perintah ini. Aksi runtime tetap memakai parser komentar yang sama.

## 2. Gimmick Khas Lomba 17-an & Alias Typo Alami (`parsePanjatGimmick`, `PP-NATURAL-TYPO`)
- Kata kunci **`protes`, `curang`, `licik`, `wasit`, `diskualifikasi`** memicu balasan kocak MC Panjat Pinang (`cooldown 8` detik) tanpa mengganggu antrean — menjaga keseruan obrolan khas Agustusan.
- Perintah **`keluar` / `turun` / `mundur` / `nyerah`** melepaskan penonton dari antrean secara tertib.
- **Alias Typo & Frasa Alami Penonton (`PP-NATURAL-TYPO`):** parser otomatis menerima frasa/typo organik dari papan ketik HP agar komentar penonton tidak ditolak: `ikut` / `mau ikut` → `pinang`; `baik` / `nail` / `aik` / `nalk` / `alnaik` → `naik`; `kicin` → `licin`; `kapu` → `kapur`.

## Kriteria penerimaan dan verifikasi

1. Pintasan angka `1–6`, alias alami, typo, dan perintah utama memetakan ke aksi yang sesuai tanpa mengubah jalur parser runtime.
2. Perintah keluar melepaskan pengguna dari antrean; gimmick dan emote tidak membuat aksi antrean yang tidak diminta.
3. Vote cuaca hanya berganti setelah ambang voter unik terpenuhi dan hasilnya terlihat pada state/arena.

**Tes terkait:** `tests/panjat-e2e.test.ts`, `tests/panjat-chat-bot.test.ts`, `tests/chat-triggers-complete.test.ts`, `tests/dashboard-multigame.test.ts`.

## Konfirmasi giliran dan komentar istirahat

Kata utuh HADIR menerima spasi awal/akhir dan kapital yang berbeda. Hanya ID akun yang sedang dipanggil dapat memulai countdown. KELUAR beserta alias parser membatalkan panggilan sendiri atau mengakhiri giliran melalui HANDOVER. Komentar pengganti dihitung maksimal satu per akun pada fase aktif. PINANG, alias perintah panjat, angka cepat, HADIR dan vote cuaca tetap menjalankan fungsi asalnya. Komentar dukungan seperti semangat dapat dihitung sambil tetap memicu emote. Filter kata operator dan deduplikasi event diterapkan sebelum penghitung.

Dashboard menyediakan chip HADIR untuk simulator. Gunakan nama peserta yang dipanggil dan matikan auto-ganti penonton ketika menguji giliran sendiri.
