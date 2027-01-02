import type {DatabaseSync} from 'node:sqlite'
import type {PanjatMcStyle} from './preset.ts'
import {isFypSafeText} from '../../packages/game-sdk/anti-static.ts'

export const PANJAT_DIALOGUE_CATEGORIES = [
  'MC_CALL',
  'MC_INTRO_RULES',
  'MC_ENTERTAIN_IDLE',
  'MC_BREAK',
  'MC_BREAK_COMMENTS',
  'MC_READ_COMMENT',
  'MC_CLIMB',
  'MC_CLIMB_NEAR',
  'MC_CLIMB_OIL',
  'MC_CLIMB_RIVAL',
  'MC_CLIFFHANGER',
  'MC_FAIL',
  'MC_WIN',
  'MC_VIP_WELCOME',
  'MC_FOMO_15S',
  'WARGA_SORAK',
  'SOFT_CTA',
  'JOIN_NEW',
  'JOIN_RETURNING',
  'GIFT_CALLOUT',
  'QUEUE_CUE_2ND',
  'QUEUE_CUE_3RD',
  'QUEUE_CUE_DUP'
] as const

export type PanjatDialogueCategory = (typeof PANJAT_DIALOGUE_CATEGORIES)[number]

export type PanjatDialogueRow = {
  id: string
  category: PanjatDialogueCategory
  speaker: 'chef' | 'customer'
  tone: PanjatMcStyle | 'any'
  template: string
  weight: number
}

const GAME_ID = 'panjat-pinang'

