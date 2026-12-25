import test, {type TestContext} from 'node:test'
import assert from 'node:assert/strict'
import {buildServer} from '../apps/server/index.ts'
import type {SessionSnapshot} from '../packages/game-sdk/index.ts'

async function setup(t: TestContext, requestsPerSecond = 100) {
  const app = buildServer({clock:false,token:'test', requestsPerSecond})
  const url = await app.listen({host:'127.0.0.1', port:0})
  t.after(() => app.close())
  async function post(route:string, body:unknown={}, expected=200) {
    const res = await fetch(url + '/api/' + route,{
      method:'POST', body:JSON.stringify(body),
      headers:{authorization:'Bearer test', origin:url, 'content-type':'application/json'}
    })
    assert.equal(res.status, expected)
    return (await res.json() as {result:string}).result
  }
  function viewer() {
    const ws = new WebSocket(url.replace('http:','ws:') + '/ws')
    const snapshots:SessionSnapshot<unknown>[] = []
    let wake: (()=>void)|undefined
    ws.onmessage = msg => {
      snapshots.push(JSON.parse(msg.data))
      wake?.()
    }
    async function next() {
      if (!snapshots.length) await new Promise<void>(resolve => { wake = resolve })
      return snapshots.shift()!
    }
    return {next, close:()=>ws.close()}
  }
  return {viewer, post, url, app}
}

test('live TTS reaches paused viewers and survives reset', {timeout:3000}, async t => {
  const {viewer,post}=await setup(t)
  const screen=viewer()
  t.after(screen.close)
  const initial=await screen.next()
  await post('session/start')
  await screen.next()
  await post('session/pause')
  await screen.next()
  await post('live',{cooldown:0,tts:true})
  const updated=await screen.next()
  assert.equal(updated.sessionId,initial.sessionId)
  assert.equal(updated.status,'paused')
  assert.equal((updated.state as {tts:boolean}).tts,true)
  await post('session/reset')
  assert.equal(((await screen.next()).state as {tts:boolean}).tts,true)
})

test('S04 two viewers, simulation, reconnect, reset and stale input', {timeout:8000}, async t => {
  const {viewer, post} = await setup(t)
  const a = viewer(), b = viewer()
  const initial = await a.next()
  assert.equal(initial.status,'ready')
  assert.deepEqual(await b.next(),initial)
  const payload = {sessionId:initial.sessionId,event:{
    source:'simulator',id:'1',type:'COMMENT',timestamp:0,
    user:{id:'p',username:'Adi'},data:{message:'bakso'}
  }}
  await post('session/pause',{},409)
  await post('session/start')
  const running = await a.next()
  assert.equal(running.seq,1)
  assert.deepEqual(await b.next(),running)
  await post('simulate',{sessionId:initial.sessionId,event:{}},400)
  assert.equal(await post('simulate',payload),'accepted')
  const order = await a.next()
  assert.deepEqual(await b.next(),order)
  assert.match(JSON.stringify(order.state),/Adi/)
  b.close()
  await post('session/pause')
  const paused = await a.next()
  assert.equal(paused.status,'paused')
  await post('simulate',payload,409)
  const c = viewer()
  assert.deepEqual(await c.next(),paused)
  await post('session/resume')
  assert.equal(await post('simulate',payload),'duplicate')
  await post('session/reset')
  assert.equal((await a.next()).status,'running')
  const reset = await a.next()
  assert.equal(reset.seq,0)
  assert.notEqual(reset.sessionId,initial.sessionId)
  assert.equal(await post('simulate',payload,409),'stale')
  a.close()
  c.close()
})

test('S04 Host, Origin, token, payload and rate checks',async t=>{
  const {url, app, post} = await setup(t,1)
  assert.equal((await fetch(url+'/health')).status,200)
  assert.equal((await fetch(url+'/ws',{headers:{origin:'https://example.org'}})).status,403)
  assert.equal((await app.inject({url:'/health',headers:{host:'example.org'}})).statusCode,403)
  assert.equal((await fetch(url+'/api/session/start',{method:'POST'})).status,401)
  await post('simulate',{},400)
  await post('session/start',{},429)
})

test('operator mengatur suara tanpa memulai ulang pesanan', {timeout:8000}, async t=>{
  const {viewer,post,url}=await setup(t)
  const a=viewer()
  const first=await a.next()
  try {
    assert.equal((await fetch(url+'/api/ambience',{method:'POST'})).status,401)
    await post('session/start')
    await a.next()
    await post('ambience',{mode:'bad',volume:42},400)
    await post('ambience',{mode:'auto',volume:101},400)
    await post('ambience',{mode:'hujan',volume:42})
    const next=await a.next()
    assert.equal(next.sessionId,first.sessionId)
    assert.equal(next.seq,2)
    assert.deepEqual((next.state as any).ambience,{mode:'hujan',volume:42,scene:'hujan'})
    await post('session/reset')
    assert.equal(((await a.next()).state as any).ambience.volume,42)
    for(const name of ['warung','hujan','angin']){
      const response=await fetch(url+'/'+name+'.mp3',{headers:{range:'bytes=0-128'}})
      assert.equal(response.status,206)
      assert.match(response.headers.get('content-type')??'',/audio\/mpeg/)
      await response.arrayBuffer()
    }
  } finally {a.close()}
})
