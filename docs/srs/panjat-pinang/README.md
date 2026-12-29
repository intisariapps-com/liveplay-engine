# Panjat Pinang 3D — SRS per-game

`gameId: panjat-pinang` · P19 · branch kerja `panjat-pinang` dari `origin/main`.

## Tujuan permainan

Tontonan lomba 17-an yang mudah dipahami dalam beberapa detik: **siapa memanjat, seberapa dekat puncak 15 m, siapa membantu/mengusili, dan apakah ia berhasil atau tercebur**. Penonton gratis menjadi peserta atau kubu Helper/Troll melalui komentar, like, follow, dan share. Gift bersifat sukarela: memberi reaksi komedi yang jelas dan ucapan, bukan tiket wajib untuk menang atau hadiah dunia nyata. Setelah puncak/jatuh, giliran berganti agar penonton baru bisa masuk. Papan dan animasi harus mendukung cerita tersebut, bukan menumpuk menu.

## Peta spesifikasi

1. [Gameplay tiang, oli, antrean, fase](01-gameplay-tiang-oli-antrean-fase.md)
2. [Chat, angka cepat, emote, cuaca](02-parser-chat-angka-emote-cuaca.md)
3. [Gift, hype, dan koreografi 3D](03-gift-6tier-hype-dan-animasi-3d.md)
4. [Kamera, HUD, dan zona aman](04-visual-3d-kamera-hud-dan-zona-aman.md)
5. [MC, Warga Desa, dan audio](05-dialog-mc-sanjung-dan-audio-tts.md)

## Aturan status

**Aktif** berarti ditemukan dalam kode di dasar branch, bukan lulus UAT. **Target** memerlukan tes gagal dahulu, implementasi, audit lintas-lapisan, dan bukti simulator/visual. Plan awal berada pada `dev:docs/plans/plan_standarisasi_panjat_pinang.md`; asumsi tentang katalog 46 gift dan komponen standar Warung belum berlaku di dasar `origin/main`. Jangan mencampurkan branch lain secara otomatis.

Sumber implementasi: `games/panjat-pinang/{play,physics,queue,pacing,gifts,hype-tank,phrases,preset,config}.ts`, `apps/renderer-panjat/`, `packages/client/panjat-pinang.ts`, `games/registry.ts`, `apps/dashboard/games/panjat-pinang/`; pengujian `tests/panjat-*.test.ts` dan `scripts/audit-interactions.mjs`.
