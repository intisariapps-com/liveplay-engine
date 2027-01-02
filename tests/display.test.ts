import test from 'node:test'
import assert from 'node:assert/strict'
import {buildServer} from '../apps/server/index.ts'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import type {DisplayReport,DisplayHealth} from '../packages/game-sdk/index.ts'

const sample:DisplayReport={sessionId:'s',kind:'game',displayId:'a',frames:0,connected:true,hidden:false}

test('A2 perubahan aktivitas hanya mengikuti waktu simulasi',()=>{
  const s=createSession({gameId:'warung-bakso',create:restaurant})
  const read=()=>s.snapshot().state!.activity
  assert.deepEqual(read(),{kind:'idle',startedAtMs:0,durationMs:null})
  s.start()
  s.tick(500)
  s.pause()
  s.tick(1000)
  s.resume()
  function order(id:string){
    s.dispatch({source:'simulator',id,user:{id,username:id},timestamp:0,type:'COMMENT',data:{message:'bakso'}},s.snapshot().sessionId)
  }
  order('a')
  s.tick(500)
  order('b')
  assert.deepEqual(read(),{kind:'serving',startedAtMs:500,durationMs:null})
  for(let i=0;i<50;i++) s.tick(1000)
  assert.equal(read().kind,'idle')
  assert.ok(read().startedAtMs>1000)
  s.reset()
  assert.deepEqual(read(),{kind:'idle',startedAtMs:0,durationMs:null})
})

test('A2 tampilan lokal terpisah dari kontrol, validasi laporan dan isolasi sesi',async t=>{
  const app=buildServer({token:'test',clock:false})
  t.after(()=>app.close())
  const origin=await app.listen({host:'127.0.0.1',port:0})
  const post=(path:string,body:unknown,headers:Record<string,string>={origin})=>fetch(origin+'/api/'+path,{
    method:'POST',body:JSON.stringify(body),headers:{'content-type':'application/json',...headers}
  })
  const auth={authorization:'Bearer test'}
  const status=async()=>await (await post('operator',{},auth)).json() as {sessionId:string,displays:DisplayHealth[]}
  const {sessionId,displays}=await status()
  assert.deepEqual(displays,[])
  const payload={...sample,sessionId}
  assert.equal((await post('operator',{})).status,401)
  assert.equal((await post('display',payload,{})).status,403)
  assert.equal((await post('display',payload,{origin:'https://example.org'})).status,403)
  assert.equal((await post('display',payload,{origin,'content-type':'text/plain'})).status,415)
  assert.equal((await post('display',{...payload,x:'x'.repeat(2000)})).status,413)
  assert.equal((await post('display',{...payload,x:'x'})).status,400)
  assert.equal((await post('display',payload)).status,204)
  assert.equal((await status()).displays[0].status,'waiting')
  assert.equal((await post('session/reset',{},auth)).status,200)
  assert.equal((await post('display',payload)).status,409)
  assert.deepEqual((await status()).displays,[])
})

test('A2 laju telemetri dibatasi secara terpisah',async t=>{
  const app=buildServer({token:'test',clock:false,requestsPerSecond:1})
  t.after(()=>app.close())
  const origin=await app.listen({host:'127.0.0.1',port:0})
  const results=await Promise.all(Array.from({length:40},()=>fetch(origin+'/api/display',{
    method:'POST',body:'{}',headers:{origin,'content-type':'application/json'}
  })))
  assert.ok(results.some(r=>r.status===429))
  assert.equal((await fetch(origin+'/api/operator',{method:'POST',headers:{authorization:'Bearer test'}})).status,200)
})

test('A2 layar terpisah, kehilangan frame, tab tersembunyi, pemulihan dan kedaluwarsa',async()=>{
  const {displayRegistry}=await import('../apps/server/displays.ts')
  const displays=displayRegistry()
  const statuses=(now:number)=>displays.read(now).map(x=>x.status)
  displays.record(sample,0)
  displays.record({...sample,displayId:'b',kind:'preview'},0)
  displays.record({...sample,frames:1},2000)
  assert.deepEqual(statuses(2000),['healthy','waiting'])
  for(let now=4000;now<=10000;now+=2000) displays.record({...sample,frames:1},now)
  assert.deepEqual(statuses(10000),['stalled','stale'])
  displays.record({...sample,frames:2,hidden:true},12000)
  assert.equal(statuses(12000)[0],'hidden')
  displays.record({...sample,frames:2,connected:false},14000)
  assert.equal(statuses(14000)[0],'disconnected')
  displays.record({...sample,frames:2},16000)
  assert.equal(statuses(16000)[0],'waiting')
  displays.record({...sample,frames:3},18000)
  assert.equal(statuses(18000)[0],'healthy')
  assert.deepEqual(statuses(80000),[])
  for(let i=0;i<16;i++) assert.ok(displays.record({...sample,displayId:String(i)},82000))
  assert.equal(displays.record(sample,82000),false)
  assert.equal(statuses(82000).length,16)
})
