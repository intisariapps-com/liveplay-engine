import assert from 'node:assert/strict'
import test from 'node:test'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {buildServer} from '../apps/server/index.ts'
import {createSession} from '../packages/core/index.ts'
import {mapTikFinity} from '../packages/connectors/tikfinity/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import {createViewerStore} from '../games/warung-bakso/viewer-store.ts'
import {createDialogueStore,isSafeDialogueText} from '../games/warung-bakso/dialogue-store.ts'
import {seedDialogueEntries} from '../games/warung-bakso/dialogue-seed.ts'
import {simulatorGift} from '../games/warung-bakso/gifts.ts'
import {nextWaitingOrder,createOrderGate} from '../games/warung-bakso/order-gate.ts'
import type {Customer} from '../games/warung-bakso/types.ts'
import {isFypSafeText} from '../packages/game-sdk/anti-static.ts'
import {adaptWarungDialogueStore} from '../apps/server/dialogue-routes.ts'

test('TikFinity follow snapshot is normalized and conflicts remain unknown',()=>{
  const frame=(a:unknown,b:unknown)=>({event:'chat',data:{msgId:'1',userId:'u',uniqueId:'A',comment:'bakso',followRole:a,followInfo:{followStatus:b}}})
  assert.equal(mapTikFinity(frame(1,1))?.user.followStatus,'following')
  assert.equal(mapTikFinity(frame(0,0))?.user.followStatus,'not_following')
  assert.equal(mapTikFinity(frame(1,0))?.user.followStatus,'unknown')
  assert.equal(mapTikFinity(frame(2,2))?.user.followStatus,'unknown')
  assert.equal(mapTikFinity(frame(undefined,undefined))?.user.followStatus,'unknown')
})

test('only accepted orders spend the two free slots; VIP remains subject to follow',()=>{
  const db=new DatabaseSync(':memory:')
  const store=createViewerStore(db)
  const s=createSession({gameId:'warung-bakso',create:()=>restaurant({...defaults,cooldown:0,npc:false,npcCount:0},undefined,undefined,'simulator',undefined,store)})
  assert.equal(s.start(),true)
  let n=0
  const order=(id:string,followStatus:'following'|'not_following'|'unknown'='not_following')=>s.dispatch({id:String(++n),source:'simulator',timestamp:n,user:{id,username:id,followStatus},type:'COMMENT',data:{message:'bakso'}},s.snapshot().sessionId)
  assert.equal(order('a'),'accepted')
  assert.equal('followStatus' in (s.snapshot().state?.customers[0]??{}),false,'status follow internal tidak disiarkan ke overlay')
  assert.equal(order('a'),'active')
  assert.equal(store.acceptedBaksoOrders('warung-bakso','simulator',s.snapshot().sessionId,'a'),1)
  const gift=simulatorGift('rose')
  assert.equal(s.dispatch({id:'gift-a',source:'simulator',timestamp:9,user:{id:'vip',username:'vip'},type:'GIFT',data:{...gift,giftName:'Rose',count:1,coins:1,streakId:'gift-a',final:true}},s.snapshot().sessionId),'accepted')
  assert.equal(order('vip'),'accepted')
  assert.equal(order('vip'),'accepted')
  assert.equal(order('vip'),'ignored')
  assert.equal(store.acceptedBaksoOrders('warung-bakso','simulator',s.snapshot().sessionId,'vip'),2)
  assert.equal(order('vip','following'),'accepted')
  assert.equal(store.acceptedBaksoOrders('warung-bakso','simulator',s.snapshot().sessionId,'vip'),3)
  s.reset();s.start()
  assert.equal(order('a'),'accepted')
  assert.equal(store.acceptedBaksoOrders('warung-bakso','simulator',s.snapshot().sessionId,'a'),1)
  assert.equal(store.acceptedBaksoOrders('warung-bakso','simulator',s.snapshot().sessionId,'vip'),0)
})

