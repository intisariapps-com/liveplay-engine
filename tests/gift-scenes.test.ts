import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import {giftEffects3d} from '../apps/renderer-warung-bakso/gifts3d.ts'
import {chefStation} from '../apps/renderer-warung-bakso/chef.ts'

test('V3-4 Rose, Coffee, fallback berganti sesuai antrean tanpa mengubah permainan',()=>{
  const s=createSession({gameId:'warung-bakso',create:()=>restaurant({...defaults,giftPoints:false})})
  s.start()
  const sid=s.snapshot().sessionId
  function gift(id:string,giftId:string,giftName:string){
    return s.dispatch({id,source:'simulator',timestamp:1,user:{id:'ayu',username:'Ayu'},type:'GIFT',data:{giftId,giftName,count:1,streakId:id,final:true}},sid)
  }
  assert.equal(gift('r','5655','Rose'),'accepted')
  s.tick(1000);s.tick(1000);s.tick(1000);s.tick(1000)
  assert.deepEqual(s.snapshot().state?.giftScene,{eventId:'r',key:'rose',kind:'flower',targetSource:'simulator',targetCustomerId:'ayu'})
  assert.equal(gift('c','coffee','Coffee'),'accepted')
  assert.equal(gift('u','unknown-123','Hadiah Uji'),'accepted')
  assert.equal(s.snapshot().state?.giftScene?.kind,'flower')
  for(let i=0;i<4;i++) s.tick(1000)
  assert.deepEqual(s.snapshot().state?.giftScene,{eventId:'c',key:'coffee',kind:'coffee',targetSource:'simulator',targetCustomerId:'ayu'})
  for(let i=0;i<5;i++) s.tick(1000)
  assert.deepEqual(s.snapshot().state?.giftScene,{eventId:'u',key:'unknown',kind:'rain',targetSource:'simulator',targetCustomerId:'ayu'})
  const state=s.snapshot().state!
  assert.equal(state.servedTotal,0,'VIP gift duduk tanpa otomatis menerima mangkuk gratis')
  assert.equal(state.customers.length,1)
  assert.equal(state.customers[0]?.vip,true)
  assert.equal(state.scores.length,0,'akses VIP tidak memberi poin order gratis saat gift dimatikan dari poin')
  assert.ok(state.tables.every(t=>t.bowls===0))
  s.pause()
  const frozen=s.snapshot()
  s.tick(1000)
  assert.deepEqual(s.snapshot(),frozen)
  s.reset()
  assert.equal(s.snapshot().state?.giftScene,undefined)
})

test('V3-4 prop tiap aksi jelas dan seluruh objek gift dilepas saat dispose',()=>{
  const scene=new T.Scene()
  const stage={append(){}} as unknown as HTMLElement
  const fx=giftEffects3d(scene,stage)
  const rose=scene.getObjectByName('gift-rose-bouquet')!
  const coffee=scene.getObjectByName('gift-coffee-cup')!
  const fallback=scene.getObjectByName('gift-fallback-bowl')!
  assert.ok(rose && coffee && fallback)
  fx.update({flower:3500},{eventId:'r',key:'rose',kind:'flower'})
  assert.equal(rose.visible,true)
  assert.ok(rose.position.x >= 0.3, 'buket rose digeser ke samping agar tidak menutup wajah koki')
  assert.equal(coffee.visible,false)
  assert.equal(fallback.visible,false)
  fx.step(1)
  fx.update({coffee:3500},{eventId:'c',key:'coffee',kind:'coffee'})
  assert.equal(rose.visible,false)
  assert.equal(coffee.visible,true)
  fx.update({rain:3500},{eventId:'u',key:'unknown',kind:'rain'})
  assert.equal(coffee.visible,false)
  assert.equal(fallback.visible,true)
  fx.update({},{})
  assert.equal(fallback.visible,false)
  fx.dispose()
  assert.equal(scene.children.length,0)
})

test('V3-4 pose koki berbeda untuk tiga aksi dan pulih saat gift selesai',()=>{
  const station=chefStation()
  station.pose(undefined,0,2,null)
  const idle=station.chef.position.clone()
  station.pose(undefined,0,2,null,'flower')
  const rose=station.hand.position.clone()
  assert.notDeepEqual(station.chef.position.toArray(),idle.toArray())
  station.pose(undefined,0,2,null,'coffee')
  assert.notDeepEqual(station.hand.position.toArray(),rose.toArray())
  station.pose(undefined,0,2,null,'rain')
  assert.notDeepEqual(station.chef.position.toArray(),idle.toArray())
  station.pose(undefined,0,2,null)
  assert.deepEqual(station.chef.position.toArray(),idle.toArray())
})
