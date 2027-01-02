import {randomUUID} from 'node:crypto'
import {chmodSync,existsSync,mkdirSync} from 'node:fs'
import {homedir} from 'node:os'
import {dirname,join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {createViewerStore} from '../games/warung-bakso/viewer-store.ts'

const command=process.argv[2]
const dir=join(process.env.LOCALAPPDATA || homedir(),'.liveplay')
const dbPath=process.env.LIVEPLAY_DB || join(dir,'settings.db')
if(!['backup','list','show','delete','prune','export'].includes(command)){
  console.error('Pakai: node scripts/viewer-data.mjs backup | list [tikfinity|simulator] | show <tikfinity|simulator> <userId> | delete <tikfinity|simulator> <userId> | prune | export [tikfinity|simulator] [tanggal-awal] [tanggal-akhir]')
  process.exitCode=2
} else if(!existsSync(dbPath)){
  console.error('Database belum ada:',dbPath)
  process.exitCode=1
} else {
  const source=process.argv[3]
  const userId=process.argv[4]
  const endDate=process.argv[5]
  const dateValue=value=>{
    if(!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN
    const ms=Date.parse(value)
    return Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10)===value ? ms : NaN
  }
  const from=command==='export' && userId ? dateValue(userId) : 0
  const to=command==='export' && endDate ? dateValue(endDate)+86400000 : 8640000000000000
  if(command==='export' && !(from<to)){
    console.error('Rentang tanggal tidak valid. Gunakan YYYY-MM-DD (UTC).')
    process.exitCode=2
  } else if(((command==='show'||command==='delete') && (!['tikfinity','simulator'].includes(source)||!userId||userId.length>128)) ||
    (['list','export'].includes(command) && source!==undefined && !['tikfinity','simulator'].includes(source))){
    console.error('Sumber atau userId tidak valid')
    process.exitCode=2
  } else {
    const db=new DatabaseSync(dbPath)
    try {
      const store=createViewerStore(db)
      if(command==='backup'){
        const backupDir=join(dirname(dbPath),'backups')
        mkdirSync(backupDir,{recursive:true,mode:0o700})
        const target=join(backupDir,`settings-${new Date().toISOString().replace(/[:.]/g,'-')}-${randomUUID().slice(0,8)}.db`)
        await store.backup(target)
        if(process.platform!=='win32') chmodSync(target,0o600)
        console.log('Backup SQLite:',target)
      } else if(command==='export'){
        const rows=db.prepare(`SELECT * FROM (SELECT e.source,e.user_id,e.occurred_at,e.kind,e.outcome,e.comment_text,
          s.category,s.stage,NULL AS utterance_id,NULL AS intent,NULL AS context
          FROM viewer_events e
          LEFT JOIN viewer_speech s ON s.game_id=e.game_id AND s.source=e.source
            AND s.event_id=e.event_id AND s.stage='selected'
          WHERE e.game_id=? AND e.source=? AND e.occurred_at>=? AND e.occurred_at<?
          UNION ALL
          SELECT source,NULL,occurred_at,'speech',NULL,text,'SOFT_CTA','selected',utterance_id,intent,context
          FROM automatic_cta
          WHERE game_id=? AND source=? AND occurred_at>=? AND occurred_at<?
          UNION ALL
          SELECT source,NULL,shown_at,'speech',NULL,text,'SOFT_CTA','shown',utterance_id,intent,context
          FROM automatic_cta
          WHERE game_id=? AND source=? AND shown_at>=? AND shown_at<?
          UNION ALL
          SELECT p.source,NULL,p.occurred_at,'speech',NULL,c.text,'SOFT_CTA',p.stage,p.utterance_id,c.intent,c.context
          FROM automatic_cta_playback p JOIN automatic_cta c USING(game_id,source,utterance_id)
          WHERE p.game_id=? AND p.source=? AND p.occurred_at>=? AND p.occurred_at<?
          ) ORDER BY occurred_at,kind,utterance_id,
            CASE stage WHEN 'selected' THEN 0 WHEN 'shown' THEN 1 WHEN 'playback_started' THEN 2 ELSE 3 END`).iterate(
            ...Array.from({length:4},()=>['warung-bakso',source || 'tikfinity',from,to]).flat()
          )
        const refs=new Map()
        for(const row of rows){
          if(row.kind==='speech'){
            console.log(JSON.stringify({
              source:row.source,ts:new Date(row.occurred_at).toISOString(),event:'speech',
              utterance_id:row.utterance_id,category:row.category,intent:row.intent,
              context:row.context,stage:row.stage,text:row.comment_text
            }))
            continue
          }
          if(!refs.has(row.user_id)) refs.set(row.user_id,`p${String(refs.size+1).padStart(3,'0')}`)
          // Dialogue can contain a shortened name or an old handle. Export only its metadata.
          const text=row.comment_text?.replace(/@[\p{L}\p{N}_.]+/gu,'@penonton')
          console.log(JSON.stringify({
            source:row.source,viewer_ref:refs.get(row.user_id),ts:new Date(row.occurred_at).toISOString(),
            event:row.kind,outcome:row.outcome,text:text??null,
            cook_speech:row.stage===null?null:{category:row.category,stage:row.stage}
          }))
        }
      } else if(command==='list'){
        console.log(JSON.stringify(store.list('warung-bakso',source || 'tikfinity'),null,2))
      } else if(command==='show'){
        const profile=store.find('warung-bakso',source,userId)
        console.log(JSON.stringify({profile,history:store.history('warung-bakso',source,userId),speech:store.speech('warung-bakso',source,userId)},null,2))
      } else if(command==='delete'){
        console.log(store.remove('warung-bakso',source,userId)?'Profil dan riwayat dihapus':'Profil tidak ditemukan')
      } else {
        store.prune()
        console.log('Penghapusan otomatis dinonaktifkan; profil dan log dipertahankan')
      }
    } finally {db.close()}
  }
}
