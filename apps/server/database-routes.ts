import {backup, type DatabaseSync} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import {createReadStream, mkdirSync, mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname, join} from 'node:path'
import type {FastifyInstance} from 'fastify'
import type {GameRegistry} from '../../games/registry.ts'

const SOURCES = new Set(['simulator','tikfinity'])
const PAGE_SIZE = 50
const SOURCE_TABLES = ['viewer_profiles','viewer_events','viewer_speech','automatic_cta','automatic_cta_playback','viewer_session_quota','bakso_order_quota','user_session_energy','payment_incidents','bakso_scores','daily_coin_ledger','daily_coin_events'] as const
type Scope={gameId:string;source:string}
type Archive={format:string;gameId:string;source:string;tables:Record<string,Array<Record<string,unknown>>>}

function sourceTables(db:DatabaseSync){
  return SOURCE_TABLES.filter(name=>{
    const columns=db.prepare(`PRAGMA table_info("${name}")`).all() as Array<{name:string}>
    return columns.some(col=>col.name==='game_id')&&columns.some(col=>col.name==='source')
  })
}

function exportScope(db:DatabaseSync,scope:Scope):Archive{
  const tables:Archive['tables']={}
  for(const name of sourceTables(db)) tables[name]=db.prepare(`SELECT * FROM "${name}" WHERE game_id=? AND source=?`).all(scope.gameId,scope.source) as Array<Record<string,unknown>>
  return {format:'liveplay-source-v1',...scope,tables}
}

function scopeValid(scope:unknown,registry:GameRegistry):scope is Scope{
  if(!scope||typeof scope!=='object') return false
  const value=scope as Partial<Scope>
  return typeof value.gameId==='string'&&!!registry.getGame(value.gameId)&&typeof value.source==='string'&&SOURCES.has(value.source)
}

function validateArchive(archive:unknown,scope:Scope,db:DatabaseSync):archive is Archive{
  if(!archive||typeof archive!=='object') return false
  const value=archive as Partial<Archive>
  if(value.format!=='liveplay-source-v1'||value.gameId!==scope.gameId||value.source!==scope.source||!value.tables||typeof value.tables!=='object'||Array.isArray(value.tables)) return false
  const allowed=new Set<string>(sourceTables(db))
  let count=0
  if(Object.keys(value.tables).length!==allowed.size) return false
  for(const [name,rows] of Object.entries(value.tables)){
    if(!allowed.has(name)||!Array.isArray(rows)) return false
    const columns=new Set((db.prepare(`PRAGMA table_info("${name}")`).all() as Array<{name:string}>).map(col=>col.name))
    count+=rows.length
    if(count>100_000) return false
    for(const row of rows){
      if(!row||typeof row!=='object'||Array.isArray(row)||row.game_id!==scope.gameId||row.source!==scope.source) return false
      if(Object.keys(row).length!==columns.size||Object.entries(row).some(([key,item])=>!columns.has(key)||!(item===null||typeof item==='string'||typeof item==='number'&&Number.isFinite(item)))) return false
    }
  }
  return true
}

async function saveSafetyBackup(db:DatabaseSync){
  const files=db.prepare('PRAGMA database_list').all() as Array<{name:string;file:string}>
  const file=files.find(item=>item.name==='main')?.file
  const folder=file?join(dirname(file),'backups'):join(tmpdir(),'liveplay-backups')
  mkdirSync(folder,{recursive:true,mode:0o700})
  const path=join(folder,`before-source-change-${new Date().toISOString().replace(/[:.]/g,'-')}-${randomUUID().slice(0,8)}.sqlite`)
  await backup(db,path)
  return path
}

function replaceScope(db:DatabaseSync,scope:Scope,archive?:Archive){
  const names=sourceTables(db)
  db.exec('BEGIN IMMEDIATE')
  try{
    for(const name of names) db.prepare(`DELETE FROM "${name}" WHERE game_id=? AND source=?`).run(scope.gameId,scope.source)
    if(archive) for(const name of names){
      for(const row of archive.tables[name]??[]){
        const columns=Object.keys(row)
        const namesSql=columns.map(key=>`"${key}"`).join(',')
        const marks=columns.map(()=>'?').join(',')
        db.prepare(`INSERT INTO "${name}" (${namesSql}) VALUES (${marks})`).run(...Object.values(row) as Array<string|number|null>)
      }
    }
    db.exec('COMMIT')
  }catch(error){db.exec('ROLLBACK');throw error}
}