test('capacity rejection does not consume a free order',()=>{
  const db=new DatabaseSync(':memory:')
  const store=createViewerStore(db)
  const s=createSession({gameId:'warung-bakso',create:()=>restaurant({...defaults,limit:1,npc:false,npcCount:0},undefined,undefined,'simulator',undefined,store)})
  s.start()
  const sid=s.snapshot().sessionId
  const order=(id:string,eventId:string)=>s.dispatch({id:eventId,source:'simulator',timestamp:1,user:{id,username:id,followStatus:'not_following'},type:'COMMENT',data:{message:'bakso'}},sid)
  assert.equal(order('a','a1'),'accepted')
  assert.equal(order('b','b1'),'full')
  assert.equal(store.acceptedBaksoOrders('warung-bakso','simulator',sid,'b'),0)
  assert.equal(order('a','a1'),'duplicate')
  assert.equal(store.acceptedBaksoOrders('warung-bakso','simulator',sid,'a'),1)
  db.close()
})

test('simulator Follow persists for later orders and promotes an already waiting viewer',()=>{
  const db=new DatabaseSync(':memory:')
  const store=createViewerStore(db)
  const g=restaurant({...defaults,cooldown:0,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0},undefined,undefined,'simulator',undefined,store)
  g.setSessionId?.('follow-session')
  const comment=(id:string,userId:string)=>({id,source:'simulator' as const,timestamp:1,user:{id:userId,username:userId,followStatus:'unknown' as const},type:'COMMENT' as const,data:{message:'bakso'}})
  assert.equal(g.onEvent(comment('other','andi')),'accepted')
  assert.equal(g.onEvent(comment('first','budi')),'accepted')
  const follow={id:'f',source:'simulator' as const,timestamp:1,user:{id:'budi',username:'budi'},type:'FOLLOW' as const,data:{}}
  assert.equal(g.onEvent(follow),'accepted')
  store.record('warung-bakso',follow,'follow-session','accepted')
  assert.equal(store.find('warung-bakso','simulator','budi')?.follows,1)
  for(let i=0;i<6;i++) g.tick?.(500)
  assert.equal(g.snapshot().customers.find(c=>c.phase==='ORDERING')?.id,'budi')
  const vipDb=new DatabaseSync(':memory:')
  const vipStore=createViewerStore(vipDb)
  const vip=restaurant({...defaults,cooldown:0,npc:false,npcCount:0},undefined,undefined,'simulator',undefined,vipStore)
  vip.setSessionId?.('follow-session')
  const gift=simulatorGift('rose')
  assert.equal(vip.onEvent({id:'gift',source:'simulator',timestamp:1,user:{id:'budi',username:'budi'},type:'GIFT',data:{...gift,giftName:'Rose',count:1,coins:1,streakId:'gift',final:true}}),'accepted')
  for(const id of ['1','2']) assert.equal(vip.onEvent(comment(id,'budi')),'accepted')
  const vipFollow={id:'follow',source:'simulator' as const,timestamp:1,user:{id:'budi',username:'budi'},type:'FOLLOW' as const,data:{}}
  assert.equal(vip.onEvent(vipFollow),'accepted')
  vipStore.record('warung-bakso',vipFollow,'follow-session','accepted')
  assert.equal(vip.onEvent({...comment('3-explicit','budi'),user:{id:'budi',username:'budi',followStatus:'not_following'}}),'ignored','explicit simulator unfollow overrides stored Follow')
  assert.equal(vip.onEvent(comment('3','budi')),'accepted')
  const live=restaurant({...defaults,cooldown:0,npc:false,npcCount:0},undefined,undefined,'tikfinity',undefined,vipStore)
  live.setSessionId?.('live-session')
  const liveGift={id:'live-gift',source:'tikfinity' as const,timestamp:1,user:{id:'budi',username:'budi'},type:'GIFT' as const,data:{...gift,giftName:'Rose',count:1,coins:1,streakId:'live-gift',final:true}}
  assert.equal(live.onEvent(liveGift),'accepted')
  for(const id of ['live-1','live-2']) assert.equal(live.onEvent({...comment(id,'budi'),source:'tikfinity'}),'accepted')
  assert.equal(live.onEvent({...comment('live-3','budi'),source:'tikfinity'}),'ignored','LIVE cannot infer follow from simulator history')
  db.close();vipDb.close()
})

