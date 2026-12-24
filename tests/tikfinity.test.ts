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