export function registerDatabaseRoutes(app:FastifyInstance,db:DatabaseSync,registry:GameRegistry,isSessionBusy:()=>boolean){
  app.post<{Body:{gameId?:unknown;source?:unknown;search?:unknown;offset?:unknown}}>('/api/database/inspect',async(req,reply)=>{
    const gameId=req.body?.gameId
    const source=req.body?.source
    const search=typeof req.body?.search==='string'?req.body.search.trim().slice(0,64):''
    const offset=Number(req.body?.offset??0)
    if(typeof gameId!=='string'||!registry.getGame(gameId)||typeof source!=='string'||!SOURCES.has(source)||!Number.isSafeInteger(offset)||offset<0||offset>10_000_000){
      return reply.code(400).send({result:'invalid'})
    }
    const query=search?` AND username LIKE ? ESCAPE '\\'`:''
    const pattern='%'+search.replace(/[\\%_]/g,'\\$&')+'%'
    const args=[gameId,source,...(search?[pattern]:[])]
    const users=db.prepare(`SELECT username,last_seen AS lastSeen,visits,comments,orders,follows,gifts,
      total_likes AS totalLikes,total_coins AS totalCoins,follow_status AS followStatus,follow_observed_at AS followObservedAt
      FROM viewer_profiles WHERE game_id=? AND source=?${query}
      ORDER BY last_seen DESC,username COLLATE NOCASE LIMIT ? OFFSET ?`).all(...args,PAGE_SIZE,offset)
    const totalUsers=Number((db.prepare(`SELECT COUNT(*) AS count FROM viewer_profiles WHERE game_id=? AND source=?${query}`).get(...args) as {count?:unknown})?.count??0)
    const leaderboard=gameId==='warung-bakso'
      ? db.prepare(`SELECT username,points,served_orders AS servedOrders FROM bakso_scores
          WHERE game_id=? AND source=? AND points>0
          ORDER BY points DESC,served_orders DESC,updated_at DESC,username COLLATE NOCASE LIMIT 30`).all(gameId,source)
      : []
    const tableCounts:Record<string,number>={}
    for(const name of sourceTables(db)){
      tableCounts[name]=Number((db.prepare(`SELECT COUNT(*) AS count FROM "${name}" WHERE game_id=? AND source=?`).get(gameId,source) as {count?:unknown})?.count??0)
    }
    return {result:'accepted',gameId,source,users,totalUsers,offset,pageSize:PAGE_SIZE,leaderboard,tableCounts}
  })

  app.post('/api/database/export',async(_req,reply)=>{
    const folder=mkdtempSync(join(tmpdir(),'liveplay-sqlite-export-'))
    const path=join(folder,'liveplay-database.sqlite')
    const cleanup=()=>rmSync(folder,{recursive:true,force:true})
    try {
      await backup(db,path)
      const date=new Date().toISOString().slice(0,10)
      reply.header('Content-Type','application/vnd.sqlite3')
      reply.header('Content-Disposition',`attachment; filename="liveplay-database-${date}.sqlite"`)
      reply.header('Cache-Control','no-store')
      const stream=createReadStream(path)
      stream.once('close',cleanup)
      stream.once('error',cleanup)
      return reply.send(stream)
    } catch(error){cleanup();throw error}
  })

  app.post<{Body:Scope}>('/api/database/export-scope',async(req,reply)=>{
    if(!scopeValid(req.body,registry)) return reply.code(400).send({result:'invalid'})
    reply.header('Content-Disposition',`attachment; filename="liveplay-${req.body.gameId}-${req.body.source}.json"`)
    return exportScope(db,req.body)
  })

  app.post<{Body:Scope}>('/api/database/clear-scope',async(req,reply)=>{
    if(!scopeValid(req.body,registry)) return reply.code(400).send({result:'invalid'})
    if(isSessionBusy()) return reply.code(409).send({result:'busy'})
    const backupPath=await saveSafetyBackup(db)
    if(isSessionBusy()) return reply.code(409).send({result:'busy'})
    replaceScope(db,req.body)
    return {result:'accepted',backupPath}
  })

  app.post<{Body:Scope&{archive:unknown}}>('/api/database/import-scope',{bodyLimit:10*1024*1024},async(req,reply)=>{
    if(!scopeValid(req.body,registry)||!validateArchive(req.body.archive,req.body,db)) return reply.code(400).send({result:'invalid'})
    if(isSessionBusy()) return reply.code(409).send({result:'busy'})
    const backupPath=await saveSafetyBackup(db)
    if(isSessionBusy()) return reply.code(409).send({result:'busy'})
    try{replaceScope(db,req.body,req.body.archive)}catch{return reply.code(400).send({result:'invalid'})}
    return {result:'accepted',backupPath}
  })
}
