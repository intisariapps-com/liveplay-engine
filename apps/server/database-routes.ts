import {backup, type DatabaseSync} from 'node:sqlite'
import {createReadStream, mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import type {FastifyInstance} from 'fastify'
import type {GameRegistry} from '../../games/registry.ts'

const SOURCES = new Set(['simulator','tikfinity'])
const PAGE_SIZE = 50

export function registerDatabaseRoutes(app:FastifyInstance,db:DatabaseSync,registry:GameRegistry){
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
    const users=db.prepare(`SELECT username,last_seen AS lastSeen,visits,comments,orders,gifts,
      total_likes AS totalLikes,total_coins AS totalCoins
      FROM viewer_profiles WHERE game_id=? AND source=?${query}
      ORDER BY last_seen DESC,username COLLATE NOCASE LIMIT ? OFFSET ?`).all(...args,PAGE_SIZE,offset)
    const totalUsers=Number((db.prepare(`SELECT COUNT(*) AS count FROM viewer_profiles WHERE game_id=? AND source=?${query}`).get(...args) as {count?:unknown})?.count??0)
    const leaderboard=gameId==='warung-bakso'
      ? db.prepare(`SELECT username,points,served_orders AS servedOrders FROM bakso_scores
          WHERE game_id=? AND source=? AND points>0
          ORDER BY points DESC,served_orders DESC,updated_at DESC,username COLLATE NOCASE LIMIT 30`).all(gameId,source)
      : []
    const tableCounts:Record<string,number>={}
    const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as Array<{name:string}>
    for(const {name} of tables){
      if(!/^[a-zA-Z0-9_]+$/.test(name)) continue
      tableCounts[name]=Number((db.prepare(`SELECT COUNT(*) AS count FROM "${name}"`).get() as {count?:unknown})?.count??0)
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
}
