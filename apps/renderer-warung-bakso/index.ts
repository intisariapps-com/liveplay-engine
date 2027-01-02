import {createDisplayReporter} from './display.ts'
import {mountSafeZoneGuideIfRequested, reportIntervalMs} from '../../packages/game-sdk/index.ts'
import type {Scene} from '../../games/warung-bakso/ambience.ts'
import {callToAction} from '../../games/warung-bakso/phrases.ts'
import {playback} from './ambience.ts'
import {createGiftSfx} from './gift-sfx.ts'
import {createWeather, weatherTarget} from './weather.ts'
import {createSkyProps} from './sky-props.ts'
import {createGiftWeather, weatherOverrideForGift} from './gift-weather.ts'
import {createGiftComedy} from './gift-comedy.ts'
import {createGiftPremium} from './gift-premium.ts'
import {createHologramSky, createStageSpotlights, createCrownMesh} from './hologram.ts'
import {createCameraRig, DEFAULT_CAMERA_FOV, shouldFrameServiceAsHero, shouldRenderServiceQueueVisitor} from './camera.ts'
import {shopTextBounds} from './shop-text-bounds.ts'
import {projectSafeLabel, resolveLabelStack, type LabelPlacement} from './safe-zone.ts'
import {disposeAssets} from './resources.ts'
import * as T from 'three'
import {applyPaymentOrDashPose, formatReputationBadgeLabel} from './dash-animations.ts'
import type {DashAnimKey} from '../../games/warung-bakso/payment-policy.ts'
import {subscribe,type Snapshot} from '../../packages/client/index.ts'
import {chefStation,sampleVipDelivery,type ChefServiceShot,type ChefState,type CounterServicePhase} from './chef.ts'
import {createTableStacks, createTableFurniture} from './tables.ts'
import {giftEffects3d} from './gifts3d.ts'
import {createTts} from './tts.ts'
import {createHud, playerBadge} from './hud.ts'
import {createRandomEventsVisual} from './random-events-visual.ts'
import {createClosingOverlay} from './closing.ts'
import {createPortalOverlay} from '../../packages/game-sdk/portal-overlay.ts'
import {formatVipTimerLabel} from './vip-label.ts'
import {createSignBoard} from './board.ts'
import {createStageLife} from './stage-life.ts'
import {actorRig,market,meal,flowers,kitchenTools} from './art.ts'
import {giftPresentationPosition,leavePath,paymentPath,position,seatFacing,serviceQueuePosition,tables} from './layout.ts'
import './style.css'

