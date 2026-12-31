import {backup, type DatabaseSync} from 'node:sqlite'
import type {LiveEvent} from '../../packages/game-sdk/index.ts'


export type ViewerSegment='new'|'returning'|'regular'|'sultan'
export type ReputationStatus='TELADAN'|'NETRAL'|'BURONAN'

export type ViewerSegmentInput={
  visits:number
  comments:number
  orders:number
  gifts:number
  totalLikes?:number
  totalCoins?:number
}

/** Klasifikasi segmen audiens standar S27 lintas-game: new | returning | regular | sultan. */
export function classifyViewerSegment(p:ViewerSegmentInput):ViewerSegment{
  const likes=Number(p.totalLikes??0)
  const coins=Number(p.totalCoins??0)
  if(p.gifts>=1 || coins>=10) return 'sultan'
  if(p.visits>=5 || p.comments>=20 || likes>=200) return 'regular'
  if(p.visits>=2 || p.orders>=2) return 'returning'
  return 'new'
}

function localDateIso(nowMs:number):string{
  const d=new Date(nowMs)
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}

function ensureColumns(db:DatabaseSync, table:string, cols:readonly [string,string][]){
  const existing=new Set(
    (db.prepare(`PRAGMA table_info(${table})`).all() as Array<{name?:unknown}>).map(r=>String(r.name))
  )
  const missing=cols.filter(([name])=>!existing.has(name))
  if(!missing.length) return
  db.exec('BEGIN')
  try {
    for(const [name,ddl] of missing) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${ddl}`)
    db.exec('COMMIT')
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
}

/** Identitas penonton lokal (Standar S27 + Blueprint v2 Universal); sengaja terpisah dari log anonim. */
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
    CREATE TABLE IF NOT EXISTS viewer_session_quota (
      game_id TEXT NOT NULL, source TEXT NOT NULL, session_id TEXT NOT NULL, user_id TEXT NOT NULL,
      free_actions_used INTEGER NOT NULL DEFAULT 0, unlocked_until INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL,
      PRIMARY KEY(game_id,source,session_id,user_id)
    );
    CREATE TABLE IF NOT EXISTS bakso_order_quota (
      game_id TEXT NOT NULL, source TEXT NOT NULL, session_id TEXT NOT NULL, user_id TEXT NOT NULL,
      accepted_orders INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL,
      PRIMARY KEY(game_id,source,session_id,user_id)
    );
    CREATE TABLE IF NOT EXISTS user_session_energy (
      game_id TEXT NOT NULL, source TEXT NOT NULL, session_id TEXT NOT NULL, user_id TEXT NOT NULL,
      likes INTEGER NOT NULL DEFAULT 0, energy INTEGER NOT NULL DEFAULT 0,
      vip_unlocks INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL,
      PRIMARY KEY(game_id,source,session_id,user_id)
    );
    CREATE TABLE IF NOT EXISTS voice_rules (
      game_id TEXT NOT NULL, rule_code TEXT NOT NULL, threshold INTEGER NOT NULL DEFAULT 1,
      cooldown_sec INTEGER NOT NULL DEFAULT 60, priority INTEGER NOT NULL DEFAULT 50,
      enabled INTEGER NOT NULL DEFAULT 1, template TEXT NOT NULL,
      PRIMARY KEY(game_id,rule_code)
    );
    CREATE TABLE IF NOT EXISTS dash_animations (
      anim_key TEXT PRIMARY KEY, weight INTEGER NOT NULL DEFAULT 10,
      enabled INTEGER NOT NULL DEFAULT 1, last_played_at INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS payment_incidents (
      id INTEGER PRIMARY KEY AUTOINCREMENT, game_id TEXT NOT NULL, source TEXT NOT NULL,
      session_id TEXT NOT NULL, user_id TEXT NOT NULL, incident_type TEXT NOT NULL,
      anim_key TEXT, rescuer_user_id TEXT, occurred_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS bakso_scores (
      game_id TEXT NOT NULL, source TEXT NOT NULL, user_id TEXT NOT NULL, username TEXT NOT NULL,
      points INTEGER NOT NULL DEFAULT 0, served_orders INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL,
      PRIMARY KEY(game_id,source,user_id)
    );
    CREATE INDEX IF NOT EXISTS automatic_cta_export ON automatic_cta(game_id,source,occurred_at);
    CREATE INDEX IF NOT EXISTS viewer_events_user ON viewer_events(game_id,source,user_id,occurred_at);
    CREATE INDEX IF NOT EXISTS viewer_speech_user ON viewer_speech(game_id,source,user_id,occurred_at);
    CREATE INDEX IF NOT EXISTS viewer_profiles_seen ON viewer_profiles(last_seen);
  `)
  ensureColumns(db, 'viewer_profiles', [
    ['total_likes', 'INTEGER NOT NULL DEFAULT 0'],
    ['total_coins', 'INTEGER NOT NULL DEFAULT 0'],
    ['total_wins', 'INTEGER NOT NULL DEFAULT 0'],
    ['last_cta_at', 'INTEGER NOT NULL DEFAULT 0'],
    ['visit_days', 'INTEGER NOT NULL DEFAULT 1'],
    ['last_visit_date', 'TEXT'],
    ['rank_title', "TEXT NOT NULL DEFAULT 'Warga'"],
    ['reputation_status', "TEXT NOT NULL DEFAULT 'NETRAL'"],
    ['helper_count', 'INTEGER NOT NULL DEFAULT 0'],
    ['troll_count', 'INTEGER NOT NULL DEFAULT 0'],
    ['custom_nickname', 'TEXT'],
    ['honest_pay_count', 'INTEGER NOT NULL DEFAULT 0'],
    ['dine_dash_count', 'INTEGER NOT NULL DEFAULT 0'],
    ['unpaid_bowls', 'INTEGER NOT NULL DEFAULT 0'],
    ['follow_status', "TEXT NOT NULL DEFAULT 'unknown'"],
    ['follow_observed_at', 'INTEGER NOT NULL DEFAULT 0']
  ])
  const seedDash = db.prepare(`INSERT OR IGNORE INTO dash_animations(anim_key, weight, enabled, last_played_at) VALUES (?, 10, 1, 0)`)
  const defaultDashKeys = ['CHEF_LADLE_CHASE','SLIP_FALL','DISHWASH_PENALTY','SNEAK_SPOTLIGHT','LEFT_SHOE_DASH','PET_CHASE']
  const existingDashCount = Number((db.prepare(`SELECT COUNT(*) AS c FROM dash_animations`).get() as {c?:unknown})?.c ?? 0)
  if (existingDashCount < defaultDashKeys.length) {
    db.exec('BEGIN')
    try {
      for (const k of defaultDashKeys) seedDash.run(k)
      db.exec('COMMIT')
    } catch (err) { db.exec('ROLLBACK'); throw err }
  }
  const find=(gameId:string,source:LiveEvent['source'],userId:string)=>{
    const row=db.prepare(`SELECT username,first_seen AS firstSeen,last_seen AS lastSeen,visits,comments,orders,follows,gifts,
      last_visit_session AS lastVisitSession,total_likes AS totalLikes,total_coins AS totalCoins,total_wins AS totalWins,
      last_cta_at AS lastCtaAt,visit_days AS visitDays,last_visit_date AS lastVisitDate,rank_title AS rankTitle,
      reputation_status AS reputationStatus,helper_count AS helperCount,troll_count AS trollCount,custom_nickname AS customNickname,
      follow_status AS followStatus,follow_observed_at AS followObservedAt
      FROM viewer_profiles WHERE game_id=? AND source=? AND user_id=?`).get(gameId,source,userId)
    return row ? {
      username:String(row.username),firstSeen:Number(row.firstSeen),lastSeen:Number(row.lastSeen),
      visits:Number(row.visits),comments:Number(row.comments),orders:Number(row.orders),
      follows:Number(row.follows),gifts:Number(row.gifts),
      lastVisitSession:row.lastVisitSession==null?null:String(row.lastVisitSession),
      totalLikes:Number(row.totalLikes??0),totalCoins:Number(row.totalCoins??0),totalWins:Number(row.totalWins??0),
      lastCtaAt:Number(row.lastCtaAt??0),visitDays:Number(row.visitDays??1),
      lastVisitDate:row.lastVisitDate==null?null:String(row.lastVisitDate),
      rankTitle:String(row.rankTitle??'Warga'),
      reputationStatus:(String(row.reputationStatus??'NETRAL') as ReputationStatus),
      helperCount:Number(row.helperCount??0),trollCount:Number(row.trollCount??0),
      customNickname:row.customNickname==null?null:String(row.customNickname),
      followStatus:(row.followStatus==='following'||row.followStatus==='not_following'?row.followStatus:'unknown') as 'following'|'not_following'|'unknown',
      followObservedAt:Number(row.followObservedAt??0)
    } : null
  }
  const list=(gameId:string,source:LiveEvent['source'])=>db.prepare(`SELECT user_id AS userId,username,last_seen AS lastSeen,visits,comments,orders
    FROM viewer_profiles WHERE game_id=? AND source=? ORDER BY last_seen DESC LIMIT 20`).all(gameId,source)
  const history=(gameId:string,source:LiveEvent['source'],userId:string)=>db.prepare(`SELECT event_id AS eventId,occurred_at AS occurredAt,kind,outcome,comment_text AS commentText
    FROM viewer_events WHERE game_id=? AND source=? AND user_id=? ORDER BY occurred_at,event_id`).all(gameId,source,userId)
  const speech=(gameId:string,source:LiveEvent['source'],userId:string)=>db.prepare(`SELECT event_id AS eventId,occurred_at AS occurredAt,stage,text,category
    FROM viewer_speech WHERE game_id=? AND source=? AND user_id=? ORDER BY occurred_at,event_id`).all(gameId,source,userId)
  // Preserve stored history indefinitely. This no-op keeps the existing store API compatible.
  function prune(_now=Date.now()){}
  function record(gameId:string,event:LiveEvent,sessionId:string,outcome:string,orderAccepted=false,coins=0){
    if(!/^[a-z0-9-]{1,48}$/.test(gameId) || !event.user.id.trim() || !event.user.username.trim() || !event.id.trim()) return false
    const now=Date.now()
    const today=localDateIso(now)
    const username=event.user.username.replace(/[\r\n\t<>]/g,' ').trim().slice(0,64)
    if(!username) return false
    const comment=event.type==='COMMENT' ? event.data.message.replace(/@[a-zA-Z0-9_.]+/g,'@penonton').replace(/\s+/g,' ').trim().slice(0,200) : null
    const likeInc=event.type==='LIKE' && outcome==='accepted' ? Math.max(0, Math.floor(Number((event.data as {count?:unknown})?.count ?? 1) || 0)) : 0
    const coinInc=event.type==='GIFT' && outcome==='accepted' ? Math.max(0, Math.floor(coins || Number((event.data as {coins?:unknown})?.coins ?? 0) || 0)) : 0
    db.exec('BEGIN')
    try {
      const inserted=db.prepare(`INSERT OR IGNORE INTO viewer_events
        (game_id,source,event_id,user_id,occurred_at,kind,outcome,comment_text) VALUES (?,?,?,?,?,?,?,?)`)
        .run(gameId,event.source,event.id,event.user.id,now,event.type,outcome,comment)
      if(inserted.changes===0){db.exec('COMMIT');return false}
      const previous=find(gameId,event.source,event.user.id)
      const visit=previous?.lastVisitSession!==sessionId ? 1 : 0
      const dayInc=previous && previous.lastVisitDate && previous.lastVisitDate!==today ? 1 : 0
      const order=orderAccepted ? 1 : 0
      const observedFollow=event.user.followStatus==='following'||event.user.followStatus==='not_following'
        ? event.user.followStatus
        : event.type==='FOLLOW'&&outcome==='accepted'
          ? 'following'
          : 'unknown'
      const followObservedAt=observedFollow!=='unknown' ? now : 0
      db.prepare(`INSERT INTO viewer_profiles(game_id,source,user_id,username,first_seen,last_seen,last_visit_session,visits,comments,orders,follows,gifts,total_likes,total_coins,visit_days,last_visit_date,follow_status,follow_observed_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?,?) ON CONFLICT(game_id,source,user_id) DO UPDATE SET
        username=excluded.username,last_seen=excluded.last_seen,
        last_visit_session=CASE WHEN excluded.visits>0 THEN excluded.last_visit_session ELSE viewer_profiles.last_visit_session END,
        visits=viewer_profiles.visits+excluded.visits,comments=viewer_profiles.comments+excluded.comments,
        orders=viewer_profiles.orders+excluded.orders,follows=viewer_profiles.follows+excluded.follows,gifts=viewer_profiles.gifts+excluded.gifts,
        total_likes=viewer_profiles.total_likes+excluded.total_likes,total_coins=viewer_profiles.total_coins+excluded.total_coins,
        visit_days=viewer_profiles.visit_days+?,last_visit_date=excluded.last_visit_date,
        follow_status=CASE WHEN excluded.follow_status IN ('following','not_following') THEN excluded.follow_status ELSE viewer_profiles.follow_status END,
        follow_observed_at=CASE WHEN excluded.follow_status IN ('following','not_following') THEN excluded.follow_observed_at ELSE viewer_profiles.follow_observed_at END`)
        .run(gameId,event.source,event.user.id,username,now,now,visit?sessionId:null,visit,event.type==='COMMENT'?1:0,order,
          event.type==='FOLLOW'&&outcome==='accepted'?1:0,event.type==='GIFT'&&outcome==='accepted'?1:0,likeInc,coinInc,today,observedFollow,followObservedAt,dayInc)
      db.exec('COMMIT')
    } catch (error){db.exec('ROLLBACK');throw error}
    prune(now)
    return true
  }
  function audienceBreakdown(gameId:string,source:LiveEvent['source'],sessionId?:string){
    const rows=(sessionId
      ? db.prepare(`SELECT visits,comments,orders,gifts,total_likes AS totalLikes,total_coins AS totalCoins
          FROM viewer_profiles WHERE game_id=? AND source=? AND last_visit_session=?`).all(gameId,source,sessionId)
      : db.prepare(`SELECT visits,comments,orders,gifts,total_likes AS totalLikes,total_coins AS totalCoins
          FROM viewer_profiles WHERE game_id=? AND source=?`).all(gameId,source)
    ) as Array<Record<string,unknown>>
    const out={new:0,returning:0,regular:0,sultan:0,total:rows.length}
    for(const r of rows){
      const seg=classifyViewerSegment({
        visits:Number(r.visits??0),comments:Number(r.comments??0),orders:Number(r.orders??0),
        gifts:Number(r.gifts??0),totalLikes:Number(r.totalLikes??0),totalCoins:Number(r.totalCoins??0)
      })
      out[seg]++
    }
    return out
  }
  function touchSessionQuota(gameId:string,source:LiveEvent['source'],sessionId:string,userId:string,inc=1,unlockedUntil=0){
    const now=Date.now()
    db.prepare(`INSERT INTO viewer_session_quota(game_id,source,session_id,user_id,free_actions_used,unlocked_until,updated_at)
      VALUES(?,?,?,?,?,?,?) ON CONFLICT(game_id,source,session_id,user_id) DO UPDATE SET
      free_actions_used=viewer_session_quota.free_actions_used+excluded.free_actions_used,
      unlocked_until=MAX(viewer_session_quota.unlocked_until,excluded.unlocked_until),updated_at=excluded.updated_at`)
      .run(gameId,source,sessionId,userId,Math.max(0,inc),Math.max(0,unlockedUntil),now)
  }
  function acceptedBaksoOrders(gameId:string,source:LiveEvent['source'],sessionId:string,userId:string):number{
    const row=db.prepare('SELECT accepted_orders AS count FROM bakso_order_quota WHERE game_id=? AND source=? AND session_id=? AND user_id=?').get(gameId,source,sessionId,userId) as {count:number}|undefined
    return row?.count??0
  }
  function acceptBaksoOrder(gameId:string,source:LiveEvent['source'],sessionId:string,userId:string){
    db.prepare(`INSERT INTO bakso_order_quota(game_id,source,session_id,user_id,accepted_orders,updated_at)
      VALUES(?,?,?,?,1,?) ON CONFLICT(game_id,source,session_id,user_id) DO UPDATE SET
      accepted_orders=bakso_order_quota.accepted_orders+1,updated_at=excluded.updated_at`)
      .run(gameId,source,sessionId,userId,Date.now())
  }
  function resetSessionQuota(gameId:string,source:LiveEvent['source'],sessionId?:string){
    if(sessionId){
      db.prepare('DELETE FROM viewer_session_quota WHERE game_id=? AND source=? AND session_id=?').run(gameId,source,sessionId)
      db.prepare('DELETE FROM bakso_order_quota WHERE game_id=? AND source=? AND session_id=?').run(gameId,source,sessionId)
      db.prepare('DELETE FROM user_session_energy WHERE game_id=? AND source=? AND session_id=?').run(gameId,source,sessionId)
    } else {
      db.prepare('DELETE FROM viewer_session_quota WHERE game_id=? AND source=?').run(gameId,source)
      db.prepare('DELETE FROM bakso_order_quota WHERE game_id=? AND source=?').run(gameId,source)
      db.prepare('DELETE FROM user_session_energy WHERE game_id=? AND source=?').run(gameId,source)
    }
  }
  function getUserSessionEnergy(gameId:string,source:LiveEvent['source'],sessionId:string,userId:string){
    const row=db.prepare('SELECT likes,energy,vip_unlocks AS vipUnlocks FROM user_session_energy WHERE game_id=? AND source=? AND session_id=? AND user_id=?')
      .get(gameId,source,sessionId,userId) as {likes?:number;energy?:number;vipUnlocks?:number}|undefined
    return {likes:Number(row?.likes??0),energy:Number(row?.energy??0),vipUnlocks:Number(row?.vipUnlocks??0)}
  }
  function addUserLikesForEnergy(gameId:string,source:LiveEvent['source'],sessionId:string,userId:string,likeCount:number,likesPerEnergy:number){
    if(likeCount<=0||likesPerEnergy<=0) return getUserSessionEnergy(gameId,source,sessionId,userId)
    const now=Date.now()
    db.exec('BEGIN')
    try{
      const prev=getUserSessionEnergy(gameId,source,sessionId,userId)
      const totalLikes=prev.likes+likeCount
      const gained=Math.floor(totalLikes/likesPerEnergy)-Math.floor(prev.likes/likesPerEnergy)
      const nextEnergy=prev.energy+Math.max(0,gained)
      db.prepare(`INSERT INTO user_session_energy(game_id,source,session_id,user_id,likes,energy,vip_unlocks,updated_at)
        VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(game_id,source,session_id,user_id) DO UPDATE SET
        likes=excluded.likes,energy=excluded.energy,updated_at=excluded.updated_at`)
        .run(gameId,source,sessionId,userId,totalLikes,nextEnergy,prev.vipUnlocks,now)
      db.exec('COMMIT')
      return {likes:totalLikes,energy:nextEnergy,vipUnlocks:prev.vipUnlocks}
    }catch(err){db.exec('ROLLBACK');throw err}
  }
  function consumeUserEnergyForVip(gameId:string,source:LiveEvent['source'],sessionId:string,userId:string,cost:number,maxUnlockCount=Number.MAX_SAFE_INTEGER){
    if(cost<=0) return {unlockedCount:0,energy:getUserSessionEnergy(gameId,source,sessionId,userId).energy,vipUnlocks:getUserSessionEnergy(gameId,source,sessionId,userId).vipUnlocks}
    const now=Date.now()
    db.exec('BEGIN')
    try{
      const prev=getUserSessionEnergy(gameId,source,sessionId,userId)
      const unlockedCount=Math.min(Math.floor(prev.energy/cost),Number.isSafeInteger(maxUnlockCount)?Math.max(0,maxUnlockCount):Number.MAX_SAFE_INTEGER)
      if(unlockedCount<=0){db.exec('COMMIT');return {unlockedCount:0,energy:prev.energy,vipUnlocks:prev.vipUnlocks}}
      const nextEnergy=prev.energy-unlockedCount*cost
      const nextUnlocks=prev.vipUnlocks+unlockedCount
      db.prepare(`UPDATE user_session_energy SET energy=?,vip_unlocks=?,updated_at=? WHERE game_id=? AND source=? AND session_id=? AND user_id=?`)
        .run(nextEnergy,nextUnlocks,now,gameId,source,sessionId,userId)
      db.exec('COMMIT')
      return {unlockedCount,energy:nextEnergy,vipUnlocks:nextUnlocks}
    }catch(err){db.exec('ROLLBACK');throw err}
  }
  function remove(gameId:string,source:LiveEvent['source'],userId:string){
    db.exec('BEGIN')
    try {
      db.prepare('DELETE FROM viewer_events WHERE game_id=? AND source=? AND user_id=?').run(gameId,source,userId)
      db.prepare('DELETE FROM viewer_speech WHERE game_id=? AND source=? AND user_id=?').run(gameId,source,userId)
      db.prepare('DELETE FROM viewer_session_quota WHERE game_id=? AND source=? AND user_id=?').run(gameId,source,userId)
      db.prepare('DELETE FROM bakso_order_quota WHERE game_id=? AND source=? AND user_id=?').run(gameId,source,userId)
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
  function ensureProfileRow(gameId:string,source:LiveEvent['source'],userId:string,username:string,now:number){
    const safeName=username.replace(/[\r\n\t<>]/g,' ').trim().slice(0,64) || 'Penonton'
    db.prepare(`INSERT OR IGNORE INTO viewer_profiles(game_id,source,user_id,username,first_seen,last_seen,visits,last_visit_date)
      VALUES(?,?,?,?,?,?,1,?)`).run(gameId,source,userId,safeName,now,now,localDateIso(now))
  }
  function addBaksoScore(gameId:string,source:LiveEvent['source'],userId:string,username:string,points:number,servedOrders=0){
    if(!/^[a-z0-9-]{1,48}$/.test(gameId)||!userId.trim()||!username.trim()||!Number.isSafeInteger(points)||points<0||!Number.isSafeInteger(servedOrders)||servedOrders<0) return null
    const now=Date.now()
    const safeName=username.replace(/[\r\n\t<>]/g,' ').trim().slice(0,64) || 'Penonton'
    db.prepare(`INSERT INTO bakso_scores(game_id,source,user_id,username,points,served_orders,updated_at)
      VALUES(?,?,?,?,?,?,?) ON CONFLICT(game_id,source,user_id) DO UPDATE SET
      username=excluded.username,points=bakso_scores.points+excluded.points,
      served_orders=bakso_scores.served_orders+excluded.served_orders,updated_at=excluded.updated_at`)
      .run(gameId,source,userId,safeName,points,servedOrders,now)
    const row=db.prepare(`SELECT user_id AS id,username,points,served_orders AS servedOrders FROM bakso_scores
      WHERE game_id=? AND source=? AND user_id=?`).get(gameId,source,userId) as {id:string;username:string;points:number;servedOrders:number}
    return {id:String(row.id),username:String(row.username),points:Number(row.points),servedOrders:Number(row.servedOrders)}
  }
  function baksoScores(gameId:string,source:LiveEvent['source']){
    return (db.prepare(`SELECT user_id AS id,username,points,served_orders AS servedOrders FROM bakso_scores
      WHERE game_id=? AND source=? AND points>0 ORDER BY points DESC,served_orders DESC,updated_at DESC,username COLLATE NOCASE LIMIT 30`)
      .all(gameId,source) as Array<{id:unknown;username:unknown;points:unknown;servedOrders:unknown}>).map(row=>({
        id:String(row.id),username:String(row.username),points:Number(row.points),servedOrders:Number(row.servedOrders)
      }))
  }
  function listEnabledDashAnims():string[]{
    return (db.prepare(`SELECT anim_key FROM dash_animations WHERE enabled=1 ORDER BY anim_key`).all() as Array<{anim_key:string}>).map(r=>String(r.anim_key))
  }
  function markDashAnimPlayed(animKey:string){
    db.prepare(`UPDATE dash_animations SET last_played_at=? WHERE anim_key=?`).run(Date.now(),animKey)
  }
  function recordPaymentIncident(gameId:string,source:LiveEvent['source'],sessionId:string,userId:string,incidentType:string,animKey:string|null,rescuerUserId:string|null){
    db.prepare(`INSERT INTO payment_incidents(game_id,source,session_id,user_id,incident_type,anim_key,rescuer_user_id,occurred_at)
      VALUES(?,?,?,?,?,?,?,?)`).run(gameId,source,sessionId,userId,incidentType,animKey,rescuerUserId,Date.now())
  }
  function recordHonestPay(gameId:string,source:LiveEvent['source'],sessionId:string,userId:string,username:string){
    const now=Date.now()
    ensureProfileRow(gameId,source,userId,username,now)
    db.prepare(`UPDATE viewer_profiles SET honest_pay_count=honest_pay_count+1, last_seen=? WHERE game_id=? AND source=? AND user_id=?`)
      .run(now,gameId,source,userId)
    const row=db.prepare(`SELECT honest_pay_count AS h, dine_dash_count AS d, unpaid_bowls AS u FROM viewer_profiles WHERE game_id=? AND source=? AND user_id=?`)
      .get(gameId,source,userId) as {h?:number;d?:number;u?:number}|undefined
    const honestPayCount=Number(row?.h??1)
    const rep:ReputationStatus=Number(row?.u??0)>=3?'BURONAN':honestPayCount>=5?'TELADAN':'NETRAL'
    db.prepare(`UPDATE viewer_profiles SET reputation_status=? WHERE game_id=? AND source=? AND user_id=?`).run(rep,gameId,source,userId)
    recordPaymentIncident(gameId,source,sessionId,userId,'HONEST_PAY',null,null)
    return {honestPayCount,reputationStatus:rep}
  }
  function recordDineDash(gameId:string,source:LiveEvent['source'],sessionId:string,userId:string,username:string,animKey:string){
    const now=Date.now()
    ensureProfileRow(gameId,source,userId,username,now)
    db.prepare(`UPDATE viewer_profiles SET dine_dash_count=dine_dash_count+1, unpaid_bowls=unpaid_bowls+1, last_seen=? WHERE game_id=? AND source=? AND user_id=?`)
      .run(now,gameId,source,userId)
    const row=db.prepare(`SELECT honest_pay_count AS h, dine_dash_count AS d, unpaid_bowls AS u FROM viewer_profiles WHERE game_id=? AND source=? AND user_id=?`)
      .get(gameId,source,userId) as {h?:number;d?:number;u?:number}|undefined
    const dineDashCount=Number(row?.d??1)
    const unpaidBowls=Number(row?.u??1)
    const rep:ReputationStatus=dineDashCount>=3?'BURONAN':Number(row?.h??0)>=5?'TELADAN':'NETRAL'
    db.prepare(`UPDATE viewer_profiles SET reputation_status=? WHERE game_id=? AND source=? AND user_id=?`).run(rep,gameId,source,userId)
    recordPaymentIncident(gameId,source,sessionId,userId,'DINE_AND_DASH',animKey,null)
    return {dineDashCount,unpaidBowls,reputationStatus:rep}
  }
  function recordCleanRecord(gameId:string,source:LiveEvent['source'],sessionId:string,userId:string,username:string){
    const now=Date.now()
    ensureProfileRow(gameId,source,userId,username,now)
    const row=db.prepare(`SELECT honest_pay_count AS h FROM viewer_profiles WHERE game_id=? AND source=? AND user_id=?`)
      .get(gameId,source,userId) as {h?:number}|undefined
    const rep:ReputationStatus=Number(row?.h??0)>=5?'TELADAN':'NETRAL'
    db.prepare(`UPDATE viewer_profiles SET unpaid_bowls=0, reputation_status=?, last_seen=? WHERE game_id=? AND source=? AND user_id=?`)
      .run(rep,now,gameId,source,userId)
    recordPaymentIncident(gameId,source,sessionId,userId,'CLEAN_RECORD',null,userId)
    return {unpaidBowls:0,reputationStatus:rep}
  }
  function markViewerCtaAt(gameId:string,source:LiveEvent['source'],userId:string,nowMs=Date.now()){
    db.prepare(`UPDATE viewer_profiles SET last_cta_at=? WHERE game_id=? AND source=? AND user_id=?`)
      .run(nowMs,gameId,source,userId)
  }
  return {
    find,list,history,speech,record,audienceBreakdown,touchSessionQuota,resetSessionQuota,getUserSessionEnergy,addUserLikesForEnergy,consumeUserEnergyForVip,acceptedBaksoOrders,acceptBaksoOrder,markViewerCtaAt,baksoScores,addBaksoScore,
    listEnabledDashAnims,markDashAnimPlayed,recordPaymentIncident,recordHonestPay,recordDineDash,recordCleanRecord,
    recordSpeechForEvent,recordAutomaticCta,markAutomaticCtaShown,recordAutomaticCtaPlayback,remove,prune,backup:saveBackup
  }
}
export type ViewerStore=ReturnType<typeof createViewerStore>
