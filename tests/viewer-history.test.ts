import assert from 'node:assert/strict'
import {mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {spawnSync} from 'node:child_process'
import test from 'node:test'
import {createViewerStore} from '../games/warung-bakso/viewer-store.ts'
import {buildServer} from '../apps/server/index.ts'
import {createGameRegistry,defaultRegistry} from '../games/registry.ts'
import type {LiveEvent} from '../packages/game-sdk/index.ts'
import Fastify from 'fastify'
import websocket from '@fastify/websocket'

test('profil penonton tersimpan, deduplikasi event, alias baru, hapus, dan backup', async()=>{
  const dir=mkdtempSync(join(tmpdir(),'liveplay-viewer-'))
  const path=join(dir,'settings.db')
  const db=new DatabaseSync(path)
  try {
    const store=createViewerStore(db)
    const event=(id:string,username:string,type:'JOIN'|'COMMENT',message?:string):LiveEvent=>{
      const base={id,source:'tikfinity' as const,timestamp:Date.now(),user:{id:'42',username}}
      return type==='COMMENT' ? {...base,type,data:{message:message!}} : {...base,type,data:{}}
    }
    store.record('warung-bakso',event('a','Rani','JOIN'),'s1','accepted')
    store.record('warung-bakso',event('a','Rani','JOIN'),'s1','accepted')
    store.record('warung-bakso',event('b','RaniBaru','COMMENT','bakso urat @Teman'),'s1','other')
    store.record('warung-bakso',event('c','RaniBaru','JOIN'),'s2','accepted')
    assert.equal(store.recordSpeechForEvent('warung-bakso','tikfinity','c','selected','Selamat datang lagi RaniBaru','JOIN_RETURN'),true)
    assert.equal(store.find('warung-bakso','tikfinity','42')?.visits,2)
    assert.equal(store.find('warung-bakso','tikfinity','42')?.username,'RaniBaru')
    assert.equal(store.find('warung-bakso','tikfinity','42')?.comments,1)
    assert.equal(store.history('warung-bakso','tikfinity','42').length,3)
    assert.equal(store.list('warung-bakso','tikfinity')[0]?.userId,'42')
    assert.equal(store.speech('warung-bakso','tikfinity','42')[0].text,'Selamat datang lagi RaniBaru')
    store.record('warung-bakso',{...event('d','Sim','JOIN'),source:'simulator'},'s3','accepted')
    assert.equal(store.find('warung-bakso','simulator','42')?.visits,1)
    store.recordAutomaticCta('warung-bakso','tikfinity','cta-1','gift','hype','Mawar bantu Hype!')
    store.recordAutomaticCta('warung-bakso','tikfinity','cta-2','free','periodic','Yuk pesan bakso!')
    assert.equal(store.markAutomaticCtaShown('warung-bakso','tikfinity','cta-1'),true)
    assert.equal(store.markAutomaticCtaShown('warung-bakso','tikfinity','cta-1'),false)
    const exported=spawnSync(process.execPath,['scripts/viewer-data.mjs','export','tikfinity'],{
      cwd:join(import.meta.dirname,'..'),env:{...process.env,LIVEPLAY_DB:path},encoding:'utf8'
    })
    assert.equal(exported.status,0,exported.stderr)
    const rows=exported.stdout.trim().split('\n').map(line=>JSON.parse(line))
    const stages=(id:string)=>rows.filter(row=>row.utterance_id===id).map(row=>row.stage)
    assert.deepEqual(stages('cta-1'),['selected','shown'])
    assert.deepEqual(stages('cta-2'),['selected'])
    assert.ok(rows.some(row=>row.event==='COMMENT' && row.viewer_ref==='p001'))
    const backupPath=join(dir,'backup.db')
    await store.backup(backupPath)
    const copy=new DatabaseSync(backupPath)
    try { assert.equal(createViewerStore(copy).find('warung-bakso','tikfinity','42')?.visits,2) } finally {copy.close()}
    assert.equal(store.remove('warung-bakso','tikfinity','42'),true)
    assert.equal(store.find('warung-bakso','tikfinity','42'),null)
    assert.equal(store.history('warung-bakso','tikfinity','42').length,0)
    assert.equal(store.speech('warung-bakso','tikfinity','42').length,0)
    store.prune(Date.now()+91*24*60*60*1000)
    assert.ok(store.find('warung-bakso','simulator','42'),'profil tidak dibersihkan otomatis setelah 90 hari')
    assert.equal(store.history('warung-bakso','simulator','42').length,1,'log event dipertahankan tanpa batas retensi otomatis')
  } finally {db.close();rmSync(dir,{recursive:true,force:true})}
})

test('skor bakso persisten hanya naik dari poin gift dan layanan yang tercatat',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const store=createViewerStore(db)
    store.addBaksoScore('warung-bakso','tikfinity','u1','Budi',2,0)
    store.addBaksoScore('warung-bakso','tikfinity','u1','Budi',1,1)
    store.addBaksoScore('warung-bakso','tikfinity','u2','Ayu',8,0)
    assert.deepEqual(store.baksoScores('warung-bakso','tikfinity'),[
      {id:'u2',username:'Ayu',points:8,servedOrders:0},
      {id:'u1',username:'Budi',points:3,servedOrders:1}
    ])
    assert.deepEqual(store.baksoScores('warung-bakso','simulator'),[])
  } finally {db.close()}
})

