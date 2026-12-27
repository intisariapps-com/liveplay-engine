# Rencana Kerja Detail — URL Dasbor Tetap (`http://127.0.0.1:3210/dashboard`) & Sinkronisasi Token Otomatis

> [!IMPORTANT]
> Dokumen ini merupakan hasil analisis kode aktual pada branch `antigravity` (sinkron dengan `main` `8c5f198`). Eksekusi perubahan kode baru akan dimulai **setelah Anda menyetujui rencana ini**.

---

## 1. Konteks, Rekam Jejak & Analisis Akar Masalah (RCA)

### 1.1 Rekam Jejak (*Contextual Baseline*)
Branch `main` dan `antigravity` saat ini sinkron di **`8c5f198`** (`271/271` tes lulus, Warung Bakso Nusantara V4.1 + Panjat Pinang 3D V3 + Global Switcher + perintah `buka`/`open` di terminal). Namun, alur membuka dasbor operator masih merepotkan setiap kali server di-restart.

### 1.2 Akar Masalah (RCA) di Kode Aktual
1. **Token selalu diacak baru di RAM setiap restart** (`apps/server/cli.ts:20`):
   - `const token = randomBytes(30).toString('base64url')` tidak pernah disimpan ke disk lokal. Setiap kali `npm start` dihentikan lalu dijalankan lagi, URL lama yang sudah terbuka di Chrome / Chrome App / Bookmark langsung ditolak dengan `401 Unauthorized` (*"Tautan operator kedaluwarsa"*).
2. **Token klien hanya tersimpan di `sessionStorage` & tidak pernah sinkron ulang** (`apps/dashboard/access.ts`, `apps/dashboard/settings.tsx`):
   - Jika tab ditutup lalu dibuka lagi ke `http://127.0.0.1:3210/dashboard`, `sessionStorage` kosong → dasbor terkunci.
   - Jika tab lama tetap terbuka saat backend restart dengan token baru, `useOperator` menerima `401`, langsung memanggil `clearInterval(timer)`, dan memaksa operator mengetik `link` lalu copy-paste URL baru secara manual.

### 1.3 Pertanyaan Kunci: Apakah Aman Jika URL Tetap `http://127.0.0.1:3210/dashboard`?
**Ya — 100% aman** apabila menerapkan **Arsitektur Hybrid 2-Lapis** berikut (tanpa mematikan `Bearer` auth maupun melemahkan proteksi Cloudflare Tunnel):

1. **Lapis 1 — *Persistent Local Token* (`%LOCALAPPDATA%\.liveplay\operator.token`):**
   - Token 240-bit dibuat **sekali saja** dan disimpan di direktori profil pengguna lokal (`%LOCALAPPDATA%\.liveplay\operator.token`, izin file `0o600`, **di luar repositori Git** sehingga mustahil ter-commit).
   - Setiap kali server restart, backend memuat token yang sama. Token hanya berubah jika operator secara sadar menjalankan perintah terminal **`rotasi-token`** atau flag CLI **`--rotate-token`**.
2. **Lapis 2 — *Auto-Sync Same-Origin Loopback* (`POST /api/auth/sync`) + *Tab Recovery*:**
   - Saat server berjalan melalui CLI lokal (`autoLocalAuth: true`, dapat dimatikan via `--strict-token`), endpoint `POST /api/auth/sync` mengembalikan token aktif **HANYA jika seluruh 5 syarat keamanan terpenuhi serentak**:
     1. `autoLocalAuth === true` (diaktifkan di CLI; bawaan `false` pada `buildServer()` agar seluruh uji keamanan lama & `scripts/browser.mjs` tetap 100% ketat).
     2. `host` murni loopback (`127.0.0.1:<port>` atau `localhost:<port>`).
     3. **Bukan melalui Tunnel** (`req.headers['x-forwarded-proto']` tidak ada — semua akses Cloudflare Tunnel tetap langsung ditolak `403 Forbidden`).
     4. `Origin` persis sama (`http://` + `host`).
     5. Header browser **`Sec-Fetch-Site: same-origin`** (merupakan *Forbidden Header Name* di spesifikasi Fetch browser modern — tidak bisa dipalsukan oleh situs web eksternal/CSRF!).
   - **Perilaku di Dasbor (`apps/dashboard/`):**
     - Token disimpan di `localStorage` + `sessionStorage` per origin (`127.0.0.1:3210`).
     - Jika user membuka bookmark polos **`http://127.0.0.1:3210/dashboard`** (tanpa `#token=...`), ATAU tab lama menerima `401` setelah server restart/rotasi token, dasbor otomatis memanggil `POST /api/auth/sync` → memperbarui token di memori & storage → **langsung tersambung kembali otomatis tanpa copy-paste URL dan tanpa menutup tab lama!**
     - URL di terminal & perintah `buka`/`open` kini cukup membuka **`http://127.0.0.1:3210/dashboard`** (bersih, tetap, bisa di-bookmark / di-pin di taskbar!). Mode `#token=...` tetap bekerja penuh untuk mode `--strict-token`.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

