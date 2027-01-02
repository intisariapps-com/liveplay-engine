import assert from 'node:assert/strict'
import test from 'node:test'
import {panjatVillageScene, panjatVillageEvent} from '../apps/renderer-panjat-pinang/village-cycle.ts'

test('village sky cycles independently and honors votes and closing', () => {
  assert.deepEqual([0, 40, 80, 106, 120].map(s => panjatVillageScene(s)), [
    {sky:'day',rain:false}, {sky:'sunset',rain:false}, {sky:'night',rain:false},
    {sky:'night',rain:true}, {sky:'day',rain:false}
  ])
  assert.deepEqual(panjatVillageScene(45, 'storm'), {sky:'sunset',rain:true})
  assert.deepEqual(panjatVillageScene(108, 'day'), {sky:'day',rain:false})
  assert.deepEqual(panjatVillageScene(45, 'day', true), {sky:'night',rain:false})
})

test('village activities have quiet intervals and alternate', () => {
  assert.equal(panjatVillageEvent(71), undefined)
  assert.equal(panjatVillageEvent(72)?.kind, 'parade')
  assert.equal(panjatVillageEvent(84), undefined)
  assert.equal(panjatVillageEvent(150)?.kind, 'balloons')
  assert.equal(panjatVillageEvent(216)?.kind, 'birds')
})

test('Panjat idle speech gives quiet rooms more time', async () => {
  const {panjatIdleDelayMs} = await import('../games/panjat-pinang/phrases.ts')
  assert.equal(panjatIdleDelayMs(12, true), 12000)
  assert.equal(panjatIdleDelayMs(12, false), 36000)
  assert.equal(panjatIdleDelayMs(50, false), 50000)
})
