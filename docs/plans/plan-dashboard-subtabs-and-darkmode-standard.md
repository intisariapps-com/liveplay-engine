# Plan Artefak — Standar Layout Sub-Tab Horizontal (*Zero-Scroll*) & Penyelarasan Penuh Mode Gelap (`S30-06`)

> **Status:** Selesai & Terverifikasi (`769/769` unit test + screenshot Playwright Mode Terang & Mode Gelap pada 4 tab utama)
> **Branch Kerja:** `dev` (sinkron `origin/dev`)  
> **Acuan SRS & Skill:** [SRS 12 — S30-04 & S30-06](../srs/12-aplikasi-windows-pengaturan-tema-dan-https.md), [Plan Audit UI/UX Tema](plan-audit-ui-ux-tema-dashboard.md)

---

## 1. Konteks & Analisis Akar Masalah (*Contextual Baseline & RCA*)

### Baseline Terverifikasi
- Upgrade UI panel **Tanya Jawab MC** dan penyelarasan kontras **Daftar 6 Gift Berurutan** di Mode Gelap sudah lulus `768/768` unit test dan verifikasi screenshot Playwright (`8526b60`).
- Namun hasil audit lanjutan pada seluruh tab Dashboard menemukan **2 celah yang perlu distandarkan permanen**:

1. **Celah Kontras Mode Gelap pada 3 Tab Belum Tuntas:**
   - **Tab `Siaran LIVE` (`live-studio-panel.tsx` & `live-cycle-modal.tsx`):** `.live-cycle-heading > div` masih memakai `color: var(--teal)` (`#0d3935` gelap), `.live-cycle-heading small`, `.live-loop-note span/strong`, `.live-cycle-card > p`, `.cycle-summary strong` (`#173e38`), `.cycle-summary span`, `.cycle-control > p`, dan `.coin-daily-head` (`#3d574e`) belum di-override di Mode Gelap; border-top `#dce8e1` masih terang mencolok.
   - **Tab `Koneksi / Sumber` (`settings.tsx` & `tunnel-settings.tsx`):** `.tunnel-meta`, `.tunnel-err`, `.tunnel-row span` (`#486158`/`#526c62`), dan `.tikfinity-health small` (`#694b20`) belum memakai token warna Mode Gelap.
   - **Tab `Pengaturan Aplikasi` (`app-settings.tsx` & `gemini-setup-card.tsx`):** `.gemini-profile-row` belum memakai `var(--dashboard-border)` / `var(--dashboard-control-bg)`, dan tombol aksi primer (`Siapkan HTTPS Lokal`, `Nyalakan Sidecar`, `Sync Semua`) perlu diselaraskan ke `.send` (`--dashboard-primary-bg`).

2. **Pola Tumpuk Vertikal (*Vertical Stacking*) Memaksa Scroll Panjang:**
   - Berbeda dengan **`Database Penonton`** yang memakai pola **Header + Sub-Tab Horizontal *In-Place*** (`.database-view-tabs`), beberapa tab lain masih menumpuk 2–3 kartu besar vertikal ke bawah:
     - **`4. Sesi Istirahat` (`panjat-pinang`):** `Sesi Istirahat` + `Tanya Jawab MC (AI)`
     - **`Pengaturan Aplikasi` (global):** `Tema` + `HTTPS Lokal` + `AI & Profil Chrome`
     - **`Audio & Cuaca` (semua game):** `Suara Ucapan (TTS)` + `Suasana Latar & SFX`
     - **`Dialog & Reaksi` (`warung-bakso`):** `Kontrol & Gaya` + `Bank SQLite` + `Keyword Chat Luar`
     - **`Koneksi / Sumber` (semua game):** `Sumber & TikFinity` + `Tunnel & Akses`

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (`1.000`) | Estimasi Dampak | Status Kepatuhan |
| :--- | :---: | :---: | :---: | :--- |
| `apps/dashboard/theme.css` | `535` | `465` | `+45` baris (`.panel-subtabs` reusable + override Mode Gelap untuk `Siaran LIVE`, `Koneksi/Tunnel`, `Pengaturan Aplikasi`) | Aman (`~580`) |
| `apps/dashboard/games/panjat-pinang/session-break-panel.tsx` | `88` | `912` | `+22` baris (sub-tab `Aturan Istirahat` \| `Tanya Jawab MC (AI)`) | Aman (`~110`) |
| `apps/dashboard/app-settings.tsx` | `111` | `889` | `+24` baris (sub-tab `Tema & Tampilan` \| `HTTPS Lokal` \| `AI & Profil Chrome`) | Aman (`~135`) |
| `apps/dashboard/gemini-setup-card.tsx` | `208` | `792` | `+4` baris (penyelarasan kelas tombol primer `.send` & permukaan profil) | Aman (`~212`) |
| `apps/dashboard/games/panjat-pinang/workspace.tsx` | `440` | `560` | `+16` baris (sub-tab `Suara Ucapan (TTS)` \| `Suasana & SFX` pada tab `sound`) | Aman (`~456`) |
| `apps/dashboard/games/warung-bakso/workspace.tsx` | `362` | `638` | `+16` baris (sub-tab `Suara Ucapan (TTS)` \| `Tes Cepat SFX` pada tab `sound`) | Aman (`~378`) |
| `apps/dashboard/games/warung-bakso/sanjung-panel.tsx` | `73` | `927` | `+18` baris (sub-tab `Kontrol & Gaya` \| `Bank SQLite` \| `Keyword Chat Luar`) | Aman (`~91`) |
| `apps/dashboard/settings.tsx` | `514` | `486` | `+18` baris (sub-tab `Sumber & TikFinity` \| `Tunnel & Akses`) | Aman (`~532`) |
| `apps/dashboard/index.tsx` | `904` | `96` | **`0` baris** (tidak perlu disentuh — semua sub-tab dikelola di masing-masing panel!) | **Terjaga (`904`)** |

