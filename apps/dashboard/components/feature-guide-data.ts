export type GuideTargetTab = 'core' | 'broadcast' | 'live' | 'sanjung' | 'sound' | 'main' | 'settings'

export type GuideCommandItem = {
  trigger: string
  effect: string
  note: string
}

export type GuideAutoFeatureItem = {
  name: string
  effect: string
  when: string
  tabLabel: string
  targetTab: GuideTargetTab
  statusOf?: (preset: Record<string, unknown> | undefined) => 'on' | 'off' | 'always'
}

export type GuideGiftItem = {
  order: number
  gift: string
  coins: string
  effect: string
}

export type GuideLogItem = {
  code: string
  meaning: string
}

export type GameFeatureGuide = {
  summary: string
  commands: readonly GuideCommandItem[]
  autoFeatures: readonly GuideAutoFeatureItem[]
  gifts: readonly GuideGiftItem[]
}

const boolOn = (preset: Record<string, unknown> | undefined, key: string, fallback: boolean): 'on' | 'off' => {
  const val = preset?.[key]
  return (typeof val === 'boolean' ? val : fallback) ? 'on' : 'off'
}

const WARUNG_BAKSO_GUIDE: GameFeatureGuide = {
  summary: 'Warung Bakso Nusantara: penonton memesan bakso lewat chat, duduk di meja, ikut tantangan mini, dan memicu efek 3D lewat gift.',
  commands: [
    {trigger: 'BAKSO / 1', effect: 'Masuk antrean, duduk di meja, koki masak & antar bakso hangat.', note: 'Non-follower dibatasi kuota gratis (default 2x).'},
    {trigger: 'PEDAS / 2', effect: 'Memesan Bakso Pedas & menambah progres Tantangan Pedas.', note: 'Masuk antrean seperti pesanan biasa.'},
    {trigger: 'JUMBO / 3', effect: 'Memesan Bakso Jumbo & menambah progres Tantangan Pedas.', note: 'Masuk antrean seperti pesanan biasa.'},
    {trigger: 'JOGET / LOMPAT / MANTAP / 4', effect: 'Karakter di meja bergoyang/melompat/jempol + progres Tantangan Joget.', note: 'Untuk penonton yang sudah ada di warung.'},
    {trigger: 'BERSIH / 5', effect: 'Koki keluar lewat samping gerobak menyapu mangkuk kotor di meja kosong.', note: 'Diabaikan jika semua meja sudah bersih.'},
    {trigger: 'HUJAN / MALAM / 6', effect: 'Vote ganti suasana/cuaca (3 vote; 1 vote untuk VIP / Tantangan Cuaca).', note: 'Aktif saat mode suasana = auto.'},
    {trigger: 'BAYAR / LUNAS', effect: 'Bayar jujur saat makan → naik reputasi TELADAN (≥5x) + ucapan terima kasih.', note: 'Modul 8 (Ekonomi Kejujuran).'},
    {trigger: 'KELUAR / KABUR', effect: 'Jika belum bayar → animasi kocak Kabur (≥3x = BURONAN). Jika sudah bayar/VIP → pulang normal.', note: 'Mode kabur bisa diubah ke off di 3. Gameplay.'},
    {trigger: 'utang / bon / diskon', effect: 'Koki membalas singkat dengan celotehan lucu (CHAT_GIMMICK).', note: 'Cooldown 8 detik, tidak ganggu antrean.'}
  ],
  autoFeatures: [
    {
      name: 'Sapaan Penonton Masuk (JOIN)',
      effect: 'Koki menyapa penonton baru/lama dari Bank Dialog SQLite tanpa disela VoiceRule malam.',
      when: 'Setiap event JOIN (jeda default 10 dtk, rentang 3–60 dtk).',
      tabLabel: '4. Dialog & Reaksi',
      targetTab: 'sanjung',
      statusOf: p => boolOn(p, 'joinEnabled', true)
    },
    {
      name: 'Dialog V5 S.A.N.J.U.N.G.',
      effect: 'Mengaktifkan ucapan koki variatif anti-ulang (order, rekap rutin, ajakan halus 3:1, celotehan sepi).',
      when: 'Otomatis sepanjang sesi saat sakelar V5 aktif.',
      tabLabel: '4. Dialog & Reaksi',
      targetTab: 'sanjung',
      statusOf: p => boolOn(p, 'v5Dialogue', false)
    },
    {
      name: 'Drama Warung (3 Jenis Anti-Repeat)',
      effect: 'Kejadian spontan + prop 3D: Koki Ngantuk, Traktir Warung, dan Ramalan Kuah (selalu bergantian).',
      when: 'Setiap ~70 detik saat tidak ada gift & tidak overload (butuh V5 aktif).',
      tabLabel: '4. Dialog & Reaksi',
      targetTab: 'sanjung',
      statusOf: p => (boolOn(p, 'v5Dialogue', false) === 'on' && boolOn(p, 'dramaEnabled', true) === 'on') ? 'on' : 'off'
    },
    {
      name: 'Micro-Challenge (7 Jenis)',
      effect: 'Banner tantangan 30 dtk: Bersih, Salip Sultan, Bangunkan Koki, Joget, Pedas, Cuaca, & Misi Kilat (pesta lampu).',
      when: 'Otomatis bergilir setiap 120 dtk (rentang 60–600 dtk, butuh V5 aktif).',
      tabLabel: '3. Gameplay',
      targetTab: 'live',
      statusOf: p => (boolOn(p, 'v5Dialogue', false) === 'on' && boolOn(p, 'microChallengesEnabled', true) === 'on') ? 'on' : 'off'
    },
    {
      name: 'Auto-Clean Meja Kotor',
      effect: 'Koki otomatis membersihkan meja kosong yang kotor sebelum mangkuk tumpah.',
      when: 'Setelah jeda Auto-Clean (default 5 detik).',
      tabLabel: '3. Gameplay',
      targetTab: 'live',
      statusOf: () => 'always'
    },
    {
      name: 'Kamera Auto-Cam + Hero Sajian',
      effect: 'Kamera mendekat halus saat koki mengantar pesanan (Hero), lalu kembali ke sudut warung.',
      when: 'Otomatis saat melayani pesanan.',
      tabLabel: '3. Gameplay',
      targetTab: 'live',
      statusOf: p => boolOn(p, 'autoCam', true)
    },
    {
      name: 'Suasana & Suara Ucapan (TTS)',
      effect: 'Pergantian langit/cuaca otomatis (warung → angin → hujan → malam → pagi) + audio TTS koki.',
      when: 'Sepanjang sesi berjalan.',
      tabLabel: '5. Audio & Cuaca',
      targetTab: 'sound',
      statusOf: p => boolOn(p, 'tts', true)
    }
  ],
  gifts: [
    {order: 1, gift: '🌹 Rose / Mawar', coins: '1 koin', effect: 'Hujan Mawar + buka akses Kursi VIP 30 detik.'},
    {order: 2, gift: '🧴 Parfum / Bakso Jumbo', coins: '20 koin', effect: 'Bakso Raksasa jatuh + perpanjang VIP + poin Sultan.'},
    {order: 3, gift: '🍩 Donat', coins: '30 koin', effect: 'Topan Bakso + perpanjang VIP.'},
    {order: 4, gift: '🐶 Corgi', coins: '299 koin', effect: 'Parade Bakso Sultan (Corgi) + perpanjang VIP.'},
    {order: 5, gift: '💵 Money Gun', coins: '500 koin', effect: 'Hujan Emas + perpanjang VIP.'},
    {order: 6, gift: '🌌 Galaxy', coins: '1000+ koin', effect: 'Nebula & Salto Koki (Grand Finale) + perpanjang VIP.'}
  ]
}

