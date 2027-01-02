import type {DatabaseSync} from 'node:sqlite'
import {
  dialogueCategories, seedDialogueEntries, seedDialogueFragments,
  type DialogueCategory, type DialogueEntry, type DialogueFragment
} from './dialogue-seed.ts'
import {createOtherChatKeywordStore} from './other-chat-keywords.ts'

const GAME_ID = 'warung-bakso'
const allowedSlots = new Set(['name','rescuer','gift','count','orders','menu','seconds','left','title','leader','rival','gap','energyLeft','freeSeats','dirtyBowls','servedTotal','nextMilestone','toMilestone','lastGuest','weatherNow','namesBatch'])
const maxSlotValues: Record<string,string> = {
  name:'N'.repeat(14), rescuer:'R'.repeat(14), gift:'G'.repeat(20), count:'9'.repeat(10), orders:'9'.repeat(10),
  menu:'M'.repeat(20), seconds:'9'.repeat(10), left:'9'.repeat(2), title:'T'.repeat(16), leader:'L'.repeat(14),
  rival:'R'.repeat(14), gap:'9'.repeat(10), energyLeft:'9'.repeat(10),
  freeSeats:'4', dirtyBowls:'99', servedTotal:'9999', nextMilestone:'9999',
  toMilestone:'999', lastGuest:'N'.repeat(14), weatherNow:'hujan', namesBatch:'N'.repeat(24)
}
const banned = /\b(?:pelit|wajib\s+(?:gift|sawer)|harus\s+(?:gift|sawer)|kalau\s+(?:tidak|nggak|ga)\s+gift|transfer\s+uang|follow\s*back|hadiah\s+(?:uang|fisik))\b/i

export type CustomDialogue = Pick<DialogueEntry,'id'|'category'|'subIntent'|'template'|'weight'> & {
  speaker?: string
  tone?: string
  replyTemplate?: string
  ctaIntent?: DialogueEntry['ctaIntent']
}

function normalizeCustomSpeaker(raw?: string): 'chef' | 'customer' {
  return raw === 'customer' ? 'customer' : 'chef'
}

function normalizeCustomTone(raw?: string): DialogueEntry['tone'] {
  const t = (raw ?? '').trim().toLowerCase().replace(/\s+/g, '-')
  if (!t || t === 'warm') return 'warm'
  if (t === 'hype' || t === 'heboh' || t === 'heboh-sultan') return 'hype'
  if (t === 'comedy' || t === 'lucu' || t === 'lucu-tongkrongan') return 'comedy'
  if (t === 'flattery' || t === 'hangat-ramah' || t === 'tenang' || t === 'tegas') return 'flattery'
  if (/^[a-z0-9][a-z0-9_-]{1,31}$/.test(t)) return t
  return 'warm'
}

function validateTemplateReason(value: string, maxLength: number, allowBanned = false): string | null {
  if (!value) return 'Teks kalimat kosong'
  if (/[<>\r\n\t]/.test(value)) return 'Mengandung karakter HTML (<>) atau baris baru'
  if (!allowBanned) {
    const m = value.match(banned)
    if (m) return `Mengandung kata terlarang "${m[0]}"`
  }
  const slots = [...value.matchAll(/\{([^{}]+)\}/g)].map(match => match[1])
  const badSlot = slots.find(slot => !allowedSlots.has(slot))
  if (badSlot) return `Placeholder "{${badSlot}}" tidak dikenal`
  if (value.replace(/\{[^{}]+\}/g, '').includes('{') || value.replace(/\{[^{}]+\}/g, '').includes('}')) {
    return 'Format kurung kurawal placeholder tidak valid'
  }
  const worst = value.replace(/\{(\w+)\}/g, (_, key: string) => maxSlotValues[key] ?? '')
  if (worst.length > maxLength) return `Terlalu panjang (${worst.length}/${maxLength} karakter setelah placeholder diperluas)`
  return null
}