test('server simulator menyapa penonton lama setelah restart; eval off menghentikan penyimpanan',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'liveplay-viewer-server-'))
  const path=join(dir,'settings.db')
  const token='viewer-test'
  const preset={limit:30,cooldown:0,blocked:'',giftId:'',quality:'medium',v5Dialogue:true,joinEnabled:true}
  async function run(visit:number,evalChat:boolean,v5=true){
    const app=buildServer({token,database:path,logsDir:join(dir,'logs'),clock:false,evalChat})
    try {
      const base=await app.listen({host:'127.0.0.1',port:0})
      const post=async(route:string,body:unknown)=>{
        const response=await fetch(base+'/api/'+route,{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(body)})
        assert.equal(response.status,200,route)
        return response.json() as Promise<any>
      }
      await post('config',{mode:'simulator',preset:{...preset,v5Dialogue:v5}})
      await post('session/start',{})
      const sessionId=(await post('operator',{})).sessionId
      const event=visit===1 || !v5
        ? {id:'comment-'+visit,source:'simulator',timestamp:visit,user:{id:'u1',username:'Rani'},type:'COMMENT',data:{message:'bakso'}}
        : {id:'join-'+visit,source:'simulator',timestamp:visit,user:{id:'u1',username:'Rani'},type:'JOIN',data:{}}
      assert.equal((await post('simulate',{sessionId,event})).result,'accepted')
      const snapshot=await new Promise<any>((resolve,reject)=>{
        const socket=new WebSocket(base.replace('http:','ws:')+'/ws')
        socket.onmessage=e=>{socket.close();resolve(JSON.parse(String(e.data)).state)}
        socket.onerror=reject
      })
      if(visit===2){
        const shownDialogueId=snapshot.dialogue.id
        const report=async(kind:'preview'|'game',hidden=false,dialogueId=shownDialogueId)=>{
          const res=await fetch(base+'/api/display',{method:'POST',headers:{origin:base,'content-type':'application/json'},
            body:JSON.stringify({sessionId,displayId:'test-'+kind,kind,frames:1,connected:true,hidden,shownDialogueId:dialogueId})})
          assert.equal(res.status,204)
        }
        await report('preview')
        await report('game',true)
        await report('game',false,shownDialogueId+1)
        const speech=()=>readFileSync(join(dir,'logs','speech-eval-warung-bakso.jsonl'),'utf8').trim().split('\n').map(line=>JSON.parse(line))
        assert.equal(speech().filter(row=>row.stage==='shown').length,0)
        await report('game')
        await report('game')
        const rows=speech().filter(row=>row.utterance_id===sessionId+'-'+shownDialogueId)
        assert.deepEqual(rows.map(row=>row.stage),['selected','shown'])
        const failed={sessionId,displayId:'test-game',kind:'game',frames:1,connected:true,hidden:false,
          playback:[{utteranceId:sessionId+'-'+shownDialogueId,stage:'playback_failed',reason:'play_rejected'}]}
        for(let i=0;i<2;i++){
          const response=await fetch(base+'/api/display',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify(failed)})
          assert.equal(response.status,204)
        }
        const failedRows=speech().filter(row=>row.utterance_id===sessionId+'-'+shownDialogueId)
        assert.deepEqual(failedRows.map(row=>row.stage),['selected','shown','playback_failed'])
        assert.equal(failedRows.at(-1)?.reason,'play_rejected')

        const db=new DatabaseSync(path)
        try {assert.equal(createViewerStore(db).speech('warung-bakso','simulator','u1').at(-1)?.category,'JOIN_RETURN')} finally {db.close()}
      }
      return snapshot.dialogue?.category as string
    } finally {await app.close()}
  }
  try {
    await run(1,true)
    assert.equal(await run(2,true),'JOIN_RETURN')
    await run(3,false)
    assert.equal(await run(4,true,false),undefined,'V5 OFF tidak menampilkan dialog V5')
    const db=new DatabaseSync(path)
    try {assert.equal(createViewerStore(db).find('warung-bakso','simulator','u1')?.visits,3)} finally {db.close()}
  } finally {rmSync(dir,{recursive:true,force:true})}
})

