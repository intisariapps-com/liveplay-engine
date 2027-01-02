# Plan Artefak — Penggabungan Tab `Sesi Istirahat` ke `3. Gameplay` & Penyelarasan Penuh Warna Teks Mode Gelap (`S30-06B`)

> **Status:** Selesai & Terverifikasi (`770/770` unit test + screenshot Playwright Mode Gelap pada 4 tab utama)
> **Branch Kerja:** `dev` (sinkron `origin/dev` pada commit `668cc13`)
> **Acuan SRS & Skill:** [SRS 12 — S30-04 & S30-06](../srs/12-aplikasi-windows-pengaturan-tema-dan-https.md), [Plan S30-06 Sebelumnya](plan-dashboard-subtabs-and-darkmode-standard.md)

---

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya (*Contextual Baseline & RCA*)

### Baseline Terverifikasi
- Commit `668cc13` telah menerapkan **Standar Sub-Tab Horizontal `.panel-subtabs` (`S30-06`)** pada 6 panel multi-bagian Dashboard serta memoles kontras Mode Gelap dasar (`769/769` unit test + 4 screenshot Playwright Mode Terang & Gelap).
- Dari peninjauan langsung pemilik pada Dashboard Mode Gelap, ditemukan **2 peningkatan arsitektur & konsistensi UI** yang saling melengkapi:

1. **Paritas Sidebar & Kesatuan `3. Gameplay` (Panjat Pinang):**
   - Saat ini sidebar Panjat Pinang menampilkan tombol terpisah **`4. Sesi Istirahat`** di sebelah **`4. Dialog & Reaksi`** (menyebabkan duplikasi penomoran `4.` dan memecah paritas struktur sidebar dibanding Warung Bakso).
   - Secara domain, **Sesi Istirahat** dan **Tanya Jawab MC (AI)** adalah bagian langsung dari alur **Gameplay** Panjat Pinang. Memasukkannya ke dalam **`3. Gameplay`** memakai pola **3 Sub-Tab Horizontal `.panel-subtabs`** (`Aturan Gameplay` | `Sesi Istirahat` | `Tanya Jawab MC (AI)`) menyatukan seluruh konfigurasi gameplay dalam satu tempat, menghapus nomor ganda di sidebar, dan menjaga paritas penuh 1:1 antar game.

2. **Keseragaman Warna Teks Mode Gelap (`#e0ebe5` vs `#a9bcb2`):**
   - Label form di tab `Sesi Istirahat` (mis. `Aktifkan sesi istirahat`, `Mode istirahat`) memakai `var(--dashboard-text)` (`#e0ebe5`) yang tajam dan mudah dibaca.
   - Namun pada **5 tab lainnya**, label input, deskripsi utama, dan status operasional masih menggunakan `var(--dashboard-muted)` (`#a9bcb2`) yang terlihat kusam:
     - **1. Koneksi & Link:** `.tunnel-meta` (*"Layar eksternal LIVE Studio..."*) & `.tunnel-row span` (*"Mode Tautan Siaran (Tersimpan Permanen)"*, *"URL Siaran Lokal..."*).
     - **2. Siaran LIVE:** `.live-cycle-heading small`, `.live-loop-note span`, `.live-cycle-card > p`, `.cycle-summary span`, `.cycle-control > p`, `.coin-daily-head`.
     - **5. Audio & Cuaca:** `.tts-toolbar label`, `.tts-role-card label`, `.tts-modal-grid label`, `.tts-check-row`, `.tts-role-desc`, `.tts-picker-sub`, `.tts-health-msg`.
     - **6. Simulator & Pantau:** `.unified-cmd label`, `.sim-follow-choice`, `.gift-note-line`, `.gi-sub`.
     - **Pengaturan Aplikasi:** `.app-settings-heading > p`, `.app-settings-card-heading p`, `.app-settings-note`, `.app-settings-actions small`, `.app-theme-option small`.
   - Solusi: seluruh label form, deskripsi kartu, dan status operasional di Mode Gelap distandarkan ke **`var(--dashboard-text)` (`#e0ebe5`)**, sedangkan `var(--dashboard-muted)` hanya dipertahankan untuk placeholder input, teks disabled, atau tombol sub-tab nonaktif.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (`1.000`) | Estimasi Dampak | Status Kepatuhan |