const SEED_ENTRIES: readonly PanjatDialogueRow[] = [
  {id: 'pp-mc_call-1', category: 'MC_CALL', speaker: 'chef', tone: 'any', template: '{username}, giliranmu. Ketik hadir atau tap layar dalam lima belas detik.', weight: 10},
  {id: 'pp-mc_call-2', category: 'MC_CALL', speaker: 'chef', tone: 'any', template: 'Panggilan untuk {username}. Silakan ketik hadir atau tap layar untuk mulai.', weight: 10},
  {id: 'pp-mc_call-3', category: 'MC_CALL', speaker: 'chef', tone: 'any', template: '{username}, sudah siap? Konfirmasi dengan ketik hadir atau tap layar sekarang.', weight: 10},
  // MC_INTRO_RULES (Penjelasan alur permainan 15 detik pertama & berkala — 6 variasi FYP-Safe)
  {id: 'pp-intro-01', category: 'MC_INTRO_RULES', speaker: 'chef', tone: 'heboh', template: 'Selamat datang di Lomba Panjat Pinang tujuh belasan! Ketik PINANG buat antre memanjat, tap layar atau ketik NAIK buat bantu dorong sampai puncak lima belas meter, atau ketik LICIN kalau mau iseng bikin melorot!', weight: 10},
  {id: 'pp-intro-02', category: 'MC_INTRO_RULES', speaker: 'chef', tone: 'santai', template: 'Halo warga! Cara mainnya gampang banget: ketik PINANG untuk daftar antre, lalu bantu dorong pemanjat dengan tap layar atau ketik NAIK biar tembus puncak lima belas meter!', weight: 10},
  {id: 'pp-intro-03', category: 'MC_INTRO_RULES', speaker: 'chef', tone: 'kompor', template: 'Arena Panjat Pinang resmi dibuka! Mau jadi juara? Ketik PINANG buat naik tiang, tap layar biar melesat ke atas, atau ketik LICIN buat ngerjain pemanjat sampai nyebur!', weight: 10},
  {id: 'pp-intro-04', category: 'MC_INTRO_RULES', speaker: 'chef', tone: 'heboh', template: 'Merdeka! Yuk ikut lomba Panjat Pinang bareng warga! Ketik PINANG untuk masuk antrean, ketik NAIK atau tap layar buat dorong pemanjat, dan ketik KAPUR untuk bersihkan oli tiang!', weight: 10},
  {id: 'pp-intro-05', category: 'MC_INTRO_RULES', speaker: 'chef', tone: 'santai', template: 'Baru mampir? Tenang, aturannya seru kok! Ketik PINANG supaya avatarmu ikut memanjat, lalu tap layar secepat mungkin atau ketik NAIK supaya cepat sampai puncak hadiah!', weight: 10},
  {id: 'pp-intro-06', category: 'MC_INTRO_RULES', speaker: 'chef', tone: 'kompor', template: 'Siap-siap adu seru di tiang pinang lima belas meter! Ketik PINANG buat daftar, bantu dorong pakai NAIK dan tap layar, atau gabung tim jahil ketik LICIN sekarang juga!', weight: 10},
  // MC_ENTERTAIN_IDLE (Fallback hiburan lokal saat AI Sidecar offline / sepi — 8 variasi FYP-Safe)
  {id: 'pp-entertain-01', category: 'MC_ENTERTAIN_IDLE', speaker: 'chef', tone: 'heboh', template: 'Jalan-jalan ke pasar beli ketupat, pulangnya mampir beli bakwan. Kalau tiang pinang sudah di depan mata, yuk rame-rame kita soraki bareng kawan!', weight: 10},
  {id: 'pp-entertain-02', category: 'MC_ENTERTAIN_IDLE', speaker: 'chef', tone: 'santai', template: 'Ngomong-ngomong, dulu waktu lomba tujuh belasan di kampung kalian, paling seru lomba panjat pinang, balap karung, atau makan kerupuk nih? Tulis di komentar ya!', weight: 10},
  {id: 'pp-entertain-03', category: 'MC_ENTERTAIN_IDLE', speaker: 'chef', tone: 'kompor', template: 'Beli es cendol di pinggir jalan, diminum siang rasanya segar. Tiang pinang hari ini licin bukan main, kira-kira siapa nih yang berani duluan jadi juara?', weight: 10},
  {id: 'pp-entertain-04', category: 'MC_ENTERTAIN_IDLE', speaker: 'chef', tone: 'santai', template: 'Tebak-tebakan santai dulu yuk! Lomba apa yang pesertanya naik rame-rame tapi pas jatuh malah ketawa bareng? Ya jelas Panjat Pinang tujuh belasan!', weight: 10},
  {id: 'pp-entertain-05', category: 'MC_ENTERTAIN_IDLE', speaker: 'chef', tone: 'heboh', template: 'Makan gorengan hangat pakai cabai rawit, duduk santai di pinggir lapangan. Ayo warga yang baru mampir, tulis asal kota kalian di komentar biar MC sapa!', weight: 10},
  {id: 'pp-entertain-06', category: 'MC_ENTERTAIN_IDLE', speaker: 'chef', tone: 'santai', template: 'Suasana lapangan kampung makin adem nih. Sambil santai, kalian tim yang suka bantu dorong sampai puncak atau tim yang hobi bikin pemanjat kepleset?', weight: 10},
  {id: 'pp-entertain-07', category: 'MC_ENTERTAIN_IDLE', speaker: 'chef', tone: 'kompor', template: 'Pergi ke warung membeli jamu, jamu diminum badan pun kuat. Itu tiang pinang sudah menantangmu, ayo tunjukkan siapa pemanjat paling hebat!', weight: 10},
  {id: 'pp-entertain-08', category: 'MC_ENTERTAIN_IDLE', speaker: 'chef', tone: 'heboh', template: 'Lomba tujuh belasan memang paling asyik kalau rame! Jangan malu-malu, sapa teman-teman di kolom komentar dan pilih jagoanmu hari ini!', weight: 10},
  {id: 'pp-mc_break-1', category: 'MC_BREAK', speaker: 'chef', tone: 'any', template: 'Kita istirahat sejenak. Belum follow? Follow akun ini untuk live berikutnya.', weight: 10},
  {id: 'pp-mc_break-2', category: 'MC_BREAK', speaker: 'chef', tone: 'any', template: 'Waktunya jeda lomba. Kalau belum follow, boleh follow agar bertemu lagi di live berikutnya.', weight: 10},
  {id: 'pp-mc_break-3', category: 'MC_BREAK', speaker: 'chef', tone: 'any', template: 'Istirahat dulu di lapangan kampung. Follow akun ini jika ingin mengikuti live berikutnya.', weight: 10},
  {id: 'pp-mc_break_comments-1', category: 'MC_BREAK_COMMENTS', speaker: 'chef', tone: 'any', template: 'Target tap belum tercapai. Kirim {target} komentar baru dari akun berbeda untuk lanjut.', weight: 10},
  {id: 'pp-mc_break_comments-2', category: 'MC_BREAK_COMMENTS', speaker: 'chef', tone: 'any', template: 'Sekarang sesi komentar. Kita tunggu {target} komentar baru dari penonton berbeda.', weight: 10},
  {id: 'pp-mc_break_comments-3', category: 'MC_BREAK_COMMENTS', speaker: 'chef', tone: 'any', template: 'Mari isi jeda dengan {target} komentar baru dari akun yang berbeda.', weight: 10},
  {id: 'pp-mc_read_comment-1', category: 'MC_READ_COMMENT', speaker: 'chef', tone: 'any', template: '{username} berkomentar. {comment}', weight: 10},
  {id: 'pp-mc_read_comment-2', category: 'MC_READ_COMMENT', speaker: 'chef', tone: 'any', template: 'Komentar dari {username}. {comment}', weight: 10},
  {id: 'pp-mc_read_comment-3', category: 'MC_READ_COMMENT', speaker: 'chef', tone: 'any', template: 'Kita baca komentar {username}. {comment}', weight: 10},

  // MC_FAIL (Jatuh ke lumpur — 10 variasi anti-loop)
  {id: 'pp-fail-01', category: 'MC_FAIL', speaker: 'chef', tone: 'heboh', template: 'Byur! {climber} nyebur ke kolam lumpur gara-gara {by}! Siapa berani gantiin?', weight: 10},
  {id: 'pp-fail-02', category: 'MC_FAIL', speaker: 'chef', tone: 'kompor', template: 'Waduh licin banget! {climber} melorot bebas kena {by}, langsung mandi lumpur!', weight: 10},
  {id: 'pp-fail-03', category: 'MC_FAIL', speaker: 'chef', tone: 'santai', template: 'Sayang sekali {climber} terpeleset karena {by}, ayo giliran berikutnya bersiap!', weight: 10},
  {id: 'pp-fail-04', category: 'MC_FAIL', speaker: 'chef', tone: 'heboh', template: 'Plung! Bebek karet sampai kaget lihat {climber} jatuh gara-gara {by}!', weight: 10},
  {id: 'pp-fail-05', category: 'MC_FAIL', speaker: 'chef', tone: 'kompor', template: 'Oli menang lagi! {climber} tumbang kena {by}, tim penjahil sorak-sorak nih!', weight: 10},
  {id: 'pp-fail-06', category: 'MC_FAIL', speaker: 'chef', tone: 'heboh', template: 'Aduh! Pegangan {climber} lepas kena {by}, langsung mendarat mulus di lumpur!', weight: 10},
  {id: 'pp-fail-07', category: 'MC_FAIL', speaker: 'chef', tone: 'heboh', template: 'Cipratan lumpur ke mana-mana! {climber} gagal bertahan dari {by}, yuk lanjut ronde baru!', weight: 10},
  {id: 'pp-fail-08', category: 'MC_FAIL', speaker: 'chef', tone: 'kompor', template: 'Wah {climber} kepleset mulus kena {by}! Tiang pinang hari ini ganas banget!', weight: 10},
  {id: 'pp-fail-09', category: 'MC_FAIL', speaker: 'chef', tone: 'santai', template: 'Belum rezeki {climber}, {by} bikin tiang terlalu licin. Semangat buat peserta selanjutnya!', weight: 10},
  {id: 'pp-fail-10', category: 'MC_FAIL', speaker: 'chef', tone: 'any', template: 'Gubrak! {climber} ikut berenang di kolam tujuh belasan gara-gara {by}!', weight: 10},

  // MC_WIN (Juara Puncak 15m)
  {id: 'pp-win-01', category: 'MC_WIN', speaker: 'chef', tone: 'heboh', template: 'Merdeka! {climber} tembus puncak 15 meter dan bawa pulang {prize}!', weight: 10},
  {id: 'pp-win-02', category: 'MC_WIN', speaker: 'chef', tone: 'heboh', template: 'Luar biasa {climber}! Taklukkan tiang oli, resmi jadi juara tujuh belasan bawa {prize}!', weight: 10},
  {id: 'pp-win-03', category: 'MC_WIN', speaker: 'chef', tone: 'santai', template: 'Selamat buat {climber}! Akhirnya puncak 15 meter ditaklukkan, hadiah {prize} meluncur!', weight: 10},
  {id: 'pp-win-04', category: 'MC_WIN', speaker: 'chef', tone: 'kompor', template: 'Gokil {climber}! Tim oli gagal total, puncak 15 meter dikuasai dan {prize} resmi diamankan!', weight: 10},

  // MC_CLIFFHANGER (Bergelantungan 1 tangan)
  {id: 'pp-cliff-01', category: 'MC_CLIFFHANGER', speaker: 'chef', tone: 'heboh', template: 'Bahaya! {climber} gelantungan satu tangan! Cepat ketik NAIK rame-rame!', weight: 10},
  {id: 'pp-cliff-02', category: 'MC_CLIFFHANGER', speaker: 'chef', tone: 'kompor', template: 'Aduh {climber} nyaris nyebur! Tim penolong mana suaranya, ketik NAIK sekarang!', weight: 10},
  {id: 'pp-cliff-03', category: 'MC_CLIFFHANGER', speaker: 'chef', tone: 'heboh', template: 'Detik-detik genting! Cengkeraman {climber} tinggal satu tangan, bantu ketik NAIK sekarang!', weight: 10},
  {id: 'pp-cliff-04', category: 'MC_CLIFFHANGER', speaker: 'chef', tone: 'santai', template: 'Tahan {climber}! Teman-teman bantu ketik NAIK tiga kali biar selamat!', weight: 10},

  // MC_FOMO_15S (15 detik terakhir batas waktu giliran)
  {id: 'pp-fomo-01', category: 'MC_FOMO_15S', speaker: 'chef', tone: 'heboh', template: '15 detik terakhir buat {climber}! Ayo ketik NAIK rame-rame sebelum waktu habis!', weight: 10},
  {id: 'pp-fomo-02', category: 'MC_FOMO_15S', speaker: 'chef', tone: 'kompor', template: 'Waktu tinggal 15 detik lagi {climber}! Gas pol naik sekarang atau langsung nyebur!', weight: 10},
  {id: 'pp-fomo-03', category: 'MC_FOMO_15S', speaker: 'chef', tone: 'santai', template: 'Perhatian, sisa 15 detik untuk {climber} di tiang! Yuk bantu dorong sampai puncak!', weight: 10},
  {id: 'pp-fomo-04', category: 'MC_FOMO_15S', speaker: 'chef', tone: 'heboh', template: 'Hitungan mundur dimulai! 15 detik penentuan nasib {climber} menuju puncak!', weight: 10},

  // MC_VIP_WELCOME (VIP masuk bundaran / kudeta Sultan)
  {id: 'pp-vip-01', category: 'MC_VIP_WELCOME', speaker: 'chef', tone: 'heboh', template: 'Hormat! Sultan {username} resmi duduk di bundaran VIP bermahkota, siap salip antrean!', weight: 10},
  {id: 'pp-vip-02', category: 'MC_VIP_WELCOME', speaker: 'chef', tone: 'kompor', template: 'Minggir semua! {username} ambil takhta Sultan baru dan dapat perisai anti-oli!', weight: 10},
  {id: 'pp-vip-03', category: 'MC_VIP_WELCOME', speaker: 'chef', tone: 'santai', template: 'Terima kasih {username}, selamat datang di barisan VIP bundaran! Silakan komentar buat sorak!', weight: 10},
  {id: 'pp-vip-04', category: 'MC_VIP_WELCOME', speaker: 'chef', tone: 'heboh', template: 'Geger tujuh belasan! {username} rebut mahkota Sultan dari posisi teratas!', weight: 10},

  // SOFT_CTA (Ajakan main alami 17-an — 8 variasi)
  {id: 'pp-cta-01', category: 'SOFT_CTA', speaker: 'chef', tone: 'heboh', template: 'Ayo semua ikut meramaikan lomba! Ketik NAIK bantu dorong, atau LICIN bikin melorot!', weight: 10},
  {id: 'pp-cta-02', category: 'SOFT_CTA', speaker: 'chef', tone: 'kompor', template: 'Kamu tim penolong atau tim jahil? Ketik NAIK buat dorong, atau LICIN buat siram oli sekarang!', weight: 10},
  {id: 'pp-cta-03', category: 'SOFT_CTA', speaker: 'chef', tone: 'santai', template: 'Mau ikut manjat tiang pinang? Langsung ketik PINANG di komentar ya, gratis buat semua!', weight: 10},
  {id: 'pp-cta-04', category: 'SOFT_CTA', speaker: 'chef', tone: 'heboh', template: 'Suasana makin seru! Ketik KAPUR buat bersihkan tiang menuju puncak lima belas meter!', weight: 10},
  {id: 'pp-cta-05', category: 'SOFT_CTA', speaker: 'chef', tone: 'kompor', template: 'Tiang mulai licin nih! Ketik KAPUR buat bersihin oli atau ketik JOGET biar warga bersorak!', weight: 10},
  {id: 'pp-cta-06', category: 'SOFT_CTA', speaker: 'chef', tone: 'santai', template: 'Yang baru mampir boleh langsung ketik angka satu sampai enam sesuai papan aksi di layar!', weight: 10},
  {id: 'pp-cta-07', category: 'SOFT_CTA', speaker: 'chef', tone: 'heboh', template: 'Siapa yang mau giliran berikutnya? Ketik PINANG atau angka satu biar masuk daftar pemanjat!', weight: 10},
  {id: 'pp-cta-08', category: 'SOFT_CTA', speaker: 'chef', tone: 'any', template: 'Lomba tujuh belasan jalan terus! Mau bantu dorong atau bikin hujan badai, tinggal ketik di komentar!', weight: 10},

  // MC_CLIMB (Fokus pemanjat aktif — 8 variasi)
  {id: 'pp-climb-01', category: 'MC_CLIMB', speaker: 'chef', tone: 'heboh', template: 'Ayo bantu {climber} yang lagi di {height} meter! Ketik NAIK bareng-bareng biar makin ngebut!', weight: 10},
  {id: 'pp-climb-02', category: 'MC_CLIMB', speaker: 'chef', tone: 'kompor', template: 'Hati-hati {climber}, kadar oli sudah {oil} persen! Pendukung {climber} ayo ketik NAIK sekarang!', weight: 10},
  {id: 'pp-climb-03', category: 'MC_CLIMB', speaker: 'chef', tone: 'santai', template: 'Mantap langkah {climber} di {height} meter! Penonton yuk dukung {climber} menuju puncak!', weight: 10},
  {id: 'pp-climb-04', category: 'MC_CLIMB', speaker: 'chef', tone: 'heboh', template: 'Ayo dorong {climber} terus! Ketik NAIK atau KAPUR biar {climber} makin mantap di tiang!', weight: 10},
  {id: 'pp-climb-05', category: 'MC_CLIMB', speaker: 'chef', tone: 'heboh', template: 'Pelan tapi pasti, {climber} sudah menembus {height} meter! Bisa sampai puncak nggak nih?', weight: 10},
  {id: 'pp-climb-06', category: 'MC_CLIMB', speaker: 'chef', tone: 'kompor', template: 'Warga desa tegang lihat {climber} di {height} meter! Tim penolong lawan tim oli makin panas!', weight: 10},
  {id: 'pp-climb-07', category: 'MC_CLIMB', speaker: 'chef', tone: 'santai', template: 'Keren konsistensi {climber} di ketinggian {height} meter, tinggal jaga keseimbangan dari oli!', weight: 10},
  {id: 'pp-climb-08', category: 'MC_CLIMB', speaker: 'chef', tone: 'any', template: 'Lanjut {climber}! Sudah {height} meter, sorakan warga bikin tiang pinang makin meriah!', weight: 10},

  // MC_CLIMB_NEAR (Pemanjat >= 10m — 6 variasi)
  {id: 'pp-near-01', category: 'MC_CLIMB_NEAR', speaker: 'chef', tone: 'heboh', template: 'Sedikit lagi {climber} sudah {height} meter! Ayo bantu {climber} ketik NAIK biar tembus puncak!', weight: 10},
  {id: 'pp-near-02', category: 'MC_CLIMB_NEAR', speaker: 'chef', tone: 'kompor', template: 'Puncak 15 meter di depan mata {climber}! Pendukung {climber} ayo gas NAIK, atau tim jahil mau siram LICIN sekarang?', weight: 10},
  {id: 'pp-near-03', category: 'MC_CLIMB_NEAR', speaker: 'chef', tone: 'santai', template: 'Keren banget {climber} tembus {height} meter! Sedikit lagi bisa bawa pulang hadiah puncak!', weight: 10},
  {id: 'pp-near-04', category: 'MC_CLIMB_NEAR', speaker: 'chef', tone: 'heboh', template: 'Jantung berdebar! {climber} sudah {height} meter, bendera merah putih tinggal sejengkal lagi!', weight: 10},
  {id: 'pp-near-05', category: 'MC_CLIMB_NEAR', speaker: 'chef', tone: 'kompor', template: 'Awas {climber} di {height} meter! Jangan sampai melorot di detik-detik terakhir!', weight: 10},
  {id: 'pp-near-06', category: 'MC_CLIMB_NEAR', speaker: 'chef', tone: 'any', template: 'Luar biasa {climber}, {height} meter! Satu dorongan lagi menuju gelar juara tujuh belasan!', weight: 10},

  // MC_CLIMB_OIL (Kadar Oli >= 30% — 6 variasi)
  {id: 'pp-oil-01', category: 'MC_CLIMB_OIL', speaker: 'chef', tone: 'heboh', template: 'Waduh tiang licin {oil} persen! Bantu {climber} ketik KAPUR sebelum melorot ke lumpur!', weight: 10},
  {id: 'pp-oil-02', category: 'MC_CLIMB_OIL', speaker: 'chef', tone: 'kompor', template: 'Oli makin tebal {oil} persen! Kasihan {climber} hampir kepleset, ayo ketik KAPUR sekarang!', weight: 10},
  {id: 'pp-oil-03', category: 'MC_CLIMB_OIL', speaker: 'chef', tone: 'santai', template: 'Tiang agak licin nih {oil} persen, yuk teman-teman bantu {climber} lap oli dengan ketik KAPUR!', weight: 10},
  {id: 'pp-oil-04', category: 'MC_CLIMB_OIL', speaker: 'chef', tone: 'heboh', template: 'Kilau oli sudah {oil} persen! {climber} butuh taburan kapur darurat dari penonton!', weight: 10},
  {id: 'pp-oil-05', category: 'MC_CLIMB_OIL', speaker: 'chef', tone: 'kompor', template: 'Tim oli lagi beraksi, licin tembus {oil} persen! Sanggup nggak {climber} bertahan?', weight: 10},
  {id: 'pp-oil-06', category: 'MC_CLIMB_OIL', speaker: 'chef', tone: 'any', template: 'Hati-hati {climber}, oli {oil} persen bikin cengkeraman goyah! Ketik angka empat buat tabur kapur!', weight: 10},

  // MC_CLIMB_RIVAL (Ada VIP menunggu di bundaran!)
  {id: 'pp-rival-01', category: 'MC_CLIMB_RIVAL', speaker: 'chef', tone: 'kompor', template: 'Ayo bantu {climber} bertahan! Di bawah sudah ada VIP {vipName} bermahkota siap ambil alih tiang!', weight: 10},
  {id: 'pp-rival-02', category: 'MC_CLIMB_RIVAL', speaker: 'chef', tone: 'heboh', template: 'Sultan {vipName} sudah sorak di bundaran! Pendukung {climber} ayo bantu ketik NAIK sebelum digeser!', weight: 10},
  {id: 'pp-rival-03', category: 'MC_CLIMB_RIVAL', speaker: 'chef', tone: 'santai', template: 'Semangat {climber}, ada {vipName} di antrean VIP menunggu giliran! Yuk bantu {climber} sampai puncak!', weight: 10},

  // WARGA_SORAK (Suara 2 - Warga Desa — 10 variasi)
  {id: 'pp-warga-01', category: 'WARGA_SORAK', speaker: 'customer', tone: 'any', template: 'Ayo bang naik terus! Jangan mau kalah sama oli!', weight: 10},
  {id: 'pp-warga-02', category: 'WARGA_SORAK', speaker: 'customer', tone: 'any', template: 'Wahaha nyebur ke lumpur! Bebeknya sampai loncat!', weight: 10},
  {id: 'pp-warga-03', category: 'WARGA_SORAK', speaker: 'customer', tone: 'any', template: 'Hore merdeka! Keren banget juara puncak tujuh belasan!', weight: 10},
  {id: 'pp-warga-04', category: 'WARGA_SORAK', speaker: 'customer', tone: 'any', template: 'Wih ada Sultan VIP baru di bundaran! Keren mahkotanya!', weight: 10},
  {id: 'pp-warga-05', category: 'WARGA_SORAK', speaker: 'customer', tone: 'any', template: 'Licin banget tiangnya, kasih kapur dong warga!', weight: 10},
  {id: 'pp-warga-06', category: 'WARGA_SORAK', speaker: 'customer', tone: 'any', template: 'Gas terus! Sedikit lagi sampai atas, semangat!', weight: 10},
  {id: 'pp-warga-07', category: 'WARGA_SORAK', speaker: 'customer', tone: 'any', template: 'Seru banget lomba tahun ini, bikin deg-degan!', weight: 10},
  {id: 'pp-warga-08', category: 'WARGA_SORAK', speaker: 'customer', tone: 'any', template: 'Awas kepleset bang, pegangan yang erat ya!', weight: 10},
  {id: 'pp-warga-09', category: 'WARGA_SORAK', speaker: 'customer', tone: 'any', template: 'Warga sekampung ikut nonton nih, ayo buktikan bisa puncak!', weight: 10},
  {id: 'pp-warga-10', category: 'WARGA_SORAK', speaker: 'customer', tone: 'any', template: 'Mantap jiwa, tiang pinangnya goyang-goyang seru!', weight: 10},

  // S27 + S31-02: JOIN_NEW (12 variasi), JOIN_RETURNING (12 variasi) & QUEUE_CUE (100% FYP-Safe, SQLite LRU)
  {id: 'pp-join-new-01', category: 'JOIN_NEW', speaker: 'chef', tone: 'santai', template: 'Selamat datang {username} di arena tujuh belasan! Boleh langsung ketik PINANG buat ikut antre!', weight: 10},
  {id: 'pp-join-new-02', category: 'JOIN_NEW', speaker: 'chef', tone: 'heboh', template: 'Halo {username} baru mampir! Yuk ikut seru-seruan, ketik NAIK buat bantu dorong atau LICIN buat jahil!', weight: 10},
  {id: 'pp-join-new-03', category: 'JOIN_NEW', speaker: 'chef', tone: 'kompor', template: 'Wih ada {username} baru datang! Berani nggak nih menaklukkan tiang licin lima belas meter? Ketik PINANG!', weight: 10},
  {id: 'pp-join-new-04', category: 'JOIN_NEW', speaker: 'chef', tone: 'heboh', template: 'Selamat datang di lapangan kampung, {username}! Suasana lagi ramai, ayo ikut meriahkan lomba!', weight: 10},
  {id: 'pp-join-new-05', category: 'JOIN_NEW', speaker: 'chef', tone: 'santai', template: 'Halo {username}, salam kenal dari panggung tujuh belasan! Duduk santai dulu atau langsung ketik PINANG ya!', weight: 10},
  {id: 'pp-join-new-06', category: 'JOIN_NEW', speaker: 'chef', tone: 'kompor', template: 'Eits {username} baru merapat! Tim bantu dorong NAIK atau tim jahil siram LICIN nih?', weight: 10},
  {id: 'pp-join-new-07', category: 'JOIN_NEW', speaker: 'chef', tone: 'heboh', template: 'Merdeka {username}! Senang banget kamu mampir ke arena panjat pinang hari ini!', weight: 10},
  {id: 'pp-join-new-08', category: 'JOIN_NEW', speaker: 'chef', tone: 'santai', template: 'Selamat bergabung {username}! Hadiah puncak masih menggantung, bebas ikut antre kapan saja!', weight: 10},
  {id: 'pp-join-new-09', category: 'JOIN_NEW', speaker: 'chef', tone: 'kompor', template: 'Nah {username} datang pas banget! Tiangnya lagi licin, ayo bantu tabur KAPUR atau ikut antre PINANG!', weight: 10},
  {id: 'pp-join-new-10', category: 'JOIN_NEW', speaker: 'chef', tone: 'heboh', template: 'Hore ada pendatang baru {username}! Warga kampung langsung sorak menyambut kamu nih!', weight: 10},
  {id: 'pp-join-new-11', category: 'JOIN_NEW', speaker: 'chef', tone: 'santai', template: 'Hai {username}, makasih sudah singgah! Boleh tulis PINANG di kolom komentar kalau mau coba naik tiang!', weight: 10},
  {id: 'pp-join-new-12', category: 'JOIN_NEW', speaker: 'chef', tone: 'kompor', template: 'Wah {username} baru masuk! Kira-kira kuat nggak nih naik sampai puncak tanpa nyebur ke lumpur?', weight: 10},

  {id: 'pp-join-ret-01', category: 'JOIN_RETURNING', speaker: 'chef', tone: 'heboh', template: 'Wah {username} balik lagi meramaikan lomba! Siap taklukkan puncak lima belas meter hari ini?', weight: 10},
  {id: 'pp-join-ret-02', category: 'JOIN_RETURNING', speaker: 'chef', tone: 'santai', template: 'Halo sobat lama {username}, senang banget ketemu lagi di tiang pinang!', weight: 10},
  {id: 'pp-join-ret-03', category: 'JOIN_RETURNING', speaker: 'chef', tone: 'kompor', template: 'Nah {username} kembali lagi! Kali ini mau balas dendam ke puncak atau mau jahilin pemanjat lain?', weight: 10},
  {id: 'pp-join-ret-04', category: 'JOIN_RETURNING', speaker: 'chef', tone: 'heboh', template: 'Wih langganan arena hadir lagi! Selamat datang kembali {username}, panggung langsung makin meriah!', weight: 10},
  {id: 'pp-join-ret-05', category: 'JOIN_RETURNING', speaker: 'chef', tone: 'santai', template: 'Asyik ketemu {username} lagi di sesi kali ini! Semoga hari ini hoki bawa pulang hadiah puncak!', weight: 10},
  {id: 'pp-join-ret-06', category: 'JOIN_RETURNING', speaker: 'chef', tone: 'kompor', template: 'Awas warga, jagoan lama {username} sudah balik! Langsung ketik PINANG buat unjuk gigi lagi!', weight: 10},
  {id: 'pp-join-ret-07', category: 'JOIN_RETURNING', speaker: 'chef', tone: 'heboh', template: 'Halo lagi {username}! Bebek karet di kolam lumpur sampai hafal sama semangatmu!', weight: 10},
  {id: 'pp-join-ret-08', category: 'JOIN_RETURNING', speaker: 'chef', tone: 'santai', template: 'Terima kasih sudah mampir lagi {username}! Yuk nikmati suasana kampung tujuh belasan bareng warga!', weight: 10},
  {id: 'pp-join-ret-09', category: 'JOIN_RETURNING', speaker: 'chef', tone: 'kompor', template: 'Waduh {username} datang lagi! Pemanjat yang di tiang siap-siap, bakal dibantu NAIK atau disiram LICIN nih?', weight: 10},
  {id: 'pp-join-ret-10', category: 'JOIN_RETURNING', speaker: 'chef', tone: 'heboh', template: 'Keren banget {username} setia mampir! Ayo gas lagi, tiang pinang sudah menunggumu!', weight: 10},
  {id: 'pp-join-ret-11', category: 'JOIN_RETURNING', speaker: 'chef', tone: 'santai', template: 'Selamat datang kembali {username}, senang lihat wajah familiar di lapangan kampung!', weight: 10},
  {id: 'pp-join-ret-12', category: 'JOIN_RETURNING', speaker: 'chef', tone: 'kompor', template: 'Eh {username} nongol lagi! Giliran kali ini jangan sampai kepleset oli ya, yuk ketik PINANG!', weight: 10},
  {id: 'pp-qcue-2nd-01', category: 'QUEUE_CUE_2ND', speaker: 'chef', tone: 'heboh', template: 'Asyik {username} ikut antre lagi buat balas dendam di tiang! Semangat ronde ke {attempt}!', weight: 10},
  {id: 'pp-qcue-2nd-02', category: 'QUEUE_CUE_2ND', speaker: 'chef', tone: 'santai', template: 'Mantap {username} masuk barisan lagi! Semoga giliran kali ini tembus puncak!', weight: 10},
  {id: 'pp-qcue-3rd-01', category: 'QUEUE_CUE_3RD', speaker: 'chef', tone: 'heboh', template: 'Luar biasa semangatnya {username}, sudah antre ke {attempt}! Warga desa ikut sorak!', weight: 10},
  {id: 'pp-qcue-3rd-02', category: 'QUEUE_CUE_3RD', speaker: 'chef', tone: 'kompor', template: 'Wih {username} pantang menyerah di ronde ke {attempt}! Jalur VIP bundaran juga selalu terbuka kalau mau salip!', weight: 10},
  {id: 'pp-qcue-dup-01', category: 'QUEUE_CUE_DUP', speaker: 'chef', tone: 'santai', template: 'Sabar ya {username}, namamu sudah aman di daftar antrean pemanjat!', weight: 10},
  {id: 'pp-qcue-dup-02', category: 'QUEUE_CUE_DUP', speaker: 'chef', tone: 'heboh', template: 'Tenang {username}, posisimu sudah tercatat di antrean! Sambil nunggu boleh bantu ketik NAIK!', weight: 10},
  // S32-03: GIFT_CALLOUT (12 variasi FYP-Safe lintas 3 gaya MC, SQLite LRU)
  {id: 'pp-gift-01', category: 'GIFT_CALLOUT', speaker: 'chef', tone: 'heboh', template: 'Wah mantap banget {username} kirim {gift}! Warga lapangan langsung heboh bersorak!', weight: 10},
  {id: 'pp-gift-02', category: 'GIFT_CALLOUT', speaker: 'chef', tone: 'santai', template: 'Terima kasih banyak {username} atas {gift}-nya! Suasana tujuh belasan makin meriah!', weight: 10},
  {id: 'pp-gift-03', category: 'GIFT_CALLOUT', speaker: 'chef', tone: 'kompor', template: 'Eits {username} turun tangan kirim {gift}! Tiang pinang langsung bergetar kencang!', weight: 10},
  {id: 'pp-gift-04', category: 'GIFT_CALLOUT', speaker: 'chef', tone: 'heboh', template: 'Luar biasa {username} hadirkan {gift} di arena! Penonton langsung tepuk tangan meriah!', weight: 10},
  {id: 'pp-gift-05', category: 'GIFT_CALLOUT', speaker: 'chef', tone: 'santai', template: 'Apresiasi hangat buat {username} dengan {gift}-nya! Semoga harimu penuh keberuntungan!', weight: 10},
  {id: 'pp-gift-06', category: 'GIFT_CALLOUT', speaker: 'chef', tone: 'kompor', template: 'Waduh {username} bikin geger panggung pakai {gift}! Pemanjat di atas siap-siap kaget!', weight: 10},
  {id: 'pp-gift-07', category: 'GIFT_CALLOUT', speaker: 'chef', tone: 'heboh', template: 'Keren pol {username} lempar {gift} ke lapangan kampung! Makin seru lombanya!', weight: 10},
  {id: 'pp-gift-08', category: 'GIFT_CALLOUT', speaker: 'chef', tone: 'santai', template: 'Hatur nuhun {username} sudah berbagi {gift}! Lapangan desa jadi makin hangat dan ceria!', weight: 10},
  {id: 'pp-gift-09', category: 'GIFT_CALLOUT', speaker: 'chef', tone: 'kompor', template: 'Nah ini dia {username} pamer aksi lewat {gift}! Siapa lagi yang siap bikin kejutan di tiang?', weight: 10},
  {id: 'pp-gift-10', category: 'GIFT_CALLOUT', speaker: 'chef', tone: 'heboh', template: 'Hore! {username} nyalakan semangat tujuh belasan dengan {gift}! Merdeka!', weight: 10},
  {id: 'pp-gift-11', category: 'GIFT_CALLOUT', speaker: 'chef', tone: 'santai', template: 'Terima kasih {username} untuk {gift} spesialnya! Warga kampung ikut tersenyum lebar!', weight: 10},
  {id: 'pp-gift-12', category: 'GIFT_CALLOUT', speaker: 'chef', tone: 'kompor', template: 'Gokil {username} kasih kejutan {gift}! Peta persaingan di tiang langsung berubah drastis!', weight: 10}
]

