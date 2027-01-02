# Warung Bakso 08 — Tap Layar / LIKE Menjadi TTS

> **Sumber Kode:** `games/warung-bakso/play.ts`, `dialogue-seed.ts`, `dialogue-store.ts`, `dialogue-engine.ts`, `apps/renderer-warung-bakso/tts.ts`, `apps/server/tts.ts`
> **ID Spesifikasi:** `P23`, `WB-TAP-TTS-100`, `S22–S24`
> **Indeks:** [SRS Warung Bakso](README.md) · [SRS Master](../../SRS.md)

## Kebutuhan

- Tombol **Suka** di simulator Dashboard mengirim tepat satu event `LIKE` dengan `count=1` pada setiap klik. Penonton boleh mengeklik berulang; setiap klik menambah satu LIKE.
- Game mengelompokkan tap berurutan menjadi burst per kunci `(source, user.id)`. Burst pengguna ditutup setelah 1 detik tanpa LIKE dari pengguna itu; satu burst mendapat tepat satu respons TTS saat suara dan S.A.N.J.U.N.G. aktif. Jika connector mengirim `count > 1`, tambahkan seluruh hitungan itu ke burst pengguna yang sama, bukan memutar satu TTS per tap mentah.
- Penghitungan burst pengguna tidak boleh digabung dengan pengguna lain. LIKE dari beberapa pengguna yang datang bersamaan tetap memiliki jumlah, identitas, dan timer burst masing-masing. Event ganda ditolak dengan deduplikasi `(source, eventId)` sebelum dihitung.
- Sediakan sekurangnya **100 template kalimat unik yang aktif** pada `dialogue_entries` SQLite, gabungan kategori `LIKE` dan `LIKE_STREAK`. Angka 100 harus berasal dari baris kalimat utuh yang tersimpan, bukan hanya jumlah kombinasi fragmen. Seed ditambahkan aditif dan tidak mengubah dialog operator yang sudah ada.
- Pilih kalimat dari kandidat yang lolos tone/roomBand, filter teks, dan batas panjang. Kandidat yang sudah dipakai tidak boleh dipilih lagi dalam sesi yang sama; lihat [rotasi tanpa pengulangan per sesi](05-dialog-sanjung-drama-dan-audio-tts.md#13-rotasi-dialog-tanpa-pengulangan-per-sesi-wb-sanjung-session-rotation). Template mendukung variabel `{name}`, `{count}`, `{totalLikes}`, dan `{userLikes}`. Ucapan harus FYP-Safe dan hasil setelah substitusi tetap tunduk pada validasi bank S.A.N.J.U.N.G.
- LIKE yang burst-nya selesai saat suara lain/adegan gift berprioritas diproses tidak boleh hilang. Simpan antrean tertunda dengan agregat per pengguna dan sumber; jangan melebur jumlah beberapa pengirim ke satu nama. Putar respons tiap burst pada slot berikutnya atau rangkum beberapa nama dengan atribusi/count per pengguna yang tetap akurat.
- TTS satu batch tidak mengubah hitungan like, Hype, FEVER, leaderboard, maupun event challenge yang telah berjalan. Pengaturan suara mati atau V5 nonaktif tetap menghormati mute/disable operator; event tetap dihitung sesuai aturan game.

## Keadaan Implementasi Saat Ini

- Parser event `LIKE` dan bank kategori `LIKE`/`LIKE_STREAK` sudah ada; engine juga mempunyai template SQLite dan komposisi fragmen. Namun runtime saat ini hanya mencoba ucapan langsung ketika V5 aktif dan director mengizinkan; jika tidak, jumlah like masuk ke rekap rutin. Tidak ada kriteria atau tes yang memastikan 100 baris kalimat utuh khusus respons tap, dan respons per batch belum dijamin saat dialog prioritas menahan ucapan.
- Dokumen ini menetapkan target perubahan; **belum berarti perilaku runtime sudah memenuhi `WB-TAP-TTS-100`**.

## Kriteria Penerimaan

1. Setiap klik tombol Suka simulator menghasilkan satu LIKE; 25 klik menghasilkan 25 LIKE. Setelah 1 detik tanpa tap, burst pengguna itu menghasilkan tepat satu respons TTS, bukan 25 klip.
2. Tes database membuktikan ada minimal 100 template aktif, unik, valid, FYP-Safe, dan terisolasi untuk `warung-bakso`.
3. Pemilihan dari bank bervariasi dan anti-repeat; jumlah dan nama cocok dengan burst pengguna yang bersangkutan.
4. Tap dua pengguna yang berselang-seling menghasilkan dua burst terpisah; jika dialog prioritas menahan respons, keduanya tetap terantre dengan atribusi tepat dan masing-masing akhirnya diucapkan tanpa hitungan hilang atau TTS ganda.
5. Dengan V5 atau TTS dimatikan, tidak ada playback suara; hitungan like, Hype, FEVER, dan challenge tetap sesuai perilaku sebelumnya.
6. Restart game tidak menghapus seed operator; tes audit membuktikan kategori dan placeholder tersedia dinamis di Bank S.A.N.J.U.N.G./impor-ekspor.
