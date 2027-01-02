# SRS 06 · Warung Bakso: Gameplay, NPC, Mangkuk, HUD, Parser & Teks (`S08`, `S11`, `S13–S15`, `S19`, `S20`)

> Bagian dari [Indeks Master SRS](../SRS.md) · Lampiran detail: [SRS-HUD-WARUNG.md](../SRS-HUD-WARUNG.md), [SRS-ANIMASI-HIDUP.md](../SRS-ANIMASI-HIDUP.md), [SRS-ANTREAN.md](../SRS-ANTREAN.md), [SRS-SUASANA-OTOMATIS.md](../SRS-SUASANA-OTOMATIS.md)

## Aturan Live (`POST /api/live`), NPC Acak & Perluasan Kata
- `POST /api/live` dapat dipanggil kapan saja (`ready`/`running`/`paused`) tanpa mereset sesi/skor; menerima patch parsial (`cooldown?`, `npc?`, `npcCount?`, `maxBowls?`, `autoCleanSec?`, `tts?`, `ttsEngine?`, `queueS08?`, `sessionDurationSec?`, `autoKillLiveStudio?`, `autoCam?`, `giftPoints?`, `v5Dialogue?`, dll.).
- **NPC Acak (`[WB-NPC-RANDOM]`):** `npcCount` `0–15` memakai 36 username pendek unik & 8 variasi warna baju/topi; pelanggan nyata selalu diprioritaskan di loket dan NPC tidak menerima skor atau identitas penonton.

## Tumpukan Mangkuk, Meja Tumpah & Auto-Clean (`S11`, `S14`)
- Setiap meja (`0–3`) mencatat `{bowls, spilled}`. Saat mencapai `maxBowls`, `spilled` menjadi `true` dan penempatan kursi di meja tersebut berhenti sampai dibersihkan.
- `autoCleanSec` menghitung waktu simulasi saat koki idle; komentar `bersih` atau tombol host membersihkan meja tumpah/bermangkuk terbanyak (4 dtk bersih + 2 dtk selesai).

## Papan Informasi, FEVER 2×, Penutupan 30d & Koreografi Hidup (`S13`, `S15`)
- **FEVER 2×:** `state.fever` aktif 15 dtk saat 100% (pengali `2×`, uap keemasan, 2 lampu sorot volumetrik).
- **Penutupan Sesi 30 Detik Terakhir:** `preset.sessionDurationSec` atau `POST /api/session/close` beralih ke suasana malam, banner `WARUNG SEGERA TUTUP`, dan **Rolling Shutter** pada 10 dtk terakhir hingga plakat rekap `closed`.
- **Animasi Hidup (`S15.0–S15.7`):** Kedipan mata & *happy squint*, gerak menyuap, centong koki, pil `.cook-pill` + balon `.chef-bubble`, asisten kipas `LIKE`, 5 bohlam kanopi milestone, maskot kucing warung, SFX denting saji `ding()`, serta *audio ducking*.

## Parser Chat Pintar, TikFinity Port Dinamis & Diagnostik (`S19`)
- `normalizeViewerText()` menormalkan font Unicode TikTok (`𝙗𝙖𝙠𝙨𝙤` → `bakso`).
- `isBaksoOrder()` menerima `bakso`/`baso`/`bakdo` beserta angka berapa pun sebagai 1 pesanan adil; mendukung varian `pedas`/`mercon`/`jumbo`, `bersih`, `keluar`, emote (`joget`/`lompat`/`mantap`/`pedas`), sorak non-aktif, serta vote cuaca 3 voter unik (`pagi`/`siang`/`sore`/`malam`/`hujan`/`petir`).
- **Port TikFinity Dinamis:** terkunci di `127.0.0.1` port `1024–65535` (bawaan `21213`), prioritas `--tik-port` > `TIKFINITY_PORT` > SQLite `<gameId>/tikfinity-v1` > `21213`, rebind dinamis via `setPort()`.
- **Diagnostik TikFinity:** `/api/operator` menyertakan agregat anonim `framesReceived`, `eventsMapped`, timestamp, dan detail aman frame malformed.

## `S20` · Batas & Prioritas Teks Warung Bakso (`apps/renderer-warung-bakso/shop-text-bounds.ts`)
- Memproyeksikan tepi luar kanopi depan `market()` (`x=±3.731, y=3.86, z=-1.46`) hanya saat resize untuk menghitung `--shop-text-width`, `--shop-text-center`, dan `--shop-text-right` sehingga kamera gift/orbit tidak mengubah lebar HUD.
- `projectSafeLabel()` menahan pusat label pada `21%–79%`; hologram gift maks 50% viewport di `42%` tinggi frame.
- `S08` (antrean 10 posisi & teguran makan `8d`/`15d`) tersedia via toggle `queueS08` di aturan live.
