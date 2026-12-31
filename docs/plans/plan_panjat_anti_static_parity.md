# Backlog & Rencana Perbaikan · Paritas Anti-Static Panjat Pinang vs Warung Bakso

> **Tanggal:** 31 Desember 2026
> **Branch Kerja:** `codex/liveplay-2026-12-30`
> **Status:** `BACKLOG` (belum diubah pada kode runtime; dicatat untuk eksekusi bertahap)
> **Kebutuhan Terkait:** `S28` (`docs/srs/10-standar-game-baru-anti-static.md`), `PP-HUD`, `PP-TTS`, `PP-VISUAL`

---

## 1. Konteks & Akar Masalah (RCA)

Analisis perbandingan kode sumber antara `panjat-pinang` dan `warung-bakso` menemukan bahwa **Panjat Pinang jauh lebih rentan** terkena peringatan *static / non-interactive content* di TikTok LIVE Studio karena:

1. **Siklus langit & cuaca terkunci terlalu lama**: pada durasi default `60` menit (`games/panjat-pinang/preset.ts`), `warmup` (`day`) berlangsung **9 menit**, `rivalry` (`sunset`) **21 menit**, dan `chaos` (`night`) **21 menit**. Awan di `apps/renderer-panjat/arena.ts` hanya bergoyang di tempat (`Math.sin` ±1,8m) tanpa melintas penuh. Sebagai pembanding, Warung Bakso memutar `sceneAt()` setiap **20–60 detik** (siklus penuh 200 detik).
2. **Kondisi sepi terlihat kosong & tanpa *random drama***: default `autoDemo: false` membuat tiang kosong saat tidak ada penonton mengetik `PINANG`. Panjat Pinang juga belum memiliki sistem *random events* periodik seperti `games/warung-bakso/random-events.ts` (`~70` detik).
3. **Variasi TTS datar & tanpa `InteractionDirector`**: `games/panjat-pinang/dialogue-store.ts` memakai ~77 template datar (`SOFT_CTA`: 8 kalimat, `MC_CLIMB`: 8, `MC_CLIMB_NEAR`: 6, `MC_CLIMB_OIL`: 6, `WARGA_SORAK`: 10) dengan `IDLE_COOLDOWN_MS = 12000` di `apps/server/tts-panjat.ts` dan belum memakai rem overload (`createInteractionDirector()`).
4. **Siluet 3D simetris & proporsi UI solid lebih besar**: tiang silinder tipis di tengah berlatar gradien polos tampak hampir sama dari berbagai sudut `orbit360`. Selain itu, banyak kotak solid menumpuk (`.pp-book-17an`, `.pp-oil`, `.pp-hof-card`, `.pp-meter`, `.pp-queue`, `.pp-call`, serta `.pp-tts-caption` berlatar gelap solid).
5. **Anti-Static Gate lokal belum mencakup stagnasi jangka menengah**: pemeriksaan 2 frame ~1,2 detik (`diffRatio > 0`) belum menangkap pengulangan *audio fingerprint* 2–5 menit, kekosongan saat `autoDemo: false`, maupun persentase piksel tertutup HUD solid.

---

## 2. Metrik Berkas Target (`< 1.000` Baris)

| Berkas Target | Baris Saat Ini | Sisa Kuota | Catatan Modularisasi |
| :--- | ---: | ---: | :--- |
| `games/panjat-pinang/play.ts` | 945 | 55 | **WAJIB** ekstrak helper baru (mis. `sky-cycle.ts` / `random-events.ts`), jangan menambah logika besar langsung di `play.ts` |
| `apps/renderer-panjat/arena.ts` | 530 | 470 | Aman untuk penambahan siklus awan/cuaca/aktivitas latar ringan atau ekstrak modul `sky-props.ts` |
| `apps/server/tts-panjat.ts` | 301 | 699 | Aman untuk integrasi `InteractionDirector` & pengatur cooldown saat ruang sepi |
| `games/panjat-pinang/dialogue-store.ts` | 286 | 714 | Aman untuk ekspansi seed / fragmen kombinatorial |
| `games/panjat-pinang/preset.ts` | 213 | 787 | Aman untuk opsi default/siklus langit/autoDemo |
| `apps/renderer-panjat/style.css` | 169 | 831 | Aman untuk meringankan `.pp-tts-caption` & overlay solid |
| `apps/renderer-panjat/camera.ts` | 110 | 890 | Aman untuk variasi *framing* asimetris & sudut dinamis |

---

## 3. Prioritas Perbaikan (Checklist Bertingkat)

- [ ] **P1 · Rotasi Langit & Cuaca Otomatis Independen dari Fase Makro**
  - [ ] Tambahkan siklus suasana otomatis 90–150 detik (setara `sceneAt()` Warung Bakso) yang tidak terkunci 9–21 menit pada `warmup`/`rivalry`/`chaos`.
  - [ ] Buat awan melintas penuh di langit + variasi partikel ringan (angin/daun/lampion/hujan singkat) tanpa mengganggu override vote cuaca penonton.
  - [ ] Tulis tes unit siklus langit & pastikan tidak melanggar kontrak `phase` skor/oli.
- [ ] **P2 · Aktivitas Latar & *Random Event* 17-an**
  - [ ] Ekstrak modul *random event* ringan (mis. `games/panjat-pinang/random-events.ts`) dengan interval ~60–90 detik (warga lalu-lalang/arak-arakan mini, burung/balon/kembang api kecil, event sorak kampung).
  - [ ] Evaluasi ulang perilaku default `autoDemo` saat tiang benar-benar kosong (pemanjat dinamis alami tanpa mengganggu prioritas penonton nyata) dan opsi sakelar Dashboard.
  - [ ] Pastikan `games/panjat-pinang/play.ts` tetap `< 960` baris.
- [ ] **P3 · Rem Pengulangan TTS & Ekspansi Bank Kalimat**
  - [ ] Hubungkan `InteractionDirector` (`games/warung-bakso/director.ts` atau ekstrak helper bersama ke `packages/game-sdk/`) ke `apps/server/tts-panjat.ts` untuk batas kepadatan klip/menit dan rem anti-overload.
  - [ ] Perbesar jarak jeda idle TTS saat `0` interaksi nyata agar tidak berulang tiap 12 detik.
  - [ ] Perbanyak variasi kalimat & terapkan pola kombinatorial agar *audio fingerprint* tidak cepat habis dalam 2–5 menit.
- [ ] **P4 · Ringankan Kotak Overlay Solid (`9:16`)**
  - [ ] Ubah `.pp-tts-caption` di `apps/renderer-panjat/style.css` menjadi teks transparan ber-outline/shadow kontras tinggi seperti Warung Bakso (`.chef-bubble` / `.spotlight.caption`).
  - [ ] Evaluasi mode menu ringkas (`ticker-compact` atau `minimal-fyp`) sebagai default atau opsi yang lebih ringan untuk mengurangi luas piksel UI solid.
- [ ] **P5 · Verifikasi & Sinkronisasi SRS**
  - [ ] Perbarui `docs/srs/panjat-pinang/` dan `docs/STATUS.md` sebelum atau bersamaan commit implementasi.
  - [ ] Lulus `pnpm check`, `pnpm build`, unit test Panjat Pinang & `tests/packaging.test.ts`, serta `npm run audit:interactions -- panjat-pinang --json`.
  - [ ] Rekam evaluasi 9:16 lokal (2–3 menit kondisi sepi) dan catat hasilnya sebelum UAT perangkat nyata TikTok LIVE Studio.
