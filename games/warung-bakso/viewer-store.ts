import {backup, type DatabaseSync} from 'node:sqlite'
import type {LiveEvent} from '../../packages/game-sdk/index.ts'

const RETENTION_MS=90*24*60*60*1000

/** Identitas penonton lokal; sengaja terpisah dari bank kalimat dan log anonim. */
export function createViewerStore(db:DatabaseSync){
  db.exec(`
    CREATE TABLE IF NOT EXISTS viewer_profiles (
      game_id TEXT NOT NULL, source TEXT NOT NULL, user_id TEXT NOT NULL,
      username TEXT NOT NULL, first_seen INTEGER NOT NULL, last_seen INTEGER NOT NULL,
      last_visit_session TEXT, visits INTEGER NOT NULL DEFAULT 0,
      comments INTEGER NOT NULL DEFAULT 0, orders INTEGER NOT NULL DEFAULT 0,
      follows INTEGER NOT NULL DEFAULT 0, gifts INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY(game_id,source,user_id)
    );
    CREATE TABLE IF NOT EXISTS viewer_events (
      game_id TEXT NOT NULL, source TEXT NOT NULL, event_id TEXT NOT NULL,
      user_id TEXT NOT NULL, occurred_at INTEGER NOT NULL, kind TEXT NOT NULL,
      outcome TEXT NOT NULL, comment_text TEXT,
      PRIMARY KEY(game_id,source,event_id)
    );
    CREATE TABLE IF NOT EXISTS viewer_speech (
      game_id TEXT NOT NULL, source TEXT NOT NULL, event_id TEXT NOT NULL,
      user_id TEXT NOT NULL, occurred_at INTEGER NOT NULL, stage TEXT NOT NULL,
      text TEXT NOT NULL, category TEXT,
      PRIMARY KEY(game_id,source,event_id,stage)
    );
    CREATE TABLE IF NOT EXISTS automatic_cta (
      game_id TEXT NOT NULL, source TEXT NOT NULL, utterance_id TEXT NOT NULL,
      occurred_at INTEGER NOT NULL, intent TEXT NOT NULL, context TEXT NOT NULL, text TEXT NOT NULL, shown_at INTEGER,
      PRIMARY KEY(game_id,source,utterance_id)
    );
    CREATE TABLE IF NOT EXISTS automatic_cta_playback (
      game_id TEXT NOT NULL, source TEXT NOT NULL, utterance_id TEXT NOT NULL,
      stage TEXT NOT NULL, occurred_at INTEGER NOT NULL,
      PRIMARY KEY(game_id,source,utterance_id,stage)
    );
    CREATE INDEX IF NOT EXISTS automatic_cta_export ON automatic_cta(game_id,source,occurred_at);
    CREATE INDEX IF NOT EXISTS viewer_events_user ON viewer_events(game_id,source,user_id,occurred_at);
    CREATE INDEX IF NOT EXISTS viewer_speech_user ON viewer_speech(game_id,source,user_id,occurred_at);
    CREATE INDEX IF NOT EXISTS viewer_profiles_seen ON viewer_profiles(last_seen);
  `)
  const find=(gameId:string,source:LiveEvent['source'],userId:string)=>{
    const row=db.prepare(`SELECT username,first_seen AS firstSeen,last_seen AS lastSeen,visits,comments,orders,follows,gifts,last_visit_session AS lastVisitSession
      FROM viewer_profiles WHERE game_id=? AND source=? AND user_id=?`).get(gameId,source,userId)
    return row ? {username:String(row.username),firstSeen:Number(row.firstSeen),lastSeen:Number(row.lastSeen),visits:Number(row.visits),comments:Number(row.comments),orders:Number(row.orders),follows:Number(row.follows),gifts:Number(row.gifts),lastVisitSession:row.lastVisitSession==null?null:String(row.lastVisitSession)} : null
  }
  const list=(gameId:string,source:LiveEvent['source'])=>db.prepare(`SELECT user_id AS userId,username,last_seen AS lastSeen,visits,comments,orders
    FROM viewer_profiles WHERE game_id=? AND source=? ORDER BY last_seen DESC LIMIT 20`).all(gameId,source)
  const history=(gameId:string,source:LiveEvent['source'],userId:string)=>db.prepare(`SELECT event_id AS eventId,occurred_at AS occurredAt,kind,outcome,comment_text AS commentText
    FROM viewer_events WHERE game_id=? AND source=? AND user_id=? ORDER BY occurred_at,event_id`).all(gameId,source,userId)
  const speech=(gameId:string,source:LiveEvent['source'],userId:string)=>db.prepare(`SELECT event_id AS eventId,occurred_at AS occurredAt,stage,text,category
    FROM viewer_speech WHERE game_id=? AND source=? AND user_id=? ORDER BY occurred_at,event_id`).all(gameId,source,userId)
  let lastPrune=0
  function prune(now=Date.now()){
    if(now-lastPrune<24*60*60*1000) return
    db.prepare('DELETE FROM viewer_events WHERE occurred_at<?').run(now-RETENTION_MS)
    db.prepare('DELETE FROM automatic_cta_playback WHERE occurred_at<?').run(now-RETENTION_MS)
    db.prepare('DELETE FROM automatic_cta WHERE occurred_at<?').run(now-RETENTION_MS)
    db.prepare('DELETE FROM viewer_speech WHERE occurred_at<?').run(now-RETENTION_MS)
    db.prepare('DELETE FROM viewer_profiles WHERE last_seen<?').run(now-RETENTION_MS)
    lastPrune=now
  }
  function record(gameId:string,event:LiveEvent,sessionId:string,outcome:string,orderAccepted=false){
    if(!/^[a-z0-9-]{1,48}$/.test(gameId) || !event.user.id.trim() || !event.user.username.trim() || !event.id.trim()) return false
    const now=Date.now()
    const username=event.user.username.replace(/[\r\n\t<>]/g,' ').trim().slice(0,64)
    if(!username) return false
    const comment=event.type==='COMMENT' ? event.data.message.replace(/@[a-zA-Z0-9_.]+/g,'@penonton').replace(/\s+/g,' ').trim().slice(0,200) : null
    db.exec('BEGIN')
    try {
      const inserted=db.prepare(`INSERT OR IGNORE INTO viewer_events
        (game_id,source,event_id,user_id,occurred_at,kind,outcome,comment_text) VALUES (?,?,?,?,?,?,?,?)`)
        .run(gameId,event.source,event.id,event.user.id,now,event.type,outcome,comment)
      if(inserted.changes===0){db.exec('COMMIT');return false}
      const previous=find(gameId,event.source,event.user.id)
      const visit=previous?.lastVisitSession!==sessionId ? 1 : 0
      const order=orderAccepted ? 1 : 0
      db.prepare(`INSERT INTO viewer_profiles(game_id,source,user_id,username,first_seen,last_seen,last_visit_session,visits,comments,orders,follows,gifts)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(game_id,source,user_id) DO UPDATE SET
        username=excluded.username,last_seen=excluded.last_seen,
        last_visit_session=CASE WHEN excluded.visits>0 THEN excluded.last_visit_session ELSE viewer_profiles.last_visit_session END,
        visits=viewer_profiles.visits+excluded.visits,comments=viewer_profiles.comments+excluded.comments,
        orders=viewer_profiles.orders+excluded.orders,follows=viewer_profiles.follows+excluded.follows,gifts=viewer_profiles.gifts+excluded.gifts`)
        .run(gameId,event.source,event.user.id,username,now,now,visit?sessionId:null,visit,event.type==='COMMENT'?1:0,order,event.type==='FOLLOW'&&outcome==='accepted'?1:0,event.type==='GIFT'&&outcome==='accepted'?1:0)
      db.exec('COMMIT')
    } catch (error){db.exec('ROLLBACK');throw error}
    prune(now)
    return true
  }
  function remove(gameId:string,source:LiveEvent['source'],userId:string){
    db.exec('BEGIN')
    try {
      db.prepare('DELETE FROM viewer_events WHERE game_id=? AND source=? AND user_id=?').run(gameId,source,userId)
      db.prepare('DELETE FROM viewer_speech WHERE game_id=? AND source=? AND user_id=?').run(gameId,source,userId)
      const deleted=db.prepare('DELETE FROM viewer_profiles WHERE game_id=? AND source=? AND user_id=?').run(gameId,source,userId)
      db.exec('COMMIT')
      return deleted.changes>0
    } catch(error){db.exec('ROLLBACK');throw error}
  }
  async function saveBackup(path:string){await backup(db,path)}
  function recordSpeechForEvent(gameId:string,source:LiveEvent['source'],eventId:string,stage:'selected',text:string,category?:string){
    const owner=db.prepare('SELECT user_id FROM viewer_events WHERE game_id=? AND source=? AND event_id=?').get(gameId,source,eventId)
    if(!owner || !text.trim()) return false
    const result=db.prepare(`INSERT OR IGNORE INTO viewer_speech
      (game_id,source,event_id,user_id,occurred_at,stage,text,category) VALUES (?,?,?,?,?,?,?,?)`)
      .run(gameId,source,eventId,String(owner.user_id),Date.now(),stage,text.replace(/\s+/g,' ').trim().slice(0,200),category??null)
    return result.changes>0
  }
  const storeCta=db.prepare(`INSERT OR IGNORE INTO automatic_cta
    (game_id,source,utterance_id,occurred_at,intent,context,text) VALUES (?,?,?,?,?,?,?)`)
  function recordAutomaticCta(gameId:string,source:LiveEvent['source'],utteranceId:string,
    intent:'gift'|'follow'|'free',context:'hype'|'interaction'|'periodic',text:string){
    const now=Date.now()
    storeCta.run(gameId,source,utteranceId,now,intent,context,text)
    prune(now)
  }
  const markShown=db.prepare(`UPDATE automatic_cta SET shown_at=?
    WHERE game_id=? AND source=? AND utterance_id=? AND shown_at IS NULL`)
  function markAutomaticCtaShown(gameId:string,source:LiveEvent['source'],utteranceId:string){
    return markShown.run(Date.now(),gameId,source,utteranceId).changes>0
  }
  const insertPlayback=db.prepare(`INSERT OR IGNORE INTO automatic_cta_playback
    (game_id,source,utterance_id,stage,occurred_at)
    SELECT game_id,source,utterance_id,?,? FROM automatic_cta WHERE game_id=? AND source=? AND utterance_id=?`)
  function recordAutomaticCtaPlayback(gameId:string,source:LiveEvent['source'],utteranceId:string,stage:'playback_started'|'playback_finished'){
    insertPlayback.run(stage,Date.now(),gameId,source,utteranceId)
  }
  return {find,list,history,speech,record,recordSpeechForEvent,recordAutomaticCta,markAutomaticCtaShown,recordAutomaticCtaPlayback,remove,prune,backup:saveBackup}
}
export type ViewerStore=ReturnType<typeof createViewerStore>
