# Rencana Kerja: Integrasi End LIVE Resmi TikTok LIVE Studio (Stream Deck Socket.IO) & Verifikasi Offline

> [!IMPORTANT]
> **Status**: Menunggu persetujuan pemilik sebelum mulai menulis kode & menjalankan uji.  
> **Protokol Keselamatan Siaran**: Selama implementasi & pengujian otomatis (`npm test`), seluruh koneksi WebSocket & OS `taskkill` **100% di-mock**. Pengujian End LIVE nyata ke TikTok LIVE Studio **HANYA** dijalankan setelah Anda memvalidasi bahwa sesi live uji coba sementara sudah menyala dan memberi aba-aba.

---

## 1. Konteks & Root Cause Analysis (RCA)

- **Kondisi Saat Ini** ([apps/server/live-studio.ts](file:///d:/liveplay-engine/apps/server/live-studio.ts), `84` baris):
  - Fitur **Tutup LIVE Studio** & **Auto-Kill setelah sesi berakhir** saat ini langsung memanggil `taskkill.exe /IM "TikTok LIVE Studio.exe" /T /F`.
  - **Masalah #1 (Room Menggantung)**: `taskkill /F` membunuh proses secara paksa tanpa mengirim sinyal **End LIVE** ke server TikTok, sehingga siaran tetap menggantung (*reconnecting/paused*) di sisi penonton sampai *timeout*.
  - **Masalah #2 (Ketergantungan Hak Admin)**: Jika TikTok LIVE Studio berjalan *elevated*, `taskkill` dari sesi non-Admin gagal (*Access is denied*).
- **Solusi Resmi Tanpa Dependensi Berat**:
  - Memanfaatkan kanal lokal **Stream Deck** bawaan TikTok LIVE Studio di `ws://127.0.0.1:<port>/socket.io/?EIO=4&transport=websocket` (subprotokol `streamdeck_ttls_v1`).
  - Memakai **Node 24 native `WebSocket`** (framing Engine.IO/Socket.IO v4 ringan ~160 baris, **0 dependensi eksternal baru** sehingga paket rilis tetap ramping).
  - Bekerja pada loopback lokal (tidak wajib Administrator untuk memicu **End LIVE**!), selalu memverifikasi `stream_status` (`0` = offline, `1` = paused, `2` = live) sebelum dan sesudah mengirim `com.tiktok.livestudio.livestartend` agar **tidak pernah salah menyalakan live**, lalu menutup proses aplikasi secara bersih setelah status terverifikasi `0` (offline).

---

## 2. Analisis Metrik Berkas & Kepatuhan Batas 1.000 Baris

| Berkas Target | Baris Saat Ini | Sisa Kuota (< 1.000) | Estimasi Dampak | Status |
|---|---:|---:|---:|---|
| `apps/server/live-studio-streamdeck.ts` *(BARU — protokol Socket.IO v4 + deteksi port + anti-toggle)* | `0` | `1.000` | `+195` (`~195`) | ✅ Ramping & modular |
| `apps/server/live-studio.ts` | `84` | `916` | `+75 / -15` (`~144`) | ✅ Aman |
| `apps/server/index.ts` *(tambah endpoint read-only `POST /api/live-studio/status` loopback)* | `544` | `456` | `+15` (`~559`) | ✅ Aman |
| `packaging/stage.ts` *(daftarkan `apps/server/live-studio-streamdeck.ts`)* | `29` | `971` | `+1` (`~30`) | ✅ Aman |
| `scripts/live-studio-ctl.mjs` *(BARU — CLI cepat cek status read-only & uji End LIVE)* | `0` | `1.000` | `+55` (`~55`) | ✅ Aman |
| `package.json` *(tambah `live-studio:status` & `live-studio:stop`)* | `45` | `955` | `+2` (`~47`) | ✅ Aman |
| `tests/live-studio-streamdeck.test.ts` *(BARU — TDD mock WS/port/anti-toggle/2-tahap)* | `0` | `1.000` | `+165` (`~165`) | ✅ Aman |

---

## 3. Arsitektur & Diagram Alur Penghentian Siaran 2-Tahap

```mermaid
flowchart TD
    START["Pemicu: Auto-Kill Sesi Tutup / Tombol Dasbor / CLI live-studio:stop"]
    DISCOVER["1. Deteksi Port Aktif TikTok LIVE Studio<br/>Get-NetTCPConnection (PID TikTok LIVE Studio*)<br/>+ Fallback Ports: 28189, 39728, 34246, 42205, 38534, 40825, 40622"]
    CONNECT["2. Hubungkan WebSocket Lokal (Node 24 Native)<br/>ws://127.0.0.1:&lt;port&gt;/socket.io/?EIO=4&amp;transport=websocket<br/>Subprotocol: streamdeck_ttls_v1"]
    CHECK{"3. Baca stream_status<br/>via stream_deck/sync_settings"}
    ALREADY_OFF["stream_status === 0 (Offline)<br/>JANGAN kirim livestartend! (Anti-Toggle)"]
    EMIT_END["stream_status === 1 atau 2 (Paused / Live)<br/>Kirim com.tiktok.livestudio.livestartend<br/>MAKSIMAL 1 KALI (actionSent = true)"]
    POLL{"4. Poll sync_settings tiap 2 dtk<br/>(maks 12 dtk) -> stream_status === 0?"}
    GRACE_CLOSE["5A. Verified Offline!<br/>Tutup aplikasi sopan: taskkill /IM TikTok LIVE Studio.exe<br/>(fallback /T /F hanya jika masih hidup setelah 2.5 dtk)"]
    FALLBACK["5B. Kanal Stream Deck tidak tersedia / timeout<br/>Laporkan alasan jelas + fallback aman taskkill /T /F<br/>(dengan peringatan status di Dasbor & terminal)"]
    DONE["Selesai: Kembalikan LiveStudioStopResult<br/>{ok, status, method, streamStatus, detail}"]

    START --> DISCOVER --> CONNECT
    CONNECT -->|Terhubung| CHECK
    CONNECT -->|Tidak tersedia| FALLBACK
    CHECK -->|0 = Offline| ALREADY_OFF --> GRACE_CLOSE
    CHECK -->|1 = Paused / 2 = Live| EMIT_END --> POLL
    POLL -->|Ya, 0 = Offline| GRACE_CLOSE --> DONE
    POLL -->|Timeout 12 dtk| FALLBACK --> DONE
```

### Guard Keamanan Mutlak
1. **Anti-Salah-Mulai-LIVE (*Strict Anti-Toggle*)**: `com.tiktok.livestudio.livestartend` bersifat *toggle*. Kode **wajib** membaca `stream_status` terlebih dahulu; jika `0` (*offline*), aksi **dibatalkan** agar tidak pernah secara tidak sengaja menyalakan siaran LIVE.
2. **Idempotensi 1× Kirim**: Flag `actionSent` menjamin aksi `livestartend` hanya dikirim **maksimal 1 kali** per permintaan `stop()`.
3. **Read-Only Status Check**: `checkStatus()` / `npm run live-studio:status` hanya mengirim `join_room` & `sync_settings`, **tidak pernah** mengirim `action_emit`, sehingga 100% aman dipanggil kapan saja (termasuk saat LIVE sedang berjalan!).
4. **Isolasi Keamanan Server**: Endpoint baru `POST /api/live-studio/status` mewajibkan loopback (`!x-forwarded-proto` — menolak tunnel HTTPS `403`) dan `Bearer <token>`.

---

## 4. Daftar Rencana Kerja (TODO / Checklist Bertingkat)

### Fase 1 — Pembaruan Spesifikasi (Auto-SRS)
- [ ] Perbarui `docs/SRS.md` (`S19.5` / bagian Kontrol Tutup TikTok LIVE Studio) untuk mendokumentasikan alur 2-tahap *Stream Deck Socket.IO End LIVE → Verifikasi Offline → Tutup Aplikasi* dan endpoint read-only `POST /api/live-studio/status`.
- [ ] Commit & push pembaruan SRS ke branch aktif (`feat/live-eval-chat-tts-admin`).

### Fase 2 — TDD Pre-Flight (Red Phase — 100% Mock, Tanpa Menyentuh OS/LIVE Nyata)
- [ ] Buat `tests/live-studio-streamdeck.test.ts` menguji:
  - [ ] Framing Engine.IO v4 / Socket.IO v4 (`0`, `40`, `2`/`3` ping-pong, `42["stream_deck/sync_settings", ...]`, `42["stream_deck/action_emit", ...]`).
  - [ ] Deteksi port dinamis dari output `Get-NetTCPConnection` + deduplikasi dengan fallback ports.
  - [ ] `checkStatus()` read-only: mengembalikan `streamStatus: 2 ('live')` tanpa pernah mengirim `action_emit`.
  - [ ] `endLive()` saat `stream_status === 0` (offline): **0 kali** mengirim `livestartend` (anti-toggle!).
  - [ ] `endLive()` saat `stream_status === 2` (live): mengirim `livestartend` **tepat 1 kali**, melakukan poll `sync_settings`, dan selesai sukses saat status berubah ke `0`.
  - [ ] Integrasi `createLiveStudioController`: alur 2-tahap (End LIVE sukses → `taskkill` sopan tanpa `/F` → selesai; atau fallback jika Stream Deck tidak tersedia) sambil menjaga kompatibilitas 100% dengan `tests/live-studio-coins.test.ts`.
- [ ] Jalankan `node --test tests/live-studio-streamdeck.test.ts` dan amati Red Phase.

### Fase 3 — Implementasi Modul Stream Deck, Controller, Endpoint & CLI
- [ ] Buat `apps/server/live-studio-streamdeck.ts` (framing Engine.IO/Socket.IO v4 + `discoverStreamDeckPorts` + `createStreamDeckClient` menggunakan Node 24 native `WebSocket`).
- [ ] Perbarui `apps/server/live-studio.ts` mengintegrasikan `streamDeck` (metode `status()` read-only + `stop()` 2-tahap End LIVE → Verified Offline → Tutup Aplikasi sopan → fallback `/T /F`).
- [ ] Tambahkan `POST /api/live-studio/status` di `apps/server/index.ts` (loopback only + `Bearer <token>`).
- [ ] Daftarkan `apps/server/live-studio-streamdeck.ts` di `packaging/stage.ts` agar ikut terbawa di setiap folder rilis.
- [ ] Buat `scripts/live-studio-ctl.mjs` dan tambahkan skrip `"live-studio:status"` serta `"live-studio:stop"` di `package.json`.

### Fase 4 — Validasi Otomatis & Uji Coba Nyata Terkendali Bersama Pemilik
- [ ] Jalankan `npm run check`, `npm run build`, `npm test` (seluruh unit test termasuk `live-studio-streamdeck.test.ts` & `packaging.test.ts` lulus 100%).
- [ ] **Langkah UAT 1 (Cek Ketersediaan Read-Only)**: Jalankan `npm run live-studio:status` untuk memeriksa apakah port lokal Stream Deck TikTok LIVE Studio aktif di PC ini dan membaca status saat ini (`offline`/`paused`/`live`) **tanpa mematikan siaran**.
- [ ] **Langkah UAT 2 (Uji End LIVE Nyata — Menunggu Konfirmasi Pemilik)**: Setelah Anda mengonfirmasi sesi live uji coba sementara sudah menyala (`stream_status === 2`), jalankan `npm run live-studio:stop` untuk memverifikasi End LIVE resmi → `stream_status === 0` (offline di server TikTok) → penutupan aplikasi bersih.

### Fase 5 — Commit, Push & Serah Terima
- [ ] Perbarui `docs/STATUS.md` dengan bukti tes otomatis + hasil UAT nyata.
- [ ] Commit & push ke branch `feat/live-eval-chat-tts-admin` dan verifikasi SHA (`HEAD === origin/...`), lalu siap di-merge *fast-forward* ke `main` + `/build-release-folder`.
