import test from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'

function setup(){
  const s=createSession({gameId:'warung-bakso',create:restaurant})
  s.start()
  const sid=s.snapshot().sessionId
  const send=(id:string,type:'GIFT'|'FOLLOW'|'LIKE'|'SHARE'='GIFT',name='Ayu',giftId='5655')=>s.dispatch({
    id,source:'simulator',timestamp:1,user:{id:name.toLowerCase(),username:name},type,
    data:type==='GIFT'?{giftId,giftName:giftId==='5655'?'Rose':'Coffee',count:1,streakId:id,final:true}:type==='LIKE'?{count:10}:{}
  },sid)
  const state=()=>s.snapshot().state!
  return {s,sid,send,state}
}

test('V3-2 dua pengirim dan gift identik tampil satu per satu; social tidak menimpa',()=>{
  const {s,send,state}=setup()
  assert.equal(send('g1'),'accepted')
  assert.equal(state().giftReceipt?.status,'queued')
  assert.equal(send('g2','GIFT','Bima'),'accepted')
  assert.equal(send('g3','GIFT','Bima'),'accepted')
  assert.equal(state().giftQueue?.pending,3)
  assert.equal(state().giftReceipt?.status,'queued')
  assert.equal(send('f','FOLLOW','Caca'),'accepted')
  assert.equal(send('l','LIKE','Dodi'),'accepted')
  assert.equal(send('sh','SHARE','Eka'),'accepted')
  s.tick(1000);s.tick(1000);s.tick(1000);s.tick(1000)
  assert.equal(state().thanks?.eventId,'g1')
  assert.equal(state().giftQueue?.pending,2)
  for(let i=0;i<4;i++) s.tick(1000)
  assert.equal(state().thanks?.eventId,'g2')
  for(let i=0;i<4;i++) s.tick(1000)
  assert.equal(state().thanks?.eventId,'g3')
  for(let i=0;i<4;i++) s.tick(1000)
  assert.equal(state().giftQueue?.pending,0)
  assert.equal(state().thanks?.kind,'SHARE')
})

test('V3-2 adegan aktif tidak memendek, streak final sekali, pause dan reset aman',()=>{
  const {s,sid,send,state}=setup()
  const partial={id:'p',source:'simulator',timestamp:1,user:{id:'ayu',username:'Ayu'},type:'GIFT',data:{giftId:'5655',giftName:'Rose',count:1,streakId:'streak',final:false}}
  assert.equal(s.dispatch(partial,sid),'ignored')
  assert.equal(s.dispatch({...partial,id:'g1',data:{...partial.data,final:true}},sid),'accepted')
  assert.equal(s.dispatch({...partial,id:'g1b',data:{...partial.data,final:true}},sid),'duplicate')
  s.tick(1000);s.tick(1000);s.tick(1000);s.tick(1000)
  const remaining=state().effects.flower!
  assert.equal(send('g2','GIFT','Bima','coffee'),'accepted')
  assert.equal(state().effects.flower,remaining)
  assert.equal(state().effects.coffee??0,0)
  s.pause()
  const frozen=s.snapshot()
  assert.equal(s.tick(1000),false)
  assert.deepEqual(s.snapshot(),frozen)
  s.resume()
  for(let i=0;i<4;i++) s.tick(1000)
  assert.equal(state().thanks?.eventId,'g2')
  assert.ok((state().effects.coffee??0)>0)
  const reconnect=s.snapshot()
  assert.equal(reconnect.state?.thanks?.eventId,'g2')
  assert.equal(reconnect.state?.giftQueue?.pending,0)
  s.reset()
  assert.equal(state().thanks,undefined)
  assert.equal(state().giftQueue?.pending,0)
  assert.equal(s.dispatch({...partial,id:'late',data:{...partial.data,final:true}},sid),'stale')
})

test('V3-2 burst dibatasi 20 adegan menunggu dan kelebihan diringkas',()=>{
  const {s,send,state}=setup()
  for(let i=0;i<25;i++) assert.equal(send('g'+i,'GIFT','Pengirim'+i),'accepted')
  assert.equal(state().giftQueue?.pending,20)
  assert.equal(state().giftQueue?.compact,5)
  assert.equal(state().giftReceipt?.status,'compact')
  for(let i=0;i<84;i++) s.tick(1000)
  assert.equal(state().giftQueue?.pending,0)
  assert.equal(state().giftQueue?.compact,5)
  assert.equal(state().giftReceipt,undefined)
})
