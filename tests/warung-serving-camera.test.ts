import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import {simulatorGift} from '../games/warung-bakso/gifts.ts'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'
import {createServingShot} from '../games/warung-bakso/serving-shot.ts'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {createCameraRig, DEFAULT_CAMERA_FOV, shouldFrameServiceAsHero, shouldRenderServiceQueueVisitor} from '../apps/renderer-warung-bakso/camera.ts'
import {position, projectSeat} from '../apps/renderer-warung-bakso/layout.ts'

const order=(id:string)=>({id:`order-${id}`,source:'simulator' as const,timestamp:1,user:{id,username:id},type:'COMMENT' as const,data:{message:'bakso'}})

test('WB-SERVE-CAMERA: target yang sedang tampil tidak diganti oleh sajian berdekatan',()=>{
  const shots=createServingShot()
  const customer=(id:string)=>({id,source:'simulator',username:id,seat:0,phase:'WALK_TO_SEAT' as const,remaining:0})
  assert.equal(shots.start(customer('u1'),'regular'),true)
  assert.equal(shots.start(customer('u2'),'regular'),false)
  assert.equal(shots.snapshot()?.customerId,'u1')
  shots.tick(3000);shots.tick(3000);shots.tick(3000);shots.tick(3000);shots.tick(449)
  assert.equal(shots.snapshot()?.phase,'follow')
  shots.tick(1)
  assert.equal(shots.start(customer('u2'),'regular'),true)
  assert.equal(shots.snapshot()?.id,2)
})

test('WB-SERVE-HANDOFF-CAM: prep 10 detik, pickup, handoff, follow dan identitas sumber dikunci oleh server',()=>{
  const shots=createServingShot()
  const customer=(id:string,source='simulator')=>({id,source,username:id,seat:4,phase:'RECEIVING' as const,remaining:0})
  assert.equal(shots.start(customer('u1'),'regular',4),true)
  assert.equal(shots.snapshot()?.phase,'prepare')
  shots.tick(9999);assert.equal(shots.snapshot()?.phase,'prepare')
  shots.tick(1);assert.equal(shots.snapshot()?.phase,'pickup')
  assert.equal(shots.tick(650).handoff,true)
  assert.equal(shots.snapshot()?.phase,'handoff')
  assert.equal(shots.handoff('tikfinity','u1',7),false)
  assert.equal(shots.handoff('simulator','u1',7),true)
  assert.equal(shots.snapshot()?.dialogueId,7)
  shots.tick(200)
  assert.equal(shots.snapshot()?.phase,'follow')
})

test('WB-SERVE-HANDOFF-CAM: pickup mendahului layanan dan handoff menghitung order tepat sekali',()=>{
  const game=restaurant({...defaults,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0})
  assert.equal(game.onEvent(order('u1')),'accepted')
  assert.equal(game.snapshot().servingShot,undefined)
  for(let i=0;i<30 && game.snapshot().servingShot?.phase!=='prepare';i++) game.tick?.(500)
  const prep=game.snapshot()
  assert.equal(prep.servedTotal,0)
  assert.equal(prep.customers.find(c=>c.id==='u1')?.served,false)
  assert.equal(prep.servingShot?.phase,'prepare')
  assert.equal(prep.customers.find(c=>c.id==='u1')?.seat!==null,true)
  for(let i=0;i<20;i++) game.tick?.(500)
  assert.equal(game.snapshot().servingShot?.phase,'pickup')
  assert.equal(game.snapshot().servedTotal,0)
  for(let i=0;i<3 && game.snapshot().servingShot?.phase!=='handoff';i++) game.tick?.(500)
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

test('WB-SERVE-HANDOFF-CAM: kamera VIP memberi prep 10 detik lalu layanan dicatat pada handoff',()=>{
  const game=restaurant({...defaults,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0})
  const gift=simulatorGift('rose')
  game.onEvent({id:'gift-u1',source:'simulator',timestamp:1,user:{id:'u1',username:'u1'},type:'GIFT',data:{...gift,giftName:'Rose',count:1,coins:1,streakId:'gift-u1',final:true}})
  for(let i=0;i<20 && game.snapshot().customers.find(c=>c.id==='u1')?.phase!=='EATING';i++) game.tick?.(500)
  assert.equal(game.snapshot().customers.find(c=>c.id==='u1')?.phase,'EATING')
  game.onEvent(order('u1'))
  assert.equal(game.snapshot().servingShot?.phase,'prepare')
  for(let i=0;i<19;i++) game.tick?.(500)
  assert.equal(game.snapshot().servingShot?.phase,'prepare')
  game.tick?.(500)
  assert.equal(game.snapshot().servingShot?.phase,'pickup')
  assert.equal(game.snapshot().scores.find(p=>p.id==='u1')?.servedOrders??0,0)
  assert.equal(Boolean(game.snapshot().customers.find(c=>c.id==='u1')?.served),false)
  for(let i=0;i<4 && game.snapshot().servingShot?.phase!=='handoff';i++) game.tick?.(500)
  assert.equal(game.snapshot().servingShot?.kind,'vip')
  assert.equal(game.snapshot().servingShot?.customerId,'u1')
  assert.equal(game.snapshot().servingShot?.phase,'handoff')
  assert.equal(game.snapshot().customers.find(c=>c.id==='u1')?.served,true)
  assert.equal(game.snapshot().scores.find(p=>p.id==='u1')?.servedOrders,1)
})

test('WB-SERVE-HERO: ucapan ORDER_ACTIVE V5 terhubung ke pelanggan shot yang sedang disiapkan',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const game=restaurant({...defaults,v5Dialogue:true,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0},undefined,undefined,'simulator',createDialogueStore(db))
    game.onEvent(order('u1'))
  for(let i=0;i<30 && game.snapshot().servingShot?.phase!=='prepare';i++) game.tick?.(500)
    const snap=game.snapshot()
    assert.ok(snap.servingShot)
    assert.equal(snap.servingShot?.phase,'prepare')
    assert.equal(snap.dialogue?.category,'ORDER_ACTIVE')
    assert.equal(snap.servingShot?.customerId,'u1')
  } finally {db.close()}
})