test('perintah backup lokal membuat salinan SQLite yang dapat dibaca',()=>{
  const dir=mkdtempSync(join(tmpdir(),'liveplay-viewer-cli-'))
  const path=join(dir,'settings.db')
  const db=new DatabaseSync(path)
  try {
    const store=createViewerStore(db)
    store.record('warung-bakso',{id:'j1',source:'tikfinity',timestamp:1,user:{id:'42',username:'Rani'},type:'JOIN',data:{}},'s1','accepted')
    const result=spawnSync(process.execPath,['scripts/viewer-data.mjs','backup'],{cwd:join(import.meta.dirname,'..'),env:{...process.env,LIVEPLAY_DB:path},encoding:'utf8'})
    assert.equal(result.status,0,result.stderr)
    const backupPath=result.stdout.trim().replace(/^Backup SQLite: /,'')
    const copy=new DatabaseSync(backupPath)
    try {assert.equal(createViewerStore(copy).find('warung-bakso','tikfinity','42')?.username,'Rani')} finally {copy.close()}
  } finally {db.close();rmSync(dir,{recursive:true,force:true})}
})

test('Mock TikFinity mengirim komentar asli format flat ke profil SQLite lokal',{timeout:10000},async()=>{
  const dir=mkdtempSync(join(tmpdir(),'liveplay-viewer-tik-'))
  const upstream=Fastify()
  upstream.register(websocket)
  upstream.register(async routes=>routes.get('/',{websocket:true},()=>{}))
  const up=await upstream.listen({host:'127.0.0.1',port:0})
  const path=join(dir,'settings.db')
  const app=buildServer({token:'tik-test',database:path,logsDir:join(dir,'logs'),clock:false,evalChat:true,tikPort:Number(new URL(up).port)})
  try {
    const base=await app.listen({host:'127.0.0.1',port:0})
    const post=async(route:string,body:unknown)=>{
      const response=await fetch(base+'/api/'+route,{method:'POST',headers:{authorization:'Bearer tik-test','content-type':'application/json'},body:JSON.stringify(body)})
      assert.equal(response.status,200,route)
    }
    await post('config',{mode:'tikfinity',preset:{limit:30,cooldown:0,blocked:'',giftId:'',quality:'medium',v5Dialogue:true,joinEnabled:true}})
    await post('session/start',{})
    for(let i=0;i<100 && upstream.websocketServer.clients.size===0;i++) await new Promise(resolve=>setTimeout(resolve,10))
    assert.ok(upstream.websocketServer.clients.size>0)
    for(const client of upstream.websocketServer.clients){
      client.send(JSON.stringify({event:'chat',data:{msgId:'m1',userId:'42',uniqueId:'RaniLive',comment:'bakso urat'}}))
      client.send(JSON.stringify({event:'chat',data:{msgId:'m1',userId:'42',uniqueId:'RaniLive',comment:'bakso urat'}}))
    }
    let profile:ReturnType<ReturnType<typeof createViewerStore>['find']>=null
    for(let i=0;i<100;i++){
      const copy=new DatabaseSync(path)
      try {profile=createViewerStore(copy).find('warung-bakso','tikfinity','42')} finally {copy.close()}
      if(profile) break
      await new Promise(resolve=>setTimeout(resolve,10))
    }
    assert.equal(profile?.username,'RaniLive')
    assert.equal(profile?.comments,1)
    assert.equal(profile?.orders,1)
  } finally {await app.close();await upstream.close();rmSync(dir,{recursive:true,force:true})}
})