const PANJAT_PINANG_GUIDE: GameFeatureGuide = {
  summary: 'Panjat Pinang 3D 17-an: penonton mendaftar antrean, konfirmasi HADIR, lalu adu kubu Helper (NAIK/KAPUR) vs Troll (LICIN) sampai puncak 15m.',
  commands: [
    {trigger: 'PINANG / IKUT / 1', effect: 'Mendaftar masuk antrean pemanjat tiang pinang 15 meter.', note: 'Masuk antrean reguler.'},
    {trigger: 'HADIR', effect: 'Konfirmasi kehadiran saat nama dipanggil MC → hitung mundur 3–2–1 lalu memanjat.', note: 'Jika lewat batas waktu, giliran dilewati.'},
    {trigger: 'NAIK / GAS / 2', effect: 'Mendorong pemanjat aktif naik lebih tinggi (selamatkan saat hampir jatuh).', note: 'Kubu Helper.'},
    {trigger: 'LICIN / OLI / 3', effect: 'Menambah oli di tiang agar pemanjat makin licin/melorot.', note: 'Kubu Troll.'},
    {trigger: 'KAPUR / 4', effect: 'Mengelap/mengurangi oli di tiang agar cengkeraman makin kuat.', note: 'Kubu Helper.'},
    {trigger: 'SORAK / GONG / TAWA / 5', effect: 'Memicu reaksi sorakan warga desa di sekitar lapangan.', note: 'Efek keramaian panggung.'},
    {trigger: 'HUJAN / MALAM / 6', effect: 'Vote ganti suasana/cuaca lapangan 17-an.', note: 'Aktif saat mode suasana = auto.'}
  ],
  autoFeatures: [
    {
      name: 'Sapaan Penonton Masuk (JOIN Prioritas P1)',
      effect: 'MC menyapa penonton baru/lama dari Bank Dialog SQLite (tahan pergantian fase reguler).',
      when: 'Setiap event JOIN (jeda default 10 dtk, rentang 3–60 dtk).',
      tabLabel: '4. Dialog & Reaksi',
      targetTab: 'sanjung',
      statusOf: p => boolOn(p, 'joinEnabled', true)
    },
    {
      name: 'Sesi Istirahat & Tanya Jawab MC (AI)',
      effect: 'Jeda setelah beberapa peserta selesai: Target Tap, Komentar, atau Tanya Jawab MC via Gemini Sidecar lokal.',
      when: 'Otomatis setelah N peserta selesai memanjat.',
      tabLabel: '3. Gameplay',
      targetTab: 'live',
      statusOf: p => {
        const sb = p?.sessionBreak as {enabled?: boolean} | undefined
        return (sb?.enabled ?? false) ? 'on' : 'off'
      }
    },
    {
      name: 'Kamera Auto-Director Anti-Pusing',
      effect: 'Rotasi halus 3 sudut depan setiap 14 dtk (climberFollow → widePole → closeupHero, selalu menghadap depan).',
      when: 'Otomatis saat pemanjat memanjat tiang.',
      tabLabel: '3. Gameplay',
      targetTab: 'live',
      statusOf: () => 'always'
    },
    {
      name: 'Pacing 4 Fase & Kurva Oli',
      effect: 'Kelicinan tiang otomatis menyesuaikan durasi ronde LIVE agar klimaks merata.',
      when: 'Sepanjang sesi berjalan.',
      tabLabel: '3. Gameplay',
      targetTab: 'live',
      statusOf: () => 'always'
    },
    {
      name: 'Suara MC (TTS) & Suasana 17-an',
      effect: 'Komentator MC Ardi + sahutan warga + suara suasana kampung.',
      when: 'Sepanjang sesi berjalan.',
      tabLabel: '5. Audio & Cuaca',
      targetTab: 'sound',
      statusOf: p => boolOn(p, 'tts', true)
    }
  ],
  gifts: [
    {order: 1, gift: '🪙 Nusantara Coin / Rose', coins: '1 koin', effect: 'Helper · Kapur putih + langsung dapat tiket antre reguler.'},
    {order: 2, gift: '🍾 Botol Harapan / Parfum', coins: '9–20 koin', effect: 'Helper · Aura VIP + Perisai + masuk antrean VIP #1–#2.'},
    {order: 3, gift: '🧢 Topi', coins: '99 koin', effect: 'Troll · Pusaran angin topan + tambah oli +35%.'},
    {order: 4, gift: '🎉 Konfeti', coins: '100 koin', effect: 'Troll · Ledakan kembang api 17-an + Panggung 360° + 2× Poin.'},
    {order: 5, gift: '🎆 Kembang Api / Money Gun', coins: '500–1088 koin', effect: 'Helper · Tangga + Jetpack Roket Merah-Putih naik cepat.'},
    {order: 6, gift: '🏛️ Bundaran HI / Galaxy', coins: '1000–16999 koin', effect: 'Helper · Pesta Kemerdekaan / Roket Puncak Grand Finale.'}
  ]
}

