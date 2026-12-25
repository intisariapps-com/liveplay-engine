# Rencana Kerja: NPC Bebas (`0–15`) & Perluasan Kata Pesanan `bakso` / `baso`

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya
- **Baseline proyek (`antigravity` @ `33a1333`)**:
  - `npcCount` saat ini dibatasi `0–3` dengan jeda `4.000 ms` per NPC dan langsung berhenti jika ada 1 pelanggan nyata.
  - Pencocokan komentar di `games/warung-bakso/play.ts` masih memakai pola ketat `/^bakso(?:\s+1)?$/i`, sehingga komentar seperti `"beli bakso"`, `"baso"`, `"baksonya"`, `"ngebakso"` masih diabaikan.
  - Seluruh **79/79** unit test, `tsc --noEmit`, `build`, dan `scripts/browser.mjs` lulus.

---

## 2. Analisis Metrik Berkas & Kepatuhan 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| `games/warung-bakso/phrases.ts` | 15 | 985 | +10 baris | Aman |
| `games/warung-bakso/npc.ts` | 45 | 955 | +5 baris | Aman |
| `games/warung-bakso/preset.ts` | 36 | 964 | +2 baris | Aman |
| `games/warung-bakso/play.ts` | 189 | 811 | +12 baris | Aman |
| `apps/dashboard/config.ts` | 43 | 957 | +1 baris | Aman |
| `apps/dashboard/settings.tsx` | 156 | 844 | +2 baris | Aman |
| `docs/SRS.md` | 127 | 873 | +3 baris | Aman |

---

## 3. Arsitektur & Diagram Alur

```mermaid
flowchart TD
  M["Komentar Penonton"] --> B{"Mengandung kata diblokir?"}
  B -- Ya --> IG["ignored ('blocked')"]
  B -- Tidak --> CL{"Persis 'bersih'?"}
  CL -- Ya --> CLEAN["Koki clean / inspect"]
  CL -- Tidak --> BO{"isBaksoOrder(msg)<br/>(bakso/baso + imbuhan, bukan angka != 1)"}
  BO -- Tidak --> IG2["ignored ('other')"]
  BO -- Ya --> ACC["accepted (antrean pelanggan nyata)"]

  N["npcSpawner (1.500 ms/NPC, max 0–15)"] --> NC{"Pelanggan nyata < 3 &&<br/>!spilled && npc < npcCount?"}
  NC -- Ya --> ADD["Tambah NPC (tanpa skor, di belakang prioritas user nyata)"]
  NC -- Tidak --> HOLD["Tahan kedatangan NPC baru"]
```

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Spesifikasi Kontrak (`docs/SRS.md`)
- [x] Catat aturan `npcCount` `0–15` (jeda `1,5 detik`, tetap isi saat pelanggan nyata `< 3`, prioritas mutlak user nyata) dan perluasan komentar `bakso`/`baso` di `docs/SRS.md`.

### Fase 2: TDD Pre-Flight (`tests/npc.test.ts` & `tests/core.test.ts`)
- [ ] Perluas `tests/npc.test.ts`:
  - [ ] `npcCount: 6` memunculkan > 3 NPC dalam 12 detik (jeda `1,5 detik` per NPC).
  - [ ] NPC tetap muncul saat ada `1` pelanggan nyata, berhenti datang saat pelanggan nyata `>= 3`, dan **pelanggan nyata didahulukan** di loket (`WAITING → ORDERING`).
  - [ ] Pelanggan nyata tidak pernah ditolak `full` karena NPC.
- [ ] Tambah tes pencocokan kata `bakso`/`baso` di `tests/npc.test.ts` (atau `tests/tables.test.ts`):
  - [ ] `"beli bakso"`, `"mau baso dong"`, `"baksonya bang"`, `"ngebakso"`, `"baksooo"`, `"pesan baso 1"` → `'accepted'`.
  - [ ] `"bakso 2"`, `"baso 3"`, `"halo bang"` → `'ignored'`.
- [ ] Jalankan `node --test tests/npc.test.ts` untuk mengamati kegagalan awal (TDD).

### Fase 3: Modifikasi Kode
- [ ] **`games/warung-bakso/phrases.ts`**:
  - [ ] Tambah helper `isBaksoOrder(message: string): boolean` menggunakan pola `/(?:bak+s+o+|bas+o+)/i` dengan penolakan angka selain `1` (`/\b(?:bak+s+o+|bas+o+)\s+(?!1\b)\d+/i`).
- [ ] **`games/warung-bakso/npc.ts`**:
  - [ ] Ubah `idleDelayMs` menjadi `1500` (1,5 detik).
  - [ ] Ubah parameter kondisi berhenti menjadi `busyWithReal: boolean` (`realCount >= 3 || anySpilled`).
- [ ] **`games/warung-bakso/play.ts`**:
  - [ ] Gunakan `isBaksoOrder(e.data.message)` pada handler `COMMENT`.
  - [ ] Pada transisi `WAITING → ORDERING`, dahulukan pelanggan nyata (`customers.find(c => c.phase === 'WAITING' && !c.npc) ?? customers.find(c => c.phase === 'WAITING')`).
- [ ] **`games/warung-bakso/preset.ts`, `apps/dashboard/config.ts`, `apps/dashboard/settings.tsx`**:
  - [ ] Perluas batas validasi & input `npcCount` dari `0–3` menjadi `0–15`.

### Fase 4: Validasi & Pengujian
- [ ] Jalankan `corepack pnpm check`, `corepack pnpm test`, `corepack pnpm build`, dan `node scripts/browser.mjs`.

### Fase 5: Dokumentasi & Final Commit
- [ ] Perbarui `docs/STATUS.md` dengan bukti pengujian, commit, dan push ke `origin/antigravity`.
