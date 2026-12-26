# Plan Detail: Evaluasi Komentar Penonton Anonim (`chat-eval`)

## 1. Konteks & Rekam Jejak Pekerjaan Sebelumnya
- **Baseline Terkini**: Branch `antigravity` di `5845d2a` (`npm run check`, `npm test` **173/173**, dan `npm run build` lulus).
- **Latar Belakang Masalah**:
  - Pada sesi LIVE TikTok nyata (`mode: 'tikfinity'`), banyak komentar masuk dengan kategori `[TikFinity] Chat | Bukan perintah bakso` (`outcome = 'other'`), namun saat ini server langsung membuang isi teks komentar setelah `game.dispatch()` demi menjaga privasi.
  - Akibatnya, pengembang tidak mengetahui variasi kata/menu/permintaan apa saja yang paling sering diketik penonton nyata (misalnya typo *"baso"*, permintaan menu baru seperti *"bakso urat"*, *"es teh"*, atau interaksi sapaan).
- **Prinsip Keamanan & Privasi Wajib (`AGENTS.md`)**:
  - **Tanpa Identitas Penonton**: Dilarang keras mencatat `user.id`, `username`, atau data pribadi penonton ke file maupun respons ringkasan. Mention `@nama` di dalam teks disamarkan menjadi `@penonton`.
  - **Lokal Only (Git-Ignored)**: Berkas log evaluasi disimpan di `logs/` dan **wajib** ditambahkan ke `.gitignore` (sejajar dengan `recordings/`).
  - **Blokir Tunnel Publik**: Endpoint rekap evaluasi hanya boleh diakses dari loopback dengan `Bearer <token>`, dan ditolak (`403`) dari Cloudflare Tunnel.

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Kuota Sisa (<1.000) | Estimasi Dampak | Status Kepatuhan |
|---|---:|---:|---:|---|
| [apps/server/chat-eval.ts](file:///d:/liveplay-engine/apps/server/chat-eval.ts) *(Baru)* | 0 | 1.000 | +95 baris (~95) | Aman (Modular) |
| [apps/server/index.ts](file:///d:/liveplay-engine/apps/server/index.ts) | 357 | 643 | +25 baris (~382) | Aman |
| [apps/server/cli-args.ts](file:///d:/liveplay-engine/apps/server/cli-args.ts) | 158 | 842 | +8 baris (~166) | Aman |
| [apps/server/cli.ts](file:///d:/liveplay-engine/apps/server/cli.ts) | 144 | 856 | +18 baris (~162) | Aman |
| [.gitignore](file:///d:/liveplay-engine/.gitignore) | 5 | 995 | +1 baris (~6) | Aman |
| [tests/chat-eval.test.ts](file:///d:/liveplay-engine/tests/chat-eval.test.ts) *(Baru)* | 0 | 1.000 | +75 baris (~75) | Aman |
| [tests/server.test.ts](file:///d:/liveplay-engine/tests/server.test.ts) | 491 | 509 | +30 baris (~521) | Aman |

---

## 3. Arsitektur & Alur Data

```mermaid
flowchart LR
  EV["Event COMMENT (TikFinity / Simulator)"] --> DISP["game.dispatch() -> outcome"]
  DISP --> SAN["Sanitasi Anonim (hapus username/userId, mask @mention)"]
  SAN --> AGG["Agregasi Top Kata/Frasa di Memori (other & accepted)"]
  SAN -->|opt-in --eval-chat / logs/| JSONL["logs/chat-eval-<gameId>.jsonl (Git-ignored)"]
  AGG --> CLI_CMD["Perintah Terminal: eval"]
  AGG --> API["POST /api/eval-chat (Loopback + Bearer Token)"]
```

### Rincian Desain:
1. **Sanitasi Anonim (`sanitizeCommentText`)**:
   - Hanya menerima `(text: string, outcome: string, mode: 'simulator' | 'tikfinity')`.
   - Tidak pernah menerima objek `user` (`id` / `username`).
   - Memangkas spasi berlebih, memotong panjang maksimal 200 karakter, dan mengganti `@[a-zA-Z0-9_.]+` menjadi `@penonton`.
2. **Penyimpanan & Agregasi (`createChatEvaluator`)**:
   - **Agregat Memori**: Menghitung frekuensi kata kunci & frasa pendek pada komentar `other` (*Bukan perintah bakso*) dan `accepted` (*Pesanan diterima*) untuk menghasilkan Top 15 kata/frasa populer beserta total sampel per kategori.
   - **Log JSONL Lokal (`logs/chat-eval-<gameId>.jsonl`)**: Aktif saat flag CLI `--eval-chat` / `evalChat` diberikan (atau env `LIVEPLAY_EVAL_CHAT=1`), dan dapat dinyalakan/dimatikan lewat perintah terminal `eval on` / `eval off`. Setiap baris hanya berisi `{"ts":"...","gameId":"...","mode":"...","outcome":"...","text":"..."}`.
   - **Batas Aman Disk**: Rotasi/batas ukuran berkas maksimal (mis. 5 MB per berkas) agar sesi LIVE panjang tidak memenuhi disk.
3. **Cara Membaca Hasil Evaluasi**:
   - **Di Terminal**: ketik `eval` lalu Enter untuk mencetak Top kata/frasa `Bukan perintah bakso` dan jumlah sampel tercatat.
   - **Via API Lokal**: `POST /api/eval-chat` (terproteksi token Bearer & ditolak di tunnel HTTPS) mengembalikan JSON ringkasan kata populer + lokasi berkas log lokal.

---

## 4. TODO / Checklist Detail Bertingkat

### Fase 1: Dokumentasi & Kontrak (SRS)
- [ ] Perbarui `docs/SRS.md` untuk mendokumentasikan modul evaluasi komentar anonim (`chat-eval`), skema JSONL tanpa identitas penonton, flag `--eval-chat`, perintah terminal `eval`, serta endpoint lokal `POST /api/eval-chat`.
- [ ] Commit pembaruan `docs/SRS.md` (`docs(srs): ...`) sebelum menyentuh kode aplikasi.

### Fase 2: TDD Pre-Flight (Tes Gagal Lebih Dulu)
- [ ] Buat `tests/chat-eval.test.ts`:
  - Verifikasi `sanitizeCommentText` menyamarkan `@username` dan tidak pernah menyimpan `userId`/`username`.
  - Verifikasi agregator menghitung Top kata kunci `other` (*Bukan perintah bakso*) & `accepted` dengan benar.
  - Verifikasi penulisan JSONL lokal di direktori sementara berjalan saat aktif dan tidak menulis saat nonaktif.
- [ ] Tambahkan test di `tests/server.test.ts` untuk `POST /api/eval-chat` (butuh token Bearer, ditolak `403` saat `x-forwarded-proto: https`).
- [ ] Jalankan tes target dan amati kegagalan TDD.

### Fase 3: Implementasi Kode
- [ ] Tambahkan `logs/` ke `.gitignore`.
- [ ] Buat `apps/server/chat-eval.ts` (`sanitizeCommentText`, `createChatEvaluator`).
- [ ] Integrasikan ke `apps/server/index.ts` (panggil `chatEval.record(...)` saat `COMMENT`, tambahkan `POST /api/eval-chat`).
- [ ] Perbarui `apps/server/cli-args.ts`, `apps/server/cli.ts`, dan `apps/server/terminal.ts` (flag `--eval-chat` / `evalChat` dan perintah terminal `eval`).

### Fase 4: Validasi & Pengujian
- [ ] Jalankan `npm run check`, `npm test`, dan `npm run build` hingga seluruhnya lulus 100%.

### Fase 5: Finalisasi & Dokumentasi
- [ ] Perbarui `docs/STATUS.md` dan `AGENTS.md` (flag `--eval-chat` dan perintah `eval`, serta larangan commit folder `logs/`).
- [ ] Review `git diff`, commit ke branch `antigravity`, push ke `origin/antigravity`, dan verifikasi hash `HEAD` dengan `git ls-remote origin antigravity`.
