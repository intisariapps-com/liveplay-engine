import test from 'node:test'
import assert from 'node:assert/strict'
import {V3_GIFTS, giftMenu, resolveGift, simulatorGift} from '../games/warung-bakso/gifts.ts'
import {simulateGift} from '../apps/dashboard/simulator.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import {defaultMix} from '../games/warung-bakso/ambience.ts'

test('V3-1 katalog simulator memiliki 13 konsep unik dan sumber data simulator sama dengan resolver', () => {
  assert.equal(V3_GIFTS.length,13)
  assert.equal(new Set(V3_GIFTS.map(g=>g.key)).size,13)
  for(const entry of V3_GIFTS){
    const event=simulatorGift(entry.key)
    assert.equal(resolveGift(event.giftId,event.giftName).key,entry.key)
    const simulated=simulateGift('Budi',entry.key)
    assert.equal(simulated.data.giftId,event.giftId)
    assert.equal(simulated.data.giftName,event.giftName)
  }
  assert.equal(simulateGift('Budi','doughnut').data.giftName,'Doughnut')
})

test('V3-1 ID dan alias cocok persis; ID dikenal menang atas nama yang bertentangan', () => {
  assert.equal(resolveGift('5655','Rose').kind,'flower')
  assert.equal(resolveGift('999','Mawar').kind,'flower')
  assert.equal(resolveGift('101','Coffee').kind,'coffee')
  assert.equal(resolveGift('5269','Galaxy').kind,'party')
  assert.equal(resolveGift('5879').kind,'party')
  assert.equal(resolveGift('6064').kind,'party')
  assert.equal(resolveGift('156550').kind,'rain')
  assert.equal(resolveGift('not-rose').kind,'rain')
  assert.equal(resolveGift('x','Heart Car').kind,'rain')
  assert.equal(resolveGift('5655','Coffee').key,'rose')
  assert.equal(resolveGift('x','Lion').kind,'party')
})

test('V3-1 menu memakai aksi aktual; mode LIVE tidak mengiklankan katalog simulator', () => {
  const menu=giftMenu('', 'simulator')
  assert.deepEqual(menu.map(x=>x.gift),['Rose','Coffee','Galaxy'])
  for(const row of menu){
    const entry=V3_GIFTS.find(x=>x.label===row.gift)!
    assert.equal(row.action,resolveGift(entry.simulatorId,entry.label).action)
  }
  assert.deepEqual(giftMenu('5655','simulator'),[{gift:'Rose',action:'Bunga'}])
  assert.deepEqual(giftMenu('', 'tikfinity'),[{gift:'Gift LIVE',action:'Reaksi warung'}])
  assert.deepEqual(restaurant(defaults,undefined,defaultMix,'tikfinity').snapshot().giftMenu,
    [{gift:'Gift LIVE',action:'Reaksi warung'}])
})
