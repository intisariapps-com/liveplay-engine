# Warung Bakso 02 — Parser Chat, Emote, Perintah & Vote Cuaca

> **Sumber Kode:** `games/warung-bakso/phrases.ts`, `games/warung-bakso/play.ts`, `games/warung-bakso/ambience.ts`  
> **ID Spesifikasi:** `S13`, `S19`, `WB-PARSER-CHAT`, `WB-WEATHER-VOTE`

---

## 1. Normalisasi Teks Penonton (`normalizeViewerText`)

> **Target belum diimplementasikan (`WB-BAKSO-FOLLOW-GATE`):** Setelah parser mengenali order Bakso, penerimaan dan kuota dievaluasi menurut [SRS order follow](28-follow-gated-order-dan-prioritas.md); komentar lain dan order yang ditolak tidak mengurangi jatah. Parser tidak menyimpulkan status follow dari teks atau riwayat event FOLLOW.

Sebelum dicocokkan dengan pola perintah apa pun, teks chat penonton melewati normalisasi:
- Konversi *fullwidth* / huruf bergaya Unicode (mis. bold/italic/fancy TikTok fonts) ke ASCII dasar.
- Lowercase, perapian spasi ganda, serta pelunakan tanda baca berlebih.
- Pemeriksaan daftar **Kata Diblokir** (`activePreset.blocked`, dipisahkan koma): bila cocok, pesan ditolak diam-diam dengan alasan `'blocked'` dan tidak pernah tampil di layar, gelembung chat, maupun TTS.

---

## 2. Alur Pemrosesan Chat Masuk (`play.ts`)

```mermaid
flowchart TD
  IN["Chat Masuk (user, text)"] --> BLK{"Kata diblokir?"}
  BLK -- Ya --> DROP["Tolak (reason: blocked)"]
  BLK -- Tidak --> CMD{"Perintah khusus?"}
  CMD -- "bersih" --> CLEAN["Bersihkan meja kotor/tumpah\n+ reaksi & tantangan"]
  CMD -- "keluar" --> LEAVE["Keluar dari antrean/meja\n(jika pelanggan aktif)"]
  CMD -- "vote cuaca" --> WV["Catat vote cuaca unik\n(3 voter -> ganti suasana)"]
  CMD -- "emote" --> EMO["Picu emote karakter\n(joget/lompat/mantap/pedas)"]
  CMD -- "pesanan bakso" --> ORD["Validasi cooldown & kapasitas\n-> Spawn / antre + varian"]
  CMD -- "sorak / lain" --> CHEER["Sorak non-aktif / sapaan\n+ setor energi chat (+6⚡)"]
```

---

## 3. Kamus Perintah & Interaksi Chat

| Kategori | Fungsi Parser (`phrases.ts`) | Kata Kunci / Pola Utama | Efek di Warung Bakso |
| :--- | :--- | :--- | :--- |
| **Menu Angka `1–6`** | `parseMenuNumber` | `1` (Bakso Urat), `2` (Bakso Mercon/Pedas), `3` (Bakso Jumbo), `4` (Bakso Komplit), `5` (Bersih Meja), `6` (Joget Warung) | Mempermudah penonton memesan atau beraksi cukup mengetik 1 digit angka sesuai **Buku Menu 2-Halaman**. |
| **Gimmick Chat (`NGUTANG`, `MIE_AYAM`, `TANYA_MENU`)** | `parseChatGimmick` (`parseDebtCommand`) | `hutang`/`ngutang`/`kasbon`, `mie ayam`/`mi ayam`, `menu apa`/`ada menu apa` | Memicu kategori database S.A.N.J.U.N.G. `CHAT_GIMMICK` (`subIntent`: `ngutang` / `mie_ayam` / `tanya_menu`) dengan cooldown 8 detik. |
| **Pesan Bakso** | `isBaksoOrder`, `mentionsBakso`, `hasOrderQuantity` | `bakso`, `baso`, `pesan`, `mau`, angka porsi (`2 bakso`, `bakso 3`), serta niat pesan cepat (`aku mau`, `beli 1`, `mau pesen`) | Memasukkan penonton ke antrean `SPAWN`, menambah `+1` mangkuk & `+6⚡` ke Tangki Hype. |
| **Varian Rasa** | `parseVariant` | `pedas`/`mercon`/`cabai`, `jumbo`/`besar`, `komplit`/`spesial` | Mengubah badge & animasi pesanan (`biasa/pedas/jumbo/komplit`). |
| **Emote Karakter** | `parseEmote` | `joget`, `lompat`, `mantap`, `pedas` | Karakter pelanggan yang aktif di warung langsung berjoget/melompat/ekspresi + progres Micro-Challenge. |
| **Sorak Non-Aktif** | `parseCrowdCheer` | `rame`, `semangat`, `gas`, `mantul`, `enak` | Memicu sorakan ringan / gelembung dukungan meski penonton belum duduk di meja. |
| **Bersihkan Meja** | `parseCleanCommand` | `bersih`, `lap`, `sapu`, `beresin` | Memicu aksi bersih meja kotor/tumpah + menyelesaikan Micro-Challenge `challenge-clean`. |
| **Keluar Warung** | `parseLeaveCommand` | `keluar`, `kluar`, `cabut`, `pulang`, `batal` | Melepas pelanggan dari antrean/kursi dengan tertib agar slot kursi terbuka kembali. |

---

## 4. Sistem Vote Cuaca Penonton (`parseWeatherVote`)

- **Target Cuaca yang Didukung:** `pagi`, `siang`, `sore`, `malam`, `hujan`, `petir` (dipetakan ke `Scene` pada `ambience.ts`).
- **Ambang Konsensus:** Membutuhkan **3 voter unik** untuk target cuaca yang sama dalam jendela voting aktif.
- **Perilaku Override:**
  - Saat 3 voter unik tercapai, `weatherOverride` mengaktifkan suasana pilihan penonton sementara (pada mode `auto`), menyinkronkan pencahayaan 3D, partikel hujan/petir, dan audio ambience (`/angin.mp3`, `/hujan.mp3`).
  - Terdapat jeda anti-spam (`lastWeatherChangeAt`) agar cuaca tidak berkedip terus-menerus.
- **Mode Manual Operator:** Bila operator memilih cuaca tetap di Dashboard (`3. Audio & Cuaca`), pilihan operator mendahului siklus otomatis.