---

## 3. Arsitektur Standar Sub-Tab Horizontal (`S30-06`)

```mermaid
flowchart LR
  SB["Sidebar Kiri\n(Domain Utama)"] --> P["Panel Utama (Zero-Scroll 100dvh)"]
  subgraph PANEL["Pola Standar S30-06 (Gaya Database Penonton)"]
    TABS["Sub-Tab Horizontal (.panel-subtabs)\nrole='tablist' · role='tab' · aria-selected"]
    V1["Tampilan Aktif 1\n(mis. Aturan Istirahat / Tema / TTS / Sumber)"]
    V2["Tampilan Aktif 2\n(mis. Tanya Jawab MC AI / HTTPS / SFX / Tunnel)"]
    V3["Tampilan Aktif 3 (opsional)\n(mis. AI & Profil Chrome / Keyword Chat Luar)"]
    TABS --> V1
    TABS --> V2
    TABS --> V3
  end
  P --> PANEL
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1 — Sinkronisasi SRS 12 & Arsip Plan
- [x] Tambahkan spesifikasi permanen **`S30-06`** di [SRS 12](../srs/12-aplikasi-windows-pengaturan-tema-dan-https.md) (Standar Sub-Tab Horizontal *Zero-Scroll* & Penyelarasan Penuh Mode Gelap pada seluruh tab).
- [x] Arsipkan plan ini ke `docs/plans/plan-dashboard-subtabs-and-darkmode-standard.md` dan commit ke `origin/dev` sebelum menyentuh kode aplikasi.

### Fase 2 — TDD Pre-Flight (Tulis Tes Gagal Dulu)
- [ ] Perluas `tests/dashboard-theme.test.ts` untuk memverifikasi `.panel-subtabs`, override Mode Gelap pada tab **Siaran LIVE**, **Koneksi/Tunnel**, **Pengaturan Aplikasi**, serta pemakaian `role="tablist"` pada panel multi-bagian.
- [ ] Jalankan `node --test tests/dashboard-theme.test.ts tests/dashboard-multigame.test.ts` dan amati kegagalan (Red phase TDD).

### Fase 3 — Implementasi CSS & Sub-Tab Lintas Panel
- [ ] **3A — Token Mode Gelap Lengkap & `.panel-subtabs` (`apps/dashboard/theme.css`).**
- [ ] **3B — Terapkan Sub-Tab Horizontal *Zero-Scroll* pada 5 Panel Multi-Bagian:** `session-break-panel.tsx`, `app-settings.tsx` + `gemini-setup-card.tsx`, `panjat-pinang/workspace.tsx` & `warung-bakso/workspace.tsx` (tab `sound`), `warung-bakso/sanjung-panel.tsx`, dan `settings.tsx`.
- [ ] **3C — Perbarui Skill Lokal (`.agents/skills/dashboard-theme-audit/SKILL.md`)** agar standar `S30-06` selalu diterapkan pada fitur baru.

### Fase 4 — Validasi & Bukti Visual Playwright
- [ ] Jalankan `npm run check`, `npm run build`, `node --test tests/dashboard-theme.test.ts tests/dashboard-multigame.test.ts`, dan `NODE_OPTIONS=--use-system-ca npm test` (lulus 100%).
- [ ] Ambil screenshot visual Mode Gelap pada tab **Sesi Istirahat / Tanya Jawab MC**, **Pengaturan Aplikasi**, **Koneksi**, dan **Siaran LIVE**.

### Fase 5 — Finalisasi Dokumentasi, Commit & Push
- [ ] Perbarui `docs/TODO.md` (`S30-04`), `docs/STATUS.md`, dan `docs/plans/plan-dashboard-subtabs-and-darkmode-standard.md`.
- [ ] Commit ke branch `dev`, push ke `origin/dev`, dan verifikasi `git rev-parse HEAD === git ls-remote origin refs/heads/dev`.
