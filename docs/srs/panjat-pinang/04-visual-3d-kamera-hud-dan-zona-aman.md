# 04 · Arena, kamera, HUD dan zona aman (P19)

## Aktif dan gap

Renderer Three.js prosedural sudah memiliki tiang, pemanjat, Corgi, prop komedi, pool partikel, cuaca, dan kamera mengikuti/close-up/orbit/summit. `apps/renderer-panjat/style.css` masih memakai `.pp-phase top:12.8%`, `.pp-gifts/.pp-hype-hud left/right:2%`, `.pp-queue bottom:8.6%; right:2.4%`. Posisi ini belum aman untuk antarmuka ponsel panjang. Tidak ada bukti query `?safezone=1` di renderer Panjat.

## Target komposisi

Kanvas 1080×1920 tetap sumber 9:16; evaluasi juga menguji crop perangkat 9:19.5/9:20. Sisakan sisi ≥6%, atas ≥13.5%, bawah ≥12%; antrian di kanan-bawah tepat di atas kontrol chat/gift; kiri-bawah kosong bagi chat LIVE. Tiang, karakter, dan aksi utama berada di pusat. Dalam satu pandangan: **tinggi/oli → pemanjat saat ini → perintah gratis → antrean → hasil gift**. Hindari lebih dari satu papan instruksi utama dan teks yang mengulang informasi.

`?safezone=1` adalah **target alat debug**, bukan fitur aktif: hanya memberi garis bantu overlay, tidak mengubah gameplay atau tersimpan di preset. Uji screenshot simulator untuk 1080×1920 dan crop ponsel; cek tidak ada CTA, subtitle, papan, atau kamera yang menutup pemanjat/puncak pada momen gift dan cliffhanger. Perubahan CSS wajib memeriksa semua panel, pratinjau Dashboard, dan game Warung secara terpisah.
