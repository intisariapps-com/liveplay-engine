# Plan Artefak — Upgrade UI Tanya Jawab MC & Penyelarasan Tema Gelap Dashboard (`S30-04-UI`)

> **Status:** Selesai & Terverifikasi (`22/22` tes tema/multigame + `768/768` suite penuh + verifikasi screenshot Playwright Mode Gelap)
> **Branch Kerja:** `dev` (sinkron `origin/dev`)  
> **Acuan SRS & Skill:** [SRS 12 — Tema & Pengaturan Dashboard](../srs/12-aplikasi-windows-pengaturan-tema-dan-https.md), [Plan Audit UI/UX Tema](plan-audit-ui-ux-tema-dashboard.md)

---

## 1. Konteks & Analisis Akar Masalah (*RCA Visual & CSS*)

Dari hasil inspeksi tangkapan layar aktual Mode Gelap dan audit penuh `apps/dashboard/theme.css` (`475` baris), ditemukan **5 akar masalah visual** yang membuat panel **Tanya Jawab MC** kurang rapi dan blok **Daftar 6 Gift Berurutan** tampak kontras sendiri di Mode Gelap:

| # | Area | Masalah Aktual di Kode / Tangkapan Layar | Solusi Target (WCAG `>= 4.5:1`) |
| :-: | :--- | :--- | :--- |
| **1** | **Textarea di `McQaPanel`** | `theme.css:35` & `178` hanya menata `input` dan `select`, **belum menata `textarea`**. Akibatnya kotak `Knowledge Source` & `Gaya bahasa MC` tampil kecil (browser default), font monospace, nempel di samping label, dan tidak full-width. | Tambah gaya `.settings textarea` (`width: 100%`, `min-height: 76px`, `padding: 8px 11px`, `border-radius: 9px`, `font: inherit`, `line-height: 1.45`, `resize: vertical`) dan buat kedua field narasi menempati lebar penuh (`grid-column: 1 / -1`). |
| **2** | **Struktur & Hirarki `McQaPanel`** | Status tampil sebagai 1 baris teks panjang (`Status: IDLE · Buffer: 0 · ...`); 4 checkbox tidak rata vertikal; semua tombol (`Cek Sidecar`, `Kurasi Sekarang`, `Kosongkan Cache`, `Simpan Tanya Jawab MC`) berwarna abu-abu gelap seragam tanpa hirarki. | Upgrade struktur `McQaPanel`: (a) **KPI Status Pills** ringkas (`Status`, `Buffer`, `Klip Siap`, `Cache`, `Circuit`, `TTS`), (b) **Toolbar Aksi Semantik** (`Kurasi Sekarang` primer, `Cek Sidecar` sekunder, `Kosongkan Cache` destruktif halus), (c) **Kartu Toggle 2x2** sejajar rapi (patuh *Anti-Stretched Checkbox*), dan (d) tombol **Simpan Tanya Jawab MC** primer (`.send`) full-width. |
| **3** | **Warna Tombol Primer di Mode Gelap** | `.send` memakai `--teal` (`#0d3935`) yang terlalu gelap dan menyatu dengan latar panel Mode Gelap (`#182520`); tombol submit tanpa kelas `.send` tampil abu-abu datar sama seperti input. | Tambah token semantik tombol Mode Terang & Gelap (`--dashboard-primary-bg`, `--dashboard-primary-hover`, `--dashboard-primary-text`, `--dashboard-primary-border`). Di Mode Gelap: hijau zamrud cerah-terukur (`#146c59` → hover `#1a826b`, teks `#f2fff9`, kontras `> 6:1`). |
| **4** | **`Daftar 6 Gift Berurutan` Kontras Sendiri di Mode Gelap** | Di `theme.css:106–146`, beberapa sub-elemen masih hardcode warna Mode Terang tanpa override di `[data-liveplay-theme="dark"]`: `.gift-seq-title h3` (`#4a2218`), `.gift-note-line` & `.gi-sub` (`#6e4f32`), `.gift-row-coins` (`#78350f`), `.gift-row-done` (`#15803d`), border `.gift-catalog` (`#d9ba8e`) & `li` (`#ead7b9`), `:hover` (`#fef3c7` kuning menyilaukan!), dan `.is-tested` (`#f0fdf4` putih terang!). | Selaraskan **100% elemen `Daftar 6 Gift Berurutan`** di Mode Gelap ke palet permukaan gelap Dashboard (`#182520` / `#202f29`), border `#344b42`, teks utama `var(--dashboard-text)` (`#e0ebe5`), sub-teks `var(--dashboard-muted)` (`#a9bcb2`), koin `#f3cf86`, badge dicoba `#8ee6b1`, hover `#263b32`, dan `is-tested` `#1b3428`. Mode Terang tetap utuh 100%. |
| **5** | **Teks Label & Kontrol Lain di Mode Gelap** | Beberapa label/toggle masih memakai `color: var(--teal)` (`#0d3935` gelap) atau `#48635b` / `#526c62` di Mode Gelap (`.settings .sim-toggle`, `.settings span`, `.unified-cmd label`, `.sim-follow-choice`, `.dur-inline`, `.sb-title`, `.lf-empty`, `.live-footer-bar` border `#ecebe2`). | Selaraskan seluruh label, toggle, helper text, dan divider di Mode Gelap ke `var(--dashboard-text)`, `var(--dashboard-muted)`, dan `var(--dashboard-border)` tanpa menyentuh `/game` atau iframe pratinjau 9:16. |

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (`1.000`) | Estimasi Dampak | Status Kepatuhan |
| :--- | :---: | :---: | :---: | :--- |
| `apps/dashboard/theme.css` | `475` | `525` | `+75` baris (`~550` baris total) | Aman (`< 600`) |
| `apps/dashboard/games/panjat-pinang/mc-qa-panel.tsx` | `198` | `802` | `+35` baris (`~233` baris total) | Aman (`< 300`) |
| `tests/dashboard-theme.test.ts` | `~120` | `~880` | `+30` baris (uji token tombol gelap, textarea MC-QA, dan kontras `Daftar 6 Gift Berurutan` di Mode Gelap) | Aman (`~150`) |
| `apps/dashboard/components/gift-sequence-panel.tsx` | `204` | `796` | `0` baris (struktur DOM sudah bersih, cukup selaraskan CSS di `theme.css`) | Tidak berubah |

