import {DEFAULT_GAME_ID} from '../games/registry.ts'
import {PANJAT_GIFTS, simulatorPanjatGift} from '../games/panjat-pinang/gifts.ts'

export function parseEvalArgs(argv) {
  let gameId = DEFAULT_GAME_ID
  let durationSec = 12
  let mockTikfinity = false
  let legacyGifts = false
  let sanjungV5 = false
  let compareV5 = false
  for (const raw of argv) {
    const arg = raw.trim()
    if (!arg) continue
    if (arg.startsWith('--game=')) gameId = arg.slice('--game='.length).trim()
    else if (arg.startsWith('--duration=')) {
      const n = Number(arg.slice('--duration='.length))
      if (Number.isFinite(n)) durationSec = Math.min(180, Math.max(5, Math.round(n)))
    } else if (arg === '--mock-tikfinity') mockTikfinity = true
    else if (arg === '--legacy-gifts') legacyGifts = true
    else if (arg === '--sanjung-v5') sanjungV5 = true
    else if (arg === '--compare-v5') {
      sanjungV5 = true
      compareV5 = true
    } else if (!arg.startsWith('-')) gameId = arg
  }
  return {gameId, durationSec, mockTikfinity, legacyGifts, sanjungV5, compareV5}
}

export function buildPanjatEvalScenario(makeEvent) {
  const events = [
    [0, makeEvent('COMMENT', 'RakaPanjat', {message: '1'})],
    [1200, makeEvent('COMMENT', 'SariPanjat', {message: '2'})],
    [2400, makeEvent('COMMENT', 'BimaPanjat', {message: '2'})],
    [3600, makeEvent('COMMENT', 'DewiPanjat', {message: '2'})],
    [5000, makeEvent('LIKE', 'WargaPanjat', {count: 250})],
    [6500, makeEvent('COMMENT', 'AyuPanjat', {message: '4'})],
    [7600, makeEvent('COMMENT', 'TonoPanjat', {message: '3'})],
    [8800, makeEvent('COMMENT', 'LinaPanjat', {message: '5'})],
    [10000, makeEvent('FOLLOW', 'CitraPanjat', {})],
    [11200, makeEvent('SHARE', 'FajarPanjat', {})]
  ]

  // Trigger every active gift key once, spacing events so the 3.5s gift spotlight can finish.
  PANJAT_GIFTS.forEach((gift, index) => {
    const data = simulatorPanjatGift(gift.key)
    events.push([14500 + index * 10500, makeEvent('GIFT', `Gift${gift.label.replace(/\W/g, '')}`, {
      ...data, count: 1, streakId: `panjat-eval-${gift.key}`, final: true
    })])
  })

  events.push(
    [158000, makeEvent('COMMENT', 'CuacaPagi', {message: '6'})],
    [160000, makeEvent('COMMENT', 'CuacaSore', {message: '6'})],
    [162000, makeEvent('COMMENT', 'CuacaMalam', {message: '6'})],
    [168000, makeEvent('COMMENT', 'PemainJoget', {message: 'joget'})],
    [172000, makeEvent('COMMENT', 'PemainKeluar', {message: 'keluar'})]
  )
  return events.sort((a, b) => a[0] - b[0])
}
