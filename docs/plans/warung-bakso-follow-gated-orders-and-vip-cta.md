# Rancangan: Follow untuk Order Bakso Berulang dan Prioritas VIP

> **Status:** Empat keputusan produk disetujui pemilik pada 31 Desember 2026 dan disahkan di [SRS order follow](../srs/warung-bakso/28-follow-gated-order-dan-prioritas.md); implementasi lokal ada di branch `codex/follow-gated-orders`, UAT LIVE belum lulus.
> **Cakupan:** Warung Bakso, order dari komentar (`bakso` dan alias yang diterima parser), prioritas antrean, profil penonton lokal, serta dialog S.A.N.J.U.N.G.

## Tujuan

- Memberi setiap penonton dua trigger order Bakso tanpa syarat follow pada setiap sesi LIVE.
- Meminta follow sebelum trigger order Bakso ketiga dan seterusnya pada sesi yang sama.
- Mendahulukan order penonton yang sudah follow dan berstatus VIP ketika beberapa order berbeda menunggu layanan.
- Menjelaskan secara ramah cara mendapatkan akses meja VIP melalui gift, tanpa membuat gift wajib untuk bermain.
- Menyimpan jejak trigger komentar lintas sesi untuk audit, sambil mengulang kuota trigger pada sesi LIVE baru.

## Alur rancangan

1. TikFinity mengirim komentar beserta identitas dan, bila tersedia, snapshot `followStatus` dari objek pengguna.
2. Mapper LivePlay menormalkan nilai status menjadi `following`, `not_following`, atau `unknown`. Status tidak disimpulkan dari banyaknya event FOLLOW lama.
3. Parser menentukan apakah komentar merupakan trigger order Bakso. Komentar lain tidak memakai kuota order Bakso.
4. Untuk setiap `(gameId, source, sessionId, userId)`, dua order Bakso pertama yang **diterima masuk antrean** tidak memerlukan follow. Mulai calon order diterima ketiga, status follower yang terverifikasi pada payload saat ini menjadi syarat. Penolakan kapasitas/cooldown/order aktif tidak memakai jatah.
5. Trigger non-follower yang melewati kuota ditolak sebagai order, menerima respons yang jujur, dan dapat memicu ajakan follow dari bank dialog jika cooldown/pacing mengizinkan.
6. Ketika beberapa order berbeda menunggu layanan, urutan prioritas ialah: VIP → follower non-VIP → penonton lain; FIFO berlaku dalam setiap kelompok. Tidak menyela pesanan yang sudah masuk fase memasak/penyerahan (`ORDERING`/`RECEIVING`).
7. Gift yang membuka VIP tetap mengikuti aturan akses pada SRS VIP. Dialog ajakan gift menerangkan manfaat meja VIP dan jalur cepatnya sebagai opsi sukarela; gift tidak menghapus syarat follow mulai order ketiga.

## Penyimpanan

- Gunakan `settings.db` lokal yang sudah ada, bukan database kedua.
- `viewer_events` tetap menjadi audit event komentar yang tersanitasi dan terdeduplikasi, dengan isolasi `(game_id, source, event_id)` serta identitas penonton.
- Kuota order Bakso **diterima** disimpan per sesi dengan kunci `(game_id, source, session_id, user_id)`; nilai kembali nol pada `sessionId` baru. Gunakan penyimpanan terpisah dari kuota aksi gratis umum agar semantik tidak bercampur.
- Profil dapat menyimpan status follow terakhir yang terverifikasi dan timestamp observasinya untuk kemudahan query. Nilai ini adalah snapshot terakhir, bukan riwayat lengkap; riwayat audit berasal dari event yang sudah disimpan.
- Jangan memakai kolom `viewer_profiles.follows` sebagai status follow: kolom itu menghitung event FOLLOW historis dan tidak menggambarkan unfollow/status saat ini.
- Pertahankan data lokal secara non-destruktif; migrasi menambah skema dan tidak menghapus preset, bank dialog, profil, atau log.

## Dialog yang direncanakan

Pisahkan tujuan dan bank agar variasi bisa diaudit serta tidak mencampur alasan respons:

1. **`BAKSO_FOLLOW_REQUIRED`:** minimal 100 kalimat unik untuk menjelaskan bahwa batas dua trigger sesi telah terpakai dan follow diperlukan agar trigger berikutnya dapat diproses. Tidak boleh mengklaim order diterima jika ditolak.
2. **`VIP_ACCESS_EXPLAIN`:** minimal 100 kalimat unik yang menjelaskan gift yang membuka akses VIP, manfaat meja/pesanan dari meja, dan bahwa bermain biasa tetap tersedia. Ajakan harus opsional, FYP-safe, tunduk pada Director/cooldown, dan anti-repeat.

Dialog disimpan di SQLite S.A.N.J.U.N.G. melalui seed aditif serta punya acceptance test jumlah 100 ID/teks unik per kategori. Jika Director menunda atau menahan TTS, status order tetap benar dan pesan tidak dianggap terdengar tanpa bukti playback.

