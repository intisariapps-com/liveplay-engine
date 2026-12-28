import assert from 'node:assert/strict'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {spawnSync} from 'node:child_process'
import test from 'node:test'
import {createViewerStore} from '../games/warung-bakso/viewer-store.ts'
import {buildServer} from '../apps/server/index.ts'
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
    const backupPath=join(dir,'backup.db')
    await store.backup(backupPath)
    const copy=new DatabaseSync(backupPath)
    try { assert.equal(createViewerStore(copy).find('warung-bakso','tikfinity','42')?.visits,2) } finally {copy.close()}
    assert.equal(store.remove('warung-bakso','tikfinity','42'),true)
    assert.equal(store.find('warung-bakso','tikfinity','42'),null)
    assert.equal(store.history('warung-bakso','tikfinity','42').length,0)
    assert.equal(store.speech('warung-bakso','tikfinity','42').length,0)
    store.prune(Date.now()+91*24*60*60*1000)
    assert.equal(store.find('warung-bakso','simulator','42'),null,'profil lama dibersihkan setelah 90 hari')
  } finally {db.close();rmSync(dir,{recursive:true,force:true})}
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