const stage=document.getElementById('root')!
stage.innerHTML=`<div id="call">${callToAction}</div>`
mountSafeZoneGuideIfRequested(stage)
const isPreview=window.top!==window.self
const sound=playback(stage)
const giftSfx=createGiftSfx({preview:isPreview})
let ttsEnabled=false
let ttsNeural=false
let latestSnapshot:Snapshot|undefined
let hud:ReturnType<typeof createHud>|undefined
const tts=createTts(isPreview,undefined,speaking=>{sound.setDucking(speaking);giftSfx.setDucking(speaking)},undefined,caption=>hud?.setCaption(caption),report=>display.playback(report))
const audioBus=typeof BroadcastChannel==='function' ? new BroadcastChannel('liveplay-audio-owner') : null
const previewId=crypto.randomUUID()
let previewAudioEnabled=false
const previewOwners=new Set<string>()
if(isPreview){
  if(audioBus) audioBus.onmessage=e=>{
    if(e.data?.type==='preview-query' && previewAudioEnabled){
      audioBus.postMessage({type:'preview-claim',id:previewId,active:true})
    }
  }
  window.addEventListener('message',e=>{
    if(e.source!==window.parent || e.origin!==location.origin) return
    if(e.data?.type==='liveplay:camera-mode' && (e.data.mode==='default' || e.data.mode==='iso' || e.data.mode==='closeup' || e.data.mode==='orbit')){
      cameraRig.setManualMode(e.data.mode)
      return
    }
    if(e.data?.type!=='liveplay:preview-audio' || typeof e.data.enabled!=='boolean') return
    const enabled=e.data.enabled
    previewAudioEnabled=enabled
    sound.setPreviewMuted(!enabled)
    tts.setPreviewMuted(!enabled)
    giftSfx.setPreviewMuted(!enabled)
    audioBus?.postMessage({type:'preview-claim',id:previewId,active:enabled})
    if(!enabled){
      sound()
      tts.update(false,false)
    }else if(latestSnapshot){
      sound(running && online ? latestSnapshot.state?.ambience : undefined)
    }
  })
}else if(audioBus){
  sound.setPreviewMuted(true)
  tts.setPreviewMuted(true)
  giftSfx.setPreviewMuted(true)
  const applyOwners=()=>{
    sound.setPreviewMuted(previewOwners.size>0)
    tts.setPreviewMuted(previewOwners.size>0)
    giftSfx.setPreviewMuted(previewOwners.size>0)
  }
  audioBus.onmessage=e=>{
    if(e.data?.type!=='preview-claim' || typeof e.data.id!=='string') return
    if(e.data.active) previewOwners.add(e.data.id)
    else previewOwners.delete(e.data.id)
    const claimedByPreview=previewOwners.size>0
    applyOwners()
    if(!claimedByPreview && latestSnapshot){
      sound(running && online ? latestSnapshot.state?.ambience : undefined)
    }
  }
  audioBus.postMessage({type:'preview-query'})
  window.setTimeout(applyOwners,200)
}
hud=createHud(stage,speech=>{
  if(!ttsNeural && !latestSnapshot?.state?.director && !latestSnapshot?.state?.dialogue) tts.chefSay(running && online, ttsEnabled, speech)
})
const scene=new T.Scene()
const view=new T.PerspectiveCamera(DEFAULT_CAMERA_FOV,9/16,.1,120)
const cameraRig=createCameraRig(view)
const screen=new T.WebGLRenderer({alpha:true,antialias:true})
stage.prepend(screen.domElement)
let quality=1.5
function resize(){
  const w=Math.max(1,stage.clientWidth), h=Math.max(1,stage.clientHeight)
  const textBounds=shopTextBounds(w,h)
  stage.style.setProperty('--shop-text-width',`${textBounds.maxWidth}px`)
  stage.style.setProperty('--shop-text-center',`${textBounds.center}px`)
  stage.style.setProperty('--shop-text-right',`${textBounds.right}px`)
  const scale=Math.min(1080/w,devicePixelRatio*quality)
  screen.setSize(Math.max(1,w*scale),Math.max(1,h*scale),false)
  view.aspect=w/h
  view.updateProjectionMatrix()
}
const observer=new ResizeObserver(resize)
observer.observe(stage)
const sun=new T.DirectionalLight(0xffeedb,1.86)
sun.position.set(-7,10,4)
const hemi=new T.HemisphereLight(0xfffaff,0xffdac3,1.94)
scene.add(sun,hemi,market())
const weather=createWeather(scene,stage,sun,hemi)
const skyProps=createSkyProps(scene)
const giftWeather=createGiftWeather(scene,stage)
const giftComedy=createGiftComedy(scene)
const dramaVisual=createRandomEventsVisual(scene)
const giftPremium=createGiftPremium(scene,stage)
const hologramSky=createHologramSky(scene)
const stageSpotlights=createStageSpotlights(scene)
const station=chefStation()
scene.add(station.group)
const tableFurniture=createTableFurniture(scene)
const tableStacks=createTableStacks(scene,stage)
const giftFx=giftEffects3d(scene,stage)
const flower=flowers()
const plants=[-4.18,4.18].flatMap(x=>[-3.6].map(z=>{
  const plant=flower.clone()
  plant.position.set(x,.63,z)
  scene.add(plant)
  return plant
}))
let action:ChefState|undefined,leadMs=0,counterService:CounterServicePhase=null
const sign=createSignBoard(scene)
const closingOverlay=createClosingOverlay(stage)
const stageLife=createStageLife(scene,stage)
const food=meal()
const sparkleSrc=kitchenTools().glints
const meals=tables.map(([x,z])=>{
  const m=food.clone()
  scene.add(m)
  m.position.set(x,1,z-.20)
  return m
})
const mealSparkles=tables.map(([x,z])=>{
  const s=sparkleSrc.clone()
  s.visible=false
  s.position.set(x,1.35,z-.20)
  scene.add(s)
  return s
})
const mealOccupant:(string|null)[]=[null,null,null,null]
const mealPopAt:number[]=[-10,-10,-10,-10]
const mealJumbo:boolean[]=[false,false,false,false]
const light=new T.MeshBasicMaterial({color:0xffb234})
const bulb=new T.Mesh(new T.SphereGeometry(.19,8,6),light)
for(const sign of [-1,1]){
  const l=bulb.clone()
  scene.add(l)
  l.position.set(sign*2.96,3.26,-1.49)
}
const puffMat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.64})
const puff=new T.Mesh(new T.IcosahedronGeometry(.13,1),puffMat)
const steam=Array.from({length:16},()=>puff.clone())
const meat=new T.Mesh(new T.IcosahedronGeometry(.17,1),new T.MeshLambertMaterial({color:0xcb7846}))
const rain=new T.InstancedMesh(meat.geometry,meat.material,34)
rain.frustumCulled=false
const transform=new T.Matrix4()
scene.add(rain,...steam)

