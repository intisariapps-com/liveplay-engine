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
