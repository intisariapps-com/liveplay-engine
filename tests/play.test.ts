import test from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'

function open() {
  const s=createSession({gameId:'warung-bakso',create:restaurant})
  const {sessionId} = s.snapshot()
  s.start()
  let id=0
  function send(p:string, type='COMMENT', data:unknown={message:'bakso'}) {
    return s.dispatch({source:'simulator',id:String(++id),user:{id:p,username:p},timestamp:0,type,data},sessionId)
  }
  return {s,send,state:()=>s.snapshot().state!}
}

test('1000 pemain, antre FIFO, tidak berebut kursi, skor sekali, bisa kembali',()=>{
  const {s,send,state}=open()
  for(let i=0;i<1000;i++) assert.equal(send('u'+i),i<30?'accepted':'full')
  assert.equal(send('u0'),'active')
  const served:string[]=[]
  for(let i=0;i<150;i++){
    s.tick(1000)
    const seats = state().customers.flatMap(c=>c.seat===null?[]:[c.seat])
    assert.equal(new Set(seats).size,seats.length)
    assert.ok(seats.length<=4)
    for(const c of state().customers) if(c.phase==='EATING'&&!served.includes(c.id)) served.push(c.id)
  }
  assert.deepEqual(served,Array.from({length:30},(_,i)=>'u'+i))
  assert.equal(state().customers.length,0)
  assert.equal(state().scores.length,30)
  assert.ok(state().scores.every(x=>x.points>=1 && x.points<=2))
  const u0Before = state().scores.find(x=>x.id==='u0')!.points
  assert.equal(send('u0'),'accepted')
  for(let i=0;i<20;i++) s.tick(1000)
  assert.ok(state().scores.find(x=>x.id==='u0')!.points > u0Before)
})

test('pause membekukan makan dan efek, streak final dihitung satu kali',()=>{
  const {s,send,state}=open()
  send('Adi')
  for(let i=0;i<9;i++) s.tick(1000)
  assert.equal(state().customers[0].phase,'EATING')
  assert.equal(send('a','LIKE',{count:-1}),'invalid')
  assert.equal(send('a','FOLLOW',{}),'accepted')
  assert.equal(send('a','LIKE',{count:12}),'accepted')
  const gift={giftId:'rose',count:2,streakId:'r',final:false}
  assert.equal(send('a','GIFT',gift),'ignored')
  gift.final=true
  assert.equal(send('a','GIFT',gift),'accepted')
  assert.equal(send('a','GIFT',gift),'duplicate')
  s.tick(1000);s.tick(1000)
  assert.ok(state().effects.steam>0 && state().effects.lamp>0)
  s.tick(1000);s.tick(1000)
  assert.ok((state().effects.flower??0)>0)
  s.pause()
  const frozen=s.snapshot()
  s.tick(1000)
  assert.deepEqual(s.snapshot(),frozen)
  s.resume()
  for(let i=0;i<15;i++) s.tick(1000)
  assert.equal(state().scores.find(x=>x.id==='Adi')?.points,1)
  // Follow hanya menambah Hype; skor berisi satu mangkuk tersaji (+1) dan Rose 2 koin (+4).
  assert.equal(state().scores.find(x=>x.id==='a')?.points,5)
  assert.deepEqual(state().effects,{steam:0,lamp:0,rain:0})
  s.reset()
  assert.deepEqual(state().scores,[])
})