const shoe=new T.Mesh(new T.SphereGeometry(.145,7,5),new T.MeshLambertMaterial({color:0x3e2631}))
const shade=new T.Mesh(new T.CircleGeometry(.57,16),new T.MeshBasicMaterial({color:0x681a1a,transparent:true,opacity:.19}))
shade.rotation.x=-Math.PI/2
const costumes=Array.from({length:5},(_,i)=>actorRig(i))
const npcCostumes=Array.from({length:8},(_,i)=>actorRig(i,true))
function visitor(index:number,npc=false){
  const rig=(npc?npcCostumes[Math.abs(index)%npcCostumes.length]:costumes[Math.abs(index)%costumes.length]).clone()
  const group=new T.Group(), body=rig.group
  const feet=[shoe.clone(),shoe.clone()]
  const shadow=shade.clone()
  shadow.position.y=.05
  const bowl=food.clone()
  bowl.position.set(0,.54,.5)
  const crown=createCrownMesh()
  crown.visible=false
  body.add(crown)
  const label=document.createElement('div')
  label.className=npc?'label npc':'label'
  stage.append(label)
  group.add(body,...feet,shadow,bowl)
  scene.add(group)
  return {
    label,group,body,rig,crown,seed:index,eatStart:-10,feet,bowl,target:new T.Vector3(),phase:'',walking:false,velocity:0,
    lastSeat:null as number|null,exitRoute:[] as T.Vector3[],npc,emote:undefined as string|undefined,variant:undefined as string|undefined,
    vipFxEvent:'',vipFxKey:undefined as string|undefined,vipFxStart:-Infinity,vipFxUntil:-Infinity
  }
}
const visitors=new Map<string,ReturnType<typeof visitor>>()
const labelBounds=new T.Box3()
let session='',running=false,online=false,raining=false,steaming=false,cheering=false
let feverActive=false,turboActive=false,autoCamEnabled=true,antiGravActive=false
let giftKind:'flower'|'coffee'|'party'|'rain'|null=null
let activeGiftScene:NonNullable<Snapshot['state']>['giftScene']
let lowQualityMode=false
let lastServed=0,lastScoreTotal=0
let sceneName:Scene='warung'
let reloadingGame=false
function refresh(s:Snapshot){
  if (s.gameId && s.gameId !== 'warung-bakso') {
    if (!reloadingGame) {
      reloadingGame = true
      window.location.reload()
    }
    return
  }
  latestSnapshot=s
  running=s.status==='running'
  const state=s.state
  ttsEnabled=!!state?.tts
  tts.setPaced(Boolean(state?.director))
  ttsNeural=(state?.ttsEngine??'neural-edge')!=='browser'
  const nextServed=state?.servedTotal??0
  const nextScoreTotal=(state?.scores??[]).reduce((a,x)=>a+x.points,0)
  if(session!==s.sessionId){
    tts.dispose()
    giftSfx.reset()
    cameraRig.reset()
    time=0
    lastServed=nextServed
    lastScoreTotal=nextScoreTotal
  }else{
    if(nextServed>lastServed && running && online) sound.ding()
    if(!ttsNeural && !state?.director && nextScoreTotal>lastScoreTotal) tts.praise(running && online, !!state?.tts, `${s.sessionId}:${nextScoreTotal}`)
    lastServed=nextServed
    lastScoreTotal=nextScoreTotal
  }
  if (s.cameraMode) cameraRig.setManualMode(s.cameraMode)
  action=state?.chef
  leadMs=0
  stage.dataset.chef=action?.phase??'idle'
  const people=state?.customers??[]
  counterService=people.some(p=>p.phase==='RECEIVING')?'RECEIVING':people.some(p=>p.phase==='ORDERING')?'ORDERING':null
  station.pose(action,0,time,counterService)
  const isClosed=state?.liveSession?.phase==='closed'
  sound(running && online && !isClosed ? state?.ambience : undefined)
  const scale=state?.quality==="low"?0.8:state?.quality==="high"?2:1.5
  if(scale!==quality){quality=scale;resize()}
  const active=new Set(people.map(p=>`${p.source}\0${p.id}`))
  const serviceHero=shouldFrameServiceAsHero(state?.servingShot?.id,state?.autoCam??true,s.cameraMode??'default',Boolean(state?.giftScene))
  for(const [key,v] of visitors){
    if(session!==s.sessionId||!active.has(key)){
      scene.remove(v.group)
      v.label.remove()
      visitors.delete(key)
    }
  }
  let queue=0
  for(const p of people){
    const queued=['WAITING','SPAWN','WALK_TO_QUEUE','ORDERING','RECEIVING'].includes(p.phase)
    const serviceTarget=state?.servingShot?.customerId===p.id&&state.servingShot.source===p.source
    const queueIndex=queue
    const visible=shouldRenderServiceQueueVisitor(queued,queueIndex,serviceTarget)
    const visitorKey=`${p.source}\0${p.id}`
    let v=visitors.get(visitorKey)
    if(p.seat!==null && v) v.lastSeat=p.seat
    const seatForPos=(p.phase==='LEAVING'||p.phase==='PAYING'||p.phase==='WALK_TO_CHEF'||p.phase==='DINE_AND_DASH') ? (v?.lastSeat ?? p.seat) : p.seat
    const giftFocus=state?.giftScene?.targetCustomerId===p.id&&(!state.giftScene.targetSource||state.giftScene.targetSource===p.source)&&!['LEAVING','DINE_AND_DASH','PAYING','WALK_TO_CHEF'].includes(p.phase)
    const [x,z]=serviceHero&&queued&&!serviceTarget
      ? serviceQueuePosition(queueIndex)
      : giftPresentationPosition(p.phase,seatForPos,queueIndex,giftFocus)
    if(queued) queue++
    const isNpc=Boolean((p as {npc?:boolean}).npc)
    if(!v){
      v=visitor([...p.username].reduce((a,c)=>a+c.charCodeAt(0),0),isNpc)
      if(p.seat!==null) v.lastSeat=p.seat
      visitors.set(visitorKey,v)
      v.group.position.set(x,0,z)
    }
    const badge=!isNpc ? playerBadge(p.id,state?.scores) : null
    const repLabel=!isNpc ? formatReputationBadgeLabel((p as {reputationBadge?:'TELADAN'|'NETRAL'|'BURONAN'}).reputationBadge) : ''
    const emoteIcon=p.emote==='dance'?' 💃':p.emote==='jump'?' 🦘':p.emote==='thumb'?' 👍':p.emote==='spicy'?' 🌶️':''
    const variantIcon=p.variant==='spicy' && !emoteIcon?' 🌶️':''
    const shortName=p.username.length>10?`${p.username.slice(0,9)}…`:p.username
    const egoTitle=state?.egoTitles?.find(item=>item.id===p.id)?.title
    const isBasicTitle=!egoTitle || egoTitle==='Tamu Baru'
    const leadIcon=repLabel ? repLabel+' ' : badge ? badge.icon+' ' : (!isNpc && isBasicTitle ? '🍜 ' : '')
    const nextLabel=`${p.vip?'👑 ':leadIcon}${shortName}${variantIcon}${emoteIcon}`
    if(v.label.textContent!==nextLabel) v.label.textContent=nextLabel
    if(p.vip) v.label.dataset.vip=formatVipTimerLabel(p.vipRemainingMs??0)
    else delete v.label.dataset.vip
    if(egoTitle && !isBasicTitle) v.label.dataset.title=egoTitle
    else delete v.label.dataset.title
    const inQueue=['WAITING','SPAWN','WALK_TO_QUEUE'].includes(p.phase)
    v.label.className=(isNpc?'label npc':p.vip?'label vip':badge?`label ${badge.tier}`:'label')+(inQueue?' in-queue':'')
    v.crown.visible=!isNpc && (Boolean(p.vip)||badge?.tier==='vip')
    const vipFx=state?.vipAnimation?.customerId===p.id&&state.vipAnimation.source===p.source?state.vipAnimation:undefined
    if(vipFx && v.vipFxEvent!==vipFx.eventId){
      v.vipFxEvent=vipFx.eventId
      v.vipFxStart=time
    }
    v.vipFxKey=vipFx?.key
    v.vipFxUntil=vipFx?time+vipFx.remainingMs/1000:-Infinity
    v.emote=p.emote
    v.variant=p.variant
    ;(v as {dashAnim?: DashAnimKey}).dashAnim=(p as {dashAnim?: DashAnimKey}).dashAnim
    v.bowl.scale.setScalar(p.variant==='jumbo'?1.35:1)
    v.group.visible=visible
    v.label.hidden=!visible
    const y=p.phase==='EATING'?.39:0
    const exiting=p.phase==='LEAVING'||p.phase==='DINE_AND_DASH'
    const wasExiting=v.phase==='LEAVING'||v.phase==='DINE_AND_DASH'
    if(exiting&&!wasExiting&&p.giftGuest){v.exitRoute=[new T.Vector3(Math.sign(v.group.position.x||1)*6.9,0,1.35)];v.velocity=v.group.position.distanceTo(v.exitRoute[0])/1.83;v.target.copy(v.exitRoute[0])
    }else if(p.phase==='WALK_TO_CHEF' && v.phase!=='WALK_TO_CHEF' && seatForPos!==null){
      v.exitRoute=paymentPath(seatForPos).map(([px,pz])=>new T.Vector3(px,0,pz))
      const route=[v.group.position,...v.exitRoute]
      const distance=route.slice(1).reduce((sum,point,i)=>sum+point.distanceTo(route[i]),0)
      v.velocity=distance/1.83
      v.target.copy(v.exitRoute[0])
    }else if(exiting && !wasExiting && v.phase && seatForPos!==null){
      v.exitRoute=leavePath(seatForPos).map(([px,pz])=>new T.Vector3(px,0,pz))
      const route=[v.group.position,...v.exitRoute]
      const distance=route.slice(1).reduce((sum,point,i)=>sum+point.distanceTo(route[i]),0)
      v.velocity=distance/1.83
      v.target.copy(v.exitRoute[0])
    }else if(!exiting || v.exitRoute.length===0){
      if(!v.target.equals(new T.Vector3(x,y,z))){
        v.target.set(x,y,z)
        const duration=p.phase.startsWith('WALK')||p.phase==='LEAVING'?1.83:.55
        v.velocity=v.group.position.distanceTo(v.target)/duration
      }
    }
    if(p.phase==='EATING' && v.phase!=='EATING') v.eatStart=time
    v.phase=p.phase
    v.bowl.visible=Boolean(p.served&&p.phase==='WALK_TO_SEAT'&&!p.vip)
  }
  session=s.sessionId
  tableStacks.update(state?.tables)
  meals.forEach((m,i)=>{
    const eater=people.find(p=>p.phase==='EATING'&&p.seat===i&&p.served)
    m.visible=!!eater
    mealJumbo[i]=eater?.variant==='jumbo'
    const nextId=eater?.id??null
    if(nextId && nextId!==mealOccupant[i]) mealPopAt[i]=time
    mealOccupant[i]=nextId
  })
  steaming=!!state?.effects.steam
  raining=!!state?.effects.rain
  cheering=!!state?.effects.cheer
  feverActive=!!state?.fever?.active
  turboActive=!!(state?.effects.turbo && state.effects.turbo>0)
  autoCamEnabled=state?.autoCam??true
  antiGravActive=state?.giftScene?.key==='antigrav'
  activeGiftScene=state?.giftScene
  giftKind=state?.giftScene?.kind ?? null
  lowQualityMode=scale<1
  giftFx.update(state?.effects, state?.giftScene)
  giftWeather.update(state?.giftScene?.key)
  giftComedy.update(state?.giftScene?.key)
  dramaVisual.update(state?.giftScene ? undefined : state?.drama?.kind)
  giftPremium.update(state?.giftScene?.key)
  hologramSky.update(state?.giftScene ? {...state.giftScene, username: state.thanks?.username} : null)
  const spotlightOn=feverActive || state?.giftScene?.key==='drone' || state?.giftScene?.key==='moneygun' || state?.giftScene?.key==='galaxy'
  stageSpotlights.update(spotlightOn, feverActive)
  puffMat.color.setHex(feverActive?0xfde047:0xffffff)
  if(state?.giftScene?.eventId) giftSfx.play(state.giftScene.key, state.giftScene.eventId, running && online)
  const inspecting=action?.phase==='inspect'
  sign.update(s, inspecting)
  if(ttsNeural){
    tts.playClip(running && online, ttsEnabled, s.ttsClip, display.displayId, state?.reminder?state.reminder.id+'|'+state.reminder.text:undefined)
  }else{
    if(s.ttsClip?.engine==='browser') tts.playClip(running && online,ttsEnabled,s.ttsClip,display.displayId)
    else tts.update(running && online, ttsEnabled, state?.thanks, state?.reminder, !!state?.tables?.some(t=>t.spilled), inspecting, state?.dialogue, s.sessionId, state?.closingSpeech)
  }
  hud!.update(s, online, inspecting, Math.floor(time))
  closingOverlay.update(s)
  portalOverlay.update(s.portal)
  sceneName=state?.ambience?.scene??'warung'
  const lampOn=!!state?.effects.lamp || weatherTarget(sceneName).nightLamp
  light.color.set(lampOn?0xffffcf:0xe78033)
  bulb.material.color.multiplyScalar(lampOn?3:1)
  stageLife.update({servedTotal:nextServed,lampOn,helper:state?.helper,lowQuality:scale<1})
}
const portalOverlay=createPortalOverlay(document.body,{setCurtain:(ratio,meta)=>closingOverlay.setPortalCurtain(ratio,meta)})
const display=createDisplayReporter(window.top!==window.self,fetch,window.name)
const disposeScene=()=>{
  clearInterval(reportTimer);sound();
  for(const a of [rain,giftFx,giftWeather,giftComedy,dramaVisual,giftPremium,hologramSky,stageSpotlights,tts,weather,skyProps,hud,closingOverlay,portalOverlay,sign,stageLife]) a.dispose()
  screen.dispose()
}
const stop=subscribe(refresh,active=>{
  online=active
  if(!active) {
    ttsEnabled=false
    sound()
    tts.update(false,false)
  }
},disposeScene)
// Sampling outside the render loop lets a live page report a stalled canvas.
const reportTimer=window.setInterval(()=>{
  void display.report(session,online,document.hidden)
},reportIntervalMs)
let previous=0,time=0,lastHudSec=-1
function frame(now:number){
  const dt=Math.min(.15,(now-previous)/1000)
  if(dt<.031) return
  previous=now
  const advance=running&&online?dt:0
  time+=advance
  const sec=Math.floor(time)
  if(sec!==lastHudSec){lastHudSec=sec;hud!.tick(sec)}
  // Smooth one 100 ms simulation step only. Never finish an action locally.
  leadMs=Math.min(100,leadMs+advance*1000)
  const shot=latestSnapshot?.state?.servingShot
  const target=shot?visitors.get(`${shot.source}\0${shot.customerId}`):undefined
  const delivery=latestSnapshot?.state?.vipDelivery
  const deliveryPose=delivery?sampleVipDelivery(delivery.seat,Math.min(.999999,(delivery.elapsedMs+leadMs)/Math.max(1,delivery.durationMs))):undefined
  const serviceFocus=shot && target && latestSnapshot?.state?.liveSession?.phase==='open'
    ? {id:shot.id,customerX:target.group.position.x,customerZ:target.group.position.z,kind:shot.kind,phase:shot.phase,chefX:deliveryPose?.x,chefZ:deliveryPose?.z} : undefined
  const reminder=latestSnapshot?.state?.reminder
  const reminderTarget=reminder?.source&&reminder.customerId?visitors.get(`${reminder.source}\0${reminder.customerId}`):undefined
  const reminderFocus=reminder&&reminderTarget?{id:reminder.id,customerX:reminderTarget.group.position.x,customerZ:reminderTarget.group.position.z}:undefined
  cameraRig.step(advance,activeGiftScene,lowQualityMode,giftComedy.corgiX(),autoCamEnabled,serviceFocus,reminderFocus)
  const closingFarewell = Boolean(latestSnapshot?.state?.liveSession?.farewell)
  const closingWave = latestSnapshot?.state?.liveSession?.phase === 'closing' && !closingFarewell ? 'flower' : null
  const serviceShot:ChefServiceShot|undefined=shot?{kind:shot.kind,phase:shot.phase??'handoff'}:undefined
  station.pose(action,leadMs,time,counterService,giftKind ?? closingWave,activeGiftScene?.key ?? null,turboActive,closingFarewell,
    delivery?{seat:delivery.seat,progress:Math.min(1,(delivery.elapsedMs+leadMs)/Math.max(1,delivery.durationMs)),handedOff:delivery.handedOff}:undefined,serviceShot)
  const activeScene=weatherOverrideForGift(activeGiftScene?.key,sceneName)
  weather.step(advance,activeScene,time,()=>sound.thunder())
  skyProps.step(advance,activeScene,activeGiftScene?.key ?? null,time)
  giftWeather.step(time)
  giftComedy.step(time)
  dramaVisual.step(time)
  giftPremium.step(time)
  giftFx.step(time)
  hologramSky.step(time, view)
  stageSpotlights.step(time)
  tableFurniture.stepAntiGrav(antiGravActive,time,advance)
  tableStacks.stepAntiGrav(antiGravActive,time,advance)
  if(activeGiftScene?.key==='lightning'){
    const blink=Math.sin(time*28)>0
    light.color.setHex(blink?0xffffff:0x78350f)
  }
  stageLife.step(advance,time,{
    windy:sceneName==='angin'||sceneName==='hujan'||sceneName==='petir',
    cheering,
    view,
    hologramActive:hologramSky.sprite.visible
  })
  meals.forEach((m,i)=>{
    if(!m.visible){mealSparkles[i].visible=false;return}
    const age=Math.max(0,time-mealPopAt[i])
    const base=mealJumbo[i]?1.35:1
    const pop=age<.34?base*(.45+.73*Math.sin(Math.PI*Math.min(1,age/.24))):base
    m.scale.setScalar(pop)
    const sp=mealSparkles[i]
    sp.visible=age<.55
    if(sp.visible){
      const k=age/.55
      sp.position.y=1.28+k*.42
      sp.scale.setScalar(Math.sin(Math.PI*k)*.95)
    }
  })
  plants.forEach((plant,i)=>{
    plant.rotation.z=quality<1?0:.082*Math.sin(time*1.6+i*.7)+.03*Math.sin(time*3.12+i)
  })
  const hot=steaming || turboActive || feverActive || action?.phase==='cook' || counterService==='RECEIVING'
  const steamRate=turboActive || feverActive ? 1.45 : .72
  steam.forEach((m,i)=>{
    m.visible=i<(hot?(quality<1?6:quality<2?11:16):3)
    const h=(time*steamRate+i*.217)%1
    m.position.set(1.86+.24*Math.sin(time+i*5),2.1+h*(hot?2.2:.88),-2.14+h)
    m.scale.setScalar((1-h)*(hot?2.1:1))
  })
  rain.visible=raining
  if(raining){
    for(let i=0;i<rain.count;i++){
      rain.setMatrixAt(i,transform.makeTranslation((i*7.33)%9-4.5,14-((time*7+i*3.78)%14),i%8))
    }
    rain.instanceMatrix.needsUpdate=true
  }
  const labelQueue: {v: ReturnType<typeof visitor>; placement: LabelPlacement}[] = []
  const holoActive = hologramSky.sprite.visible
  for(const [id, v] of visitors.entries()){
    const {group,target,body,rig,feet}=v
    const diff=target.clone().sub(group.position)
    const dist=diff.length()
    v.walking=dist>.01
    if(v.walking){
      group.position.addScaledVector(diff,Math.min(1,v.velocity*advance/dist))
      group.rotation.y=Math.atan2(diff.x,diff.z)
      if(v.exitRoute.length && group.position.distanceTo(target)<.01){
        v.exitRoute.shift()
        if(v.exitRoute[0]) target.copy(v.exitRoute[0])
      }
    }else group.rotation.y=v.phase==='EATING'?-Math.sign(group.position.x)*.18
      :v.phase==='WAITING'?Math.sign(group.position.x||1)*.58
      :Math.PI*.78
    const stride=v.walking?Math.sin(time*13):0
    const hop=v.emote==='jump'?Math.abs(Math.sin(time*11))*.95
      :cheering?Math.abs(Math.sin(time*13))*.65
      :v.emote==='dance'?Math.abs(Math.sin(time*10))*.35
      :v.emote==='thumb'?Math.abs(Math.sin(time*12))*.25:0
    if(!v.walking && v.phase==='EATING') group.rotation.y=seatFacing(v.lastSeat ?? null)
    if(!v.walking && v.phase==='PAYING') group.rotation.y=Math.PI
    if(!v.walking && v.emote==='dance') group.rotation.y+=.38*Math.sin(time*5)
    const sway=v.phase==='EATING'?.055*Math.sin(time*2.4+v.seed):.025*Math.sin(time*1.9+v.seed)
    const antiLift=antiGravActive?1.08+Math.sin(time*2.4+v.seed)*.34:0
    body.position.y=Math.abs(stride)*.09+hop+antiLift
    body.rotation.x=antiGravActive?Math.sin(time*1.7+v.seed)*.22:v.emote==='thumb'?.28*Math.sin(time*14):v.phase==='EATING'?.10+.09*Math.sin(time*4.6+v.seed):0
    body.rotation.z=antiGravActive?Math.cos(time*1.9+v.seed)*.22:v.emote==='dance'?.42*Math.sin(time*10):v.emote==='spicy'?.16*Math.sin(time*24):sway
    if(v.vipFxKey && time<v.vipFxUntil){
      const pulse=Math.sin((time-v.vipFxStart)*Math.PI*2)
      if(v.vipFxKey==='rose') body.position.y+=.12+.08*Math.max(0,pulse)
      else if(v.vipFxKey==='giantbakso') body.position.y+=.48+.14*Math.max(0,pulse)
      else if(v.vipFxKey==='tornado'){body.position.y+=.25+.15*Math.abs(pulse);group.rotation.y+=((time-v.vipFxStart)/2.5)*Math.PI*2}
      else if(v.vipFxKey==='drone'){body.position.y+=.32+.1*pulse;group.rotation.y+=.6*Math.sin((time-v.vipFxStart)*5)}
      else if(v.vipFxKey==='moneygun') body.position.y+=.62+.18*Math.max(0,pulse)
      else if(v.vipFxKey==='galaxy'){body.position.y+=.9+.2*Math.sin((time-v.vipFxStart)*4);body.rotation.x+=((time-v.vipFxStart)/1.8)*Math.PI*2}
    }
    if(v.crown.visible) v.crown.rotation.y=time*2.2
    const happy=v.emote==='thumb'||(v.phase==='EATING'&&time-v.eatStart<1.8)
    const blinkCycle=3.1+(v.seed%7)*.31
    const blinking=((time+v.seed*.47)%blinkCycle)<.14
    rig.happyEyes.visible=happy
    rig.eyes.visible=!happy
    rig.eyes.scale.y=blinking?.12:1
    if(v.phase==='EATING'){
      const lift=Math.max(0,Math.sin(time*4.6+v.seed))
      rig.rightHand.position.set(.34-.24*lift,.49+.44*lift,.112+.31*lift)
      rig.leftHand.position.set(-.30,.54,.26)
    }else{
      rig.rightHand.position.set(.34,.49+(v.walking?.05*stride:0),.112-(v.walking?.08*stride:0))
      rig.leftHand.position.set(-.34,.49-(v.walking?.05*stride:0),.112+(v.walking?.08*stride:0))
    }
    feet.forEach((f,i)=>f.position.set(i?.164:-.164,.19+hop*.85,.03+(i?1:-1)*stride*.2))
    applyPaymentOrDashPose({group, body, rightHand: rig.rightHand, leftHand: rig.leftHand, feet}, v.phase, (v as {dashAnim?: DashAnimKey}).dashAnim, time, v.seed)
    body.updateWorldMatrix(true,true)
    labelBounds.setFromObject(body)
    const p=new T.Vector3(
      (labelBounds.min.x+labelBounds.max.x)/2,
      labelBounds.max.y+.035,
      (labelBounds.min.z+labelBounds.max.z)/2
    )
    v.label.hidden=false
    const labelWidthPct=stage.clientWidth?v.label.offsetWidth/stage.clientWidth*100:10
    const labelHeightPct=stage.clientHeight?v.label.offsetHeight/stage.clientHeight*100:3.4
    const safe = group.visible
      ? projectSafeLabel(p, view, {hologramActive: holoActive,labelWidthPct,labelHeightPct,preserveAnchor:true})
      : {visible: false, leftPct: 50, topPct: 50, clampedTop: false}
    labelQueue.push({v, placement: {id, leftPct: safe.leftPct, topPct: safe.topPct, widthPct:labelWidthPct,heightPct:labelHeightPct,minTopPct:safe.minTopPct,visible: safe.visible}})
  }
  const stacked = resolveLabelStack(labelQueue.map(x => x.placement))
  for (let i = 0; i < labelQueue.length; i++) {
    const {v} = labelQueue[i]
    const pos = stacked[i]
    v.label.hidden = !pos.visible
    if (pos.visible) {
      v.label.style.left = `${pos.leftPct.toFixed(2)}%`
      v.label.style.top = `${pos.topPct.toFixed(2)}%`
    }
  }
  screen.render(scene,view)
  if(!screen.getContext().isContextLost()) display.rendered(session,online && !document.hidden?hud?.shownDialogueId():undefined)
}
screen.setAnimationLoop(frame)
window.addEventListener('pagehide',e=>{
  if(e.persisted)return
  if(isPreview) audioBus?.postMessage({type:'preview-claim',id:previewId,active:false})
  audioBus?.close()
  window.clearInterval(reportTimer)
  stop()
  screen.setAnimationLoop(null)
  observer.disconnect()
  const assets:{dispose():void}[]=[rain,giftFx,giftWeather,giftComedy,dramaVisual,giftPremium,hologramSky,stageSpotlights,tts,weather,skyProps,hud,closingOverlay,portalOverlay,sign,stageLife]
  for(const object of [scene,shoe,shade,sparkleSrc,tableStacks.baseBowl,tableFurniture.baseTable,...npcCostumes.map(c=>c.group),...costumes.map(c=>c.group)]){
    object.traverse(node=>{
      if(node instanceof T.Mesh) assets.push(node.geometry,node.material)
    })
  }
  disposeAssets(assets)
  screen.dispose()
})
