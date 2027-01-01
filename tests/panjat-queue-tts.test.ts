import {confirmPanjatPresence} from './helpers/panjat-presence.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import {panjatPinang} from '../games/panjat-pinang/play.ts'
import {panjatDefaults} from '../games/panjat-pinang/preset.ts'
import {formatPanjatQueueVoiceCue} from '../games/panjat-pinang/phrases.ts'
import {createPanjatServerTts} from '../apps/server/tts-panjat.ts'
import type {PanjatSnapshot} from '../packages/client/panjat-pinang.ts'
import type {TtsClip, TtsProvider} from '../apps/server/tts.ts'

function makeSnapshot(state: ReturnType<ReturnType<typeof panjatPinang>['snapshot']>, seq = 1): PanjatSnapshot {
  return {
    version: 1,
    sessionId: 'sess-pp-tts',
    gameId: 'panjat-pinang',
    status: 'running',
    seq,
    state
  }
}

test('formatPanjatQueueVoiceCue menyebut username dan ajakan Mawar sesuai jenis trigger', () => {
  const s2 = formatPanjatQueueVoiceCue('soft-gift-2nd', '@Budi_99', 2, 0)
  assert.match(s2, /Budi_99/)
  assert.match(s2, /Mawar/i)

  const s3 = formatPanjatQueueVoiceCue('soft-gift-3rd', 'Siti', 3, 0)
  assert.match(s3, /Siti/)
  assert.match(s3, /3/)
  assert.match(s3, /Mawar/i)

  const dup = formatPanjatQueueVoiceCue('duplicate-nudge', 'Agus', 1, 0)
  assert.match(dup, /Agus/)
  assert.match(dup, /Mawar|Parfum/i)

  const rose = formatPanjatQueueVoiceCue('rose-thanks', 'Dina', 1, 0)
  assert.match(rose, /Dina/)
  assert.match(rose, /Mawar/i)
})

test('Panjat Pinang: antre ke-1 tanpa trigger gift, dobel antre memicu duplicate-nudge, dan Rose memicu rose-thanks', () => {
  const game = panjatPinang({...panjatDefaults, giftMode: 'v2-hype', autoDemo: false, tts: true})

  // Isi tiang dengan penonton A agar penonton B masuk antrean
  game.onEvent({id: 'e1', source: 'simulator', timestamp: 1, type: 'COMMENT', user: {id: 'uA', username: 'Andi'}, data: {message: 'pinang'}})
  assert.equal(game.snapshot().queueVoiceCue, undefined)

  // Antre ke-1 untuk Budi -> TIDAK memicu ajakan gift
  game.onEvent({id: 'e2', source: 'simulator', timestamp: 2, type: 'COMMENT', user: {id: 'uB', username: 'Budi'}, data: {message: 'pinang'}})
  assert.equal(game.snapshot().queueVoiceCue, undefined)

  // Budi spam ketik pinang saat masih di antrean -> memicu duplicate-nudge
  game.onEvent({id: 'e3', source: 'simulator', timestamp: 3, type: 'COMMENT', user: {id: 'uB', username: 'Budi'}, data: {message: 'pinang'}})
  assert.equal(game.snapshot().queueVoiceCue?.kind, 'duplicate-nudge')
  assert.equal(game.snapshot().queueVoiceCue?.username, 'Budi')

  // Gift Rose 1 koin dari Citra -> memicu rose-thanks
  game.onEvent({
    id: 'e4',
    source: 'simulator',
    timestamp: 4,
    type: 'GIFT',
    user: {id: 'uC', username: 'Citra'},
    data: {giftId: 'rose', giftName: 'Rose', count: 1, coins: 1, streakId: 'e4', final: true}
  })
  assert.equal(game.snapshot().queueVoiceCue?.kind, 'rose-thanks')
  assert.equal(game.snapshot().queueVoiceCue?.username, 'Citra')
})

test('createPanjatServerTts memutar P2.5 queueVoiceCue dan mematuhi cooldown global 8.5 detik', async () => {
  const spoken: string[] = []
  const clips: TtsClip[] = []
  const provider: TtsProvider = {
    id: 'neural-edge',
    async synthesize(text) {
      spoken.push(text)
      return Buffer.from('fake-mp3')
    }
  }
  const tts = createPanjatServerTts(provider, {onClip: c => clips.push(c)})
  const game = panjatPinang({...panjatDefaults, giftMode: 'v2-hype', autoDemo: false, tts: true})

  game.onEvent({
    id: 'g1',
    source: 'simulator',
    timestamp: 10000,
    type: 'GIFT',
    user: {id: 'u1', username: 'Rina'},
    data: {giftId: 'rose', giftName: 'Rose', count: 1, coins: 1, streakId: 'g1', final: true}
  })
  confirmPanjatPresence(game, 'u1', 'Rina')
  await tts.inspect(makeSnapshot(game.snapshot(), 1), 10000)
  assert.equal(spoken.length, 1)
  assert.match(spoken[0], /Rina/)
  assert.equal(clips.length, 1)

  // Event kedua 2 detik kemudian -> ditahan oleh cooldown global 8.5 detik
  game.onEvent({
    id: 'g2',
    source: 'simulator',
    timestamp: 12000,
    type: 'GIFT',
    user: {id: 'u2', username: 'Dodi'},
    data: {giftId: 'rose', giftName: 'Rose', count: 1, coins: 1, streakId: 'g2', final: true}
  })
  await tts.inspect(makeSnapshot(game.snapshot(), 2), 12000)
  assert.equal(spoken.length, 1)

  // Event ketiga setelah 9 detik -> lolos dan diucapkan
  game.onEvent({
    id: 'g3',
    source: 'simulator',
    timestamp: 20000,
    type: 'GIFT',
    user: {id: 'u3', username: 'Tono'},
    data: {giftId: 'rose', giftName: 'Rose', count: 1, coins: 1, streakId: 'g3', final: true}
  })
  await tts.inspect(makeSnapshot(game.snapshot(), 3), 20000)
  assert.equal(spoken.length, 2)
  assert.match(spoken[1], /Tono/)
})