| :--- | :---: | :---: | :---: | :--- |
| `apps/dashboard/index.tsx` | `904` | `96` | `-3` baris (hapus tombol sidebar `4. Sesi Istirahat` & tipe `'break'` dari state tab) | Aman (`~901`, berkurang) |
| `apps/dashboard/games/panjat-pinang/workspace.tsx` | `447` | `553` | `+12` baris (tambah 3 sub-tab horizontal di tab `live`: `Aturan Gameplay` \| `Sesi Istirahat` \| `Tanya Jawab MC (AI)` dan hapus cabang `tab === 'break'`) | Aman (`~459`) |
| `apps/dashboard/games/panjat-pinang/session-break-panel.tsx` | `94` | `906` | `-12` baris (tidak perlu nested `.panel-subtabs` sendiri; menerima prop `section?: 'rules' \| 'mc-qa'` dari `workspace.tsx`) | Aman (`~82`, lebih ringkas) |
| `apps/dashboard/theme.css` | `568` | `432` | `+8` baris (seragamkan warna teks Dark Mode 5 tab ke `var(--dashboard-text)`) | Aman (`~576`) |
| `tests/dashboard-theme.test.ts` | `109` | `891` | `+18` baris (guard TDD penggabungan tab `Gameplay` & keseragaman `var(--dashboard-text)` Dark Mode) | Aman (`~127`) |
| `tests/dashboard-multigame.test.ts` | `283` | `717` | `+10` baris (guard paritas sidebar Panjat Pinang tanpa tombol `4. Sesi Istirahat` terpisah) | Aman (`~293`) |

> **Audit Radius Dampak (`CHANGE-IMPACT-GATE`):** Tidak menyentuh `apps/server/index.ts` (`996` baris), protokol WebSocket, SQLite, `/game`, maupun pratinjau `9:16`. Seluruh endpoint `/api/live` dan `/api/panjat/mc-qa/*` tetap identik 100%.

---

## 3. Arsitektur & Diagram Alur

```mermaid
flowchart LR
  SB["Sidebar Dashboard<br/>(Paritas Penuh Semua Game)"]
  SB --> T1["1. Koneksi &amp; Link"]
  SB --> T2["2. Siaran LIVE"]
  SB --> T3["3. Gameplay"]
  SB --> T4["4. Dialog &amp; Reaksi"]
  SB --> T5["5. Audio &amp; Cuaca"]
  SB --> T6["6. Simulator &amp; Pantau"]
  SB --> T7["Database Penonton"]
  SB --> T8["Pengaturan Aplikasi"]

  T3 -->|"Panjat Pinang (.panel-subtabs)"| G1["Sub-Tab 1: Aturan Gameplay"]
  T3 -->|"Panjat Pinang (.panel-subtabs)"| G2["Sub-Tab 2: Sesi Istirahat"]
  T3 -->|"Panjat Pinang (.panel-subtabs)"| G3["Sub-Tab 3: Tanya Jawab MC (AI)"]
```

---

## 4. Checklist Eksekusi Detail Bertingkat (*TODO*)

### Fase 1: Sinkronisasi SRS & Skill Permanen
- [ ] Perbarui `docs/srs/12-aplikasi-windows-pengaturan-tema-dan-https.md` (`S30-06`):
  - [ ] Catat penggabungan `Sesi Istirahat` & `Tanya Jawab MC (AI)` ke dalam `3. Gameplay` Panjat Pinang sebagai 3 sub-tab horizontal (`Aturan Gameplay` | `Sesi Istirahat` | `Tanya Jawab MC (AI)`).
  - [ ] Tetapkan standar warna teks Mode Gelap: seluruh label form, deskripsi kartu, dan status operasional wajib memakai `var(--dashboard-text)` (`#e0ebe5`).
