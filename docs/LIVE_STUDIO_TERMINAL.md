# Menyalakan TikTok LIVE Studio dari terminal

Panduan ini memakai kontrol lokal Stream Deck yang sudah berjalan di TikTok LIVE Studio. Perintah `start` tidak membuka/menutup aplikasi, tidak mengirim stream key, dan tidak memakai cookie TikTok. Perintah hanya mengirim aksi start/stop setelah membaca status Studio, lalu memverifikasi status hasilnya.

## Yang perlu siap sebelum start

1. Gunakan Windows dengan Node.js dan dependensi LivePlay sudah tersedia. Buka TikTok LIVE Studio dan login seperti biasa.
2. Siapkan adegan LIVE Studio yang benar. Untuk sumber game, gunakan **Browser Source** dengan URL game LivePlay berakhiran `/game` (bukan URL dashboard pribadi). Atur sumber ke kanvas portrait yang diinginkan dan pastikan adegan/sumber itu aktif. Jangan mengirim LIVE sebelum pratinjau Studio menampilkan game yang benar.
3. Pastikan audio, mikrofon, judul/kategori, dan pengaturan siaran Studio sudah ditinjau. CLI tidak memeriksa isi visual/audio atau kebijakan akun.
4. Jangan menaruh URL dashboard yang memuat `#token=` di Browser Source, chat, log publik, atau repo. URL tunnel `/game` adalah sumber tampilan; URL dashboard bersifat privat.

## Urutan start yang disarankan

Buka PowerShell di root repo `liveplay-engine-sanjung-dialogue`.

### 1. Jalankan game dan tunnel

```powershell
npm.cmd run start:live
```

Perintah ini menjalankan server LivePlay, memulai sesi game, menyalakan tunnel, mencoba membuka dashboard privat, dan menyalin URL `/game` ke clipboard. Biarkan terminal ini tetap berjalan selama LIVE. Salin URL yang dicetak sebagai **LIVE Studio (Tambah tautan 1080x1920)** ke Browser Source Studio bila sumber belum menunjuk ke URL itu. Pastikan pratinjau sumber tampil sebelum lanjut.

Tunnel Quick Tunnel dapat menghasilkan URL baru ketika dibuat ulang. Bila URL berubah, perbarui Browser Source dan verifikasi pratinjau dahulu. Jangan menganggap halaman HTTP 200 saja membuktikan sumber Studio sudah memakai URL yang benar.

### 2. Pastikan status Studio offline

Buka terminal PowerShell kedua pada repo yang sama:

```powershell
node scripts/live-studio-ctl.mjs status
```

Hasil yang diharapkan sebelum start:

```json
{
  "available": true,
  "port": 28189,
  "streamStatus": 0,
  "label": "offline"
}
```

Port dapat berbeda; gunakan nilai yang terdeteksi. Makna status: `0` = offline, `1` = paused, `2` = live. Jika `available` false atau status `unknown`, berhenti dan pastikan LIVE Studio terbuka serta kanal Stream Deck lokalnya tersedia. Jangan menebak dengan mengirim toggle. Jika status `1` (paused), pulihkan status siaran secara manual di Studio dan cek ulang; perintah start sengaja tidak mengubah status paused.

### 3. Kirim start satu kali dan tunggu verifikasi

```powershell
node scripts/live-studio-ctl.mjs start --no-close
```

Alias npm yang setara:

```powershell
npm.cmd run live-studio:start -- --no-close
```

`start` hanya mengirim aksi ketika status awal tepat `offline`. Jika sudah live, ia tidak mengirim toggle kedua. Jika status tidak dikenal/paused, ia gagal dengan aman. Setelah satu aksi, perintah menunggu status aktual menjadi `live` (maksimum sekitar 12 detik) dan mengembalikan kode keluar nonzero bila tidak terverifikasi. Opsi `--no-close` menegaskan bahwa aplikasi Studio harus tetap terbuka.

Contoh hasil sukses:

```json
{
  "ok": true,
  "available": true,
  "port": 28189,
  "alreadyLive": false,
  "streamStatus": 2,
  "detail": "LIVE mulai via Stream Deck (port 28189) dan status live terverifikasi."
}
```

### 4. Verifikasi sekali lagi

```powershell
node scripts/live-studio-ctl.mjs status
```

