import assert from 'node:assert/strict'
import test from 'node:test'
// @ts-expect-error ESM .mjs helper without .d.ts
import {buildPanjatEvalScenario, parseEvalArgs} from '../scripts/eval-scenario.mjs'

type Ev = {type: string; username: string; data: {giftName?: string; message?: string}}

test('perekam evaluasi menerima tepat 3 menit dan tetap membatasi nilai di atasnya', () => {
  assert.equal(parseEvalArgs(['panjat-pinang', '--duration=180']).durationSec, 180)
  assert.equal(parseEvalArgs(['panjat-pinang', '--duration=500']).durationSec, 180)
})

test('skenario Panjat tiga menit memicu 14 gift dan semua interaksi gratis tanpa event LIVE nyata', () => {
  const events: [number, Ev][] = buildPanjatEvalScenario((type: string, username: string, data: Ev['data']) => ({type, username, data}))
  const gifts = events.filter(([, event]) => event.type === 'GIFT')
  assert.equal(gifts.length, 14)
  assert.deepEqual(gifts.map(([, event]) => event.data.giftName), [
    'Rose', 'Coffee', 'Jari Hati', 'Parfum', 'Money Gun', 'Galaxy', 'Cabai', 'Petir',
    'Es Krim', 'Donat', 'Topi', 'Kacamata', 'Corgi', 'Confetti'
  ])
  assert.ok(events.some(([, event]) => event.type === 'LIKE'))
  assert.ok(events.some(([, event]) => event.type === 'FOLLOW'))
  assert.ok(events.some(([, event]) => event.type === 'SHARE'))
  assert.deepEqual(events.filter(([, event]) => event.type === 'COMMENT' && /^[1-6]$/.test(event.data.message ?? '')).map(([, event]) => event.data.message), ['1', '2', '2', '2', '4', '3', '5', '6', '6', '6'])
  assert.ok(events.every(([ms]) => ms <= 180000))
})
