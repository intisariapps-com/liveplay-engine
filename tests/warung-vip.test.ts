import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import {simulatorGift} from '../games/warung-bakso/gifts.ts'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'
import {createViewerStore} from '../games/warung-bakso/viewer-store.ts'

type VipCustomer = {id:string;source:string;phase:string;seat:number|null;vip?:boolean;vipRemainingMs?:number;vipCoins?:number}
type VipState = ReturnType<ReturnType<typeof restaurant>['snapshot']> & {
  customers: VipCustomer[]
  vipAnimation?: {customerId:string;key:string;eventId:string}
  vipDelivery?: {customerId:string;seat:number|null;variant?:string}
}

function game(){ return restaurant({...defaults,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0,queueS08:false}) }
function comment(id:string,userId:string,message:string,source:'simulator'|'tikfinity'='simulator'){
  return {id,source,timestamp:1,user:{id:userId,username:userId},type:'COMMENT' as const,data:{message}}
}
function rose(id:string,userId:string,count=1,coins=1,source:'simulator'|'tikfinity'='simulator'){
  const gift=simulatorGift('rose')
  return {id,source,timestamp:1,user:{id:userId,username:userId},type:'GIFT' as const,data:{...gift,giftName:'Rose',count,coins,streakId:id,final:true}}
}
const state=(g:ReturnType<typeof game>)=>g.snapshot() as VipState
function tickToSeat(g:ReturnType<typeof game>,userId:string){
  for(let i=0;i<40 && !state(g).customers.find(c=>c.id===userId)?.seat;i++) g.tick?.(500)
  return state(g).customers.find(c=>c.id===userId)
}

test('WB-VIP-SEAT-1COIN: gift satu koin membuka akses 30 detik dan tidak mengisi Hype bersama',()=>{
  const g=game()
  assert.equal(g.onEvent(rose('gift-1','u1')),'accepted')
  const s=state(g)
  assert.equal(s.customers.find(c=>c.id==='u1')?.vip,true)
  assert.equal(s.customers.find(c=>c.id==='u1')?.vipRemainingMs,30000)
  assert.equal('hype' in s,false)
  assert.equal(s.scores.find(p=>p.id==='u1')?.points,2)
  assert.equal(s.scores.find(p=>p.id==='u1')?.servedOrders,0,'gift menambah poin bakso, bukan pesanan tersaji')
  assert.equal(s.giftReceipt?.eventId,'gift-1')
})

test('WB-VIP-DIALOGUE: satu gift dan gift berulang memakai ucapan database akses dan tambahan waktu',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const store=createDialogueStore(db)
    const g=restaurant({...defaults,v5Dialogue:true,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0,queueS08:false},undefined,undefined,'simulator',store)
    g.onEvent(rose('vip-open','u-open'))
    assert.equal(g.snapshot().dialogue?.category,'VIP_ACCESS')
    assert.match(g.snapshot().dialogue?.text??'',/30 detik/)
    g.onEvent(rose('vip-extend','u-open'))
    assert.equal(g.snapshot().dialogue?.category,'VIP_ACCESS')
    assert.match(g.snapshot().dialogue?.text??'',/bertambah|lagi|perpanjang/i)
  } finally {db.close()}
})

test('WB-VIP-DIALOGUE: order accepted and successful VIP service each use the matching bank sub-intent',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const store=createDialogueStore(db)
    const g=restaurant({...defaults,v5Dialogue:true,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0,queueS08:false},undefined,undefined,'simulator',store)
    g.onEvent(rose('vip-order-gift','u-order'))
    tickToSeat(g,'u-order')
    g.onEvent(comment('vip-order-comment','u-order','bakso jumbo'))
    assert.equal(g.snapshot().dialogue?.category,'VIP_ORDER')
    assert.match(g.snapshot().dialogue?.text??'',/jumbo/i)
    for(let i=0;i<12;i++) g.tick?.(500)
    assert.equal(g.snapshot().dialogue?.category,'VIP_ORDER')
    assert.match(g.snapshot().dialogue?.text??'',/antar|sampai|selesai/i)
  } finally {db.close()}
})

test('leaderboard skor bakso hanya menghitung layanan saat tersaji dan poin gift, lalu bertahan lintas game instance',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const store=createViewerStore(db)
    const g=restaurant({...defaults,npc:false,maxBowls:0,autoCleanSec:0,queueS08:false},undefined,undefined,'simulator',undefined,store)
    assert.equal(g.onEvent(comment('order-1','u1','mau bakso')),'accepted')
    assert.equal(g.snapshot().scores.length,0,'pesanan antre tidak dihitung sebelum mangkok disajikan')
    for(let i=0;i<20 && (g.snapshot().servedTotal??0)<1;i++) g.tick?.(500)
    assert.deepEqual(g.snapshot().scores[0],{id:'u1',username:'u1',points:1,servedOrders:1})
    assert.equal(g.onEvent(rose('gift-1','u1')),'accepted')
    assert.equal(g.snapshot().scores[0]?.points,3,'Mawar 1 koin menambah 2 poin bakso')
    assert.equal(g.snapshot().scores[0]?.servedOrders,1,'gift tidak menambah jumlah pesanan tersaji')
    const restarted=restaurant({...defaults,npc:false,maxBowls:0,autoCleanSec:0,queueS08:false},undefined,undefined,'simulator',undefined,store)
    assert.deepEqual(restarted.snapshot().scores[0],{id:'u1',username:'u1',points:3,servedOrders:1})
  } finally {db.close()}
})

