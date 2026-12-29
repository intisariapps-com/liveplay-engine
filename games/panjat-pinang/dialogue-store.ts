import type {DatabaseSync} from 'node:sqlite'
import type {PanjatMcStyle} from './preset.ts'

export type PanjatDialogueCategory =
  | 'MC_CLIMB'
  | 'MC_CLIMB_NEAR'
  | 'MC_CLIMB_OIL'
  | 'MC_CLIMB_RIVAL'
  | 'MC_CLIFFHANGER'
  | 'MC_FAIL'
  | 'MC_WIN'
  | 'MC_VIP_WELCOME'
  | 'MC_FOMO_15S'
  | 'WARGA_SORAK'
  | 'SOFT_CTA'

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
  // MC_FAIL (Jatuh ke lumpur)
  {id: 'pp-fail-01', category: 'MC_FAIL', speaker: 'chef', tone: 'heboh', template: 'Byur! {climber} nyebur ke kolam lumpur gara-gara {by}! Siapa berani gantiin?', weight: 10},
  {id: 'pp-fail-02', category: 'MC_FAIL', speaker: 'chef', tone: 'kompor', template: 'Waduh licin banget! {climber} melorot bebas kena {by}, langsung mandi lumpur!', weight: 10},
  {id: 'pp-fail-03', category: 'MC_FAIL', speaker: 'chef', tone: 'santai', template: 'Sayang sekali {climber} terpeleset karena {by}, ayo giliran berikutnya bersiap!', weight: 10},
  {id: 'pp-fail-04', category: 'MC_FAIL', speaker: 'chef', tone: 'heboh', template: 'Plung! Bebek karet sampai kaget lihat {climber} jatuh gara-gara {by}!', weight: 10},
  {id: 'pp-fail-05', category: 'MC_FAIL', speaker: 'chef', tone: 'kompor', template: 'Oli menang lagi! {climber} tumbang kena {by}, tim penjahil sorak-sorak nih!', weight: 10},

  // MC_WIN (Juara Puncak 15m)
  {id: 'pp-win-01', category: 'MC_WIN', speaker: 'chef', tone: 'heboh', template: 'Merdeka! {climber} tembus puncak 15 meter dan bawa pulang {prize}!', weight: 10},
  {id: 'pp-win-02', category: 'MC_WIN', speaker: 'chef', tone: 'heboh', template: 'Luar biasa {climber}! Taklukkan tiang oli, resmi jadi juara tujuh belasan bawa {prize}!', weight: 10},
  {id: 'pp-win-03', category: 'MC_WIN', speaker: 'chef', tone: 'santai', template: 'Selamat buat {climber}! Akhirnya puncak 15 meter ditaklukkan, hadiah {prize} meluncur!', weight: 10},
  {id: 'pp-win-04', category: 'MC_WIN', speaker: 'chef', tone: 'kompor', template: 'Gokil {climber}! Tim oli gagal total, puncak 15 meter dikuasai dan {prize} resmi diamankan!', weight: 10},

  // MC_CLIFFHANGER (Bergelantungan 1 tangan)
  {id: 'pp-cliff-01', category: 'MC_CLIFFHANGER', speaker: 'chef', tone: 'heboh', template: 'Bahaya! {climber} gelantungan satu tangan! Cepat ketik NAIK rame-rame!', weight: 10},
  {id: 'pp-cliff-02', category: 'MC_CLIFFHANGER', speaker: 'chef', tone: 'kompor', template: 'Aduh {climber} nyaris nyebur! Tim penolong mana suaranya, ketik NAIK sekarang!', weight: 10},
  {id: 'pp-cliff-03', category: 'MC_CLIFFHANGER', speaker: 'chef', tone: 'heboh', template: 'Detik-detik genting! Cengkeraman {climber} tinggal satu tangan, bantu tap layar dan ketik NAIK!', weight: 10},
  {id: 'pp-cliff-04', category: 'MC_CLIFFHANGER', speaker: 'chef', tone: 'santai', template: 'Tahan {climber}! Teman-teman bantu ketik NAIK tiga kali biar selamat!', weight: 10},

  // MC_FOMO_15S (15 detik terakhir batas waktu giliran)
  {id: 'pp-fomo-01', category: 'MC_FOMO_15S', speaker: 'chef', tone: 'heboh', template: '15 detik terakhir buat {climber}! Ayo ketik NAIK atau kirim gift sebelum waktu habis!', weight: 10},
  {id: 'pp-fomo-02', category: 'MC_FOMO_15S', speaker: 'chef', tone: 'kompor', template: 'Waktu tinggal 15 detik lagi {climber}! Gas pol naik sekarang atau langsung nyebur!', weight: 10},
  {id: 'pp-fomo-03', category: 'MC_FOMO_15S', speaker: 'chef', tone: 'santai', template: 'Perhatian, sisa 15 detik untuk {climber} di tiang! Yuk bantu dorong sampai puncak!', weight: 10},
  {id: 'pp-fomo-04', category: 'MC_FOMO_15S', speaker: 'chef', tone: 'heboh', template: 'Hitungan mundur dimulai! 15 detik penentuan nasib {climber}, tap layar bareng-bareng!', weight: 10},

  // MC_VIP_WELCOME (VIP masuk bundaran / kudeta Sultan)
  {id: 'pp-vip-01', category: 'MC_VIP_WELCOME', speaker: 'chef', tone: 'heboh', template: 'Hormat! Sultan {username} resmi duduk di bundaran VIP bermahkota, siap salip antrean!', weight: 10},
  {id: 'pp-vip-02', category: 'MC_VIP_WELCOME', speaker: 'chef', tone: 'kompor', template: 'Minggir semua! {username} ambil takhta Sultan baru dan dapat perisai anti-oli!', weight: 10},
  {id: 'pp-vip-03', category: 'MC_VIP_WELCOME', speaker: 'chef', tone: 'santai', template: 'Terima kasih {username}, selamat datang di barisan VIP bundaran! Silakan komentar buat sorak!', weight: 10},
  {id: 'pp-vip-04', category: 'MC_VIP_WELCOME', speaker: 'chef', tone: 'heboh', template: 'Geger tujuh belasan! {username} rebut mahkota Sultan dari posisi teratas!', weight: 10},

  // MC_CLIMB / SOFT_CTA (Ajakan main aktif 3-lapis bahan bakar)
  {id: 'pp-cta-01', category: 'SOFT_CTA', speaker: 'chef', tone: 'heboh', template: 'Ayo semua ikut main! Tap layar jadi bahan bakar naik, ketik NAIK bantu dorong, atau LICIN bikin melorot!', weight: 10},
  {id: 'pp-cta-02', category: 'SOFT_CTA', speaker: 'chef', tone: 'kompor', template: 'Kamu tim penolong atau tim jahil? Ketik NAIK buat dorong, atau LICIN buat siram oli sekarang!', weight: 10},
  {id: 'pp-cta-03', category: 'SOFT_CTA', speaker: 'chef', tone: 'santai', template: 'Mau ikut manjat tiang pinang? Langsung ketik PINANG di komentar ya, gratis buat semua!', weight: 10},
  {id: 'pp-cta-04', category: 'SOFT_CTA', speaker: 'chef', tone: 'heboh', template: 'Tap-tap layar terus biar kapur makin lengket! Jangan kasih kendor menuju puncak 15 meter!', weight: 10},
  {id: 'pp-cta-05', category: 'SOFT_CTA', speaker: 'chef', tone: 'kompor', template: 'Tiang mulai licin nih! Ketik KAPUR buat bersihin oli atau kirim Botol Harapan biar langsung VIP di bundaran!', weight: 10},
  {id: 'pp-cta-06', category: 'SOFT_CTA', speaker: 'chef', tone: 'santai', template: 'Yang baru mampir boleh langsung tap layar dan ketik angka 1 sampai 6 sesuai papan menu!', weight: 10},
  {id: 'pp-climb-01', category: 'MC_CLIMB', speaker: 'chef', tone: 'heboh', template: 'Ayo bantu {climber} yang lagi di {height} meter! Tap-tap layar buat bahan bakar naik atau ketik NAIK sekarang!', weight: 10},
  {id: 'pp-climb-02', category: 'MC_CLIMB', speaker: 'chef', tone: 'kompor', template: 'Hati-hati {climber}, kadar oli sudah {oil} persen! Ayo bantu {climber} ketik NAIK atau kirim gift penolong!', weight: 10},
  {id: 'pp-climb-03', category: 'MC_CLIMB', speaker: 'chef', tone: 'santai', template: 'Mantap langkah {climber} di {height} meter! Penonton yuk bantu {climber} dengan tap-tap layar!', weight: 10},
  {id: 'pp-climb-04', category: 'MC_CLIMB', speaker: 'chef', tone: 'heboh', template: 'Ayo dorong {climber} lagi! Kirim tap layar, ketik NAIK, atau gift kapur biar {climber} makin ngebut!', weight: 10},

  // MC_CLIMB_NEAR (Pemanjat >= 10m — Zona Near-Miss Puncak!)
  {id: 'pp-near-01', category: 'MC_CLIMB_NEAR', speaker: 'chef', tone: 'heboh', template: 'Sedikit lagi {climber} sudah {height} meter! Ayo bantu {climber} tap-tap layar, ketik NAIK, atau kirim gift biar tembus puncak!', weight: 10},
  {id: 'pp-near-02', category: 'MC_CLIMB_NEAR', speaker: 'chef', tone: 'kompor', template: 'Puncak 15 meter di depan mata {climber}! Pendukung {climber} ayo gas NAIK, atau tim jahil mau siram LICIN sekarang?', weight: 10},
  {id: 'pp-near-03', category: 'MC_CLIMB_NEAR', speaker: 'chef', tone: 'santai', template: 'Keren banget {climber} tembus {height} meter! Bantu {climber} sedikit lagi tap layar supaya bawa pulang hadiah puncak!', weight: 10},

  // MC_CLIMB_OIL (Kadar Oli >= 30% — Tiang Licin!)
  {id: 'pp-oil-01', category: 'MC_CLIMB_OIL', speaker: 'chef', tone: 'heboh', template: 'Waduh tiang licin {oil} persen! Bantu {climber} ketik KAPUR atau tap-tap layar sebelum melorot ke lumpur!', weight: 10},
  {id: 'pp-oil-02', category: 'MC_CLIMB_OIL', speaker: 'chef', tone: 'kompor', template: 'Oli makin tebal {oil} persen! Kasihan {climber} hampir kepleset, ayo bantu {climber} ketik KAPUR atau kirim gift kapur!', weight: 10},
  {id: 'pp-oil-03', category: 'MC_CLIMB_OIL', speaker: 'chef', tone: 'santai', template: 'Tiang agak licin nih {oil} persen, yuk teman-teman bantu {climber} lap oli dengan ketik KAPUR atau tap layar!', weight: 10},

  // MC_CLIMB_RIVAL (Ada VIP menunggu di bundaran!)
  {id: 'pp-rival-01', category: 'MC_CLIMB_RIVAL', speaker: 'chef', tone: 'kompor', template: 'Ayo bantu {climber} bertahan! Di bawah sudah ada VIP {vipName} bermahkota siap ambil alih tiang!', weight: 10},
  {id: 'pp-rival-02', category: 'MC_CLIMB_RIVAL', speaker: 'chef', tone: 'heboh', template: 'Sultan {vipName} sudah sorak di bundaran! Pendukung {climber} ayo bantu tap-tap dan ketik NAIK sebelum digeser!', weight: 10},
  {id: 'pp-rival-03', category: 'MC_CLIMB_RIVAL', speaker: 'chef', tone: 'santai', template: 'Semangat {climber}, ada {vipName} di antrean VIP menunggu giliran! Yuk bantu {climber} sampai puncak!', weight: 10},

  // WARGA_SORAK (Suara 2 - Warga Desa)
  {id: 'pp-warga-01', category: 'WARGA_SORAK', speaker: 'customer', tone: 'any', template: 'Ayo bang naik terus! Jangan mau kalah sama oli!', weight: 10},
  {id: 'pp-warga-02', category: 'WARGA_SORAK', speaker: 'customer', tone: 'any', template: 'Wahaha nyebur ke lumpur! Bebeknya sampai loncat!', weight: 10},
  {id: 'pp-warga-03', category: 'WARGA_SORAK', speaker: 'customer', tone: 'any', template: 'Hore merdeka! Keren banget juara puncak tujuh belasan!', weight: 10},
  {id: 'pp-warga-04', category: 'WARGA_SORAK', speaker: 'customer', tone: 'any', template: 'Wih ada Sultan VIP baru di bundaran! Keren mahkotanya!', weight: 10},
  {id: 'pp-warga-05', category: 'WARGA_SORAK', speaker: 'customer', tone: 'any', template: 'Licin banget tiangnya, kasih kapur dong warga!', weight: 10},
  {id: 'pp-warga-06', category: 'WARGA_SORAK', speaker: 'customer', tone: 'any', template: 'Gas terus! Sedikit lagi sampai atas, semangat!', weight: 10}
]

