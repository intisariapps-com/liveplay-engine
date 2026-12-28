# Kontrak paritas simulator–LIVE (P17 / S02 / S04)

Tujuan Tahap 1–3 adalah menguji frame sintetis memakai mapper TikFinity produksi dan dispatch game bersama, sambil mempertahankan isolasi sumber. Ini bukan klaim bahwa jaringan TikFinity, akun, atau LIVE Studio tersimulasi.

| Event TikFinity v1 | Field sintetis wajib/khusus | Normalisasi yang diharapkan | Variasi/penolakan yang diuji |
|---|---|---|---|
| `chat` | `msgId`, `userId`, `uniqueId`, `comment` | `COMMENT {message}` | komentar kosong/terlalu panjang, ID hilang |
| `like` | field identitas, `likeCount` positif | `LIKE {count}` | nol/negatif/salah tipe |
| `follow` | field identitas | `FOLLOW {}` | ID stabil hilang |
| `share` | field identitas | `SHARE {}` | event tetap melewati konektor yang sama |
| `member` | field identitas | `JOIN {}` | event tetap melewati konektor yang sama |
| `gift` biasa | field identitas, `giftId`, `giftType`, `repeatCount` | `GIFT`, streak ID dari `msgId`, `final:true` | gift ID/name tidak dikenal tetap dinormalisasi untuk fallback umum; jumlah invalid ditolak |
| `gift` streak | field gift + `groupId`, `repeatEnd:true` | `GIFT`, streak ID dari `groupId`, final sekali | `repeatEnd:false` ditolak; replay ID menjadi duplicate |

Semua frame lolos mapper harus dispatch dengan payload dan hasil game ekuivalen terhadap event ternormalisasi yang sama. Satu-satunya perbedaan yang disengaja adalah `source:'simulator'`; event simulasi tidak boleh masuk ke profil atau statistik sumber TikFinity.

Fixture sintetis permanen berada di `tests/fixtures/tikfinity-raw.ts`. Tes adapter memeriksa pemetaan dan validasi seluruh kelas event; tes server memeriksa penerimaan melalui endpoint simulator baru, dispatch bersama, duplikasi, payload invalid, serta penolakan ketika mode LIVE aktif. Tahap berikutnya perlu memperluas assertion state/DOM, variasi timing/burst/reconnect dan pengukuran playback sebelum menyatakan paritas menyeluruh.
