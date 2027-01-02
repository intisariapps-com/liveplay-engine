import type {DatabaseSync} from 'node:sqlite'
import type {OtherChatBucket, OtherChatKeyword} from '../../packages/game-sdk/other-chat-router.ts'

export type OtherChatKeywordRow = OtherChatKeyword & {id:number;enabled:boolean}
const BUCKETS: readonly OtherChatBucket[] = ['DROP_SILENT','OTHER_OFF_MENU','OTHER_HOW_TO','OTHER_GREET_BYE','OTHER_PRAISE','OTHER_RANDOM_SAFE']

/** Warung owns its keyword rows; other games can adopt the same classifier with their own bank. */
export function createOtherChatKeywordStore(db:DatabaseSync,gameId:string){
  db.exec(`CREATE TABLE IF NOT EXISTS other_chat_keywords (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    game_id TEXT NOT NULL,
    keyword TEXT NOT NULL,
    bucket TEXT NOT NULL,
    match_mode TEXT NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1,
    UNIQUE(game_id,keyword,match_mode)
  );
  CREATE INDEX IF NOT EXISTS other_chat_keywords_active ON other_chat_keywords(game_id,enabled,id);`)
  const select=db.prepare('SELECT id,keyword,bucket,match_mode,enabled FROM other_chat_keywords WHERE game_id=? ORDER BY id')
  const selectActive=db.prepare('SELECT id,keyword,bucket,match_mode,enabled FROM other_chat_keywords WHERE game_id=? AND enabled=1 ORDER BY id')
  const map=(rows:Record<string,unknown>[]):OtherChatKeywordRow[]=>rows.map(row=>({
    id:Number(row.id),keyword:String(row.keyword),bucket:row.bucket as OtherChatBucket,
    matchMode:row.match_mode as OtherChatKeyword['matchMode'],enabled:Boolean(row.enabled)
  }))
  const list=()=>map(select.all(gameId))
  const active=():OtherChatKeyword[]=>map(selectActive.all(gameId))
  function add(input:unknown):OtherChatKeywordRow{
    if(!input || typeof input!=='object' || Array.isArray(input)) throw new Error('Aturan keyword tidak valid')
    const item=input as Record<string,unknown>
    if(typeof item.keyword!=='string' || /[<>\r\n\t\u0000-\u001f]/u.test(item.keyword)) throw new Error('Keyword tidak valid')
    const keyword=item.keyword.normalize('NFKD').toLocaleLowerCase('id-ID').replace(/\s+/gu,' ').trim()
    if(keyword.length<2 || keyword.length>40 || !/^[\p{L}\p{M}\p{N} ]+$/u.test(keyword) || keyword.split(' ').length>5)
      throw new Error('Keyword harus 2–40 karakter, maksimal 5 kata, tanpa URL atau simbol')
    if(!BUCKETS.includes(item.bucket as OtherChatBucket)) throw new Error('Kategori keyword tidak valid')
    // Substring can match inside unrelated words; only enable it after a preview flow exists.
    if(item.matchMode!=='word' && item.matchMode!=='exact') throw new Error('Mode pencocokan harus kata utuh atau kalimat persis')
    const count=Number(db.prepare('SELECT COUNT(*) AS n FROM other_chat_keywords WHERE game_id=?').get(gameId)?.n??0)
    if(count>=100) throw new Error('Maksimal 100 aturan keyword per game')
    try{
      const result=db.prepare('INSERT INTO other_chat_keywords(game_id,keyword,bucket,match_mode,enabled) VALUES(?,?,?,?,1)')
        .run(gameId,keyword,item.bucket as string,item.matchMode)
      return {id:Number(result.lastInsertRowid),keyword,bucket:item.bucket as OtherChatBucket,matchMode:item.matchMode,enabled:true}
    }catch(err){
      if(err instanceof Error && /UNIQUE/i.test(err.message)) throw new Error('Keyword dan mode ini sudah ada')
      throw err
    }
  }
  const setEnabled=(id:number,enabled:boolean):boolean=>db.prepare('UPDATE other_chat_keywords SET enabled=? WHERE game_id=? AND id=?')
    .run(enabled?1:0,gameId,id).changes===1
  const remove=(id:number):boolean=>db.prepare('DELETE FROM other_chat_keywords WHERE game_id=? AND id=?')
    .run(gameId,id).changes===1
  return {list,active,add,setEnabled,remove}
}