const villageOpeners = [
  'Umbul-umbul berkibar.', 'Warga bersorak dari tepi lapangan.',
  'Lampion bergoyang di gapura.', 'Lapangan kampung ikut meriah.',
  'Bendera merah putih melambai.', 'Penonton menatap ke arah tiang.'
] as const
const villageEndings: Partial<Record<PanjatDialogueCategory, readonly string[]>> = {
  SOFT_CTA: ['Giliran manjat masih terbuka.', 'Hadiah puncak masih menunggu.', 'Lomba tujuh belasan berlanjut.'],
  MC_CLIMB: ['{climber} kini di {height} meter.', 'Langkah {climber} mencapai {height} meter.', '{climber} menjaga pijakan di {height} meter.'],
  MC_CLIMB_NEAR: ['{climber} dekat puncak pada {height} meter.', 'Di {height} meter, {climber} mendekati hadiah.', 'Sedikit lagi untuk {climber} di {height} meter.'],
  MC_CLIMB_OIL: ['{climber} menghadapi oli {oil} persen.', 'Oli {oil} persen, {climber} cari pijakan.', 'Cengkeraman {climber} diuji oli {oil} persen.'],
  MC_CLIMB_RIVAL: ['{vipName} menanti giliran saat {climber} di tiang.', 'Di bawah {climber}, {vipName} sudah bersiap.'],
  WARGA_SORAK: ['Seru sekali lombanya!', 'Hore, meriah sekali!', 'Wah, ikut deg-degan!']
}
const villageSeeds = Object.entries(villageEndings).flatMap(([category, endings]): PanjatDialogueRow[] =>
  villageOpeners.flatMap((opening, i) => endings.map((ending, j) => ({
    id: `pp-village-${category.toLowerCase()}-${i}-${j}`,
    category: category as PanjatDialogueCategory,
    speaker: category === 'WARGA_SORAK' ? 'customer' : 'chef',
    tone: 'any',
    template: `${opening} ${ending}`,
    weight: 10
  })))
)

