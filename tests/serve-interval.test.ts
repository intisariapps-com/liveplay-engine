import assert from 'node:assert/strict'
import test from 'node:test'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults,isLiveRules} from '../games/warung-bakso/preset.ts'
import {simulatorGift} from '../games/warung-bakso/gifts.ts'
import {createServingShot} from '../games/warung-bakso/serving-shot.ts'

const order=(id:string)=>({id:`order-${id}`,source:'simulator' as const,timestamp:1,user:{id,username:id},type:'COMMENT' as const,data:{message:'bakso'}})

test('WB-SERVE-INTERVAL-TTS: validasi 0–120 detik dan jeda bawaan mati',()=>{
  assert.equal(defaults.serveIntervalSec,0)
  assert.equal(isLiveRules({serveIntervalSec:0}),true)
  assert.equal(isLiveRules({serveIntervalSec:120}),true)
  assert.equal(isLiveRules({serveIntervalSec:-1}),false)
  assert.equal(isLiveRules({serveIntervalSec:121}),false)
})

test('WB-SERVE-INTERVAL-TTS: clock interval berhenti saat waktu game tidak maju dan dihapus pada reset sesi',()=>{
  const clock=createServingShot()
  clock.served(1000)
  assert.equal(clock.canServe(1000,12),false)
  assert.equal(clock.canServe(12999,12),false)
  assert.equal(clock.canServe(13000,12),true)
  assert.equal(clock.canServe(1000,0),true)
  clock.reset()
  assert.equal(clock.canServe(1000,12),true)
})

test('WB-SERVE-INTERVAL-TTS: sajian kedua menunggu 15 detik setelah sajian pertama; ubah aturan tanpa reset membebaskannya',()=>{
  const game=restaurant({...defaults,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0,serveIntervalSec:15})
  game.setSessionId?.('serve-interval-session')
  assert.equal(game.onEvent(order('a')),'accepted')
  assert.equal(game.onEvent(order('b')),'accepted')
  for(let i=0;i<80 && (game.snapshot().servedTotal??0)<1;i++) game.tick?.(500)
  assert.equal(game.snapshot().servedTotal,1)
  for(let i=0;i<20;i++) game.tick?.(500)
  assert.equal(game.snapshot().servedTotal,1)
  assert.equal(game.snapshot().customers.find(c=>c.id==='b')?.phase,'RECEIVING')
  assert.equal(game.configure?.({serveIntervalSec:0}),true)
  for(let i=0;i<35 && (game.snapshot().servedTotal??0)<2;i++) game.tick?.(500)
  assert.equal(game.snapshot().servedTotal,2)
})

test('WB-SERVE-INTERVAL-TTS: delivery VIP tidak menunggu jeda sajian reguler',()=>{
  const game=restaurant({...defaults,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0,serveIntervalSec:20})
  game.onEvent(order('regular'))
  for(let i=0;i<80 && (game.snapshot().servedTotal??0)<1;i++) game.tick?.(500)
  assert.equal(game.snapshot().servedTotal,1)
  const gift=simulatorGift('rose')
  game.onEvent({id:'gift-vip',source:'simulator',timestamp:1,user:{id:'vip',username:'vip'},type:'GIFT',data:{...gift,giftName:'Rose',count:1,coins:1,streakId:'gift-vip',final:true}})
  for(let i=0;i<20 && game.snapshot().customers.find(c=>c.id==='vip')?.phase!=='EATING';i++) game.tick?.(500)
  assert.equal(game.snapshot().customers.find(c=>c.id==='vip')?.phase,'EATING')
  game.onEvent(order('vip'))
  for(let i=0;i<35 && (game.snapshot().servedTotal??0)<2;i++) game.tick?.(500)
  assert.equal(game.snapshot().servedTotal,2,'VIP selesai setelah prep 10 detik dan delivery 4 detik meski jeda reguler 20 detik')
})

test('WB-SERVE-INTERVAL-TTS: sajian VIP tidak menunda sajian reguler berikutnya',()=>{
  const game=restaurant({...defaults,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0,serveIntervalSec:120})
  const gift=simulatorGift('rose')
  game.onEvent({id:'gift-vip-first',source:'simulator',timestamp:1,user:{id:'vip',username:'vip'},type:'GIFT',data:{...gift,giftName:'Rose',count:1,coins:1,streakId:'gift-vip-first',final:true}})
  for(let i=0;i<20 && game.snapshot().customers.find(c=>c.id==='vip')?.phase!=='EATING';i++) game.tick?.(500)
  assert.equal(game.snapshot().customers.find(c=>c.id==='vip')?.phase,'EATING')
  assert.equal(game.onEvent(order('vip')),'accepted')
  for(let i=0;i<35 && (game.snapshot().servedTotal??0)<1;i++) game.tick?.(500)
  assert.equal(game.snapshot().servedTotal,1)
  assert.equal(game.onEvent(order('regular')),'accepted')
  for(let i=0;i<80 && (game.snapshot().servedTotal??0)<2;i++) game.tick?.(500)
  assert.equal(game.snapshot().servedTotal,2,'VIP tidak memulai ulang clock jeda reguler')
})

test('WB-SERVE-INTERVAL-TTS: VIP Mawar 30 detik dapat dua sajian berurutan walau jeda reguler 120 detik',()=>{
  const game=restaurant({...defaults,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0,serveIntervalSec:120})
  const gift=simulatorGift('rose')
  game.onEvent({id:'gift-rose-fast',source:'simulator',timestamp:1,user:{id:'vip',username:'vip'},type:'GIFT',data:{...gift,giftName:'Rose',count:1,coins:1,streakId:'gift-rose-fast',final:true}})
  for(let i=0;i<20 && game.snapshot().customers.find(c=>c.id==='vip')?.phase!=='EATING';i++) game.tick?.(500)
  assert.equal(game.snapshot().customers.find(c=>c.id==='vip')?.phase,'EATING')
  assert.equal(game.onEvent(order('vip')),'accepted')
  for(let i=0;i<35 && (game.snapshot().servedTotal??0)<1;i++) game.tick?.(500)
  assert.equal(game.snapshot().servedTotal,1)
  assert.equal(game.onEvent({...order('vip'),id:'order-vip-second'}),'accepted')
  for(let i=0;i<35 && (game.snapshot().servedTotal??0)<2;i++) game.tick?.(500)
  assert.equal(game.snapshot().servedTotal,2)
  assert.ok((game.snapshot().customers.find(c=>c.id==='vip')?.vipRemainingMs??0)>0)
})