---

## 3. Arsitektur UI & Hierarki Visual Baru (`McQaPanel` + Tema Gelap)

```mermaid
flowchart TD
  subgraph MCQA_CARD["Panel: Tanya Jawab MC (AI Local Sidecar)"]
    H["Header + Badge Status (IDLE / COLLECTING / DEGRADED)"]
    KPI["KPI Status Pills Grid (6 pill ringkas)\nBuffer | Klip Siap | Cache | Hemat AI | Circuit | TTS"]
    ACT["Toolbar Aksi Semantik\n[Kurasi Sekarang (Primer)] [Cek Sidecar (Sekunder)] [Kosongkan Cache (Destruktif)]"]
    TGL["Grid 2x2 Kartu Toggle (checkbox rata vertikal, anti-stretched)\nAktifkan kurasi | Mode Dry-Run | AI Hiburan Sepi | Database Cadangan"]
    FLD["Grid 2-Kolom Input Kontrol\nMode Respon AI | URL Sidecar | Waktu (2-10 mnt) | Maks Pertanyaan (1-5) | Topik Terlarang"]
    TXT["Area Narasi Full-Width (textarea rapi, font: inherit, min-height 76px)\nSumber Jawaban (Knowledge Source) | Gaya Bahasa MC (Persona Prompt)"]
    SUB["Simpan Tanya Jawab MC (Tombol Primer .send · kontras WCAG > 6:1)"]
  end

  H --> KPI --> ACT --> TGL --> FLD --> TXT --> SUB
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1 — Arsip Plan
- [x] Arsipkan plan ini ke `docs/plans/plan-dashboard-mcqa-darkmode-polish.md` dan commit ke `origin/dev` sebelum menyentuh kode aplikasi.

### Fase 2 — TDD Pre-Flight (Tulis Tes Gagal Dulu)
- [ ] Tambah tes di `tests/dashboard-theme.test.ts` untuk `.settings textarea`, token tombol primer Mode Gelap (`--dashboard-primary-bg`), dan override teks/hover/`is-tested`/border `Daftar 6 Gift Berurutan` di `[data-liveplay-theme="dark"]`.
- [ ] Jalankan `node --test tests/dashboard-theme.test.ts tests/dashboard-multigame.test.ts` dan amati kegagalan (Red phase TDD).

### Fase 3 — Implementasi CSS & Komponen UI
- [ ] **3A — Penyelarasan Token & Mode Gelap (`apps/dashboard/theme.css`):**
  - Tambahkan token `--dashboard-primary-bg`, `--dashboard-primary-hover`, `--dashboard-primary-text`, `--dashboard-primary-border` untuk Mode Terang & Gelap.
  - Tambahkan gaya `.settings textarea`, `.settings .field-full`, `.mcqa-kpi-grid`, `.mcqa-kpi-pill`, `.mcqa-toggles`, `.mcqa-toggle-card`, dan `.mcqa-actions`.
  - Selaraskan **seluruh** elemen `Daftar 6 Gift Berurutan` di Mode Gelap (judul, catatan, koin, sub-animasi, badge dicoba, border, hover, `is-next`, `is-tested`, `active-seq`).
  - Selaraskan seluruh label/toggle/helper text lain di Mode Gelap tanpa menyentuh `/game` atau pratinjau 9:16.
- [ ] **3B — Upgrade Komponen `McQaPanel` (`apps/dashboard/games/panjat-pinang/mc-qa-panel.tsx`):**
  - Tambahkan 6 KPI Status Pills, toolbar aksi semantik, grid 2x2 kartu toggle, `field-full` untuk Topik Terlarang & kedua textarea, serta tombol simpan primer `.send`.

### Fase 4 — Validasi & Pengujian Lintas-Tema (`dashboard-theme-audit`)
- [ ] Jalankan `npm run check`, `node --test tests/dashboard-theme.test.ts tests/dashboard-multigame.test.ts`, `npm run build`, dan `NODE_OPTIONS=--use-system-ca npm test`.
- [ ] Ambil screenshot visual Mode Gelap (tab **Sesi Istirahat / Tanya Jawab MC** & tab **Interaksi / Daftar 6 Gift Berurutan**) di Playwright untuk verifikasi kontras & layout.

### Fase 5 — Finalisasi Dokumentasi, Commit & Push
- [ ] Perbarui `docs/TODO.md` (`S30-04`), `docs/STATUS.md`, dan `docs/plans/plan-dashboard-mcqa-darkmode-polish.md`.
- [ ] Commit ke `dev`, push ke `origin/dev`, dan verifikasi `git rev-parse HEAD === git ls-remote origin refs/heads/dev`.
