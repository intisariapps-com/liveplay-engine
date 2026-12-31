# Warung Bakso 08 — Tap Layar / LIKE Menjadi TTS

> **Sumber Kode:** `games/warung-bakso/play.ts`, `dialogue-seed.ts`, `dialogue-store.ts`, `dialogue-engine.ts`, `apps/renderer/tts.ts`, `apps/server/tts.ts`  
> **ID Spesifikasi:** `P23`, `WB-TAP-TTS-100`, `S22–S24`  
> **Indeks:** [SRS Warung Bakso](README.md) · [SRS Master](../../SRS.md)

## Kebutuhan

- Tap layar TikTok diterima game sebagai event `LIKE`. Jika connector mengirim `count > 1`, hitungan itu adalah satu batch tap dari pengirim, bukan permintaan untuk memutar satu TTS per tap mentah.
- Setiap batch LIKE yang diterima harus mendapat pengakuan suara TTS saat suara dan S.A.N.J.U.N.G. aktif. Kalimat menyapa pengirim dan menyebut jumlah tap bila tersedia. Event ganda ditolak dengan deduplikasi `(source, eventId)`.
- Sediakan sekurangnya **100 template kalimat unik yang aktif** pada `dialogue_entries` SQLite, gabungan kategori `LIKE` dan `LIKE_STREAK`. Angka 100 harus berasal dari baris kalimat utuh yang tersimpan, bukan hanya jumlah kombinasi fragmen. Seed ditambahkan aditif dan tidak mengubah dialog operator yang sudah ada.
- Pilih kalimat secara acak dari kandidat yang lolos tone/roomBand dan cooldown; gunakan LRU/anti-repetisi engine. Template mendukung variabel `{name}`, `{count}`, `{totalLikes}`, dan `{userLikes}`. Ucapan harus FYP-Safe dan hasil setelah substitusi tetap tunduk pada batas panjang serta validasi bank S.A.N.J.U.N.G.
- Like yang masuk saat suara lain/adegan gift berprioritas diproses tidak boleh hilang. Simpan sebagai batch tertunda; gabungkan hitungan selama antrean penuh, lalu ucapkan pada slot berikutnya. Jika batch gabungan mencakup beberapa pengirim, jangan mengaitkan seluruh hitungan kepada satu nama; gunakan sapaan umum dan jumlah total.
- TTS satu batch tidak mengubah hitungan like, Hype, FEVER, leaderboard, maupun event challenge yang telah berjalan. Pengaturan suara mati atau V5 nonaktif tetap menghormati mute/disable operator; event tetap dihitung sesuai aturan game.

## Keadaan Implementasi Saat Ini

- Parser event `LIKE` dan bank kategori `LIKE`/`LIKE_STREAK` sudah ada; engine juga mempunyai template SQLite dan komposisi fragmen. Namun runtime saat ini hanya mencoba ucapan langsung ketika V5 aktif dan director mengizinkan; jika tidak, jumlah like masuk ke rekap rutin. Tidak ada kriteria atau tes yang memastikan 100 baris kalimat utuh khusus respons tap, dan respons per batch belum dijamin saat dialog prioritas menahan ucapan.
- Dokumen ini menetapkan target perubahan; **belum berarti perilaku runtime sudah memenuhi `WB-TAP-TTS-100`**.

## Kriteria Penerimaan

1. Saat V5 dan TTS aktif, satu batch LIKE menghasilkan tepat satu respons TTS; `count=25` tidak menghasilkan 25 klip.
2. Tes database membuktikan ada minimal 100 template aktif, unik, valid, FYP-Safe, dan terisolasi untuk `warung-bakso`.
3. Pemilihan dari bank bervariasi dan anti-repeat; setiap kalimat menyebut nama/count dengan tepat bila hanya satu pengirim.
4. Beberapa batch yang datang saat dialog gift/prioritas berjalan dikumpulkan dan akhirnya diucapkan tanpa kehilangan hitungan atau menggandakan TTS.
5. Dengan V5 atau TTS dimatikan, tidak ada playback suara; hitungan like, Hype, FEVER, dan challenge tetap sesuai perilaku sebelumnya.
6. Restart game tidak menghapus seed operator; tes audit membuktikan kategori dan placeholder tersedia dinamis di Bank S.A.N.J.U.N.G./impor-ekspor.
