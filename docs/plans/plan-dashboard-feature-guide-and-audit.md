# Rencana Kerja: Tab Dashboard "📖 Panduan Fitur" & Audit Penyederhanaan Fitur (`Opsi B`)

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline* & RCA)

### Latar Belakang Masalah
Pemilik merasa fitur di Warung Bakso dan Panjat Pinang berkembang cepat dengan banyak istilah teknis (`broth-fortune`, `SOFT_CTA`, `VoiceRule NIGHT_CONTEXT`, `CHAT_GIMMICK`, `DRAMA_EVENT`, `MICRO_CHALLENGE`), sehingga sulit mengingat fungsi setiap fitur tanpa membuka file dokumentasi atau menanyakan ke AI.

Pada tahap sebelumnya (**Opsi A**, commit `cf99c87`), kita sudah membuat panduan tertulis bahasa sederhana di `docs/PANDUAN-FITUR-DAN-LOG.md`. Kini pada **Opsi B**, panduan tersebut dibawa **langsung ke dalam UI Dashboard** secara interaktif (menampilkan status `AKTIF`/`MATI` live dari preset aktif + tombol pintasan langsung ke tab pengaturannya), sekaligus melakukan **Audit Penyederhanaan Fitur** agar game tetap seru tanpa membingungkan operator.

---

## 2. Audit Penyederhanaan Fitur (User Review Required)

### A. Tetap Wajib Aktif (Inti Keseruan LIVE)
- **Warung Bakso:** Antrean & sajian `BAKSO`/`PEDAS`/`JUMBO`, 6 Gift Berurutan + VIP, Sapaan Penonton Masuk (`JOIN`, jeda 10 dtk), Auto-Clean meja kotor, Cuaca/Suasana `auto`, Kamera Auto-Cam + Hero Sajian, dan Bayar Jujur (`BAYAR`) vs Kabur (`KELUAR`).
- **Panjat Pinang:** Antrean `PINANG` → `HADIR` → `3–2–1`, `NAIK`/`LICIN`/`KAPUR`, 6 Gift 17-an, Sapaan Penonton Masuk (`JOIN`, Prioritas P1, jeda 10 dtk), Pacing 4 Fase & Oli, Kamera Auto-Director Anti-Pusing.

### B. Kandidat Penyederhanaan / Perbaikan Anti-Bingung
1. **Anti-Repeat Drama V5 (`games/warung-bakso/random-events.ts`):** tambah filter `lastKind` sederhana agar 3 Drama V5 (`chef-sleepy`, `treat-warung`, `broth-fortune`) tidak mengulang jenis yang sama berturut-turut.
2. **Kamus Log di Dashboard:** pertahankan format log terminal agar tes/parser tetap aman, sambil menampilkan terjemahan setiap tag & kode ucapan langsung di tab *Kamus Log Terminal* Dashboard.
3. **`VoiceRule NIGHT_CONTEXT` pada `JOIN`:** lewati `voiceRuleEngine` saat `evType === 'JOIN'` agar sapaan masuk selalu memakai variasi bank SQLite `JOIN`/`JOIN_RETURN` (tidak disela *"Halo tim begadang"* berulang-ulang setelah jam 23:00 WIB).

---

