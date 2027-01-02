# SRS 14 — Standar Global Prioritas TTS, Sapaan Penonton Masuk (`JOIN`) & Anti-Pengulangan Lintas Game (`S32`)

> **Status:** `TERIMPLEMENTASI & TERVERIFIKASI` (`775/775` unit test + dual-game `audit:interactions`)
> **Acuan Terkait:** [SRS 05 — Audio & TTS](05-audio-tts-ambience.md), [SRS 10 — Standar Game Baru Anti-Static](10-standar-game-baru-anti-static.md), [SRS 13 — Paritas Multi-Game (`S31-02`)](13-perbandingan-dan-paritas-multi-game.md)

---

## 1. Latar Belakang & Audit Kondisi Aktual (*Baseline*)

Hasil audit kode aktual terhadap `warung-bakso`, `panjat-pinang`, dan `apps/server/` menemukan **4 ketidakselarasan** yang membuat sapaan penonton masuk (`JOIN`) terasa lambat, sering terlewat, atau berulang-ulang:

1. **Template `WELCOME_BACK` Hardcode Tunggal (`apps/server/voice-rule-engine.ts:42`):**
   - Terdapat 1 kalimat statis lintas semua game (`"Halo {username}, asyik banget ketemu lagi di sesi kali ini!"`) yang dipicu setiap kali penonton dengan `visits >= 2` berinteraksi — menyebabkan sapaan di Warung Bakso maupun Panjat Pinang terdengar **sama persis berulang kali** dan bertabrakan dengan bank SQLite `JOIN_RETURN` / `JOIN_RETURNING`.
2. **Bug `joinCooldownSec` Tidak Diteruskan di Warung Bakso (`games/warung-bakso/play.ts:645`):**
   - `director.canJoin(clock, Boolean(giftActive))` dipanggil tanpa parameter ke-3 (`cooldownMs`), sehingga selalu jatuh ke default `20.000 ms` di `director.ts:60` dan mengabaikan angka `joinCooldownSec` yang diatur operator di Dashboard.
3. **Default & Prioritas `JOIN` Tidak Seragam:**
   - Warung Bakso menyetel `joinEnabled: false` dan mensyaratkan `v5Dialogue: true`; Panjat Pinang menyetel `joinEnabled: true`.
   - Di `apps/server/tts-panjat.ts:296`, jika `JOIN` masuk bersamaan dengan ucapan lain (`jobs.length > 0`), sapaan dibatalkan secara diam-diam sementara cooldown `20` detik sudah terlanjur terpakai (*cooldown hangus*).
4. **Pemotongan Scope Audio Saat Transisi:**
   - Di `apps/renderer-panjat-pinang/tts.ts:255`, perubahan `sessionControl.phase` (mis. `idle → calling`) memanggil `stopAll()` yang memotong sapaan `JOIN` yang sedang dibacakan.

---

## 2. Standar Global Hierarki Prioritas TTS (`S32-01`)

Seluruh game aktif dan game baru wajib mengikuti **4 lapisan prioritas TTS** berikut:

| Prioritas | Kategori Ucapan | Perilaku Antrean & Interupsi |
| :---: | :--- | :--- |
| **`P0` (Kritis)** | Gift Sultan / Saweran, Juara Puncak, Panggilan `HADIR`, Sesi `break-qa` | **Tertinggi:** tidak boleh tertunda oleh `P1–P3`; berhak menunda `JOIN` sementara tanpa menghanguskan cooldown |
| **`P1` (Interaksi Langsung)** | **Sapaan Penonton Masuk (`JOIN_NEW` / `JOIN_RETURNING`)**, konfirmasi order/aksi langsung penonton | **Mengalahkan `P2` & `P3`:** bila masuk bersamaan dengan narasi rutin/CTA/filler, `JOIN` diprioritaskan keluar lebih dulu |
| **`P2` (Narasi Gameplay)** | Komentar rutin memanjat/masak, progres oli/meja, peringatan giliran | Berjalan normal saat `P0` dan `P1` tidak sedang mendesak |
| **`P3` (Filler / Ambient)** | `SOFT_CTA`, drama/obrolan sepi, pengingat pasif | Selalu mengalah terhadap `P0`, `P1`, dan `P2` |

---

## 3. Standar Global Sapaan Penonton Masuk (`JOIN`) & Jeda Cerdas (`S32-02`)

