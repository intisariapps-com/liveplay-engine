import test from 'node:test'
import assert from 'node:assert/strict'
import {session} from '../packages/core/index.ts'
import {bakso} from '../games/warung-bakso/index.ts'
const event = (id='1',message=' BAKSO 1 ',player=id) => ({
  id,source:'simulator',type:'COMMENT',timestamp:1,user:{id:player,username:'Budi'},data:{message}
})
test('validasi sebelum deduplikasi',()=>{
  const s=session(bakso())
  for(const bad of [null,{},event('1',' '.repeat(281)),{...event(),source:'fake'}])
    assert.equal(s.dispatch(bad),'invalid')
  assert.equal(s.dispatch(event()),'accepted')
  assert.equal(s.dispatch(event()),'duplicate')
  assert.equal(s.dispatch(event('2','bakso','1')),'active')
})
test('FIFO, nama sama, snapshot terisolasi',()=>{
  const s=session(bakso())
  assert.equal(s.dispatch(event('0','bakso 2')),'ignored')
  for(let i=1;i<=30;i++) assert.equal(s.dispatch(event(String(i),'bakso')),'accepted')
  assert.equal(s.dispatch(event('31')),'full')
  s.snapshot().pop()
  assert.deepEqual(s.snapshot().map(p=>p.id),Array.from({length:30},(_,i)=>String(i+1)))
})
test('plugin penghitung dan batas deduplikasi',()=>{
  let count=0
  const s=session({onEvent(){count++;return 'accepted'},snapshot:()=>count})
  for(let i=0;i<=4096;i++) s.dispatch(event(String(i),'halo'))
  assert.equal(s.dispatch(event('1')),'duplicate')
  assert.equal(s.dispatch(event('0')),'accepted')
  assert.equal(s.snapshot(),4098)
})
