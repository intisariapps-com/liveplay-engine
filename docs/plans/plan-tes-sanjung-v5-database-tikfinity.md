# Plan Tes SANJUNG V5 · Database Dialog & TikFinity

Tujuan tes ini adalah membuktikan bahwa dialog baru benar-benar berasal dari SQLite, dapat dibedakan dari jalur lama, dan tetap berjalan melalui adaptor TikFinity sampai snapshot, TTS, metrik, dan rekaman.

## Matriks validasi

| ID | Skenario | Bukti | Lulus bila |
|---|---|---|---|
| DB-01 | Buka database baru dan seed ulang | `store.count()`, kategori `SOFT_CTA` | Seed 255 entri, CTA memiliki intent `gift`, `follow`, `free`. |
| DB-02 | Tutup dan buka ulang SQLite | `dialogue-store.test.ts` | Intent dan kalimat custom tetap terbaca setelah reopen. |
| DB-03 | Pilih CTA berdasarkan intent | `dialogue-engine.test.ts` | Permintaan `gift` tidak mengembalikan follow/free; begitu pula sebaliknya. |
| R1-01 | Simulasi 10 menit | `sanjung-v5.test.ts` | Minimal 3 ucapan hiburan untuk setiap CTA gift yang benar-benar diterima; CTA follow/free tidak mengurangi kuota gift. |
| R1-02 | Spam dan kejenuhan | Director metrics | CTA gift ditahan saat overload ≥ 0,50 dan rem 90 detik aktif. |
| TK-01 | Mock TikFinity WebSocket | `audit-interactions.mjs` / fixture `member`, `chat`, `like`, `follow`, `gift` | Payload valid dipetakan tanpa ID buatan; payload invalid ditolak. |
| TK-02 | TikFinity → server → game | snapshot WS dan `chat-eval` | Dialog database muncul di snapshot, event tercatat anonim, tidak ada ucapan legacy ganda. |
| OFF-01 | V5 dimatikan | `restaurant({...defaults, v5Dialogue:false})` | Tidak ada dialog V5, jalur lama tetap menerima event. |
| UI-01 | Rekaman simulator/mock 60–120 detik | `pnpm record:eval ... --sanjung-v5` + `ffprobe` | Video menampilkan JOIN, chat, like, follow, gift, dialog dan drama; durasi berada di rentang 1–2 menit. |
| AUDIO-01 | TTS provider tersedia | klip/stream audio + `ffprobe` | Audio Ardi/Gadis ada dan subtitle cocok; bila provider tidak tersedia, dicatat sebagai belum terverifikasi. |
| LIVE-01 | UAT Windows | TikFinity Desktop + LIVE Studio | Hanya dilakukan pemilik; catat versi, koneksi, FPS/RAM, dan hasil per event. |

## Urutan menjalankan

1. `node --test tests/dialogue-engine.test.ts tests/sanjung-v5.test.ts`
2. `pnpm check`
3. `pnpm build`
4. `npm run audit:interactions warung-bakso`
5. `pnpm record:eval warung-bakso --mock-tikfinity --sanjung-v5 --duration=60`
6. `ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_type,codec_name recordings/warung-bakso/latest-sanjung-v5.webm`
7. Ulangi dengan `v5Dialogue:false` untuk pembanding jalur lama.

Rekaman mock membuktikan alur teknis lokal. Rekaman tanpa stream audio tidak boleh disebut sebagai bukti kualitas TTS OBS. TikFinity nyata dan LIVE Studio tetap membutuhkan UAT pemilik.
