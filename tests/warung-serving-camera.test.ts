import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import {simulatorGift} from '../games/warung-bakso/gifts.ts'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'
import {createServingShot} from '../games/warung-bakso/serving-shot.ts'
import {DatabaseSync} from 'node:sqlite'
import {createCameraRig, DEFAULT_CAMERA_FOV} from '../apps/renderer/camera.ts'
import {projectSeat} from '../apps/renderer/layout.ts'

const order=(id:string)=>({id:`order-${id}`,source:'simulator' as const,timestamp:1,user:{id,username:id},type:'COMMENT' as const,data:{message:'bakso'}})

test('WB-SERVE-CAMERA: target yang sedang tampil tidak diganti oleh sajian berdekatan',()=>{
  const shots=createServingShot()
  const customer=(id:string)=>({id,source:'simulator',username:id,seat:0,phase:'WALK_TO_SEAT' as const,remaining:0})
  assert.equal(shots.start(customer('u1'),'regular'),true)
  assert.equal(shots.start(customer('u2'),'regular'),false)
  assert.equal(shots.snapshot()?.customerId,'u1')
  shots.tick(3000)
  assert.equal(shots.start(customer('u2'),'regular'),true)
  assert.equal(shots.snapshot()?.id,2)
})

test('WB-SERVE-CAMERA: event hanya muncul setelah mangkuk benar-benar tersaji dan pulih setelah tiga detik game',()=>{
  const game=restaurant({...defaults,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0})
  assert.equal(game.onEvent(order('u1')),'accepted')
  assert.equal(game.snapshot().servingShot,undefined)
  for(let i=0;i<30 && !game.snapshot().servingShot;i++) game.tick?.(500)
  const served=game.snapshot()
  assert.equal(served.servedTotal,1)
  assert.equal(served.servingShot?.customerId,'u1')
  assert.equal(served.servingShot?.kind,'regular')
  const firstId=served.servingShot?.id
  game.tick?.(1500)
  assert.equal(game.snapshot().servingShot?.id,firstId)
  game.tick?.(1500)
  assert.equal(game.snapshot().servingShot,undefined)
  game.setSessionId?.('sesi-baru')
  assert.equal(game.snapshot().servingShot,undefined)
})

test('WB-SERVE-CAMERA: delivery VIP menerbitkan event tersendiri setelah empat detik',()=>{
  const game=restaurant({...defaults,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0})
  const gift=simulatorGift('rose')
  game.onEvent({id:'gift-u1',source:'simulator',timestamp:1,user:{id:'u1',username:'u1'},type:'GIFT',data:{...gift,giftName:'Rose',count:1,coins:1,streakId:'gift-u1',final:true}})
  for(let i=0;i<20 && game.snapshot().customers.find(c=>c.id==='u1')?.phase!=='EATING';i++) game.tick?.(500)
  assert.equal(game.snapshot().customers.find(c=>c.id==='u1')?.phase,'EATING')
  game.onEvent(order('u1'))
  assert.equal(game.snapshot().servingShot,undefined)
  for(let i=0;i<12 && !game.snapshot().servingShot;i++) game.tick?.(500)
  assert.equal(game.snapshot().servingShot?.kind,'vip')
  assert.equal(game.snapshot().servingShot?.customerId,'u1')
})

test('WB-SERVE-CAMERA: ucapan bank yang benar-benar dipilih terhubung ke ID shot penyajian',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const game=restaurant({...defaults,v5Dialogue:true,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0},undefined,undefined,'simulator',createDialogueStore(db))
    game.onEvent(order('u1'))
    for(let i=0;i<30 && !game.snapshot().servingShot;i++) game.tick?.(500)
    const snap=game.snapshot()
    assert.ok(snap.servingShot)
    assert.ok(snap.dialogue?.category==='SERVE'||snap.dialogue?.category==='SERVE_LOYAL')
    assert.equal(snap.servingShot?.dialogueId,snap.dialogue?.id)
  } finally {db.close()}
})

test('WB-SERVE-CAMERA: shot Auto mendekat halus dan menghormati manual, Auto-Cam OFF, serta gift',()=>{
  const cam=new T.PerspectiveCamera(DEFAULT_CAMERA_FOV,9/16,.1,120)
  const rig=createCameraRig(cam)
  const focus={id:1,customerX:0,customerZ:-.64,kind:'regular' as const}
  rig.step(.1,null,false,undefined,true,focus)
  const initial=cam.position.z
  for(let i=0;i<20;i++) rig.step(.1,null,false,undefined,true,focus)
  assert.ok(cam.position.z<initial,'Auto bergerak lebih dekat ke counter')
  const closeZ=cam.position.z
  rig.setManualMode('iso')
  for(let i=0;i<20;i++) rig.step(.1,null,false,undefined,true,focus)
  assert.ok(cam.position.z>closeZ,'mode manual mengalahkan shot')
  rig.setManualMode('default')
  for(let i=0;i<20;i++) rig.step(.1,null,false,undefined,false,focus)
  assert.ok(cam.position.z>closeZ,'Auto-Cam OFF menahan shot')
  for(let i=0;i<20;i++) rig.step(.1,{eventId:'gift-1',key:'coffee',kind:'coffee'},false,undefined,true,focus)
  assert.ok(cam.position.z>closeZ,'gift cinematic mengalahkan shot layanan')
  const before=cam.position.z
  for(let i=0;i<20;i++) rig.step(.1,null,false,undefined,true,focus)
  assert.ok(cam.position.z>before,'shot yang sudah dilewati tidak diputar terlambat setelah gift')
  const giftBlocked={...focus,id:2}
  rig.step(.1,{eventId:'gift-2',key:'coffee',kind:'coffee'},false,undefined,true,giftBlocked)
  for(let i=0;i<20;i++) rig.step(.1,null,false,undefined,true,giftBlocked)
  assert.ok(cam.position.z>closeZ,'event baru yang mulai selama gift juga dilewati')
})

test('WB-SERVE-CAMERA: wajah Koki dan penerima VIP tetap di area aman 9:16',()=>{
  const project=(camera:T.PerspectiveCamera,point:T.Vector3)=>{
    const p=point.project(camera)
    return {left:(p.x+1)*50,top:(1-p.y)*50,depth:p.z}
  }
  for(const [id,x,z,kind] of [[0,0,-.64,'regular'],...Array.from({length:12},(_,i)=>[i+1,...projectSeat(i),'vip'])] as [number,number,number,'regular'|'vip'][]){
    const cam=new T.PerspectiveCamera(DEFAULT_CAMERA_FOV,9/16,.1,120)
    const rig=createCameraRig(cam)
    for(let frame=0;frame<30;frame++) rig.step(.1,null,false,undefined,true,{id:id+1,customerX:x,customerZ:z,kind})
    const chef=project(cam,new T.Vector3(-.56,2,-2.46))
    const customer=project(cam,new T.Vector3(x,1.4,z))
    for(const [name,p] of [['Koki',chef],['pembeli',customer]] as const){
      assert.ok(p.left>=18&&p.left<=82,`${name} slot ${id} keluar frame horizontal: ${p.left}`)
      assert.ok(p.top>=22&&p.top<=76,`${name} slot ${id} keluar zona tengah: ${p.top}`)
      assert.ok(p.depth>=-1&&p.depth<=1,`${name} slot ${id} di luar frustum`)
    }
  }
})
