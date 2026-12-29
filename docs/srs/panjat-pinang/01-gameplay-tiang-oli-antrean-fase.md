# 01 · Gameplay lomba 17-an (P19)

## Kontrak aktif

`physics.ts` membatasi tinggi 0–15 m, memakai tiga zona oli (0–30%, 31–70%, 71–100%), pelorotan dan fatigue, serta cliffhanger satu tangan. `play.ts` mengelola pemanjat aktif, hadiah fiktif roda 17-an, hasil `WIN_SUMMIT`/`FAIL_SPLASH`, `HANDOVER`, dan giliran berikutnya. `queue.ts` memisahkan antrean reguler/VIP/waiting pool; `pacing.ts` mengatur warmup, rivalry, chaos, final push. Default preset `giftMode: v2-hype` sudah menggabungkan interaksi bebas dan energi bersama; mode legacy masih tersedia. Detail nilai fisika harus selalu dibaca dari `config.ts`/`physics.ts`, bukan angka lama di SRS monolitik.

## Tujuan dan ketegangan

Loop yang ingin ditonton: **daftar → memanjat → hampir jatuh/terselamatkan atau benar-benar jatuh → puncak/hadiah fiktif → giliran baru**. Kubu Helper dan Troll sama-sama boleh mengubah peluang, tetapi cerita tetap terbaca saat gift tidak ada. `PINANG` adalah jalur antrean gratis; `NAIK`, `LICIN`, `KAPUR`, dan like membuat penonton non-pembayar tetap berpengaruh. Hadiah di roda adalah properti game; tidak menjanjikan barang/uang kepada penonton.

## Kriteria penerimaan target

- Simulasi tanpa gift memperlihatkan pendaftaran, satu giliran, hasil, dan handover tanpa macet; komentar gratis bisa mendorong hasil.
- Satu peserta tidak mendapat dua posisi aktif; VIP tidak menghapus peserta berbayar lain. Hype wave tidak mereset antrean atau Hall of Fame.
- Tiap kemenangan/jatuh memberi identitas visual berbeda dan satu kesempatan jelas untuk ikut giliran berikutnya.