function safeTemplate(value: string, maxLength: number): boolean {
  if (!value || /[<>\r\n\t]/.test(value) || banned.test(value)) return false
  const slots = [...value.matchAll(/\{([^{}]+)\}/g)].map(match => match[1])
  if (slots.some(slot => !allowedSlots.has(slot))) return false
  if (value.replace(/\{[^{}]+\}/g, '').includes('{') || value.replace(/\{[^{}]+\}/g, '').includes('}')) return false
  const worst = value.replace(/\{(\w+)\}/g, (_, key: string) => maxSlotValues[key] ?? '')
  return worst.length <= maxLength
}

export function isSafeDialogueText(text: string, allowBanned = false): boolean {
  return text.length <= 78 && !/[<>\r\n\t]/.test(text) && (allowBanned || !banned.test(text))
}

export function createDialogueStore(db: DatabaseSync) {
  const keywords=createOtherChatKeywordStore(db,GAME_ID)
  db.exec(`
    CREATE TABLE IF NOT EXISTS dialogue_entries (
      game_id TEXT NOT NULL, id TEXT NOT NULL, category TEXT NOT NULL,
      sub_intent TEXT NOT NULL, speaker TEXT NOT NULL, tone TEXT NOT NULL,
      room_band TEXT NOT NULL, template TEXT NOT NULL, reply_template TEXT,
      weight INTEGER NOT NULL, cooldown_sec INTEGER NOT NULL,
      enabled INTEGER NOT NULL, source TEXT NOT NULL, allow_banned INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (game_id, id)
    );
    CREATE TABLE IF NOT EXISTS dialogue_fragments (
      game_id TEXT NOT NULL, id TEXT NOT NULL, category TEXT NOT NULL,
      slot TEXT NOT NULL, text TEXT NOT NULL, compat_tag TEXT NOT NULL,
      enabled INTEGER NOT NULL, PRIMARY KEY (game_id, id)
    );
    CREATE INDEX IF NOT EXISTS dialogue_entries_category ON dialogue_entries(game_id, category, enabled);
    CREATE INDEX IF NOT EXISTS dialogue_fragments_category ON dialogue_fragments(game_id, category, enabled);
  `)
  const columns = db.prepare('PRAGMA table_info(dialogue_entries)').all() as {name:string}[]
  if (!columns.some(column => column.name === 'cta_intent')) {
    db.exec("ALTER TABLE dialogue_entries ADD COLUMN cta_intent TEXT")
  }
  if (!columns.some(column => column.name === 'allow_banned')) {
    db.exec('ALTER TABLE dialogue_entries ADD COLUMN allow_banned INTEGER NOT NULL DEFAULT 0')
  }
  const addSeed = db.prepare(`INSERT OR IGNORE INTO dialogue_entries
    (game_id,id,category,sub_intent,cta_intent,speaker,tone,room_band,template,reply_template,weight,cooldown_sec,enabled,source)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
  const addFragment = db.prepare(`INSERT OR IGNORE INTO dialogue_fragments
    (game_id,id,category,slot,text,compat_tag,enabled) VALUES (?,?,?,?,?,?,?)`)
  db.exec('BEGIN')
  try {
    for (const e of seedDialogueEntries) addSeed.run(GAME_ID,e.id,e.category,e.subIntent,e.ctaIntent ?? null,e.speaker,e.tone,e.roomBand,e.template,e.replyTemplate ?? null,e.weight,e.cooldownSec,1,'seed')
    // Retire only built-in Corgi Lapar drama lines from existing local banks; keep operator-authored rows intact.
    db.prepare("UPDATE dialogue_entries SET enabled=0 WHERE game_id=? AND source='seed' AND sub_intent LIKE 'hungry_corgi_%' AND enabled=1").run(GAME_ID)
    // Move all built-in Sultan rivalry dialogue out of random drama; curated challenge seeds are added above.
    db.prepare("UPDATE dialogue_entries SET enabled=0 WHERE game_id=? AND source='seed' AND category='DRAMA_EVENT' AND sub_intent LIKE 'sultan_rivalry_%' AND enabled=1").run(GAME_ID)
    // Move all built-in Flash Mission dialogue out of random drama into MICRO_CHALLENGE.
    db.prepare("UPDATE dialogue_entries SET enabled=0 WHERE game_id=? AND source='seed' AND category='DRAMA_EVENT' AND sub_intent LIKE 'flash_mission_%' AND enabled=1").run(GAME_ID)
    // Refresh outdated built-in VIP CTA wording only; operator-authored rows are untouched.
    db.prepare("UPDATE dialogue_entries SET template=replace(template,'gift satu koin','gift unggulan') WHERE game_id=? AND source='seed' AND category='VIP_ACCESS_EXPLAIN' AND template LIKE '%gift satu koin%'").run(GAME_ID)
    db.prepare("UPDATE dialogue_fragments SET text=replace(text,'gift satu koin','gift unggulan') WHERE game_id=? AND id='vip_access_explain_c_seed' AND text LIKE '%gift satu koin%'").run(GAME_ID)
    // Repair seed metadata only; preserve operator text, custom rows and enabled flags.
    const readSeedTemplate=db.prepare("SELECT template FROM dialogue_entries WHERE game_id=? AND id=? AND source='seed'")
    const repairIntent=db.prepare("UPDATE dialogue_entries SET cta_intent=? WHERE game_id=? AND id=? AND source='seed'")
    for(const e of seedDialogueEntries) if(e.category==='SOFT_CTA') {
      const row = readSeedTemplate.get(GAME_ID,e.id) as {template?:string}|undefined
      const text = String(row?.template ?? e.template)
      const inferred: DialogueEntry['ctaIntent'] = /\b(?:gift|mawar|rose|sawer|hadiah|koin)\b/i.test(text) ? 'gift'
        : /\b(?:ikuti|follow|langganan)\b/i.test(text) ? 'follow'
        : e.ctaIntent!
      repairIntent.run(inferred,GAME_ID,e.id)
    }
    const disableFiller = db.prepare("UPDATE dialogue_entries SET enabled=0 WHERE game_id=? AND source='seed' AND id=? AND enabled=1")
    const fillerRe = /yuk senyum dulu|temani kami lagi|panci menyapa|kalau berkenan|semoga harimu cerah/i
    const seedRows = db.prepare("SELECT id, template FROM dialogue_entries WHERE game_id=? AND source='seed' AND category IN ('IDLE_FUN','SOFT_CTA')").all(GAME_ID) as {id:string;template:string}[]
    for (const row of seedRows) if (fillerRe.test(row.template)) disableFiller.run(GAME_ID, row.id)
    for (const f of seedDialogueFragments) addFragment.run(GAME_ID,f.id,f.category,f.slot,f.text,f.compatTag,1)
    db.exec('COMMIT')
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }

  function list(category: DialogueCategory): DialogueEntry[] {
    const rows = db.prepare(`SELECT id,category,sub_intent,cta_intent,speaker,tone,room_band,template,reply_template,weight,cooldown_sec,enabled,source,allow_banned
      FROM dialogue_entries WHERE game_id=? AND category=? ORDER BY id`).all(GAME_ID,category)
    return rows.map(row => ({
      id: String(row.id), category: row.category as DialogueCategory,
      subIntent: String(row.sub_intent), speaker: row.speaker as DialogueEntry['speaker'],
      ctaIntent: row.cta_intent == null ? undefined : row.cta_intent as DialogueEntry['ctaIntent'],
      tone: row.tone as DialogueEntry['tone'], roomBand: row.room_band as DialogueEntry['roomBand'],
      template: String(row.template), replyTemplate: row.reply_template == null ? undefined : String(row.reply_template),
      weight: Number(row.weight), cooldownSec: Number(row.cooldown_sec),
      enabled: Boolean(row.enabled), source: row.source as DialogueEntry['source'], allowBanned: Boolean(row.allow_banned)
    }))
  }
  function fragments(category: DialogueCategory): DialogueFragment[] {
    return db.prepare(`SELECT id,category,slot,text,compat_tag,enabled FROM dialogue_fragments
      WHERE game_id=? AND category=? AND enabled=1 ORDER BY id`).all(GAME_ID,category).map(row => ({
      id:String(row.id), category:row.category as DialogueCategory,
      slot:row.slot as DialogueFragment['slot'], text:String(row.text),
      compatTag:row.compat_tag as DialogueFragment['compatTag'], enabled:Boolean(row.enabled)
    }))
  }
  function addCustom(input: CustomDialogue, opts?: {allowBanned?: boolean}): void {
    if ((input.category==='SOFT_CTA' && !['gift','follow','free'].includes(input.ctaIntent ?? '')) ||
        (input.ctaIntent!==undefined && (input.category!=='SOFT_CTA' || !['gift','follow','free'].includes(input.ctaIntent)))) {
      throw new Error('Intent CTA harus gift, follow, atau free')
    }
    if (!/^[a-z0-9_-]{3,48}$/.test(input.id)) throw new Error('ID tidak valid (huruf kecil, angka, _ atau -, 3-48 kar)')
    if (!dialogueCategories.includes(input.category)) throw new Error(`Kategori "${input.category}" tidak dikenal`)
    if (!/^[a-z0-9_-]{1,40}$/.test(input.subIntent)) throw new Error('subIntent tidak valid')
    if (!Number.isInteger(input.weight) || input.weight < 1 || input.weight > 100) throw new Error('Bobot harus angka 1-100')
    const tplErr = validateTemplateReason(input.template, 78, opts?.allowBanned)
    if (tplErr) throw new Error(tplErr)
    if (input.replyTemplate !== undefined) {
      const replyErr = validateTemplateReason(input.replyTemplate, 68, opts?.allowBanned)
      if (replyErr) throw new Error(`Balasan duet: ${replyErr}`)
    }
    try {
      db.prepare(`INSERT INTO dialogue_entries
        (game_id,id,category,sub_intent,cta_intent,speaker,tone,room_band,template,reply_template,weight,cooldown_sec,enabled,source,allow_banned)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
        GAME_ID,input.id,input.category,input.subIntent,input.ctaIntent ?? null,
        normalizeCustomSpeaker(input.speaker),normalizeCustomTone(input.tone),'any',input.template,
        input.replyTemplate ?? null,input.weight,180,1,'custom',opts?.allowBanned ? 1 : 0
      )
    } catch (err) {
      const msg = err instanceof Error ? err.message : ''
      if (/UNIQUE|PRIMARY/i.test(msg)) throw new Error(`ID "${input.id}" sudah ada di database`)
      throw err
    }
  }
  function setEnabled(id: string, enabled: boolean): boolean {
    const result = db.prepare('UPDATE dialogue_entries SET enabled=? WHERE game_id=? AND id=?').run(enabled ? 1 : 0,GAME_ID,id)
    return result.changes === 1
  }
  function count(): number {
    return Number(db.prepare('SELECT COUNT(*) AS total FROM dialogue_entries WHERE game_id=?').get(GAME_ID)?.total ?? 0)
  }
  function clearAll(): number {
    db.exec('BEGIN')
    try {
      const del = db.prepare('DELETE FROM dialogue_entries WHERE game_id=?').run(GAME_ID)
      db.prepare('DELETE FROM dialogue_fragments WHERE game_id=?').run(GAME_ID)
      db.exec('COMMIT')
      return Number(del.changes ?? 0)
    } catch (err) {
      db.exec('ROLLBACK')
      throw err
    }
  }
  function disableSeeds(categories: readonly string[]): number {
    if (categories.length === 0) return 0
    const valid = categories.filter(c => dialogueCategories.includes(c as DialogueCategory))
    if (valid.length === 0) return 0
    const placeholders = valid.map(() => '?').join(',')
    const res = db.prepare(`UPDATE dialogue_entries SET enabled=0 WHERE game_id=? AND source='seed' AND enabled=1 AND category IN (${placeholders})`).run(GAME_ID, ...valid)
    return Number(res.changes ?? 0)
  }
  return {gameId:GAME_ID,categories:dialogueCategories,list,fragments,addCustom,setEnabled,count,clearAll,
    listOtherChatKeywords:keywords.list,activeOtherChatKeywords:keywords.active,addOtherChatKeyword:keywords.add,
    setOtherChatKeywordEnabled:keywords.setEnabled,deleteOtherChatKeyword:keywords.remove,disableSeeds}
}
export type DialogueStore = ReturnType<typeof createDialogueStore>
