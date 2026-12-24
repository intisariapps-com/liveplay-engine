import test from 'node:test'
import assert from 'node:assert/strict'
import { simulate, burst } from '../apps/dashboard/simulator.ts'

test('ID penonton stabil dan ID event selalu berbeda', () => {
  const a = simulate('COMMENT','  Andi ', ' bakso 1 ')
  const b = simulate('FOLLOW','ANDI')
  assert.deepEqual(a.user,{id:'andi',username:'Andi'})
  assert.equal(a.user.id,b.user.id)
  assert.notEqual(a.id,b.id)
  assert.deepEqual(a.data,{message:'bakso 1'})
  assert.equal(a.source,'simulator')
  assert.deepEqual(b.data,{})
})

test('gift final, like dan burst penonton berbeda', () => {
  const gift = simulate('GIFT','Andi')
  assert.deepEqual(gift.data,{giftId:'rose',streakId:gift.id,count:1,final:true})
  assert.deepEqual(simulate('LIKE','Ayu').data,{count:100})
  const events = burst()
  assert.equal(events.length,10)
  assert.equal(new Set(events.map(e=>e.user.id)).size,10)
  assert.ok(events.every(e=>e.type==='COMMENT'))
})

import { readConfig } from '../apps/dashboard/config.ts'

test('pengaturan menerima rentang valid, menolak mode asing dan angka kosong',()=>{
  const data = new FormData()
  const raw = {mode:'tikfinity',limit:'30',cooldown:'0',quality:'medium',blocked:'foo, bar',giftId:'  '}
  for (const [key,value] of Object.entries(raw)) data.set(key,value)
  assert.deepEqual(readConfig(data),{mode:'tikfinity',preset:{limit:30,cooldown:0,quality:'medium',blocked:'foo, bar',giftId:''}})
  for (const [key,value] of Object.entries({mode:'public',limit:'31',cooldown:'',quality:'ultra',blocked:'A'.repeat(501),giftId:'B'.repeat(65)})) {
    data.set(key,value)
    assert.equal(readConfig(data),null)
    data.set(key,raw[key as keyof typeof raw])
  }
})
