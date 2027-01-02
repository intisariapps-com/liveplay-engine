# Warung Bakso 01 — Gameplay, Alur Antrean, Meja & Penutupan Sesi

> **Sumber Kode:** `games/warung-bakso/play.ts`, `types.ts`, `preset.ts`, `activity.ts`, `npc.ts`, `apps/renderer-warung-bakso/closing.ts`<br>
> **ID Spesifikasi:** `S08`, `S11`, `S14`, `WB-NPC-RANDOM`, `WB-SESSION-CLOSE`

---

## 1. Alur Permainan Pelanggan (9 Fase State Machine)

Setiap penonton atau NPC yang masuk warung melewati siklus hidup 9 fase deterministik:

```mermaid
flowchart LR
  SPAWN["SPAWN\n(Muncul di pintu)"] --> WALK_Q["WALK_TO_QUEUE\n(Jalan ke antrean)"]
  WALK_Q --> WAIT["WAITING\n(Antre di depan gerobak)"]
  WAIT --> ORD["ORDERING\n(Koki masak & siap saji)"]
  ORD --> RECV["RECEIVING\n(Terima mangkuk)"]
  RECV --> WALK_S["WALK_TO_SEAT\n(Cari & jalan ke meja kosong)"]
  WALK_S --> EAT["EATING\n(Makan + durasi S08)"]
  EAT --> LEAVE["LEAVING\n(Tinggalkan meja & mangkuk kotor)"]
  LEAVE --> DESP["DESPAWN\n(Keluar layar)"]
```

- **Kapasitas Pelanggan:** Dibatasi `activePreset.maxCustomers` (default `30`). Penonton yang sama tidak digandakan jika masih aktif di warung.
- **Prioritas VIP:** Pengirim gift / jalur VIP diprioritaskan pada urutan layanan tanpa memutus pelanggan yang sedang `ORDERING` / `RECEIVING`.
- **Prioritas order (`WB-ORDER-PRIORITY`):** Order yang masih menunggu dilayani VIP → follower non-VIP → lainnya, FIFO dalam setiap kelompok; gift susulan tidak mengubah urutan FIFO dan layanan berjalan tidak dipotong. Lihat [SRS order follow](28-follow-gated-order-dan-prioritas.md).
- **Variasi Pesanan (`OrderVariant`):** `biasa`, `pedas`, `jumbo`, `komplit` — diteruskan ke gelembung pesanan, animasi koki, serta dialog S.A.N.J.U.N.G.

---

## 2. Sistem Meja Panjang 12 Kursi Kanan-Kiri (`SEAT_COUNT = 12`), Tumpukan Mangkuk & Tumpah (`S11` & `S14`)

### Poin Bakso dan pesanan tersaji

- Pesanan chat yang diterima belum menambah leaderboard. Satu poin pesanan bertambah ketika Koki menyelesaikan penyerahan dan pelanggan reguler masuk `WALK_TO_SEAT`; untuk pesanan ulang VIP, poin bertambah hanya setelah animasi pengantaran VIP selesai. Keluar lebih awal setelah menerima mangkok tidak menghapus sajian yang sudah tercatat.
- Gift menambah poin bakso berdasarkan nilai koin (`1` koin = `2` poin; FEVER menggandakan poin gift jika `Poin Gift` aktif). Gift tidak menaikkan `servedOrders`. Like dan follow tidak menambah leaderboard ini.
- Skor penonton diurutkan lintas sesi dalam sumber yang sama (`simulator` atau `tikfinity`). Papan Sultan dan mahkota karakter memakai skor gabungan yang sama; skor dipertahankan di SQLite sampai reset database. `servedOrders` juga dipakai untuk ungkapan pelanggan langganan, bukan poin gift.

1. **2 Meja Panjang × 6 Kursi Kanan-Kiri (`tables[0..11]`, `SEAT_COUNT = 12`):**
   - **Meja Kiri (`x = -2.95`, `z = 2.85, 4.55, 6.25`):** 3 kursi sisi luar (`x = -3.80`, hadap kanan/+X) + 3 kursi sisi dalam (`x = -2.10`, hadap kiri/-X).
   - **Meja Kanan (`x = +2.95`, `z = 2.85, 4.55, 6.25`):** 3 kursi sisi dalam (`x = +2.10`, hadap kanan/+X) + 3 kursi sisi luar (`x = +3.80`, hadap kiri/-X).
   - Badan 12 pelanggan berada 100% di luar daun meja panjang; antrean berbaris memanjang kiri→kanan di depan gerobak dan keluar frame kiri untuk pengantre berlebih. Setelah makan/bayar/kabur, semua kursi menuju tepi kiri atau kanan sesuai sisi meja (`leaveTarget(seat)`, `|x| >= 6.7`); kursi sisi dalam memutar lewat ujung depan/belakang meja (`leavePath(seat)`) agar tidak menembus daun meja. Fase `LEAVING` bertahan 3 detik sebelum pelanggan dihapus, sedangkan kursi sudah bebas sejak fase keluar dimulai. Pemisahan target per sisi/baris mencegah tumpang tindih.
   - Setiap pelanggan yang selesai `EATING` meninggalkan `+1` mangkuk kotor (`bowls`) pada slot kursinya; slot dengan `spilled = true` tidak dapat diduduki (`freeSeats` mengecualikan slot tumpah atau terisi).
   - Ambang `busyWithReal` menyesuaikan `SEAT_COUNT` (`realCount >= SEAT_COUNT - 1`) agar NPC otomatis memberi ruang ke penonton nyata.