test('WB-SERVE-HERO: fase prep V5 mengeluarkan ORDER_ACTIVE sebelum skor/handoff',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const game=restaurant({...defaults,v5Dialogue:true,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0},undefined,undefined,'simulator',createDialogueStore(db))
    game.onEvent(order('prep'))
    for(let i=0;i<30&&game.snapshot().servingShot?.phase!=='prepare';i++) game.tick?.(500)
    const snap=game.snapshot()
    assert.equal(snap.servingShot?.phase,'prepare')
    assert.equal(snap.dialogue?.category,'ORDER_ACTIVE')
    assert.equal(snap.servedTotal,0)
    assert.equal(snap.customers.find(c=>c.id==='prep')?.served,false)
  } finally {db.close()}
})

test('WB-SERVE-HANDOFF-CAM: target teguran S08 membawa sumber, pelanggan, kursi, dan ID event',()=>{
  const game=restaurant({...defaults,npc:false,npcCount:0,maxBowls:0,autoCleanSec:0,queueS08:true,eatDurationSec:600})
  for(let i=1;i<=13;i++) game.onEvent(order(`reminder-${i}`))
  for(let i=0;i<700&&!game.snapshot().reminder;i++) game.tick?.(500)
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
    for(const phase of ['prepare','pickup','handoff','follow'] as const){
      const phaseCam=new T.PerspectiveCamera(DEFAULT_CAMERA_FOV,9/16,.1,120)
      const phaseRig=createCameraRig(phaseCam)
      for(let frame=0;frame<30;frame++) phaseRig.step(.1,null,false,undefined,true,{id:id+1,customerX:x,customerZ:z,kind,phase})
      const chef=project(phaseCam,new T.Vector3(-.56,2,-2.46))
      const customer=project(phaseCam,new T.Vector3(x,1.4,z))
      for(const [name,p] of [['Koki',chef],['pembeli',customer]] as const){
        assert.ok(p.left>=18&&p.left<=82,`${name} slot ${id} fase ${phase} keluar frame horizontal: ${p.left}`)
        assert.ok(p.top>=22&&p.top<=76,`${name} slot ${id} fase ${phase} keluar zona tengah: ${p.top}`)
        assert.ok(p.depth>=-1&&p.depth<=1,`${name} slot ${id} fase ${phase} di luar frustum`)
      }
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

test('WB-SERVE-HERO: layanan mendapat Hero sementara dan pelanggan lain tetap dirender di luar shot',()=>{
  assert.equal(shouldFrameServiceAsHero(1,true,'default',false),true)
  assert.equal(shouldFrameServiceAsHero(1,true,'closeup',false),true)
  assert.equal(shouldFrameServiceAsHero(1,false,'closeup',false),true,'mode Hero manual tetap mengikuti shot layanan saat Auto-Cam OFF')
  assert.equal(shouldFrameServiceAsHero(1,false,'default',false),false)
  assert.equal(shouldFrameServiceAsHero(1,true,'iso',false),false)
  assert.equal(shouldFrameServiceAsHero(1,true,'orbit',false),false)
  assert.equal(shouldFrameServiceAsHero(1,true,'default',true),false)
  assert.equal(shouldFrameServiceAsHero(1,false,'closeup',true),false,'gift tetap mengambil prioritas atas Hero layanan')
  assert.equal(shouldRenderServiceQueueVisitor(true,0,false),true,'antrean tetap dirender, bukan disembunyikan')
  assert.equal(shouldRenderServiceQueueVisitor(true,9,false),true,'sepuluh slot antrean tetap dirender')
  assert.equal(shouldRenderServiceQueueVisitor(true,10,false),false,'batas maksimum sepuluh avatar antre dipertahankan')
  assert.equal(shouldRenderServiceQueueVisitor(true,10,true),true,'target layanan tetap dirender')
  assert.equal(shouldRenderServiceQueueVisitor(false,10,false),true)
  const camera=new T.PerspectiveCamera(DEFAULT_CAMERA_FOV,9/16,.1,120)
  const rig=createCameraRig(camera)
  const focus={id:10,customerX:0,customerZ:-.64,kind:'regular' as const,phase:'prepare' as const}
  for(let frame=0;frame<30;frame++) rig.step(.1,null,false,undefined,true,focus)
  assert.ok(Math.abs(camera.fov-46)<.1,'fase prepare langsung memakai lensa Hero Close-Up 9:16')
  rig.setManualMode('closeup')
  for(let frame=0;frame<30;frame++) rig.step(.1,null,false,undefined,false,{...focus,id:11})
  assert.ok(Math.abs(camera.fov-46)<.1,'mode Hero manual mengikuti target sajian alih-alih mempertahankan close-up statis')
  const switchedCamera=new T.PerspectiveCamera(DEFAULT_CAMERA_FOV,9/16,.1,120)
  const switchedRig=createCameraRig(switchedCamera)
  switchedRig.setManualMode('iso')
  for(let frame=0;frame<2;frame++) switchedRig.step(.1,null,false,undefined,false,{...focus,id:12})
  switchedRig.setManualMode('closeup')
  for(let frame=0;frame<30;frame++) switchedRig.step(.1,null,false,undefined,false,{...focus,id:12})
  assert.ok(Math.abs(switchedCamera.fov-46)<.1,'memilih Hero saat layanan sedang berlangsung mengambil shot aktif')
})

test('WB-SERVE-HERO: antrean belakang tetap di posisi normal & kamera tarik keluar (pull-out) mengikuti avatar saat follow',()=>{
  const rendererSource=readFileSync(new URL('../apps/renderer-warung-bakso/index.ts',import.meta.url),'utf8')
  assert.equal(rendererSource.includes('serviceQueuePosition'),false,'renderer tidak boleh mengusir antrean ke serviceQueuePosition saat Hero aktif')
  const [q0x]=position('WAITING',null,0)
  assert.ok(q0x>-2&&q0x<0,'slot antrean pertama tetap berada di belakang konter, tidak diusir keluar frame')

  const heroCam=new T.PerspectiveCamera(DEFAULT_CAMERA_FOV,9/16,.1,120)
  const heroRig=createCameraRig(heroCam)
  for(let frame=0;frame<40;frame++) heroRig.step(.1,null,false,undefined,true,{id:1,customerX:0,customerZ:-.64,kind:'regular',phase:'prepare'})
  const heroZ=heroCam.position.z

  const followLeftCam=new T.PerspectiveCamera(DEFAULT_CAMERA_FOV,9/16,.1,120)
  const followLeftRig=createCameraRig(followLeftCam)
  for(let frame=0;frame<40;frame++) followLeftRig.step(.1,null,false,undefined,true,{id:2,customerX:-3.22,customerZ:2.85,kind:'regular',phase:'follow'})

  const followRightCam=new T.PerspectiveCamera(DEFAULT_CAMERA_FOV,9/16,.1,120)
  const followRightRig=createCameraRig(followRightCam)
  for(let frame=0;frame<40;frame++) followRightRig.step(.1,null,false,undefined,true,{id:3,customerX:3.22,customerZ:6.25,kind:'regular',phase:'follow'})

  assert.ok(followLeftCam.position.z>heroZ+4,`kamera fase follow harus ditarik keluar (heroZ=${heroZ.toFixed(2)}, followZ=${followLeftCam.position.z.toFixed(2)})`)
  assert.ok(followRightCam.position.z>heroZ+4,`kamera fase follow kursi kanan harus ditarik keluar (heroZ=${heroZ.toFixed(2)}, followZ=${followRightCam.position.z.toFixed(2)})`)
  assert.ok(followLeftCam.fov<45&&followLeftCam.fov>=DEFAULT_CAMERA_FOV,'FOV saat pull-out menyempit mulus mendekati DEFAULT_CAMERA_FOV')
  assert.ok(followLeftCam.position.x<followRightCam.position.x,'kamera pull-out bergeser mengikuti arah avatar kiri/kanan')
})
