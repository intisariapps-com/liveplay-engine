import assert from 'node:assert/strict'
import test from 'node:test'
import {setTimeout as wait} from 'node:timers/promises'
import Fastify from 'fastify'
import websocket from '@fastify/websocket'
import {createTikFinity, mapTikFinity} from '../packages/connectors/tikfinity/index.ts'

const base = {userId:'99999999999999999999',msgId:'42',uniqueId:'Adi'}
const chat = {event:'chat',data:{...base,comment:'bakso'}}
test('TikFinity flat payload preserves IDs and rejects malformed frames',()=>{
  assert.deepEqual(mapTikFinity(chat,123),{
    source:'tikfinity',id:'42',timestamp:123,user:{id:base.userId,username:'Adi'},
    type:'COMMENT',data:{message:'bakso'}
  })
  assert.equal(mapTikFinity({event:'follow',data:base})?.type,'FOLLOW')
  assert.deepEqual(mapTikFinity({event:'share',data:base},456),{
    source:'tikfinity',id:'42',timestamp:456,user:{id:base.userId,username:'Adi'},
    type:'SHARE',data:{}
  })
  assert.deepEqual(mapTikFinity({event:'like',data:{...base,likeCount:3,totalLikeCount:100}})?.data,{count:3})
  for (const frame of [null,{}, {event:'chat',data:{}}, {event:'like',data:{...base,likeCount:-1}},
    {event:'chat',data:{...chat.data,msgId:1e19}},{event:'subscribe',data:base}]) {
    assert.equal(mapTikFinity(frame),null)
  }
})
test('only final streaks receive credit, group ID stays stable across replays',()=>{
  const gift = {...base,giftId:101,giftType:1,repeatCount:4,groupId:'99'}
  assert.equal(mapTikFinity({event:'gift',data:{...gift,repeatEnd:false}}),null)
  const final = mapTikFinity({event:'gift',data:{...gift,repeatEnd:true}})
  assert.deepEqual(final?.data,{count:4,giftId:'101',streakId:'99',final:true})
  assert.deepEqual(mapTikFinity({event:'gift',data:{...gift,msgId:'43',repeatEnd:true}})?.data,final?.data)
  assert.equal(mapTikFinity({event:'gift',data:{...gift,giftType:0}})?.type,'GIFT')
})
test('opt-in loopback socket reconnects and stop cancels any retry',{timeout:5000},async t=>{
  const app = Fastify()
  let connections = 0
  app.register(websocket)
  app.register(async routes=>{
    routes.get('/',{websocket:true},socket=>{
      connections++
      socket.send('bad')
      socket.send(JSON.stringify(chat))
      socket.close()
    })
  })
  const url = await app.listen({host:'127.0.0.1',port:0})
  const events:string[] = []
  const states:string[] = []
  let signal!: () => void
  const secondClose = new Promise<void>(resolve=>{ signal=resolve })
  const bridge = createTikFinity({port:Number(new URL(url).port),retryMs:20,
    onEvent:e=>events.push(e.id),onStatus:s=>{states.push(s);if(s==='retrying' && connections>=2) signal()}})
  t.after(async()=>{bridge.stop();await app.close()})
  assert.equal(connections,0)
  bridge.start()
  bridge.start()
  await secondClose
  bridge.stop()
  await wait(60)
  assert.equal(connections,2)
  assert.deepEqual(events,['42','42'])
  assert.deepEqual(states,['connecting','connected','retrying','connecting','connected','retrying','stopped'])
})

import {buildServer} from '../apps/server/index.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

test('bridge → server → overlay discards pre-reset connections and duplicate orders',{timeout:10000},async t=>{
  const upstream=Fastify()
  upstream.register(websocket)
  let count=0
  upstream.register(async routes=>{
    routes.get('/',{websocket:true},()=>{ count++ })
  })
  const url=await upstream.listen({host:'127.0.0.1',port:0})
  const logs:string[]=[]
  const server=buildServer({report:line=>logs.push(line),token:'test',clock:false,tikPort:Number(new URL(url).port)})
  const origin=await server.listen({host:'127.0.0.1',port:0})
  const overlay=new WebSocket(origin.replace('http','ws')+'/ws')
  const received:string[]=[]
  overlay.onmessage=e=>received.push(e.data)
  t.after(async()=>{overlay.close();await server.close();await upstream.close()})
  async function post(route:string,body:unknown={}){
    const res=await fetch(origin+'/api/'+route,{method:'POST',body:JSON.stringify(body),
      headers:{authorization:'Bearer test','content-type':'application/json'}})
    assert.equal(res.status,200)
  }
  async function until(check:()=>boolean){
    for(let i=0;i<350;i++){
      if(check()) return
      await wait(10)
    }
    assert.fail('Timed out waiting for test socket')
  }
  await until(()=>received.length>0)
  await post('config',{mode:'tikfinity',preset:defaults})
  await until(()=>count===1)
  await post('session/start')
  for(const client of upstream.websocketServer.clients){
    client.send(JSON.stringify({event:'chat',data:{uniqueId:'PrivateName',comment:'PrivateComment'}}))
    client.send(JSON.stringify(chat))
    client.send(JSON.stringify(chat))
    client.send(JSON.stringify({event:'follow',data:{...base,msgId:'43'}}))
  }
  await until(()=>received.some(s=>s.includes('"lamp":10000')))
  const last=JSON.parse(received.at(-1)!)
  const output=logs.join('\n')
  assert.match(output,/TikFinity.*terhubung/)
  assert.match(output,/Sesi.*Berjalan/)
  assert.match(output,/Chat ditolak.*msgId.*userId/)
  assert.match(output,/Pesanan diterima/)
  assert.match(output,/Duplikat/)
  assert.doesNotMatch(output,/PrivateName|PrivateComment|Adi|99999999999999999999|token=|Bearer/)
  assert.equal(last.seq,3)
  assert.equal(last.state.customers.length,1)
  assert.equal(last.state.customers[0].username,'Adi')
  await post('session/reset')
  await until(()=>count===2)
  await until(()=>JSON.parse(received.at(-1)!).status==='ready')
  assert.deepEqual(JSON.parse(received.at(-1)!).state.customers,[])
  await post('config',{mode:'simulator',preset:defaults})
  await until(()=>upstream.websocketServer.clients.size===0)
})

test('D6 TikFinity chat keluar memetakan COMMENT dan memicu keluar pada queueS08', async () => {
  const {createSession} = await import('../packages/core/index.ts')
  const {restaurant} = await import('../games/warung-bakso/play.ts')
  const {defaults} = await import('../games/warung-bakso/preset.ts')
  const session = createSession({
    gameId: 'warung-bakso',
    create: () => restaurant({...defaults, maxBowls: 0, autoCleanSec: 0, queueS08: true})
  })
  session.start()
  const sid = session.snapshot().sessionId
  const evOrder = mapTikFinity({event: 'chat', data: {...base, msgId: 'tk1', comment: 'bakso'}}, 100)!
  assert.equal(session.dispatch(evOrder, sid), 'accepted')
  for (let i = 0; i < 8; i++) session.tick(1000)
  assert.equal(session.snapshot().state!.customers[0]?.phase, 'EATING')
  const evLeave = mapTikFinity({event: 'chat', data: {...base, msgId: 'tk2', comment: 'keluar'}}, 200)!
  assert.equal(session.dispatch(evLeave, sid), 'accepted')
  assert.equal(session.snapshot().state!.customers[0]?.phase, 'LEAVING')
  assert.equal(session.snapshot().state!.scores[0]?.points, 1)
})
