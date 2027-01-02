import assert from 'node:assert/strict'
import test from 'node:test'
import {DatabaseSync} from 'node:sqlite'
import {createInteractionDirector} from '../games/warung-bakso/director.ts'
import {createRandomEvents} from '../games/warung-bakso/random-events.ts'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'
import {createViewerStore} from '../games/warung-bakso/viewer-store.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import {mapTikFinity} from '../packages/connectors/tikfinity/index.ts'
import {createServerTts} from '../apps/server/tts.ts'
import {buildServer} from '../apps/server/index.ts'
import {createChatEvaluator} from '../apps/server/chat-eval.ts'
import * as T from 'three'
import {createRandomEventsVisual} from '../apps/renderer-warung-bakso/random-events-visual.ts'

test('S22 director 10 menit: rasio ajakan 3:1, rem 90 detik, dan tiga band',()=>{
  const d=createInteractionDirector()
  assert.equal(d.metrics(0).roomBand,'quiet')
  for(let i=0;i<6;i++) d.event('LIKE',i*1000)
  assert.equal(d.metrics(6000).roomBand,'normal')
  for(let i=0;i<12;i++) d.event('LIKE',7000+i*1000)
  assert.equal(d.metrics(20000).roomBand,'hype')
  for(let minute=0;minute<10;minute++){
    const at=60000+minute*60000
    for(let i=0;i<3;i++) assert.equal(d.speech(`fun${minute}_${i}`,false,at+i*1000),true)
    assert.equal(d.speech(`cta${minute}`,true,at+4000),true)
    assert.equal(d.speech(`extra${minute}`,true,at+5000),false)
  }
  const m=d.metrics(600000)
  assert.ok(m.entertainmentCount>=m.giftCtaCount*3)
  d.reset()
  for(let i=0;i<9;i++) d.speech(`fun${i}`,false,i*1000)
  d.speech('cta',true,9000);d.speech('cta',true,10000);d.speech('cta',true,11000)
  assert.equal(d.metrics(11000).overload>=0.5,true)
  assert.equal(d.canGiftCta(50000),false)
  assert.equal(d.metrics(60000).roomBand,'quiet')
})

test('R1 memisahkan CTA gift dari follow/gratis dan hanya menghitung gift untuk rasio',()=>{
  const d=createInteractionDirector()
  assert.equal(d.speech('follow',true,0,'follow'),true)
  assert.equal(d.speech('free',true,1000,'free'),true)
  assert.equal(d.metrics(1000).giftCtaCount,0)
  assert.equal(d.canGiftCta(2000),false)
  assert.equal(d.speech('gift',true,2000,'gift'),false)
  d.speech('fun-1',false,3000)
  d.speech('fun-2',false,4000)
  d.speech('fun-3',false,5000)
  assert.equal(d.speech('gift',true,6000,'gift'),true)
  assert.equal(d.metrics(6000).giftCtaCount,1)
  assert.equal(d.metrics(6000).entertainmentCount,3)
})

test('R1: hanya bukti pertama yang membuka kuota gift, selama 10 menit simulasi',()=>{
  const d=createInteractionDirector(true)
  for(let cycle=0;cycle<4;cycle++){
    const at=cycle*185000
    const id=cycle*5
    for(let n=1;n<=4;n++) assert.equal(d.speech('fun-'+n,false,at+n*500,undefined,id+n),true)
    assert.equal(d.canGiftCta(at+2500),false)
    for(let n=1;n<=3;n++) assert.equal(d.acknowledge(id+n,at+2500+n*100),true)
    assert.equal(d.acknowledge(id+1,at+3500),false)
    assert.equal(d.metrics(at+3500).entertainmentCount,3)
    assert.equal(d.speech('SOFT_CTA',true,at+4000,'gift',id+5),true)
    assert.equal(d.metrics(at+4000).giftCtaCount,0)
    assert.equal(d.canGiftCta(at+4001),false)
    assert.equal(d.acknowledge(id+5,at+4100),true)
    assert.equal(d.metrics(at+4100).giftCtaCount,1)
    assert.equal(d.canGiftCta(at+4200),false)
  }
  d.reset()
  for(let n=1;n<=9;n++){
    d.speech('fun',false,n*1000,undefined,n)
    assert.equal(d.acknowledge(n,n*1000),true)
  }
  assert.ok(d.metrics(9000).mutedUntilMs>=99000)
  assert.equal(d.canGiftCta(50000),false)
})