function fillSlots(template: string, slots: Record<string, string | number | undefined>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => {
    const val = slots[k]
    return val === undefined || val === '' ? '' : String(val)
  }).replace(/\s{2,}/g, ' ').trim()
}

/**
 * Database S.A.N.J.U.N.G. khusus Panjat Pinang 3D (SQLite `dialogue_entries`, `game_id = 'panjat-pinang'`):
 * - Menyimpan bank kalimat 17-an secara persisten tanpa mengganggu baris milik `warung-bakso`.
 * - Anti-jenuh LRU (6 ID terakhir per kategori tidak diulang berurutan).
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
  for (const e of SEED_ENTRIES) {
    insertSeed.run(GAME_ID, e.id, e.category, e.speaker, e.tone, e.template, e.weight)
    syncSeed.run(e.template, e.tone, e.speaker, GAME_ID, e.id)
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
    const finalPool = toneMatched.length ? toneMatched : candidates
    const chosen = finalPool[Math.floor(Math.random() * finalPool.length)] ?? finalPool[0]
    const nextRecent = [...recent.filter(id => id !== chosen.id), chosen.id].slice(-6)
    recentByCat.set(category, nextRecent)
    return {
      id: chosen.id,
      category,
      speaker: chosen.speaker,
      text: fillSlots(chosen.template, slots)
    }
  }

  return {list, count, pick}
}

export type PanjatDialogueStore = ReturnType<typeof createPanjatDialogueStore>