test('simulator Ikuti is recorded in SQLite even when anonymous chat evaluation is off',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'liveplay-follow-sim-'))
  const database=join(dir,'settings.db')
  const app=buildServer({token:'follow-test',database,clock:false,evalChat:false,localHttps:false})
  try{
    const base=await app.listen({host:'127.0.0.1',port:0})
    const post=async(path:string,body:unknown)=>{
      const response=await fetch(base+'/api/'+path,{method:'POST',headers:{authorization:'Bearer follow-test','content-type':'application/json'},body:JSON.stringify(body)})
      return response.json() as Promise<{result:string;sessionId?:string}>
    }
    assert.equal((await post('session/start',{})).result,'accepted')
    const operator=await post('operator',{})
    const event={id:'follow-budi',source:'simulator',timestamp:Date.now(),user:{id:'budi',username:'Budi'},type:'FOLLOW',data:{}}
    assert.equal((await post('simulate',{sessionId:operator.sessionId,event})).result,'accepted')
    assert.equal((await post('simulate',{sessionId:operator.sessionId,event})).result,'duplicate')
  }finally{await app.close()}
  const db=new DatabaseSync(database)
  try{assert.equal(createViewerStore(db).find('warung-bakso','simulator','budi')?.follows,1)}
  finally{db.close();rmSync(dir,{recursive:true,force:true})}
})

test('rejected third VIP order uses the SQLite follow-required category when V5 is enabled',()=>{
  const db=new DatabaseSync(':memory:')
  const dialogue=createDialogueStore(db)
  const viewer=createViewerStore(db)
  const g=restaurant({...defaults,v5Dialogue:true,cooldown:0,npc:false,npcCount:0},undefined,undefined,'simulator',dialogue,viewer)
  g.setSessionId?.('v5-session')
  const gift=simulatorGift('rose')
  g.onEvent({id:'g',source:'simulator',timestamp:1,user:{id:'v',username:'V'},type:'GIFT',data:{...gift,giftName:'Rose',count:1,coins:1,streakId:'g',final:true}})
  const order=(id:string)=>g.onEvent({id,source:'simulator',timestamp:2,user:{id:'v',username:'V',followStatus:'not_following'},type:'COMMENT',data:{message:'bakso'}})
  assert.equal(order('a'),'accepted')
  assert.equal(order('b'),'accepted')
  assert.equal(order('c'),'ignored')
  assert.equal(g.snapshot().dialogue?.category,'BAKSO_FOLLOW_REQUIRED')
  assert.match(g.snapshot().dialogue?.text??'',/follow|ikuti|mengikuti/i)
  db.close()
})

test('follow rejection speech is limited per viewer and resets with a new session',()=>{
  const db=new DatabaseSync(':memory:')
  const dialogue=createDialogueStore(db)
  const viewer=createViewerStore(db)
  const g=restaurant({...defaults,v5Dialogue:true,cooldown:0,npc:false,npcCount:0},undefined,undefined,'simulator',dialogue,viewer)
  g.setSessionId?.('one')
  for(const id of ['andi','budi']) for(let i=0;i<2;i++) viewer.acceptBaksoOrder('warung-bakso','simulator','one',id)
  let n=0
  const order=(userId:string)=>g.onEvent({id:String(++n),source:'simulator',timestamp:n,user:{id:userId,username:userId,followStatus:'not_following'},type:'COMMENT',data:{message:'bakso'}})
  assert.equal(order('andi'),'ignored')
  const first=g.snapshot().dialogue
  assert.equal(first?.category,'BAKSO_FOLLOW_REQUIRED')
  assert.equal(order('andi'),'ignored')
  assert.equal(g.snapshot().dialogue?.id,first?.id,'same viewer cannot repeat immediately')
  assert.equal(order('budi'),'ignored')
  assert.equal(g.snapshot().dialogue?.eventId,String(n),'another viewer may receive speech')
  g.tick?.(14999)
  assert.equal(order('andi'),'ignored')
  assert.notEqual(g.snapshot().dialogue?.eventId,String(n),'speech remains suppressed before 15 seconds')
  g.tick?.(1)
  assert.equal(order('andi'),'ignored')
  assert.equal(g.snapshot().dialogue?.eventId,String(n),'speech resumes after 15 seconds')
  g.setSessionId?.('two')
  for(let i=0;i<2;i++) viewer.acceptBaksoOrder('warung-bakso','simulator','two','andi')
  assert.equal(order('andi'),'ignored')
  assert.equal(g.snapshot().dialogue?.eventId,String(n),'new session clears suppression')
  db.close()
})