## Perlindungan antrean dan kondisi gagal

- Event ID duplikat tidak menambah kuota atau membuat order kedua.
- Komentar yang bukan trigger Bakso tidak menambah kuota Bakso.
- Status follow `unknown`, hilang, atau tidak valid tidak dianggap follow terverifikasi untuk trigger ke-3+.
- Jika kapasitas/cooldown/order aktif menolak order, respons tidak boleh menyebut berhasil dan kuota tidak bertambah.
- VIP tidak mengusir pelanggan duduk dan tidak memotong layanan yang sedang berjalan.
- Simulator dan TikFinity tetap terisolasi oleh `source`; data LIVE tidak bercampur dengan data simulasi.

## Dampak dokumen yang perlu diselaraskan setelah rancangan disetujui

- [PRD](../PRD.md): tujuan produk dan aturan dua trigger/follow/VIP.
- [SRS tombol Bakso](../srs/warung-bakso/27-bakso.md): trigger, syarat, respons, dan kriteria penerimaan.
- [SRS gameplay/antrean](../srs/warung-bakso/01-gameplay-alur-antrean-meja.md): prioritas layanan serta FIFO.
- [SRS parser](../srs/warung-bakso/02-parser-chat-interaksi-cuaca.md): pengenalan trigger dan penghitung yang tepat.
- [SRS VIP](../srs/warung-bakso/07-vip-meja-gift-one-coin.md): hubungan VIP dengan prioritas dan akses gift.
- [SRS dialog Warung Bakso](../srs/warung-bakso/05-dialog-sanjung-drama-dan-audio-tts.md): dua kategori dan pacing.
- [SRS Database SQLite](../srs/09-database-sqlite.md) dan [SRS Profil/Bank Dialog](../srs/07-sanjung-dialogue-viewer-history.md): status follow, kuota sesi, jejak audit, ekspor, dan jumlah bank.
- [SRS Interaksi Dashboard](../srs/warung-bakso/09-interaksi-penonton-dashboard.md): perilaku tombol Bakso serta feedback yang benar.

## Bukti Verifikasi Payload TikFinity Desktop `2.0.0.0` (Anonim · 31 Desember 2026)

Pengujian lokal baca-saja ke `ws://127.0.0.1:21213/` (TikFinity Desktop `2.0.0.0`, format flat v1 tanpa `data.user` bertingkat) membuktikan bahwa event `chat` menyertakan **`followRole`** dan **`followInfo.followStatus`**:

- **Follower:** `followRole = 1`, `followInfo.followStatus = 1` *(terbukti dari 2 sampel akun follower anonim).*
- **Non-Follower:** `followRole = 0`, `followInfo.followStatus = 0` *(terbukti dari 1 sampel akun non-follower anonim).*
- **Friends (`2`):** belum teramati langsung pada uji ini; jangan jadikan bukti follow pada runtime sampai diverifikasi.
- **Hilang / nilai asing:** wajib dinormalkan sebagai `unknown` (tidak dianggap follower).

*(Catatan: `mapTikFinity()` di `packages/connectors/tikfinity/index.ts` belum membaca field ini hingga tahap implementasi dimulai. Tidak ada username, `userId`, atau isi komentar nyata yang disimpan di dokumen ini.)*

## Keputusan pemilik

**Diputuskan pemilik (31 Desember 2026):** (1) hanya order yang berhasil diterima masuk antrean mengurangi jatah; (2) VIP tetap wajib follow mulai order ketiga; (3) layanan order menunggu memakai VIP → follower non-VIP → lainnya, FIFO per kelompok tanpa menyela layanan; (4) minimal 100 kalimat unik aktif **per kategori**. Nilai friends `2` belum terbukti pada payload lokal sehingga tidak dijadikan bukti follow sampai diverifikasi. `followRole` dan `followInfo.followStatus` sudah terverifikasi untuk nilai `0` dan `1` pada TikFinity Desktop `2.0.0.0` flat v1.

## Syarat lulus kandidat implementasi

- Tes mapper membuktikan status follow dari payload diteruskan dengan benar dan nilai hilang/asing menjadi `unknown`.
- Tes A/B/A membuktikan kuota dua trigger per penonton per sesi, deduplikasi event, reset pada sesi baru, dan tidak bercampurnya sumber simulator/TikFinity.
- Tes antrean membuktikan peringkat VIP/follower yang disetujui dan FIFO, tanpa memotong layanan aktif.
- Database lama dimigrasikan secara aditif; riwayat komentar dan ekspor tetap dapat dibaca.
- Kedua kategori dialog memenuhi minimum unik, FYP-safe, anti-repeat, dan pacing yang ditetapkan.
- Tes parser, game, viewer store, dashboard, full check/build/test, packaging, dan audit interaksi lulus; UAT TikFinity/LIVE dilaporkan terpisah dari simulator.