## 3. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (< 1.000) | Estimasi Dampak | Estimasi Akhir | Status |
|---|---:|---:|---:|---:|---|
| **[NEW]** `apps/dashboard/components/feature-guide-data.ts` | 0 | 1.000 | +185 | ~185 | Aman (Modul Baru) |
| **[NEW]** `apps/dashboard/components/feature-guide-panel.tsx` | 0 | 1.000 | +165 | ~165 | Aman (Modul Baru) |
| `apps/dashboard/index.tsx` | 903 | 97 | +14 | ~917 | Aman (< 1.000) |
| `apps/dashboard/theme.css` | 594 | 406 | +55 | ~649 | Aman |
| `games/warung-bakso/random-events.ts` *(opsional #1)* | 57 | 943 | +4 | ~61 | Aman |
| `apps/server/index.ts` *(opsional #3)* | **993** | **7** | **0** | **993** | Aman (< 1.000) |
| `tests/dashboard-multigame.test.ts` | ~310 | ~690 | +30 | ~340 | Aman |

---

## 4. Arsitektur UI Tab "📖 Panduan Fitur" (Standar `S30-06` Zero-Scroll + Mode Gelap Penuh)

```mermaid
flowchart TD
    SB["Sidebar Global Dashboard<br/>Database Penonton · 📖 Panduan Fitur · Pengaturan Aplikasi"] --> FG["<FeatureGuidePanel /><br/>(Otomatis ikuti gameId aktif)"]
    FG --> ST["Sub-Tab Horizontal (.panel-subtabs · S30-06)"]
    ST --> T1["💬 Perintah Chat<br/>Tabel perintah + efek 3D + syarat"]
    ST --> T2["⚙️ Fitur Otomatis<br/>Status LIVE (AKTIF/MATI) dari preset<br/>+ Tombol 'Atur →' lompat ke tab terkait"]
    ST --> T3["🎁 Daftar Gift<br/>6 Gift Berurutan + efek visual/VIP"]
    ST --> T4["🖥️ Kamus Log Terminal<br/>Arti tag [Animasi], [TTS], [VoiceRule], dll."]
```

---

## 5. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi SRS & Auto-Commit
- [ ] Perbarui `docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md` (tambahkan spesifikasi tab global `📖 Panduan Fitur` dalam daftar standar `S30-06`).
- [ ] Commit & push pembaruan SRS (`docs(srs): tambah spesifikasi tab global Panduan Fitur Dashboard S30-06`).

### Fase 2: TDD Pre-Flight (Tulis Tes Terlebih Dahulu)
- [ ] Tambah tes di `tests/dashboard-multigame.test.ts` memverifikasi keberadaan `<FeatureGuideTab>`, 4 sub-tab horizontal `.panel-subtabs`, status live preset, dukungan `warung-bakso` + `panjat-pinang` + fallback generik, dan nol inline style Light Mode.
- [ ] (Bila opsi #1/#3 disetujui) Tambah tes anti-repeat `lastKind` di `tests/challenges.test.ts` dan skip `VoiceRule` pada `JOIN` di `tests/global-tts-join-s32.test.ts`.
- [ ] Jalankan tes target dan amati kegagalan (Red phase TDD).

### Fase 3: Implementasi Kode
- [ ] Buat `apps/dashboard/components/feature-guide-data.ts` & `apps/dashboard/components/feature-guide-panel.tsx`.
- [ ] Pasang tab `'guide'` di `apps/dashboard/index.tsx` beserta tombol pintasan **"Atur →"**.
- [ ] Tambah gaya responsif & Mode Gelap penuh di `apps/dashboard/theme.css`.
- [ ] (Bila opsi #1/#3 disetujui) Terapkan anti-repeat `lastKind` di `games/warung-bakso/random-events.ts` dan skip `voiceRuleEngine` pada `JOIN` di `apps/server/index.ts`.

### Fase 4: Validasi, Screenshot Mode Gelap & Pengujian Menyeluruh
- [ ] Verifikasi metrik baris seluruh berkas target (`< 1.000` baris).
- [ ] Jalankan `npm run check`, `npm run build`, dan `NODE_OPTIONS=--use-system-ca npm test` (termasuk `dashboard-theme.test.ts` & `dashboard-multigame.test.ts`).
- [ ] Ambil screenshot Playwright **Mode Gelap aktif** pada tab `📖 Panduan Fitur` (Warung Bakso & Panjat Pinang) untuk verifikasi visual kontras & zero-scroll.

### Fase 5: Serah Terima, Commit & Push
- [ ] Perbarui `docs/STATUS.md` dan artefak `walkthrough.md`.
- [ ] Commit ke branch aktif `dev`, push ke `origin/dev`, dan verifikasi `git rev-parse HEAD === git ls-remote origin refs/heads/dev`.
