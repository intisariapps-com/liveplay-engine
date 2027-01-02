# SRS 05 · Audio, Suasana Sinkron & TTS Multi-Provider (`S06`, `S21`)

> Bagian dari [Indeks Master SRS](../SRS.md) · Lihat juga [SRS-SYSTEM-BLUEPRINT.md](../SRS-SYSTEM-BLUEPRINT.md)

## Suasana Warung Sinkron (`Beta 3` + Visual 3D)
`POST /api/ambience` dilindungi token operator dan menerima `{mode,volume}`. Mode `auto`, `pagi`, `warung`, `angin`, `malam`, `hujan`, `petir` atau `off`. Volume bilangan bulat `0–100` (bawaan `auto` dan `30`). Jam server memutar siklus 60 detik `warung`, 30 detik `angin`, 30 detik `hujan`, 20 detik `petir`, 30 detik `malam`, 30 detik `pagi`. `Pause` membekukan jam; `Reset` mengembalikan jam ke nol tanpa menghapus pilihan.

Browser `/game` menyelaraskan pencahayaan 3D, warna langit, lampu warung otomatis (`malam`/`hujan`/`petir`), rintik hujan, dan kilat singkat dengan `state.ambience.scene` sambil memutar klip audio lokal dengan transisi 1,2 detik (`pagi`/`warung` → `warung.mp3`, `angin`/`malam` → `angin.mp3`, `hujan`/`petir` → `hujan.mp3`).

## `S06` · TTS Browser & Backend Neural TTS Modular (Seragam Lintas Game)
Laporan `POST /api/display` dari halaman game mandiri membawa `playback_started`, `playback_finished`, atau `playback_failed`. Kegagalan hanya menerima alasan `play_rejected`, `media_error`, `start_timeout`, atau `speech_error`; alasan browser mentah tidak disimpan. Server mencatat kegagalan sekali per `utteranceId` di `logs/speech-eval-<gameId>.jsonl` dan terminal. `npm run eval:report` menampilkan jumlah tampil/mulai/selesai/gagal. Tahap ini membuktikan peristiwa browser, bukan keluaran LIVE Studio atau penerimaan perangkat penonton. Keduanya perlu rekaman siaran terpisah.
`state.tts` dan `state.ttsEngine` (`'azure-tts' | 'neural-edge' | 'browser'`) mengikuti preset dan dapat diubah langsung tanpa reset di tab **`3. Audio & Cuaca`** dengan tata letak seragam pada `warung-bakso`, `panjat-pinang`, dan `GenericGameWorkspace`:
1. **Kartu Suara Ucapan (TTS):** toggle 1-klik aktif/mati (`POST /api/live {tts}`).
2. **Panel `TtsVoicePicker`:** pemilih mesin suara (`Azure` / `Edge` / `Browser`), mode Manual/Acak, kolom peran dinamis `ttsRoles`, tes suara & duet, serta pengaturan API Key Azure.
3. **Kartu Suasana Latar & Cuaca (SFX/Ambience):** kontrol suasana & volume sesuai tema game.
- **Fallback Hapus Kunci Azure:** `onAzureKeyDeleted` di `apps/server/index.ts` beralih seragam ke `{ttsEngine: 'neural-edge'}` untuk seluruh `gameId`.
- **Mode `'neural-edge'` (`apps/server/tts.ts` & `apps/server/tts-edge.ts`)**: sintesis 2 peran (**Ardi** & **Gadis**) dinormalisasi ke `48.000 Hz, Stereo, 128 kbps` MP3 via `ffmpeg` bila tersedia, dilengkapi timeout `10.000 ms`, LRU cache (64 entri), dan store `/tts/<uuid>.mp3` (maks 32 klip). Saat `>= 2` layar `game` aktif, server menetapkan satu `ownerDisplayId` untuk mencegah *comb-filtering*.
- **Mode `'browser'` (`apps/renderer-warung-bakso/tts.ts`)**: Web Speech API `id-ID` sebagai fallback offline; otomatis dihentikan saat beralih ke mesin Neural/Azure agar tidak berbunyi ganda.
- **VoiceRule (`S27`, `apps/server/index.ts`):** hasil evaluasi SQLite dimasukkan sekali ke antrean TTS, bukan hanya dicetak sebagai teks terminal. Browser mengirim teks ke Web Speech API; Neural/Azure membuat klip backend. Pengucapan tetap mengikuti toggle `state.tts`; ketika mati, antrean dibuang dan terminal memberi petunjuk. Kegagalan sintesis backend dicatat tanpa menghentikan sesi.

## `S21` · Audio TTS Multi-Provider (`Azure` · `Edge` · `Browser`) & Kontrak Multi-Slot Suara (`ttsRoles`)
- **Kontrak Multi-Game Wajib (`games/registry.ts`):** Setiap game mendeklarasikan `ttsRoles: readonly GameTtsRoleSpec[]` (`{ id, label, description, defaultVoice, preferredGender?, sampleText }`). Dashboard (`TtsVoicePicker`) merender jumlah kolom suara secara dinamis sesuai `ttsRoles.length` milik `gameId` aktif.
- **Mode Pemilihan Suara:** Mode **Manual** (Profil Cepat atau Voice + `ratePct` + `pitchPct` + Tes per kolom & Tes Duet) dan mode **Acak** (`🎲 Acak Sekarang` + `Acak otomatis tiap sesi LIVE baru` yang menjaga kontras antar-peran). Disimpan per game pada SQLite `<gameId>/tts-voice-v1`.
- **Multi-Provider & Pengaman Kuota F0 (`apps/server/tts-router.ts`, `tts-azure.ts`):** Klien Azure memakai REST API resmi (region bawaan `southeastasia` + Custom Endpoint, dukungan Native `id-ID` dan Multilingual `<lang xml:lang="id-ID">`, sanitasi `escapeXml`). Dilengkapi Cache 2-lapis (L1 RAM + L2 Disk lokal `cache/tts/`, diabaikan Git), *Quota Guard* Free Tier F0 (`softCap = 450.000` dari `500.000` kar/bulan), dan *Circuit Breaker* auto-fallback ke `neural-edge` saat `401/403/429`, melewati soft cap, atau 3× timeout.
- **Keamanan Kredensial:** API Key Azure bersifat *write-only* via endpoint loopback + token operator (anti-tunnel `403`, anti-SSRF host Azure), terenkripsi AES-256-GCM di `settings.secrets.enc` (fallback ENV `AZURE_SPEECH_KEY`); respons UI hanya menerima `maskedKey`.
