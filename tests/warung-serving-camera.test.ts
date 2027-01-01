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
  shots.tick(3000)
  shots.tick(3000)
  assert.equal(shots.start(customer('u2'),'regular'),true)
  assert.equal(shots.snapshot()?.id,2)
})

test('WB-SERVE-HANDOFF-CAM: tahap pickup, handoff, follow dan identitas sumber dikunci oleh server',()=>{
  const shots=createServingShot()
  const customer=(id:string,source='simulator')=>({id,source,username:id,seat:4,phase:'RECEIVING' as const,remaining:0})
  assert.equal(shots.start(customer('u1'),'regular',4),true)
  assert.equal(shots.snapshot()?.phase,'pickup')
  assert.equal(shots.tick(500).handoff,true)
  assert.equal(shots.snapshot()?.phase,'handoff')
  assert.equal(shots.handoff('tikfinity','u1',7),false)
  assert.equal(shots.handoff('simulator','u1',7),true)
  assert.equal(shots.snapshot()?.dialogueId,7)
  shots.tick(250)
  assert.equal(shots.snapshot()?.phase,'follow')
})

test('WB-SERVE-HANDOFF-CAM: pickup mendahului layanan dan handoff menghitung order tepat sekali',()=>{
  const game=restaurant({...defaults,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0})
  assert.equal(game.onEvent(order('u1')),'accepted')
  assert.equal(game.snapshot().servingShot,undefined)
  for(let i=0;i<30 && game.snapshot().servingShot?.phase!=='pickup';i++) game.tick?.(500)
  const pickup=game.snapshot()
  assert.equal(pickup.servedTotal,0)
  assert.equal(pickup.customers.find(c=>c.id==='u1')?.served,false)
  assert.equal(pickup.servingShot?.phase,'pickup')
  assert.equal(pickup.customers.find(c=>c.id==='u1')?.seat!==null,true)
  game.tick?.(500)
  const served=game.snapshot()
  assert.equal(served.servedTotal,1)
  assert.equal(served.customers.find(c=>c.id==='u1')?.served,true)
  assert.equal(served.customers.find(c=>c.id==='u1')?.phase,'WALK_TO_SEAT')
  assert.equal(served.servingShot?.customerId,'u1')
  assert.equal(served.servingShot?.kind,'regular')
  assert.equal(served.servingShot?.phase,'handoff')
  const firstId=served.servingShot?.id
  game.tick?.(250)
  assert.equal(game.snapshot().servingShot?.phase,'follow')
  game.tick?.(1500)
  assert.equal(game.snapshot().servingShot?.id,firstId)
  game.tick?.(250)
  assert.equal(game.snapshot().servingShot,undefined)
  game.setSessionId?.('sesi-baru')
  assert.equal(game.snapshot().servingShot,undefined)
})

test('WB-SERVE-HANDOFF-CAM: kamera VIP dimulai saat pickup dan layanan dicatat pada handoff',()=>{
  const game=restaurant({...defaults,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0})
  const gift=simulatorGift('rose')
  game.onEvent({id:'gift-u1',source:'simulator',timestamp:1,user:{id:'u1',username:'u1'},type:'GIFT',data:{...gift,giftName:'Rose',count:1,coins:1,streakId:'gift-u1',final:true}})
  for(let i=0;i<20 && game.snapshot().customers.find(c=>c.id==='u1')?.phase!=='EATING';i++) game.tick?.(500)
  assert.equal(game.snapshot().customers.find(c=>c.id==='u1')?.phase,'EATING')
  game.onEvent(order('u1'))
  assert.equal(game.snapshot().servingShot?.phase,'pickup')
  for(let i=0;i<3;i++) game.tick?.(500)
  assert.equal(game.snapshot().servingShot?.phase,'pickup')
  assert.equal(game.snapshot().scores.find(p=>p.id==='u1')?.servedOrders??0,0)
  assert.equal(Boolean(game.snapshot().customers.find(c=>c.id==='u1')?.served),false)
  game.tick?.(500)
  assert.equal(game.snapshot().servingShot?.kind,'vip')
  assert.equal(game.snapshot().servingShot?.customerId,'u1')
  assert.equal(game.snapshot().servingShot?.phase,'handoff')
  assert.equal(game.snapshot().customers.find(c=>c.id==='u1')?.served,true)
  assert.equal(game.snapshot().scores.find(p=>p.id==='u1')?.servedOrders,1)
})

test('WB-SERVE-CAMERA: ucapan bank yang benar-benar dipilih terhubung ke ID shot penyajian',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const game=restaurant({...defaults,v5Dialogue:true,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0},undefined,undefined,'simulator',createDialogueStore(db))
    game.onEvent(order('u1'))
  for(let i=0;i<30 && game.snapshot().servingShot?.phase!=='handoff';i++) game.tick?.(500)
    const snap=game.snapshot()
    assert.ok(snap.servingShot)
    assert.equal(snap.servingShot?.phase,'handoff')
    assert.ok(snap.dialogue?.category==='SERVE'||snap.dialogue?.category==='SERVE_LOYAL')
    assert.equal(snap.servingShot?.dialogueId,snap.dialogue?.id)
  } finally {db.close()}
})

test('WB-SERVE-HANDOFF-CAM: target teguran S08 membawa sumber, pelanggan, kursi, dan ID event',()=>{
  const game=restaurant({...defaults,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0,queueS08:true,eatDurationSec:30})
  for(let i=1;i<=13;i++) game.onEvent(order(`reminder-${i}`))
  for(let i=0;i<80&&!game.snapshot().reminder;i++) game.tick?.(500)
  const reminder=game.snapshot().reminder
  assert.ok(reminder)
  assert.equal(reminder?.source,'simulator')
  assert.equal(reminder?.customerId,'reminder-1')
  assert.equal(typeof reminder?.seat,'number')
  assert.match(reminder?.id??'',/^reminder-/)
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
    const reminderCam=new T.PerspectiveCamera(DEFAULT_CAMERA_FOV,9/16,.1,120)
    const reminderRig=createCameraRig(reminderCam)
    for(let frame=0;frame<30;frame++) reminderRig.step(.1,null,false,undefined,true,undefined,{id:`reminder-${id}`,customerX:x,customerZ:z})
    const warned=project(reminderCam,new T.Vector3(x,1.4,z))
    assert.ok(warned.left>=18&&warned.left<=82,`target teguran kursi ${id} keluar horizontal: ${warned.left}`)
    assert.ok(warned.top>=22&&warned.top<=76,`target teguran kursi ${id} keluar safe-zone: ${warned.top}`)
    assert.ok(warned.depth>=-1&&warned.depth<=1,`target teguran kursi ${id} di luar frustum`)
  }
})
