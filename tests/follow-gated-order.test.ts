import assert from 'node:assert/strict'
import test from 'node:test'
import {DatabaseSync} from 'node:sqlite'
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
  assert.equal(g.snapshot().customers.find(c=>c.phase==='ORDERING')?.id,'vip')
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