test('komentar dengan username terblokir tidak disimpan sebagai profil',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'liveplay-viewer-block-'))
  const path=join(dir,'settings.db')
  const app=buildServer({token:'block-test',database:path,logsDir:join(dir,'logs'),clock:false,evalChat:true})
  try {
    const base=await app.listen({host:'127.0.0.1',port:0})
    const post=async(route:string,body:unknown)=>{
      const response=await fetch(base+'/api/'+route,{method:'POST',headers:{authorization:'Bearer block-test','content-type':'application/json'},body:JSON.stringify(body)})
      assert.equal(response.status,200,route)
      return response.json() as Promise<any>
    }
    await post('config',{mode:'simulator',preset:{limit:30,cooldown:0,blocked:'badname',giftId:'',quality:'medium'}})
    await post('session/start',{})
    const sessionId=(await post('operator',{})).sessionId
    assert.equal((await post('simulate',{sessionId,event:{id:'blocked-1',source:'simulator',timestamp:1,user:{id:'bad-1',username:'BadName'},type:'COMMENT',data:{message:'bakso'}}})).result,'ignored')
    const db=new DatabaseSync(path)
    try {assert.equal(createViewerStore(db).find('warung-bakso','simulator','bad-1'),null)} finally {db.close()}
  } finally {await app.close();rmSync(dir,{recursive:true,force:true})}
})

test('ajakan otomatis masuk ekspor walau tanpa event penonton',{timeout:10000},async()=>{
  const dir=mkdtempSync(join(tmpdir(),'liveplay-automatic-cta-'))
  const database=join(dir,'settings.db')
  const token='cta-test'
  const entry=defaultRegistry.getGame('warung-bakso')!
  const registry=createGameRegistry([{...entry,create(...args){
    const plugin=entry.create(...args)
    // Majukan tiga menit game pada tick pertama, lalu kembali ke waktu biasa.
    let first=true
    return {...plugin,tick(ms){
      if(!first) return plugin.tick?.(ms)??false
      first=false
      for(let elapsed=0;elapsed<180000;elapsed+=100) plugin.tick?.(100)
      return true
    }}
  }}])
  const app=buildServer({token,database,logsDir:join(dir,'logs'),evalChat:true,registry})
  try {
    const origin=await app.listen({host:'127.0.0.1',port:0})
    const post=(route:string,body:unknown)=>fetch(origin+'/api/'+route,{method:'POST',
      headers:{authorization:'Bearer '+token,origin,'content-type':'application/json'},body:JSON.stringify(body)})
    assert.equal((await post('config',{mode:'simulator',preset:{...entry.defaultPreset as object,v5Dialogue:true,dramaEnabled:false}})).status,200)
    const socket=new WebSocket(origin.replace('http:','ws:')+'/ws')
    try {
      const selected=new Promise<{sessionId:string;state:{dialogue:{id:number;ctaIntent:string}}}>((resolve,reject)=>{
        AbortSignal.timeout(4000).addEventListener('abort',()=>reject(new Error('Simulator belum memilih SOFT_CTA')), {once:true})
        socket.onerror=reject
        socket.onmessage=e=>{
          const snapshot=JSON.parse(String(e.data))
          if(snapshot.state?.dialogue?.category==='SOFT_CTA') resolve(snapshot)
        }
      })
      assert.equal((await post('session/start',{})).status,200)
      const {sessionId,state}=await selected
      assert.ok(['free','follow'].includes(state.dialogue.ctaIntent))
      assert.equal((await post('display',{sessionId,displayId:'cta-game',kind:'game',frames:1,connected:true,
        hidden:false,shownDialogueId:state.dialogue.id})).status,204)
      const utteranceId=sessionId+'-'+state.dialogue.id
      const playbackReport=async(displayId:string,...stages:string[])=>{
        assert.equal((await post('display',{sessionId,displayId,kind:'game',frames:2,connected:true,hidden:false,
          playback:stages.map(stage=>({utteranceId,stage}))})).status,204)
      }
      await playbackReport('cta-game','playback_finished','playback_started')
      await playbackReport('other-game','playback_finished')
      await playbackReport('cta-game','playback_started','playback_finished')
      const result=spawnSync(process.execPath,['scripts/viewer-data.mjs','export','simulator'],{
        cwd:join(import.meta.dirname,'..'),env:{...process.env,LIVEPLAY_DB:database},encoding:'utf8'
      })
      assert.equal(result.status,0,result.stderr)
      const rows=result.stdout.trim().split('\n').map(line=>JSON.parse(line))
      assert.deepEqual(rows.map(row=>row.stage),['selected','shown','playback_started','playback_finished'])
      assert.ok(rows.every(row=>row.utterance_id===sessionId+'-'+state.dialogue.id && row.context==='periodic'))
    } finally {socket.close()}
  } finally {await app.close();rmSync(dir,{recursive:true,force:true})}
})