Pastikan `label` bernilai `live` dan `streamStatus` bernilai `2`. Ini membuktikan kanal lokal LIVE Studio melaporkan siaran aktif; bukan bukti independen bahwa penonton dapat melihat/mendengar stream. Periksa indikator Studio dan preview/monitor siaran dari akun/perangkat lain bila perlu UAT penonton.

## Kontrol dari Dashboard Warung Bakso

Dashboard Warung Bakso menampilkan badge status Stream Deck yang diperbarui berkala dan tombol sesuai keadaan: **Mulai LIVE** hanya ketika status `offline` dan game sedang berjalan; **Akhiri LIVE saja** hanya ketika status `live`. Keduanya meminta konfirmasi sebelum aksi. Saat `paused` atau `unknown`, tombol toggle dinonaktifkan. Aksi End memakai jalur stream-only; Studio dan tunnel tidak ditutup. Kartu menandai **Siklus otomatis: OFF** karena loop berulang belum diimplementasikan.

Untuk sesi manual yang diatur agar LIVE berakhir setelah game tutup, toggle lama **Auto-tutup LIVE Studio** pada Warung Bakso sekarang berlabel **Akhiri LIVE saat sesi tutup (Studio tetap terbuka)**. Ini hanya berjalan setelah game mencapai `closed`; waktu game tetap bukan timer/status LIVE aktual. Panjat Pinang tidak berubah.

## Mengakhiri LIVE tanpa menutup Studio

Jangan hentikan terminal server/tunnel sebelum stream berakhir bila game masih perlu tampil. Untuk mengakhiri LIVE lewat kanal lokal dan membiarkan aplikasi tetap terbuka:

```powershell
node scripts/live-studio-ctl.mjs end
node scripts/live-studio-ctl.mjs status
```

Alias npm `npm.cmd run live-studio:end` melakukan hal yang sama. Pastikan hasil status akhir `offline` (`streamStatus: 0`). Perintah `end` hanya bekerja dari status `live`; pada `paused` ia gagal aman dan tidak mengirim toggle. `stop` tetap perintah legacy untuk menutup aplikasi Studio dan dapat memakai `taskkill` fallback; jangan gunakan jika tujuanmu hanya mengakhiri siaran. Terminal server/tunnel dapat dihentikan terpisah dengan `Ctrl+C` setelah stream selesai.

## Jika gagal

- **Kanal tidak ditemukan / `available: false`:** pastikan proses LIVE Studio sudah terbuka; jalankan lagi `status`. Kontrol ini bergantung pada kanal lokal Stream Deck Studio, bukan argumen resmi CLI TikTok.
- **Status `paused` / unknown:** jangan jalankan toggle manual berulang. Pulihkan/cek keadaan dari Studio, lalu ulangi `status`.
- **Perintah start timeout atau `ok: false`:** jalankan `status` sebelum mencoba lagi. Jika status sudah `live`, jangan kirim start ulang. Jika tetap offline, cek dialog konfirmasi/peringatan Studio dan kesiapan akun/adegan; baru coba satu kali lagi setelah status terkonfirmasi offline.
- **Perintah end menolak status paused:** tidak ada toggle yang dikirim; pulihkan/akhiri siaran dari LIVE Studio secara manual lalu baca status lagi.
- **Studio melaporkan live tetapi layar kosong/salah:** jangan menyimpulkan siaran siap. Betulkan Browser Source ke URL `/game` aktif, pilih adegan yang benar, pastikan game/session berjalan, dan cek preview. HTTP 200 hanya membuktikan endpoint menjawab.
- **URL tunnel tidak bisa dibuka:** pertahankan server yang sedang berjalan, periksa URL yang dicetak terminal dan jaringan; bila tunnel dibuat ulang, update URL Browser Source sebelum start.

## Batasan dan keselamatan

- Aksi Stream Deck memakai event lokal `com.tiktok.livestudio.livestartend`; ini toggle. Karena itu wrapper membaca status dahulu dan hanya mengirim saat offline, lalu mengonfirmasi status live.
- Perintah start tidak menjalankan `taskkill`, tidak menutup LIVE Studio, tidak mengganti game, dan tidak menjamin akses LIVE akun atau kualitas siaran.
- Jangan gunakan generator RTMP pihak ketiga, cookie sesi, atau kredensial untuk alur ini. Jangan membagikan token dashboard privat.
- Panggilan start nyata tetap perlu diawasi operator. Pastikan konten, audio, dan adegan benar sebelum menyiarkan.