test('WB-VIP-SEAT-1COIN: count menambah akses aditif, timer berhenti di antrean dan dihitung saat duduk',()=>{
  const g=game()
  g.onEvent(rose('gift-1','u1'))
  g.onEvent(rose('gift-2','u1',2))
  assert.equal(state(g).customers[0]?.vipRemainingMs,90000)
  g.tick?.(1000)
  assert.equal(state(g).customers[0]?.vipRemainingMs,90000,'hak akses tidak berkurang saat karakter masih masuk/antre')
  const seated=tickToSeat(g,'u1')
  assert.equal(seated?.phase,'EATING')
  const remaining=seated?.vipRemainingMs??0
  assert.ok(remaining<90000 && remaining>=75000,'timer baru berjalan setelah VIP duduk')
  g.tick?.(2000)
  assert.equal(state(g).customers[0]?.vipRemainingMs,remaining-2000)
})

test('WB-VIP-SEAT-1COIN: gift berikutnya memperpanjang sesi yang sama dan milestone menampilkan efek kumulatif VIP',()=>{
  const g=game()
  g.onEvent(rose('gift-1','u1'))
  g.onEvent(rose('gift-2','u1',19))
  const s=state(g)
  assert.equal(s.customers.length,1)
  assert.equal(s.customers[0]?.vipCoins,20)
  assert.equal(s.customers[0]?.vipRemainingMs,600000)
  assert.equal(s.vipAnimation?.customerId,'u1')
  assert.equal(s.vipAnimation?.key,'giantbakso')
  g.tick?.(1000);g.tick?.(2000)
  assert.equal(state(g).giftScene?.targetCustomerId,'u1')
  assert.equal(state(g).giftScene?.key,'rose','milestone pribadi VIP tidak mengganti visual gift yang dikirim')
})

test('WB-VIP-ORDER-AT-SEAT: pesanan VIP tidak membuat pelanggan kedua dan diantrikan untuk pengantaran meja',()=>{
  const g=game()
  g.onEvent(rose('gift-1','u1'))
  const vip=tickToSeat(g,'u1')
  assert.equal(vip?.phase,'EATING')
  assert.equal(g.onEvent(comment('order-1','u1','bakso jumbo')),'accepted')
  assert.equal(g.onEvent(comment('order-2','u1','bakso pedas')),'accepted')
  assert.equal(state(g).customers.length,1)
  assert.equal(state(g).vipDelivery?.customerId,'u1')
  assert.equal(state(g).vipDelivery?.seat,vip?.seat)
  for(let i=0;i<12;i++) g.tick?.(500)
  assert.equal(state(g).customers[0]?.variant,'jumbo')
  assert.equal(state(g).scores.find(p=>p.id==='u1')?.servedOrders,2,'sajian VIP awal dan satu pesanan cepat yang selesai masing-masing dihitung')
  assert.equal(state(g).scores.find(p=>p.id==='u1')?.points,4,'poin gift ditambah satu poin per mangkok tersaji')
})

test('WB-VIP-WEATHER-FASTLANE: satu komentar cuaca VIP duduk melewati quorum tetapi cooldown tetap berlaku',()=>{
  const g=game()
  g.onEvent(rose('gift-1','u1'))
  tickToSeat(g,'u1')
  assert.equal(g.onEvent(comment('weather-1','u1','hujan')),'accepted')
  assert.equal(state(g).ambience.scene,'hujan')
  assert.equal(g.onEvent(comment('weather-2','u1','malam')),'ignored')
  assert.equal(state(g).ambience.scene,'hujan')
})

test('WB-VIP-SEAT-1COIN: KELUAR mengakhiri akses dan mengosongkan kursi',()=>{
  const g=game()
  g.onEvent(rose('gift-1','u1'))
  const vip=tickToSeat(g,'u1')
  assert.ok(vip?.seat!==null)
  assert.equal(g.onEvent(comment('leave-1','u1','keluar')),'accepted')
  const leaving=state(g).customers.find(c=>c.id==='u1')
  assert.equal(leaving?.vip,false)
  assert.equal(leaving?.seat,null)
  assert.equal(leaving?.phase,'LEAVING')
})

test('WB-VIP-DIALOGUE: keluar manual memakai ucapan VIP_EXIT dari database',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const store=createDialogueStore(db)
    const g=restaurant({...defaults,v5Dialogue:true,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0,queueS08:false},undefined,undefined,'simulator',store)
    g.onEvent(rose('exit-gift','u-exit'))
    tickToSeat(g,'u-exit')
    assert.equal(g.onEvent(comment('exit-command','u-exit','keluar')),'accepted')
    assert.equal(g.snapshot().dialogue?.category,'VIP_EXIT')
    assert.match(g.snapshot().dialogue?.text??'',/u-exit/)
  } finally {db.close()}
})