Semua berkas target berada jauh di bawah batas mutlak **1.000 baris**. Logika baca/tulis/rotasi token persisten dipisahkan ke modul baru `apps/server/operator-token.ts` agar `cli.ts` tetap ramping.

| Berkas Target | Baris Saat Ini | Sisa Kuota (<1.000) | Estimasi Dampak | Proyeksi Akhir | Status Kepatuhan |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `apps/server/operator-token.ts` *(BARU)* | 0 | 1.000 | +48 | ~48 | ✅ Aman (Modular) |
| `apps/server/cli-args.ts` | 176 | 824 | +14 / -2 | ~188 | ✅ Aman |
| `apps/server/cli.ts` | 167 | 833 | +24 / -8 | ~183 | ✅ Aman |
| `apps/server/terminal.ts` | 34 | 966 | +10 / -4 | ~40 | ✅ Aman |
| `apps/server/index.ts` | 485 | 515 | +28 / -4 | ~509 | ✅ Aman |
| `apps/dashboard/access.ts` | 24 | 976 | +34 / -6 | ~52 | ✅ Aman |
| `apps/dashboard/settings.tsx` | 338 | 662 | +22 / -6 | ~354 | ✅ Aman |
| `apps/dashboard/index.tsx` | 637 | 363 | +18 / -6 | ~649 | ✅ Aman |
| `packaging/stage.ts` | 29 | 971 | +1 / -0 | ~30 | ✅ Aman |

---

## 3. Arsitektur & Diagram Alur URL Tetap + Auto-Sync Token

```mermaid
flowchart TD
    START["npm start / npm run start:tunnel"] --> LOAD{"Ada ~/.liveplay/operator.token?<br/>(dan bukan --rotate-token)"}
    LOAD -->|"Ya"| REUSE["Pakai ulang token 240-bit persisten"]
    LOAD -->|"Tidak / Rotasi"| GEN["Buat randomBytes(30) baru<br/>& simpan mode 0o600 di ~/.liveplay/"]
    REUSE --> SRV["Server 127.0.0.1:3210<br/>autoLocalAuth = !strictToken"]
    GEN --> SRV

    BOOKMARK["Browser / Chrome App buka URL TETAP:<br/>http://127.0.0.1:3210/dashboard<br/>(atau Tab Lama terbuka saat restart/rotasi)"] --> POLL["useOperator -> POST /api/operator<br/>(Bearer token di storage)"]

    POLL -->|"200 OK"| READY["✅ Dasbor Langsung Aktif"]
    POLL -->|"Token kosong / 401 Expired"| SYNC["Auto-Sync: POST /api/auth/sync"]

    SYNC --> GUARD{"5 Guard Keamanan Server:<br/>1. autoLocalAuth === true<br/>2. Host 127.0.0.1/localhost<br/>3. Bukan Tunnel (!x-forwarded-proto)<br/>4. Origin === http://host<br/>5. Sec-Fetch-Site === same-origin"}
    GUARD -->|"GAGAL (Tunnel / CSRF / --strict-token)"| DENY["❌ 403 / 401 -> Tampil Panel Terkunci<br/>(ketik link di terminal)"]
    GUARD -->|"LULUS SEMUA"| ISSUE["Kirim {token} terbaru -> Simpan ke localStorage<br/>& retry otomatis POST /api/operator"]
    ISSUE --> READY
```

---

## 4. Rencana Pengerjaan Bertahap & Checklist Detail (5 Fase)

### Fase 1 — Pembaruan SRS (Auto-SRS + Auto-Commit)
- [ ] Perbarui `docs/SRS.md` menambahkan spesifikasi **URL Dasbor Tetap, Persistent Local Token (`~/.liveplay/operator.token`), Auto-Sync Loopback (`POST /api/auth/sync`), perintah terminal `rotasi-token`, serta flag `--strict-token` & `--rotate-token`**.
- [ ] Commit & push otomatis perubahan `docs/SRS.md` (`docs(srs): perbarui spesifikasi url dasbor tetap dan sinkronisasi token otomatis`) di branch `antigravity` sebelum mengubah kode aplikasi.

### Fase 2 — TDD Pre-Flight (Test-First untuk Persistent Token, Guard Keamanan & Auto-Sync)
- [ ] Tulis unit test baru di `tests/operator-token.test.ts` (sebelum implementasi):
  - [ ] Verifikasi `loadOrCreateOperatorToken(dir)` membuat token 240-bit pada pemanggilan pertama dan mengembalikan **token identik** pada pemanggilan berikutnya (simulasi server restart).
  - [ ] Verifikasi `loadOrCreateOperatorToken(dir, {rotate: true})` mengganti token dengan nilai baru yang berbeda dan menyimpannya ke disk.
  - [ ] Verifikasi `POST /api/auth/sync`:
    - [ ] Saat `autoLocalAuth: false` (bawaan `buildServer`): menolak dengan `403` (memastikan 100% perilaku lama & `scripts/browser.mjs` tetap ketat).
    - [ ] Saat `autoLocalAuth: true` dengan `Host: 127.0.0.1:<port>`, `Origin: http://127.0.0.1:<port>`, `Sec-Fetch-Site: same-origin` tanpa `x-forwarded-proto`: mengembalikan `200 {token}`.
    - [ ] Menolak `403` bila ada header `x-forwarded-proto: https` (simulasi Cloudflare Tunnel).
    - [ ] Menolak `403` bila `Sec-Fetch-Site` adalah `cross-site` atau hilang, atau `Origin` berasal dari domain asing.
  - [ ] Verifikasi rotasi token live (`rotateToken()`): token lama langsung `401`, lalu `POST /api/auth/sync` mengembalikan token baru yang langsung diterima `200` pada `/api/operator`.