test('waiting service chooses VIP, follower, then other while preserving FIFO',()=>{
  const waiting=(id:string,followStatus:'following'|'not_following',vip=false)=>({id,username:id,source:'simulator',seat:null,phase:'WAITING' as const,remaining:0,followStatus,vip})
  const queue:Customer[]=[waiting('other-1','not_following'),waiting('follower-1','following'),waiting('vip-1','not_following',true),waiting('follower-2','following'),waiting('vip-2','following',true),waiting('other-2','not_following')]
  assert.deepEqual(Array.from({length:queue.length},()=>{
    const next=nextWaitingOrder(queue)!
    queue.splice(queue.indexOf(next),1)
    return next.id
  }),['vip-1','vip-2','follower-1','follower-2','other-1','other-2'])
  const g=restaurant({...defaults,cooldown:0,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0})
  let id=0
  const order=(userId:string,followStatus:'following'|'not_following')=>g.onEvent({id:String(++id),source:'simulator',timestamp:id,user:{id:userId,username:userId,followStatus},type:'COMMENT',data:{message:'bakso'}})
  assert.equal(order('other','not_following'),'accepted')
  assert.equal(order('follower','following'),'accepted')
  const gift=simulatorGift('rose')
  assert.equal(g.onEvent({id:'gift-vip',source:'simulator',timestamp:10,user:{id:'vip',username:'vip'},type:'GIFT',data:{...gift,giftName:'Rose',count:1,coins:1,streakId:'gift-vip',final:true}}),'accepted')
  for(let i=0;i<6;i++)g.tick?.(500)
  assert.equal(g.snapshot().customers.find(c=>c.phase==='ORDERING')?.id,'follower','gift VIP duduk tanpa order gratis; antrean order reguler tetap memproses follower')
})

test('quota atomically separates source and session; unknown status cannot spend a third slot',()=>{
  const db=new DatabaseSync(':memory:')
  const store=createViewerStore(db)
  const gate=createOrderGate(store)
  gate.setSessionId('session-1')
  assert.equal(gate.accept('simulator','same','unknown'),'accepted')
  assert.equal(gate.accept('simulator','same','not_following'),'accepted')
  assert.equal(gate.accept('simulator','same','unknown'),'follow_required')
  assert.equal(store.acceptedBaksoOrders('warung-bakso','simulator','session-1','same'),2)
  assert.equal(gate.accept('tikfinity','same','unknown'),'accepted')
  assert.equal(gate.accept('simulator','same','following'),'accepted')
  gate.setSessionId('session-2')
  assert.equal(gate.accept('simulator','same','unknown'),'accepted')
  assert.equal(store.acceptedBaksoOrders('warung-bakso','simulator','session-1','same'),3)
  assert.equal(store.acceptedBaksoOrders('warung-bakso','simulator','session-2','same'),1)
  store.resetSessionQuota('warung-bakso','simulator','session-2')
  assert.equal(store.acceptedBaksoOrders('warung-bakso','simulator','session-2','same'),0)
  assert.equal(store.acceptedBaksoOrders('warung-bakso','simulator','session-1','same'),3)
  db.close()
})