test('S22 tiga drama terjadwal tanpa Corgi Lapar, Rebutan Sultan, atau Misi Kilat: gift menunda, respons/timeout, reset bersih',()=>{
  const kinds=['chef-sleepy','treat-warung','broth-fortune']
  for(let i=0;i<kinds.length;i++){
    const events=createRandomEvents(60000,()=>i/kinds.length)
    assert.equal(events.tick(60000,true,0),false)
    assert.equal(events.snapshot(),undefined)
    assert.equal(events.tick(1,false,0),true)
    assert.equal(events.snapshot()?.kind,kinds[i])
    const remaining=events.snapshot()!.remainingMs
    assert.equal(events.snapshot()!.remainingMs,remaining) // tanpa tick saat paused
    events.react(i===0?'LIKE':i===1?'GIFT':'COMMENT')
    events.tick(30000,false,0)
    assert.equal(events.stats().ended,1)
    events.reset()
    assert.equal(events.snapshot(),undefined)
    assert.equal(events.stats().ended,0)
  }
})

test('S22 game memakai bank V5 secara opsional, gelar naik tanpa skor tambahan, JOIN opsional',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const store=createDialogueStore(db)
    const game=restaurant({...defaults,v5Dialogue:true,joinEnabled:true,giftPoints:false},undefined,undefined,'simulator',store)
    const ev=(id:string,type:'JOIN'|'LIKE'|'FOLLOW',count=1)=>({id:`e-${id}-${type}-${count}`,source:'simulator' as const,timestamp:0,user:{id,username:'Rani'},type,data:type==='LIKE'?{count}:{}})
    assert.equal(game.onEvent(ev('u1','JOIN') as Parameters<typeof game.onEvent>[0]),'accepted')
    assert.equal(game.snapshot().dialogue?.category,'JOIN')
    assert.equal(game.onEvent(ev('u2','JOIN') as Parameters<typeof game.onEvent>[0]),'ignored')
    assert.equal(game.onEvent(ev('u1','LIKE',50) as Parameters<typeof game.onEvent>[0]),'accepted')
    assert.equal(game.snapshot().egoTitles?.length,0)
    const order={id:'order1',source:'simulator' as const,timestamp:0,user:{id:'u1',username:'Rani'},type:'COMMENT' as const,data:{message:'bakso'}}
    assert.equal(game.onEvent(order),'accepted')
    assert.equal(game.snapshot().egoTitles?.find(e=>e.id==='u1')?.title,'Jempol Sakti')
    assert.deepEqual(game.snapshot().scores,[])
    assert.ok((game.snapshot().dialogue?.text.length??0)<=78)
    const off=restaurant({...defaults,v5Dialogue:false,joinEnabled:false},undefined,undefined,'simulator',store)
    assert.equal(off.onEvent(ev('u1','JOIN') as Parameters<typeof off.onEvent>[0]),'ignored')
    assert.equal(off.snapshot().dialogue,undefined)
  } finally {db.close()}
})

test('S.A.N.J.U.N.G. anti-repeat berhenti saat pool habis dan reset hanya pada sesi baru',()=>{
  const db=new DatabaseSync(':memory:')
  try{
    const store=createDialogueStore(db)
    db.prepare("UPDATE dialogue_entries SET enabled=0 WHERE game_id='warung-bakso'").run()
    db.prepare("UPDATE dialogue_fragments SET enabled=0 WHERE game_id='warung-bakso'").run()
    store.addCustom({id:'one_join',category:'JOIN',subIntent:'one',template:'Selamat datang di warung, Kak!',weight:10})
    const game=restaurant({...defaults,v5Dialogue:true,joinEnabled:true,npc:false},undefined,undefined,'simulator',store)
    const join=(id:string)=>({id,source:'simulator' as const,timestamp:0,user:{id,username:'Rani'},type:'JOIN' as const,data:{}})

    game.setSessionId?.('rotation-session-1')
    assert.equal(game.onEvent(join('u1')),'accepted')
    assert.equal(game.snapshot().dialogue?.text,'Selamat datang di warung, Kak!')
    game.tick?.(20000)
    assert.equal(game.onEvent(join('u2')),'accepted')
    assert.equal(game.snapshot().dialogue,undefined)

    game.setSessionId?.('rotation-session-2')
    game.tick?.(20000)
    assert.equal(game.onEvent(join('u3')),'accepted')
    assert.equal(game.snapshot().dialogue?.text,'Selamat datang di warung, Kak!')
  }finally{db.close()}
})

test('S22 TikFinity member hanya diterima dengan ID sumber valid',()=>{
  const data={msgId:'m1',userId:'u1',uniqueId:'Rani'}
  assert.equal(mapTikFinity({event:'member',data})?.type,'JOIN')
  assert.equal(mapTikFinity({event:'member',data:{...data,msgId:undefined}}),null)
})

