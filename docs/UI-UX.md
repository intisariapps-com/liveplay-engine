# Panduan & Peta Koordinat UI/UX 9:16 (`apps/renderer-warung-bakso`)

**Arahan terbaru 26 Desember 2026:** [analisis komposisi simetris](UI-SYMMETRY-AUDIT.md) memprioritaskan menu teks, satu bidang ucapan dan dua papan sejajar sebelum fitur gift baru. Opsi A sudah aktif di Beta 7.1. Bagian historis di bawah masih memuat koordinat lama; gunakan paragraf implementasi berikut serta kode/screenshot sebagai bukti aktual. Tampilan LIVE belum lulus.

**Implementasi Daftar 13 Gift Berbaris Statis 3 Baris, Bar FEVER 2× & Penutupan Warung 30 Detik:** Menu gift kini berupa **Daftar 13 Gift Berbaris Statis 3 Baris Rapi** (`.gift-board.menu`, **tanpa marquee berjalan**) di langit atas toko (`top: 13.6%`, tepat di bawah zona aman UI atas TikTok `0%–13.5%`) yang mengelompokkan seluruh 13 trigger aktif agar terbaca 100% sekaligus dalam sekali pandang: Baris 1 (4 Gift Cuaca), Baris 2 (4 Gift Lucu), Baris 3 (5 Gift Sultan), dengan sorotan emas `.is-active` pada chip gift yang sedang berjalan. Tepat di bawahnya terdapat bar tipis **`.fever-bar`** (`🔥 FEVER 2×`, `top: 22.3%`, `width: 56%`). `.spotlight`, `.chef-bubble`, dan `.cook-pill` berbagi satu bidang di atas papan nama (`top: 24.8%`, dilengkapi badge khusus `🎥 SUTRADARA 360°` & `🐶 MALING BAKSO!`, tidak menutupi kanopi maupun wajah koki). `#call` ditempatkan di **`bottom: 24.5%`** dengan rotasi teks ajakan interaktif tiap 6 detik (`BAKSO`, `PEDAS/JUMBO`, `JOGET/LOMPAT/MANTAP`, `HUJAN/MALAM/PAGI`, `BERSIH`/`KELUAR`), sedangkan kartu peringkat `.boards` (**`👑 Sultan Bakso`**) diturunkan di bawah `#call` pada **`bottom: 11.2%`, `right: 3.5%`, `width: 45%`, `height: 22.4cqw`** sehingga seluruh 4 meja 3D terbuka 100% bebas. Label `.label` pelanggan dilengkapi animasi kedip neon 2-fase ringan, avatar peringkat #1 memakai **Mahkota Emas 3D**, dan gift aktif menampilkan **Hologram Username `THREE.Sprite`** di langit 3D. Bila timer durasi sesi Live aktif (`sessionDurationSec > 0`), lencana sisa waktu (`.live-timer`) tampil rapi di `top: 9.8%` kanan, dan saat memasuki 30 detik terakhir (`closing`) muncul banner hitung mundur penutupan + animasi **Rolling Shutter** (`.closing-shutter`) turun pada 10 detik terakhir hingga layar tertutup penuh dengan rekap sesi saat `closed`. Layout diuji di simulator 270 × 480 dan 1080 × 1920; validasi lapisan TikTok LIVE di ponsel masih diperlukan.

Dokumen ini menjadi acuan wajib sebelum mengubah tata letak HUD 2D (`#score`, `#call`, `.table-alert`) atau kamera 3D di `apps/renderer-warung-bakso/` agar tidak menutupi elemen warung 3D maupun tertutup antarmuka TikTok LIVE.

---

## 1. Peta Zona Vertikal Layar 9:16 (`0%` Atas → `100%` Bawah)