test('mode jatah non-follower: wajib follow, dua order bebas, atau tanpa batas; prioritas tetap independen',()=>{
  const gate=createOrderGate()
  gate.setSessionId('modes')
  assert.equal(gate.accept('simulator','zero','not_following',0),'follow_required')
  assert.equal(gate.accept('simulator','zero','unknown',0),'follow_required')
  assert.equal(gate.accept('simulator','zero','following',0),'accepted')

  assert.equal(gate.accept('simulator','two','not_following',2),'accepted')
  assert.equal(gate.accept('simulator','two','not_following',2),'accepted')
  assert.equal(gate.accept('simulator','two','not_following',2),'follow_required')

  for(let i=0;i<5;i++) assert.equal(gate.accept('simulator','unlimited','unknown','unlimited'),'accepted')
  assert.equal(nextWaitingOrder([
    {id:'other',username:'other',source:'simulator',seat:null,phase:'WAITING',remaining:0,followStatus:'not_following'},
    {id:'follower',username:'follower',source:'simulator',seat:null,phase:'WAITING',remaining:0,followStatus:'following'}
  ] as Customer[])?.id,'follower','prioritas follower tetap berjalan terpisah dari jatah order')
})

test('mode jatah non-follower bisa diganti saat sesi berjalan tanpa mengubah antrean prioritas',()=>{
  const g=restaurant({...defaults,nonFollowerOrderLimit:0,cooldown:0,npc:false,npcCount:0})
  assert.equal(g.onEvent({id:'unfollowed',source:'simulator',timestamp:1,user:{id:'u',username:'U',followStatus:'not_following'},type:'COMMENT',data:{message:'bakso'}}),'ignored')
  assert.equal(g.configure?.({nonFollowerOrderLimit:'unlimited'}),true)
  assert.equal(g.onEvent({id:'unlimited',source:'simulator',timestamp:2,user:{id:'v',username:'V',followStatus:'not_following'},type:'COMMENT',data:{message:'bakso'}}),'accepted')

  const vip=restaurant({...defaults,nonFollowerOrderLimit:0,cooldown:0,npc:false,npcCount:0})
  const gift=simulatorGift('rose')
  assert.equal(vip.onEvent({id:'vip-gift',source:'simulator',timestamp:1,user:{id:'vip',username:'VIP'},type:'GIFT',data:{...gift,giftName:'Rose',count:1,coins:1,streakId:'vip-gift',final:true}}),'accepted')
  assert.equal(vip.onEvent({id:'vip-unfollowed-order',source:'simulator',timestamp:2,user:{id:'vip',username:'VIP',followStatus:'not_following'},type:'COMMENT',data:{message:'bakso'}}),'ignored')
  assert.equal(vip.onEvent({id:'vip-followed-order',source:'simulator',timestamp:3,user:{id:'vip',username:'VIP',followStatus:'following'},type:'COMMENT',data:{message:'bakso'}}),'accepted')
})

test('each new speech category has 100 unique safe active SQLite rows',()=>{
  const db=new DatabaseSync(':memory:')
  const bank=adaptWarungDialogueStore(createDialogueStore(db))
  for(const category of ['BAKSO_FOLLOW_REQUIRED','VIP_ACCESS_EXPLAIN']){
    assert.ok(bank.categories.includes(category))
    const rows=db.prepare('SELECT template FROM dialogue_entries WHERE game_id=? AND category=? AND enabled=1').all('warung-bakso',category) as {template:string}[]
    assert.ok(rows.length>=100,category)
    assert.equal(new Set(rows.map(r=>r.template)).size,rows.length)
    assert.ok(rows.every(r=>isSafeDialogueText(r.template.replaceAll('{name}','N'.repeat(14)))&&isFypSafeText(r.template)))
    assert.equal(seedDialogueEntries.filter(e=>e.category===category).length,rows.length)
    assert.equal(bank.listAll().filter((entry:unknown)=>(entry as {category?:string}).category===category).length,rows.length)
  }
  db.close()
})
