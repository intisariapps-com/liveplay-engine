import type {DatabaseSync} from 'node:sqlite'
import {
  dialogueCategories, seedDialogueEntries, seedDialogueFragments,
  type DialogueCategory, type DialogueEntry, type DialogueFragment
} from './dialogue-seed.ts'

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
  const t = (raw ?? '').trim().toLowerCase()
  if (t === 'hype' || t === 'heboh' || t === 'heboh-sultan') return 'hype'
  if (t === 'comedy' || t === 'lucu' || t === 'lucu-tongkrongan') return 'comedy'
  if (t === 'flattery' || t === 'tenang' || t === 'tegas') return 'flattery'
  return 'warm'
}

function safeTemplate(value: string, maxLength: number): boolean {
  if (!value || /[<>\r\n\t]/.test(value) || banned.test(value)) return false
  const slots = [...value.matchAll(/\{([^{}]+)\}/g)].map(match => match[1])
  if (slots.some(slot => !allowedSlots.has(slot))) return false
  if (value.replace(/\{[^{}]+\}/g, '').includes('{') || value.replace(/\{[^{}]+\}/g, '').includes('}')) return false
  const worst = value.replace(/\{(\w+)\}/g, (_, key: string) => maxSlotValues[key] ?? '')
  return worst.length <= maxLength
}

export function isSafeDialogueText(text: string): boolean {
  return text.length <= 78 && !/[<>\r\n\t]/.test(text) && !banned.test(text)
}

export function createDialogueStore(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS dialogue_entries (
      game_id TEXT NOT NULL, id TEXT NOT NULL, category TEXT NOT NULL,
      sub_intent TEXT NOT NULL, speaker TEXT NOT NULL, tone TEXT NOT NULL,
      room_band TEXT NOT NULL, template TEXT NOT NULL, reply_template TEXT,
      weight INTEGER NOT NULL, cooldown_sec INTEGER NOT NULL,
      enabled INTEGER NOT NULL, source TEXT NOT NULL,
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
  const addSeed = db.prepare(`INSERT OR IGNORE INTO dialogue_entries
    (game_id,id,category,sub_intent,cta_intent,speaker,tone,room_band,template,reply_template,weight,cooldown_sec,enabled,source)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
  const addFragment = db.prepare(`INSERT OR IGNORE INTO dialogue_fragments
    (game_id,id,category,slot,text,compat_tag,enabled) VALUES (?,?,?,?,?,?,?)`)
  db.exec('BEGIN')
  try {
    for (const e of seedDialogueEntries) addSeed.run(GAME_ID,e.id,e.category,e.subIntent,e.ctaIntent ?? null,e.speaker,e.tone,e.roomBand,e.template,e.replyTemplate ?? null,e.weight,e.cooldownSec,1,'seed')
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
    const rows = db.prepare(`SELECT id,category,sub_intent,cta_intent,speaker,tone,room_band,template,reply_template,weight,cooldown_sec,enabled,source
      FROM dialogue_entries WHERE game_id=? AND category=? ORDER BY id`).all(GAME_ID,category)
    return rows.map(row => ({
      id: String(row.id), category: row.category as DialogueCategory,
      subIntent: String(row.sub_intent), speaker: row.speaker as DialogueEntry['speaker'],
      ctaIntent: row.cta_intent == null ? undefined : row.cta_intent as DialogueEntry['ctaIntent'],
      tone: row.tone as DialogueEntry['tone'], roomBand: row.room_band as DialogueEntry['roomBand'],
      template: String(row.template), replyTemplate: row.reply_template == null ? undefined : String(row.reply_template),
      weight: Number(row.weight), cooldownSec: Number(row.cooldown_sec),
      enabled: Boolean(row.enabled), source: row.source as DialogueEntry['source']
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
  function addCustom(input: CustomDialogue): void {
    if ((input.category==='SOFT_CTA' && !['gift','follow','free'].includes(input.ctaIntent ?? '')) ||
        (input.ctaIntent!==undefined && (input.category!=='SOFT_CTA' || !['gift','follow','free'].includes(input.ctaIntent)))) {
      throw new Error('Intent CTA harus gift, follow, atau free')
    }
    if (!/^[a-z0-9_-]{3,48}$/.test(input.id) || !dialogueCategories.includes(input.category) ||
      !/^[a-z0-9_-]{1,40}$/.test(input.subIntent) || !Number.isInteger(input.weight) ||
      input.weight < 1 || input.weight > 100 || !safeTemplate(input.template,78) ||
      (input.replyTemplate !== undefined && !safeTemplate(input.replyTemplate,68))) {
      throw new Error('Kalimat custom tidak aman atau terlalu panjang')
    }
    db.prepare(`INSERT INTO dialogue_entries
      (game_id,id,category,sub_intent,cta_intent,speaker,tone,room_band,template,reply_template,weight,cooldown_sec,enabled,source)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
      GAME_ID,input.id,input.category,input.subIntent,input.ctaIntent ?? null,
      normalizeCustomSpeaker(input.speaker),normalizeCustomTone(input.tone),'any',input.template,
      input.replyTemplate ?? null,input.weight,180,1,'custom'
    )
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
  return {gameId:GAME_ID,categories:dialogueCategories,list,fragments,addCustom,setEnabled,count,clearAll}
}
export type DialogueStore = ReturnType<typeof createDialogueStore>
