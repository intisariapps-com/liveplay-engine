# Plan & Rekam Jejak: UI/UX Tab `4. Dialog & Reaksi` + Prompt AI Dinamis Per Kategori

> **Branch aktif:** `dev`
> **SRS Rujukan:** `docs/srs/07-sanjung-dialogue-viewer-history.md` (`S23`), `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md`

---

## 1. Konteks & Akar Masalah (*Contextual Baseline*)

- Sebelumnya, tombol **Salin Prompt AI** mengirim seluruh 35 kategori & 14 placeholder sekaligus, sehingga AI sering salah memakai placeholder dan mencampur kategori.
- Alur UI di Tab `4. Dialog & Reaksi` terbalik (dropdown kategori berada di bawah area tempel JSON), baris tombol ekspor/impor/kosongkan menumpuk di atas bersama teks format JSON mentah, dan `<input type="file">` standar browser tampil kurang rapi.
- Impor JSON belum memetakan `speaker` & `tone` (`Gaya koki`).

---

## 2. Metrik Berkas (< 1.000 Baris)

| Berkas | Baris Aktual | Sisa Kuota | Status |
|---|---:|---:|---|
| `apps/dashboard/components/sanjung-prompt.ts` | 227 | 773 | Aman |
| `apps/dashboard/components/sanjung-bank-io.tsx` | 308 | 692 | Aman |
| `apps/dashboard/games/warung-bakso/sanjung-panel.tsx` | 52 | 948 | Aman |
| `apps/server/dialogue-routes.ts` | 139 | 861 | Aman |
| `games/warung-bakso/dialogue-store.ts` | 163 | 837 | Aman |

---

## 3. Arsitektur Alur Baru

```mermaid
flowchart TD
  Cat["1. Pilih Kategori Dialog (mis. BAKSO_FOLLOW_REQUIRED)"] --> Meta["Tampil Info Momen & Placeholder Khusus ({name})"]
  Meta --> Prompt["2. Salin Prompt AI Dinamis (1 Kategori + Gaya Koki + 15/30/50)"]
  Prompt --> Import["Tempel JSON / Pilih File JSON Bersih -> POST /api/dialogue"]
  Import --> List["3. Daftar Kalimat (Badge Koki/Tamu + tone) + Utilitas Ekspor/Kosongkan Bank"]
```

---

## 4. Checklist Pekerjaan

### Sudah Selesai & Terverifikasi (`dev`)
- [x] Sinkronkan `docs/srs/07-sanjung-dialogue-viewer-history.md` & `docs/srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md`.
- [x] Tambahkan `CATEGORY_META` & `getCategoryMeta()` di `apps/dashboard/components/sanjung-prompt.ts` serta perbarui `buildAiDialoguePrompt()` agar dinamis per kategori terpilih + `Gaya koki`.
- [x] Teruskan `dialogueStyle` dari `sanjung-panel.tsx` ke `SanjungBankIo`.
- [x] Rombak UI/UX `sanjung-bank-io.tsx`: Pilih Kategori di atas + info momen/placeholder, pilihan jumlah `15`/`30`/`50`, input file bersih, badge `Koki`/`Tamu` + `tone`, dan bar utilitas Ekspor/Kosongkan Bank di bawah.
- [x] Petakan `speaker` & `tone` di `dialogue-store.ts` / `dialogue-routes.ts` + aksi `clear`.
- [x] Tambah unit test di `tests/dialogue-multigame-io.test.ts`; `tsc --noEmit`, `build`, dan `20/20` tes lulus.

### Pekerjaan Lanjutan (Sesi Berikutnya)
- [ ] **Cooldown Per-User `BAKSO_FOLLOW_REQUIRED` (`15–20` dtk):** tambahkan cooldown per `(source, userId)` pada penolakan follow di `games/warung-bakso/play.ts` (setelah `play.ts` dirampingkan dari `999` baris atau diekstrak ke helper `order-gate.ts`).
- [ ] **Mode `skipDefaultSeed` untuk Build Rilis Kosong:** pastikan instalasi pertama produk rilis dapat dimulai dengan 0 baris dialog dan `dialogue-routes.ts` membaca daftar kategori dari skema statis (`dialogueCategories`) saat DB kosong.
- [ ] **UAT Visual Browser:** cek tampilan Tab `4. Dialog & Reaksi` di `http://127.0.0.1:3210` setelah restart server lokal.