1. **Default Aktif di Semua Game:** `joinEnabled = true` secara bawaan untuk seluruh game (termasuk Warung Bakso, tanpa terkunci oleh sakelar terpisah).
2. **Jeda Responsif & Terhubung 100% ke Dashboard:**
   - Default **`joinCooldownSec = 10` detik** (rentang valid **`3–60` detik** — cukup cepat untuk Simulator di `3` dtk dan tetap anti-spam saat LIVE ramai di `10–20` dtk).
   - Nilai `joinCooldownSec` dari Dashboard **wajib diteruskan** ke seluruh engine cooldown (termasuk `director.canJoin(clock, giftBusy, joinCooldownSec * 1000)` di Warung Bakso).
3. **Anti-Hangus Cooldown (`No Wasted Cooldown`):**
   - Jika event `JOIN` masuk tepat saat `P0` (Gift/Juara/`break-qa`) sedang aktif, event boleh ditunda atau dilewati **tanpa** memperbarui `lastJoinAt` sehingga begitu `P0` selesai, penonton masuk berikutnya langsung disapa.
4. **Sapaan Singkat & Tahan Transisi (`<= 4` detik TTS):**
   - Kalimat sapaan `JOIN_NEW` / `JOIN_RETURNING` dijaga ringkas (`<= 90–110` karakter, ~3–4 detik audio) agar cepat, hangat, dan tidak memacetkan antrean TTS.
   - Klip `JOIN` hanya dihentikan jika sesi dijeda/reset atau ada interupsi `P0` darurat (tidak dipotong oleh transisi gameplay reguler).

---

## 4. Standar Zero Hardcode & Anti-Pengulangan Sapaan (`S32-03`)

1. **Zero Hardcode `WELCOME_BACK` & Multi-Variasi `NIGHT_CONTEXT`:**
   - `apps/server/voice-rule-engine.ts` **dilarang** menyiarkan 1 kalimat statis `WELCOME_BACK` yang mengulang teks identik di semua game. Sapaan penonton kembali wajib melalui bank kalimat SQLite per-game (`JOIN_RETURN` / `JOIN_RETURNING`) sesuai **SOP 5 Langkah S.A.N.J.U.N.G.**.
   - Aturan **`NIGHT_CONTEXT`** (WIB 23:00–04:00) wajib memakai **minimal 8 variasi kalimat FYP-Safe** dengan rotasi anti-repeat **serta cooldown per-user minimal `15` menit** (`900.000 ms`, reset saat sesi baru) agar tidak pernah mengulang kalimat identik ke akun yang sama tiap 3 menit.
2. **Variasi Minimum & Rotasi Anti-Repeat (LRU / Tanpa Pengembalian):**
   - Setiap game wajib memiliki minimal **`>= 12` variasi unik** untuk `JOIN_NEW` dan **`>= 12` variasi unik** untuk `JOIN_RETURNING` (lintas gaya MC/Koki) di SQLite dengan riwayat anti-ulang minimal `10` panggilan terakhir (atau rotasi tanpa pengembalian per sesi di Warung Bakso).
   - Semua kalimat wajib lolos filter **FYP-Safe** (`isFypSafeText`, bebas hard-sell & engagement-bait).
3. *(Opsional Fase Lanjutan — `S32-04`)* **Sapaan Rombongan (*Batch Join*):** bila `>= 2` penonton masuk dalam jendela `2` detik saat FYP ramai, engine dapat menggabungkan hingga `3` nama dalam 1 kalimat sapaan singkat.

---

## 5. Kriteria Penerimaan & Verifikasi (`TERVERIFIKASI`)

- [x] Tidak ada lagi template statis tunggal `WELCOME_BACK` yang mengulang teks identik saat penonton kembali di Warung Bakso maupun Panjat Pinang (`apps/server/voice-rule-engine.ts`).
- [x] `joinCooldownSec` dari Dashboard (`3–60` dtk, default `10` dtk) terbukti berlaku aktual pada **Warung Bakso** maupun **Panjat Pinang** lewat unit test terarah (`tests/global-tts-join-s32.test.ts`).
- [x] `JOIN` pada prioritas `P1` mengalahkan `P2`/`P3` (`SOFT_CTA`/narasi rutin) dan tidak menghanguskan cooldown saat `P0` (Gift/Juara/Break) aktif, serta `GIFT_CALLOUT` Panjat Pinang telah bermigrasi ke Bank SQLite S.A.N.J.U.N.G. (`12` variasi FYP-Safe).
- [x] `npm run check`, `npm run build`, seluruh unit test (`775/775`), serta `npm run audit:interactions` lulus 100% di kedua game.