2. **Batas Tinggi Mangkuk (`maxBowlStack`, default `15`, `0 = mati`):**
   - Jika `tables[i].bowls >= maxBowlStack`, meja menjadi **tumpah (`spilled`)**, memicu efek visual tumpahan 3D, reaksi koki, dan pemicu Micro-Challenge `bersih`.
3. **Auto-Clean & Sapu 1 Meja Panjang Utuh (`autoClean` & `autoCleanSec` — `S14-LONG-TABLE`):**
   - **1× `5 / BERSIH`, `autoClean`, atau aksi host `clean` menyapu seluruh slot kosong yang kotor pada 1 meja panjang sekaligus** (Meja Kiri `index genap 0,2,4,6,8,10` atau Meja Kanan `index ganjil 1,3,5,7,9,11`), sementara kursi yang sedang diduduki pelanggan tetap aman tidak terganggu.
   - Koki berjalan menyusuri lorong tengah (`x = ±1.45`, bebas bangku) sambil mengelap sepanjang daun meja panjang (`z = 2.65 → 6.35`), dan tumpukan mangkuk kotor/tumpahan diletakkan rapi di atas daun meja (`apps/renderer-warung-bakso/tables.ts`, `chef.ts`).

---

## 3. Teguran & Jam Makan S08 (`8d/15d`)

- Dikontrol oleh aturan langsung `remindersEnabled` (default `aktif`).
- Saat pelanggan duduk makan terlalu lama (`8` detik peringatan ringan, `15` detik teguran ramah) atau antrean padat, koki mengeluarkan pengingat singkat (`formatReminder`) dengan cooldown `S08_COOLDOWN_MS = 20.000 ms` agar tidak spam.
- Status pengingat dapat dinyalakan/dimatikan **tanpa reset sesi** dari Dashboard (`3. Gameplay`).

---

## 4. Tamu NPC Acak (`WB-NPC-RANDOM` — `games/warung-bakso/npc.ts`)

- **Pengaturan:** `npcTarget` (`0 = mati`, default `2`, maksimal `15`) dapat diubah langsung tanpa reset.
- **Kolam Identitas:** `36` nama lokal Indonesia × `8` palet warna baju.
- **Anti-Duplikat:** Spawner memeriksa daftar nama pelanggan aktif agar tidak ada dua NPC bernama identik di layar pada saat bersamaan.
- **Perilaku:** NPC mengikuti 9 fase penuh yang sama seperti penonton asli (memesan, duduk, makan, meninggalkan mangkuk) sehingga warung selalu hidup bahkan saat chat sepi.

---

## 5. Durasi Sesi & Penutupan Rolling Shutter 30 Detik (`liveSession`)

| Fase `liveSession.phase` | Kondisi Waktu | Perilaku Sistem |
| :--- | :--- | :--- |
| `open` | `remainingMs > 30.000 ms` (atau `durationSec === 0`) | Warung menerima pesanan & gift normal. |
| `closing` | `0 < remainingMs <= 30.000 ms` | `ordersClosed = true`; pesanan baru ditutup ramah (*Last Call*); di `<= 14` detik terakhir `farewell = true` dan koki mengucapkan pamitan (`closingSpeech`). |
| `closed` | `remainingMs <= 0` | Rolling shutter 3D turun menutup warung (`apps/renderer-warung-bakso/closing.ts`), timer berhenti di `00:00`, dan bila opsi TikTok LIVE aktif, sinyal akhir siaran dikirim ke LIVE Studio. |

---

## 6. Aturan Langsung Tanpa Reset (`isLiveRules` — `preset.ts`)

Perubahan parameter berikut langsung berlaku di tengah sesi berjalan tanpa mengosongkan antrean, skor, atau koin:
- `autoClean`, `autoCleanSec`, `maxBowlStack`
- `remindersEnabled` (S08 `8d/15d`)
- `npcTarget` (`0–15`), `orderCooldownSec`
- `autoCam` (Auto-Director 13 detik)
- `giftPointsEnabled` (`Poin Gift` tunggal aktif/nonaktif)
- `v5Dialogue`, `dialogueStyle`, `dramaEnabled`, `joinGreetEnabled`, `duetEnabled`, `dramaIntervalSec`, `joinCooldownSec`
