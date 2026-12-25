# Panduan & Peta Koordinat UI/UX 9:16 (`apps/renderer`)

Dokumen ini menjadi acuan wajib sebelum mengubah tata letak HUD 2D (`#score`, `#call`, `.table-alert`) atau kamera 3D di `apps/renderer/` agar tidak menutupi elemen warung 3D maupun tertutup antarmuka TikTok LIVE.

---

## 1. Peta Zona Vertikal Layar 9:16 (`0%` Atas → `100%` Bawah)

Berdasarkan `OrthographicCamera(-5, 5, 80/9, -80/9, 0.1, 90)` pada posisi `(3.9, 17.8, 28)` melihat ke `(0, 0, 1.4)` di [index.ts](file:///d:/liveplay-engine/apps/renderer/index.ts):

| Rentang Vertikal | Isi Layar 3D Aktual | Risiko UI TikTok LIVE (HP 9:16) | Aturan Penempatan HUD 2D |
|---|---|---|---|
| **`0% – 4%`** | Langit atas | Bar status / notch HP & tombol tutup | Hindari teks penting di `< 3%` |
| **`4% – 10%`** | Langit di atas atap warung | Sisi kiri ada pill profil host; tengah-kanan relatif lega | **Zona ideal `#score`** (`top: 4%`, tinggi ~`4.5%`) |
| **`10% – 19%`** | **Papan nama 3D `WARUNG BAKSO NUSANTARA`** (`y=5.33, z=-2.325`) | Aman dari UI TikTok | **TERLARANG untuk HUD permanen** (pasti menutupi papan nama!) |
| **`19% – 36%`** | Kanopi merah-putih, lampu, & loket koki | Aman dari UI TikTok | **Hindari HUD permanen**; hanya boleh alert sementara bila perlu |
| **`36% – 72%`** | 4 meja pelanggan (`tables 0–3`) & jalur antrean tengah | Aman di tengah; kiri bawah mulai area chat | Jangan taruh HUD permanen |
| **`72% – 82%`** | Lantai depan kosong di bawah meja `2` & `3` | Di atas bar tombol bawah (`0%–12%` dari bawah) | **Zona ideal `#call` bawah** (`bottom: 18%–20%`) atau alert sementara |
| **`82% – 100%`** | Tepi bawah panggung & rumput | **Tertutup** kolom ketik, Gift, Share, Like (`bottom: 0%–12%`) & chat (`12%–20%`) | **TERLARANG untuk `#call`** (`bottom: 9%` sebelumnya tertutup UI TikTok) |

---

## 2. Kondisi Aktual Saat Ini (`style.css`) & Temuan

Koordinat lama `#score top: 6%`, `#call top: 12.2%`, dan `.table-alert top: 19%` adalah masalah yang telah diperbaiki. Pada pembaruan HUD S13/S08, `style.css` memakai `#score top: 3.5%`, `#call bottom: 19%`, `#queue-status bottom: 24.8%`, `.thanks-banner bottom: 30%`, serta `.table-alert` dan `.eat-reminder` pada `top: 34%` (tidak lagi memakai `#menu-badge` terpisah di `8.2%` agar papan nama 3D dan kepala koki bebas dari HUD). Ukuran akhir masih perlu diuji pada keluaran LIVE Studio target.

---

## 3. Rekomendasi Penempatan Presisi (Anti-Tabrakan)

1. **`#score` (Papan Skor)**: `top: 3.5%` (ukuran `font-size: 3cqw`, `padding: 1.3cqw 3.4cqw`) → selesai di ~`8%`, **tidak menyentuh papan nama warung (`10%`)**.
2. **`#call` (*Ketik BAKSO untuk main!*)**: `bottom: 19%` (dengan `top: auto`, `font-size: 3.6cqw`, `padding: 1.3cqw 3.4cqw`) → berada di lantai depan kosong (`72%–82%` dari atas), **bebas dari bar tombol TikTok (`bottom: 0%–12%`)** dan **tidak menutupi papan nama warung maupun meja**.
3. **`.table-alert` (Alert Darurat / Gerutu)**: `top: 34%` (tepat di bawah loket/atas meja) atau `bottom: 26%` — hanya muncul sementara saat meja tumpah atau inspeksi, sehingga tidak bentrok dengan `#score`, papan nama warung, maupun `#call`.

### Rancangan S13: papan menu, antrean dan peringkat

[S13](SRS-HUD-WARUNG.md) memakai urutan informasi dari gambar referensi pemilik: menu yang mudah ditemukan, status antrean, lalu peringkat porsi. Ini masih rancangan. Menu pertama hanya satu item **Bakso**, karena input aktif hanya bakso/baso. Panel status memakai pelanggan dalam snapshot; panel peringkat memakai maksimal tiga skor sesi. Koordinat dan ukuran baru belum ditetapkan karena area 19–36% berisi koki/loket, 36–72% berisi empat meja, dan 82–100% rawan tertutup UI TikTok. Mockup harus membuktikan panel tidak menutupi aksi atau papan nama sebelum CSS diubah. Foto referensi tidak dimasukkan ke aset aplikasi.

### Rancangan S14: hujan, malam dan aktivitas bersih

[S14](SRS-SUASANA-OTOMATIS.md) mengusulkan variasi cuaca/lampu dan gerak koki saat sepi serta pembersihan meja otomatis. Prioritas visual: pelanggan dan empat meja tetap terbaca, lalu menu/antrean/peringkat S13, baru efek cuaca. Genangan, tetes hujan, kilat dan gerak koki tidak boleh menghalangi label pemain, alert atau CTA; kilat tidak boleh membuat teks kehilangan kontras. Posisi dan intensitas akhir ditetapkan lewat prototipe 1080 × 1920 dan 270 × 480 bersama lapisan UI LIVE.

---

## 4. Aturan Perubahan UI/UX ke Depan
Setiap perubahan posisi HUD di `apps/renderer/style.css` atau kamera di `apps/renderer/index.ts` **wajib**:
1. Memastikan papan 3D `WARUNG BAKSO NUSANTARA` (`10%–19%`) tidak tertutup elemen HUD permanen.
2. Memastikan `#call` tidak berada di zona `bottom: 0%–15%` (area tombol TikTok LIVE).
3. Memperbarui dokumen ini (`docs/UI-UX.md`) dan `docs/SRS.md` bila koordinat zona berubah.

---

## 5. Katalog Lengkap Teks di Layar `/game`

| Elemen / Selektor | Isi Teks Aktual | Kondisi Tampil | Posisi & Gaya |
|---|---|---|---|
| Papan 3D (`board`) | `WARUNG BAKSO` / `N U S A N T A R A` | Selalu tampil di atap gerobak | Mesh 3D (`y=5.33, z=-2.325`), area `10%–19%` |
| `#score` | `★   WARUNG NUSANTARA   ★` atau 3 skor tertinggi (`1. <nama>  <poin>`) | Selalu tampil | Pill hijau tua `#134a43`, `top: 3.5%` (rekomendasi) |
| `#call` | `Ketik BAKSO untuk main!` (saat aktif) atau status `Sesi dijeda` / `Menunggu mulai` / `Koneksi terputus` | Selalu tampil | Pill hijau tua `#134a43`, `bottom: 19%` (kelas `.warn` saat jeda/putus) |
| `#queue-status` | `Belum ada antrean` atau `Berikutnya: <nama> (+N menunggu)` | Selalu tampil | Pill hijau tua transparan, `bottom: 24.8%` (di atas `#call` dan zona chat TikTok) |
| `.eat-reminder` | `<nama>, yuk selesaikan baksonya. Teman-teman sudah antre!` | Sementara (4 detik) pada detik ke-8 makan saat `queueS08` aktif & ada antrean | Pill kuning amber, `top: 34%` (di bawah kepala koki) |
| `.label` | `<username>` penonton | Selama karakter aktif di layar | Pill krem `#fffbe8`, mengikuti proyeksi kepala karakter 3D |
| `.label.npc` | `Tamu Warung`, `Pelanggan Tetap`, `Pembeli Lokal` (rotasi) | Saat `npcCount > 0` & tidak ada pelanggan nyata | Pill abu-abu `#eef2f6` dengan garis putus-putus |
| `.table-alert` | `Meja penuh mangkuk! Ketik BERSIH!` | Saat ada meja `spilled === true` | Pill merah `#fee2e2`, teks `#991b1b`, `top: 34%` (rekomendasi) |
| `.table-alert.inspect` | 1) `Waduh, bersih semua kok! Siapa nih yang jail?!`<br/>2) `Mejanya kinclong semua! Jangan iseng ketik BERSIH!`<br/>3) `Capek-capek dicek, nggak ada mangkuk sama sekali!` | Saat `chef.phase === 'inspect'` (komentar `bersih` ketika semua meja bersih) | Pill kuning amber `#fef3c7`, teks `#92400e`, `top: 34%` (rekomendasi) |
| `#enable-sound` | `Aktifkan suara` / `Coba suara lagi` | Hanya di `/game` mandiri saat browser memblokir autoplay audio | Pill hijau tua `#134a43`, `bottom: 2%` |
| `.thanks-banner` | Ucapan Follow/Gift/Like/Share dari `state.thanks` | Sementara saat event diterima | Pill hijau tua, `bottom: 30%`; bersih saat reset |

Panel menu/antrean/peringkat S13 belum ada pada daftar elemen aktual di atas. Tambahkan ke katalog ini setelah implementasi dan verifikasi koordinatnya.
