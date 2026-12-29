# SRS 08 · Peta Status, Arsip Revisi Beta 7 & Roadmap Jangka Panjang (`S05`, `S07`, Fase 9)

> Bagian dari [Indeks Master SRS](../SRS.md) · Bukti pengujian aktual ada di [STATUS.md](../STATUS.md)

## Peta Status Spesifikasi

| Kelompok | Kode & Topik | Berkas SRS | Status |
| :--- | :--- | :--- | :--- |
| **Core & Multi-Game** | `S01–S04`, Batas Komponen, `U09` | [01-core-session-registry.md](01-core-session-registry.md) | Aktif |
| **Transport & Keamanan** | CLI, `S17` Auto-Sync, Tunnel `linkMode`, `S20` HTTPS Lokal | [02-transport-tunnel-https.md](02-transport-tunnel-https.md) | Aktif (`mkcert` CEF tunggu UAT) |
| **Dashboard & Siaran** | `S09`, `S19.6–S19.7` LIVE Cycle, `S25` Multi-Game, `S26` Alur 1→5 & Koin Harian | [03-dashboard-live-cycle-coins.md](03-dashboard-live-cycle-coins.md) | Aktif |
| **Ekonomi Gift** | `S12`, `S16`, `S18`, `S25` Katalog 6-Tier Psikologi Saweran | [04-gift-economy-6tier.md](04-gift-economy-6tier.md) | Aktif |
| **Audio & TTS** | Ambience Sinkron, `S06`, `S21` TTS Multi-Provider (`ttsRoles`) | [05-audio-tts-ambience.md](05-audio-tts-ambience.md) | Aktif (`Azure` akun tunggu UAT) |
| **Warung Bakso** | `S08`, `S11`, `S13–S15`, `S19`, `S20` Teks | [06-warung-bakso-gameplay-hud.md](06-warung-bakso-gameplay-hud.md) | Aktif |
| **Dialog & Profil** | `S22–S24` S.A.N.J.U.N.G. V5/V6 & Profil Penonton Lokal | [07-sanjung-dialogue-viewer-history.md](07-sanjung-dialogue-viewer-history.md) | Aktif (opt-in) |
| **Panjat Pinang 3D** | Game kedua resmi (`panjat-pinang`) | [SRS-PANJAT-PINANG.md](../SRS-PANJAT-PINANG.md) | Aktif |
| **Rencana Jangka Panjang** | `S05` Prisma penuh, `S07` GDD backlog, `S10` event tambahan | Lihat bawah | Ditunda / Rencana |

## Rencana Jangka Panjang & TODO Backlog (Belum Diimplementasikan)
- [ ] **`S28` Peningkatan Logika S.A.N.J.U.N.G. + Opsional LLM API Key (Lintas-Game):** Integrasi opsional OpenRouter (`:free`) / Groq / Gemini API dalam mode *Hybrid Spontan + Fallback DB* (`timeout 1.8s`, budget RPM, filter `isSafeDialogueText()`) dan *Auto-Refill Bank Kalimat Harian* ke SQLite ([detail di SRS 07](07-sanjung-dialogue-viewer-history.md)).
- [ ] **Akurasi Total Suka Resmi TikTok (`totalLikesRoom` vs `totalLikesSession`):** Pisahkan tampilan **Total Suka Resmi Room** (diambil langsung dari `mapTikFinityTotalLikeCount(frame)` / `frame.data.totalLikeCount` agar 100% identik dengan TikTok LIVE Center meski server restart di tengah LIVE) dari **`totalLikesSession`** (akumulasi `likeCount` per penonton untuk hitung *carry* poin Sultan & Tangki Hype).
- [ ] **Standarisasi `panjat-pinang` (`plan_standarisasi_panjat_pinang.md`):** SRS 5 bagian, sinkronisasi 46 gift → 14 adegan 3D, Safe Zone HP `9:19.5` (`1080×1920`), dan akurasi `totalLikes` + *carry* poin.
- [ ] **`S05` (Penuh):** Migrasi ke skema Prisma lintas sesi (`players`, `games`, `sessions`, `orders`, `player_game_stats`, `rewards`).
- [ ] **`S07` & Fase 9:** Hiburan penonton tambahan ([GDD-BACKLOG.md](../GDD-BACKLOG.md)) dan perluasan katalog game ke-3+ melalui `GenericGameWorkspace` + `games/registry.ts`.
- [ ] **`S10`:** Pemetaan event TikFinity tambahan di luar 7 kelas event produksi saat ini ([SRS-TIKFINITY.md](../SRS-TIKFINITY.md)).

## Arsip Ringkas Revisi Historis Beta 7.1 – 7.4
- **Beta 7.1 (`P04–P05, P07`):** Pengenalan `state.giftMenu?`, `ttsClip.text?`, dan pemusatan spotlight 2D di bawah kanopi.
- **Beta 7.2 (`P09`):** Penyatuan awal 13 konsep gift V3 untuk simulator & resolver (kini ditingkatkan ke katalog tunggal 6-Tier `packages/game-sdk/gift-catalog.ts` di `S25`).
- **Beta 7.3 (`P10`):** Penambahan `state.thanks.eventId?`, `state.giftReceipt?`, dan `state.giftQueue?` (FIFO maks 20 + ringkas `compact`).
- **Beta 7.4 (`P09–P10`):** Penyelarasan menu–porsi pada 270×480 & 1080×1920 serta tampilan jumlah `giftQueue.pending` pada spotlight.