test('S22 TTS duet berurutan dan dibatalkan saat pause',async()=>{
  const clips:{role:string;text?:string}[]=[]
  const tts=createServerTts({id:'mock',async synthesize(text){return Buffer.from(text)}},{onClip:clip=>clips.push(clip)})
  const snap=(status:'running'|'paused',id:number)=>({version:1 as const,gameId:'warung-bakso',sessionId:'s1',seq:id,status,
    state:{customers:[],scores:[],tts:true,ttsEngine:'neural-edge' as const,dialogue:{id,text:'Halo Rani!',reply:'Iya, keren sekali!'}}})
  const pending=tts.inspect(snap('running',1),1000)
  await pending
  assert.deepEqual(clips.map(c=>c.role),['chef','customer'])
  tts.reset();clips.length=0
  const next=tts.inspect(snap('running',2),2000)
  await tts.inspect(snap('paused',3),2100)
  await next
  assert.ok(clips.length<=1)
  tts.dispose()
})

test('S23 TTS gift V5 memakai dialog event yang sama, tanpa ucapan legacy ganda',async()=>{
  const clips:{role:string;text?:string}[]=[]
  const tts=createServerTts({id:'mock',async synthesize(text){return Buffer.from(text)}},{onClip:clip=>clips.push(clip)})
  await tts.inspect({version:1,gameId:'warung-bakso',sessionId:'s1',seq:1,status:'running',state:{
    customers:[],scores:[],tts:true,ttsEngine:'neural-edge',
    thanks:{kind:'GIFT',username:'Rani',giftName:'Rose',count:1,eventId:'gift-1'},
    dialogue:{id:1,eventId:'gift-1',text:'Rani, terima kasih untuk Mawar!',reply:'Wah, warung ikut senang!'}
  }},1000)
  assert.deepEqual(clips.map(c=>c.text),['Rani, terima kasih untuk Mawar!','Wah, warung ikut senang!'])
  tts.dispose()
})

test('S22 bank API perlu token, custom tersimpan dan langsung tersedia',async t=>{
  const app=buildServer({token:'test',clock:false})
  const url=await app.listen({host:'127.0.0.1',port:0})
  t.after(()=>app.close())
  const post=(body:unknown,token='test')=>fetch(url+'/api/dialogue',{method:'POST',headers:{authorization:`Bearer ${token}`,'content-type':'application/json'},body:JSON.stringify(body)})
  assert.equal((await post({action:'list'},'bad')).status,401)
  const initial=await (await post({action:'list'})).json() as {count:number}
  assert.ok(initial.count>=150)
  const entry={id:'custom_test',category:'LIKE',subIntent:'test',template:'Kak {name}, terima kasih sudah mampir!',weight:10}
  assert.equal((await post({action:'add',entry})).status,200)
  assert.equal((await post({action:'add',entry})).status,400)
  const list=await (await post({action:'list'})).json() as {entries:{id:string}[]}
  assert.ok(list.entries.some(e=>e.id==='custom_test'))
  assert.equal((await post({action:'toggle',id:'custom_test',enabled:false})).status,200)
  const valid={...entry,id:'rollback_test'}
  const invalid={...entry,id:'rollback_bad',template:'Wajib gift sekarang!'}
  const partial=await post({action:'import',entries:[valid,invalid]})
  assert.equal(partial.status,200)
  const result=await partial.json() as {added:number;rejected:{id:string;reason:string}[]}
  assert.equal(result.added,1)
  assert.equal(result.rejected[0]?.id,'rollback_bad')
  const after=await (await post({action:'list'})).json() as {entries:{id:string}[]}
  assert.equal(after.entries.some(e=>e.id==='rollback_test'),true)
  assert.equal(after.entries.some(e=>e.id==='rollback_bad'),false)
})

test('S23 metrik V5 agregat anonim dibersihkan saat sesi baru',()=>{
  const evaler=createChatEvaluator({gameId:'warung-bakso',logsDir:'unused',enabled:false})
  evaler.recordV5({kind:'active',userId:'viewer-1'})
  evaler.recordV5({kind:'gift',userId:'viewer-1'})
  evaler.recordV5({kind:'dialogue',text:'Halo!'} )
  assert.equal(evaler.insights().v5?.activeUsers,1)
  assert.equal(evaler.insights().v5?.giftUsers,1)
  evaler.resetV5()
  assert.equal(evaler.insights().v5?.activeUsers,0)
  assert.equal(evaler.insights().v5?.dialogueTotal,0)
})