const GENERIC_GUIDE: GameFeatureGuide = {
  summary: 'Game aktif di LivePlay menggunakan standar multi-game: kontrol sesi, TTS SQLite, simulator sosial (Like/Follow/Share/Gabung), dan pratinjau 9:16.',
  commands: [
    {trigger: 'Komentar Chat', effect: 'Diteruskan langsung ke engine game aktif sesuai aturan game.', note: 'Uji cepat di tab 6. Simulator & Pantau.'}
  ],
  autoFeatures: [
    {name: 'Suara Ucapan (TTS) & Cuaca', effect: 'Narasi suara neural/browser dan suasana latar.', when: 'Sepanjang sesi berjalan.', tabLabel: '5. Audio & Cuaca', targetTab: 'sound', statusOf: p => boolOn(p, 'tts', true)},
    {name: 'Jadwal Siklus LIVE', effect: 'Menjalankan ronde LIVE otomatis & Auto-End saat sepi.', when: 'Saat jadwal diaktifkan.', tabLabel: '2. Siaran LIVE', targetTab: 'broadcast', statusOf: () => 'always'}
  ],
  gifts: [
    {order: 1, gift: '6 Gift Berurutan', coins: '1–1000+ koin', effect: 'Seluruh gift tercatat di Daily Coin Ledger dan memicu efek 3D game.'}
  ]
}