- [ ] Perluas `tests/dashboard-access.test.ts` untuk memverifikasi penyimpanan `localStorage` + `sessionStorage` dan helper `syncOperatorToken()`.
- [ ] Perluas `tests/cli-args.test.ts` untuk flag `--strict-token` dan `--rotate-token`.

### Fase 3 — Implementasi Backend & CLI (`operator-token.ts`, `index.ts`, `cli.ts`, `terminal.ts`)
- [ ] Buat `apps/server/operator-token.ts` (`loadOrCreateOperatorToken`, validasi format base64url, simpan aman di direktori data lokal user, daftarkan di `packaging/stage.ts`).
- [ ] Perbarui `apps/server/index.ts`:
  - [ ] Tambah opsi `autoLocalAuth?: boolean` (bawaan `false`) dan method dekorator `rotateToken(nextToken: string)` agar token aktif bisa diperbarui live tanpa restart server.
  - [ ] Tambah endpoint `POST /api/auth/sync` dengan 5 guard keamanan ketat (`autoLocalAuth`, loopback `host`, `!x-forwarded-proto`, same `Origin`, `sec-fetch-site === 'same-origin'`).
- [ ] Perbarui `apps/server/cli-args.ts`, `apps/server/cli.ts`, dan `apps/server/terminal.ts`:
  - [ ] Dukung flag `--strict-token` (mematikan `autoLocalAuth` bila diinginkan) dan `--rotate-token` (acak ulang token saat startup).
  - [ ] Gunakan `loadOrCreateOperatorToken(dir, {rotate: cli.rotateToken})` dan aktifkan `autoLocalAuth: !cli.strictToken`.
  - [ ] URL dasbor yang dibuka oleh `open` / `buka` & ditampilkan di terminal pada mode bawaan menjadi URL tetap bersih **`http://127.0.0.1:3210/dashboard`** (sedangkan perintah `link` tetap menyediakan URL lengkap bertoken bila dibutuhkan di mode `--strict-token`).
  - [ ] Tambahkan perintah terminal **`rotasi-token`** untuk mengganti token secara live (tab dasbor lokal akan otomatis tersinkron tanpa perlu reload manual!).

### Fase 4 — Implementasi Frontend Dashboard Auto-Sync (`access.ts`, `settings.tsx`, `index.tsx`)
- [ ] Perbarui `apps/dashboard/access.ts`:
  - [ ] Simpan & pulihkan token dari `localStorage` + `sessionStorage` (tetap kompatibel dengan `#token=...` dan `tests/dashboard-access.test.ts`).
  - [ ] Tambah helper `saveOperatorToken()` dan `syncOperatorToken()` (`POST /api/auth/sync`).
- [ ] Perbarui `apps/dashboard/settings.tsx` & `apps/dashboard/index.tsx`:
  - [ ] Saat `token` kosong (buka bookmark polos `/dashboard`) atau saat menerima `401` (server restart dengan token baru / rotasi token), otomatis panggil `syncOperatorToken()` sekali; bila sukses, simpan token baru dan lanjutkan polling `operator` tanpa mengunci tab!
  - [ ] Saat server sempat mati (`issue === 'network'`) lalu hidup lagi dengan token baru, `useOperator` otomatis menyinkronkan ulang token dan menyambung kembali tanpa aksi manual operator.
  - [ ] Jika `syncOperatorToken()` ditolak (`--strict-token`), tetap tampilkan `AccessPanel` terkunci seperti sebelumnya.

### Fase 5 — Validasi Penuh, E2E Playwright & Final Commit
- [ ] Jalankan `npm run check`, `npm run build`, `npm test` (pastikan seluruh 271+ tes lama & baru lulus 100%), `npm run e2e` (`scripts/browser.mjs` — verifikasi mode strict tetap lulus), dan `node scripts/check-ui-symmetry.mjs`.
- [ ] Jalankan uji Playwright nyata mensimulasikan skenario user:
  1. Buka URL polos **`http://127.0.0.1:<port>/dashboard`** (tanpa `#token`) → otomatis terbuka & bisa klik `Mulai` / `Kirim`!
  2. Matikan server lalu jalankan server baru di port yang sama dengan **token berbeda** sementara **tab browser lama tetap dibiarkan terbuka** → verifikasi tab lama otomatis auto-sync token baru & kembali aktif tanpa reload manual!
- [ ] Audit batas `< 1.000` baris (`0` pelanggaran), perbarui `docs/STATUS.md`, commit & push ke `origin/antigravity`, dan verifikasi `HEAD === origin/antigravity`.