test('S23 aksen drama 3D hanya muncul untuk tiga drama aktif tanpa Rebutan Sultan dan Misi Kilat',()=>{
  const scene=new T.Scene()
  const visual=createRandomEventsVisual(scene)
  const props=scene.children.filter(child=>child.name.startsWith('sanjung-drama-'))
  assert.equal(props.length,3) // Corgi memakai prop gift-comedy lama; flash-mission pindah ke Micro-Challenge
  assert.equal(props.filter(prop=>prop.visible).length,0)
  for(const kind of ['chef-sleepy','treat-warung','broth-fortune']){
    visual.update(kind);visual.step(3)
    assert.equal(props.filter(prop=>prop.visible).length,1,kind)
  }
  visual.update('sultan-rivalry')
  assert.equal(props.filter(prop=>prop.visible).length,0)
  visual.update('flash-mission')
  assert.equal(props.filter(prop=>prop.visible).length,0)
  visual.update();assert.equal(props.filter(prop=>prop.visible).length,0)
  visual.dispose();assert.equal(scene.children.some(child=>child.name.startsWith('sanjung-drama-')),false)
})

test('WB-CHALLENGE-FLASH-MISSION: seed DRAMA_EVENT/flash_mission_* dipensiunkan dan menang challenge menyalakan pesta lampu',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const store=createDialogueStore(db)
    const dramaFlash=store.list('DRAMA_EVENT').filter(e=>e.subIntent?.startsWith('flash_mission_'))
    assert.equal(dramaFlash.filter(e=>e.enabled).length,0)
    const challengeFlash=store.list('MICRO_CHALLENGE').filter(e=>e.subIntent?.startsWith('flash-mission_'))
    assert.ok(challengeFlash.length>=8,JSON.stringify(challengeFlash.map(e=>e.subIntent)))
    const game=restaurant({...defaults,v5Dialogue:true,dramaEnabled:false,microChallengesEnabled:true,microChallengeIntervalSec:60},undefined,undefined,'simulator',store)
    let flashActive=false
    for(let i=0;i<260;i++){
      game.tick!(1000)
      if(game.snapshot().challenge?.kind==='challenge-flash-mission'){flashActive=true;break}
    }
    assert.equal(flashActive,true,'challenge-flash-mission wajib muncul lewat rotasi Micro-Challenge')
    game.onEvent({id:'fm-1',source:'simulator',timestamp:1,user:{id:'u1',username:'Ayu'},type:'LIKE',data:{count:2}})
    game.onEvent({id:'fm-2',source:'simulator',timestamp:2,user:{id:'u2',username:'Budi'},type:'FOLLOW',data:{}})
    game.onEvent({id:'fm-3',source:'simulator',timestamp:3,user:{id:'u3',username:'Citra'},type:'COMMENT',data:{message:'halo koki'}})
    const snap=game.snapshot()
    assert.equal(snap.challenge?.status,'won')
    assert.ok((snap.effects.lamp ?? 0)>=5000,'pesta lampu wajib menyala saat misi kilat menang')
    assert.ok((snap.effects.party ?? 0)>=5000,'efek party wajib menyala saat misi kilat menang')
  } finally { db.close() }
})

test('WB-CHALLENGE-SULTAN: pemimpin baru membuka challenge melalui skor sajian aktual',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const viewers=createViewerStore(db)
    viewers.addBaksoScore('warung-bakso','simulator','rival','Penantang',10)
    viewers.addBaksoScore('warung-bakso','simulator','leader','Pemimpin',10)
    assert.equal(viewers.baksoScores('warung-bakso','simulator')[0]?.id,'leader')
    const game=restaurant({...defaults,v5Dialogue:true,dramaEnabled:false,microChallengesEnabled:true,dashAnimationMode:'off',eatDurationSec:5},undefined,undefined,'simulator',createDialogueStore(db),viewers)
    const order={id:'rival-order',source:'simulator' as const,timestamp:0,user:{id:'rival',username:'Penantang'},type:'COMMENT' as const,data:{message:'bakso'}}
    assert.equal(game.onEvent(order),'accepted')
    const observed:string[]=[]
    let sultanDialogueSeen=false
    for(let i=0;i<145;i++){
      game.tick!(1000)
      const snapshot=game.snapshot()
      const kind=snapshot.challenge?.kind
      if(kind && observed.at(-1)!==kind) observed.push(kind)
      if(kind==='challenge-sultan' && snapshot.dialogue?.category==='MICRO_CHALLENGE') sultanDialogueSeen=true
    }
    assert.equal(game.snapshot().scores[0]?.id,'rival',JSON.stringify(game.snapshot().scores))
    assert.ok(observed.includes('challenge-sultan'),JSON.stringify(observed))
    assert.equal(sultanDialogueSeen,true)
  } finally { db.close() }
})