- [ ] Perbarui `.agents/skills/dashboard-theme-audit/SKILL.md` agar peta sub-tab dan aturan warna teks `#e0ebe5` tetap sinkron.
- [ ] Commit perubahan SRS (`docs(srs): ...`) sebelum menyentuh kode aplikasi.

### Fase 2: TDD Pre-Flight (*Red First*)
- [ ] Tambahkan tes di `tests/dashboard-theme.test.ts`:
  - [ ] Memastikan `.tunnel-meta`, `.tunnel-row span`, `.live-cycle-card>p`, `.tts-role-card label`, `.unified-cmd label`, dan `.app-settings-note` di Mode Gelap memakai `var(--dashboard-text)`.
  - [ ] Memastikan `apps/dashboard/games/panjat-pinang/workspace.tsx` menyediakan `.panel-subtabs` di tab `Gameplay` untuk `Aturan Gameplay`, `Sesi Istirahat`, dan `Tanya Jawab MC (AI)`.
- [ ] Tambahkan tes di `tests/dashboard-multigame.test.ts`:
  - [ ] Memastikan `apps/dashboard/index.tsx` tidak lagi memiliki tombol sidebar terpisah `4. Sesi Istirahat` (paritas sidebar penuh lintas game).
- [ ] Jalankan tes target dan amati kegagalan (*Red*) sebelum implementasi.

### Fase 3: Modifikasi Kode Dashboard
- [ ] **`apps/dashboard/index.tsx`:** hapus tombol sidebar `4. Sesi Istirahat` dan hapus literal `'break'` dari tipe state `tab` (jaga `<= 901` baris).
- [ ] **`apps/dashboard/games/panjat-pinang/session-break-panel.tsx`:** terima prop `section?: 'rules' | 'mc-qa'` (tanpa nested `.panel-subtabs` ganda) agar bersih saat dirender di dalam sub-tab `3. Gameplay`.
- [ ] **`apps/dashboard/games/panjat-pinang/workspace.tsx`:**
  - [ ] Hapus `'break'` dari `PanjatWorkspaceTab` dan cabang `{tab === 'break' && ...}`.
  - [ ] Tambahkan state `gameplayTab` (`'rules' | 'break' | 'mc-qa'`) + `.panel-subtabs` horizontal (`Aturan Gameplay` | `Sesi Istirahat` | `Tanya Jawab MC (AI)`) di dalam tab `live` (`3. Gameplay`).
- [ ] **`apps/dashboard/theme.css`:** ubah warna teks Mode Gelap pada 5 tab (`Koneksi & Link`, `Siaran LIVE`, `Audio & Cuaca`, `Simulator & Pantau`, `Pengaturan Aplikasi`) dari `var(--dashboard-muted)` ke `var(--dashboard-text)` (`#e0ebe5`).

### Fase 4: Validasi & Verifikasi Visual
- [ ] Jalankan `npm run check` (`tsc --noEmit`) — wajib 0 error.
- [ ] Jalankan `node --test tests/dashboard-theme.test.ts tests/dashboard-multigame.test.ts` — wajib lulus 100% (*Green*).
- [ ] Jalankan `npm run build` — wajib lulus.
- [ ] Jalankan full suite `$env:NODE_OPTIONS='--use-system-ca'; npm test` — wajib 0 gagal, 0 skip.
- [ ] Ambil screenshot Playwright **Mode Gelap aktif** pada tab `1. Koneksi & Link`, `3. Gameplay` (cek 3 sub-tab horizontalnya + sidebar tanpa nomor ganda `4.`), `5. Audio & Cuaca`, dan `Pengaturan Aplikasi` lalu inspeksi visual.

### Fase 5: Dokumentasi Akhir, Commit & Push
- [ ] Perbarui `docs/STATUS.md` dan status berkas plan di `docs/plans/`.
- [ ] Jalankan `git diff --check`, commit ke branch `dev`, push ke `origin/dev`, dan verifikasi `git rev-parse HEAD === git ls-remote origin refs/heads/dev`.