export const LOG_DICTIONARY: readonly GuideLogItem[] = [
  {code: '[Animasi] drama:broth-fortune#2', meaning: 'Drama V5 "Ramalan Kuah" ke-#2 sedang tampil di panggung 3D (centong emas berayun).'},
  {code: '[Animasi] gift:rose', meaning: 'Animasi 3D Gift Rose sedang berjalan di layar /game.'},
  {code: '[VoiceRule] NIGHT_CONTEXT', meaning: 'Aturan suara malam (23:00–04:00 WIB) menyapa tim begadang saat chat/order/gift (tidak lagi menyela JOIN).'},
  {code: '[VoiceRule] COMEBACK', meaning: 'Menyapa penonton lama yang kembali mampir setelah ≥3 hari tidak muncul.'},
  {code: 'JOIN / JOIN_RETURN / JOIN_NEW', meaning: 'Sapaan penonton yang baru masuk room LIVE dari Bank Dialog SQLite S.A.N.J.U.N.G.'},
  {code: 'ORDER_ONE / ORDER_ACTIVE', meaning: 'Balasan cepat koki saat pesanan masuk dan saat mengantar pesanan ke meja.'},
  {code: 'SOFT_CTA:free / follow', meaning: 'Ajakan halus otomatis (ajak ketik perintah / follow) dengan rasio seimbang 3:1.'},
  {code: 'ROUTINE_SUMMARY / IDLE_FUN', meaning: 'Rekap santai like & porsi tiap ~55 detik / celotehan ringan saat warung sepi.'},
  {code: 'CHAT_GIMMICK', meaning: 'Balasan lucu koki saat penonton bercanda (utang, bon, diskon).'},
  {code: 'DRAMA_EVENT / MICRO_CHALLENGE', meaning: 'Ucapan pembuka, progres, menang, atau selesai untuk 3 Drama V5 & 7 Micro-Challenge.'},
  {code: 'VIP_ACCESS / VIP_EXIT', meaning: 'Sambutan kursi VIP saat dibuka gift dan pamitan saat waktu VIP selesai.'},
  {code: 'GIFT_CALLOUT / GIFT_SULTAN', meaning: 'Ucapan terima kasih / seruan heboh MC & Koki saat penonton mengirim gift.'},
  {code: '[Suasana] warung / hujan / malam', meaning: 'Suasana langit & suara ambient latar yang aktif (mode auto/manual & volume).'},
  {code: '[WS] Tersambung | klien 2', meaning: 'Jumlah layar yang terhubung (biasanya 1 = Pratinjau Dashboard, 2 = OBS / LIVE Studio).'}
]

export function getFeatureGuideForGame(gameId: string): GameFeatureGuide {
  if (gameId === 'warung-bakso') return WARUNG_BAKSO_GUIDE
  if (gameId === 'panjat-pinang') return PANJAT_PINANG_GUIDE
  return GENERIC_GUIDE
}
