import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ORDER_MESSAGES,
  VIEWER_NAMES,
  burst,
  pickRandomOrder,
  pickRandomViewer,
  simulate
} from '../apps/dashboard/simulator.ts'
import {isBaksoOrder, npcLabels, parseVariant} from '../games/warung-bakso/phrases.ts'
import {GLOBAL_FAKE_VIEWER_NAMES} from '../packages/game-sdk/fake-viewers.ts'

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

test('simulator acak: pool nama natural menghindari ID aktif dan pesanan bervariasi (reguler, pedas, jumbo)', () => {
  assert.ok(VIEWER_NAMES.length >= 30)
  assert.ok(ORDER_MESSAGES.length >= 9)
  assert.ok(ORDER_MESSAGES.every(msg => isBaksoOrder(msg)))
  assert.ok(ORDER_MESSAGES.some(msg => parseVariant(msg) === 'spicy'))
  assert.ok(ORDER_MESSAGES.some(msg => parseVariant(msg) === 'jumbo'))
  assert.ok(ORDER_MESSAGES.some(msg => parseVariant(msg) === undefined))

  const exclude = new Set(['budi', VIEWER_NAMES[0].toLowerCase(), VIEWER_NAMES[1].toLowerCase()])
  for (let i = 0; i < 20; i++) {
    const picked = pickRandomViewer(exclude)
    assert.equal(exclude.has(picked.toLowerCase()), false)
  }

  const nextMsg = pickRandomOrder('bakso 1')
  assert.notEqual(nextMsg, 'bakso 1')
  assert.equal(isBaksoOrder(nextMsg), true)

  const b1 = burst(exclude)
  assert.equal(b1.length, 10)
  assert.ok(b1.every(e => !exclude.has(e.user.id)))
  const messages = b1.map(e => (e.data as {message: string}).message)
  assert.ok(new Set(messages).size >= 3, 'burst harus memiliki variasi pesan, bukan hardcode tunggal')
  assert.ok(messages.some(m => parseVariant(m) === 'spicy'), 'burst memuat varian pedas')
  assert.ok(messages.some(m => parseVariant(m) === 'jumbo'), 'burst memuat varian jumbo')
})

test('GLOBAL_FAKE_VIEWER_NAMES menjadi sumber tunggal 36 nama global lintas game', () => {
  assert.equal(GLOBAL_FAKE_VIEWER_NAMES.length, 36)
  assert.equal(new Set(GLOBAL_FAKE_VIEWER_NAMES).size, 36)
  assert.strictEqual(VIEWER_NAMES, GLOBAL_FAKE_VIEWER_NAMES)
  assert.strictEqual(npcLabels, GLOBAL_FAKE_VIEWER_NAMES)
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