function fillSlots(template: string, slots: Record<string, string | number | undefined>): string {
  const withAlias: Record<string, string | number | undefined> = {
    ...slots,
    name: slots.name ?? slots.username ?? slots.climber,
    username: slots.username ?? slots.name ?? slots.climber,
    climber: slots.climber ?? slots.username ?? slots.name
  }
  return template.replace(/\{(\w+)\}/g, (_, k: string) => {
    const val = withAlias[k]
    return val === undefined || val === '' ? '' : String(val)
  }).replace(/\s{2,}/g, ' ').trim()
}

/**
 * Database S.A.N.J.U.N.G. khusus Panjat Pinang 3D (SQLite `dialogue_entries`, `game_id = 'panjat-pinang'`):
 * - Menyimpan 65+ bank kalimat 17-an secara persisten tanpa mengganggu baris milik `warung-bakso`.
 * - Anti-jenuh LRU 12 ID terakhir per kategori + fallback lintas-tone agar tidak terjebak loop audio.
 */
export function createPanjatDialogueStore(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS dialogue_entries (
      game_id TEXT NOT NULL, id TEXT NOT NULL, category TEXT NOT NULL,
      sub_intent TEXT NOT NULL, speaker TEXT NOT NULL, tone TEXT NOT NULL,
      room_band TEXT NOT NULL, template TEXT NOT NULL, reply_template TEXT,
      weight INTEGER NOT NULL, cooldown_sec INTEGER NOT NULL,
      enabled INTEGER NOT NULL, source TEXT NOT NULL,
      PRIMARY KEY (game_id, id)
    );
    CREATE INDEX IF NOT EXISTS dialogue_entries_category ON dialogue_entries(game_id, category, enabled);
  `)

  const insertSeed = db.prepare(`
    INSERT OR IGNORE INTO dialogue_entries
      (game_id, id, category, sub_intent, speaker, tone, room_band, template, reply_template, weight, cooldown_sec, enabled, source)
    VALUES (?, ?, ?, 'default', ?, ?, 'any', ?, NULL, ?, 12, 1, 'seed')
  `)
  const syncSeed = db.prepare(`UPDATE dialogue_entries SET template=?, tone=?, speaker=? WHERE game_id=? AND id=? AND source='seed'`)
  db.exec('BEGIN')
  try {
    for (const e of [...SEED_ENTRIES, ...villageSeeds]) {
      insertSeed.run(GAME_ID, e.id, e.category, e.speaker, e.tone, e.template, e.weight)
      syncSeed.run(e.template, e.tone, e.speaker, GAME_ID, e.id)
    }
    db.exec('COMMIT')
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }

  const recentByCat = new Map<PanjatDialogueCategory, string[]>()

  function list(category: PanjatDialogueCategory): PanjatDialogueRow[] {
    const rows = db.prepare(
      `SELECT id, category, speaker, tone, template, weight
       FROM dialogue_entries WHERE game_id=? AND category=? AND enabled=1 ORDER BY id`
    ).all(GAME_ID, category) as Array<Record<string, unknown>>
    return rows.map(r => ({
      id: String(r.id),
      category: r.category as PanjatDialogueCategory,
      speaker: (r.speaker === 'customer' ? 'customer' : 'chef') as 'chef' | 'customer',
      tone: String(r.tone) as PanjatDialogueRow['tone'],
      template: String(r.template),
      weight: Number(r.weight) || 10
    }))
  }

  function count(): number {
    const row = db.prepare(`SELECT COUNT(*) AS c FROM dialogue_entries WHERE game_id=? AND enabled=1`).get(GAME_ID) as {c?: number} | undefined
    return Number(row?.c ?? 0)
  }

  function pick(
    category: PanjatDialogueCategory,
    slots: Record<string, string | number | undefined> = {},
    preferredTone: PanjatMcStyle = 'heboh'
  ): {id: string; category: PanjatDialogueCategory; speaker: 'chef' | 'customer'; text: string} | null {
    const all = list(category)
    if (!all.length) return null
    const recent = recentByCat.get(category) ?? []
    const fresh = all.filter(r => !recent.includes(r.id))
    const pool = fresh.length ? fresh : all.filter(r => r.id !== recent[recent.length - 1])
    const candidates = pool.length ? pool : all
    const toneMatched = candidates.filter(r => r.tone === preferredTone || r.tone === 'any')
    // Prioritaskan fresh lintas-tone jika kandidat sesuai tone menipis (mencegah loop 2 kalimat)
    const finalPool = toneMatched.length >= 2 ? toneMatched : candidates
    const chosen = finalPool[Math.floor(Math.random() * finalPool.length)] ?? finalPool[0]
    const nextRecent = [...recent.filter(id => id !== chosen.id), chosen.id].slice(-12)
    recentByCat.set(category, nextRecent)
    return {
      id: chosen.id,
      category,
      speaker: chosen.speaker,
      text: fillSlots(chosen.template, slots)
    }
  }

  function listAll(category?: PanjatDialogueCategory) {
    const rows = (category
      ? db.prepare(`SELECT id, category, sub_intent, speaker, tone, template, reply_template, weight, enabled, source FROM dialogue_entries WHERE game_id=? AND category=? ORDER BY id`).all(GAME_ID, category)
      : db.prepare(`SELECT id, category, sub_intent, speaker, tone, template, reply_template, weight, enabled, source FROM dialogue_entries WHERE game_id=? ORDER BY category, id`).all(GAME_ID)
    ) as Array<Record<string, unknown>>
    return rows.map(r => ({
      id: String(r.id),
      category: r.category as PanjatDialogueCategory,
      subIntent: String(r.sub_intent ?? 'default'),
      speaker: (r.speaker === 'customer' ? 'customer' : 'chef') as 'chef' | 'customer',
      tone: String(r.tone) as PanjatDialogueRow['tone'],
      template: String(r.template),
      ...(typeof r.reply_template === 'string' ? {replyTemplate: r.reply_template} : {}),
      weight: Number(r.weight) || 10,
      enabled: Number(r.enabled) === 1,
      source: String(r.source ?? 'seed')
    }))
  }

  function setEnabled(id: string, enabled: boolean): boolean {
    const res = db.prepare(`UPDATE dialogue_entries SET enabled=? WHERE game_id=? AND id=?`).run(enabled ? 1 : 0, GAME_ID, id)
    return Number(res.changes ?? 0) > 0
  }

  function addCustom(entry: {id: string; category: string; subIntent?: string; speaker?: string; tone?: string; template: string; replyTemplate?: string; weight?: number}, opts?: {allowBanned?: boolean}): void {
    const id = String(entry.id ?? '').trim()
    const category = String(entry.category ?? '').trim() as PanjatDialogueCategory
    const template = String(entry.template ?? '').trim()
    const weight = Number(entry.weight ?? 10)
    if (!/^[a-zA-Z0-9_-]{3,48}$/.test(id)) throw new Error('ID tidak valid')
    if (!PANJAT_DIALOGUE_CATEGORIES.includes(category)) throw new Error(`Kategori "${category}" tidak dikenal`)
    if (!template || template.length > 120) throw new Error('Kalimat kosong atau melebihi 120 karakter')
    if (!opts?.allowBanned && !isFypSafeText(template)) throw new Error('Mengandung kata terlarang FYP-Safe')
    if (!Number.isFinite(weight) || weight < 1 || weight > 100) throw new Error('Bobot harus 1-100')
    const rawSpeaker = String(entry.speaker ?? '').trim().toLowerCase()
    const speaker = rawSpeaker === 'customer' || rawSpeaker === 'warga' || category === 'WARGA_SORAK' ? 'customer' : 'chef'
    const rawTone = String(entry.tone ?? 'any').trim().toLowerCase()
    const tone = rawTone === 'heboh' || rawTone === 'santai' || rawTone === 'kompor' ? rawTone : 'any'
    const subIntent = String(entry.subIntent ?? 'custom').trim().slice(0, 32) || 'custom'
    const reply = typeof entry.replyTemplate === 'string' && entry.replyTemplate.trim() ? entry.replyTemplate.trim().slice(0, 100) : null
    if (reply && !opts?.allowBanned && !isFypSafeText(reply)) throw new Error('Balasan mengandung kata terlarang FYP-Safe')
    db.prepare(`
      INSERT INTO dialogue_entries
        (game_id, id, category, sub_intent, speaker, tone, room_band, template, reply_template, weight, cooldown_sec, enabled, source)
      VALUES (?, ?, ?, ?, ?, ?, 'any', ?, ?, ?, 12, 1, 'custom')
    `).run(GAME_ID, id, category, subIntent, speaker, tone, template, reply, Math.round(weight))
  }

  function disableSeeds(categories: readonly string[]): number {
    if (categories.length === 0) return 0
    const valid = categories.filter(c => PANJAT_DIALOGUE_CATEGORIES.includes(c as PanjatDialogueCategory))
    if (valid.length === 0) return 0
    const placeholders = valid.map(() => '?').join(',')
    const res = db.prepare(`UPDATE dialogue_entries SET enabled=0 WHERE game_id=? AND source='seed' AND enabled=1 AND category IN (${placeholders})`).run(GAME_ID, ...valid)
    return Number(res.changes ?? 0)
  }

  return {gameId: GAME_ID, categories: PANJAT_DIALOGUE_CATEGORIES, list, listAll, count, pick, setEnabled, addCustom, disableSeeds}
}

export type PanjatDialogueStore = ReturnType<typeof createPanjatDialogueStore>