Berdasarkan `PerspectiveCamera(40, 9/16, 0.1, 120)` pada posisi default `(1.4, 10.8, 26.2)` melihat ke `(0, 1.65, 1.45)` (mendukung sudut hibrida `default`, `iso`, `closeup`, `orbit`, serta override acara `nebula`/`corgiTrack`/`drone`) di [camera.ts](file:///d:/liveplay-engine/apps/renderer-warung-bakso/camera.ts) dan [index.ts](file:///d:/liveplay-engine/apps/renderer-warung-bakso/index.ts):

| Rentang Vertikal | Isi Layar 3D Aktual | Risiko UI TikTok LIVE (HP 9:16) | Aturan Penempatan HUD 2D |
|---|---|---|---|
| **`0% – 4%`** | Langit atas | Bar status / notch HP & tombol tutup | Hindari teks penting di `< 3%` |
| **`13.5% – 25%`** | Langit suasana lega (pagi/malam/hujan/petir) | Aman dari UI TikTok | **Zona `.lamp-goal`** (`top: 20.5%`), ruang langit suasana bebas teks besar |
| **`25% – 34%`** | **Papan nama 3D `WARUNG BAKSO NUSANTARA`** (diturunkan kamera) | Aman dari UI TikTok | **Hindari HUD permanen** |
| **`30% – 42%`** | Kanopi merah-putih tenda & loket koki | Aman dari UI TikTok | **Zona `.spotlight` sementara** (`top: 30%`, di area tenda) & `.cook-pill` (`top: 34.5%`) |
| **`42% – 66%`** | 4 meja pelanggan (`tables 0–3`) & jalur antrean tengah | Aman di tengah; kiri bawah mulai area chat | Jangan taruh HUD permanen |
| **`66% – 81%`** | Lantai depan kosong di bawah meja `2` & `3` | Di atas bar tombol bawah (`0%–12%` dari bawah) | **Zona `.boards`** (`bottom: 24.4%`) & **`#call` tetap di `bottom: 18.8%`** |
| **`82% – 100%`** | Tepi bawah panggung & rumput | **Tertutup** kolom ketik, Gift, Share, Like (`bottom: 0%–12%`) & chat (`12%–20%`) | **TERLARANG untuk `#call`** (`bottom: 9%` sebelumnya tertutup UI TikTok) |

---

## 2. Kondisi Aktual Saat Ini (`style.css`) & Temuan

Koordinat lama `#score top: 6%`, `#call top: 12.2%`, dan `.table-alert top: 19%` telah diganti. Kini kamera (`-5.05..5.05`, `lookAt(0, 0, 1.45)`) menurunkan posisi atap warung ke ~`14%` sehingga membuka ruang langit atas (`5.5%–13.5%`) untuk **Kartu Spotlight 2D** (`.spotlight` di `top: 5.5%`), papan nama 3D (`board.ts`, `5.85 × 1.48`) selalu menampilkan **`WARUNG BAKSO NUSANTARA`** secara konsisten dengan pendar warna tema, 4 meja digeser ke `x = ±2.95, z = 2.85 & 6.15` dengan celah gerbang masuk/keluar di pagar (`art.ts`), jalur antrean (`layout.ts`) memakai plaza kiri-ke-kanan (`z = 0.65`) + lorong tengah (`x = ±0.65, z = 2.35..5.35`), koki (`chef.ts`) keluar membersihkan meja lewat lorong samping gerobak (`x = ±3.85`) tanpa menembus loket, sementara HUD bawah memakai `.boards` ramping (`bottom: 24.4%`, `min-height: 15.2cqw`) dan `#call` (`bottom: 18.8%`). Ukuran akhir masih perlu diuji pada keluaran LIVE Studio target.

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
Setiap perubahan posisi HUD di `apps/renderer-warung-bakso/style.css` atau kamera di `apps/renderer-warung-bakso/index.ts` **wajib**:
1. Memastikan papan 3D `WARUNG BAKSO NUSANTARA` (`10%–19%`) tidak tertutup elemen HUD permanen.
2. Memastikan `#call` tidak berada di zona `bottom: 0%–15%` (area tombol TikTok LIVE).
3. Memperbarui dokumen ini (`docs/UI-UX.md`) dan `docs/SRS.md` bila koordinat zona berubah.

---

## 5. Katalog Lengkap Teks di Layar `/game`

| Elemen / Selektor | Isi Teks Aktual | Kondisi Tampil | Posisi & Gaya |
|---|---|---|---|
| `.spotlight` | Kartu besar (*Hero Moment*) dengan ikon + judul `3.8cqw` + subteks untuk Gift/Follow/Like/Share, teguran 8d, dan meja penuh | Sementara (`3,5–4` detik) saat event aktif; otomatis hilang saat normal | Kartu pop-in di **area tenda warung (`top: 30%`)**, tidak memakan langit suasana atas dan bebas dari UI atas TikTok |
| Papan 3D (`board.ts`) | Selalu `WARUNG BAKSO NUSANTARA` (warna latar/bingkai berpendar mengikuti tema event) | Selalu tampil konsisten di atap gerobak | Mesh 3D (`5.85 × 1.48`), area ~`25%–34%` setelah kamera diturunkan |
| `.boards` (`.card.queue` & `.card.rank`) | Kiri `BERIKUTNYA` (maks 3 antrean + `+N menunggu`); Kanan `PORSI TERBANYAK` (maks 5 peringkat) | Selalu tampil di lantai depan di bawah meja | Grid 2 kolom ramping `bottom: 24.4%`, `min-height: 15.2cqw` |
| `#call` | `Ketik BAKSO untuk main!` (saat aktif) atau status `Sesi dijeda` / `Menunggu mulai` / `Koneksi terputus` | Selalu tampil | Pill hijau tua `#134a43`, **`bottom: 18.8%`** (tetap) |
| `.label` | `<username>` penonton | Selama karakter aktif di layar | Pill krem `#fffbe8`, mengikuti proyeksi kepala karakter 3D |
| `.label.npc` | `Tamu Warung`, `Pelanggan Tetap`, `Pembeli Lokal` (rotasi) | Saat `npcCount > 0` & tidak ada pelanggan nyata | Pill abu-abu `#eef2f6` dengan garis putus-putus |
| `#enable-sound` | `Aktifkan suara` / `Coba suara lagi` | Hanya saat audio aktif (di `/game` mandiri atau ketika tombol Suara Pratinjau dinyalakan) dan browser memblokir autoplay | Pill hijau tua `#134a43`, `bottom: 2%` |

Pada panel **Pratinjau game** di `/dashboard`, bilah `.tools` menyediakan 4 kontrol `2 × 2`: `Salin URL`, `Buka game`, toggle `Suara` (*opt-in* lokal, mati bawaan), dan `Rekam (AI)` (maks 20 detik, *Region Capture* `CropTarget` tepat kotak `9:16` ke `recordings/<gameId>/latest-eval.webm` khusus mode `simulator`).

Tombol rekam terkunci selama dialog izin disiapkan. Jika crop tidak didukung/gagal, tampilkan pesan dan hentikan capture; jangan merekam seluruh Dashboard. Pilih tab Dashboard dan bagikan audio untuk pengujian manual; TTS dalam hasil rekaman belum dijamin oleh tes headless. Panel simulator menyediakan Auto-ganti penonton (aktif bawaan) dan Acak sekarang; nonaktifkan Auto-ganti untuk menguji pelanggan berulang. Koordinasi suara hanya berlaku pada origin/profil browser yang sama, tidak lintas OBS/LIVE Studio.

Panel menu/antrean/peringkat S13 belum ada pada daftar elemen aktual di atas. Tambahkan ke katalog ini setelah implementasi dan verifikasi koordinatnya.