test('V5 merangkum like dan sajian dalam satu ucapan rutin per 28 detik dan menyembunyikan angka nol',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const game=restaurant({...defaults,v5Dialogue:true,dramaEnabled:false},undefined,undefined,'simulator',createDialogueStore(db))
    const send=(id:string,type:'LIKE'|'COMMENT')=>{
      const base={id,source:'simulator' as const,timestamp:0,user:{id,username:'Pemain'}}
      return game.onEvent(type==='LIKE'?{...base,type,data:{count:2}}:{...base,type,data:{message:'bakso'}})
    }
    send('like-1','LIKE')
    assert.equal(game.snapshot().dialogue?.category,'LIKE')
    for(let i=2;i<=5;i++) send('like-'+i,'LIKE')
    send('pelanggan','COMMENT')
    for(let i=0;i<54;i++) game.tick!(1000)
    assert.notEqual(game.snapshot().dialogue?.category,'ROUTINE_SUMMARY')
    let first=game.snapshot().dialogue
    for(let i=0;i<10 && first?.category!=='ROUTINE_SUMMARY';i++){game.tick!(1000);first=game.snapshot().dialogue}
    assert.equal(first?.category,'ROUTINE_SUMMARY')
    assert.match(first?.text??'',/8 like.+1 sajian/i)

    // Batch kedua hanya berisi like (0 sajian) -> tidak boleh mengucapkan "0 sajian"
    for(let i=0;i<5;i++) game.tick!(1000)
    send('like-6','LIKE')
    let second=game.snapshot().dialogue
    for(let i=0;i<60 && (second?.id===first?.id || second?.category!=='ROUTINE_SUMMARY');i++){game.tick!(1000);second=game.snapshot().dialogue}
    assert.equal(second?.category,'ROUTINE_SUMMARY')
    assert.doesNotMatch(second?.text??'',/\b0 sajian\b/i)
    assert.match(second?.text??'',/2 like/i)
  } finally {db.close()}
})

test('V5 tanpa bukti hiburan tetap menampilkan ajakan follow dan gratis bergantian',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const game=restaurant({...defaults,v5Dialogue:true,dramaEnabled:false},undefined,undefined,'simulator',createDialogueStore(db))
    const seen:string[]=[]
    for(let sec=1;sec<=600;sec++){
      game.tick!(1000)
      if(sec%180===0){
        const notice=game.snapshot().dialogue
        assert.equal(notice?.category,'SOFT_CTA')
        seen.push(notice!.ctaIntent!)
        const id=notice!.id
        for(let i=0;i<6;i++){
          game.tick!(1000)
          assert.equal(game.snapshot().dialogue?.id,id)
        }
        sec+=6
      }
    }
    assert.deepEqual(seen,['follow','free','follow'])
    assert.equal(game.snapshot().director?.giftCtaCount,0)
  } finally {db.close()}
})

test('Director V5 mendukung joinCooldownSec kustom, ttsDense berbasis durasi, dan kelonggaran SOFT_CTA saat quiet',()=>{
  const dir=createInteractionDirector()
  // 1. Cooldown JOIN kustom (5 detik)
  assert.equal(dir.canJoin(10_000,false,5_000),true)
  assert.equal(dir.canJoin(14_000,false,5_000),false)
  assert.equal(dir.canJoin(15_000,false,5_000),true)

  // 2. Ruang quiet: 1 ucapan hiburan cukup untuk membuka SOFT_CTA gift pertama (cta=0)
  const quietDir=createInteractionDirector()
  assert.equal(quietDir.canGiftCta(1_000),false)
  quietDir.speech('like',false,1_000,'free',undefined,2_000)
  assert.equal(quietDir.metrics(2_000).roomBand,'quiet')
  assert.equal(quietDir.canGiftCta(2_000),true)
  assert.equal(quietDir.speech('soft_cta',true,2_000,'gift',undefined,2_000),true)
  // CTA kedua tetap menuntut rasio hiburan 3:1
  assert.equal(quietDir.canGiftCta(3_000),false)

  // 3. ttsDense terpicu saat akumulasi durasi audio > 25 detik walau jumlah ucapan <= 8
  const ttsDir=createInteractionDirector()
  for(let i=0;i<5;i++){
    ttsDir.speech(`fun_${i}`,false,1_000+i*1_000,'free',undefined,6_000)
  }
  const m=ttsDir.metrics(10_000)
  assert.equal(m.overload>=0.2,true)
})
