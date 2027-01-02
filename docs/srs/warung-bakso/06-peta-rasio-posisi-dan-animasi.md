# Warung Bakso 06 — Peta Rasio Posisi & Koordinat Animasi (Single Source of Truth)

> **Sumber Kode Tunggal:** [`apps/renderer-warung-bakso/safe-zone.ts`](../../../apps/renderer-warung-bakso/safe-zone.ts) (`SAFE_ZONES`, `WARUNG_ANIMATION_ANCHORS`) & [`apps/renderer-warung-bakso/style.css`](../../../apps/renderer-warung-bakso/style.css) (`--menu-left: 6%; --menu-width: 88%`)<br>
> **Tujuan:** Menyatukan seluruh batas horizontal, zona vertikal `9:16`, dan jangkar koordinat 3D animasi ke 1 acuan agar penambahan animasi/elemen baru bebas bentrok.

---

## 1. Aturan Batas Horizontal Permanen (Mengikuti Buku Menu)

Seluruh elemen HUD 2D di kanvas `9:16` **WAJIB** menggunakan batas kiri-kanan yang identik dengan **Buku Menu 2-Halaman**:
- **Batas Kiri:** `6%` (`--menu-left: 6%`)
- **Batas Kanan:** `94%` (`right: 6%`)
- **Lebar Maksimal:** `88%` (`--menu-width: 88%`)

---

## 2. Peta Zona Vertikal 9:16 (Bebas Bentrok)

| Zona | Rentang Vertikal | Posisi Horizontal | Elemen | Aturan Anti-Bentrok |
| :---: | :---: | :---: | :--- | :--- |
| **0** | `0.0% – 9.4%` | `right: 6%` | UI TikTok LIVE + `.live-timer` | Dikosongkan untuk profil & jumlah penonton TikTok |
| **1** | `9.4% – 33.4%` | `left: 6%`, `width: 88%` | **Buku Menu 2-Halaman** (`.menu-book-wrap`) | Patokan batas kanan-kiri seluruh layar |
| **2** | `34.8% – 40.2%` | `left: 6%`, `width: 88%` | **Slot Tunggal Banner** (`.spotlight`, `.cook-pill`, `.chef-bubble`) | Minimal jarak `3%` di atas Hologram 3D (anti-tabrak `SUTRADARA 360°`) |
| **3** | `43.2% – 50.5%` | Tengah (`50%`) | **Hologram User 3D** (`hologram.ts`, pusat `46.8%`) | Proyeksi tetap di semua 13 sudut kamera via `projectHologramAnchor()` |
| **4** | `52.8% – 72.5%` | `6% – 94%` | **Panggung 3D & Label Pelanggan** (`projectSafeLabel`) | X selalu mengikuti kepala; tabrakan diselesaikan dengan geser ke atas atau sembunyi sementara |
| **5A** | `bottom: 24.5%` | Tengah (`max-width: 88%`) | **CTA `#call`** (`Main gratis: ketik BAKSO!`) | Tepat di atas kartu Sultan Bakso |
| **5B** | `bottom: 11.2%` | **`left: 6%`, `width: 44%`** | **Kartu `👑 Sultan Bakso`** (`.boards`) | **Rata kiri sejajar batas kiri Buku Menu (`6%`)**, posisi stabil tidak ikut kamera 3D |
| **Frame** | `34.2% – 72.2%` | `left: 6%`, `right: 6%` | **Viewfinder Drone 360°** (`.drone-rec-frame`) | Sejajar batas kiri-kanan Buku Menu & bebas `#call` |

---

## 3. Peta Jangkar Koordinat 3D Animasi Warung (`WARUNG_ANIMATION_ANCHORS.world3D`)

| Elemen / Animasi 3D | Koordinat Dunia `(x, y, z)` | Modul Pemilik |
| :--- | :---: | :--- |
| Kanopi Warung | `(0, 3.86, -1.46)` | `art.ts` / `shop-text-bounds.ts` |
| Koki Utama | `(0, 0, -2.05)` | `chef.ts` |
| Buket Mawar (`rose`) | `(0.46, 1.82, -1.65)` | `gifts3d.ts` |
| Cangkir Kopi (`coffee`) | `(0.32, 2.10, -1.68)` | `gifts3d.ts` |
| Mangkuk Fallback | `(0, 2.02, -1.78)` | `gifts3d.ts` |
| Drone Sutradara 360° (`drone`) | `(0, 4.10, 1.50)` | `gift-premium.ts` |
| Mahkota Money Gun (`moneygun`) | `(0, 3.35, -0.80)` | `gift-premium.ts` |
| Meriam Uang Kiri/Kanan | `(±3.35, 0.72, 2.35)` | `gift-premium.ts` |
| Planet & Aurora Galaxy (`galaxy`) | `(0, 5.10, -1.20)` | `gift-premium.ts` |
| Hologram Fallback | `(0, 7.65, -1.50)` | `hologram.ts` (di-override `projectHologramAnchor`) |
