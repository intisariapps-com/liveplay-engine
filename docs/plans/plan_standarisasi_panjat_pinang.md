# Standarisasi Panjat Pinang 3D — rencana branch `panjat-pinang`

Rencana awal tersimpan pada `dev:docs/plans/plan_standarisasi_panjat_pinang.md`. Pemilik meminta branch khusus dan worktree dari `origin/main`; dokumen ini mencatat penyesuaian berdasarkan audit kode aktual, tanpa mengambil perubahan `dev` otomatis.

## Tujuan dan keputusan

Tujuan produk adalah P19: lomba 17-an 15 m yang dapat dimainkan gratis, punya konflik Helper/Troll, cliffhanger, hasil puncak/jatuh dan handover yang jelas, serta gift sukarela sebagai adegan hiburan. Pertahankan **efek gift langsung + energi hype bersama** yang sudah aktif sampai ada evaluasi terpisah; perubahan aturan gift tidak digabungkan diam-diam dengan perapian menu. Storyboard dan syarat visual berada di [SRS per-game](../srs/panjat-pinang/README.md).

## Selisih dari asumsi plan awal

- `origin/main` memiliki 14 gift, bukan katalog bersama 46 gift/6 tier. Tidak ada `packages/game-sdk/gift-catalog.ts` pada dasar branch. Pemetaan 46→14 menunggu katalog dan ID/alias sumber yang diverifikasi.
- Pada dasar branch `totalLikes` kumulatif, parser angka `1–6`, dan debug `?safezone=1` belum aktif; fase implementasi `3.2.1` telah menambahkan ketiganya, tetapi carry poin per penonton masih target.
- Panjat belum memiliki folder SRS modular. CSS HUD belum memenuhi margin ponsel yang diusulkan plan.
- Baseline `pnpm check` dan `tests/packaging.test.ts` gagal di dasar branch. Manifest packaging kini diperbaiki; error TypeScript Warung masih terpisah dari Panjat.

## Urutan kerja dan syarat lulus

1. **Spesifikasi & audit**: PRD P19, SRS 01–05, peta gap, STATUS; commit/push sendiri sebelum kode.
2. **Pintasan gratis dan akurasi metrik**: uji gagal untuk parser `1–6`, carry poin/`totalLikes`, lalu modul Panjat dan tes; jangan ubah aturan gift.
3. **Visual**: uji gagal zona aman dan koreografi sebab-akibat gift; implementasi HUD/kamera/prop 3D per keluarga aksi, serta tes browser 9:16 dan crop ponsel. `?safezone=1` hanya alat debug.
4. **Katalog 6-tier**: setelah katalog bersama ada di branch ini dan ID terverifikasi, uji setiap entri → key Panjat/animasi; unknown tetap aman. Jangan mengklaim 46/46 sebelumnya.
5. **Integrasi**: audit enam lapisan, `pnpm check`, `pnpm test`, `pnpm build`, `tests/packaging.test.ts`, `npm run audit:interactions panjat-pinang -- --json`, rekaman simulator dan UAT pemilik terpisah. Bereskan kegagalan baseline secara terisolasi atau laporkan blocker; jangan merge ke `main` tanpa UAT dan perintah pemilik.

Setiap fase yang mengubah repo ditinjau diff, dicatat di STATUS, di-commit, di-push ke `origin/panjat-pinang`, dan SHA lokal/remote dicocokkan.

## Evaluasi 3 menit

`scripts/eval-scenario.mjs` menyediakan skenario lokal Panjat 180 detik: perintah angka gratis, like/follow/share, vote hujan, emote, serta satu event untuk masing-masing 14 gift aktif. Perekam hanya mengirim event ke simulator lokal berport acak. Batas perekam 180 detik; output `recordings/panjat-pinang/eval-180s.webm` perlu diverifikasi dengan `ffprobe` dan ditinjau contact sheet. File media evaluasi berada di `recordings/` (diabaikan Git).
